import * as T from 'three'
import {random} from './textures.js'
import {part} from './score.js'

const tau=Math.PI*2
const gold='#eaba62',ivory='#ffe5a3',oxblood='#852e28',indigo='#173748',ink='#452722'

// A common set of drafting tools for cloth and parchment.
function paint(draw){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d'),rng=random(1563)
  function line(color,w,...xy){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath()
    for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    c.stroke()
  }
  function disk(x,y,r,col,rim,w=2){
    c.beginPath();c.arc(x,y,r,0,tau)
    if(col){c.fillStyle=col;c.fill()}
    if(rim){c.strokeStyle=rim;c.lineWidth=w;c.stroke()}
  }
  function border(bg,edge=gold){
    c.fillStyle=bg;c.fillRect(0,0,512,512)
    c.strokeStyle=edge
    for(const [d,w] of [[14,5],[23,2],[48,3]]){
      c.lineWidth=w;c.strokeRect(d,d,512-2*d,512-2*d)
    }
    for(let j=0;j<4;j++){
      for(let x=40;x<480;x+=24)line(edge,2,x-8,35,x,28,x+8,35,x,42,x-8,35)
      c.translate(512,0);c.rotate(tau/4)
    }
  }
  draw({c,line,disk,border,rng})
  const pixels=c.getImageData(0,0,512,512),d=pixels.data
  for(let i=0;i<d.length;i+=4){
    const x=(i/4)%512,y=i/2048|0
    const v=.91+rng()*.12+.07*Math.sin(x*.057)+(x%2?.045:0)-(y%3===0?.1:0)
    for(let k=0;k<3;k++)d[i+k]*=v
  }
  c.putImageData(pixels,0,0)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshLambertMaterial({map,side:T.DoubleSide})
}

function woven({c,disk,border,line}){
  border('#832937')
  c.translate(256,256)
  for(let j=0;j<4;j++){
    line(gold,3,-183,-81,-183,-183,-81,-183)
    for(let i=0;i<5;i++){
      const x=-151+i*31
      disk(x,x,13,indigo,gold)
      line(ivory,3,x-5,x,x+5,x);line(ivory,3,x,x-5,x,x+5)
    }
    c.rotate(tau/4)
  }
  disk(0,0,119,'#1b5260',gold,4)
  for(let i=0;i<16;i++){
    const h=i%2?102:175
    line(gold,4,0,-h,20,-77,0,-46,-20,-77,0,-h)
    disk(0,-h,6,ivory)
    c.rotate(tau/16)
  }
  disk(0,0,42,oxblood,gold,5)
  for(let i=0;i<8;i++){disk(0,-23,10,gold);c.rotate(tau/8)}
}

function musicPage({c,line,border}){
  border('#efd59e',ink)
  c.fillStyle=oxblood;c.font='italic 35px Georgia,serif';c.fillText('Ad altum',187,91)
  for(let v=0;v<4;v++){
    const y=141+v*91
    for(let k=-2;k<=2;k++)line(ink,1.8,66,y+k*11,446,y+k*11)
    c.font='bold 37px Georgia,serif';c.fillStyle=oxblood
    c.fillText('CCTF'[v],69,y+12)
    for(const note of part(v).filter(n=>n.beat<30)){
      const x=107+note.beat*11,h=y-3.35*(note.midi-[64,59,54,48][v])
      line(ink,2,x,h-5,x+4,h,x,h+5,x-4,h,x,h-5)
      if(note.length<2)line(ink,2,x+4,h,x+4,h-27)
    }
  }
}

function seaChart({c,line,disk,rng,border}){
  border('#e4bc7c',ink)
  c.beginPath();c.rect(51,51,410,410);c.clip()
  for(let i=0;i<24;i++){
    const a=tau*i/24
    line(i%3?'#996535':oxblood,1,314,204,314+490*Math.cos(a),204+490*Math.sin(a))
  }
  for(let j=0;j<2;j++){
    const pts=[]
    for(let i=-2;i<48;i++)pts.push(115+42*Math.sin(i*.26)+30*Math.sin(i*.46)+rng()*31,i*12)
    line(ink,5,...pts,0,565,0,-24)
    c.fillStyle='#809579';c.fill()
    c.translate(512,512);c.rotate(Math.PI)
  }
  for(const r of [40,51,56])disk(314,204,r,null,ink,2)
  c.translate(314,204)
  for(let i=0;i<16;i++){
    line(ink,1,0,0,7,-13,0,i%2?-30:-69,0,0)
    c.fillStyle=i%2?indigo:oxblood;c.fill();c.rotate(tau/16)
  }
}

export function ornaments(b){
  Object.assign(b.mats,{woven:paint(woven),score:paint(musicPage),
    chart:paint(seaChart)})
  b.forms.bell=new T.LatheGeometry([
    [.06,1.85],[.41,1.8],[.62,1.66],[.67,1.45],[.78,.61],[.93,.27],[1.12,.1],
    [1.12,0],[1,0],[.8,.22],[.55,1.35],[.49,1.49],[.06,1.61]
  ].reverse().map(([x,y])=>new T.Vector2(x,y)),32)
  b.forms.round=new T.SphereGeometry(.5,16,10)
}
