import test from 'node:test'
import assert from 'node:assert/strict'
test('Bingo has four distinct non-musical transient sounds and honors haptic/effect settings',async()=>{
 const saved=Object.fromEntries(['window','document','navigator','localStorage','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
 const events=[],buzz=[],osc=[]
 const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v}})
 const conn=()=>({connect(n){return n},disconnect(){this.disconnected=true}})
 class Context{
  currentTime=0;state='running';destination={};sampleRate=48000
  async resume(){this.state='running'}async suspend(){this.state='suspended'}
  createGain(){return {...conn(),gain:param()}}
  createBiquadFilter(){const f={...conn(),frequency:param(),Q:param()};return f}
  createBuffer(channels,len,rate){const data=new Float32Array(len);return {getChannelData:()=>data,duration:len/rate,data}}
  createBufferSource(){const o={...conn(),start(t){events.push({t,buffer:this.buffer})},stop(){}};return o}
  createOscillator(){osc.push(true);throw Error('Bingo should not generate notes')}
  async decodeAudioData(){return {}}
 }
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v}),doc={hidden:false,addEventListener(){}}
 try{
  set('window',{AudioContext:Context});set('document',doc);set('navigator',{vibrate:v=>buzz.push(v)});set('localStorage',{getItem(){return JSON.stringify({music:false,effects:true,haptics:true,volume:.5})},setItem(){}});set('fetch',async()=>{throw Error('No network audio for bingo')})
  const {Audio}=await import('../arcade/audio.mjs');await Audio.unlock()
  const sig=[]
  for(const kind of ['bingo-ball','bingo-mark','bingo-line','bingo-win']){const i=events.length;Audio.sfx(kind);const e=events.slice(i);assert.ok(e.length>0);assert.ok(e.every(x=>x.buffer.duration<=.16&&x.buffer.data.every(Number.isFinite)));sig.push(e.map(x=>[x.t,x.buffer.duration]).join(':'))}
  assert.equal(new Set(sig).size,4);assert.equal(osc.length,0)
  assert.deepEqual(buzz,[9,[12,24,18],[20,35,26,30,40]])
  Audio.setEffects(false);const n=events.length;Audio.sfx('bingo-mark');assert.equal(events.length,n);assert.equal(buzz.at(-1),9)
  Audio.setHaptics(false);const b=buzz.length;Audio.sfx('bingo-win');assert.equal(buzz.length,b)
  Audio.setEffects(true);Audio.sfx('bingo-line');assert.ok(events.length>n);assert.equal(buzz.length,b)
  Audio.setHaptics(true);const count=buzz.length;doc.hidden=true;Audio.sfx('bingo-win');assert.equal(buzz.length,count)
  Audio.stop()
 }finally{for(const [key,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key]}}
})
