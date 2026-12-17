import {moorings} from './harbor.js'
import {Surface, V, frame, tint} from './geometry.js'
import {TAU,clamp} from './route.js'
import {worker,hoist} from './details.js'

const coast=z=>z<48 ? 122+5*Math.cos(.064*z) : 122-(z-48)*1.03-2.05*Math.max(0,z-137)+5*Math.cos(.064*z)
function groundY(x,z){
  const r=Math.hypot(x,z)
  const hills=Math.sin(x*.061+z*.052)*1.7+Math.cos(x*.082-z*.012)*2.35+Math.cos(z*.088)*2.18
  return -.19+clamp((r-119)/55,0,1)*clamp((coast(z)-x)/32,0,1)*(hills+3.6)
}
function land(b) {
  const g=new Surface(), rng=b.rng
  const col=(p)=>{
    const [x,,z]=p,r=Math.hypot(x,z)
    const grass=clamp((r-108)/33,0,1)*clamp((coast(z)-x)/22,0,1)
    return tint(0xf8e0ac).lerp(tint(0x849553),grass).multiplyScalar(.83+.22*rng()+.17*Math.sin(x*.22+z*.119))
  }
  const pt=(i,j)=>{
    const z=j*5
    return [coast(z)-5*i,groundY(coast(z)-5*i,z),z]
  }
  for(let j=-100;j<63;j++)for(let i=0;i<131;i++){
    const a=pt(i,j),c=pt(i+1,j+1),d=pt(i,j+1),e=pt(i+1,j)
    g.quad(a,e,c,d,5,5,[col(a),col(e),col(c),col(d)],i*5,j*5)
    if(!i) g.quad(d,[d[0]+2,-2.3,d[2]],[a[0]+2,-2.3,a[2]],a,3,5,.68,0,j*5)
  }
  g.draw(b.scene,b.mats.dirt,false)
  // Several low continuous ridges leave a winding estuary visible between them.
  const ridges=new Surface()
  for(let layer=0;layer<4;layer++){
    const N=384
    const samples=[]
    for(let i=0;i<N;i++) {
      const a=TAU*i/N,k=a+layer*2.84
      const r=399+layer*102+32*Math.sin(k*5)+11*Math.sin(k*21)
      const h=23+layer*6+7*Math.cos(k*8)+6*Math.cos(17*k)+2*Math.sin(k*51)+rng()*2.4
      samples.push([-105,-65,-24,4,43].map((off,j)=>{
        const rad=r+off
        return [rad*Math.sin(a),[-3,h*.36,h*.8,h,h*.39][j],rad*Math.cos(a)]
      }))
    }
    for(let i=0;i<N;i++) for(let j=0;j<4;j++){
      const a=samples[i],d=samples[(i+1)%N]
      const c=tint([0x547362,0x526861,0x4c6267,0x4b626e][layer],.72+.18*rng()+j*.08)
      ridges.quad(a[j],a[j+1],d[j+1],d[j],3,1,c)
    }
  }
  ridges.draw(b.scene,b.mats.plain,false)
  b.at()
  b.shadow=true
}
function tree(b,x,y,z,size) {
  b.box('plain',x,y+size*.25,z,size*.101,size*.6,size*.11,tint(0x513f29))
  const color=[0x485126,0x646829,0x394e28,0x8a7e31,0x354c33][Math.floor(b.rng()*5)]
  for(let i=0;i<5;i++){
    const a=i*2.39,h=size*(.49+b.rng()*.3)
    b.put('ball','plain',[x+Math.sin(a)*size*.22,y+h,z+Math.cos(a)*size*.22],
      [size*.66,size*(.62+b.rng()*.46),size*.67],tint(color,.63+b.rng()*.38),[0,a,.2])
  }
}
function house(b,x,z,h,w,ch=false){
  const r=b.rng, d=w*(1+r()*.66)
  b.at(frame(x,groundY(x,z)-.31,z,r()*.61-.35+(r()>.6?1.57:0)))
  b.box('plain',0,h/2-1,0,w,h+2,d,tint([0xc4a174,0xa59068,0xcab98c,0xc89b69,0xf0d79d][Math.floor(r()*5)],.9))
  const roof=ch?tint(0x384044):tint(0xffffff,.52+r()*.63)
  for(const side of [-1,1]){
    b.box(ch?'plain':'tile',w*.25*side,h+w*.205,0,w*.743,.27,d+.48,roof,[0,0,-side*.72])
    for(const dy of [.29,.69])for(const a of [-.24,.24]){
      b.box('plain',w*a,h*dy,d*side*.502,.66,1.15,.15,tint(0x3b3026))
    }
  }
  b.box('plain',0,h-.035,0,w*.62,w*.62,d-.06,tint(0xa78a63),[0,0,.785])
  if(r()>.37)b.box('brick',.34*w,h+.94,-.21*d,.62,2.94,.61)
  if(ch) {
    const y=h*2.16
    b.box('stone',0,y/2,d/2,w*.65,y,w*.65,.86)
    b.put('spike','plain',[0,y+w*.66,d/2],[w*1.03,1.34*w,w*1.03],roof)
    b.box('plain',0,y+w*1.32,d/2,.11,2.95,.11,tint(0x51442a))
    b.box('plain',0,y+w*1.39,d/2,1.48,.14,.11,tint(0x51442a))
    for(const side of [-1,1])
      b.box('plain',side*.11*w,y-2.51,d/2+w*.33,.94,3.06,.18,tint(0x312a1f))
  }
}
function town(b) {
  const r=b.rng
  b.shadow=true
  for(let i=-30;i<11;i++)for(let j=-29;j<13;j++){
    const x=i*11+r()*4,z=j*11+r()*5
    if(Math.hypot(x,z)<136 || x>coast(z)-11 || Math.abs(z+154)<9 || (x<-120 && x>-145 && z>15&&z<53)) continue
    if(r()>.41 && i%6!==0 && j%5!==0) house(b,x,z,3+r()*6,3.85+r()*3.18)
    else {
      b.at()
      tree(b,x,groundY(x,z),z,3+r()*8)
    }
  }
  for(const [x,z] of [[-135,38],[-224,91],[-163,-123],[-65,-195],[48,-231]]) house(b,x,z,14,11,true)
  aqueduct(b)
  b.at()
  b.shadow=true
  for(let i=0;i<183;i++) {
    const a=r()*TAU,rad=108+r()*14,x=Math.sin(a)*rad,z=Math.cos(a)*rad
    if(x>coast(z)-8 || (z>60 && x>-96) || (x>60&&z>-30))continue
    tree(b,x,-.21,z,1.5+r()*6)
  }
}
function aqueduct(b) {
  // Each arch includes the spandrels over its opening. Carry every pier
  // (including the two abutments) all the way up between those spandrels.
  const pitch=12,span=9.76,pier=pitch-span,spring=11.5,deck=spring+.61*span
  b.at(frame(0,0,-154))
  for(let i=-30;i<=6;i++){
    const x=i*pitch-pitch/2
    b.box('stone',x,(deck-3.5)/2,0,pier,deck+3.5,3.46,.87)
    b.box('block',x,spring-.21,0,pier+.54,.42,3.85,1.05)
    b.box('block',x,1.1,0,pier+.68,4.2,3.96,.78)
    if(i===6) break
    b.put('arch','stone',[i*pitch,spring,0],[span,span,3.28],.85)
    for(const side of [-1,1])
      b.put('rim','block',[i*pitch,spring,side*1.65],[span,span,.22],.93)
  }
  const width=36*pitch+pier,mid=-12.5*pitch
  b.box('block',mid,deck+.34,0,width,.68,3.9,1.04)
  for(const side of [-1,1]) b.box('stone',mid,deck+1.05,side*1.53,width,.74,.53,.93)
  b.box('plain',mid,deck+.94,0,width-.08,.09,2.53,tint(0x647c78))
}
function ship(b,X,Z,yaw,s) {
  const base=frame(X,-1.32,Z,yaw).scale(V(s,s,s))
  b.at(base)
  const wood='timber',rope=(p,q,w=.048)=>b.beam('plain',p,q,w,w,tint(0x443222))
  const flag=tint(0x9c291a),hull=new Surface(),cloth=new Surface()
  const L=14, bow=x=>1.34*Math.pow(Math.abs(x)/L,3)
  const profile=(x,h)=>[x, h+bow(x), (3.84+.19*h)*Math.pow(Math.max(0,1-(x/L)**2),.64)]
  for(let i=0;i<14;i++){
    const x=i*2-L,u=x+2
    const pt=(x,h,s)=>{const p=profile(x,h);p[2]*=s;return p}
    hull.quad(pt(x,3,-1),pt(x,3,1),pt(u,3,1),pt(u,3,-1),7,2,.76,0,x)
    for(const side of [-1,1]){
      hull.quad(pt(x,-1,side*.63),pt(u,-1,side*.63),pt(u,3,side),pt(x,3,side),2,4,.56,x)
      b.beam('block',pt(x,2.41,side),pt(u,2.41,side),.14,.16,.72)
      b.beam(wood,pt(x,3.39,side),pt(u,3.39,side),.13)
      b.beam(wood,pt(x,3,side),pt(x,3.45,side),.1)
      if(i>1 && i<13) b.box('plain',x,1.76+bow(x),pt(x,2,side)[2],.49,.44,.11,tint(0x271e15))
    }
  }
  b.box('plank',-9,4.21,0,5.18,2.32,5.36,.57)
  b.box(wood,-9,5.5,0,5.66,.32,5.83,.7)
  b.beam(wood,[10,3.61,0],[19,7.3,0],.24)
  for(const [x,h,w] of [[-8,19,6],[0,27,12],[8,21,8]]){
    b.beam(wood,[x,2.91,0],[x,h,0],.23,.23,.67,'rod')
    b.put('rod',wood,[x,h*.74,0],[1.33,.71,1.33],.76)
    for(const side of [-1,1]) {
      rope([x,h*.89,0],[side*13,4.22,0])
      for(const j of [-2,0,2]) rope([x,h*.74,0],[x+j,3.24,side*3.54])
    }
    b.box('sail',x-1.17,h-.52,0,2.4,.84,.076,flag)
    for(let j=0;j<(x===-8?1:2);j++){
      const W=w*(j?.69:1),H=(h-6)*(j?.228:.424),y=h*(j?.946:.694)
      const sail=(a,q)=>[x+W*(a-.5)*.62+1.36*Math.sin(q*Math.PI)*Math.sin(a*Math.PI),y-H*q+.67*q*Math.sin(a*Math.PI),W*(a-.5)*.84]
      b.beam(wood,sail(-.055,0),sail(1.055,0),.142)
      for(let i=0;i<6;i++) for(let k=0;k<5;k++){
        const a=i/6,v=k/5
        cloth.quad(sail(a,v),sail(a+1/6,v),sail(a+1/6,v+.2),sail(a,v+.2),W/6,H*.2,.81+.046*(i%2),i*W/6,k*H*.2)
      }
      for(const a of [0,1])rope(sail(a,1),[x-2,3.4,(a-.5)*6])
    }
  }
  for(const [g,mat] of [[hull,'plank'],[cloth,'sail']]){
    const mesh=g.draw(b.scene,b.mats[mat])
    mesh.applyMatrix4(base)
  }
}
function harbour(b) {
  for(const [x,z,rot,l] of [[110,14,0,38],[106,-22,0,48],[79,78,-.48,47],[42,119,-.83,39],[2,137,-1.41,29]]){
    const base=frame(x,-.06,z,rot)
    b.at(base)
    b.box('plank',l/2,.03,0,l,.37,7.2)
    for(let i=2;i<l;i+=4) for(const s of [-1,1]) b.put('rod','timber',[i,-.88,s*3.4],[.45,3.1,.45])
    for(let j=1;j<7;j++) b.box('block',l-1.88*j,.79,2.17,1.36,1.16,1.49,.91)
    worker(b,l-4,.22,-1.1,0x906832)
    worker(b,l-6,.22,-1.66,0x802d1f)
  }
  for(const s of moorings) ship(b,...s)
}
function quarry(b,actors){
  const rng=b.rng
  b.at()
  for(let i=0;i<118;i++){
    const x=rng()*142-94,z=107+rng()*29
    if(x>coast(z)-5 || Math.hypot(x,z)<109) continue
    if(i%8===0) worker(b,x,groundY(x,z),z,0x79391f)
    else b.box('block',x,groundY(x,z)+.41,z,1.29+rng()*1.25,1.21,1.5,.94,[0,rng()*.14,0])
  }
  hoist(b,actors,frame(-24,-.19,112,1.79))
  hoist(b,actors,frame(42,-.19,106,1.87),false)
  // A rocky quarry outcrop in the foreground of the high observation point.
  b.at()
  for(let i=0;i<46;i++){
    const x=-50-rng()*55,z=184+rng()*65
    const h=14+Math.max(0,-x-50)*.24
    b.put('ball','rock',[x,h*.26,z],[24+rng()*22,h*1.72,29+rng()*16],.95,[0,rng()*6,.19])
    tree(b,x,h*.87,z,5+rng()*12)
  }
}
export function environment(b,actors) {
  land(b);town(b);harbour(b);quarry(b,actors)
}
