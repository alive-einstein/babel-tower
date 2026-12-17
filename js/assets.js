import * as T from 'three'

// Source pixels and the innermost edge of the *background*, not a target
// rectangle. Keep the woven border. Store the full scan, inset only its UVs.
const rugs=[
  [1440,2880,51,64], [1152,3456,21,25], [1664,2496,19,27], [1440,2880,15,13],
  [2048,2048,28,29], [1576,2364,0,0], [1440,2880,29,29], [1664,2496,31,33]
]
const tapestries=[
  [2496,1664,32,30], [2880,1440,23,14], [2880,1440,16,14], [2496,1664,45,40],
  [2496,1664,28,23], [2880,1440,35,28], [2880,1440,48,47], [2048,2048,32,29]
]

export const guild={
  mason:1, carpenter:2, architect:3, bakery:4, tavern:5, store:5, charts:6,
  sail:6, music:7, dye:8, loom:8, herbs:9, guard:10, astronomy:11, clock:11,
  assembly:12, scriptorium:12, bell:12
}

export const catalogue={}
function record(type,id,[w,h,x=0,y=0],limit){
  const key=type+id
  const dir=type==='tapestry'?'tapestries':type==='glass'?'glass':type+'s'
  const ext=key==='rug6'?'png':'jpeg'
  const path='../babel-textures/'+dir+'/'+type+'_'+String(id).padStart(2,'0')+'.'+ext
  catalogue[key]={key,type,id,w,h,x,y,limit,ratio:(w-2*x)/(h-2*y),url:new URL(path,import.meta.url)}
}
for(let i=1;i<=12;i++) record('banner',i,[1664,2496],960)
for(let i=1;i<=8;i++){
  record('rug',i,rugs[i-1],1536)
  record('tapestry',i,tapestries[i-1],1536)
  record('glass',i,i<=4?[2048,2048]:[1440,2880],2048)
}

export function fit(key,width,height){
  const {ratio}=catalogue[key]
  const h=Math.min(height,width/ratio)
  return [h*ratio,h,1]
}

// All banners rotate from their top seam. A developable circular bend keeps
// the arc length equal to the original cloth height throughout the swing.
function silk(material,clock){
  material.onBeforeCompile=shader=>{
    shader.uniforms.windClock=clock
    shader.vertexShader='uniform float windClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float phase=dot(instanceMatrix[3].xz,vec2(.055,.023));
      float k=.13+.055*sin(1.73*windClock+phase)+.02*sin(3.17*windClock+phase);
      float v=.5-position.y;
      transformed.y=.5-sin(v*k)/k;
      transformed.z+=(1.-cos(v*k))*length(instanceMatrix[1].xyz)/k;
    `)
  }
  material.customProgramCacheKey=()=> 'banner swing'
}

async function decode(a){
  const res=await fetch(a.url)
  if(!res.ok)throw Error(a.key+' HTTP '+res.status)
  const blob=await res.blob()
  // The source aspect ratios reduce exactly to 1:1, 1:2, 1:3, 2:3 or their
  // reciprocals. The reduced sizes below preserve that ratio exactly.
  const scale=a.limit/Math.max(a.w,a.h)
  const w=Math.round(a.w*scale),h=Math.round(a.h*scale)
  const bitmap=await createImageBitmap(blob)
  if(bitmap.width!==a.w || bitmap.height!==a.h){
    bitmap.close()
    throw Error(a.key+' dimensions changed. Refit the support before use.')
  }
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(bitmap,0,0,w,h)
  bitmap.close()
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  map.offset.set(a.x/a.w,a.y/a.h)
  map.repeat.set(1-2*a.x/a.w,1-2*a.y/a.h)
  map.name=a.key
  return map
}

export function textiles(b){
  const clock={value:0}
  const pending=Object.values(catalogue)
  b.forms.pennant=new T.PlaneGeometry(1,1,1,14)
  const listeners=new Map()
  for(const a of pending){
    if(a.type==='glass')continue
    const banner=a.type==='banner'
    const mat=new T.MeshStandardMaterial({
      map:b.mats[banner?'banner':'woven'].map,side:T.DoubleSide,
      roughness:.94,bumpMap:b.mats.sail.bumpMap,bumpScale:.013
    })
    // A little diffuse fill keeps woven colours legible on windowless walls.
    if(a.type==='tapestry')mat.color.multiplyScalar(1.48)
    mat.name=a.key
    // Keep the altar frontal and wall hangings flat. Only flags on the
    // open ramp get the subdivided, wind-deformed material.
    if(banner){
      const flag=b.mats['wind'+a.key]=mat.clone()
      silk(flag,clock)
    }
    b.mats[a.key]=mat
  }
  let near=null
  const score=a=>{
    if(near && a.key==='banner'+guild[near.kind])return -10
    if(near && a.type==='glass' && listeners.get(a.key)?.some(l=>l.room===near))return -9
    if(near && near.cloth?.has(a.key))return -8
    return a.id*.13+(a.type==='banner'?0:a.type==='glass'?.4:1.3)
  }
  async function load(){
    while(pending.length){
      pending.sort((a,b)=>score(a)-score(b))
      const a=pending.shift()
      try{
        const map=await decode(a)
        if(a.type==='glass'){
          for(const l of listeners.get(a.key)||[])l.apply(map)
        }else{
          b.mats[a.key].map=map
          if(a.type==='banner')b.mats['wind'+a.key].map=map
        }
        a.loaded=true
      }catch(error){
        console.error('Texture unavailable',a.key,error)
      }
      await new Promise(resolve=>setTimeout(resolve,8))
    }
  }
  return {
    listen(id,room,apply){
      const key='glass'+id
      if(!listeners.has(key))listeners.set(key,[])
      listeners.get(key).push({room,apply})
    },
    start(){return Promise.all([load(),load()])},
    update(room,t){near=room;clock.value=t}
  }
}
