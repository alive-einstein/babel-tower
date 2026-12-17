import * as T from 'three'
import {catalogue} from './assets.js'
import {frame} from './geometry.js'
import {dust,glassOptics} from './daylight.js'
import {glazing,point} from './route.js'

// All measurements in original image pixels. Lancet half widths are sampled
// across the top 34% of each opening, down to the vertical jambs.
const roses=[[1024,1024,973],[1024,1027,976],[1024,1027,997],[1024,1026,984]]
const arches=[
  [720,94,2804,[0,69,134,188,240,282,317,345,370,393,414,432,448,461,472,482,491,498,501,503,504,504,504,504,504]],
  [719,95,2795,[0,100,171,230,284,327,377,409,438,462,488,510,537,548,568,582,596,605,614,621,623,629,630,630,630]],
  [723,120,2772,[0,92,153,205,251,300,339,363,394,417,446,467,489,501,518,534,544,554,562,567,572,574,575,575,575]],
  [720,111,2781,[0,88,151,203,249,291,327,360,390,415,440,461,480,496,512,525,538,550,557,563,568,569,570,570,570]]
]
function profile(id,h){
  const src=catalogue['glass'+id]
  let x,y,scale,w,points=[]
  if(id<=4){
    const [cx,cy,r]=roses[id-1]
    x=cx;y=cy;w=h;scale=h/(2*r*.994)
    for(let i=0;i<96;i++){
      const a=2*Math.PI*i/96
      points.push(new T.Vector2(Math.sin(a)*w/2,Math.cos(a)*h/2))
    }
  }else{
    const [cx,top,bottom,samples]=arches[id-5]
    x=cx;y=(top+bottom)/2;scale=h/(bottom-top)
    w=samples.at(-1)*2*scale
    const half=samples.map((v,i)=>new T.Vector2(v*scale,h*(.5-.34*i/(samples.length-1))))
    half.push(new T.Vector2(w/2,-h/2))
    points=half.concat(half.slice(1).reverse().map(v=>new T.Vector2(-v.x,v.y)))
  }
  const scan=new T.Vector4(1/(scale*src.w),1/(scale*src.h),x/src.w,1-y/src.h)
  return {width:w,height:h,points,scan}
}

// Uneven, hand-blown glass. Sample the pigment independently from the
// millimetre-scale surface variation and the raised lead joints.
function relief(map){
  const n=512,canvas=document.createElement('canvas')
  canvas.width=map.image.width===map.image.height?n:n/2
  canvas.height=n
  const ctx=canvas.getContext('2d'),w=canvas.width
  ctx.drawImage(map.image,0,0,w,n)
  const pixels=ctx.getImageData(0,0,w,n),data=pixels.data
  for(let y=0,i=0;y<n;y++)for(let x=0;x<w;x++,i+=4){
    const lead=Math.max(data[i],data[i+1],data[i+2])<54
    const wave=17*Math.sin(.16*x+.14*y+1.3*Math.sin(.15*y))+13*Math.sin(.21*y-.12*x)+8*Math.sin(.55*x+.29*y)
    data[i]=data[i+1]=data[i+2]=lead?196:95+wave
  }
  ctx.putImageData(pixels,0,0)
  return new T.CanvasTexture(canvas)
}
function pane(win,assets){
  const surface=new T.ShapeGeometry(new T.Shape(win.points))
  const {position,uv}=surface.attributes
  const {x,y,z,w}=win.scan
  for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)*x+z,position.getY(i)*y+w)
  const glass=new T.MeshPhysicalMaterial({
    name:'glass'+win.id,side:T.FrontSide,transmission:1,ior:1.52,thickness:.018,
    roughness:.143,specularIntensity:1,bumpScale:.005
  })
  glassOptics(glass)
  const mesh=win.pane=new T.Mesh(surface,glass)
  mesh.name='leaded glass '+win.id
  mesh.receiveShadow=true
  mesh.castShadow=false
  win.group.add(mesh)
  // At long range use the very same image without a refraction render pass.
  const distant=win.distant=new T.MeshBasicMaterial({side:T.DoubleSide,color:0x685856})
  win.glass=glass
  mesh.material=distant
  assets.listen(win.id,win.room,map=>{
    win.map=glass.map=distant.map=map
    glass.bumpMap=relief(map)
    glass.needsUpdate=distant.needsUpdate=true
    distant.color.setScalar(.61)
  })
}

