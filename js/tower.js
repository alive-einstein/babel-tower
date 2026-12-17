import {Surface, along, frame, tint, V} from './geometry.js'
import {TAU, HALF, MIN, END, TOP, SILL, angle, radius, point, height, tunnels, bridges, inside, special, clamp, bays, hallsByTurn, glazing} from './route.js'
import {scaffold, yard, crane, hut} from './details.js'
import {random} from './textures.js'

const cranes=[.047,.423,.86,1.072,1.37,1.92,2.232,2.855,3.062,3.387,3.838,4.236,4.92,5.359,5.93,6.208,6.714,6.966]
const nearCrane=(t,w)=>cranes.some(c=>Math.abs(c-t)*radius(t)*TAU<w)
const stoneAt=t=>{
  const a=angle(t)
  return t<1.1 || (t<5.98 && Math.sin(a+.14*t)+.055*Math.sin(11*a)<1.65-.457*t)
}
const archRock=t=>{
  const a=angle(t)
  return (t<1.91 && Math.cos(a-.25)>.964 && t>.053) ||
    (t<4.57 && Math.cos(a-.947)>.907 && t>-.82) ||
    (t<1.8 && Math.cos(a+1.37)>.96) || (t>1.5 && t<4 && Math.cos(a-3)>.955)
}
function run(builder) {
  const barrier=t=>t<0 || inside(t,tunnels)?'none':inside(t,bridges)?'bridge':
    t>=3.1 && Math.sin(angle(t)*4)<=-.15?'rail':'stone'
  const rails=[]
  const scene=builder.scene,m=builder.mats, road=new Surface(),wood=new Surface(),edge=new Surface()
  const cuts=[...Array.from({length:23},(_,i)=>MIN*(1-i/22)),0,...Array.from({length:END*320},(_,i)=>(i+1)/320),...bridges.flat(),...tunnels.flat(),6.82]
  const steps=[...new Set(cuts)].sort((a,b)=>a-b)
  let distance=0
  for(let i=1;i<steps.length;i++) {
    const a=steps[i-1],b=steps[i],t=(a+b)/2, len=TAU*(b-a)*radius(t)
    const bridge=inside(t,bridges), under=inside(t,tunnels)
    const l=bridge?-5.36:-HALF, r=bridge?5.36:HALF
    const shade=under?.47:1
    // Extra paving under the masonry goes right to the back of each recessed bay.
    const bands=bridge?[l,r]:[SILL,l,-3,3,r]
    for(let k=1;k<bands.length;k++){
      const u=bands[k-1],v=bands[k]
      const f=x=>shade*(x< -5?.52:x>5?.84:1)
      ;(bridge?wood:road).quad(point(a,u),point(a,v),point(b,v),point(b,u),v-u,len,
        [f(u),f(v),f(v),f(u)],u,distance)
    }
    if(a>=6) {
      const p=t=>point(t,-HALF-3.6,TOP-height(t))
      const ring=[p(a),p(b),[0,TOP,0]],n=road.p.length/3
      for(const pt of ring) road.vertex(pt,pt[0],pt[2],.93)
      road.idx.push(n,n+1,n+2)
    }
    distance+=len
    if(t<0) continue
    const face=(s,d,y,h,c)=>s.quad(point(a,d,y),point(b,d,y),point(b,d,y+h),point(a,d,y+h),len,h,c,distance-len,0)
    const cap=(s,d,d2,y,c)=>s.quad(point(a,d,y),point(a,d2,y),point(b,d2,y),point(b,d,y),d2-d,len,c,d,distance-len)
    const kind=barrier(t)
    if(kind==='rail'||kind==='bridge'){
      const last=rails.at(-1)
      if(last && last.end===a && last.kind===kind) last.end=b
      else rails.push({start:a,end:b,kind})
    }
    if(bridge){
      face(wood,l,-.32,.32,.74)
      face(wood,r,-.32,.32,.74)
      cap(wood,l,r,-.31,.62)
      continue
    }
    face(edge,HALF,-.54,.54,.89)
    if(kind==='stone'){
      face(edge,HALF-.43,.84,-.84,.78)
      face(edge,HALF-.01,0,.84,.88)
      cap(edge,HALF-.43,HALF-.01,.84,1.1)
      for(const [t0,sign] of [[a,-1],[b,1]]){
        const adjacent=sign===1?steps[i+1]:steps[i-2]
        if(adjacent!==undefined && barrier((t0+adjacent)*.5)==='stone') continue
        const l=HALF-(sign>0?.43:.01),r=HALF-(sign>0?.01:.43)
        edge.quad(point(t0,l),point(t0,l,.84),point(t0,r,.84),point(t0,r),.84,.42,.85)
      }
    }
  }
  road.draw(scene,m.paving).name='paving'
  wood.draw(scene,m.plank).name='bridges'
  edge.draw(scene,m.block)

  // Close the approach sector with an apron at the same elevation as the ramp.
  const apron=new Surface()
  for(let i=0;i<22;i++) {
    const a=MIN*(1-i/22), b=MIN*(1-(i+1)/22)
    const ext=t=>Math.min(22,HALF-t*2100)
    apron.quad(point(a,HALF),point(a,ext(a)),point(b,ext(b)),point(b,HALF),ext(a)-HALF,(b-a)*630,.98,0,i*1.1)
  }
  apron.draw(scene,m.paving,false).name='apron'
  builder.at()
  for(const {start,end,kind} of rails){
    const n=Math.ceil((end-start)*TAU*radius(start)/2.54)
    const bridge=kind==='bridge'
    for(let i=0;i<=n;i++){
      const t=start+(end-start)*i/n, next=t+(end-start)/n
      for(const side of (bridge?[-1,1]:[1])){
        const d=side*(bridge?5.23:5.48)
        builder.beam('timber',point(t,d,-.18),point(t,d,1.19),.155)
        if(i<n) for(const h of [.52,1.05])
          builder.beam('timber',point(t,d,h),point(next,d,h),.12,.12,.89)
      }
      if(bridge){
        builder.beam('timber',point(t,-6.92,-.48),point(t,5.44,-.48),.42,.44)
        builder.beam('timber',point(t,-6.48,-5.13),point(t,4.9,-.63),.38)
        builder.beam('timber',point(t,-6.48,-.46),point(t,-6.48,-5.26),.34)
        if(i<n){
          builder.beam('timber',point(t,5.16,-.88),point(next,5.16,-.88),.38)
          builder.beam('timber',point(t,0,-.88),point(next,0,-.88),.38)
        }
      }
    }
  }
  builder.at(along(7))
  for(let i=-14;i<6;i+=2) builder.box('timber',0,.58,i,.18,1.22,.18)
  for(let y of [.53,1.07]) builder.box('timber',0,y,-4,.14,.14,20.2)
  // Barrel vaults span the walking lane. The floor and wall follow the same angular samples.
  for(const [a,b] of tunnels) {
    const n=Math.ceil((b-a)*TAU*radius(a)/2.45)
    for(let j=0;j<n;j++){
      const t=a+(j+.5)*(b-a)/n, l=(b-a)*TAU*(radius(t)+5.6)/n
      const base=along(t)
      base.multiply(frame(0,0,0,-Math.PI/2))
      builder.at(base)
      for(const sign of [-1,1]){
        builder.box('brick',sign*4.5,1.84,0,1.86,4.4,l, .77)
        builder.box('block',sign*3.54,3.66,0,.45,.38,l*.98,.68)
        if(j===0 || j===n-1) {
          builder.box('brick',sign*3.63,1.77,0,.6,3.85,l+.23)
          builder.box('block',sign*3.63,.31,0,.87,.8,l+.33,.66)
        }
      }
      builder.put('arch','brick',[0,3.9,0],[7.14,7.14,l],.84)
      builder.box('brick',0,8.34,0,10.84,.24,l-.015,.95)
      for(const s of [-1,1]) builder.box('brick',s*4.47,6.03,0,1.8,4.41,l-.01,.85)
      if(j===0 || j===n-1) builder.put('rim','brick',[0,3.9,0],[7.02,7.02,l+.26],1.12)
      builder.box('block',0,8.55,0,11.04,.35,l-.04,.83)
    }
  }
}
function archDetail(b,mat,x,y,z,w,spring,depth,c=1) {
  const trim=mat==='brick'?'brick':'block'
  b.put('arch',mat,[x,y+spring,z-depth/2],[w,w,depth],c)
  b.put('rim',trim,[x,y+spring,z+.04],[w,w,.36],c*1.06)
  for(const side of [-1,1]){
    b.box(trim,x+side*w*.542,y+spring/2,z+.02,.084*w,spring,.32,c)
    b.box(trim,x+side*w*.543,y+spring,z+.06,.146*w,.32,.51,c*1.08)
  }
}
function windowArch(b,x,y,z,w,h,mat) {
  const c=tint(0x31241b,.69)
  b.box('dark',x,y+h*.5,z,w,h,.08,c)
  b.put('rod','dark',[x,y+h,z],[w,.09,w],c,[Math.PI/2,0,0])
  b.put('rim',mat,[x,y+h,z+.05],[w,w,.18],.83)
  b.box(mat,x,y,z+.05,w+.27,.21,.27,.87)
}
function facade(b,collision,t,w,H,mat,id,cut,open,entry) {
  const stone=mat==='stone',trim=stone?'block':'brick',scale=clamp(w/7.8,.63,1.21)
  const archW=w*(id%5===2?.59:.64)
  const spring=H*(stone?.497:.466), soffit=spring+archW*.61
  const depth=stone?2.59:2.05
  const front=stone?.03:-.49
  const c=.9+b.rng()*.15
  b.at(along(t,-HALF))
  const through=id%5===1 || id%7===0 || !stone && id%3!==0
  const set=through?front-depth+.072:front-1.32
  const jamb=(w-archW)*.5
  // Alternating blind and open bays, with the smaller inhabited arcade behind the first.
  if(open){
    b.put('rim',trim,[0,spring,front-depth],[archW,archW,.4],.86)
    for(const s of [-1,1]) b.box(trim,s*archW*.542,spring/2,front-depth,.084*archW,spring,.39,.88)
  }else if(entry){
    // Leave the full opening clear. The inner vault starts behind the jambs.
    b.box(trim,0,soffit+.1,front+.17,.85,.68,.54,1.06)
  }else if(!through){
    b.box(mat,0,soffit*.5-.23,set-.22,archW+.08,soffit+.46,.44,.74)
    windowArch(b,0,.08,set+.04,archW*.47,spring*.38,trim)
    for(const s of [-1,1]) windowArch(b,s*archW*.16,spring*.67,set+.04,archW*.19,spring*.234,trim)
    b.box(trim,0,spring*.57,set+.09,archW,.22,.42,.88)
  } else {
    // Closed workshops have timber gates so that open ones are easy to spot.
    b.box('plank',0,soffit*.5-.18,set,archW+.23,soffit+.36,.14,.38)
    b.box('timber',0,spring*.5,set+.113,.14,spring,.1,.4)
    for(const y of [.74,spring*.41,spring*.82])
      b.box('iron',0,y,set+.18,archW,.16,.1,.66)
  }
  for(const s of [-1,1]){
    const x=s*(archW+jamb)/2
    b.box(mat,x,soffit*.5-.19,front-depth/2,jamb,soffit+.38,depth,c)
  }
  archDetail(b,mat,0,0,front,archW,spring,depth,c)
  const lintel=H-.85
  if(lintel>soffit) {
    b.box(mat,0,(lintel+soffit)/2,front-depth*.5,w,lintel-soffit,depth,c)
    if(!cut){
      const h=soffit+(lintel-soffit)*.46
      for(const x of [-.18,.18]) b.box('dark',w*x,h,front+.017,.45,Math.min(1.4,(lintel-soffit)*.44),.09,tint(0x473222))
      b.box(trim,0,H-1.36,front+.05,w*.994,.38,.46,.97)
      for(let k=-2;k<3;k++) b.box(trim,k*w*.19,H-1.86,front+.06,.38,.66,.49,.93)
    }
  }
  if(id%2===0){
    // Splayed buttresses paired across two-storey openings.
    const x=-w/2, thick=stone?1.46:1.08, H1=H-.95
    b.box(mat,x,H1/2-.15,front+.17,thick*scale,H1+.3,1.03,.97,[-.044,0,0])
    b.box(trim,x,.63,front+.61,thick*scale+.34,1.61,1.17,.94)
    b.box(trim,x,H1-.56,front+.03,thick*scale+.32,.63,1.16,1)
    collision.add(t-w/2/(TAU*(radius(t)-HALF)),-HALF+front+.58,thick*scale+.46,1.48)
  }
}
function crag(g,coll,t,w,H,overshoot) {
  const rnd=random(Math.floor((t+1)*969424))
  const front=Math.cos(angle(t)-.87)>.8
  const base=along(t,-HALF-.44)
  // Each rock has a broad foot, broken inclined strata and an off-centre peak.
  // Taller outcrops can cross the NEXT parapet, so reserve both shoulders.
  for(let piece=0;piece<4;piece++){
    const wide=w*(.53+.22*rnd())
    const x0=(rnd()-.5)*w, z0=rnd()*.77
    const tilt=(rnd()-.5)*w*.75
    const tall=piece===0 && overshoot
    const h=H*(tall?1.08+rnd()*(front?.37:.19):.29+.69*rnd())
    const palette=[0xd7c8b6,0xffe2ae,0xbcc7c4,0xfff1d9]
    const shade=tint(palette[Math.floor(rnd()*4)],.79+rnd()*.35)
    const sides=10, rings=[]
    const vertices=Array.from({length:sides},(_,i)=>[i*TAU/sides,.73+.26*rnd()])
    const slices=[[-.09,.88],[.16,1],[.43,.89],[.65,.82],[.84,.74],[.96,.52],[1,0]]
    for(const [dy,scale] of slices){
      const ring=[]
      for (const [a,size] of vertices){
        const f=size*scale*(.84+.16*rnd())
        const x=x0+tilt*dy+Math.sin(a)*wide*f
        const z=z0+Math.cos(a)*f*(3.35+Math.sin(a*2)*.46)-.48*dy
        const y=dy*h+scale*H*.1*(rnd()-.5)
        ring.push(V(x,y,z).applyMatrix4(base).toArray())
      }
      rings.push(ring)
    }
    for(let j=1;j<rings.length;j++) for(let k=0;k<sides;k++) {
      const n=(k+1)%sides
      const c=shade.clone().multiplyScalar(.76+.26*rnd()+(j===1?-.21:0))
      g.quad(rings[j-1][k],rings[j-1][n],rings[j][n],rings[j][k],1.84,h*.18,c,k*1.84,j*h*.18)
    }
  }
  coll.add(t,-HALF+.35,w+2.36,6.28)
  if(overshoot) coll.add(t+1,HALF,w+2.8,5.74)
}
function masonry(b,collision) {
  const crags=new Surface(),rubble=random(21312)
  const backing={stone:new Surface(),brick:new Surface(),rock:new Surface()}
  for(let turn=-1;turn<=6;turn++){
    const count=bays(turn)
    for(let j=0;j<count;j++){
      const inHall=hallsByTurn[turn]?.find(h=>j>=h.first && j<=h.first+2)
      const entry=inHall && (j!==inHall.first+1 || glazing[inHall.kind])
      const a=turn+j/count, e=turn+(j+1)/count, t=(a+e)/2
      const w=2*(radius(t)-HALF)*Math.tan(Math.PI/count)
      const crown=t>=6,low=t<0, H=height(t+1)-height(t)
      const rock=archRock(t) && !special(t, .6/count) && !special(t+1,.6/count)
      const mat=stoneAt(t)?'stone':'brick'
      const damaged=inside(t+1,bridges,.45/count)
      const f=backing[rock?'rock':mat]
      const peak=TOP+Math.max(0,22*Math.sin((t-6.19)*5.2)+4.68*Math.cos(t*47))
      const roof=crown?peak-height(t):H
      const d=-HALF-(rock?1.4:3.24)
      const span=(s,top,off)=>point(s,d+off,top?(crown?peak-height(s):height(s+1)-height(s)):-.56)
      if(crown && t>6.81) continue
      if(!crown && !entry) f.quad(span(a,0,0),span(e,0,0),span(e,1,0),span(a,1,0),w,roof,[.5,.5,.76,.76])
      else if(crown && height(t)<TOP){
        b.at(along(t,-HALF-2.3))
        b.box('brick',0,(TOP-height(t))/2-.18,0,w,TOP-height(t)+.36,2,.85)
      }
      if(rock){
        crag(crags,collision,t,w,roof,roof>8 && !special(t+1,.023) && !nearCrane(t+1,11) && Math.cos(angle(t))>.15)
        for(let k=0;k<12;k++){
          const s=t+(rubble()-.5)*.96/count,h=.28+rubble()**2*2.86
          b.at(along(s,-4.73+rubble()*1.58))
          b.put('ball','rock',[0,.21*h,0],[h*1.41,h,h*.93],.77+rubble()*.49,[.27,rubble()*6,.25])
        }
      }else if(roof>9.6) {
        const h=damaged?roof*(.69+.2*b.rng()):roof
        facade(b,collision,t,w,h,mat,j,damaged||crown,crown,entry)
      }else if(roof>.45){
        b.at(along(t,-HALF-1.36))
        b.box(mat,0,roof*.5-.29,0,w,roof+.52,2.68,.95)
      }
      if(crown){
        if(roof>1){
          b.at(along(t,-HALF-1.3))
          const steps=7
          for(let k=0;k<steps;k++){
            const h=.32*(1+Math.floor(b.rng()*5))
            b.box('brick',w*((k+.5)/steps-.5),roof-.87+h/2,0,w/steps-.012,h,2.93,.84+b.rng()*.16)
          }
        }
        if(roof>17 && !special(t,.65/count)) scaffold(b,collision,t,w*.72,roof-1.34)
      }else if(roof>.46 && !damaged){
        // The upper road's outer face sits exactly one pitch above this wall.
        b.at(along(t,-HALF-1.47))
        b.box(mat,0,H-.82,0,w,.73,3.14,.85, [0,0,(height(e+1)-height(a+1))/w])
      }
      if(!inHall && !rock && !low && !special(t, .63/count) && (!crown || roof<=17)) {
        if((!stoneAt(t)&&j%4===1 || j%17===4) && roof>9)
          scaffold(b,collision,t,w*.88,Math.min(roof,19))
        else if(j%9===5 && t<4.8) hut(b,collision,t)
        else if(j%3===1 && t<6.8) yard(b,collision,t,-2.98,(j+turn*7)%5)
      }
    }
  }
  crags.draw(b.scene,b.mats.rock)
  for(const [key,g] of Object.entries(backing)) g.draw(b.scene,b.mats[key])
}
export function tower(builder,collision,actors) {
  run(builder)
  masonry(builder,collision)
  for(const t of cranes)
    crane(builder,collision,t,actors)
  for(let i=0;i<38;i++){
    const t=.123+i*.173
    if(!special(t,.017) && t<6.68 && !archRock(t-1) && !nearCrane(t,6)) yard(builder,collision,t,3.83,i%5)
  }
  hut(builder,collision,-.026,10)
  yard(builder,collision,-.022,6,1)
  yard(builder,collision,-.011,11,2)
  yard(builder,collision,-.033,5,3)
  yard(builder,collision,6.92,-8,0)
  yard(builder,collision,6.882,-5,3)
}
