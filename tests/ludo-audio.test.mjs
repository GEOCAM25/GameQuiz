import test from 'node:test';
import assert from 'node:assert/strict';
test('Ludo has seven distinct sound cues and respects separate effect and haptic preferences',async()=>{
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
  const cues=['ludo-roll','ludo-step','ludo-goal','ludo-block','ludo-finish','ludoCapture','ludoExit'],signatures=[];
  for(const cue of cues){const before=osc.length;Audio.sfx(cue);const sample=osc.slice(before);assert.ok(sample.length>0,cue);signatures.push(sample.map(o=>Math.round(o.frequency.value)).join(','))}
  assert.equal(new Set(signatures).size,7);assert.ok(osc.every(o=>o.to-o.from<=.3));
  assert.deepEqual(buzz,[[8,20,8],7,[14,25,20],[17,23],[25,45,35],32,[30,25,30]]);
  Audio.setEffects(false);let n=osc.length,b=buzz.length;Audio.sfx('ludoCapture');assert.equal(osc.length,n);assert.equal(buzz.length,b+1);
  Audio.setHaptics(false);b=buzz.length;Audio.sfx('ludoExit');assert.equal(buzz.length,b);
  Audio.setEffects(true);n=osc.length;Audio.sfx('ludo-step');assert.ok(osc.length>n);assert.equal(buzz.length,b);
  Audio.setHaptics(true);b=buzz.length;doc.hidden=true;Audio.sfx('ludo-finish');assert.equal(buzz.length,b);
  Audio.stop();
 }finally{for(const [key,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key]}}
});
