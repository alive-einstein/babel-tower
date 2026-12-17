import {shipModel} from './ship.js'
import {fit} from './assets.js'
import {masonsBench} from './masonry.js'
import * as T from 'three'
import {along,tint} from './geometry.js'
import {height,ground,INNER,BACK} from './route.js'
import {random} from './textures.js'

const gold=tint(0xd9a751),bronze=tint(0xb17732),ember=tint(0xffdf89)
const burgundy=tint(0x952f1e),blue=tint(0x25474c)
const tau=2*Math.PI
function paintedCloth(drawing,turn=2) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d'),rnd=random(1603)
  ctx.fillStyle=drawing?'#e3bf84':'#972e1a'
  ctx.fillRect(0,0,512,512)
  ctx.strokeStyle=ctx.fillStyle=drawing?'#603c24':'#ffd078'
  ctx.lineWidth=drawing?3:8
  const stroke=(...points)=>{
    ctx.beginPath()
    for(let i=0;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1])
    ctx.stroke()
  }
  ctx.strokeRect(20,19,472,474)
  ctx.lineWidth=2
  ctx.strokeRect(32,30,448,451)
  if(drawing){
    ctx.save()
    ctx.globalAlpha=.22
    for(let i=40;i<480;i+=20){stroke(i,35,i,480);stroke(36,i,476,i)}
    ctx.restore()
    const ring=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.stroke()}
    ctx.lineWidth=3
    if(turn===0){
      for(const r of [120,132,172,180]){
        ctx.beginPath();ctx.arc(256,285,r,Math.PI,tau);ctx.stroke()
      }
      for(let j=0;j<=17;j++){
        const a=j*Math.PI/17
        stroke(256+132*Math.cos(a),285-132*Math.sin(a),256+172*Math.cos(a),285-172*Math.sin(a))
      }
      for(const x of [76,376]) ctx.strokeRect(x,285,60,122)
    }else if(turn===1){
      for(const y of [234,404]){
        stroke(63,y,256,y-160,449,y,63,y,63,y-7,449,y-7)
        stroke(148,y-69,256,y,364,y-69)
        stroke(256,y-160,256,y)
        for(const x of [148,364]) stroke(x,y-69,x,y)
      }
    }else if(turn===2){
      for(let level=0;level<6;level++){
        const y=407-level*52,n=11-level,width=34*n
        ctx.strokeRect(256-width/2,y-46,width,46)
        ctx.strokeRect(249-width/2,y-52,width+14,6)
        for(let i=0;i<n;i++){
          const x=256+(i-n/2+.5)*34
          ctx.beginPath();ctx.moveTo(x-11,y);ctx.arc(x,y-23,11,Math.PI,tau)
          ctx.lineTo(x+11,y);ctx.stroke()
        }
      }
    }else if(turn===3){
      for(let i=0;i<13;i++){
        const y=122+i*21
        stroke(73,y,441,y)
        for(let x=85;x<430;x+=9) if(rnd()>.22)
          stroke(x,y-3,x+2,y-6-rnd()*9,x+5,y-4)
      }
      for(const x of [72,304,369,440])stroke(x,94,x,390)
    }else if(turn===4){
      stroke(60,341,448,341,388,396,120,396,60,341)
      for(let j=0;j<3;j++){
        const w=102-j*20,y=303-j*83
        stroke(256-w,y,256+w,y,251+w,y-70,261-w,y-70,256-w,y)
        for(let i=-3;i<=3;i++) stroke(256+i*w/4,y,256+i*(w-5)/4,y-70)
      }
      stroke(256,53,90,344);stroke(256,53,422,344)
    }else{
      for(const r of [45,85,124,162,175]) ring(256,235,r)
      for(let i=0;i<72;i++){
        const a=tau*i/72,r=i%6===0?142:158
        stroke(256+r*Math.sin(a),235+r*Math.cos(a),256+173*Math.sin(a),235+173*Math.cos(a))
      }
      for(let i=0;i<60;i++){
        const a=tau*rnd(),r=rnd()*142
        ring(256+r*Math.sin(a),235+r*Math.cos(a),1+rnd()*2)
      }
      stroke(79,306,433,164)
    }
    stroke(40,408,475,408);stroke(256,50,256,435)
    for(let j=0;j<7;j++){
      ctx.beginPath();ctx.arc(70,104,6*j,0,tau);ctx.stroke()
    }
    for(let i=0;i<55;i++){
      const x=75+i*6
      stroke(x,441,x+3,441-rnd()*12,x+6,443)
    }
  }else{
    ctx.save();ctx.translate(256,245)
    ctx.lineWidth=6
    ctx.beginPath();ctx.arc(0,0,154,0,tau);ctx.stroke()
    for(let i=0;i<8;i++){
      const r=i%2?112:182
      ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(32,-32);ctx.lineTo(0,0);ctx.fill()
      ctx.lineWidth=3;stroke(0,-r,-32,-32,0,0)
      ctx.rotate(Math.PI/4)
    }
    ctx.restore()
    ctx.lineWidth=6
    for(const u of [58,454]) for(const v of [62,450]) stroke(u,v-12,u+12,v,u,v+12,u-12,v,u,v-12)
  }
  const image=ctx.getImageData(0,0,512,512)
  for(let i=0;i<image.data.length;i+=4){
    const x=(i/4)%512
    const v=.95+.07*Math.sin(x*.055)+rnd()*.12-(x%3===0?.08:0)
    for(let c=0;c<3;c++) image.data[i+c]*=v
  }
  ctx.putImageData(image,0,0)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshLambertMaterial({map,side:T.DoubleSide})
}
export function workshopArt(b) {
  b.mats.banner=paintedCloth(false)
  for(let i=0;i<6;i++) b.mats['drawing'+i]=paintedCloth(true,i)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d'),shade=ctx.createRadialGradient(64,64,5,64,64,64)
  shade.addColorStop(0,'rgba(34,14,3,.58)')
  shade.addColorStop(.55,'rgba(34,14,3,.32)')
  shade.addColorStop(1,'rgba(34,14,3,0)')
  ctx.fillStyle=shade;ctx.fillRect(0,0,128,128)
  b.mats.contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false})
  b.forms.sheet=new T.PlaneGeometry()
  return {paper:tint(0xf0cc8b),ink:tint(0x302319)}
}

