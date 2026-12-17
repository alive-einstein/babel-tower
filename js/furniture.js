import {fit} from './assets.js'
import {tint,frame} from './geometry.js'

export const gold=tint(0xe2a94e),cream=tint(0xf7e2b4),ink=tint(0x271715)
export const dyes=[0xb13320,0x24467a,0xe09232,0x267063,0x781e43].map(c=>tint(c))
const tau=2*Math.PI

export function table(b,w=2.6,d=1.18,h=1,z=0){
  for(const s of [-1,1]){
    const x=s*(w/2-.21)
    for(const k of [-1,1])b.box('timber',x,(h-.12)/2,z+k*(d/2-.14),.14,h-.12,.14)
    b.box('timber',x,.23,z,.14,.12,d-.12)
  }
  b.box('timber',0,.26,z,w-.32,.12,.12)
  b.box('plank',0,h-.06,z,w,.12,d,1.14)
}
export function candle(b,x,y,z,h=.4){
  b.put('hoop','plain',[x,y+.035,z],[.23,.07,.23],gold)
  b.put('rod','plain',[x,y+h/2+.05,z],[.102,h,.102],cream)
  b.put('round','dark',[x,y+h+.127,z],[.059,.157,.059],tint(0xffdc79))
}
export function bottle(b,x,y,z,s,i){
  b.put('barrel','plain',[x,y+.23*s,z],[.31*s,.46*s,.31*s],dyes[i%5])
  b.put('rod','plain',[x,y+.49*s,z],[.111*s,.24*s,.111*s],dyes[i%5])
  b.put('rod','timber',[x,y+.62*s,z],[.12*s,.068*s,.12*s])
  b.box('plain',x,y+.24*s,z+.152*s,.17*s,.15*s,.01,cream)
}
export function rack(b){
  for(const x of [-1.19,1.19])b.box('timber',x,1.45,0,.13,2.9,.57)
  for(let j=0;j<=4;j++){
    b.box('plank',0,.16+j*.65,0,2.39,.1,.49)
    if(j<4)for(let k=0;k<7;k++)bottle(b,(k-3)*.32,.21+j*.65,0,.69+(k+j)%4*.06,k+2*j)
  }
}
// Seat front is +Z before rotation. Keep the yaw on the entire assembly so
// the rails, back, legs and crest turn together.
export function bench(b,w=2,yaw=0){
  const base=b.base
  b.at(base.clone().multiply(frame(0,0,0,yaw)))
  const walnut=.68
  for(const s of [-1,1]){
    const x=s*(w/2-.11)
    b.box('timber',x,.246,0,.12,.492,.49,walnut)
    b.box('timber',x,.059,0,.165,.118,.59,.82)
    b.box('timber',x,.868,-.259,.114,.76,.133,walnut)
    b.put('round','timber',[x,1.272,-.26],[.15,.179,.15],.86)
    b.box('timber',x,.73,0,.09,.36,.1,.83)
    b.box('timber',x,.915,-.04,.148,.079,.53,1)
  }
  b.box('plank',0,.536,0,w,.104,.58,1.06)
  b.box('timber',0,.192,0,w-.22,.112,.093,walnut)
  b.box('plank',0,.936,-.26,w-.21,.396,.087,.82)
  for(const y of [.725,1.159])b.box('timber',0,y,-.257,w-.19,.076,.137,walnut)
  for(const x of [-.25*w,0,.25*w]){
    b.box('timber',x,.94,-.207,.204,.204,.04,.73,[0,0,Math.PI/4])
    b.put('ball','plain',[x,.94,-.173],[.061,.061,.04],gold)
  }
  b.at(base)
}
export function oven(b){
  b.box('stone',0,.46,0,3.1,.92,1.88)
  b.box('block',0,.99,.08,3.31,.14,2.19)
  b.box('brick',0,2.04,-.34,3.08,2,1.14)
  b.box('brick',0,3.75,-.32,1.46,1.48,1.09)
  b.box('block',0,3.11,-.34,3.19,.14,1.24)
  b.box('dark',0,1.41,.24,1.81,.7,.06,ink)
  b.put('hoop','dark',[0,1.72,.24],[1.81,.06,1.81],ink,[tau/4,0,0])
  b.put('arch','brick',[0,1.72,.57],[1.81,2.17,.69])
  b.put('rim','block',[0,1.72,.94],[1.81,1.81,.19])
  for(const s of [-1,1]){
    b.box('brick',s*1.22,1.99,.58,.63,1.86,.7)
    b.box('block',s,1.39,.93,.19,.66,.21)
  }
  for(let j=-3;j<=3;j++){
    const h=.27+Math.cos(j*3)*.1+.52*(1-Math.abs(j)/3)
    b.put('cone','dark',[j*.19,1.13+h/2,.51],[.24,h,.22],tint(0xf4551b),[0,0,.18*Math.sin(j)])
    b.put('cone','dark',[j*.19,1.16+h*.31,.62],[.14,h*.63,.14],tint(0xffcd51))
  }
  for(const z of [.7,.84])b.box('timber',0,1.15,z,1.29,.15,.13,.45,[0,.04,z-.78])
}
export function lectern(b,score){
  b.box('timber',0,.09,0,.88,.18,.68)
  b.box('timber',0,.74,0,.14,1.37,.14)
  b.box('plank',0,1.53,0,1.34,.09,.86,1.14,[.72,0,0])
  b.box('timber',0,1.29,.32,1.37,.08,.09)
  for(const s of [-1,1]){
    b.box('plain',s*.29,1.6,.058,.56,.065,.71,cream,[.72,0,0])
    b.put('sheet',score?'score':'drawing3',[s*.29,1.63,.084],[.552,.7,1],1,[.72-Math.PI/2,0,0])
  }
}
export function loom(b,key){
  for(const s of [-1,1]){
    b.box('timber',s*1.29,1.8,0,.17,3.6,.19)
    b.box('timber',s*1.29,.12,0,.3,.24,1.4)
  }
  for(const y of [.62,3.36])b.put('rod','timber',[0,y,0],[.28,3.11,.28],1.2,[0,0,tau/4])
  const size=fit(key,2.21,2.09),top=.56+size[1]
  for(let j=-15;j<=15;j++)b.box('plain',j*size[0]/31,(top+3.36)*.5,0,.014,3.4-top,.014,cream)
  b.put('sheet',key,[0,.56+size[1]/2,.151],size)
  b.box('plank',0,top+.093,.09,2.53,.14,.13)
}

