import test from 'node:test'
import assert from 'node:assert/strict'
test('Bowling has seven event-specific nonmusical impacts and optional haptics',async()=>{
 const saved=Object.fromEntries(['window','document','navigator','localStorage','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),events=[],buzz=[]
 const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v}})
 const conn=()=>({connect(n){return n},disconnect(){}})
 class Context{currentTime=0;state='running';destination={};sampleRate=48000;async resume(){}async suspend(){this.state='suspended'}createGain(){return {...conn(),gain:param()}}createBiquadFilter(){return {...conn(),frequency:param(),Q:param()}}createBuffer(ch,len,rate){const a=new Float32Array(len);return {getChannelData:()=>a,duration:len/rate}}createBufferSource(){return {...conn(),connect(n){this.filter=n;return n},start(t){events.push([t,this.buffer.duration,this.filter.frequency.value])},stop(){}}}createOscillator(){throw Error('No musical notes')}}
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v}),doc={hidden:false,addEventListener(){}}
 try{set('window',{AudioContext:Context});set('document',doc);set('navigator',{vibrate:v=>buzz.push(v)});set('localStorage',{getItem(){return JSON.stringify({music:false,effects:true,haptics:true,volume:.5})},setItem(){}});set('fetch',async()=>{throw Error('No external audio')});const {Audio}=await import('../arcade/audio.mjs');await Audio.unlock()
  const signatures=[];for(const cue of ['bowl-roll','bowl-pins','bowl-strike','bowl-spare','bowl-gutter','bowl-split','bowl-miss']){const n=events.length;Audio.sfx(cue);signatures.push(JSON.stringify(events.slice(n)));assert.ok(events.length>n)}
  assert.equal(new Set(signatures).size,7);assert.deepEqual(buzz,[8,[10,8,10],[18,22,40],[13,22,25],26,[12,22,12],9])
  Audio.setEffects(false);let n=events.length;Audio.sfx('bowl-roll');assert.equal(events.length,n);Audio.setHaptics(false);n=buzz.length;Audio.sfx('bowl-strike');assert.equal(buzz.length,n);Audio.stop()
 }finally{for(const [k,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}}
})
