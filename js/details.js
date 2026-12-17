import * as T from 'three'
import {along, V, tint, Builder, frame} from './geometry.js'
import {TAU, radius, height, point, angle} from './route.js'

export function scaffold(b,coll,t,w,h) {
  b.at(along(t,-3.68))
  const stages=Math.max(2,Math.floor(h/3.33)), step=h/stages
  for(let i=0;i<=2;i++){
    const x=(i-1)*w*.5
    for(const z of [-.82,.82]){
      const y=height(t+x/(TAU*radius(t)))-height(t)
      b.beam('timber',[x,y-.15,z],[x,h+.83+b.rng()*.58,z],.14,.15,.72)
    }
    for(let j=1;j<=stages;j++)
      b.box('timber',x,j*step-.16,0,.19,.18,2.32,.69)
  }
  for(let j=0;j<stages;j++){
    for(const z of [-.78,.78]) {
      b.box('timber',0,(j+1)*step-.21,z,w+.54,.21,.18,.67)
      const sign=j%2?1:-1
      b.beam('timber',[-sign*w/2,j*step,.94*z/.78],[sign*w/2,(j+1)*step,.94*z/.78],.14,.1,.85)
    }
    b.box('plank',0,(j+1)*step,0,w+.34,.17,1.63,.82)
    b.box('timber',0,(j+1)*step+.94,.88,w+.25,.11,.1)
  }
  coll.add(t,-3.68,w+.39,2.27)
}
function barrel(b,x,z,scale=1) {
  b.put('barrel','plank',[x,.61*scale,z],[.95*scale,1.22*scale,.95*scale])
  for(const y of [.17,.37,.85,1.05]){
    const d=(.973-.24*Math.abs(y-.61))*scale
    b.put('hoop','iron',[x,y*scale,z],[d,.086,d])
  }
}
export function yard(b,coll,t,d,kind) {
  const slope=Math.atan2(height(t+.0005)-height(t-.0005),.001*TAU*(radius(t)+d))
  b.at(along(t,d,-.018).multiply(new T.Matrix4().makeRotationZ(slope)))
  if(kind===0){
    for(let i=0;i<4;i++) for(let j=0;j<3-Math.floor(i/2);j++) for(let k=0;k<3;k++)
      b.box('block',(j-.91)*1.08,i*.52+.26,(k-1)*.59,1.05,.506,.57,.83+b.rng()*.23,[0,(b.rng()-.5)*.038,0])
  }else if(kind===1){
    for(let i=0;i<6;i++) for(let j=0;j<5-(i>4?2:0);j++) for(let k=0;k<3;k++)
      b.box('brick',(j-2)*.522+(i%2)*.13,.1+i*.214,(k-1)*.34,.513,.207,.325,.85+b.rng()*.45)
    barrel(b,-1.91,0,.86)
  }else if(kind===2){
    for(let i=0;i<3;i++) for(let j=0;j<3-i;j++)
      b.put('rod','timber',[(b.rng()-.5)*.42,.25+i*.436,(j-1+i*.5)*.49],[.49,3.1+b.rng()*.5,.49],.79,[0,0,Math.PI/2])
    for(const x of [-1,1]) b.box('timber',x,.12,.86,.58,.24,.21)
  }else if(kind===3){
    barrel(b,.2,0);barrel(b,1.11,.3,.88)
    b.box('plain',-1,.44,0,1.11,.35,1,tint(0xaf9f83))
    for(const s of [-1,1]){
      b.box('timber',-1,.37,s*.55,1.43,.71,.1)
      b.box('timber',-1+s*.64,.37,0,.11,.71,1.02)
    }
    b.beam('timber',[-1,.41,0],[-1.6,1.63,.36],.081)
  }else{
    for(const s of [-1,1]){
      b.box('timber',-.26,.68,.36*s,2.94,.115,.12,1,[0,0,-.069])
      b.box('plank',.23,.96,s*.52,1.42,.52,.081)
      b.box('timber',-.52,.36,.42*s,.12,.77,.12)
      b.box('plank',.23+s*.7,.96,0,.078,.48,1.03)
    }
    b.box('plank',.22,.72,0,1.41,.11,1.01)
    b.put('wheel','timber',[1.03,.42,0],[.87,.87,1.5])
    for(let i=0;i<4;i++) b.box('timber',1.03,.42,0,.83,.061,.08,1,[0,0,i*Math.PI/4])
  }
  coll.add(t,d,kind===1?4.8:3.65,1.84)
}
export function hut(b,coll,t,d=-3.51) {
  b.at(along(t,d))
  b.box('plank',0,1.25,0,4.35,2.73,2.46,.89)
  const side=d>0?-1:1
  b.box('dark',-.79,1,side*1.246,1.09,2.03,.061,tint(0x302017))
  b.box('dark',1.18,1.43,side*1.246,.81,.78,.072,tint(0x453223))
  for(const x of [-2.11,-1.36,-.22,2.11]) b.box('timber',x,1.28,side*1.28,.13,2.67,.14,.65)
  for(const s of [-1,1]){
    b.box('straw',0,2.91,s*.83,5.11,.31,2.06,1,[s*.593,0,0])
    for(let i=0;i<5;i++) b.box('timber',s*2.14,2.62+i*.19,0,.1,.19,2.48-i*.52,.87)
  }
  b.box('brick',1.35,3.49,-.63,.47,1.95,.55)
  b.chimneys.push(V(1.35,4.43,-.63).applyMatrix4(b.base))
  b.box('timber',.54,2.34,side*1.8,3,.12,1.24,.83,[side*.21,0,0])
  for(let j=0;j<4;j++) b.box('sail',.91+j*.22,1.84,side*2.37,.215,.77,.051,j%2?tint(0x96432a):.9)
  coll.add(t,d+side*.39,4.66,3.54)
}
export function worker(b,x,y,z,c) {
  const skin=tint(0xbe8457), coat=tint(c),ink=tint(0x403025)
  for(let i of [-1,1]){
    b.box('plain',x+i*.107,y+.368,z,.155,.74,.18,ink,[0,0,i*.078])
    b.box('plain',x+i*.224,y+1.013,z+.073,.146,.56,.14,coat,[-.38,0,i*.152])
  }
  b.put('cone','plain',[x,y+1.01,z],[.62,.93,.48],coat)
  b.put('ball','plain',[x,y+1.22,z],[.53,.46,.42],coat)
  b.put('ball','plain',[x,y+1.55,z],[.34,.41,.35],skin)
  b.put('rod','plain',[x,y+1.716,z],[.42,.105,.39],ink)
}
export function hoist(b,actors,base,large=true) {
  b.at(base)
  const timber='timber',rope=(a,d,w=.052)=>b.beam('plain',a,d,w,w,tint(0x47321c))
  for(const x of [-1.55,1.55]){
    for(const s of [-1,1]) b.beam(timber,[x,0,s*1.55],[x,6,0],.32,.29,.81)
    b.box(timber,x,3.2,0,.31,.33,2.33)
    b.beam(timber,[x,0,-1.5],[x,4.42,3],.22)
    b.box(timber,x,6.07,0,.47,.43,.6)
    rope([x,5.85,0],[0,6.91,6.86])
  }
  b.box(timber,0,5.84,0,4.3,.3,.34,.71)
  b.beam(timber,[0,1.16,-1],[0,7.06,7.08],.4,.43)
  b.beam(timber,[0,5.84,0],[0,6.95,7.15],.26,.29)
  b.beam(timber,[-2.16,3.19,0],[2.17,3.19,0],.38,.38,.71,'rod')
  if(large){
    const drum=new T.Group(),db=new Builder(drum,b.mats)
    // Wheel lies in the YZ plane. Only the wheel and spokes rotate about the axle.
    for(const x of [-.79,.79]){
      db.put('wheel',timber,[x,0,0],[5.1,5.1,4.08],.94,[0,Math.PI/2,0])
      for(let i=0;i<6;i++) db.box(timber,x,0,0,.15,.145,4.69,.82,[i*Math.PI/6,0,0])
    }
    for(let i=0;i<32;i++){
      const a=i*TAU/32
      db.box('plank',0,2.41*Math.cos(a),2.41*Math.sin(a),1.52,.15,.38,.76+b.rng()*.24,[a,0,0])
    }
    db.flush()
    drum.applyMatrix4(base.clone().multiply(frame(0,3.19,0)))
    b.scene.add(drum)
    actors.wheels.push(drum)
  }
  for(let j=0;j<2;j++) b.put('rod',timber,[0,6.81-j*3.78,6.84],[.59,.29,.59],.54,[0,0,Math.PI/2])
  rope([0,3.18,.25],[0,7.12,6.76])
  for(const s of [-1,1]){
    rope([0,6.86,6.84+s*.243],[0,3,6.84+s*.243])
    rope([0,2.92,6.84],[s*.91,1.53,6.84],.077)
  }
  b.box('block',0,1.71,6.84,1.8,.95,1.24)
  for(let x of [-.74,.74]) b.box(timber,x,1.32,6.84,.14,.18,1.36,.74)
}
export function crane(b,coll,t,actors) {
  const over=along(t,5.95)
  b.at(over)
  b.box('plank',0,1.06,0,5.6,.39,4.61)
  for(const x of [-2.38,0,2.38]){
    b.box('timber',x,.74,0,.34,.36,5.05)
    b.beam('timber',[x,-4.94,-1.66],[x,.77,2.16],.31)
    b.box('timber',x,-1.95,-.49,.32,6.05,.31)
  }
  if(t<5) worker(b,2.09,1.26,1.28,0x852f1c)
  hoist(b,actors,along(t,5.95,1.26),Math.round(t*10)%4!==1)
  coll.add(t,4.88,5.78,2.82)
}
