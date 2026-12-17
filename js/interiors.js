import * as T from 'three'
import {Surface, along, Builder, frame} from './geometry.js'
import {TAU, HALF, SILL, GLASS, glazing, INNER, BACK, DOOR, point, height, radius, ground, halls, hallsByTurn, ANNEX, DEEP, clamp} from './route.js'
import {workshopArt} from './workshops.js'
import {furnish} from './rooms.js'
import {stoneForms} from './masonry.js'
import {textiles} from './assets.js'
import {createWindows} from './windows.js'
import {ornaments} from './ornaments.js'

const SPRING=4.6
const ENTRY=-HALF-2.62

// Cut these rooms out of the annulus below the next revolution. The local
// horizontal coordinate u is measured in facade bays, not in world metres.
function shell(b,room,floor,wall,ribs,collision,windows){
  const {t,step,y}=room
  const at=u=>t+u*step
  const p=(u,d,h)=>point(at(u),d,y-height(at(u))+h)
  const width=d=>TAU*step*(radius(t)+d)
  const dist=INNER-BACK
  const base=(u,d)=>along(at(u),d,y-height(at(u)))
  function curtain(u0,u1,d,lo,hi,c) {
    const n=Math.ceil(10*(u1-u0))
    for(let j=0;j<n;j++){
      const a=u0+(u1-u0)*j/n,e=u0+(u1-u0)*(j+1)/n
      wall.quad(p(a,d,lo),p(e,d,lo),p(e,d,hi),p(a,d,hi),(e-a)*width(d),hi-lo,c,a*width(d),lo)
    }
  }
  function side(u,a,e,hi) {
    wall.quad(p(u,a,-1.15),p(u,e,-1.15),p(u,e,hi),p(u,a,hi),a-e,hi+1.15,[.37,.37,.78,.78])
  }
  function tiles(u0,u1,front,back,passage=false) {
    const n=Math.ceil((u1-u0)*16)
    for(let i=0;i<n;i++){
      const a=u0+(u1-u0)*i/n,e=u0+(u1-u0)*(i+1)/n
      for(let j=0;j<6;j++){
        const z=front+(back-front)*j/6,next=front+(back-front)*(j+1)/6
        const shade=(u,d)=>passage?.59:.51+.29*Math.min(1,(u1-Math.abs(u))*3,(d-back)*.6)
        const v=(u,d)=>passage?point(at(u),d,ground(at(u),d)-height(at(u))):p(u,d,0)
        floor.quad(v(a,z),v(e,z),v(e,next),v(a,next),width(INNER)*(e-a),z-next,
          [shade(a,z),shade(e,z),shade(e,next),shade(a,next)],a*width(INNER),-z)
      }
    }
  }
  function vault(u,half,a,e,h){
    const seg=20
    const arc=(j,d,offset=0)=>{
      const phi=Math.PI*j/seg
      const y=h+Math.sin(phi)*(width(d)*half-offset)
      if(d===GLASS){
        // The vault terminates on the flat window wall, not farther out
        // on the curved ramp. Both endpoints follow the same jambs.
        const left=p(-half,d,y),right=p(half,d,y)
        return left.map((v,i)=>v+(right[i]-v)*(.5+.5*Math.cos(phi)))
      }
      return p(u+half*Math.cos(phi),d,y)
    }
    for(let j=0;j<seg;j++){
      const w=Math.PI*half*width(a)/seg
      wall.quad(arc(j,a),arc(j+1,a),arc(j+1,e),arc(j,e),w,a-e,.69,j*w)
    }
  }
  tiles(-1.5,1.5,INNER,BACK)
  if(!room.annex) curtain(-1.5,1.5,BACK,-.13,9,[.49,.49,.81,.81])
  else{
    const {gate}=room.annex
    const span=gate*width(BACK)*2
    const spring=2.78
    curtain(-1.5,-gate,BACK,-.13,11,[.53,.53,.87,.87])
    curtain(gate,1.5,BACK,-.13,11,[.53,.53,.87,.87])
    for(let j=0;j<20;j++){
      const a=j*Math.PI/20,e=(j+1)*Math.PI/20
      const arc=(k,y=spring+span*.5*Math.sin(k))=>p(gate*Math.cos(k),BACK,y)
      wall.quad(arc(a),arc(e),arc(e,11),arc(a,11),span*.5*(Math.cos(a)-Math.cos(e)),11-spring,.74)
    }
    b.at(base(0,BACK))
    b.put('rim','block',[0,spring,0],[span-.12,span-.12,.54],.96)
    for(const s of [-1,1]){
      b.box('stone',s*(span/2+.12),spring/2,0,.34,spring,.49)
      for(const h of [.16,spring]) b.box('block',s*(span/2+.12),h,0,.52,.32,.66)
    }
    tiles(-ANNEX,ANNEX,BACK,DEEP)
    for(const s of [-1,1]) side(s*ANNEX,BACK,DEEP,4.21)
    curtain(-ANNEX,ANNEX,DEEP,-.13,11,[.48,.48,.92,.92])
    vault(0,ANNEX,BACK,DEEP,4.2)
    // Exposed oak tie beams and corbels across the wider, single nave.
    for(const d of [BACK-1.2,DEEP+5,DEEP+1]){
      if(room.annex.kind==='chapel' && d===DEEP+1)continue
      b.at(base(0,d))
      const chapel=room.annex.kind==='chapel'
      const w=width(d)*ANNEX
      // Raise the ties in the chapel to clear both the rose and the tapestry.
      const rise=chapel?1.55:0,high=4.53+rise
      const half=Math.sqrt(w*w-(high-4.2)**2)
      b.box('timber',0,high,0,half*2,.29,.23)
      for(const s of [-1,1]){
        b.beam('timber',[s*(w-.23),3+rise*.63,0],[s*(w-2.1),high,0],.23)
        b.box('timber',s*(w-.16),3.69+rise*.55,0,.27,1.67-rise*.14,.31)
      }
    }
  }
  for(const s of [-1,1]) {
    side(1.5*s,INNER,BACK,9)
    const u=s
    tiles(u-DOOR,u+DOOR,SILL,INNER,true)
    const spring=3.87
    for(const k of [-1,1]){
      side(u+k*DOOR,ENTRY,INNER,spring)
      const lo=u+(k<0?-.5:DOOR),hi=u+(k<0?-DOOR:.5)
      curtain(lo,hi,ENTRY,-1,15,.72)
      curtain(lo,hi,INNER,-.28,9,.72)
    }
    // Fill the spaces above each curved passage without closing its arch.
    for(const d of [ENTRY,INNER]){
      const top=d===ENTRY?15:9
      for(let j=0;j<20;j++){
        const x=i=>u+DOOR*Math.cos(Math.PI*i/20)
        const bend=i=>p(x(i),d,spring+width(d)*DOOR*Math.sin(Math.PI*i/20))
        wall.quad(bend(j),bend(j+1),p(x(j+1),d,top),p(x(j),d,top),
          (x(j)-x(j+1))*width(d),top-spring,.74,-x(j)*width(d))
      }
      b.at(base(u,d))
      const w=2*DOOR*width(d)
      b.put('rim','block',[0,spring,0],[w-.18,w-.18,.43],.79)
      for(const k of [-1,1]) {
        b.box('block',k*(.54*w-.08),(spring-1.1)/2,0,.09*w,spring+1.1,.4,.81)
        b.box('block',k*(.54*w-.08),spring,0,.15*w,.27,.58,.9)
      }
    }
    vault(u,DOOR,ENTRY,INNER,spring)
  }
  if(glazing[room.kind]){
    // The window jambs sit on the chord between the two passage walls.
    // +Z in the window frame points into the tower and -Z towards the sun.
    const [x,,z]=p(.5,GLASS,0),[X,,Z]=p(-.5,GLASS,0)
    const center=frame((X+x)/2,y,(Z+z)/2,Math.atan2(z-Z,X-x))
    windows.facade(room,center,Math.hypot(X-x,Z-z))
    tiles(-.5,.5,GLASS+.29,INNER)
    vault(0,.5,GLASS,INNER,SPRING)
    for(const s of [-1,1])side(s*.5,ENTRY,INNER,10)
    // Close the inaccessible spandrel above the arcade.
    curtain(-.5,.5,ENTRY,13,20,.69)
    curtain(-.5,.5,GLASS+.24,-1.1,.29,.74)
  }else curtain(-.5,.5,INNER,-.15,9,.64)
  for(const u of [-1,0,1]) {
    vault(u,.5,INNER,BACK,SPRING)
    // Transverse stone ribs follow the narrowing span of each barrel vault.
    for(const d of [INNER-.32,(INNER+BACK)/2,BACK+.33]){
      const w=width(d)
      for(let j=0;j<18;j++){
        const v=(k,z,offset)=>{
          const phi=Math.PI*k/18
          const r=.5-offset/w
          return p(u+r*Math.cos(phi),z,SPRING+r*width(z)*Math.sin(phi))
        }
        for(const side of [-1,1]){
          const z=d+side*.16
          ribs.quad(v(j,z,0),v(j+1,z,0),v(j+1,z,.24),v(j,z,.24),w*.087,.24,.82+(j%3)*.07)
        }
        ribs.quad(v(j,d+.16,.24),v(j+1,d+.16,.24),v(j+1,d-.16,.24),v(j,d-.16,.24),w*.087,.32,.72)
      }
    }
  }
  for(const u of [-1.5,-.5,.5,1.5]){
    for(const d of [INNER-.32,(INNER+BACK)/2,BACK+.33]){
      b.at(base(u,d))
      b.box('stone',0,SPRING/2,0,.61,SPRING,.61,.85)
      for(const h of [.19,SPRING-.17]) b.box('block',0,h,0,.91,.39,.91,.91)
      b.box('block',0,.54,0,.74,.31,.74,.74)
      collision.add(at(u),d,.94,.94)
    }
  }
  // Above the curved ceiling the flat slab closes the void to daylight.
  for(let i=0;i<12;i++){
    const a=-1.5+i/4,e=a+.25
    wall.quad(p(a,INNER,8.99),p(e,INNER,8.99),p(e,BACK,8.99),p(a,BACK,8.99),2,dist,.5)
  }
  return {base,at,width}
}

