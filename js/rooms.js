import {shipModel} from './ship.js'
import {fabrics,hanging as textile} from './fabrics.js'
import {fit,guild} from './assets.js'
import {harp,lute} from './instruments.js'
import {galleryStone} from './masonry.js'
import {tint,frame} from './geometry.js'
import {bakeryTable} from './bakery.js'
import {warehouse} from './warehouse.js'
import {BACK,DEEP,INNER} from './route.js'
import {entrances,workshop,contact,barrel,crate,lantern,shelves} from './workshops.js'
import {gold,cream,dyes,table,candle,bottle,rack,bench,oven,lectern,loom,bell,clock} from './furniture.js'

const sides=[-1,1],mid=(INNER+BACK)/2
const crafts=['mason','carpenter','architect','store','sail','astronomy']
function hanging(b,art,w,h){
  b.box('timber',0,2.8+h/2,0,w+.27,.08,.08)
  for(const x of [-.4*w,.4*w])b.box('iron',x,2.8+h/2,-.39,.051,.054,.78)
  b.put('sheet',art,[0,2.8,.04],[w,h,1])
}
function books(b,art){
  shelves(b,1,art)
  candle(b,-.92,3.09,.02)
  candle(b,-.68,3.09,.02,.28)
}
function vat(b,i){
  barrel(b,0,0,1.36)
  b.put('hoop','plain',[0,1.694,0],[1.1,.025,1.1],dyes[i])
  b.beam('timber',[.02,1.65,0],[.58,2.54,.21],.073)
}
function arms(b,i){
  b.box('timber',0,.14,0,2.48,.28,.79)
  b.box('timber',0,1.64,0,2.43,.16,.27)
  for(let x=-1;x<=1;x+=.5){
    b.box('timber',x,1.69,.11,.056,3,.056)
    b.put('spike','iron',[x,3.35,.11],[.19,.52,.19])
  }
  b.put('hoop','plain',[0,1.17,.23],[1.45,.12,1.45],dyes[i],[Math.PI/2,0,0])
  b.put('wheel','plain',[0,1.17,.31],[1.5,1.5,1],gold)
  for(const rot of [0,Math.PI/2]) b.box('plain',0,1.17,.319,.14,1.33,.04,cream,[0,0,rot])
  b.put('round','iron',[0,1.17,.36],[.4,.4,.28])
}
function ship(b){
  table(b,3.28,1.61)
  shipModel(b,1)
  b.put('sheet','chart',[-.77,1.012,.54],[1.12,.44,1],1,[-Math.PI/2,0,.07])
}
function guildHall(b,place,room,art,rotate){
  const kind=room.kind
  // Keep the front cross-aisle and the routes around both sides of the table free.
  switch(kind){
    case 'bakery':
      place(0,mid,3.47,1.76)
      table(b,3.42,1.67)
      bakeryTable(b)
      for(const u of sides){place(u,-22.66,3.45,2.41);oven(b)}
      break
    case 'tavern':
      place(0,mid,3.76,2.77)
      table(b,3.7,1.35)
      for(const s of sides)table(b,3.44,.49,.52,1.1*s)
      for(let j=-2;j<=2;j++){
        bottle(b,j*.67,1,0,.96,3)
        b.put('hoop','block',[j*.67,1.023,.4],[.38,.05,.38])
      }
      for(const s of sides){
        place(s,-22.13,2.7,2.57)
        for(const z of [-.6,.6])for(const x of [-.6,.6])barrel(b,x,z,1.1)
        place(s,mid,2.49,1.2);table(b,2.42)
        for(let j=-2;j<=2;j++) bottle(b,j*.4,1,0,.9,j+2)
      }
      place(0,-22.73,3.46,2.44);oven(b)
      break
    case 'dye':
      for(let j=-1;j<=1;j++){
        place(j*1.17,mid,1.56,1.56);vat(b,j+1)
        if(j===0)continue
        place(j,-23.4,3.27,.56)
        b.box('timber',0,4.16,0,3.44,.12,.11)
        for(const x of [-1.44,1.44]) b.box('iron',x,4.16,-.52,.072,.072,1.04)
        for(let i=-1;i<=1;i++)b.box('sail',i,2.73,.04,.88,2.89,.08,dyes[i+j+2])
      }
      break
    case 'scriptorium':
      place(0,mid,2.76,1.32)
      table(b)
      for(const x of [-.68,.28]){
        b.put('sheet','score',[x,1.011,0],[.79,.94,1],1,[-Math.PI/2,0,.06])
        candle(b,x+.39,1,-.38)
      }
      bottle(b,1.01,1,.23,.68,1)
      b.beam('plain',[1.01,1.39,.23],[1.29,1.88,.23],.052,.025,cream)
      for(const u of sides){
        place(u,-23.43,3.04,.86);books(b,art)
        place(u*1.17,mid,1.42,.93);lectern(b,false)
      }
      break
    case 'music':
      // Keep a line of sight across the nave from the chapel to the outer arcade.
      for(const u of sides){
        place(u,mid,1.77,1.06)
        b.base.multiply(frame(0,0,0,-u*.17))
        if(u<0)harp(b)
        else lute(b)
        place(u*.49,-21.58,.93,1.47)
        b.base.multiply(frame(0,0,0,u*Math.PI/2))
        lectern(b,true)
        place(u,-21.63,.82,2.24);bench(b,2,-u*Math.PI/2)
        place(u,-23.81,2.48,.21);textile(b,'banner7',2.18,3.51)
      }
      break
    case 'charts':
      place(0,mid,3.36,1.72);ship(b)
      place(0,-23.66,3.96,.26);hanging(b,'chart',3.56,3.53)
      for(const u of sides){
        place(u,-23.44,3.1,.95);books(b,art)
        place(u,mid,1.43,.89);lectern(b,false)
      }
      break
    case 'herbs':
      place(0,mid,2.79,1.41);table(b)
      for(let j=-3;j<=3;j++)bottle(b,j*.34,1,-.28,1+(j%3)*.16,j+3)
      for(const x of [-.77,0,.77]){
        b.put('hoop','tile',[x,1.17,.19],[.44,.34,.44])
        for(let j=-2;j<=2;j++)b.put('round','plain',[x+j*.078,1.45,.19],[.13,.57,.17],
          tint(j%2?0x799344:0x42582a),[0,0,-j*.48])
      }
      for(const u of sides){
        place(u,-23.48,2.61,.82);rack(b)
        place(u*1.17,mid,1.51,1.46);barrel(b,0,0,1.26)
      }
      break
    case 'guard':
      place(0,mid,2.64,.98);arms(b,1)
      for(const u of sides){
        place(u,-23.16,2.54,1);arms(b,u<0?0:3)
        place(u,mid,2.26,.82);bench(b)
      }
      place(0,-23.74,2.71,.25);textile(b,'banner10',2.46,3.19)
      break
    case 'loom':
      for(const u of [-1,0,1]){
        place(u,mid,3.17,1.54);loom(b,['tapestry8','tapestry1','tapestry5'][u+1])
        place(u,-23.47,2.79,.58);textile(b,['banner8','banner3','banner8'][u+1],2.61,3.72,2.6,.83)
      }
      break
    case 'bell':
      place(0,mid,3.27,2.04);bell(b)
      for(const u of sides){
        place(u,-22.27,1.66,1.52);crate(b,0,0,0,1.38)
        b.put('bell','plain',[0,1.38,0],[.52,.52,.52],gold)
      }
      place(0,-23.63,2.43,.28);hanging(b,'drawing0',2.21,2.32)
      break
    case 'clock':
      place(0,-22.67,2.71,1.34);clock(b,rotate)
      for(const u of sides){
        place(u,mid,1.98,1.22);table(b,1.9)
        for(const x of [-.4,.4]){
          b.put('wheel','plain',[x,1.04,0],[.72,.72,.63],gold,[Math.PI/2,0,0])
          b.put('rod','iron',[x,1.16,0],[.1,.33,.1])
          for(let j=0;j<4;j++)b.box('plain',x,1.05,0,.66,.04,.04,gold,[0,j*Math.PI/4,0])
        }
        place(u,-23.62,2.21,.33);hanging(b,'drawing5',1.93,2.51)
      }
      break
    case 'assembly':
      for(const u of sides){
        for(const d of [-17.9,-20.91]){
          place(u,d,1.96,.85);bench(b,1.8,Math.PI)
        }
      }
      place(0,-21.46,1.39,.93);lectern(b,true)
      break
  }
}