export function contact(b,w,d){
  b.put('sheet','contact',[0,.009,0],[w,d,1],1,[-Math.PI/2,0,0])
}

export function lantern(b,x,y,z,s=1) {
  b.box('dark',x,y,z,.32*s,.46*s,.32*s,ember)
  for(const sign of [-1,1]){
    b.box('iron',x,y+sign*.25*s,z,.46*s,.065*s,.46*s)
    for(const k of [-1,1]) b.box('iron',x+.16*sign*s,y,z+.16*k*s,.034*s,.46*s,.034*s)
  }
  b.put('spike','plain',[x,y+.39*s,z],[.69*s,.25*s,.69*s],bronze)
}

export function barrel(b,x,z,s){
  b.put('barrel','plank',[x,.62*s,z],[s,1.24*s,s])
  for(const h of [.15,.34,.9,1.09]){
    const r=(1.03-Math.abs(h-.62)*.25)*s
    b.put('hoop','iron',[x,h*s,z],[r,.07,r])
  }
}
export function crate(b,x,y,z,s){
  b.box('plank',x,y+s/2,z,s,s,s,.78)
  for(const k of [-1,1]){
    b.box('timber',x,y+s/2,z+k*s*.5,.093,s*1.23,.08,1.14,[0,0,k*.77])
    b.box('timber',x,y+s/2+k*(s-.12)/2,z,s+.08,.105,s+.12,1.05)
  }
}
export function shelves(b,turn,art){
  for(const x of [-1.35,1.35]) b.box('timber',x,1.59,0,.16,3.18,.71)
  for(let j=0;j<5;j++){
    b.box('plank',0,.19+.71*j,0,2.74,.12,.64,.92)
    if(j===4) continue
    if((j+turn)%2){
      for(let i=0;i<12;i++){
        const h=.38+((i*7+j)%5)*.048
        b.box('plain',i*.2-1.1,.25+.71*j+h/2,0,.18,h,.42,
          [burgundy,bronze,blue,art.ink][(i+turn*j)%4])
        b.box('plain',i*.2-1.1,.36+.71*j,.215,.16,.026,.02,gold)
      }
    }else {
      for(let i=-2;i<=2;i++){
        b.put('rod','sail',[i*.46,.405+.71*j,0],[.29,.59,.29],.87,[Math.PI/2,0,0])
        b.put('rod','timber',[i*.46,.405+.71*j,0],[.303,.077,.303],.59,[Math.PI/2,0,0])
      }
    }
  }
}