export function interiors(b,collision){
  const floor=new Surface(),wall=new Surface(),ribs=new Surface()
  const drives=[],details=[]
  // A moving assembly keeps local coordinates and shares the static materials.
  function rotate(origin,axis,speed,build){
    const pivot=new T.Group(),part=new T.Group()
    pivot.applyMatrix4(b.base.clone().multiply(frame(...origin)))
    const local=new Builder(part,b.mats)
    build(local)
    local.flush()
    pivot.add(part)
    b.scene.add(pivot)
    drives.push(time=>{part.rotation[axis]=time*speed})
  }
  const art=workshopArt(b)
  ornaments(b)
  const assets=textiles(b),windows=createWindows(b,assets)
  stoneForms(b)
  for(const room of halls){
    const plan=shell(b,room,floor,wall,ribs,collision,windows)
    // Keep high-detail props batched per room. The shell, portal and flags
    // remain visible from anywhere on the tower.
    let target=b.scene
    if(['mason','bakery','store','music','sail','charts'].includes(room.kind)){
      target=new T.Group()
      target.name=room.kind+' furnishings'
      b.scene.add(target)
      details.push({room,target})
    }
    furnish(b,collision,room,plan,art,rotate,target)
  }
  floor.draw(b.scene,b.mats.paving).name='workshop floors'
  for(const [surface,key] of [[wall,'brick'],[ribs,'block']]){
    const mat=b.mats[key].clone()
    mat.side=T.DoubleSide
    surface.draw(b.scene,mat).name='workshop '+key
  }
  // Move two small lights between occupied halls, keeping the shader and
  // draw budget constant. Other lanterns use lit panes and baked shading.
  const lights=[new T.PointLight(0xffac50,0,10,1.7),new T.PointLight(0xffc477,0,8,1.8)]
  b.scene.add(...lights)
  let first=true
  function illuminate(player,time){
    for(const drive of drives)drive(time)
    for(const {room,target} of details){
      target.visible=first || !player.overview && Math.abs(player.t-room.t)<4*room.step
    }
    first=false // bake all furniture into the single static sunlight shadow map
    const hall=hallsByTurn[Math.floor(player.t)]?.find(h=>Math.abs(player.t-h.t)<2.3*h.step)
    const u=hall?(player.t-hall.t)/hall.step:Infinity
    const near=!player.overview && hall && Math.abs(u)<2.3
    assets.update(near?hall:null,time)
    const active=windows.update(near?hall:null,player,time)
    if(!near){
      for(const light of lights) light.intensity=0
      return active
    }
    const door=hall.doors[Number(u>0)]
    const flagship=hall.kind==='charts'||hall.kind==='sail'
    lights[0].position.set(...point(hall.t,-18.7,flagship?4.26:3.65))
    const rear=hall.annex && player.d<-18
    if(rear) lights[1].position.set(...point(hall.t,DEEP+5,3.55))
    else lights[1].position.set(...point(door,-10.7,ground(door,-10.7)-height(door)+3.55))
    const fade=Math.min(1,(2.3-Math.abs(u))*1.5)
    lights[0].intensity=fade*((glazing[hall.kind]?15:flagship?23:30)+Math.sin(time*4)*1.1+Math.sin(time*9)*.48)
    const strength=rear?clamp((-player.d-18)*.26,0,1)*44:
      Math.min(1,Math.abs(u)*2,clamp((player.d+18)*.46,0,1))*17
    lights[1].intensity=fade*strength*(1+.035*Math.sin(time*3.33))
    return active
  }
  illuminate.windows=windows.windows
  illuminate.texturesReady=assets.start()
  return illuminate
}
