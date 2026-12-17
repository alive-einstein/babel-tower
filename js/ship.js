import * as T from 'three'
import {Builder,frame,tint,Surface,V} from './geometry.js'
import {scallop} from './scallop.js'

// A shipwright's model. X runs along the keel, forward is positive. Each
// station gives the keel X, sheer X, floor rise, deck height and half-breadth.
const stations=[
  [-1.05,-1.28,.31,.78,.185],[-.98,-1.14,.23,.741,.242],[-.82,-.933,.169,.683,.304],
  [-.59,-.638,.144,.629,.343],[-.29,-.32,.134,.597,.36],[.05,.05,.134,.588,.365],
  [.36,.39,.14,.592,.353],[.66,.724,.153,.611,.313],[.87,.97,.189,.648,.226],
  [.99,1.167,.267,.703,.097],[1.027,1.295,.4,.757,.008]]
const sides=[-1,1],tau=2*Math.PI,segments=60
const gilt=tint(0xf6c469),oak=tint(0x603618),rope=tint(0x38231b),ivory=tint(0xffe1a3)
const blue=tint(0x17405b),red=tint(0xb82518),black=tint(0x140f0c)
const mix=T.MathUtils.lerp
function spline(list,t){
  const n=list.length-1,f=T.MathUtils.clamp(t,0,1)*n,i=Math.min(n-1,Math.floor(f)),u=f-i
  const a=list[Math.max(i-1,0)],b=list[i],c=list[i+1],d=list[Math.min(n,i+2)]
  return b.map((p,k)=>p+.5*u*(c[k]-a[k]+u*(2*a[k]-5*p+4*c[k]-d[k]+u*(3*(p-c[k])+d[k]-a[k]))))
}
const body=[[0,.04],[.06,.41],[.19,.72],[.38,.92],[.61,1],[.8,.975],[1,.91]]
function hull(t,v,s,offset=0){
  const [a,b,y,h,w]=spline(stations,t),[r,f]=spline(body,v)
  return [mix(a,b,r),mix(y,h,r),s*(w*f+offset)]
}
function rim(t,s,dy=0,narrow=0){
  const [x,y,z]=hull(t,1,s)
  return [x,y+dy,z*(1-narrow)]
}
const line=(b,a,c,r=.007,col=rope)=>b.beam('plain',a,c,r,r,col,'rod')
function moulding(b,path,r,col){
  for(let i=1;i<path.length;i++)line(b,path[i-1],path[i],r,col)
}
function mount(b){
  b.box('timber',-.04,.037,0,2.09,.074,.68,.63)
  b.box('plank',-.04,.081,0,2.01,.026,.61)
  for(const s of sides){
    b.box('plain',-.04,.054,s*.342,2.06,.009,.008,gilt)
    for(const t of [.3,.62]){
      const [x,,z]=hull(t,.26,s)
      b.beam('timber',[x,.092,s*.19],[x,.233,z],.069,.058)
      b.put('round','plain',[x,.222,z],[.071,.044,.067],gilt)
    }
  }
  b.box('timber',0,.112,0,1.71,.041,.044)
}
function carvel(b){
  const planks=new Surface(),decks=new Surface(),paint=new Surface()
  for(let i=0;i<segments;i++){
    const a=i/segments,c=(i+1)/segments
    for(const s of sides){
      // Slightly projecting wales bound the courses of the planking.
      for(let k=0;k<14;k++){
        const v=k/14,w=(k+1)/14
        const P=(t,h)=>hull(t,h,s)
        planks.quad(P(a,v),P(c,v),P(c,w),P(a,w),.052,.056,
          (.67+.12*(k%3))*(k<5?.76:1),a*3,k*.056)
        if(k%2===0)line(b,hull(a,w,s,.002),hull(c,w,s,.002),.005,oak)
      }
      for(const [v,r,col] of [[.59,.023,rope],[.786,.017,gilt],[1,.028,oak]])
        line(b,hull(a,v,s,.005),hull(c,v,s,.005),r,col)
      for(const [h,j] of [[.824,.959]])paint.quad(hull(a,h,s,.004),hull(c,h,s,.004),
        hull(c,j,s,.004),hull(a,j,s,.004),1,1,blue)
    }
    decks.quad(rim(a,-1),rim(c,-1),rim(c,1),rim(a,1),.05,.65,1.22,3*a)
  }
  for(const t of [0,1])for(let i=0;i<14;i++){
    const a=i/14,c=(i+1)/14
    planks.quad(hull(t,a,-1),hull(t,a,1),hull(t,c,1),hull(t,c,-1),.45,.042,.78,0,a)
  }
  // Stepped castles, deck planking and curved balustrades.
  for(const [first,last,y0,y1] of [[0,17,0,.162],[0,10,.162,.312],[45,60,0,.107],[17,45,0,0]]){
    const cap=(i,s,y=y1)=>rim(i/segments,s,y,y*.48)
    for(let i=first;i<last;i++){
      if(y1)decks.quad(cap(i,-1),cap(i+1,-1),cap(i+1,1),cap(i,1),.05,.56,1.21,i*.05)
      for(const s of sides){
        if(y1){
          planks.quad(cap(i,s,y0),cap(i+1,s,y0),cap(i+1,s),cap(i,s),.05,.15,.92,i*.05)
          line(b,cap(i,s),cap(i+1,s),.019,gilt)
        }
        for(const h of [.045,.093])line(b,cap(i,s,y1+h),cap(i+1,s,y1+h),h>.05?.014:.008,h>.05?gilt:oak)
      }
    }
    for(const s of sides)for(let i=first;i<=last;i+=1)line(b,cap(i,s),cap(i,s,y1+.094),.012,oak)
    if(y1)for(const i of [first,last]){
      planks.quad(cap(i,-1,y0),cap(i,1,y0),cap(i,1),cap(i,-1),.37,.15)
      line(b,cap(i,-1),cap(i,1),.021,gilt)
    }
  }
  planks.draw(b.scene,b.mats.plank)
  decks.draw(b.scene,b.mats.timber)
  const enamel=b.mats.plain.clone();enamel.side=T.DoubleSide
  paint.draw(b.scene,enamel)
  for(const s of sides){
    for(let j=0;j<10;j++){
      const t=.169+j*.069,[x,y,z]=hull(t,.704,s)
      const left=hull(t-.005,.704,s),right=hull(t+.005,.704,s)
      const yaw=Math.atan2(left[2]-right[2],right[0]-left[0])
      b.at(frame(x,y,z,yaw))
      b.box('plain',0,0,s*.009,.081,.061,.016,black)
      b.box('plank',0,.04,s*.032,.088,.009,.061,1,[-s*.27,0,0])
      b.put('rod','iron',[0,0,s*.037],[.022,.071,.022],.88,[Math.PI/2,0,0])
      b.put('hoop','plain',[0,0,s*.067],[.028,.007,.028],gilt,[Math.PI/2,0,0])
      b.at()
    }
    for(let j=0;j<27;j++){
      const [x,y,z]=hull(.08+j*.032,.893,s,.008)
      b.put('round','plain',[x,y,z],[.021,.024,.014],gilt)
    }
    for(let j=0;j<6;j++){
      const [x,y,z]=rim(.02+j*.045,s,.081,.033)
      b.box('plain',x,y,z,.058,.084,.014,blue,[0,-s*.36,0])
      for(const k of [-1,1])b.box('plain',x+k*.029,y,z-k*.009*s,.007,.089,.02,gilt)
    }
  }
  // Rudder, cutwater and the gilt scroll either side of the beakhead.
  b.box('timber',-1.187,.49,0,.11,.456,.044,.74,[0,0,.43])
  moulding(b,Array.from({length:15},(_,i)=>hull(1,i/14,0)),.038,oak)
  for(const s of sides)moulding(b,[rim(.85,s),[1.33,.69,.041*s],[1.432,.826,.018*s],[1.399,.877,.011*s]],.022,gilt)
}

