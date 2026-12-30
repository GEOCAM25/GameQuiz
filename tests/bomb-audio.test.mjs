import test from 'node:test'
import assert from 'node:assert/strict'

test('bomb audio ducks only the current scene, restores music and honors haptics',async()=>{
 const saved=Object.fromEntries(['window','document','navigator','localStorage','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
 const gains=[],buzzes=[],tracks=[];
 const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v}})
 const connectable=()=>({connect(n){return n},disconnect(){}})
 class Context{
  currentTime=0;state='running';destination={};
  async resume(){this.state='running'} async suspend(){this.state='suspended'}
  createGain(){const g={...connectable(),gain:param()};gains.push(g);return g}
  createBufferSource(){return {...connectable(),start(){},stop(){}}}
  createOscillator(){return {...connectable(),frequency:param(),start(){},stop(){}}}
  async decodeAudioData(){return {}}
 }
 const set=(key,value)=>Object.defineProperty(globalThis,key,{configurable:true,writable:true,value})
 try{
  set('window',{AudioContext:Context});set('document',{hidden:false,addEventListener(){}})
  set('navigator',{vibrate:ms=>buzzes.push(ms)});set('localStorage',{getItem(){return null},setItem(){}})
  set('fetch',async url=>{tracks.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}})
  const {Audio}=await import('../arcade/audio.mjs');
  Audio.setScene('bomb');await Audio.unlock();await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(tracks,['audio/pulse.mp3']);const normal=.45*.23;
  assert.equal(gains[1].gain.value,normal);
  Audio.setBombUrgency(true);assert.equal(gains[1].gain.value,normal*.55);
  Audio.sfx('bomb-held-tick');Audio.sfx('bomb-pass');assert.deepEqual(buzzes,[12,[12,25,18]]);
  Audio.setHaptics(false);Audio.sfx('bomb-blast');assert.equal(buzzes.length,2);
  Audio.setScene('crown');Audio.setBombUrgency(true);assert.equal(gains[1].gain.value,normal);Audio.setHaptics(true);buzzes.length=0;Audio.sfx('crown-steal');Audio.sfx('crown-lost');assert.deepEqual(buzzes,[[25,35,45],40]);
  Audio.setCrownUrgency(true);assert.equal(gains[1].gain.value,normal*.73);Audio.sfx('crown-countdown');assert.equal(buzzes.at(-1),12);Audio.setCrownUrgency(false);assert.equal(gains[1].gain.value,normal);
  Audio.setScene('floor');Audio.setFloorUrgency(true);assert.equal(gains[1].gain.value,normal*.63);
  buzzes.length=0;Audio.sfx('floor-land');Audio.sfx('floor-fall');Audio.sfx('floor-warning');Audio.sfx('floor-crack');assert.deepEqual(buzzes,[18,[45,35,60],15]);Audio.setFloorUrgency(false);
  Audio.setVolume(.7);assert.equal(gains[1].gain.value,.7*.23);
  Audio.stop();
 }finally{for(const [k,desc] of Object.entries(saved)){if(desc)Object.defineProperty(globalThis,k,desc);else delete globalThis[k]}}
});
