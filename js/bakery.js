import * as T from 'three'
import {bread} from './carvings.js'
import {clamp} from './route.js'
import {random} from './textures.js'
import {tint} from './geometry.js'

// SculptGL vertex displacements mapped over the upper crust. Index the rings
// rather than duplicating each face so the skin stays smooth around the cuts.
function loaf(round){
  const n=56,rows=22,positions=[],uv=[],colors=[],indices=[]
  const rng=random(round?85:54)
  const brown=tint(round?0x934619:0xb85119),amber=tint(0xe79444),flour=tint(0xffdf91)
  for(let row=0;row<=rows;row++){
    const a=Math.max(0,row-3)/(rows-3)*Math.PI/2
    const radius=row===rows?0:([0,.69,.915][row]??Math.cos(a))
    const h=[0,0,.089][row]??(.29+.71*Math.sin(a))
    for(let i=0;i<n;i++){
      const theta=i*Math.PI*2/n
      const x=radius*Math.cos(theta),z=radius*Math.sin(theta)
      const sample=v=>Math.round(clamp(31.5+v*40,0,63))
      const cut=round?Math.max(0,1-Math.min(Math.abs(x+.15*z),Math.abs(z-.15*x))*6.3):
        bread[sample(x)+64*sample(z)]/255
      const groove=cut*clamp((h-.58)*5,0,1)*Math.min(1,(1-radius)*6)
      const crust=1+radius*(.022*Math.sin(3*theta)+.019*Math.cos(5*theta)+.01*Math.cos(9*theta))
      const fleck=(rng()-.5)*Math.min(1,radius*10)
      const y=h-.138*groove**1.55+.03*Math.sin(groove*Math.PI*1.6)+
        h*(fleck*.032+.03*radius*Math.sin(6*theta))
      positions.push(.5*x*crust,y,.5*z*crust)
      uv.push(x*.5+.5,.5-z*.5)
      const col=brown.clone().lerp(amber,.21+.48*(1-h)).lerp(flour,groove*.96)
      col.multiplyScalar((.74+.3*Math.min(1,h*2))*(1+fleck*.21))
      colors.push(col.r,col.g,col.b)
      if(row){
        const v=row*n+i,w=row*n+(i+1)%n
        if(row>1)indices.push(v-n,v,w-n)
        if(row<rows)indices.push(w-n,v,w)
      }
    }
  }
  const g=new T.BufferGeometry()
  for(const [name,data,size] of [['position',positions,3],['color',colors,3],['uv',uv,2]]){
    g.setAttribute(name,new T.Float32BufferAttribute(data,size))
  }
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function bakeryTable(b){
  b.forms.rye=loaf(true)
  b.forms.wheat=loaf(false)
  const rng=random(1503)
  const lay=(type,x,y,z,w,h,d,yaw)=>{
    b.put('sheet','contact',[x,y+.004,z],[w*1.32,d*1.39,1],1,[-Math.PI/2,yaw,0])
    b.put(type,'crust',[x,y,z],[w,h,d],.84+rng()*.27,[0,yaw,0])
  }
  b.box('plank',-.5,1.034,0,2.25,.068,1.51,1.53)
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const x=-1.222+i*.72,z=-.48+j*.48
    const turn=(rng()-.5)*.36
    if((i+j*2)%4===2)lay('rye',x,1.068,z,.46,.237,.435,turn)
    else lay('wheat',x,1.068,z,.625+rng()*.055,.185+rng()*.055,.38,turn)
  }
  // Low wicker tray with a thick braided rim, small rolls and a dusting of flour.
  b.put('hoop','straw',[1.14,1.048,-.225],[.873,.096,.89],.68)
  for(let i=0;i<5;i++){
    const w=.88+i*.027
    b.put('wheel','straw',[1.14,1.055+i*.047,-.225],[w,w,.76],i%2?.78:1,[Math.PI/2,0,0])
  }
  for(let i=0;i<28;i++){
    const a=Math.PI*i/14
    b.beam('straw',[1.14+.415*Math.sin(a),1.051,-.225+.415*Math.cos(a)],
      [1.14+.466*Math.sin(a),1.246,-.225+.466*Math.cos(a)],.023,.023,.68,'rod')
  }
  for(const k of [-1,1])for(const j of [-1,1]){
    lay('rye',1.14+k*.154,1.096,-.225+j*.154,.296,.207,.295,k*.55)
  }
  lay('wheat',1.14,1.264,-.225,.45,.168,.268,.26)
  lay('wheat',1.11,1,.544,.78,.201,.319,-.11)
  for(let i=0;i<65;i++){
    const x=-1.57+2.1*rng(),z=.718+rng()*.099,r=.004+rng()*.008
    b.put('ball','plain',[x,z>.756?1.006:1.074,z],[r*2,r,r*1.7],tint(0xf2cf95))
  }
}