function escutcheon(b){
  const g=new T.PlaneGeometry(.193,.192,47,47)
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    const r2=pos.getX(i)**2+pos.getY(i)**2
    const falloff=1-T.MathUtils.smoothstep(r2,.005,.009)
    pos.setZ(i,.028*falloff*scallop[i]/255)
  }
  g.computeVertexNormals()
  b.box('timber',-1.285,.951,0,.011,.212,.217,.78)
  b.forms.scallop=g
  b.put('scallop','plain',[-1.29,.951,0],[1,1,1],gilt,[0,-Math.PI/2,0])
  for(const s of sides){
    // An anchor hangs from the forward cathead on either side.
    const q=(dx,dy)=>[.917+dx,.667+dy,s*(.297-.48*dx)]
    const arm=[q(-.1,-.142),q(-.068,-.188),q(0,-.219),q(.068,-.188),q(.1,-.142)]
    moulding(b,arm,.018,black)
    line(b,q(0,-.22),q(0,.013),.018,black)
    line(b,q(-.076,-.026),q(.076,-.026),.026,oak)
    b.put('wheel','plain',q(0,.028),[.049,.049,.118],black,[0,s*.44,0])
    line(b,[.914,.758,0],[.914,.758,s*.335],.035,oak)
    line(b,[.914,.758,s*.30],q(0,.035),.009)
    const x=-1.24,z=s*.124
    line(b,[x,1.09,z],[x,1.234,z],.018,oak)
    b.put('hoop','dark',[x,1.245,z],[.057,.074,.057],ivory)
    b.put('cone','plain',[x,1.303,z],[.076,.055,.076],gilt)
    for(const h of [1.21,1.277])b.put('rod','plain',[x,h,z],[.069,.012,.069],gilt)
  }
}

