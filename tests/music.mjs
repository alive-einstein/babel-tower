import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {duration,beats,part} from '../js/score.js'
import {render} from '../js/choir.js'

assert.ok(duration>=120 && duration<=150)
const counts=[]
for(let i=0;i<4;i++){
  const notes=part(i),last=notes.at(-1)
  assert.equal(last.beat+last.length,beats)
  counts.push(notes.length)
}
console.time('render')
const {left,right,sampleRate}=render()
console.timeEnd('render')
for(const ch of [left,right]){
  assert.equal(ch.length,sampleRate*duration)
  let peak=0,power=0,delta=0
  for(let i=0;i<ch.length;i++){
    peak=Math.max(peak,Math.abs(ch[i]))
    power+=ch[i]**2
    if(i>0)delta+=(ch[i]-ch[i-1])**2
  }
  const rms=Math.sqrt(power/ch.length),seam=Math.abs(ch[0]-ch.at(-1))
  assert.ok(peak<1 && rms>.045 && rms<.4)
  assert.ok(seam<Math.sqrt(delta/ch.length)*2)
  console.log({peak,rms,seam})
}
console.log({duration,counts})
// Optionally save the very same samples as 16-bit interleaved stereo.
if(process.argv[2]){
  const data=Buffer.alloc(44+left.length*4)
  data.write('RIFF',0);data.writeUInt32LE(data.length-8,4)
  data.write('WAVEfmt ',8);data.writeUInt32LE(16,16)
  data.writeUInt16LE(1,20);data.writeUInt16LE(2,22)
  data.writeUInt32LE(sampleRate,24);data.writeUInt32LE(sampleRate*4,28)
  data.writeUInt16LE(4,32);data.writeUInt16LE(16,34)
  data.write('data',36);data.writeUInt32LE(data.length-44,40)
  for(let i=0;i<left.length;i++){
    data.writeInt16LE(Math.round(32767*left[i]),44+i*4)
    data.writeInt16LE(Math.round(32767*right[i]),46+i*4)
  }
  writeFileSync(process.argv[2],data,{flag:'wx'})
}
