import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {modernGolfRoute,simulateModernGolf} from '../arcade/golf-modern.mjs';
const ctx=vm.createContext({console:{warn(){},log(){}},performance});vm.runInContext(fs.readFileSync('js/vendor/three.min.js','utf8'),ctx);const T=ctx.THREE;
test('Original 3D landmarks, terrain, moving obstacle, cameras and low-memory LOD render finite transforms',async()=>{
 const saved=Object.fromEntries(['window','navigator','document','devicePixelRatio'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),frames=[];let disposed=0;
 class Renderer{setPixelRatio(v){this.ratio=v}setSize(){}render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);assert.ok(camera.matrixWorld.elements.every(Number.isFinite));let count=0;scene.traverseVisible(n=>{if(n.isMesh){count++;assert.ok(n.matrixWorld.elements.every(Number.isFinite));assert.ok(n.geometry.attributes.position.count>0)}});assert.ok(count>25);frames.push({ratio:this.ratio,count})}dispose(){disposed++}}
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});
 try{set('window',{THREE:{...T,WebGLRenderer:Renderer}});set('devicePixelRatio',2);set('document',{createElement(){return{style:{},hidden:false,textContent:'',classList:{toggle(){}}}}});
 const {green}=await import('../arcade/green.mjs');
 for(const memory of [4,8]){set('navigator',{deviceMemory:memory});for(const c of modernGolfRoute({golfHoles:12})){const b={x:c.start[0],y:c.start[1],strokes:0,sunk:false,path:[],at:0,readyAt:0};const state={question:{course:c},players:[{id:'a',look:{color:'#bbccff'}}],me:'a',code:'SOLO',golf:{a:b},index:c.number-1};const canvas={width:320,height:568,clientWidth:320,clientHeight:568,style:{},parentElement:{querySelector(){return null}},getContext(){return{}}},scene=green(canvas,state);assert.ok(scene.webgl);
  const shot=simulateModernGolf(c,b,0,.7);
  for(const [w,h] of [[320,568],[740,390]]){canvas.clientWidth=w;canvas.clientHeight=h;for(const mode of ['ball','field','top']){scene.select(mode);scene.draw(state,1000,0,.7,true,false);scene.draw({...state,golf:{a:{...shot,at:1000,readyAt:1000+shot.duration}}},1000+shot.duration/2,0,.7,false,false)}}scene.destroy();
 }}assert.equal(disposed,24);assert.equal(frames.length,288);assert.ok(frames.slice(0,144).every(f=>f.ratio<1.6));assert.ok(frames.slice(144).every(f=>f.ratio<=1.9));
 }finally{for(const [k,d] of Object.entries(saved))if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}
});
test('Software fallback rasterizes every world, hazard and mobile camera without WebGL',async()=>{
 const saved=Object.fromEntries(['window','navigator','document','devicePixelRatio'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v});let renders=0;
 try{set('window',{THREE:T});set('devicePixelRatio',1);set('navigator',{deviceMemory:2});set('document',{createElement(){return{style:{}}}});const {green}=await import('../arcade/green.mjs');
  for(const id of ['coast-2','canyon-4','neon-2']){const c=modernGolfRoute({golfHoles:12}).find(q=>q.id===id),b={x:c.start[0],y:c.start[1],strokes:0,sunk:false,path:[],at:0,readyAt:0},s={question:{course:c},players:[{id:'a',look:{color:'#aaccee'}}],me:'a',golf:{a:b},code:'SOLO',index:c.number-1};const canvas={width:320,height:568,clientWidth:320,clientHeight:568,style:{},parentElement:{querySelector(){return null}},getContext(kind){return kind==='2d'?software:null}},software={canvas,createImageData(w,h){return{width:w,height:h,data:new Uint8ClampedArray(w*h*4)}},putImageData(frame){assert.ok(frame.data.some(v=>v!==0));renders++}};const scene=green(canvas,s);assert.equal(scene.webgl,false);for(const mode of ['ball','field','top']){scene.select(mode);scene.draw(s,1000,0,.7,true,false)}scene.destroy()}
 assert.equal(renders,9)
 }finally{for(const [k,d] of Object.entries(saved))if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}
});
