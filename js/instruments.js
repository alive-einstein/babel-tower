import * as T from 'three'
import {tint,Surface,frame} from './geometry.js'

const brass=tint(0xe4ac56),gut=tint(0xffe9b2),ebony=tint(0x301b17)
const red=tint(0xc95531),blue=tint(0x244976),pearl=tint(0xffebbe)
const tau=2*Math.PI

function relief(shape,depth,bevel=.009){
  return new T.ExtrudeGeometry(shape,{depth,bevelThickness:bevel,bevelSize:bevel,
    curveSegments:20,bevelSegments:2}).translate(0,0,-depth/2)
}
function disk(b,x,y,z,r,color){
  b.put('hoop','plain',[x,y,z],[2*r,.011,2*r],color,[Math.PI/2,0,0])
}
function plinth(b,w,h,d){
  b.box('timber',0,h*.5,0,w*.94,h-.06,d*.93,.59)
  for(const k of [-1,1]){
    b.box('plank',0,h*.5+k*(h*.5-.032),0,w,.064,d,.82)
    b.box('plain',0,h*.5+k*(h*.5-.079),d*.467,w*.94,.018,.013,brass)
  }
}

// The treble pins and the shoulder follow the same shaped neck.
const neckY=t=>2.154-.255*Math.sin(t*Math.PI)+.361*t*t
export function harp(b){
  plinth(b,1.65,.236,.764)
  const box=new T.Shape()
  box.moveTo(.247,.234)
  box.bezierCurveTo(-.016,.412,-.529,1.382,-.638,2.17)
  box.lineTo(-.493,2.191)
  box.lineTo(.571,.273)
  box.lineTo(.495,.234)
  box.closePath()
  b.forms.soundbox=relief(box,.34,.012)
  b.put('soundbox','plank',[0,0,0],[1,1,1],1.14)
  b.beam('plain',[-.497,2.116,.188],[.505,.304,.188],.018,.018,brass)
  for(let j=0;j<7;j++){
    const y=.61+j*.172,x=.322-(y-.61)*.51-.135
    disk(b,x,y,.187,.045,brass)
    disk(b,x,y,.196,.032,ebony)
  }
  const neck=new T.Shape()
  neck.moveTo(-.587,neckY(0)-.085)
  for(let i=1;i<=40;i++)neck.lineTo(-.587+i*.03,neckY(i/40)-.085)
  neck.bezierCurveTo(.82,2.52,.75,2.792,.575,2.685)
  for(let i=40;i>=0;i--)neck.lineTo(-.587+i*.03,neckY(i/40)+.097)
  neck.closePath()
  b.forms.harpNeck=relief(neck,.245,.014)
  b.put('harpNeck','timber',[0,0,0],[1,1,1],.92)
  const pillar=new T.Shape()
  pillar.moveTo(.46,.239)
  pillar.bezierCurveTo(.643,.963,.64,1.736,.545,2.492)
  pillar.lineTo(.694,2.536)
  pillar.bezierCurveTo(.771,1.703,.754,.817,.658,.239)
  pillar.closePath()
  b.forms.harpPillar=relief(pillar,.262)
  b.put('harpPillar','timber',[0,0,0],[1,1,1],1.18)
  for(const y of [.278,.435,2.263,2.369]){
    const x=y>2?.632:.575
    b.put('hoop','plain',[x,y,0],[.306,.047,.374],brass)
  }
  for(let j=0;j<11;j++){
    const y=.574+j*.148,x=.684-.053*((y-1.45)**2)
    b.box('plain',x,y,.145,.049,.049,.011,j%2?brass:pearl,[0,0,.785])
  }
  b.put('lily','plain',[.605,2.526,.144],[.165,.197,.16],brass)
  for(let j=0;j<23;j++){
    const x=-.305+j*.0365,t=(x+.587)/1.2,y=neckY(t)
    const color=j%7===0?red:j%7===3?blue:gut
    const end=2.191-(x+.493)*1.803
    b.beam('plain',[x,end,.085],[x,y-.02,.085],.0056,.0056,color,'rod')
    disk(b,x,y,.146,.0135,brass)
    disk(b,x,end-.013,.189,.012,ebony)
    b.put('rod','iron',[x,y,-.161],[.018,.087,.018],1,[Math.PI/2,0,0])
  }
}

