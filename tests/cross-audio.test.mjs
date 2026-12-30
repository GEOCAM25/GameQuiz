import test from 'node:test';
import assert from 'node:assert/strict';
test('cross audio has six distinct confirmed-event cues, optional haptics and brief envelopes',async()=>{
 const saved=Object.fromEntries(['window','document','navigator','localStorage','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const gains=[],buzz=[],tracks=[],osc=[];
 const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v}});
 const conn=()=>({connect(n){return n},disconnect(){}});
 class Context{
  currentTime=0;state='running';destination={};
  async resume(){this.state='running'}async suspend(){this.state='suspended'}
  createGain(){const g={...conn(),gain:param()};gains.push(g);return g}
  createBufferSource(){return {...conn(),start(){},stop(){}}}
  createOscillator(){const o={...conn(),frequency:param(),start(t){this.from=t},stop(t){this.to=t}};osc.push(o);return o}
  async decodeAudioData(){return {}}
 }
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v}),doc={hidden:false,addEventListener(){}};
 try{
  set('window',{AudioContext:Context});set('document',doc);set('navigator',{vibrate:v=>buzz.push(v)});set('localStorage',{getItem(){return null},setItem(){}});
  set('fetch',async u=>{tracks.push(u);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}});
  const {Audio}=await import('../arcade/audio.mjs');Audio.setScene('cross');await Audio.unlock();await new Promise(r=>setImmediate(r));
  const cues=['cross-hop','cross-crash','cross-splash','cross-checkpoint','cross-finish','cross-return'],signatures=[];
  for(const cue of cues){const before=osc.length;Audio.sfx(cue);signatures.push(osc.slice(before).map(o=>Math.round(o.frequency.value)).join(','))}
  assert.equal(new Set(signatures).size,6);assert.ok(osc[0].to-osc[0].from<.1);
  assert.deepEqual(buzz,[8,[44,28,45],[24,18,30],[12,24,15],[22,45,24],11]);
  Audio.setEffects(false);const n=osc.length;Audio.sfx('cross-splash');assert.equal(osc.length,n);
  Audio.setHaptics(false);const b=buzz.length;Audio.sfx('cross-crash');assert.equal(buzz.length,b);
  Audio.setHaptics(true);const hidden=buzz.length;doc.hidden=true;Audio.sfx('cross-hop');assert.equal(buzz.length,hidden);
  Audio.stop();
 }finally{for(const [key,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key]}}
});
