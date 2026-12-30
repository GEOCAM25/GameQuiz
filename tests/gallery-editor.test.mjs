import test from 'node:test';import assert from 'node:assert/strict'
import {galleryPoint,galleryDecode,galleryShape,galleryHistory} from '../arcade/gallery-editor-core.mjs'
import {galleryWireValid,galleryHasInk,GALLERY_INK_LIMIT} from '../arcade/gallery-rules.mjs'
import {galleryStroke,galleryPaint,galleryLiveRenderer,galleryReplay,galleryPNG} from '../arcade/gallery-render.mjs'
test('line, rectangle and oval are compatible 8-bit vectors and handle reversed coordinates',()=>{
 const a=galleryPoint(.2,.25),b=galleryPoint(.8,.75);
 const line=galleryShape('line',a,b),rect=galleryShape('rect',b,a),oval=galleryShape('oval',a,b);
 assert.deepEqual(line,[a,b]);assert.equal(rect.length,5);assert.equal(rect[0],rect.at(-1));assert.ok(oval.length>=30&&oval.length<=33);assert.equal(oval[0],oval.at(-1));
 for(const s of [line,rect,oval]){const encoded='01'+s.join('');assert.ok(galleryWireValid([encoded]));assert.ok(galleryHasInk([encoded]));assert.ok(galleryDecode(encoded).flat().every(x=>x>=0&&x<=1))}
 assert.equal(galleryPoint(NaN,Infinity),'0000');assert.deepEqual(galleryShape('line','bad',b),[])
})
test('shape gesture replaces preview instead of appending repeated shapes; undo is one whole shape',()=>{
 const h=galleryHistory(),a=galleryPoint(.1,.2);assert.ok(h.begin('01',a));for(let i=1;i<200;i++)assert.ok(h.shape(galleryShape('oval',a,galleryPoint(i/200,.8))));
 h.end();assert.equal(h.lines.length,1);assert.ok(h.lines[0].length<=2+33*4);assert.ok(h.undo());assert.equal(h.lines.length,0);assert.ok(h.redo());assert.equal(h.lines.length,1);assert.ok(h.clear());assert.ok(h.undo());assert.equal(h.lines.length,1);
 const restored=galleryHistory(h.lines);assert.ok(restored.undo());assert.equal(restored.lines.length,0)
})
test('wire byte limits and stroke cap are exact even with dense coalesced events',()=>{
 const h=galleryHistory();assert.ok(h.begin('01',galleryPoint(0,0)));for(let i=0;i<10000;i++)h.extend(galleryPoint((i%256)/255,((i*31)%256)/255));h.end();assert.ok(galleryWireValid(h.lines));assert.ok(JSON.stringify(h.lines).length<=GALLERY_INK_LIMIT);assert.ok(h.remaining>=0);
 const x=galleryHistory();for(let i=0;i<220;i++){assert.ok(x.begin('01',galleryPoint(.5,.5)));x.end()}assert.equal(x.begin('01',galleryPoint(.6,.6)),false)
})
function fakeCanvas(){const calls=[],ctx={save(){this.prior=this.globalCompositeOperation},restore(){this.globalCompositeOperation=this.prior},globalCompositeOperation:'source-over'};for(const name of ['arc','beginPath','fill','stroke','moveTo','lineTo','clearRect','drawImage','fillRect'])ctx[name]=function(...args){assert.ok(args.filter(x=>typeof x==='number').every(Number.isFinite));calls.push({name,composite:this.globalCompositeOperation})};return {width:640,height:640,isConnected:true,calls,getContext:()=>ctx,toBlob(fn){fn(new Blob(['qa'],{type:'image/png'}))}}}
test('raster renderer handles dots, shapes and erasure, restores composition, caches committed strokes',async()=>{
 const saved=Object.fromEntries(['document','requestAnimationFrame','cancelAnimationFrame'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),made=[],frames=new Map();let seq=0;const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,value:v});
 set('document',{createElement(){const c=fakeCanvas();made.push(c);return c}});set('requestAnimationFrame',f=>{frames.set(++seq,f);return seq});set('cancelAnimationFrame',id=>frames.delete(id));
 try{const canvas=fakeCanvas(),lines=['010000ffff','810000ffff','01aabb'];galleryPaint(canvas,lines);assert.ok(canvas.calls.some(x=>x.name==='stroke'&&x.composite==='destination-out'));assert.ok(canvas.calls.some(x=>x.name==='arc'));assert.equal(canvas.getContext('2d').globalCompositeOperation,'source-over');
 const live=galleryLiveRenderer(canvas);live.paint(lines,true);const first=made[0].calls.length;for(let i=0;i<50;i++)live.paint([lines[0],lines[1],'01aabb'+galleryPoint(i/50,.6)],true);assert.equal(made[0].calls.length,first);
 let done=0;galleryReplay(canvas,lines,{duration:0,onFinish:()=>done++});assert.equal(done,1);const stop=galleryReplay(canvas,lines,{duration:1000,onFinish:()=>done++});stop();assert.equal(frames.size,0);assert.equal(done,1);
 const png=await galleryPNG(lines,false);assert.equal(png.type,'image/png');assert.ok(made.some(c=>c.width===1280));assert.ok(made.at(-1).calls.some(c=>c.name==='fillRect'&&c.composite==='destination-over'))
 }finally{for(const [k,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}}
})
test('four dedicated nonmusical gallery cues are short and honor sound/haptic settings',async()=>{
 const keys=['window','document','navigator','localStorage','fetch'],old=Object.fromEntries(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),buzz=[],osc=[],fetches=[],conn=()=>({connect(n){return n},disconnect(){this.closed=true}}),param=()=>({value:0,setValueAtTime(v){this.value=v;this.first=v},setTargetAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},exponentialRampToValueAtTime(v){this.value=v}});
 class Context{currentTime=1;state='running';destination={};async resume(){}async suspend(){}createGain(){return{...conn(),gain:param()}}createOscillator(){const o={...conn(),frequency:param(),start(t){this.from=t},stop(t){this.to=t}};osc.push(o);return o}}
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});
 try{set('window',{AudioContext:Context});set('document',{hidden:false,addEventListener(){}});set('navigator',{vibrate:v=>buzz.push(v)});set('localStorage',{getItem(){return JSON.stringify({music:false,effects:true,haptics:true,volume:.5})},setItem(){}});set('fetch',async url=>{fetches.push(url);throw Error('unexpected file')});const {Audio}=await import('../arcade/audio.mjs');Audio.setScene('galeria');await Audio.unlock();
  for(const cue of ['gallery-rate','gallery-submit','gallery-vote-confirm','gallery-award'])Audio.sfx(cue);
  assert.equal(osc.length,4);assert.equal(new Set(osc.map(o=>o.frequency.first)).size,4);assert.ok(osc.every(o=>o.to-o.from<=.106));assert.deepEqual(buzz,[7,[8,18,10],12,[14,30,20]]);assert.equal(fetches.length,0);osc.forEach(o=>o.onended());assert.ok(osc.every(o=>o.closed));Audio.setEffects(false);Audio.sfx('gallery-rate');assert.equal(osc.length,4);Audio.setHaptics(false);const before=buzz.length;Audio.sfx('gallery-award');assert.equal(buzz.length,before);Audio.stop()
 }finally{for(const [k,d] of Object.entries(old)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}}
})
