import * as T from 'three'
import {clamp, mix} from './route.js'

export function random(seed) {
  return () => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
}
function canvas(size) {
  const c=document.createElement('canvas')
  c.width=c.height=size
  return c.getContext('2d')
}
// Periodic multi-scale stone grain. All three maps share the same pores and joints.
function noiseGrid(n,rng) {
  const f=Float32Array.from({length:n*n},()=>rng()-.5)
  return (u,v) => {
    const x=u*n,y=v*n,i=x|0,j=y|0,tx=x-i,ty=y-j
    const a=j*n,b=((j+1)%n)*n,k=(i+1)%n
    return mix(mix(f[a+i],f[a+k],tx),mix(f[b+i],f[b+k],tx),ty)
  }
}
function texture(ctx, color=false) {
  const map=new T.CanvasTexture(ctx.canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping
  if(color) map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
export function cloudNoise() {
  const g=canvas(256),data=g.createImageData(256,256),rng=random(803)
  for(let i=0;i<data.data.length;i+=4) {
    data.data[i]=rng()*255; data.data[i+1]=rng()*255; data.data[i+2]=rng()*255; data.data[i+3]=255
  }
  g.putImageData(data,0,0)
  return texture(g)
}
const recipes = {
  crust: ['#fff8ed',0,0,.39,.031],
  stone: ['#e1c893',6,12,5.4,.085],
  brick: ['#a35436',9,20,4,.065],
  block: ['#dec596',0,0,2.8,.06],
  paving:['#bea17a',6,8,4.2,.095],
  rock:  ['#817a6c',0,0,5,.33],
  timber:['#81512e',0,0,2,.075],
  plank: ['#91633e',0,12,3,.085],
  tile:  ['#a55232',13,19,4.7,.09],
  straw: ['#af8546',0,0,2.8,.13],
  dirt:  ['#aa905e',0,0,13,.24],
  sail:  ['#ecd6ac',0,0,3,.025],
  iron:  ['#45392d',0,0,1,.035],
}
function surface([hex,cols,rows,metres,relief],name) {
  const size=512,rng=random(101+rows),g=[canvas(size),canvas(size),canvas(size)]
  const [al,rough,bump]=g.map(c=>c.createImageData(size,size))
  const base=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
  const [n1,n2,n3,n4,n5]=[4,13,37,91,193].map(n=>noiseGrid(n,rng))
  const wood=['timber','plank','straw'].includes(name)
  const shades=Float32Array.from({length:(cols||1)*(rows||1)},()=>rng()-.5)
  for(let y=0,i=0;y<size;y++) for(let x=0;x<size;x++,i+=4) {
    const u=x/size,v=y/size,p=n1(u,v),q=n2(u,v),r=n3(u,v),s=n4(u,v),a=n5(u,v)
    const grit=rng()-.5, grain=p*.23+q*.15+r*.1+s*.084+a*.08+grit*.1
    let shade=1+grain,h=.57+grain*1.2
    if(rows) {
      const Y=(v+(s+a+q)*.0026+1)%1*rows,j=Y|0
      const X=((u+(r+a)*.003+1+(j%2)*.48/(cols||1))%1)*cols
      const dist=Math.min(cols?Math.min(X%1,1-X%1)/cols:1,Math.min(Y%1,1-Y%1)/rows)*size
      const seam=clamp((dist-.42)/1.85,0,1)
      const tint=shades[j*(cols||1)+(X|0)]
      shade+=tint*(name==='brick'?.32:.21)-(1-seam)*(name==='brick'?-.19:.29)
      h=seam*(h+.14+tint*.17)*clamp(dist*.34+.36,0,1)
    }
    if(wood) {
      const streak=n4(u*.065,(v*2+.04*p+1)%1)
      const line=Math.sin(v*704+12*p+5*q)
      shade+=streak*.43+line*.065;h+=streak*.38+line*.1
    }
    if(name==='crust'){
      const pore=clamp((s+a*.72+grit*.35-.24)*4,0,1)
      shade=.91+grain*.6-.35*pore+.18*grit
      h=.58+.67*grain-.39*pore
    }
    if(name==='rock'||name==='dirt') {
      const vein=Math.sin(25*v+8*p+3*q+r)
      shade+=grain*.85+.1*vein;h+=.25*vein+.4*p
    }
    for(let c=0;c<3;c++){
      al.data[i+c]=base[c]*shade+(c-1)*q*14
      rough.data[i+c]=210-65*grain-22*h
      bump.data[i+c]=h*255
    }
    al.data[i+3]=rough.data[i+3]=bump.data[i+3]=255
  }
  ;[al,rough,bump].forEach((d,i)=>g[i].putImageData(d,0,0))
  const maps=g.map((c,i)=>texture(c,i===0))
  maps.forEach(map=>map.repeat.setScalar(1/metres))
  const mat=new T.MeshStandardMaterial({map:maps[0],roughnessMap:maps[1],bumpMap:maps[2],
    roughness:1,bumpScale:relief,metalness:name==='iron'?.36:0,vertexColors:true})
  // Unit meshes carry unit UVs. Compensate for each instance's scale, including end faces.
  mat.onBeforeCompile = shader => {
    const uv=T.ShaderChunk.uv_vertex
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      vec2 tiles=uv;
      #ifdef USE_INSTANCING
        vec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        tiles*=vec2(abs(normal.x)>.99 ? sz.z : sz.x,abs(normal.y)>.99 ? sz.z : sz.y);
      #endif
      ${uv.replace(/\b(?:MAP_UV|ROUGHNESSMAP_UV|BUMPMAP_UV)\b/g,'tiles')}
    `)
  }
  mat.customProgramCacheKey=()=> 'metric'
  return mat
}
export function materials() {
  const mats={}
  for(const [name,recipe] of Object.entries(recipes)) mats[name]=surface(recipe,name)
  mats.plain=new T.MeshLambertMaterial({vertexColors:true})
  mats.dark=new T.MeshBasicMaterial({vertexColors:true})
  for(const k of ['rock','plank','sail','timber','tile','straw','paving','dirt']) mats[k].side=T.DoubleSide
  return mats
}