export function bell(b){
  for(const s of [-1,1]){
    b.box('timber',s*1.41,1.56,0,.25,3.12,.33)
    b.box('timber',s*1.41,.14,0,.41,.28,1.92)
    for(const k of [-1,1])b.beam('timber',[s*1.41,.21,k*.85],[s*1.41,1.7,0],.16)
  }
  b.box('timber',0,3.06,0,3.2,.28,.39)
  b.put('bell','plain',[0,.83,0],[1,1,1],tint(0xb17332))
  b.box('iron',0,2.74,0,.18,.52,.16)
  b.box('iron',0,1.23,0,.085,1.26,.08)
  b.put('round','iron',[0,.6,0],[.31,.31,.31])
  for(const [y,r] of [[1,2.17],[1.12,1.97],[2.21,1.43],[2.35,1.4]]){
    b.put('wheel','plain',[0,y,0],[r,r,.82],gold,[tau/4,0,0])
  }
}
export function clock(b,rotate){
  b.box('plank',0,1.89,0,2.42,3.78,.82,.76)
  for(const y of [.11,3.77])b.box('timber',0,y,0,2.64,.22,.97)
  const y=2.54
  b.put('hoop','plain',[0,y,.48],[2.26,.17,2.26],dyes[1],[tau/4,0,0])
  for(const s of [2.37,1.71,.43])b.put('wheel','plain',[0,y,.57],[s,s,.95],gold)
  for(let i=0;i<12;i++){
    const a=i*tau/12
    b.box('plain',.96*Math.sin(a),y+.96*Math.cos(a),.58,.049,i%3?.17:.26,.04,cream,[0,0,-a])
  }
  rotate([0,y,.63],'z',-tau/720,hand=>{
    hand.box('plain',.312,.312,0,.96,.076,.048,gold,[0,0,.785])
  })
  b.put('round','plain',[0,y,.645],[.28,.28,.1],gold)
  for(const x of [-.54,.54]){
    b.put('hoop','iron',[x,.86,.5],[.19,.25,.19],1,[tau/4,0,0])
    rotate([x,.86,.52],'z',Math.sign(x)*tau/14,gear=>{
      gear.put('wheel','plain',[0,0,0],[1.02,1.02,1],gold)
      for(let i=0;i<16;i++){
        const a=(i+(x>0?.5:0))*tau/16
        gear.box('plain',.53*Math.sin(a),.53*Math.cos(a),0,.075,.132,.072,gold,[0,0,-a])
        if(i<4)gear.box('plain',0,0,0,.048,.97,.05,gold,[0,0,2*a])
      }
    })
  }
}