export function furnish(b,coll,room,plan,art,rotate,target){
  const {base,at}=plan
  function place(u,d,w,depth){
    b.at(base(u,d))
    if(w){
      coll.add(at(u),d,w,depth)
      contact(b,w*1.61,depth*1.8)
    }
  }
  const craft=crafts.includes(room.kind)
  entrances(b,room,plan,'banner'+guild[room.kind])
  b.target=target
  fabrics(b,room,plan)
  if(room.kind==='store')warehouse(b,place)
  else if(craft) workshop(b,coll,room,plan,art)
  else guildHall(b,place,room,art,rotate)
  if(room.annex) annex(b,place,room.annex.kind,art,rotate)
  b.target=b.scene
}

// Annexes have a central doorway and a clear processional aisle. A player
// approaching on the middle axis can reach the far end before turning back.
function annex(b,place,kind,art,rotate){
  place(0,DEEP+5)
  for(const x of (kind==='chapel'?[-2.31,2.31]:[0])){
    const length=kind==='chapel'?2.26:.71
    b.box('iron',x,3.815+length/2,0,.046,length,.046)
    lantern(b,x,3.53,0,1.14)
  }
  if(kind==='chapel'){
    place(0,DEEP+.36)
    textile(b,'banner12',2.83,4.18,4.35)
    place(0,DEEP+1.47,3.48,1.35)
    table(b,3.37,1.12,1.18)
    b.box('sail',0,.69,.598,3.22,.97,.049)
    b.put('sheet','banner12',[0,.715,.63],fit('banner12',.82,.88))
    for(const s of sides){
      place(0,DEEP+1.47)
      for(let j=0;j<3;j++)candle(b,s*(.78+j*.31),1.18,0,.36+j*.21)
      place(s*.71,DEEP+1.13,2.11,1.11)
      b.box('plank',0,.71,0,2.07,1.42,.92)
      for(let i=-4;i<=4;i++){
        const h=2.05+(.5+.5*Math.cos(i*.81))*1.16+.19*s*i
        b.put('hoop','plain',[i*.21,1.42+h/2,0],[.2,h,.2],gold)
        b.box('iron',i*.21,1.78,.095,.126,.15,.026)
      }
      b.box('timber',0,1.52,.21,2.16,.16,.11)
      for(const d of [-27.14,-29.46,-31.48]){
        place(s*.55,d,2.48,.81);bench(b,2.35,Math.PI)
      }
    }
    return
  }
  for(const s of sides){
    switch(kind){
      case 'library':
        for(const d of [-26.67,-30.02,-33.21]){
          place(s*.65,d,3.08,.95);books(b,art)
        }
        place(s*.39,-28.36,1.4,.93);lectern(b,false)
        break
      case 'sculpture':
        for(const [j,d] of [-27,-29.82,-32.64].entries()){
          place(s*.56,d,1.63,1.67)
          b.box('stone',0,.63,0,1,1.26,1)
          for(const h of [.13,1.34])b.box('block',0,h,0,1.35,.22,1.35)
          galleryStone(b,j,s)
        }
        break
      case 'linen':
        for(const [i,d] of [-26.93,-29.64,-32.35].entries()){
          place(s*.57,d,3.56,.62)
          b.box('timber',0,3.84,0,3.56,.11,.12)
          for(const x of [-1.53,1.53])b.box('timber',x,1.92,0,.12,3.84,.14)
          for(const x of [-1,0,1])b.box('sail',x,2.4,.1,.91,2.88,.1,dyes[(3+x+i*s)%5])
        }
        break
      case 'infirmary':
        for(const d of [-27.08,-31.58]){
          place(s*.59,d,1.73,2.94)
          table(b,1.58,2.73,.62)
          b.box('sail',0,.74,0,1.47,.24,2.68)
          b.put('round','sail',[0,.93,-.89],[1.13,.27,.66])
          b.box('sail',0,.87,.36,1.54,.18,1.79,dyes[3])
          for(const x of [-.75,.75])b.box('timber',x,.83,-1.29,.11,1.4,.11)
          b.box('plank',0,1.28,-1.29,1.44,.24,.08)
        }
        break
      case 'mill':
        place(s*.55,-29.03,2.96,3.06)
        b.put('hoop','stone',[0,.25,0],[2.83,.51,2.83],.92)
        rotate([0,0,0],'y',s*.38,shaft=>{
          shaft.put('hoop','stone',[0,.79,0],[2.83,.51,2.83],.92)
          shaft.box('timber',0,2.8,0,.24,3.55,.24)
          for(let j=0;j<12;j++){
            const a=j*Math.PI/6
            shaft.box('timber',1.06*Math.sin(a),2.51,1.06*Math.cos(a),.16,.28,.39,1,[0,a,0])
          }
          shaft.put('hoop','plank',[0,2.51,0],[1.91,.23,1.91])
        })
        for(const x of [-.7,.7]){
          place(s*.54+x*.22,-32.58,1.3,1.31);barrel(b,0,0,1.22)
        }
        break
    }
  }
  if(kind==='library'){
    place(0,DEEP+.34);textile(b,'banner12',2.23,3.3,2.31)
    return
  }
  place(0,DEEP+.46,2.69,.29)
  if(kind==='sculpture')hanging(b,'drawing0',2.46,2.46)
  else textile(b,kind==='infirmary'?'banner9':kind==='mill'?'banner4':'banner8',2.46,3.03)
}
