import * as THREE from 'three'
import {materials} from './textures.js'
import {Builder} from './geometry.js'
import {atmosphere,smoke,flock} from './atmosphere.js'
import {environment} from './environment.js'
import {tower} from './tower.js'
import {interiors} from './interiors.js'
import {daylight} from './daylight.js'
import {Player} from './player.js'
import {Collisions} from './route.js'
import {Sound} from './audio.js'

const canvas=document.querySelector('#scene')
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.transmissionResolutionScale=.75
renderer.shadowMap.enabled=true
renderer.shadowMap.type=THREE.PCFShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(31,1,.11,1450)
const sky=atmosphere(scene),collision=new Collisions(),actors={wheels:[]}
const b=new Builder(scene,materials())
tower(b,collision,actors)
const illuminate=interiors(b,collision)
b.flush()
environment(b,actors)
b.flush()

const updateLight=daylight(scene)
const vapor=smoke(scene,b.chimneys),birds=flock(scene)
const player=new Player(canvas,collision,new Sound())
let ratio=Math.min(devicePixelRatio,1.55),previous=performance.now(),time=0
function resize(){
  renderer.setPixelRatio(ratio)
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
}
window.addEventListener('resize',resize)
resize()
const params=new URLSearchParams(location.search)
player.startView(params.get('view'),scene.children.find(c=>c.isDirectionalLight))
if(params.has('debug')) window.babel={scene,camera,player,collision,renderer,windows:illuminate.windows,texturesReady:illuminate.texturesReady}
let samples=0,total=0
function animate(now) {
  const dt=Math.min(Math.max(0,(now-previous)*.001),.075)
  previous=now;time+=dt
  const fov=player.overview?31:71
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  player.update(dt,camera)
  updateLight(illuminate(player,time))
  sky(time,camera.position,player.overview)
  vapor(time,canvas.height)
  birds(time)
  for(const wheel of actors.wheels) wheel.rotateX(dt*.135)
  renderer.render(scene,camera)
  if(samples++>10) total+=dt
  if(samples>=101){
    if(total>2.01 && ratio>.85){
      ratio=Math.max(.85,ratio*.87)
      resize()
    }
    samples=0;total=0
  }
}
animate(previous)
document.querySelector('#loading').hidden=true
renderer.setAnimationLoop(animate)
