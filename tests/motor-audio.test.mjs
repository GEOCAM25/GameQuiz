import test from 'node:test';
import assert from 'node:assert/strict';
test('Costa Nitro has nine event-specific sound effects, continuous engine and optional haptic feedback',async()=>{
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
  const {Audio}=await import('../arcade/audio.mjs');Audio.setScene('motor');await Audio.unlock();await new Promise(r=>setImmediate(r));
  const cues=['motor-impact','motor-nitro','motor-drift','motor-jump','motor-crystal','motor-power','motor-near','motor-sector','motor-finish'],signatures=[];
  for(const cue of cues){const before=osc.length;Audio.sfx(cue);signatures.push(osc.slice(before).map(o=>Math.round(o.frequency.value)).join(','))}
  assert.equal(new Set(signatures).size,9);assert.ok(osc.every(o=>o.to-o.from<=.29));assert.ok(osc[0].to-osc[0].from<.3);
  assert.deepEqual(buzz,[[36,24,36],[12,18,28],[9,14,9],[10,22,14],9,[14,20,14],7,[8,18,8],[22,34,38]]);
  const initial=osc.length;Audio.gpEngine({speed:70,gear:2,gas:true});assert.equal(osc.length,initial+2);
  const first=osc.at(-2).frequency.value;Audio.gpEngine({speed:123,gear:3,gas:true,boosting:true});assert.equal(osc.length,initial+2);assert.notEqual(osc.at(-2).frequency.value,first);
  Audio.gpEngine(null);assert.ok(osc.at(-1).to>0);Audio.gpEngine({speed:20,gear:1,gas:true});assert.equal(osc.length,initial+4);
  Audio.setEffects(false);assert.ok(osc.at(-1).to>0);Audio.gpEngine({speed:200,gear:5,gas:true});const n=osc.length;Audio.sfx('motor-impact');assert.equal(osc.length,n);
  Audio.setHaptics(false);const b=buzz.length;Audio.sfx('motor-crystal');assert.equal(buzz.length,b);
  Audio.setHaptics(true);const hidden=buzz.length;doc.hidden=true;Audio.sfx('motor-finish');assert.equal(buzz.length,hidden);
  Audio.setEffects(true);doc.hidden=false;Audio.gpEngine({speed:180,gear:5,gas:true});const beforeExit=osc.length;Audio.setScene('hockey');assert.ok(osc.at(-1).to>0);Audio.gpEngine({speed:10,gear:1});assert.equal(osc.length,beforeExit);Audio.stop();
 }finally{for(const [key,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key]}}
});
