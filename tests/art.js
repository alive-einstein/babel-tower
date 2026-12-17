// Inspect the actual uploaded scans and the world-space dimensions of every
// textile and pane. A correct material name alone is insufficient.
import * as T from 'three'
import {catalogue} from '../js/assets.js'

function check(ok,message){
  if(!ok)throw Error(message)
}
export async function inspectArt({scene,texturesReady,windows}){
  await texturesReady
  const seen=new Set(),m=new T.Matrix4()
  let cloth=0,glass=0,maxError=0
  function ratio(key,x,y){
    const error=Math.abs(x/y-1)
    check(error<.00001,key+' unequal pixel scales '+[x,y])
    maxError=Math.max(maxError,error)
  }
  scene.updateMatrixWorld()
  scene.traverse(o=>{
    const win=windows.find(w=>w.pane===o)
    const a=catalogue[win?win.glass.name:o.material?.name]
    if(!a)return
    const {w,h,key}=a,pane=a.type==='glass'
    const texture=pane?win.glass.map:o.material.map
    check(a.loaded && texture?.name===key,key+' missing texture')
    const {width,height}=texture.image
    ratio(key,width/w,height/h)
    seen.add(key)
    if(!pane){
      const {repeat}=texture
      check(o.isInstancedMesh,key+' missing instance')
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,m)
        const size=new T.Vector3().setFromMatrixScale(m.premultiply(o.matrixWorld))
        ratio(key,size.x/(w*repeat.x),size.y/(h*repeat.y))
        cloth++
      }
      return
    }
    // The physical outline must cut away the rectangular black corners. Check
    // every vertex against one uniform pixel pitch, even the pointed crown.
    const {uv,position}=o.geometry.attributes
    check(uv.count>=48 && win.glass.transmission===1 && win.glass.ior>1.45 && !o.castShadow,key+' missing custom glazing')
    const size=new T.Vector3().setFromMatrixScale(o.matrixWorld)
    const pixels=new T.Box2(),mesh=new T.Box2()
    const points=[]
    for(let i=0;i<uv.count;i++){
      const p=new T.Vector2(position.getX(i)*size.x,position.getY(i)*size.y)
      const q=new T.Vector2(uv.getX(i)*w,uv.getY(i)*h)
      mesh.expandByPoint(p);pixels.expandByPoint(q)
      points.push([p,q])
    }
    const local=mesh.getSize(new T.Vector2()),source=pixels.getSize(new T.Vector2())
    ratio(key,local.x/source.x,local.y/source.y)
    const scale=local.x/source.x
    for(const [p,q] of points){
      check(p.sub(mesh.min).distanceTo(q.sub(pixels.min).multiplyScalar(scale))<.00001,key+' UV distortion')
    }
    glass++
  })
  // A sight line from the outside ramp to each aperture must not meet
  // a gate, the old backing skin, the arch masonry or a piece of furniture.
  const opaque=[]
  scene.traverse(o=>{if(o.isMesh && o.castShadow)opaque.push(o)})
  const eye=new T.Vector3(),out=new T.Vector3(),ray=new T.Raycaster()
  let sightlines=0
  for(const win of windows){
    out.set(0,0,-1).transformDirection(win.pane.matrixWorld)
    const centre=win.pane.getWorldPosition(new T.Vector3())
    check(out.dot(centre.clone().setY(0).normalize())>.97,'inward window '+win.id)
    for(const v of [-.22,0,.22]){
      eye.copy(centre).addScaledVector(out,9.65)
      eye.y+=v*win.height
      ray.set(eye,out.clone().negate())
      ray.far=9.6
      const hits=ray.intersectObjects(opaque,false)
      check(!hits.length,'blocked opening '+win.id+' at '+hits[0]?.distance)
      sightlines++
    }
  }
  for(const key in catalogue)check(seen.has(key),'Unused scan '+key)
  check(glass===8 && seen.size===36,'Missing artwork')
  return {textures:seen.size,cloth,glass,sightlines,maxError}
}
