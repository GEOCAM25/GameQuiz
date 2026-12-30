import test from 'node:test'
import assert from 'node:assert/strict'
import {partsPoint} from '../arcade/parts-core.mjs'
import {partsStroke,partsPaint,partsLiveRenderer,partsCompose,partsReplay,partsPNG} from '../arcade/parts-art.mjs'
const dot=(h,x=.5,y=.5)=>h+partsPoint(x,y)
const line=(h)=>dot(h,.1,.1)+partsPoint(.4,.2)+partsPoint(.9,.8)
const surface=()=>{const calls=[],ctx={calls,globalAlpha:1,globalCompositeOperation:'source-over',save(){this.old=[this.globalAlpha,this.globalCompositeOperation]},restore(){[this.globalAlpha,this.globalCompositeOperation]=this.old}};
 for(const op of ['clearRect','fillRect','beginPath','arc','fill','moveTo','quadraticCurveTo','lineTo','stroke','drawImage'])ctx[op]=function(...args){assert.ok(args.filter(x=>typeof x==='number').every(Number.isFinite));calls.push({op,args:args.map(x=>typeof x==='object'?'canvas':x),alpha:this.globalAlpha,composite:this.globalCompositeOperation})}
 return {width:640,height:640,isConnected:true,calls,getContext:()=>ctx,toBlob(cb){cb(new Blob(['qa'],{type:'image/png'}))}}
}
test('vector dots, curves, transparent marker and eraser restore compositing state',()=>{
 const a=surface(),ctx=a.getContext('2d');partsStroke(ctx,dot('020'));partsStroke(ctx,line('121'));partsStroke(ctx,line('f42'));
 assert.ok(a.calls.some(c=>c.op==='arc'));assert.ok(a.calls.some(c=>c.op==='quadraticCurveTo'));assert.ok(a.calls.some(c=>c.op==='stroke'&&c.alpha===.43));assert.ok(a.calls.some(c=>c.op==='stroke'&&c.composite==='destination-out'));assert.equal(ctx.globalCompositeOperation,'source-over');assert.equal(ctx.globalAlpha,1)
})
test('cached in-progress renderer repaints committed layer only when its stroke history changes',()=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'document'),made=[];
 Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement(){const c=surface();made.push(c);return c}}});
 try{const canvas=surface(),live=partsLiveRenderer(canvas),base=[line('020'),line('120')],active=dot('221');live.paint([...base,active],true);assert.equal(made.length,1);const initial=made[0].calls.length;
 for(let i=0;i<30;i++)live.paint([...base,active+partsPoint(i/30,.6)],true);
 assert.equal(made[0].calls.length,initial);live.paint([base[0],active],true);assert.ok(made[0].calls.length>initial);live.paint([base[0]],false);const after=made[0].calls.length;live.paint([base[0],active],true);assert.ok(made[0].calls.length>after)
 }finally{if(old)Object.defineProperty(globalThis,'document',old);else delete globalThis.document}
})
test('compose and replay process seven layers individually, cancel and reduced-motion callbacks are exact',async()=>{
 const keys=['document','requestAnimationFrame','cancelAnimationFrame'],old=Object.fromEntries(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),made=[],frames=new Map();let seq=0;
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,value:v});
 set('document',{createElement(){const c=surface();made.push(c);return c}});set('requestAnimationFrame',fn=>{frames.set(++seq,fn);return seq});set('cancelAnimationFrame',id=>frames.delete(id));
 try{const canvas=surface(),layers=Array.from({length:7},(_,i)=>[line(i.toString(16)+'20'),dot('f42')]);partsCompose(canvas,layers,{background:'#fff'});assert.equal(canvas.calls.filter(c=>c.op==='drawImage').length,7);assert.equal(made[0].calls.filter(c=>c.op==='clearRect').length,7);
 let steps=[],finished=0;partsReplay(canvas,layers,{duration:0,onStep:i=>steps.push(i),onFinish:()=>finished++});assert.deepEqual(steps,[1,2,3,4,5,6,7]);assert.equal(finished,1);
 const stop=partsReplay(canvas,layers,{duration:1000,onFinish:()=>finished++});assert.equal(frames.size,1);stop();assert.equal(frames.size,0);assert.equal(finished,1);
 const p=await partsPNG(layers,{transparent:true});assert.equal(p.type,'image/png');assert.ok(made.some(c=>c.width===1280&&c.height===1280));
 }finally{for(const [k,d] of Object.entries(old)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}}
})
test('five original nonmusical drawing feedback cues end promptly and respect audio and haptics',async()=>{
 const keys=['window','document','navigator','localStorage','fetch'],saved=Object.fromEntries(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const buzz=[],oscillators=[],downloads=[],gains=[],conn=()=>({connect(n){return n},disconnect(){this.disconnected=true}}),param=()=>({value:0,setValueAtTime(v){this.value=v;this.startValue=v},linearRampToValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v},setTargetAtTime(v){this.value=v}});
 class Context{currentTime=1;state='running';destination={};async resume(){}async suspend(){}createGain(){let g={...conn(),gain:param()};gains.push(g);return g}createOscillator(){let o={...conn(),frequency:param(),start(t){this.startTime=t},stop(t){this.stopTime=t}};oscillators.push(o);return o} }
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});
 try{set('window',{AudioContext:Context});set('document',{hidden:false,addEventListener(){}});set('navigator',{vibrate:v=>buzz.push(v)});set('localStorage',{getItem(){return JSON.stringify({music:false,effects:true,haptics:true,volume:.5})},setItem(){}});set('fetch',async url=>{downloads.push(url);throw Error('unexpected audio file')});
  const {Audio}=await import('../arcade/audio.mjs');Audio.setScene('partes');await Audio.unlock();
  for(const name of ['art-stroke','art-erase','art-step','art-reveal','art-export'])Audio.sfx(name);
  assert.equal(oscillators.length,5);assert.equal(new Set(oscillators.map(o=>o.frequency.startValue)).size,5);assert.ok(oscillators.every(o=>o.stopTime-o.startTime<=.106));assert.deepEqual(buzz,[10,[12,24,14],8]);assert.equal(downloads.length,0);
  oscillators.forEach(o=>o.onended());assert.ok(oscillators.every(o=>o.disconnected));Audio.setEffects(false);Audio.sfx('art-step');assert.equal(oscillators.length,5);assert.equal(buzz.length,4);Audio.setHaptics(false);Audio.sfx('art-reveal');assert.equal(buzz.length,4);Audio.stop()
 }finally{for(const [k,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}}
})
