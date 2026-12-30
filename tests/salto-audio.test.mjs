import test from 'node:test'
import assert from 'node:assert/strict'
test('Salto Turbo tiene siete efectos no musicales con vibración opcional',async()=>{
 const saved=Object.fromEntries(['window','document','navigator','localStorage','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),events=[],buzz=[]
 const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v}})
 const conn=()=>({connect(n){return n},disconnect(){}})
 class Context{currentTime=0;state='running';destination={};sampleRate=48000;async resume(){}async suspend(){this.state='suspended'}createGain(){return {...conn(),gain:param()}}createBiquadFilter(){return {...conn(),frequency:param(),Q:param()}}createBuffer(ch,len,rate){const a=new Float32Array(len);return {getChannelData:()=>a,duration:len/rate}}createBufferSource(){return {...conn(),connect(n){this.filter=n;return n},start(t){events.push([t,this.buffer.duration,this.filter.frequency.value])},stop(){}}}createOscillator(){throw Error('No notas musicales')}}
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v}),doc={hidden:false,addEventListener(){}}
 try{set('window',{AudioContext:Context});set('document',doc);set('navigator',{vibrate:v=>buzz.push(v)});set('localStorage',{getItem(){return JSON.stringify({music:false,effects:true,haptics:true,volume:.5})},setItem(){}});set('fetch',async()=>{throw Error('Sin audio externo')});const {Audio}=await import('../arcade/audio.mjs');await Audio.unlock()
  const signatures=[];for(const cue of ['race-jump','race-land','race-pad','race-fall','race-checkpoint','race-finish','race-out']){const n=events.length;Audio.sfx(cue);const e=events.slice(n);assert.ok(e.length);signatures.push(JSON.stringify(e))}
  assert.equal(new Set(signatures).size,7);assert.deepEqual(buzz,[7,9,[10,15,12],[32,20,30],[10,18,10],[20,33,26],23])
  Audio.setEffects(false);let n=events.length;Audio.sfx('race-jump');assert.equal(events.length,n)
  Audio.setHaptics(false);n=buzz.length;Audio.sfx('race-fall');assert.equal(buzz.length,n)
  Audio.setEffects(true);n=events.length;Audio.sfx('race-finish');assert.ok(events.length>n)
  Audio.stop()
 }finally{for(const [k,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}}
})
