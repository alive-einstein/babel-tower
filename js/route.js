import { rooms } from './i18n.js'
// t = revolutions along the road, d = distance outwards from its centre (metres).
export const TAU = Math.PI * 2, START = -0.64, WIDTH = 11.6, HALF = WIDTH / 2
export const MIN = -0.038, END = 7, RISE = 19.7
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
export const mix = (a, b, t) => a + (b - a) * t
export const radius = t => 101 - WIDTH * t
export const angle = t => START + t * TAU
export const height = t => {
  // Integrate a trapezoidal grade profile to get C1 joins to the two landings.
  const ease = (s, w) => s <= 0 ? 0 : s < w ? s * s / (2 * w) : s - w / 2
  return RISE * (ease(t, .045) - ease(t - 6.64, .18))
}
export const TOP = height(END)
export const tunnels = [[.296,.327],[1.68,1.718],[2.159,2.192],[3.5,3.548],[4.12,4.174],[5.74,5.804],[6.3,6.36]]
export const bridges = [[.787,.826],[1.195,1.24],[2.58,2.635],[3.245,3.305],[4.65,4.715],[5.19,5.275],[6.55,6.627]]
export const inside = (t, segments, pad = 0) => segments.some(([s,e]) => t >= s-pad && t <= e+pad)
export const special = (t, pad) => inside(t,tunnels,pad) || inside(t,bridges,pad)
export function point(t,d=0,up=0) {
  const r = radius(t) + d, a = angle(t)
  return [Math.sin(a)*r, height(t)+up, Math.cos(a)*r]
}
export const floorAt = t => clamp(Math.floor(t+1e-6)+1,1,7)
export const stations = [MIN+.004,1,2.14,3.20,4.099,5.146,6.83]
export const direction = (t,d=0) => angle(t) + Math.atan2(WIDTH,TAU*(radius(t)+d)) - Math.PI/2
export const bays = turn => 2*Math.round((radius(turn+.5)-HALF)*Math.PI/7.8)

// Each hall sits behind three facade bays, with an entrance at either end.
// Both the mesh and the player use the same polar coordinates and thresholds.
export const MOUTH=-4.4, SILL=-HALF-3.6, INNER=-13.2, BACK=-24.2, DOOR=.265
// The glazed bay is a blind branch of the interior. Its two neighbours
// are the only passages through the outer arcade.
export const GLASS=SILL-.38
export const glazing={
  music:[[5,-.993,2.77,3.84],[7,.903,2.77,3.84],[1,0,6.36,2.65]],
  scriptorium:[[2,0,3.44,3.85]],
  astronomy:[[3,0,3.55,4.03]],
  architect:[[6,0,3.37,4.94]],
  assembly:[[8,0,2.46,3.17],[4,0,5.39,2.01]]
}
export const DEEP=-34.2, ANNEX=1.08
// Each entry is the first of three contiguous facade bays. An optional third
// field opens an additional room through the middle of the rear wall.
const layout=[
  [[1,'mason','sculpture'],[27,'bakery','mill'],[45,'tavern']],
  [[1,'carpenter'],[21,'dye','linen'],[48,'scriptorium','library']],
  [[4,'music','chapel'],[21,'charts'],[42,'architect']],
  [[1,'herbs','infirmary'],[15,'store'],[34,'guard']],
  [[0,'loom'],[13,'sail'],[29,'bell']],
  [[0,'astronomy'],[10,'clock'],[22,'assembly']]
]
export const hallsByTurn=layout.map((row,turn)=>row.map(([first,kind,annexKind])=>{
  const step=1/bays(turn), t=turn+(first+1.5)*step
  const annex=annexKind?{kind:annexKind,get name(){return rooms[annexKind]},gate:1.64/(TAU*step*(radius(t)+BACK))}:null
  return {turn,first,kind,get name(){return rooms[kind]},annex,step,t,doors:[t-step,t+step],y:height(t)}
}))
export const halls=hallsByTurn.flat()
export const roomCount=halls.reduce((sum,h)=>sum+(h.annex?2:1),0)
export function hallAt(t) {
  return hallsByTurn[Math.floor(t)]?.find(h=>Math.abs(t-h.t)<1.5*h.step) ?? null
}
export function roomAt(t,d){
  const h=d<-HALF?hallAt(t):null
  return h?.annex && d<BACK?h.annex:h
}
export function ground(t,d) {
  const hall=d<SILL && hallAt(t)
  if(hall && glazing[hall.kind] && Math.abs(t-hall.t)<.5*hall.step)return hall.y
  return hall ? mix(height(t),hall.y,clamp((SILL-d)/(SILL-INNER),0,1)) : height(t)
}