export function createWindows(b,assets){
  const windows=[]
  const sun=b.scene.children.find(o=>o.isDirectionalLight)
  const towardSun=sun.position.clone().sub(sun.target.position).normalize()
  function solid(key,tint){
    const m=b.mats[key].clone()
    m.vertexColors=false
    m.color.multiplyScalar(tint)
    m.side=T.DoubleSide
    return m
  }
  const brick=solid('brick',.68),stone=solid('block',.94),shadow=solid('stone',.55)
  const brass=new T.MeshStandardMaterial({color:0xdab169,roughness:.41,metalness:.28})
  function mesh(parent,geo,mat,z){
    const obj=new T.Mesh(geo,mat)
    obj.position.z=z;obj.castShadow=obj.receiveShadow=true
    parent.add(obj)
  }
  function facade(room,base,span){
    const surround=new T.Shape()
    surround.moveTo(-span/2,-1.15)
    surround.lineTo(span/2,-1.15)
    surround.lineTo(span/2,14)
    surround.lineTo(-span/2,14)
    surround.closePath()
    const assembly=new T.Group()
    assembly.name='outer bay '+room.kind
    assembly.applyMatrix4(base)
    b.scene.add(assembly)
    const inverse=base.clone().invert()
    for(const [id,x,y,h] of glazing[room.kind]){
      const group=new T.Group()
      group.name='window '+id
      group.position.set(x,y,0)
      assembly.add(group)
      const win={...profile(id,h),id,x,y,room,group,inverse}
      windows.push(win)
      const {points,width}=win
      surround.holes.push(new T.Path(points.map(p=>new T.Vector2(p.x+x,p.y+y))))
      const outline=r=>points.map(v=>new T.Vector2(v.x*(1+2*r/width),v.y*(1+2*r/h)))
      function ring(inner,outer,z,depth,bevel,mat){
        const shape=new T.Shape(outline(outer))
        shape.holes.push(new T.Path(outline(inner)))
        mesh(group,new T.ExtrudeGeometry(shape,{depth,bevelSegments:1,
          bevelThickness:bevel,bevelSize:bevel,steps:1}),mat,z)
      }
      ring(0,.19,-.135,.27,.009,shadow)
      for(const s of [-1,1]){
        ring(.082,.175,s>0?.144:-.222,.078,.011,stone)
        ring(.009,.044,s>0?.142:-.168,.026,.005,brass)
      }
      if(id>4){
        b.at(base.clone().multiply(frame(x,y,0)))
        b.box('block',0,-h/2-.092,0,width+.30,.135,.545)
        b.box('stone',0,-h/2-.21,0,width+.27,.097,.39)
      }
      pane(win,assets)
      win.dust=dust(win,towardSun)
      group.add(win.dust)
    }
    mesh(assembly,new T.ShapeGeometry(surround),brick,0)
    // Carved pilasters rise beside the opening at the end of the window seat.
    b.at(base)
    for(const s of [-1,1]){
      const x=s*(span/2-.26)
      b.box('stone',x,2.28,0,.39,4.56,.43)
      for(const h of [.22,4.44])b.box('block',x,h,0,.56,.36,.69)
      b.box('block',x,.52,0,.46,.22,.56)
    }
    b.box('block',0,.183,0,span-.65,.35,.53)
    // The jambs carry a dressed archivolt following the barrel vault.
    const band=new T.Shape()
    band.absarc(0,4.6,span*.5-.085,0,Math.PI,false)
    band.absarc(0,4.6,span*.5-.38,Math.PI,0,true)
    band.closePath()
    mesh(assembly,new T.ExtrudeGeometry(band,{depth:.38,curveSegments:22,
      bevelThickness:.012,bevelSize:.012,bevelSegments:1}),stone,-.19)

  }
  const eye=new T.Vector3()
  function update(hall,player,time){
    const active=[]
    for(const win of windows){
      const focus=win.room===hall
      const close=!player.overview && Math.abs(player.t-win.room.t)<3.1*win.room.step
      // This is a single sheet. Select its visible side so the transmission
      // pre-pass never samples a second copy of the same glass.
      const side=eye.set(...point(player.t,player.d)).applyMatrix4(win.inverse).z>0?T.FrontSide:T.BackSide
      if(close && win.glass.side!==side){
        win.glass.side=side
        win.glass.needsUpdate=true
      }
      win.pane.material=close && win.map?win.glass:win.distant
      win.dust.visible=!!win.map && focus && win.dust.geometry.attributes.position.count>0
      if(!focus || !win.map)continue
      win.dust.position.y=Math.sin(time*.43+win.id)*.046
      win.dust.position.x=Math.sin(time*.28+win.id)*.063
      active.push(win)
    }
    return active
  }
  return {facade,update,windows}
}
