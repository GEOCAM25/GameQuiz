import test from 'node:test';
import assert from 'node:assert/strict';
test('tower audio uses distinct alignment, landing, perfect and fall cues, optional haptics and current scene mix',async()=>{
 const saved=Object.fromEntries(['window','document','navigator','localStorage','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const gains=[],buzz=[],tracks=[],sources=[],filters=[];
 const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v}});
 const conn=()=>({connect(n){return n},disconnect(){}});
 class Context{
  currentTime=0;state='running';sampleRate=22050;destination={};
  async resume(){this.state='running'}async suspend(){this.state='suspended'}
  createGain(){const g={...conn(),gain:param()};gains.push(g);return g}
  createBuffer(c,n){const d=new Float32Array(n);return {getChannelData:()=>d}}
  createBiquadFilter(){const f={...conn(),frequency:param(),Q:param()};filters.push(f);return f}
  createBufferSource(){const s={...conn(),start(){},stop(){}};sources.push(s);return s}
  createOscillator(){return {...conn(),frequency:param(),start(){},stop(){}}}
  async decodeAudioData(){return {}}
 }
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});
 try{
  set('window',{AudioContext:Context});set('document',{hidden:false,addEventListener(){}});set('navigator',{vibrate:v=>buzz.push(v)});set('localStorage',{getItem(){return null},setItem(){}});
  set('fetch',async u=>{tracks.push(u);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}});
  const {Audio}=await import('../arcade/audio.mjs');Audio.setScene('tower');await Audio.unlock();await new Promise(r=>setImmediate(r));
  const normal=.45*.23;assert.equal(gains[1].gain.value,normal);Audio.setTowerUrgency(true);assert.equal(gains[1].gain.value,normal*.71);
  for(const cue of ['tower-align','tower-land','tower-perfect','tower-milestone','tower-fall'])Audio.sfx(cue);
  assert.deepEqual(buzz,[6,18,[12,24,15],[18,25,18],[46,28,52]]);
  assert.deepEqual(filters.map(x=>x.frequency.value),[720,720,720,430]);assert.ok(sources.length>=5);
  assert.deepEqual(tracks,['audio/breeze.mp3']);Audio.setEffects(false);const c=sources.length;Audio.sfx('tower-land');assert.equal(sources.length,c);
  Audio.setHaptics(false);const h=buzz.length;Audio.sfx('tower-perfect');assert.equal(buzz.length,h);
  Audio.setScene('fruit');assert.equal(gains[1].gain.value,normal);Audio.setTowerUrgency(true);assert.equal(gains[1].gain.value,normal);Audio.stop();
 }finally{for(const [key,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key]}}
});
