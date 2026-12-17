// x, z, heading, scale. Hull modelling and the water reflection share these moorings.
export const moorings=[
  [123,82,-.63,.82],[88,141,.61,1.04],[156,36,-1.03,1.13],
  [142,-43,.36,.89],[177,-77,.27,1.26],[155,126,.43,.58],
  [251,68,.94,.87],[197,-206,0,.67],[46,191,-.65,.5]
]

// Project the mirrored hull and sails onto the water in a low resolution mask.
// The water shader perturbs the mask with its own waves. No second scene render.
export function reflectionMask(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=768
  const ctx=canvas.getContext('2d')
  let last
  function update(eye){
    if(last && eye.distanceToSquared(last)<4) return false
    last=eye.clone()
    ctx.setTransform(1,0,0,1,0,0)
    ctx.fillStyle='black';ctx.fillRect(0,0,768,768)
    ctx.setTransform(1.5,0,0,1.5,192,384)
    ctx.globalCompositeOperation='lighter'
    for(const [x,z,rot,s] of moorings){
      const layer=(h,length,width,color)=>{
        const k=(eye.y+1.32)/(eye.y+1.32+h*s)
        ctx.beginPath()
        ctx.ellipse(eye.x+(x-eye.x)*k,eye.z+(z-eye.z)*k,length*s*k,width*s*k,-rot,0,Math.PI*2)
        ctx.fillStyle=color;ctx.fill()
      }
      layer(0,16,6.6,'#710019')
      layer(0,14,4.35,'#8c0000')
      for(let j=1;j<10;j++) layer(j*.66,13,3.11,'#250000')
      for(let j=4;j<=23;j++) layer(j,10-j*.2,2.94,'#060e00')
    }
    ctx.globalCompositeOperation='source-over'
    return true
  }
  return {canvas,update}
}
