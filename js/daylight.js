import * as T from 'three'
import {random} from './textures.js'

// Both the refracted view and the transmitted direct sunlight use the same
// pigment coefficients, in linear RGB. Lead stops light instead of glowing.
const optics=`
float leadClear(vec3 stain){
  return smoothstep(.018,.109,max(stain.r,max(stain.g,stain.b)));
}
vec3 filterGlass(vec3 stain){
  float peak=max(stain.r,max(stain.g,stain.b));
  vec3 pigment=stain/max(peak,.001);
  return min(vec3(1.),pigment*pow(max(pigment,vec3(.0001)),vec3(.31))*(.63+peak*.58));
}
`
export function glassOptics(mat){
  mat.customProgramCacheKey=()=> 'leaded physical'
  // Scatter a fraction of the directional light at the glass/air boundary
  // using the same PCF sample as the physical material's direct specular.
  const lighting=T.ShaderChunk.lights_fragment_begin
  const split=lighting.indexOf('RE_Direct( directLight,',lighting.indexOf('getDirectionalLightInfo('))
  const glassLights=lighting.slice(0,split)+`
    float incidence=dot(directLight.direction,geometryNormal);
    float scatter=incidence<0.?.196:.075;
    reflectedLight.directSpecular+=scatter*abs(incidence)*directLight.color*clearPane*filterGlass(stain);
  `+lighting.slice(split)
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=optics+shader.fragmentShader
      .replace('#include <lights_fragment_begin>',glassLights)
      .replace('#include <map_fragment>',`
        vec3 stain=texture2D(map,vMapUv,-.42).rgb;
        float clearPane=leadClear(stain);
        diffuseColor.rgb=mix(vec3(.033,.029,.026),filterGlass(stain),clearPane);
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(.56,roughnessFactor,clearPane);
      `)
      .replace('#include <transmission_fragment>',T.ShaderChunk.transmission_fragment.replace(
        'material.transmission = transmission;', 'material.transmission = transmission*clearPane;'))
  }
}

// Trace each actual directional-light ray from the receiver to the plane
// containing the panes. The existing shadow pass handles all opaque geometry.
// With no sun, or in the geometric shadow of the arcade, no caustic remains.
const project=optics+`
uniform mat4 sunSpace;
uniform int paneCount;
uniform sampler2D pane0,pane1,pane2;
uniform vec4 aperture0,aperture1,aperture2;
vec3 sunlightAt(vec2 p,vec4 scan,sampler2D pane,float depth){
  vec2 uv=p*scan.xy+scan.zw;
  if(any(greaterThan(abs(uv-.5),vec2(.5))))return vec3(1.);
  // A finite solar disc very gradually softens the pattern with distance.
  float lod=log2(1.+depth*.006*float(textureSize(pane,0).y)*scan.y);
  vec3 stain=textureLod(pane,uv,lod).rgb;
  return filterGlass(stain)*leadClear(stain);
}
vec3 transmittedSun(vec3 localPos,vec3 direction){
  vec3 ray=mat3(sunSpace)*(direction*mat3(viewMatrix));
  if(localPos.z<=.002 || localPos.z>29. || ray.z>=-.001)return vec3(1.);
  float d=-localPos.z/ray.z;
  vec2 hit=localPos.xy+d*ray.xy;
  if(abs(hit.x)>3. || hit.y<.25 || hit.y>8.)return vec3(1.);
  vec3 a=sunlightAt(hit,aperture0,pane0,d);
  if(paneCount>1)a*=sunlightAt(hit,aperture1,pane1,d);
  if(paneCount>2)a*=sunlightAt(hit,aperture2,pane2,d);
  return a*.81;
}
`
export function daylight(scene){
  const uniforms={sunSpace:{value:new T.Matrix4()},paneCount:{value:0}}
  for(let i=0;i<3;i++){
    uniforms['aperture'+i]={value:new T.Vector4()}
    uniforms['pane'+i]={value:null}
  }
  const materials=new Set()
  scene.traverse(o=>{
    if((o.material?.isMeshStandardMaterial || o.material?.isMeshLambertMaterial) && !o.material.isMeshPhysicalMaterial)materials.add(o.material)
  })
  const lightCode=T.ShaderChunk.lights_fragment_begin.replace(
    'getDirectionalLightInfo( directionalLight, directLight );',`
      getDirectionalLightInfo( directionalLight, directLight );
      if(paneCount>0) directLight.color*=transmittedSun(inBay,directLight.direction);
    `)
  for(const m of materials){
    const original=m.onBeforeCompile,cache=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>cache+'-solar-filter'
    m.onBeforeCompile=function(shader,renderer){
      original.call(this,shader,renderer)
      Object.assign(shader.uniforms,uniforms)
      shader.fragmentShader=project+shader.fragmentShader.replace('#include <lights_fragment_begin>',`
        vec3 inBay=vec3(0.);
        if(paneCount>0) inBay=(sunSpace*vec4(cameraPosition-vViewPosition*mat3(viewMatrix),1.)).xyz;
        ${lightCode}
        #if defined(RE_IndirectDiffuse)
          // The vault screens the sky hemisphere. Only indirect sky light
          // is reduced here; sunlight and the two lamps stay independent.
          if(paneCount>0 && abs(inBay.x)<14. && inBay.z<27. && inBay.y<10.)
            irradiance*=1.-.68*smoothstep(-.3,1.3,inBay.z);
        #endif
      `).replace('#include <opaque_fragment>',`
        // Expose sunlight for the dim room without changing its colour or
        // adding an independent projector. Shadowed fragments stay shadowed.
        #if NUM_DIR_LIGHTS > 0
          if(paneCount>0 && abs(inBay.x)<12. && inBay.z>0. && inBay.z<26. && inBay.y<9.)
            outgoingLight+=.67*smoothstep(0.,1.,inBay.z)*reflectedLight.directDiffuse;
        #endif
        #include <opaque_fragment>`)
    }
  }
  return active=>{
    uniforms.paneCount.value=active.length
    if(!active.length)return
    uniforms.sunSpace.value.copy(active[0].inverse)
    for(let i=0;i<active.length;i++){
      const w=active[i],s=w.scan
      uniforms['pane'+i].value=w.map
      uniforms['aperture'+i].value.set(s.x,s.y,s.z-w.x*s.x,s.w-w.y*s.y)
    }
  }
}

export function dust(win,towardSun){
  const rng=random(451+win.id),p=[]
  const dir=towardSun.clone().transformDirection(win.inverse).negate()
  if(dir.z>.1)for(let i=0;i<122;i++){
    const travel=rng()*8.7
    const x=(rng()-.5)*win.width*.72+dir.x*travel,y=(rng()-.5)*win.height*.69+dir.y*travel
    if(y+win.y>.19 && Math.abs(x+win.x)<3.45)p.push(x,y,dir.z*travel)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  return new T.Points(g,new T.PointsMaterial({size:.009,transparent:true,
    color:0xffdb96,opacity:.36,blending:T.AdditiveBlending,depthWrite:false}))
}