// The floor plan is the union of the spiral, two short passages and a hall.
// Slide along the boundary on whichever side of the door we came from.
function indoorBounds(p,from) {
  const hall=hallAt(from.t) || hallAt(p.t)
  if(!hall) return false
  const safety=.49/((radius(p.t)+Math.max(p.d,hall.annex?DEEP:BACK))*TAU)
  const door=hall.doors[Number(from.t>hall.t)]
  const half=DOOR*hall.step-safety
  const wall=INNER-.51
  const bay=glazing[hall.kind] && Math.abs((from.d<=wall?p.t:from.t)-hall.t)<.5*hall.step
  if(bay && p.d>wall){
    const width=.5*hall.step-safety
    if(from.d>=MOUTH) p.d=MOUTH
    else if(from.d<=wall && Math.abs(p.t-hall.t)>width) p.d=wall
    else {
      p.t=clamp(p.t,hall.t-width,hall.t+width)
      p.d=Math.min(p.d,GLASS-.85)
    }
    return true
  }
  if(p.d<=wall || from.d<=wall){
    const {annex}=hall
    const rear=annex && from.d<BACK
    let limit=(rear?ANNEX:1.5)*hall.step-safety
    p.d=Math.max(p.d,annex?DEEP+.58:BACK+.58)
    // Slide along either face of the partition, then along the jamb while
    // crossing it. Both the arch geometry and this gate are 3.28 m wide.
    if(annex && Math.abs(p.d-BACK)<.62){
      const opening=annex.gate*hall.step-safety
      if(Math.abs(from.d-BACK)<.62-1e-6) limit=opening
      else if(Math.abs(p.t-hall.t)>opening) p.d=BACK+(rear?-.62:.62)
    }
    p.t=clamp(p.t,hall.t-limit,hall.t+limit)
    if(p.d>wall && Math.abs(p.t-door)>half) p.d=wall
  }else if(Math.abs(p.t-door)>half){
    if(from.d>=MOUTH) p.d=MOUTH
    else p.t=clamp(p.t,door-half,door+half)
  }
  return true
}

export class Collisions {
  constructor() { this.cells = new Map() }
  // Local rectangles in the unrolled road. Round corners use the player's radius.
  add(t,d,w,depth) {
    const s = (radius(t)+d)*TAU
    const span = (w/2+1)/s
    const item = {t,d,s,x:w/2,z:depth/2}
    for(let i=Math.floor(100*(t-span)); i<=Math.floor(100*(t+span)); i++){
      if(!this.cells.has(i)) this.cells.set(i,[])
      this.cells.get(i).push(item)
    }
  }
  bounds(p,from=p) {
    p.t = clamp(p.t, MIN, END-.003)
    if(p.d<MOUTH && indoorBounds(p,from)) return
    const pier = clamp(-p.t*130,0,1)
    const deck = clamp((p.t-6.82)*28,0,1)
    let gate=5.05
    for (const [start,end] of tunnels) {
      const gap=Math.max(start-p.t,p.t-end,0)*TAU*radius(p.t)
      gate=Math.min(gate,3.02+Math.max(0,gap-1)*.78)
    }
    const bridge = inside(p.t, bridges,.002)
    p.d = clamp(p.d, bridge ? -4.75 : -gate+.65-9*deck, (bridge ? 4.75 : gate)+16*pier)
  }
  resolve(p,from=p) {
    this.bounds(p,from)
    for(let n=0;n<3;n++) {
      for (const b of this.cells.get(Math.floor(p.t*100)) || []) {
        const x=(p.t-b.t)*b.s, z=p.d-b.d
        const dx=x-clamp(x,-b.x,b.x), dz=z-clamp(z,-b.z,b.z)
        const len=Math.hypot(dx,dz)
        if(len>=.49) continue
        if(len<1e-8) {
          p.d=b.d-Math.sign(b.d)*(b.z+.49)
        } else {
          const k=.49/len-1
          p.t+=dx*k/b.s
          p.d+=dz*k
        }
      }
      this.bounds(p,from)
    }
  }
}

export function move(p,forward,side,metres,collisions) {
  const from={t:p.t,d:p.d}
  const heading=direction(p.t,p.d), theta=angle(p.t)-p.yaw
  const tangent=(Math.sin(theta)*forward + Math.cos(theta)*side)*metres
  const radial=(-Math.cos(theta)*forward + Math.sin(theta)*side)*metres
  const r=radius(p.t)+p.d
  if(p.d<MOUTH && hallAt(p.t)){
    // Preserve world heading in the workshop, including when strafing.
    p.t+=Math.atan2(tangent,r+radial)/TAU
    p.d=Math.hypot(tangent,r+radial)-radius(p.t)
    collisions.resolve(p,from)
    return
  }
  const delta=tangent/(TAU*r)
  p.t+=delta
  p.d+=radial+WIDTH*delta
  collisions.resolve(p,from)
  p.yaw+=direction(p.t,p.d)-heading
}
