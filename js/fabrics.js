import {fit} from './assets.js'
import {frame,tint} from './geometry.js'

// Each entry is a maximum footprint. Size the cloth first, then build the
// support around it. In particular, runners need not fill an entire aisle.
const carpets={
  music:[[1,-18.83,3.98,8.56],[2,-28.49,2.34,7.44]],
  tavern:[[3,-18.6,4.48,6.97]],assembly:[[4,-17.61,2.13,5.91]],
  astronomy:[[5,-18.52,4.52,5.01]], carpenter:[[6,-18.55,4.27,6.97]],
  scriptorium:[[7,-29.13,2.02,7.29]],herbs:[[8,-28.98,3.64,7.36]],
  architect:[[6,-18.69,4.32,7.2]],sail:[[6,-18.43,4.08,6.64]],
  guard:[[3,-18.36,3.8,6.72]],clock:[[5,-17.23,3.47,3.92]]
}
const stories={
  assembly:[1,-1,-16.06,3.64],tavern:[2,-1,-16.09,3.99],
  architect:[3,-1,-16.05,3.86],music:[6,-1,-16.06,4.06],
  herbs:[5,-1,-16.08,3.88],charts:[7,1,-16.05,4.06],astronomy:[8,-1,-16.02,3.41]
}
const brass=tint(0xe6b668)
export function hanging(b,key,maxW,maxH,y=2.6,depth=.54){
  const size=fit(key,maxW,maxH)
  const [w,h]=size,top=y+h/2
  b.put('rod','timber',[0,top+.039,-.016],[.073,w+.25,.073],.81,[0,0,Math.PI/2])
  for(const k of [-1,1]){
    b.put('round','plain',[k*(w/2+.145),top+.039,-.016],[.137,.137,.137],brass)
    b.box('iron',k*w*.4,top+.04,-depth*.5,.05,.057,depth)
  }
  for(let j=0;j<7;j++)b.box('timber',w*(j-3)/6.39,top+.015,.013,.045,.116,.025)
  b.put('sheet',key,[0,y,0],size)
}

export function fabrics(b,room,plan){
  const {base}=plan
  const cloth=room.cloth=new Set()
  for(const [id,d,w,h] of carpets[room.kind]||[]){
    const key='rug'+id,size=fit(key,w,h)
    cloth.add(key)
    b.at(base(0,d))
    // A shallow bound edge gives the textile a visible thickness.
    b.box('plain',0,.005,0,size[0]+.012,.011,size[1]+.012,tint(0x543221))
    b.put('sheet',key,[0,.015,0],size,1,[-Math.PI/2,0,0])
  }
  function panel([id,s,d,w],u=1.5,y=2.48){
    b.at(base(s*u,d).multiply(frame(-s*.139,0,0,-s*Math.PI/2)))
    const key='tapestry'+id
    cloth.add(key)
    hanging(b,key,w,3.36,y,.15)
  }
  if(stories[room.kind])panel(stories[room.kind])
  if(room.kind==='music')panel([4,-1,-29.12,4.21],1.08,2.08)
}
