import test from 'node:test';
import assert from 'node:assert/strict';
test('Cruci Quiz has five distinct sound cues and respects separate effect and haptic preferences',async()=>{
 const saved=Object.fromEntries(['window','document','navigator','localStorage','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const gains=[],buzz=[],tracks=[],osc=[];
 const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v}});
 const conn=()=>({connect(n){return n},disconnect(){}});
 class Context{
  currentTime=0;state='running';destination={};
  async resume(){this.state='running'}async suspend(){this.state='suspended'}
  createGain(){const g={...conn(),gain:param()};gains.push(g);return g}
  createBiquadFilter(){return {...conn(),frequency:param(),Q:param()}}
  createBufferSource(){return {...conn(),start(){},stop(){}}}
  createOscillator(){const o={...conn(),frequency:param(),start(t){this.from=t},stop(t){this.to=t}};osc.push(o);return o}
  async decodeAudioData(){return {}}
 }
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v}),doc={hidden:false,addEventListener(){}};
 try{
  set('window',{AudioContext:Context});set('document',doc);set('navigator',{vibrate:v=>buzz.push(v)});set('localStorage',{getItem(){return null},setItem(){}});
  set('fetch',async u=>{tracks.push(u);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}});
  const {Audio}=await import('../arcade/audio.mjs');await Audio.unlock();await new Promise(r=>setImmediate(r));
  const cues=['cruci-letter','cruci-hint','cruci-check','cruci-word','cruci-finish'],signatures=[];
  for(const cue of cues){const before=osc.length;Audio.sfx(cue);const sample=osc.slice(before);assert.ok(sample.length>0,cue);signatures.push(sample.map(o=>Math.round(o.frequency.value)).join(','))}
  assert.equal(new Set(signatures).size,5);assert.ok(osc.every(o=>o.to-o.from<=.25));
  assert.deepEqual(buzz,[6,[10,22,10],[18,12,18],[12,20,15],[25,35,40]]);
  Audio.setEffects(false);let n=osc.length,b=buzz.length;Audio.sfx('cruci-word');assert.equal(osc.length,n);assert.equal(buzz.length,b+1);
  Audio.setHaptics(false);b=buzz.length;Audio.sfx('cruci-hint');assert.equal(buzz.length,b);
  Audio.setEffects(true);n=osc.length;Audio.sfx('cruci-letter');assert.ok(osc.length>n);assert.equal(buzz.length,b);
  Audio.setHaptics(true);b=buzz.length;doc.hidden=true;Audio.sfx('cruci-finish');assert.equal(buzz.length,b);
  Audio.stop();
 }finally{for(const [key,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key]}}
});
