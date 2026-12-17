import * as T from 'three'
import {random} from './textures.js'
import {point,angle} from './route.js'

export const V=(...a)=>new T.Vector3(...a)
export const tint=(color,scale=1)=>new T.Color(color).multiplyScalar(scale)
const up=V(0,1,0),white=tint(0xffffff)
export function frame(x,y,z,yaw=0) {
  return new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z)
}
export const along=(t,d=0,h=0)=>frame(...point(t,d,h),angle(t))

// Concatenate non-repeating surfaces with UVs in metres and baked recess shading.
export class Surface {
  p=[];uv=[];colors=[];idx=[]
  vertex(pos,u,v,col) {
    this.p.push(...pos); this.uv.push(u,v)
    const c=typeof col==='number'?white.clone().multiplyScalar(col):col
    this.colors.push(c.r,c.g,c.b)
  }
  quad(a,b,c,d,w,h,color=1,u=0,v=0) {
    const n=this.p.length/3,cc=Array.isArray(color)?color:[color,color,color,color]
    this.vertex(a,u,v,cc[0]);this.vertex(b,u+w,v,cc[1]);this.vertex(c,u+w,v+h,cc[2]);this.vertex(d,u,v+h,cc[3])
    this.idx.push(n,n+1,n+2,n,n+2,n+3)
  }
  geometry(){
    const g=new T.BufferGeometry()
    for(const [key,data,n] of [['position',this.p,3],['uv',this.uv,2],['color',this.colors,3]])
      g.setAttribute(key,new T.Float32BufferAttribute(data,n))
    g.setIndex(this.idx);g.computeVertexNormals()
    return g
  }
  draw(scene,mat,shadow=true){
    if(!this.idx.length) return
    const mesh=new T.Mesh(this.geometry(),mat)
    mesh.castShadow=shadow;mesh.receiveShadow=true
    scene.add(mesh);return mesh
  }
}

function arch(top,rim=false) {
  // Unit semicircle with a genuine intrados. Positive Z points out of the facade.
  const g=new Surface(),N=rim?13:16
  for(let i=0;i<N;i++){
    const a=Math.PI*i/N,b=Math.PI*(i+1)/N
    const polar=(a,r,z)=>[r*Math.cos(a),r*Math.sin(a),z]
    const p=(a,z)=>polar(a,.5,z)
    const q=(a,z)=>rim?polar(a,.59,z):[.5*Math.cos(a),top,z]
    const tone=rim?.82+(i*7%5)*.055:1
    const front=[p(a,.5),q(a,.5),q(b,.5),p(b,.5)]
    if(rim) g.quad(...front,.09,.13,tone)
    else {
      const n=g.p.length/3
      for(const v of front) g.vertex(v,v[0],v[1],1)
      g.idx.push(n,n+1,n+2,n,n+2,n+3)
    }
    g.quad(p(b,-.5),q(b,-.5),q(a,-.5),p(a,-.5),.12,.13,tone)
    g.quad(p(a,-.5),p(a,.5),p(b,.5),p(b,-.5),1,.12,[.43,.82,.82,.43])
    g.quad(q(b,-.5),q(b,.5),q(a,.5),q(a,-.5),1,.13,tone)
  }
  if(rim) for(const a of [0,Math.PI]) {
    const s=Math.cos(a)
    g.quad([s*.5,0,-.5],[s*.59,0,-.5],[s*.59,0,.5],[s*.5,0,.5],.09,1)
  }
  return g.geometry()
}
function unitBox(){
  const g=new T.BoxGeometry(),attr=g.attributes.position,cols=[]
  for(let i=0;i<attr.count;i++){
    const c=attr.getY(i)<0?.81:1
    cols.push(c,c,c)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  return g
}
function colorize(geo) {
  if(!geo.attributes.color) geo.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3))
  return geo
}
export class Builder {
  constructor(scene,mats,seed=455) {
    this.scene=scene;this.mats=mats;this.rng=random(seed)
    this.forms={box:unitBox(), arch:arch(.61), rim:arch(.6,true),
      rod:new T.CylinderGeometry(.5,.5,1,8),cone:new T.CylinderGeometry(.03,.5,1,8),
      wheel:new T.TorusGeometry(.47,.035,5,24),ball:new T.IcosahedronGeometry(.5,0),
      barrel:new T.CylinderGeometry(.42,.42,1,12,2),hoop:new T.CylinderGeometry(.5,.5,1,12),
      spike:new T.ConeGeometry(.5,1,4,1,false,Math.PI*.25)}
    const attr=this.forms.barrel.attributes.position
    for(let i=0;i<attr.count;i++) if(Math.abs(attr.getY(i))<.1) attr.setXYZ(i,attr.getX(i)*1.2,0,attr.getZ(i)*1.2)
    this.forms.barrel.computeVertexNormals()
    this.chimneys=[];this.groups=new Map(); this.base=new T.Matrix4();this.target=scene;this.shadow=true
  }
  at(matrix=new T.Matrix4()){ this.base=matrix;return this }
  put(form,mat,xyz,size,col=1,rot,extra) {
    const key=[this.target.id,form,mat,this.shadow].join('/')
    if(!this.groups.has(key)) this.groups.set(key,{form,mat,target:this.target,shadow:this.shadow,instances:[]})
    const quat=rot?.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0]),'YXZ'))
    const m=new T.Matrix4().compose(V(...xyz),quat,V(...size)).premultiply(this.base)
    if(extra) m.multiply(extra)
    this.groups.get(key).instances.push([m,typeof col==='number' ? white.clone().multiplyScalar(col):col])
  }
  box(mat,x,y,z,w,h,d,c=1,rot){this.put('box',mat,[x,y,z],[w,h,d],c,rot)}
  beam(mat,a,b,w,d=w,c=1,shape='box') {
    const v=V(...b).sub(V(...a)),len=v.length()
    const q=new T.Quaternion().setFromUnitVectors(up,v.normalize())
    this.put(shape,mat,V(...a).lerp(V(...b),.5).toArray(),[w,len,d],c,q)
  }
  flush(){
    for(const {form,mat,shadow,instances,target} of this.groups.values()){
      const mesh=new T.InstancedMesh(colorize(this.forms[form]),this.mats[mat],instances.length)
      instances.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
      mesh.castShadow=shadow;mesh.receiveShadow=true
      target.add(mesh)
    }
    this.groups.clear()
  }
}