// Draw heraldry into the woven canvas itself. It therefore follows every
// batten and remains visible on the reverse without a second coplanar mesh.
function canvasSail(b,device){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const g=canvas.getContext('2d')
  g.drawImage(b.mats.sail.map.image,0,0)
  for(let i=0;i<=8;i++){
    g.fillStyle='#613d2336';g.fillRect(64*i,0,2,512)
    g.fillStyle='#ffffe766';g.fillRect(64*i+2,0,2,512)
  }
  g.lineWidth=3
  for(const r of [6,13]){
    g.strokeStyle=device===blue?'#113f66':'#9c3627'
    g.strokeRect(r,r,512-2*r,512-2*r)
  }
  g.translate(256,239)
  if(device===red){
    for(let i=0;i<4;i++){
      g.fillStyle='#aa241c'
      g.beginPath();g.moveTo(-37,0);g.lineTo(-45,-98);g.lineTo(-74,-156)
      g.lineTo(74,-156);g.lineTo(45,-98);g.lineTo(37,0);g.fill()
      g.fillStyle='#ffe7af';g.fillRect(-11,-122,22,123)
      g.rotate(Math.PI/2)
    }
  }else{
    const circle=(r,col)=>{g.beginPath();g.arc(0,0,r,0,tau);g.fillStyle=col;g.fill()}
    circle(128,'#144468');circle(119,'#dbad62');circle(107,'#163955')
    for(let i=0;i<8;i++){
      const h=i%2?137:181
      for(const s of sides){
        g.beginPath();g.moveTo(0,-h);g.lineTo(s*29,-43);g.lineTo(0,0)
        g.fillStyle=s===1?'#ebb950':'#fff1bf'
        g.fill();g.strokeStyle='#123655';g.stroke()
      }
      g.rotate(Math.PI/4)
    }
    circle(32,'#a73221');circle(22,'#ebc265')
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshStandardMaterial({side:T.DoubleSide,map,roughness:.94,vertexColors:true,
    bumpMap:b.mats.sail.bumpMap,bumpScale:.006})
}

// The panel seams, painted devices and bolt ropes follow the same billowing
// surface. Each section of canvas narrows towards its head.
function square(b,x,head,h,width,device){
  const cloth=new Surface()
  const point=(u,v,lift=0)=>{
    const a=(u-.5)*width*(.87+.13*v)
    const belly=.018*v+Math.sin(v*Math.PI)*(.064+.057*Math.sin(u*Math.PI))+.007*Math.sin(u*44)*v+lift
    return [x+a*.704+belly*.71,head-v*h+.048*v*Math.sin(u*Math.PI),a*.71-belly*.704]
  }
  for(let i=0;i<32;i++)for(let j=0;j<18;j++){
    const u=i/32,v=j/18,l=u+1/32,m=v+1/18
    cloth.quad(point(u,v),point(l,v),point(l,m),point(u,m),
      (device?1:width)/32,-(device?1:h)/18,i%4===0?.98:1.12,device?u:u*width,1-(device?1:h)*v)
  }
  for(const u of [0,1]){
    moulding(b,Array.from({length:17},(_,k)=>point(u,k/16)),.008,oak)
    moulding(b,Array.from({length:18},(_,k)=>point(k/17,u)),.007,oak)
    line(b,point(u,1),[x-.23,.684,(u-.5)*.52],.006)
    line(b,point(u,0),[x,head+.165,0],.006)
  }
  const a=point(0,0),c=point(1,0)
  line(b,[a[0]-.05,head,a[2]-.05],[c[0]+.05,head,c[2]+.05],.028,oak)
  cloth.draw(b.scene,device?canvasSail(b,device):b.mats.sail)
}
function masts(b,sailmaker){
  for(const [x,top,deck,foot] of [[-.894,1.735,.876,.184],[-.104,2.234,.588,.337],[.762,1.938,.697,.241]]){
    const nest=top-.514
    line(b,[x,deck,0],[x,nest+.16,0],.049,oak)
    line(b,[x,nest,0],[x,top+.108,0],.024,oak)
    for(const h of [deck+.024,nest-.062,nest+.036,top+.018])
      b.put('rod','plain',[x,h,0],[.06,.021,.06],gilt)
    b.put('round','plain',[x,top+.119,0],[.049,.049,.049],gilt)
    if(x>-.7){
      b.put('barrel','timber',[x,nest,0],[.188,.109,.188],1.2)
      for(const h of [nest-.044,nest+.042])b.put('rod','plain',[x,h,0],[.191,.014,.191],gilt)
    }
    for(const s of sides){
      const p=(k,t)=>[x+(k*.05-.168)*(1-t),mix(deck+.012,nest-.023,t),s*mix(foot,.024,t)]
      for(let k=0;k<=4;k++){
        line(b,p(k,0),p(k,1),.006)
        b.put('round','plain',p(k,.026),[.023,.029,.02],oak)
      }
      for(let j=1;j<=14;j++)line(b,p(0,j*.061),p(4,j*.061),.0045,rope)
    }
    const flag=new Surface()
    const tip=(t,s)=>[x-.35*t,top+.079+.028*Math.sin(5*t)-s*.091*(1-t*.84),.032*Math.sin(7*t)]
    for(let k=0;k<12;k++){
      const u=k/12,v=(k+1)/12
      flag.quad(tip(u,0),tip(v,0),tip(v,1),tip(u,1),1,1,k<2?ivory:sailmaker?blue:red)
    }
    const m=b.mats.plain.clone();m.side=T.DoubleSide
    flag.draw(b.scene,m)
  }
  square(b,-.104,1.61,.78,1.096,sailmaker?blue:red)
  square(b,-.104,2.141,.414,.73)
  square(b,.762,1.327,.529,.871)
  square(b,.762,1.86,.402,.57,sailmaker?blue:red)
  const cloth=new Surface()
  const a=[-1.325,1.827,0],c=[-.586,1.195,0],k=[-1.195,1.267,.057]
  const p=(u,v)=>[0,1,2].map(i=>mix(mix(a[i],c[i],u),k[i],v)+(i===2?.066*Math.sin(v*Math.PI)*Math.sin(u*Math.PI):0))
  for(let i=0;i<16;i++)for(let j=0;j<8;j++)
    cloth.quad(p(i/16,j/8),p((i+1)/16,j/8),p((i+1)/16,(j+1)/8),p(i/16,(j+1)/8),.05,.073,1.21)
  cloth.draw(b.scene,b.mats.sail)
  line(b,a,c,.024,oak);line(b,a,k);line(b,c,k)
  line(b,[.97,.733,0],[1.735,1.138,0],.032,oak)
  for(const y of [1.42,1.942])line(b,[.762,y,0],[1.696,1.116,0])
  line(b,[1.303,.695,0],[1.682,1.112,0])
  for(const s of sides){
    line(b,[-.104,2.216,0],[-1.161,1.073,s*.165])
    line(b,[-.104,2.21,0],[.762,1.388,s*.022])
    line(b,[-.894,1.735,0],[-.104,1.22,s*.025])
  }
}

export function shipModel(b,y,sailmaker=false){
  const model=new T.Group()
  model.name=sailmaker?'Sail loft carrack':'Carrack'
  model.applyMatrix4(b.base.clone().multiply(frame(-.137,y,0,sailmaker?-.087:.057)))
  b.target.add(model)
  const local=new Builder(model,b.mats)
  local.forms.round=b.forms.round
  mount(local);carvel(local);escutcheon(local);masts(local,sailmaker)
  local.flush()
}
