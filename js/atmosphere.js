import * as T from 'three'
import {reflectionMask} from './harbor.js'
import {cloudNoise,random} from './textures.js'
import {clamp,TAU} from './route.js'

const noise=`
uniform sampler2D grain;
uniform float time;
uniform vec3 sunDirection;
float val(vec2 p){
  vec2 i=floor(p),f=fract(p);
  return texture2D(grain,(i+f*f*(3.-2.*f)+.5)/256.).r;
}
float fbm(vec2 p){
  float x=0.;
  mat2 r=mat2(.8,.6,-.6,.8);
  float f=.52;
  for(int i=0;i<6;i++){
    x+=f*val(p);
    p=r*p*2.09+12.7;
    f*=.5;
  }
  return x;
}
`
function skies(scene,uniforms) {
  const sky=new T.Mesh(new T.SphereGeometry(1150,40,24),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`
    varying vec3 dir;
    void main(){
      dir=position;
      gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
    }`,
    fragmentShader:`
    varying vec3 dir;
    ${noise}
    void main(){
      vec3 v=normalize(dir);
      float separation=length(v-sunDirection);
      float light=pow(max(dot(v,sunDirection),0.),5.);
      float e=clamp(v.y*.91+.079,0.,1.);
      vec3 zenith=vec3(.114,.269,.368);
      vec3 horizon=vec3(.898,.812,.625);
      vec3 sky=mix(horizon,zenith,smoothstep(-.09,.52,pow(e,.65)));
      vec2 uv=v.xz*2.5/(max(v.y,-.15)+.34)+vec2(time*.004,3.);
      float n=fbm(uv);
      float m=fbm(uv+vec2(.05,.17));
      vec3 shade=mix(vec3(.48,.56,.57),vec3(1.,.935,.785),clamp(.48+(n-m)*5.+light,0.,1.));
      float clouds=smoothstep(.412,.711,n)*.92*smoothstep(-.066,.086,v.y);
      sky=mix(sky,shade,clouds);
      // The disc, cloud lining and halo are in world space. The depth buffer
      // occludes them behind masonry, rigging and the crane arm.
      float radius=.020;
      float edge=max(fwidth(separation),.0005);
      float disc=1.-smoothstep(radius-edge,radius+edge,separation);
      float halo=.36*exp(-separation*5.)+.5*exp(-separation*21.);
      sky+=vec3(1.,.70,.30)*(.18*light+halo)*(.98-.54*clouds);
      sky=mix(sky,vec3(1.,.99,.86),disc*(1.-.18*clouds));
      sky=mix(sky,vec3(.872,.776,.584),1.-smoothstep(-.09,.01,v.y));
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`
  }))
  sky.frustumCulled=false;sky.renderOrder=-10
  scene.add(sky)
}
function water(scene,uniforms) {
  const mask=reflectionMask(),tex=new T.CanvasTexture(mask.canvas)
  tex.flipY=false
  uniforms.reflection={value:tex}
  const mat=new T.ShaderMaterial({
    uniforms, vertexShader:`
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
    varying vec3 world;
    uniform sampler2D reflection;
    ${noise}
    void main(){
      vec2 p=world.xz;
      float dist=length(world-cameraPosition);
      vec3 eye=normalize(cameraPosition-world);
      vec2 st=p*vec2(.45,1.95);
      float w=val(st+time*.45)*.48+val(st*1.82-time*.66)*.28+val(st*.43-time*.33)*.24;
      float swell=fbm(p*.097+time*.024);
      float mirror=smoothstep(.1,.95,1.-eye.y);
      vec3 light=vec3(.96,.81,.55);
      vec3 color=mix(vec3(.034,.112,.111),vec3(.176,.36,.309),swell);
      color=mix(color,vec3(.365,.522,.549),mirror*(.25+.4*w));
      color+=vec3(.079,.145,.14)*(w-.54)*1.8;
      float spec=max(0.,dot(reflect(-eye,vec3(0.,1.,0.)),sunDirection));
      color+=light*(smoothstep(.75,.87,w)*.51+pow(spec,18.)*w*w*1.62);
      vec2 offset=vec2(w-.5,swell-.5)*8.;
      vec3 boat=texture2D(reflection,(p+offset+vec2(128.,256.))/512.).rgb;
      color*=1.-.67*boat.r;
      color+=light*boat.g*.24+boat.b*w;
      color*=.78+.22*smoothstep(0.,35.,length(p)-105.+swell*5.);
      color=mix(color,vec3(.872,.776,.584),smoothstep(210.,950.,dist));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`
  })
  const sea=new T.Mesh(new T.PlaneGeometry(2000,2000),mat)
  sea.rotation.x=-Math.PI/2;sea.position.y=-1.32
  scene.add(sea)
  return eye=>{if(mask.update(eye)) tex.needsUpdate=true}
}
function vaporTexture(rng) {
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=128
  const ctx=canvas.getContext('2d')
  for(let i=0;i<200;i++){
    const x=(rng()-.5)*188,y=(rng()-.5)*57*(1-Math.abs(x)/117)
    const rad=11+(1-Math.abs(x)/127)*rng()*27
    const grad=ctx.createRadialGradient(128+x,64+y,0,128+x,64+y,rad)
    grad.addColorStop(0,'rgba(255,253,232,.38)')
    grad.addColorStop(.54,'rgba(244,237,214,.13)')
    grad.addColorStop(1,'rgba(198,204,199,0)')
    ctx.fillStyle=grad;ctx.fillRect(0,0,256,128)
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}
export function atmosphere(scene) {
  scene.background=new T.Color(0xeee3c8)
  scene.fog=new T.Fog(0xf0e4c9,142,644)
  scene.add(new T.HemisphereLight(0xe2efff,0xdbc1a7,1.46))
  const sun=new T.DirectionalLight(0xffe1b8,2.85)
  sun.position.set(-56,163,223)
  sun.target.position.set(0,58,0)
  const sunDirection=sun.position.clone().sub(sun.target.position).normalize()
  const uniforms={grain:{value:cloudNoise()},time:{value:0},sunDirection:{value:sunDirection}}
  skies(scene,uniforms)
  const reflect=water(scene,uniforms)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-163,right:163,bottom:-144,top:144,near:8,far:545})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(4096,4096)
  sun.shadow.normalBias=.085;sun.shadow.bias=-.00013;sun.shadow.radius=2
  scene.add(sun,sun.target)
  const rng=random(83),clouds=[],puffs=[vaporTexture(rng),vaporTexture(rng),vaporTexture(rng)]
  for(let i=0;i<44;i++){
    const a=TAU*rng(),r=42+rng()*136
    if(Math.cos(a)>.64 && r>66) continue
    const mat=new T.SpriteMaterial({map:puffs[i%3],depthWrite:false,opacity:.38+rng()*.31})
    const s=new T.Sprite(mat)
    s.position.set(r*Math.sin(a),106+rng()*11,r*Math.cos(a))
    s.scale.set(43+rng()*61,11+rng()*17,1)
    clouds.push([s,s.position.x,rng()*10])
    scene.add(s)
  }
  return (time,eye,overview)=>{
    const alt=eye.y
    reflect(eye)
    uniforms.time.value=time
    const cloud=overview?0:clamp((11-Math.abs(alt-112))/8,0,1)
    scene.fog.near=overview?218:53-51*cloud
    scene.fog.far=overview?995:593-541*cloud
    for(const [s,x,phase] of clouds) s.position.x=x+Math.sin(.023*time+phase)*8
  }
}