// Profile shared by the spruce soundboard, edge binding and 13 curved ribs.
function shell(b){
  const outline=new T.CubicBezierCurve(new T.Vector2(.003,.72),new T.Vector2(.57,.72),
    new T.Vector2(.542,1.257),new T.Vector2(.113,1.773)).getPoints(40)
  const shape=new T.Shape()
  shape.moveTo(.003,.72)
  for(const {x,y} of outline.slice(1))shape.lineTo(x,y)
  for(let i=outline.length-1;i>=0;i--)shape.lineTo(-outline[i].x,outline[i].y)
  shape.closePath()
  const hole=new T.Path()
  hole.absarc(0,1.33,.134,0,tau,true)
  shape.holes.push(hole)
  b.forms.spruce=relief(shape,.024,.002)
  b.put('spruce','sail',[0,0,.18],[1,1,1],tint(0xedc180))
  const g=new Surface(),n=13
  const point=({x,y},a)=>[x*Math.cos(a),y,.17-x*.91*Math.sin(a)]
  for(let j=0;j<n;j++)for(let k=1;k<outline.length;k++){
    const s=outline[k-1],e=outline[k]
    const a=j*Math.PI/n,c=(j+1)*Math.PI/n
    g.quad(point(s,a),point(e,a),point(e,c),point(s,c),1/40,1/n,j%2?.54:1.28,(k-1)/40,j/n)
  }
  b.forms.bowl=g.geometry()
  b.put('bowl','plank',[0,0,0],[1,1,1])
  for(let k=1;k<outline.length;k++){
    const s=outline[k-1],e=outline[k]
    for(const sign of [-1,1]){
      b.beam('plain',[sign*s.x,s.y,.192],[sign*e.x,e.y,.192],.012,.012,ebony)
      b.beam('plain',[sign*s.x*.956,s.y+.012,.195],[sign*e.x*.956,e.y+.012,.195],.005,.006,brass)
    }
  }
}
function rosette(b){
  disk(b,0,1.33,.139,.149,ebony)
  for(const [w,col] of [[.285,brass],[.313,ebony],[.342,brass]]){
    b.put('wheel','plain',[0,1.33,.199],[w,w,.179],col)
  }
  for(let j=0;j<10;j++){
    const a=tau*j/10
    b.put('wheel','plain',[.068*Math.sin(a),1.33+.068*Math.cos(a),.178],
      [.069,.141,.113],brass,[0,0,-a])
    disk(b,.119*Math.sin(a),1.33+.119*Math.cos(a),.182,.0061,pearl)
  }
  disk(b,0,1.33,.185,.023,brass)
}
export function lute(b){
  plinth(b,1.31,.527,.796)
  b.put('lily','plain',[0,.263,.372],[.26,.26,.35],brass)
  for(const k of [-1,1]){
    b.box('timber',.32*k,.635,0,.069,.215,.451)
    b.beam('timber',[.32*k,.72,-.139],[.184*k,1.048,-.138],.068)
    b.beam('timber',[.32*k,.702,.16],[.237*k,.803,.173],.065)
  }
  shell(b)
  rosette(b)
  b.box('timber',0,2.083,.109,.202,.732,.131,.59)
  b.box('plain',0,2.037,.191,.206,.827,.033,ebony)
  b.box('plain',0,2.427,.217,.213,.026,.038,pearl)
  for(let i=1;i<=9;i++){
    const y=2.427-(2.427-.93)*(1-2**(-i/12))
    b.box('plain',0,y,.21,.21,.009,.009,brass)
  }
  b.box('plain',0,.93,.219,.407,.065,.058,ebony)
  b.box('plain',0,.96,.251,.276,.014,.014,pearl)
  for(const s of [-1,1])disk(b,s*.211,.93,.231,.039,ebony)
  // Bent-back pegbox, tuning paddles and six courses of paired gut strings.
  const base=b.base
  const peg=frame(0,2.43,.139).multiply(new T.Matrix4().makeRotationX(-1.182))
  b.at(base.clone().multiply(peg))
  for(const s of [-1,1])b.box('timber',.079*s,.199,0,.046,.425,.118)
  for(let j=0;j<12;j++){
    const y=.033+j*.032,s=j%2?1:-1
    b.put('rod','plain',[.024*s,y,0],[.018,.255,.018],ebony,[0,0,Math.PI/2])
    b.put('round','plain',[.164*s,y,0],[.071,.051,.036],ebony)
  }
  b.at(base)
  for(let i=-2.5;i<=2.5;i++)for(const k of [-1,1]){
    const x=i*.027+k*.0048
    b.beam('plain',[x*1.53,.954,.254],[x,2.426,.233],.0035,.0035,gut)
  }
}
