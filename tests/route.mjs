import {strict as assert} from 'node:assert'
import {Collisions, HALF, END, MIN, TOP, direction, height, point, move, floorAt, stations,radius} from '../js/route.js'

export function audit(collisions=new Collisions()) {
  let distance=0,grade=0,maxGrade=0,maxGap=0,shift=0
  const p={t:stations[0],d:0,yaw:direction(stations[0])}
  for(let i=0;i<=70000;i++){
    const t=i/1e4,at=point(t)
    const join=point(t+1,HALF)
    const inner=point(t,-HALF)
    assert.ok(Math.hypot(join[0]-inner[0],join[2]-inner[2])<1e-9)
    if(i>0) {
      const before=point(t-1e-4)
      const slope=(at[1]-before[1])/Math.hypot(at[0]-before[0],at[2]-before[2])
      assert.ok(slope>=0)
      maxGrade=Math.max(maxGrade,slope)
      maxGap=Math.max(maxGap,Math.abs(slope-grade))
      grade=slope
    }
    if(t<=6) assert.ok(height(t+1)-height(t)>14)
  }
  assert.ok(maxGrade<.14 && maxGap<.001)
  for(let i=0;i<stations.length;i++){
    assert.equal(floorAt(stations[i]),i+1)
    const spawn={t:stations[i],d:0}
    collisions.resolve(spawn)
    assert.deepEqual(spawn,{t:stations[i],d:0})
  }
  while(p.t<END-.003) {
    const t=p.t,step=12.7/120
    move(p,1,0,step,collisions)
    assert.ok(p.t>t,'blocked at '+t)
    assert.ok(Math.abs(p.d)<.001,'deviation at '+p.t)
    shift=Math.max(shift,Math.abs(p.d))
    distance+=step
  }
  assert.equal(height(p.t),TOP)
  while(p.t>MIN){
    const t=p.t
    move(p,-1,0,.09,collisions)
    assert.ok(p.t<t,'blocked at '+t)
  }
  assert.equal(height(p.t),0)
  return {distance,TOP,maxGrade,maxGap,shift}
}
console.log(audit())
