import {part, bpm, duration} from './score.js'

// The score is rendered once in a worker. A wraparound buffer preserves note
// releases and hall reflections when the last pulse meets the first one.
export const sampleRate=24000
const tau=Math.PI*2
const profiles=[
  // brightness, first three vowel formants, pan, level
  [1.12, [690,1170,2760],-.31,.83],
  [1.19, [554,1030,2480], .33,.87],
  [1.11, [610,1110,2410],-.12,.93],
  [1.03, [485, 951,2290], .14,1.04]
]
const smooth=x=>x*x*(3-2*x)
const len=2048

// Two vowels per pitch. Keep the formants in place when the pitch changes.
function vowel(f,voice,open) {
  const [roll,centres]=profiles[voice],table=new Float32Array(len)
  const size=open?1:.81
  for(let k=1;k*f<6600;k++){
    const band=(i,bw)=>Math.exp(-.5*((k*f-size*centres[i])/bw)**2)
    const amp=(.38+1.6*band(0,131)+1.44*band(1,183)+.96*band(2,250)+(k===1?.72:0))/k**roll
    const phi=.28*Math.sin(k*2.32+voice*1.77)
    for(let j=0;j<len;j++)table[j]+=amp*Math.sin(tau*k*j/len+phi)
  }
  const norm=Math.sqrt(table.reduce((sum,x)=>sum+x*x,0)/len)*1.62
  return table.map(x=>x/norm)
}
function choir(left,right) {
  let seed=1563
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  const sec=60/bpm
  for(let voice=0;voice<4;voice++){
    const score=part(voice),bank=new Map()
    const [, ,pan,level]=profiles[voice]
    for(let j=0;j<score.length;j++){
      const note=score[j],freq=440*2**((note.midi-69)/12)
      if(!bank.has(freq))bank.set(freq,[vowel(freq,voice,false),vowel(freq,voice,true)])
      const [a,b]=bank.get(freq)
      const phrase=(note.beat%48)/48
      const arc=.82+.18*Math.sin(phrase*Math.PI)
      const ending=(note.beat+note.length)%48===0
      const dynamic=level*arc*(.92+random()*.1)*(note.beat%4===0?1.08:.98)
      const dur=note.length*sec-(ending?.23:.018)
      // A pair of slightly different singers per line; pitch settles after onset.
      for(const side of [-1,1]){
        const p=pan+side*.16
        const gl=Math.sqrt((1-p)*.5)*dynamic,gr=Math.sqrt((1+p)*.5)*dynamic
        const start=Math.round((note.beat*sec+.008+random()*.021)*sampleRate)
        const attack=Math.min(.14,dur*.26)*(.9+random()*.2),release=ending?.48:.154
        const step=len*freq*(1+side*.0011+(random()-.5)*.0016)/sampleRate
        const lfo=(4.38+random()*1.14)*tau,phase=random()*tau
        const light=.24+.21*Math.sin(phase)+.21*(note.beat%4===0)
        const onset=Math.sign((score[j-1]?.midi||note.midi)-note.midi)*.009
        let x=random()*len,air=0
        for(let i=0;i<(dur+release)*sampleRate;i++){
          const t=i/sampleRate,u=t/dur
          const breath=smooth(Math.min(1,t/attack,(dur+release-t)/release))
          const vibrato=Math.sin(lfo*t+phase)
          const swell=Math.sin(Math.PI*Math.min(1,u))
          const drift=.0029*vibrato*Math.min(1,3*t)+.001*Math.sin(t*7.82+phase)+onset*Math.max(0,1-13*t)
          x+=step*(1+drift)
          if(x>=len)x-=len
          const k=x|0,next=(k+1)%len
          const v=light+.25*swell
          const tone=(a[k]+(a[next]-a[k])*(x-k))*(1-v)+(b[k]+(b[next]-b[k])*(x-k))*v
          air=.58*air+(random()-.5)*.32
          const sample=(tone+air*(.017+.08*Math.max(0,1-9*t)))*breath*(.84+.19*swell+.021*vibrato)
          const n=(start+i)%left.length
          left[n]+=sample*gl
          right[n]+=sample*gr
        }
      }
    }
  }
}

// Parallel damped combs followed by two all-pass diffusers. Prime the delay
// lines with the last four seconds so the echo crosses the loop boundary.
function hall(dry,other,side) {
  const n=dry.length,wet=new Float32Array(n),tail=sampleRate*4
  for(const size of [1103,1259,1453,1627,1867,2081]){
    const delay=size+side*59,ring=new Float32Array(delay)
    const gain=.001**(delay/(sampleRate*2.86))
    let k=0,lo=0
    for(let i=-tail;i<n;i++){
      const j=i<0?n+i:i
      lo=.34*lo+.66*ring[k]
      ring[k]=dry[j]*.64+other[j]*.36+lo*gain
      if(++k===delay)k=0
      if(i>=0)wet[j]+=lo*.123
    }
  }
  for(const size of [373,181]){
    const ring=new Float32Array(size+side*28)
    let k=0
    for(let i=-tail;i<n;i++){
      const val=wet[i<0?n+i:i],out=ring[k]-.57*val
      ring[k]=val+.57*out
      if(++k===ring.length)k=0
      if(i>=0)wet[i]=out
    }
  }
  return wet
}

export function render(){
  const n=Math.round(sampleRate*duration),left=new Float32Array(n),right=new Float32Array(n)
  choir(left,right)
  const a=hall(left,right,0),b=hall(right,left,1)
  let peak=0
  for(let i=0;i<n;i++){
    left[i]=Math.tanh(.24*(left[i]+a[i]))
    right[i]=Math.tanh(.24*(right[i]+b[i]))
    peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
  }
  for(let i=0;i<n;i++){left[i]*=.84/peak;right[i]*=.84/peak}
  return {left,right,sampleRate}
}
