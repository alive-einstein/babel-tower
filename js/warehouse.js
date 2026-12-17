import * as T from 'three'
import {frame,tint} from './geometry.js'
import {barrel,lantern} from './workshops.js'
import {random} from './textures.js'

const sides=[-1,1],metal=tint(0x654c33)
const cloth=[0xb63c2b,0xe2c79c,0x315f70,0xc08c39,0x4b674e].map(c=>tint(c))

// Chests have a real cavity and a separate lid pivot at the rear edge.
// A closed chest occupies 1.22 × .84 × .94 m including its ironwork.
function chest(b,rng,cargo){
  const origin=b.base,shade=.62+rng()*.64
  const iron=rng()>.52
  const rib=iron?'iron':'timber'
  b.box('plank',0,.05,0,1.15,.10,.83,shade*.6)
  for(const k of sides){
    for(let j=0;j<4;j++){
      const y=.18+.16*j
      b.box('plank',0,y,k*.39,1.15,.156,.064,shade*(.82+.28*rng()))
      b.box('plank',k*.543,y,0,.065,.156,.715,shade*(.87+.25*rng()))
    }
    for(const x of [-.485,.485]){
      b.box(rib,x,.37,k*.443,.096,.73,.044)
      for(const h of [.105,.65])b.put('ball','iron',[x,h,k*.469],[.057,.057,.032],1.2)
    }
    b.box('iron',k*.59,.485,0,.046,.131,.34,.78)
    b.put('wheel','iron',[k*.616,.398,0],[.193,.28,.29],1,[0,Math.PI/2,0])
  }
  if(!iron) b.beam('timber',[-.44,.073,.444],[.44,.67,.444],.091,.047,1.2)
  b.box('iron',0,.67,.439,.123,.125,.029)
  b.box('plain',0,.69,.46,.066,.06,.04,metal)
  const hinge=frame(0,.742,-.423)
  if(cargo)hinge.makeRotationX(-1.85).setPosition(0,.742,-.423)
  b.at(origin.clone().multiply(hinge))
  for(let j=0;j<5;j++) b.box('plank',0,.035,.085+.17*j,1.163,.07,.167,shade)
  for(const k of sides){
    b.box(rib,k*.485,.084,.417,.096,.028,.855)
    b.put('rod','iron',[k*.407,.014,0],[.072,.224,.072],1,[0,0,Math.PI/2])
  }
  b.box('iron',0,.012,.863,.07,.13,.036)
  b.at(origin)
  if(!cargo)return
  if(cargo==='bricks'){
    for(let j=0;j<4;j++)for(let i=-1;i<=1;i++)for(let k=-1;k<=1;k++){
      if(j===3 && (i+k===2 || i===-1 && !k))continue
      b.box('brick',i*.325,.19+j*.18,k*.216,.314,.176,.205,.83+.44*rng())
    }
  }else if(cargo==='linen'){
    for(let i=-2;i<=2;i++){
      const h=.67+rng()*.28
      b.put('rod','sail',[i*.196,.1+h/2,-.158],[.194,h,.194],cloth[i+2])
      b.put('rod','timber',[i*.196,.113+h,-.158],[.096,.028,.096],.53)
    }
    for(let j=0;j<4;j++)b.box('sail',0,.188+.174*j,.154,.89,.17,.294,cloth[j])
  }else if(cargo==='rope'){
    b.put('coil','straw',[0,0,0],[1,1,1])
    b.box('timber',0,.388,0,.548,.57,.29)
  }else{
    for(let i=-1;i<=1;i++)for(let k of sides)
      b.put('barrel','sail',[i*.32,.45,k*.17],[.305,.70,.31],.74+rng()*.32)
    for(let i=-1;i<=1;i++)for(let k of sides)
      b.put('rod','timber',[i*.32,.82,k*.17],[.119,.112,.12])
  }
}

export function warehouse(b,place){
  const rng=random(401)
  const path=Array.from({length:193},(_,i)=>{
    const a=i*Math.PI/12
    return new T.Vector3(.425*Math.cos(a),.145+i*.00379,.29*Math.sin(a))
  })
  b.forms.coil=new T.TubeGeometry(new T.CatmullRomCurve3(path),224,.043,7,false)
  const offset=(base,x,y,z,yaw=0)=>b.at(base.clone().multiply(frame(x,y,z,yaw)))
  function pile(u,d,heights,goods=[]){
    place(u,d,heights.length*1.29,.99)
    const origin=b.base
    heights.forEach((count,i)=>{
      for(let j=0;j<count;j++){
        offset(origin,(i-(heights.length-1)/2)*1.29,j*.84,0,(rng()-.5)*.042)
        chest(b,rng,j===count-1?goods[i]:null)
      }
    })
  }
  // Keep a continuous aisle at d=-15.9 and a second one behind the islands.
  for(const s of sides){
    pile(s,-23.31,s<0?[4,4,3]:[3,4,4])
    pile(s,-22.08,s<0?[3,1,2]:[2,1,3],[null,s<0?'linen':'bricks'])
    pile(s*1.094,-18.84,s<0?[3,2,1]:[1,2,3])
    pile(s*1.094,-17.53,[1,1,1],s<0?['rope','bricks',null]:[null,'linen','jars'])
    pile(s*1.29,-15.02,[2])
    for(const d of [-20.46,-16.36]){
      place(s*1.36,d,1.02,1.04)
      barrel(b,0,0,.93)
    }
  }
  pile(0,-19.27,[2,3,2])
  pile(0,-17.88,[1,1,1],['linen','rope','bricks'])
  pile(0,-23.16,[3,1,3])
  place(0,-23.75)
  b.box('timber',0,2.58,0,1.27,1.83,.1,.6)
  b.put('sheet','drawing3',[0,2.58,.06],[1.14,1.72,1])
  place(0,-23.16)
  lantern(b,0,1.055,0,.78)
}
