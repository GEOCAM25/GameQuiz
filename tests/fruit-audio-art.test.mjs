import test from 'node:test';
import assert from 'node:assert/strict';
import {FRUIT_ART,FRUIT_SCENES,paintFruitBody,paintFruitFace,makeFruitAtlas,paintOrchardBackdrop} from '../arcade/fruit-art.mjs';

test('orchard art creates at most ten cached sprites, finite geometry and independent distinct phase backgrounds',()=>{
 const makeContext=()=>{const calls=[];const grad={addColorStop(p,c){assert.ok(Number.isFinite(p));assert.equal(typeof c,'string')}};
  const ctx=new Proxy({calls},{get(target,key){if(key in target)return target[key];if(key==='createRadialGradient'||key==='createLinearGradient')return (...args)=>{assert.ok(args.every(Number.isFinite));return grad};
    if(key==='roundRect')return undefined; // iOS older Canvas fallback
    return (...args)=>{for(const x of args)if(typeof x==='number')assert.ok(Number.isFinite(x),String(key));calls.push([key,...args.map(x=>typeof x==='object'?'canvas':x)])};
   },set(target,key,value){assert.ok(typeof value!=='number'||Number.isFinite(value));target[key]=value;return true}});
  return ctx
 };
 let created=0;const create=(w,h)=>{created++;assert.ok(w<=320&&h<=320);return {width:w,height:h,getContext:()=>makeContext()}};
 const c=makeContext(),atlas=makeFruitAtlas(create,2),kinds=Object.keys(FRUIT_ART);
 for(let i=0;i<3;i++)for(const kind of kinds){atlas.draw(c,kind,100,200,40,.13*i);if(kind!=='bomb')paintFruitFace(c,kind,35)}
 assert.equal(created,10);assert.equal(atlas.size,10);atlas.clear();assert.equal(atlas.size,0);
 for(const kind of kinds)paintFruitBody(c,kind,35);
 const scenes=FRUIT_SCENES.map((_,i)=>{const p=makeContext();paintOrchardBackdrop(p,720,520,i+1);return JSON.stringify(p.calls)});
 assert.equal(new Set(scenes).size,3);assert.ok(scenes.every(x=>x.length>1000));
});

test('fruit SFX have distinct haptics, short procedural transients, urgency mix and cleanup',async()=>{
 const saved=Object.fromEntries(['window','document','navigator','localStorage','fetch'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const gains=[],buzz=[],tracks=[],sources=[],oscillators=[],filters=[],contexts=[];
 const param=()=>({value:0,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v}});
 const conn=()=>({connect(n){return n},disconnect(){}});
 class Context{
  constructor(){contexts.push(this)}currentTime=0;state='running';sampleRate=22050;destination={};
  async resume(){this.state='running'}async suspend(){this.state='suspended'}
  createGain(){const g={...conn(),gain:param()};gains.push(g);return g}
  createBuffer(channels,length){const d=new Float32Array(length);return {getChannelData:()=>d}}
  createBiquadFilter(){const f={...conn(),frequency:param(),Q:param()};filters.push(f);return f}
  createBufferSource(){const s={...conn(),start(){},stop(){}};sources.push(s);return s}
  createOscillator(){const o={...conn(),frequency:param(),start(){},stop(){}};oscillators.push(o);return o}
  async decodeAudioData(){return {}}
 }
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});
 try{
  set('window',{AudioContext:Context});set('document',{hidden:false,addEventListener(){}});set('navigator',{vibrate:v=>buzz.push(v)});set('localStorage',{getItem(){return null},setItem(){}});
  set('fetch',async u=>{tracks.push(u);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}});
  const {Audio}=await import('../arcade/audio.mjs');Audio.setScene('fruit');await Audio.unlock();await new Promise(r=>setImmediate(r));
  const normal=.45*.23;assert.equal(gains[1].gain.value,normal);Audio.setFruitUrgency(true);assert.equal(gains[1].gain.value,normal*.68);
  Audio.sfx('fruit-cut');contexts[0].currentTime+=.2;Audio.sfx('fruit-bomb');Audio.sfx('fruit-star');
  assert.deepEqual(buzz,[7,[42,30,50],[11,24,11]]);assert.deepEqual(filters.map(f=>f.type),['bandpass','lowpass']);assert.ok(oscillators.length>=5);
  assert.deepEqual(tracks,['audio/pulse.mp3']);assert.ok(sources.length>=3);
  Audio.setEffects(false);const count=sources.length;Audio.sfx('fruit-double');assert.equal(sources.length,count);assert.deepEqual(buzz.at(-1),[8,24,10]);
  Audio.setHaptics(false);const h=buzz.length;Audio.sfx('fruit-combo');assert.equal(buzz.length,h);
  Audio.setScene('crown');assert.equal(gains[1].gain.value,normal);Audio.setFruitUrgency(true);assert.equal(gains[1].gain.value,normal);Audio.stop();
 }finally{for(const [key,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,key,d);else delete globalThis[key]}}
});
