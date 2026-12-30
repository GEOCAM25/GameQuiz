import test from 'node:test';
import assert from 'node:assert/strict';
test('football audio has eight distinct non-musical cues, optional haptics and accessibility preferences',async()=>{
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
  const {Audio}=await import('../arcade/audio.mjs');Audio.setScene('football');await Audio.unlock();await new Promise(r=>setImmediate(r));
  const cues=['football-shoot','football-pass','football-tackle','football-lob','football-save','football-goal','football-whistle','football-sub'],signatures=[];
  for(const cue of cues){const before=osc.length;Audio.sfx(cue);signatures.push(osc.slice(before).map(o=>Math.round(o.frequency.value)).join(','))}
  assert.equal(new Set(signatures).size,8);assert.ok(osc[0].to-osc[0].from<.18);
  assert.deepEqual(buzz,[[14,9,22],8,[24,17,25],[9,12],[15,12,18],[25,45,40],10,8]);
  Audio.setEffects(false);const n=osc.length;Audio.sfx('football-goal');assert.equal(osc.length,n);
  Audio.setHaptics(false);const b=buzz.length;Audio.sfx('football-save');assert.equal(buzz.length,b);
  Audio.setHaptics(true);const hidden=buzz.length;doc.hidden=true;Audio.sfx('football-pass');assert.equal(buzz.length,hidden);
  Audio.stop();
 }finally{for(const [key,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key]}}
});
