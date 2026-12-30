import test from 'node:test';import assert from 'node:assert/strict';
test('retro has distinct short effects with optional haptics, volume and hidden-page suppression',async()=>{
 const saved=Object.fromEntries(['window','document','navigator','localStorage','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),osc=[],buzz=[],gains=[];
 const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v}}),conn=()=>({connect(n){return n},disconnect(){}});
 class Context{currentTime=0;state='running';destination={};async resume(){this.state='running'}async suspend(){this.state='suspended'}createGain(){const g={...conn(),gain:param()};gains.push(g);return g}createOscillator(){const o={...conn(),frequency:param(),start(t){this.from=t},stop(t){this.to=t}};osc.push(o);return o}createBufferSource(){return {...conn(),start(){},stop(){}}}async decodeAudioData(){return {}}}
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v}),doc={hidden:false,addEventListener(){}};
 try{
  set('window',{AudioContext:Context});set('document',doc);set('navigator',{vibrate:v=>buzz.push(v)});set('localStorage',{getItem(){return null},setItem(){}});set('fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}));
  const {Audio}=await import('../arcade/audio.mjs');Audio.setScene('snake');await Audio.unlock();await new Promise(r=>setImmediate(r));
  const names=['retro-turn','retro-fruit','retro-gold','retro-star','retro-ice','retro-warning','retro-wall','retro-wrap','retro-crash','retro-level','retro-combo'],sig=[];
  for(const name of names){const start=osc.length;Audio.sfx(name);const added=osc.slice(start);assert.ok(added.length&&added.every(o=>o.to-o.from<.31));sig.push(added.map(o=>Math.round(o.frequency.value)).join(','))}
  assert.equal(new Set(sig).size,names.length);assert.equal(buzz.length,names.length);
  Audio.setEffects(false);let len=osc.length;Audio.sfx('retro-gold');assert.equal(osc.length,len);assert.equal(gains[0].gain.value,0);
  Audio.setHaptics(false);let count=buzz.length;Audio.sfx('retro-crash');assert.equal(buzz.length,count);Audio.setHaptics(true);doc.hidden=true;count=buzz.length;Audio.sfx('retro-level');assert.equal(buzz.length,count);
  Audio.stop()
 }finally{for(const [k,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}}
})