// A single batch of soft, rising puffs. Depth testing lets the breeze carry
// smoke behind the arches without covering nearer objects.
export function smoke(scene,chimneys){
  const rng=random(182),dots=chimneys.length*10
  const anchors=new Float32Array(dots*3),times=new Float32Array(dots)
  for(let j=0;j<dots;j++){
    chimneys[Math.floor(j/10)].toArray(anchors,j*3)
    times[j]=(j%10+rng()*.4)/10
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(anchors,3))
  geo.setAttribute('phase',new T.BufferAttribute(times,1))
  const uniforms={time:{value:0},heightPx:{value:innerHeight}}
  const puffs=new T.Points(geo,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute float phase;
      uniform float time,heightPx;
      varying float alpha;
      void main(){
        float t=fract(time*.143+phase+position.x);
        vec3 p=position+vec3(2.*t*t+.32*sin(11.*t+phase*3.),5.4*t,.22*sin(19.*t));
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((.22+1.74*t)*heightPx*projectionMatrix[1][1]/max(1.,-v.z),2.,158.);
        alpha=.22*(1.-t);
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        vec2 c=gl_PointCoord-.5;
        gl_FragColor=vec4(.75,.73,.694,alpha*(1.-smoothstep(.01,.25,dot(c,c))));
        #include <colorspace_fragment>
      }`
  }))
  scene.add(puffs)
  return (t,h)=>{uniforms.time.value=t;uniforms.heightPx.value=h}
}

export function flock(scene) {
  const geo=new T.BufferGeometry(),points=[],seeds=[],rng=random(952)
  for(let i=0;i<26;i++){
    const seed=[rng()*40,rng()*11,rng()*41]
    for(const s of [-1,1]){
      for(const p of [[0,0,-.33],[s*.66,.23,.12],[0,0,.27],[0,0,.27],[s*.66,.23,.12],[s*1.23,.22,-.3]]){
        points.push(...p);seeds.push(...seed)
      }
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,3))
  const time={value:0}
  const birds=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{time},side:T.DoubleSide,vertexShader:`
      uniform float time;
      attribute vec3 seed;
      varying float distanceFade;
      void main(){
        float a=time*.039+seed.x*.008+(seed.y>6.?1.14:-1.11);
        vec3 center=vec3(sin(a)*(125.+seed.z),seed.y*3.+68.+5.*sin(a*4.),cos(a)*(125.+seed.z));
        vec3 pos=position;
        pos.y+=abs(pos.x)*.31*sin(time*4.36+seed.x);
        vec4 v=viewMatrix*vec4(center+pos,1.);
        gl_Position=projectionMatrix*v;
        distanceFade=smoothstep(160.,650.,-v.z);
      }`,
    fragmentShader:`
      varying float distanceFade;
      void main(){
        gl_FragColor=vec4(mix(vec3(.082,.063,.049),vec3(.81,.76,.64),distanceFade),1.);
        #include <colorspace_fragment>
      }`
  }))
  birds.frustumCulled=false
  scene.add(birds)
  return t=>time.value=t
}
