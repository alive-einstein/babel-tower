// Open /?debug and run await import('./tests/scene.js') in the console.
import {direction,point,move,MIN,END,TOP,stations,TAU,START,height,radius,ground} from '../js/route.js'
import * as THREE from 'three'
import {inspectArt} from './art.js'
import {testWorkshops} from './workshops.js'

const {scene,collision}=window.babel
const check=(condition,msg)=>{ if(!condition) throw Error(msg) }
export function walk() {
  const p={t:stations[0],d:0,yaw:direction(stations[0])}
  const steps=[]
  for(const s of [1,-1]){
    let n=0
    while(s===1?p.t<END-.003:p.t>MIN){
      const t=p.t
      move(p,s,0,12.7/120,collision)
      check((p.t-t)*s>0,'blocked at '+t)
      check(Math.abs(p.d)<.001,'obstacle at '+t)
      n++
    }
    check(height(p.t)===(s===1?TOP:0),'landing height')
    steps.push(n)
  }
  return steps
}
// Check transformed triangles against a vertical player column. Only nearby
// instances make it to the ray tests, including props based on adjacent turns.
export function clearances(){
  const m=new THREE.Matrix4(), pos=new THREE.Vector3(), probe=new THREE.Raycaster()
  const hits=[],suspects=[]
  const mesh=new THREE.Mesh()
  const column=new THREE.Vector3(0,1,0)
  probe.near=0;probe.far=2.8
  const test=new THREE.MeshBasicMaterial({side:THREE.DoubleSide})
  scene.traverse(obj=>{
    if(!obj.isInstancedMesh)return
    mesh.geometry=obj.geometry;mesh.material=test
    if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere()
    for(let i=0;i<obj.count;i++){
      obj.getMatrixAt(i,m);m.premultiply(obj.matrixWorld)
      const rad=m.getMaxScaleOnAxis()*mesh.geometry.boundingSphere.radius
      pos.copy(mesh.geometry.boundingSphere.center).applyMatrix4(m)
      const r=Math.hypot(pos.x,pos.z)
      if(r>103+rad || r<19-rad || pos.y+rad<0 || rad>45) continue
      const a=(Math.atan2(pos.x,pos.z)-START)/TAU
      const t=a+Math.round((101-r)/11.6-a)
      for(const u of [t-1,t,t+1]) {
        if(u<MIN-.06||u>END+.06||Math.abs(r-radius(u))>rad+.6||pos.y+rad<height(u)-1||pos.y-rad>height(u)+4)continue
        const scale=TAU*radius(u)
        let crossed=false
        mesh.matrixWorld.copy(m)
        for(let x=-rad-.4;x<=rad+.4 && !crossed;x+=.38){
          const tt=u+x/scale
          if(tt<MIN||tt>END-.003) continue
          for(const d of [-.36,0,.36]){
            probe.set(new THREE.Vector3(...point(tt,d,.12)),column)
            hits.length=0;mesh.raycast(probe,hits)
            if(hits.length){
              suspects.push([+tt.toFixed(4),+hits[0].distance.toFixed(3),obj.geometry.type, i, pos.toArray().map(k=>+k.toFixed(1))])
              crossed=true;break
            }
          }
        }
      }
    }
  })
  test.dispose()
  return suspects
}
function indoorClearance(){
  const samples=[],area=new THREE.Sphere(),test=new THREE.MeshBasicMaterial({side:THREE.DoubleSide})
  const ray=new THREE.Raycaster(undefined,new THREE.Vector3(0,1,0),.1,2.98)
  const info=testWorkshops(collision,xyz=>samples.push(new THREE.Vector3(...xyz)))
  const probe=new THREE.Mesh(undefined,test),hits=[],issues=[]
  scene.traverse(obj=>{
    if(!obj.isMesh || !(obj.isInstancedMesh || obj.name.startsWith('workshop ') || obj.parent.name.startsWith('window ')))return
    probe.geometry=obj.geometry
    if(!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere()
    for(let i=0;i<(obj.count||1);i++){
      const m=probe.matrixWorld
      m.identity()
      if(obj.isInstancedMesh) obj.getMatrixAt(i,m)
      m.premultiply(obj.matrixWorld)
      area.copy(obj.geometry.boundingSphere).applyMatrix4(m)
      if(area.radius>45 && obj.isInstancedMesh)continue
      const center=area.center
      for(const sample of samples){
        if(Math.abs(sample.y+1.5-center.y)>area.radius+1.5 ||
          Math.abs(sample.x-center.x)>area.radius || Math.abs(sample.z-center.z)>area.radius) continue
        ray.ray.origin.copy(sample)
        hits.length=0
        probe.raycast(ray,hits)
        if(hits.length) {
          issues.push([obj.name||obj.geometry.type,center.toArray(),sample.toArray(),hits[0].distance])
          break
        }
      }
    }
  })
  test.dispose()
  return {...info,samples:samples.length,issues}
}
export const result={steps:walk(),intersections:clearances(),floor:support(),workshops:indoorClearance(),art:await inspectArt(window.babel)}
console.log('Route inspection',JSON.stringify(result).slice(0,2000))

// Project the generated road triangles onto the XZ plane, bucket them by angle,
// and compare the height of the nearest surface to the analytic controller.
export function support(){
  const cells=Array.from({length:360},()=>[])
  const bucket=(x,z)=>Math.floor((Math.atan2(x,z)+TAU)*360/TAU)%360
  for(const name of ['paving','bridges','apron','workshop floors']) {
    const g=scene.getObjectByName(name).geometry
    const vertex=i=>new THREE.Vector3().fromBufferAttribute(g.attributes.position,g.index.getX(i))
    for(let i=0;i<g.index.count;i+=3) {
      const a=vertex(i),b=vertex(i+1),c=vertex(i+2)
      const u=b.clone().sub(a),v=c.clone().sub(a),det=u.x*v.z-u.z*v.x
      if(Math.abs(det)<1e-7)continue
      let lo=360,hi=0
      const shift=180-bucket(a.x,a.z)
      for(const pt of [a,b,c]){
        const k=(bucket(pt.x,pt.z)+shift+360)%360
        lo=Math.min(lo,k);hi=Math.max(hi,k)
      }
      for(let k=lo;k<=hi;k++)cells[(k-shift+360)%360].push({a,u,v,det})
    }
  }
  let maxError=0,samples=0
  for(let i=0;i<=16000;i++){
    const t=MIN+(END-.003-MIN)*i/16000
    for(const d of [-30,-3.8,0,4.5,30]){
      const p={t,d}
      collision.bounds(p)
      collision.resolve(p)
      const [x,,z]=point(p.t,p.d), y=ground(p.t,p.d)
      let err=Infinity
      for(const {a,u,v,det} of cells[bucket(x,z)]){
        const s=((x-a.x)*v.z-(z-a.z)*v.x)/det
        const h=((z-a.z)*u.x-(x-a.x)*u.z)/det
        if(s<-.0001||h<-.0001||s+h>1.0001)continue
        err=Math.min(err,Math.abs(a.y+u.y*s+v.y*h-y))
      }
      check(err<.015,'bad floor '+[p.t,p.d,err])
      maxError=Math.max(maxError,err);samples++
    }
  }
  return {samples,maxError}
}
