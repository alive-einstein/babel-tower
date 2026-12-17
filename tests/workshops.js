import {angle, halls, ground, move, point, MOUTH, glazing, GLASS, INNER, BACK, TAU, radius, roomAt, DEEP, WIDTH} from '../js/route.js'

// Test both ways through every pair of arches using ordinary player inputs.
// onSample is used by the browser to probe the same path against actual meshes.
export function testWorkshops(collision,onSample=()=>{}) {
  let distance=0, passages=0, warehouseLoops=0, annexes=0, maxRise=0
  const check=(ok,msg,p)=>{ if(!ok) throw Error(msg+' '+JSON.stringify(p)) }
  for(const hall of halls){
    for(const sign of [1,-1]){
      const first=hall.doors[sign===1?0:1],end=hall.doors[sign===1?1:0]
      const p={t:first,d:0,yaw:angle(first)}
      let n=0
      const step=()=>{
        const y=ground(p.t,p.d)
        move(p,1,0,.05,collision)
        const rise=Math.abs(ground(p.t,p.d)-y)
        maxRise=Math.max(maxRise,rise)
        check(rise<.014,'discontinuous floor',p)
        if(++n%5===0) onSample(point(p.t,p.d,ground(p.t,p.d)-ground(p.t,0)))
        check(n<2200,'blocked '+hall.name,p)
        distance+=.05
      }
      while(p.d>-15.9)step()
      check(ground(p.t,p.d)===hall.y,'landing',p)
      const crossTo=target=>{
        while((target-p.t)*sign>0){
          p.yaw=angle(p.t)-sign*Math.PI/2+Math.atan2(WIDTH,(radius(p.t)+p.d)*TAU)*sign
          step()
        }
      }
      if(hall.kind==='store'){
        // Pass the piers, round the back of the central stack and return
        // through the opposite aisle without touching a chest.
        crossTo(hall.t-.675*sign*hall.step)
        p.yaw=angle(p.t)
        while(p.d>-20.62)step()
        crossTo(hall.t+.675*sign*hall.step)
        p.yaw=angle(p.t)+Math.PI
        while(p.d<-15.9)step()
        warehouseLoops++
      }
      if(hall.annex){
        if(hall.kind!=='music'){
          crossTo(hall.t-.815*sign*hall.step)
          p.yaw=angle(p.t)
          while(p.d>-20.86)step()
        }
        crossTo(hall.t)
        const start=p.d
        p.yaw=angle(p.t)
        while(p.d>DEEP+2.8)step()
        check(roomAt(p.t,p.d)===hall.annex,'annex not reached',p)
        p.yaw=angle(p.t)+Math.PI
        while(p.d<start)step()
        check(roomAt(p.t,p.d)===hall,'wrong room',p)
        if(hall.kind!=='music'){
          crossTo(hall.t+.815*sign*hall.step)
          p.yaw=angle(p.t)+Math.PI
          while(p.d<-15.9)step()
        }
        annexes++
      }
      crossTo(end)
      p.yaw=angle(p.t)+Math.PI
      while(p.d<0)step()
      passages++
      check(Math.abs(p.t-end)<.001,'wrong exit',p)
    }
    const blocked=(t,d,yaw)=>{
      const p={t,d,yaw}
      for(let j=0;j<150;j++) move(p,1,0,.05,collision)
      return p.d
    }
    check(blocked(hall.t,0,angle(hall.t))>=MOUTH-.001,'closed wall',hall)
    const stop=blocked(hall.t,-15,angle(hall.t)+Math.PI)
    if(glazing[hall.kind])check(Math.abs(stop-GLASS+.85)<.005,'window alcove',hall)
    else check(stop<=INNER-.48,'inner wall',hall)
    const lane=hall.t+.33*hall.step
    check(blocked(lane,-21.5,angle(lane))>=BACK+.57,'walked through back wall',hall)
    if(hall.annex)check(blocked(lane,-25.7,angle(lane)+Math.PI)<=BACK-.6,'walked through partition',hall)
    if(['clock','music','assembly'].includes(hall.kind)){
      const t=hall.doors[1]
      check(blocked(t,-15,angle(t))>-19,'side furniture',hall)
    }else check(blocked(hall.t,-15,angle(hall.t))>-18,'central furniture',hall)
  }
  return {passages,annexes,warehouseLoops,distance,maxRise}
}
