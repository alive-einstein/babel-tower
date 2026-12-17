import * as T from 'three'
import {lily} from './carvings.js'
import {frame} from './geometry.js'
import {random} from './textures.js'

// The same carving appears first as the mason's keystone study and later
// at full size. The depth varies across the actual face of the stone.
function lilyPanel(){
  const g=new T.PlaneGeometry(1,1,63,63)
  const p=g.attributes.position,colors=[]
  for(let i=0;i<p.count;i++){
    const h=lily[(63-Math.floor(i/64))*64+i%64]/255
    p.setZ(i,.125*h-.014)
    const s=.69+.49*Math.sqrt(h)
    colors.push(s,s,s)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}

// Sample a chipped, bevelled block in object space. Noise is a function of
// position so the six faces meet exactly, including along a broken corner.
function ashlar(){
  const g=new T.BoxGeometry(1,1,1,15,15,15)
  const p=g.attributes.position,cols=[]
  const inner=new T.Vector3(),pt=new T.Vector3()
  for(let i=0;i<p.count;i++){
    pt.fromBufferAttribute(p,i)
    const {x,y,z}=pt
    const nick=Math.max(0,.18-Math.hypot(x+.49,y-.47,z-.49))*.57+
      Math.max(0,.13-Math.hypot(x-.47,y-.48,z-.13))*.27
    const rough=Math.sin(x*56+z*39)*Math.cos(y*47+z*41)+.5*Math.cos(x*28-y*76)
    inner.copy(pt).clampScalar(-.426,.426)
    pt.sub(inner).setLength(.074+.006*rough-nick*.54).add(inner)
    p.setXYZ(i,pt.x,pt.y,pt.z)
    const shade=.86+rough*.047+pt.y*.19-nick*1.8
    cols.push(shade,shade,shade)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  g.computeVertexNormals()
  return g
}

function wedge(){
  const shape=new T.Shape()
  const dx=Math.tan(Math.PI/26)
  shape.moveTo(-dx*.69+.012,.69)
  shape.lineTo(dx*.69-.012,.69)
  shape.lineTo(dx*.924-.012,.924)
  shape.lineTo(-dx*.924+.012,.924)
  shape.closePath()
  return new T.ExtrudeGeometry(shape,{depth:.408,bevelThickness:.011,bevelSize:.009,bevelSegments:1})
}

function capital(){
  const section=[[.001,0],[.42,0],[.42,.084],[.359,.125],[.357,.188],[.311,.221],
    [.3,.706],[.34,.743],[.34,.784],[.407,.842],[.488,.986],[.553,1.01],[.555,1.093],[0,1.093]]
  const g=new T.LatheGeometry(section.map(a=>new T.Vector2(...a)),112)
  const p=g.attributes.position,cols=[]
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),a=Math.atan2(p.getX(i),p.getZ(i))
    const flute=y>.2 && y<.73?Math.sin(a*8)**2:0
    const r=1-.112*flute
    p.setXYZ(i,p.getX(i)*r,y,p.getZ(i)*r)
    const s=.99-.29*flute
    cols.push(s,s,s)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  g.computeVertexNormals()
  return g
}
export function stoneForms(b){
  b.forms.lily=lilyPanel()
  b.forms.ashlar=ashlar()
  b.forms.wedge=wedge()
  b.forms.capital=capital()
}

function archStudy(b){
  for(let j=-6;j<=6;j++){
    const angle=j*Math.PI/13
    b.put('wedge','block',[0,.255,0],[1,1,j===0?1.16:1],j===0?1.24:.86+(j+6)%4*.079,[0,0,angle])
  }
  for(const s of [-1,1]){
    b.put('ashlar','block',[s*.806,.127,0],[.265,.254,.474])
    b.box('timber',s*.413,.382,0,.062,.764,.155)
    b.beam('timber',[0,.09,0],[s*.414,.753,0],.045)
  }
  for(let j=0;j<17;j++){
    const a=Math.PI*(j+.5)/17
    b.box('timber',.638*Math.cos(a),.255+.638*Math.sin(a),0,.085,.113,.22,.89,[0,0,a])
  }
  b.box('timber',0,.063,0,1.37,.126,.213)
  b.box('timber',0,.495,0,.071,.829,.177)
  b.put('lily','block',[0,1.049,.251],[.151,.19,.21])
}

function medallion(b){
  b.put('ashlar','block',[0,.552,0],[1.22,1.104,.488])
  b.put('hoop','block',[0,.552,.244],[.89,.054,.89],.89,[Math.PI/2,0,0])
  b.put('wheel','block',[0,.552,.279],[.965,.965,.94],1.16)
  b.put('lily','block',[0,.552,.273],[.65,.65,1])
}

// The workbench top is 1.065 m above the floor.
export function masonsBench(b){
  const base=b.base
  b.at(base.clone().multiply(frame(-.24,1.065,-.284)))
  archStudy(b)
  b.at(base.clone().multiply(frame(-.89,1.065,.525,-.32)))
  b.put('rod','timber',[.046,.069,0],[.083,.674,.083],.81,[0,0,Math.PI/2])
  b.put('rod','plank',[-.258,.1,0],[.203,.348,.203],1,[Math.PI/2,0,0])
  for(const z of [-.12,.12])b.put('rod','iron',[-.258,.1,z],[.208,.029,.208],1,[Math.PI/2,0,0])
  b.at(base)
  b.put('ashlar','block',[.082,1.193,.388],[.67,.256,.389],.94,[0,-.095,0])
  b.put('ashlar','block',[.99,1.244,-.596],[.618,.358,.376],.88)
  for(let i=0;i<2;i++){
    b.put('rod','iron',[.024+i*.26,1.095,.668+i*.084],[.049,.495,.049],1,[0,0,Math.PI/2])
    b.box('iron',-.235+i*.26,1.092,.668+i*.084,.063,.026,.061)
  }
  const rng=random(141)
  for(let j=0;j<32;j++){
    const size=.018+rng()*.038
    b.put('ball','block',[rng()*.98-.46,1.065+.22*size,.027+.135*rng()],
      [size,.61*size,.83*size],.69+rng()*.52,[0,j*1.8,.11])
  }
}

export function galleryStone(b,index,sign){
  const base=b.base
  b.at(base.clone().multiply(frame(0,1.45,0,-sign*Math.PI*.37)))
  if(index===0)medallion(b)
  if(index===1){
    b.at(b.base.clone().scale(new T.Vector3(.73,.73,.87)))
    archStudy(b)
  }
  if(index===2){
    b.put('capital','block',[0,0,0],[1,1,1])
    b.put('ashlar','block',[0,1.162,0],[1.173,.139,1.173],1.13)
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6
      b.put('round','block',[.432*Math.sin(a),.901,.432*Math.cos(a)],[.174,.27,.101],1.12,[-.46,a,0])
    }
  }
  b.at(base)
}
