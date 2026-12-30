import test from 'node:test'
import assert from 'node:assert/strict'
test('Bachillerato tiene cuatro efectos no musicales con vibración opcional',async()=>{
 const saved=Object.fromEntries(['window','document','navigator','localStorage','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),events=[],buzz=[]
 const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v}})
 const conn=()=>({connect(n){return n},disconnect(){}})
 class Context{currentTime=0;state='running';destination={};sampleRate=48000;async resume(){}async suspend(){this.state='suspended'}createGain(){return {...conn(),gain:param()}}createBiquadFilter(){return {...conn(),frequency:param(),Q:param()}}createBuffer(ch,len,rate){const a=new Float32Array(len);return {getChannelData:()=>a,duration:len/rate}}createBufferSource(){return {...conn(),start(t){events.push([t,this.buffer.duration])},stop(){}}}createOscillator(){throw Error('No notas musicales')}}
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v}),doc={hidden:false,addEventListener(){}}
 try{set('window',{AudioContext:Context});set('document',doc);set('navigator',{vibrate:v=>buzz.push(v)});set('localStorage',{getItem(){return JSON.stringify({music:false,effects:true,haptics:true,volume:.5})},setItem(){}});set('fetch',async()=>{throw Error('Sin audio externo')});const {Audio}=await import('../arcade/audio.mjs');await Audio.unlock()
  const signatures=[];for(const cue of ['bach-draw','bach-stop','bach-submit','bach-result']){const n=events.length;Audio.sfx(cue);const e=events.slice(n);assert.ok(e.length);signatures.push(JSON.stringify(e))}
  assert.equal(new Set(signatures).size,4);assert.deepEqual(buzz,[[10,20,12],[20,25,25],9,[15,25,15]])
  Audio.setEffects(false);let n=events.length;Audio.sfx('bach-submit');assert.equal(events.length,n)
  Audio.setHaptics(false);n=buzz.length;Audio.sfx('bach-stop');assert.equal(buzz.length,n)
  Audio.setEffects(true);n=events.length;Audio.sfx('bach-result');assert.ok(events.length>n)
  Audio.stop()
 }finally{for(const [k,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}}
})
