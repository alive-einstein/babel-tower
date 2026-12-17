import { ui, setText } from './i18n.js'
import {floorAt,stations, height, ground, point, direction,move,clamp,inside,tunnels,bridges,MIN,angle,halls,hallAt,roomAt,roomCount,INNER,DOOR} from './route.js'
const $=id=>document.getElementById(id)

export class Player {
  t=MIN+.004;d=0;pitch=0;yaw=direction(this.t);jump=0;vy=0
  overview=true; locked=false;drag=false;walk=0;strafe=0;keys=new Set()
  visited=new Set()
  constructor(canvas,collision,sound) {
    this.sound=sound;this.collision=collision;this.canvas=canvas
    const look=(x,y)=>{
      this.yaw-=x*.0021
      this.pitch=clamp(this.pitch-y*.0021,-1.49,1.49)
    }
    const mute=()=>{ this.muted=!!sound.active;sound.set(!this.muted) }
    const screen=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
    $('expand').onclick=screen;$('sound').onclick=mute
    canvas.addEventListener('click',()=>{
      if(this.touch || this.locked) return
      this.begin()
      try {
        if(canvas.requestPointerLock) canvas.requestPointerLock()?.catch(()=>this.fallback())
        else this.fallback()
      }catch{this.fallback()}
    })
    document.addEventListener('pointerlockchange',()=>{
      this.locked=document.pointerLockElement===canvas
      if(this.locked) this.drag=false
      this.keys.clear()
      this.sync()
    })
    document.addEventListener('pointerlockerror',()=>this.fallback())
    document.addEventListener('mousemove',e=>{
      if(this.locked || (this.drag && e.buttons===1)) look(e.movementX,e.movementY)
    })
    canvas.addEventListener('touchstart',e=>{
      e.preventDefault()
      this.touch=true;this.begin()
      for(const f of e.changedTouches) {
        if(f.clientX<innerWidth*.39) this.stick={x:f.clientX,y:f.clientY,id:f.identifier}
        else this.gaze={x:f.clientX,y:f.clientY,id:f.identifier}
      }
    },{passive:false})
    canvas.addEventListener('touchmove',e=>{
      for(const f of e.changedTouches) {
        if(f.identifier===this.gaze?.id) {
          look(2.1*(f.clientX-this.gaze.x),2.1*(f.clientY-this.gaze.y))
          this.gaze.x=f.clientX;this.gaze.y=f.clientY
        }
        if(f.identifier===this.stick?.id){
          this.walk=clamp((this.stick.y-f.clientY)/38,-1,1)
          this.strafe=clamp((f.clientX-this.stick.x)/38,-1,1)
        }
      }
    })
    for(const type of ['touchend','touchcancel']) canvas.addEventListener(type,e=>{
      for(const f of e.changedTouches) if(f.identifier===this.stick?.id) this.walk=this.strafe=0
    })
    window.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey) return
      const key=e.code
      if(key==='Space') e.preventDefault()
      if(e.repeat) return
      if(key==='KeyV'){
        if(!this.overview){
          document.exitPointerLock?.()
          this.overview=true;this.drag=false;this.keys.clear()
        }else this.overview=false
        this.sync()
      }
      if(key==='KeyH') document.body.classList.toggle('hidden')
      if(key==='KeyM') mute()
      if(key==='KeyF') screen()
      if(key==='Escape'){
        if(document.pointerLockElement===canvas) document.exitPointerLock()
        this.drag=false;this.keys.clear();this.sync()
      }
      if(/^Digit[1-7]$/.test(key)) this.teleport(+key.at(-1))
      if(key==='KeyN') sound.toggleMusic()
      if(['KeyW','KeyA','KeyS','KeyD','Space'].includes(key) && this.overview){
        this.overview=false;this.sync()
      }
      if(key==='Space'&& this.jump===0) this.vy=5.35
      this.keys.add(key)
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>this.keys.clear())
    this.sync()
  }
  begin(){
    this.overview=false
    if(!this.muted) this.sound.set(true)
    this.sync()
  }
  fallback(){this.drag=true;this.sync()}
  sync(){
    document.body.classList.toggle('walking',!this.overview)
    document.body.classList.toggle('locked',this.locked||this.touch||this.drag)
    setText($('enter'),this.overview?'start':'resume')
  }
  teleport(n) {
    this.overview=false;this.t=stations[n-1];this.d=this.jump=this.vy=0
    this.yaw=direction(this.t)
    this.pitch=n===7?-.08:.068
    this.sync()
  }
  // Shared links start at a viewpoint. Input and sound still require a click.
  startView(view,sun) {
    const rooms={
      chapel:['music',0,-25.48,.077,0],
      library:['scriptorium',0,-25.22,.055,0],
      music:['music',0,-17.45,.194,Math.PI],
      outside:['music',0,.43,.219,0],
      sunlight:['music',.17,-18.26,-.12,Math.PI-.17],
      charts:['charts',-.126,-16.34,.177,-.351],
      sail:['sail',-.124,-16.42,.19,-.342],
      glass:['scriptorium',0,-15.5,.241,Math.PI],
      architect:['architect',0,-15.85,.235,Math.PI],
      astronomy:['astronomy',0,-15.97,.216,Math.PI],
      assembly:['assembly',0,-15.77,.216,Math.PI],
      loom:['loom',0,-14.16,.079,0]
    }
    if(Object.hasOwn(rooms,view)){
      const [kind,u,d,pitch,aim]=rooms[view]
      const room=halls.find(h=>h.kind===kind)
      this.overview=false
      this.t=room.t+room.step*u;this.d=d
      this.yaw=angle(this.t)+aim;this.pitch=pitch
      this.sync()
      return
    }
    if(!['workshop','aqueduct','sun'].includes(view)) return
    const studio=halls.find(h=>h.kind==='architect')
    this.overview=false
    this.t=studio.doors[0];this.d=0
    this.yaw=angle(this.t);this.pitch=.15
    this.sync()
    if(view==='aqueduct'){
      this.d=4.97
      const [x,y,z]=point(this.t,this.d,1.73)
      this.yaw=Math.atan2(x+139,z+154)
      this.pitch=Math.atan2(13-y,Math.hypot(x+139,z+154))
    }else if(view==='sun'){
      this.t=halls.find(h=>h.kind==='music').t-.036
      const dir=sun.position.clone().sub(sun.target.position).normalize()
      this.yaw=Math.atan2(-dir.x,-dir.z)
      this.pitch=Math.asin(dir.y)-.18
    }
  }
  update(dt,camera) {
    if(this.overview){
      const distance=420*Math.max(1,1.21/camera.aspect)
      camera.position.set(2,106+(distance-420)*.13,distance)
      camera.lookAt(0,60,0)
      this.sound.update(2,false)
      return
    }
    const key=name=>Number(this.keys.has(name))
    let forward=key('KeyW')-key('KeyS')+this.walk,side=key('KeyD')-key('KeyA')+this.strafe
    const n=Math.max(1,Math.hypot(forward,side)),speed=key('ShiftLeft')||key('ShiftRight')?12.7:4.9
    let remaining=dt
    while(remaining>0){
      const step=Math.min(remaining,1/120)
      if(forward||side) move(this,forward/n,side/n,step*speed,this.collision)
      this.vy-=12.9*step
      this.jump=Math.max(0,this.jump+this.vy*step)
      if(!this.jump) this.vy=0
      remaining-=step
    }
    const y=ground(this.t,this.d)
    camera.position.set(...point(this.t,this.d,1.73+this.jump+y-height(this.t)))
    camera.rotation.set(this.pitch,this.yaw,0,'YXZ')
    const vault=inside(this.t,tunnels),room=roomAt(this.t,this.d)
    const hall=!room && this.d<2.5 && hallAt(this.t)
    const entry=hall && hall.doors.some(t=>Math.abs(this.t-t)<DOOR*hall.step)
    const location=room?room.name:entry?hall.name+ui.entrance:this.t<0?ui.quarry:this.t>=6.82?ui.summit:
      vault?ui.vault:inside(this.t,bridges)?ui.bridge:ui.ramp
    const level=ui.floor(floorAt(this.t))+' · '+location
    if($('floor').textContent!==level) $('floor').textContent=level
    const indoors=room && this.d<INNER
    if(indoors) this.visited.add(room.kind)
    const alt='↑ '+(y+this.jump).toFixed(1)+' m'+(indoors?'  ·  '+ui.explored+' '+this.visited.size+'/'+roomCount:'')
    if($('alt').textContent!==alt) $('alt').textContent=alt
    $('needle').style.transform='rotate('+this.yaw+'rad)'
    this.sound.update(y,vault||!!room,room?.kind)
  }
}
