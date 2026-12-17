import { ui, setText } from './i18n.js'
import {clamp,TOP} from './route.js'

export class Sound {
  musicEnabled=true
  // Render once, then let Web Audio wrap at the exact last frame. Muting the
  // score changes only its gain so a return to the hall keeps the same beat.
  prepareScore(ctx){
    const play=({left,right,sampleRate})=>{
      const buffer=ctx.createBuffer(2,left.length,sampleRate)
      buffer.copyToChannel(left,0)
      buffer.copyToChannel(right,1)
      const source=this.music=ctx.createBufferSource()
      source.buffer=buffer
      source.loop=true
      source.loopEnd=buffer.duration
      source.connect(this.musicGain)
      source.start()
      this.mixScore()
    }
    const fallback=async()=>{
      const {render}=await import('./choir.js')
      play(render())
    }
    let worker
    try{
      worker=new Worker(new URL('./music-worker.js',import.meta.url),{type:'module'})
    }catch{
      fallback()
      return
    }
    worker.onmessage=({data})=>{worker.terminate();play(data)}
    worker.onerror=()=>{worker.terminate();fallback()}
  }
  mixScore(){
    if(this.music) this.musicGain.gain.setTargetAtTime(
      this.musicEnabled?(this.level??.255):0,this.ctx.currentTime,.26)
  }
  toggleMusic(){
    this.musicEnabled=!this.musicEnabled
    this.mixScore()
    setText(document.getElementById('music'),this.musicEnabled?'music':'restore')
  }
  init() {
    const ctx=this.ctx=new AudioContext()
    this.master=ctx.createGain()
    this.master.gain.value=0
    this.master.connect(ctx.destination)
    this.musicGain=ctx.createGain()
    this.musicGain.gain.value=0
    this.musicGain.connect(this.master)
    const ambient=ctx.createGain()
    ambient.gain.value=.67
    ambient.connect(this.master)
    this.prepareScore(ctx)
    const sound=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate),data=sound.getChannelData(0)
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
    const noise=(hz,mod,depth)=>{
      const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(),gain=ctx.createGain()
      filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=1.32
      gain.gain.value=0
      const wave=ctx.createOscillator(),amount=ctx.createGain()
      wave.frequency.value=mod;amount.gain.value=depth;wave.connect(amount).connect(filter.frequency)
      source.buffer=sound;source.loop=true
      source.connect(filter).connect(gain).connect(ambient)
      source.start();wave.start()
      return gain.gain
    }
    this.wind=noise(336,.14,115)
    this.surf=noise(682,.188,350)
    this.rumble=noise(109,.092,33)
    const hammer=()=>{
      if(ctx.state==='running' && this.active && this.low>.08){
        const time=ctx.currentTime,creak=Math.random()>.68
        for(const frequency of (creak?[162,324]:[862,1306,2148])) {
          const osc=ctx.createOscillator(),g=ctx.createGain()
          osc.type=creak?'triangle':'sine'
          osc.frequency.setValueAtTime(frequency,time)
          osc.frequency.linearRampToValueAtTime(frequency*(creak?1.34:.94),time+(creak?.49:.12))
          g.gain.setValueAtTime(.0001,time)
          g.gain.exponentialRampToValueAtTime(.016*this.low,time+(creak?.16:.004))
          g.gain.exponentialRampToValueAtTime(.0001,time+(creak?.82:.29))
          osc.connect(g).connect(ambient);osc.start(time);osc.stop(time+1)
        }
      }
      setTimeout(hammer,370+Math.random()*2500)
    }
    hammer()
  }
  set(on) {
    if(on && !this.ctx) this.init()
    this.active=on
    if(this.ctx){
      if(on) this.ctx.resume()
      this.master.gain.setTargetAtTime(on?.54:0,this.ctx.currentTime,.18)
    }
    document.body.classList.toggle('audible',on)
    document.getElementById('sound').ariaLabel=on?ui.mute:ui.sound
  }
  update(y,vault,room) {
    if(!this.ctx || !this.active) return
    const high=clamp(y/TOP,0,1),k=vault?.26:1
    const t=this.ctx.currentTime
    const level=room==='music'||room==='chapel'?.46:room?.32:.255
    if(level!==this.level){this.level=level;this.mixScore()}
    this.low=(1-high)**2*(room?.24:1)
    this.wind.setTargetAtTime(k*(.092+.62*high),t,.46)
    this.rumble.setTargetAtTime((room?.37:1)*(.23+.29*high),t,.44)
    this.surf.setTargetAtTime(k*this.low*.31,t,.55)
  }
}