function centerpiece(b,turn,art){
  for(const s of [-1,1]){
    for(const k of [-1,1]) b.box('timber',s*1.42,.49,k*.68,.21,.98,.2)
    b.box('timber',s*1.42,.31,0,.19,.16,1.41)
  }
  b.box('timber',0,.29,0,2.86,.16,.21)
  b.box('plank',0,.985,0,3.45,.16,1.78,1.11)
  b.put('sheet','drawing'+turn,turn===4?[.88,1.073,.626]:[1.096,1.073,.214],turn===4?[.86,.395,1]:[.93,1.07,1],1,[-Math.PI/2,0,.11])
  lantern(b,-1.446,1.25,turn===0?-.47:.5,.64)
  if(turn===0){
    masonsBench(b)
  }else if(turn===1){
    for(const z of [-.44,.44]){
      for(const x of [-.89,.89]) b.beam('timber',[x,1.07,z],[0,2.52,z],.11)
      b.box('timber',0,1.14,z,1.94,.13,.11)
    }
    for(const x of [-.8,0,.8]) b.box('timber',x,2.5-Math.abs(x)*1.62,0,.14,.13,1.32)
    for(let i=0;i<6;i++) b.box('plank',.41,1.86,i*.14-.36,1.72,.052,.137,1.2,[0,0,-1.02])
  }else if(turn===2){
    // A small, stepped study of the tower on the architect's bench.
    for(let j=0;j<7;j++){
      const r=.74-.078*j,y=1.08+j*.202,n=20-j*2
      b.put('hoop',j>4?'brick':'block',[0,y+.088,0],[r*2,.17,r*2],1.14)
      b.put('hoop','block',[0,y+.188,0],[r*2+.08,.03,r*2+.08],1.18)
      for(let k=0;k<n;k++){
        const a=tau*(k+.5)/n
        b.box('plain',Math.sin(a)*r,y+.068,Math.cos(a)*r,.062,.117,.024,art.ink,[0,a,0])
      }
    }
  }else if(turn===4){
    shipModel(b,1.065,true)
  }else{
    // Brass armillary sphere.
    b.put('rod','timber',[0,1.24,0],[.42,.36,.42])
    b.put('ball','plain',[0,2,0],[.39,.39,.39],blue)
    for(let j=0;j<5;j++) b.put('wheel','plain',[0,2,0],[1.2,1.2,.61],gold,[j*.54,.23,-.22])
    b.put('wheel','plain',[0,2,0],[1.43,1.43,.66],bronze,[0,-.52,0])
    b.beam('plain',[-.25,1.32,0],[.25,2.74,0],.055,.055,gold)
  }
}

export function entrances(b,room,{base,width},banner){
  for(const t of room.doors){
    const side=t>room.t?1:-1
    b.at(along(t,-5.8))
    const x=side*width(-5.8)*.39
    // Emblems and lamps mark entrances from both directions on the spiral.
    const turn=[0,-side*1.11,0]
    b.box('timber',x,5.08,.77,.12,.13,2.44)
    b.box('plain',x,4.85,1.89,1.58,.065,.065,bronze,turn)
    const size=fit(banner,1.34,1.92)
    b.put('pennant','wind'+banner,[x,4.83-size[1]/2,1.89],size,1,turn)
    b.box('iron',x,4.97,1.89,.077,.32,.077)
    b.at(along(t,-10.7,ground(t,-10.7)-height(t)))
    b.box('iron',0,5.32,0,.047,2.84,.047)
    lantern(b,0,3.55,0,.86)
  }
  const mid=(INNER+BACK)/2
  b.at(base(0,mid))
  const high=['bell','guard','loom','charts','assembly','astronomy','sail'].includes(room.kind)
  const h=high?4.33:3.45
  const length=4.6+width(mid)*.5-h-.43
  b.box('iron',0,h+.43+length/2,0,.05,length,.05)
  lantern(b,0,h,0,1.27)
  for(const s of [-1,1]){
    b.at(base(s,mid))
    if(room.kind!=='loom'){
      b.box('iron',0,4.15,0,.047,.72,.047)
      lantern(b,0,3.48,0,1.15)
    }
    // Timber braces tie the high brick arcades together.
    const w=width(mid)
    b.box('timber',0,4.44,0,w,.21,.19,.84)
    for(const k of [-1,1]) b.beam('timber',[k*w*.48,3.12,0],[k*w*.29,4.42,0],.16)
  }
}

export function workshop(b,coll,room,{base,at},art){
  const mid=(INNER+BACK)/2
  b.at(base(0,mid))
  contact(b,6.1,3.65)
  centerpiece(b,room.turn,art)
  coll.add(room.t,mid,3.65,2.09)
  if(!room.annex){
    b.at(base(0,BACK+.26))
    b.box('timber',0,2.55,0,3.33,3.27,.12,.68)
    b.put('sheet','drawing'+room.turn,[0,2.55,.071],[3.05,3.02,1])
    coll.add(at(0),BACK+.22,3.5,.38)
  }
  for(const s of [-1,1]){
    b.at(base(s,BACK+.71))
    contact(b,4.82,2.24)
    shelves(b,room.turn+(s>0?1:0),art)
    coll.add(at(s),BACK+.71,3.03,.89)
    const u=1.24*s
    for(const [d,high] of [[-15.3,false],[-21.55,true]]){
      // Leave the new wall hangings and low window sills unobstructed.
      if(!high && (room.kind==='architect'||(room.kind==='astronomy' && s<0))) continue
      b.at(base(u,d))
      contact(b,2.43,3.47)
      if((s>0)===high){
        barrel(b,0,0,1.04);barrel(b,0,1.06,.86)
      }else{
        crate(b,0,0,0,1.12)
        if(high)crate(b,0,1.12,0,1.06)
      }
      coll.add(at(u),d+.31,1.35,2.37)
    }
  }
}
