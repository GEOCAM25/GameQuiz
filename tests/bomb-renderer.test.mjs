import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {createArena,publicArena,tickArena} from '../arcade/rush-arena.mjs'

const context=vm.createContext({console,performance});
vm.runInContext(readFileSync(new URL('../js/vendor/three.min.js',import.meta.url),'utf8'),context);
const T=context.THREE;
const counts=[];
function mockContext(){
 let stats={fills:0,images:0};counts.push(stats);
 return new Proxy({stats,createLinearGradient(){return {addColorStop(){}}},measureText(s){return {width:s.length*7}},fill(){stats.fills++},drawImage(){stats.images++}},{
  get(target,name){if(name in target)return target[name];return ()=>{}},set(target,key,value){target[key]=value;return true}
 });
}
function element(w=500,h=350){
 return {clientWidth:w,clientHeight:h,width:w,height:h,style:{},classList:{toggle(){}},children:[],hidden:false,appendChild(node){this.children.push(node)},before(node){this.bg=node},remove(){this.removed=true},getContext(){return this.ctx??(this.ctx=mockContext())}}
}
const renders=[];
class FakeRenderer {
 constructor(){this.domElement=element()}
 setPixelRatio(v){this.ratio=v} setClearColor(){} setSize(w,h){this.domElement.width=w;this.domElement.height=h}
 render(scene,camera){
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  let visible=0,instances=0;
  scene.traverse(n=>{if(n.isMesh&&n.visible){visible++;if(n.isInstancedMesh)instances+=n.count;assert.ok(n.matrixWorld.elements.every(Number.isFinite));assert.ok(n.geometry?.attributes?.position?.count>0)}});
  renders.push({camera,scene,visible,instances,ratio:this.ratio})
 }
 dispose(){this.disposed=true}
}
const keys=['window','document','navigator','devicePixelRatio','ResizeObserver','Image','localStorage']
function save(){return Object.fromEntries(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))}
const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v})
function setup(){
 set('window',{THREE:{...T,WebGLRenderer:FakeRenderer},devicePixelRatio:2,innerWidth:1200});
 set('document',{createElement:()=>element(),addEventListener(){},hidden:false});set('navigator',{hardwareConcurrency:8,deviceMemory:8});set('devicePixelRatio',2)
 set('ResizeObserver',class{constructor(cb){this.cb=cb}observe(){}disconnect(){}});set('Image',class{complete=false});set('localStorage',{getItem(){return null}})
}
function cleanup(old){for(const k of keys){if(old[k])Object.defineProperty(globalThis,k,old[k]);else delete globalThis[k]}}
const players=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'Player '+i,look:{character:'c'+i}}))

test('3D bomb painter builds actual Three geometry, keeps finite matrices and releases painters for multiple sizes',async()=>{
 const old=save();setup();
 try{
  const {createArena3DRenderer}=await import('../arcade/rush-arena-view.mjs');
  for(const [w,h,n,theme] of [[359,299,5,'neon'],[417,218,10,'solar'],[950,450,5,'aurora']]){
   const g=createArena('bomb',players(n),8,3000,63000);g.arenaTheme=theme;const state=publicArena(g,'p0',3000),v=element(w,h),labels=element(w,h);
   const painter=createArena3DRenderer(v,labels,state,'p0',false);
   const corners=[[.35,.35],[10.65,.35],[.35,10.65],[10.65,10.65]];
   state.players.forEach((p,i)=>{[p.x,p.y]=corners[i%4];p.vx=1;p.vy=-1});
   painter.draw(state,new Map(),4000,1000);
   const first=renders.at(-1);
   assert.ok(first.visible>=100);assert.equal(labels.children.length,n);
   for(const p of state.players){const pos=new T.Vector3(p.x,0,p.y).project(first.camera);assert.ok(Math.abs(pos.x)<=1.001&&Math.abs(pos.y)<=1.001)}
   tickArena(g,g.fuseAt);const next=publicArena(g,'p0',g.stepAt);
   painter.draw(next,new Map(),g.stepAt+100,2000);
   painter.destroy();assert.ok(v.children[0].removed)
  }
 }finally{cleanup(old)}
});

test('Canvas bomb painter caches static board and preserves dynamic rendering',async()=>{
 const old=save();setup();
 try{
  const {createArenaCanvasRenderer}=await import('../arcade/rush-arena-view.mjs');
  for(const theme of ['neon','solar','aurora']){
  const g=createArena('bomb',players(5),8,3000,63000);g.arenaTheme=theme;const state=publicArena(g,'p0',3000),v=element(359,299);
  const painter=createArenaCanvasRenderer(v,state,'p0',false),c=v.children[0].getContext('2d');
  painter.draw(state,new Map(),4000,1000);const first=c.stats.fills;
  painter.draw(state,new Map(),4100,1100);const second=c.stats.fills-first;
  assert.ok(first>300);assert.ok(second<first/3,{first,second});assert.ok(c.stats.images>0);
  painter.destroy();assert.ok(v.children[0].removed);}
 }finally{cleanup(old)}
});

test('Canvas arena reserves safe space for corner carrier marker and player label',async()=>{
 const old=save();setup();
 try{
  const {bombCanvasFit}=await import('../arcade/rush-arena-view.mjs');
  for(const [w,h] of [[359,299],[374,363],[417,218],[514,218],[500,158],[960,450]]){
   const {unit,centerY}=bombCanvasFit(w,h,11),r=Math.max(13,unit*.8);
   const top=centerY+(0.7-11)*unit*.62,markerTop=top-r*1.95-Math.max(8,r*.47)*1.16-3.6;
   const bottom=centerY+(21.3-11)*unit*.62+19;
   assert.ok(markerTop>=0,{w,h,markerTop});assert.ok(bottom<=h,{w,h,bottom});
  }
 }finally{cleanup(old)}
});

test('bomb renderer selects high detail on capable PC and bounds low-end pixel cost',async()=>{
 const old=save();setup();
 try{
  const {arenaRenderQuality,createArena3DRenderer}=await import('../arcade/rush-arena-view.mjs');
  const pc=arenaRenderQuality({mode:'bomb',players:5,width:1200,cores:8,memory:8,dpr:3});
  assert.equal(pc.lod,'high');assert.equal(pc.pixelRatio,1.8);assert.equal(pc.powerPreference,'high-performance');
  for(const device of [{cores:2,memory:2,players:5},{cores:8,memory:8,players:10},{cores:8,memory:8,players:5,reduced:true}]){
   const q=arenaRenderQuality({mode:'bomb',width:390,dpr:3,...device});
   assert.equal(q.lod,'low');assert.ok(q.pixelRatio<=1.25);assert.ok(q.canvasRatio<=1.5);assert.equal(q.antialias,false);
  }
  const g=createArena('bomb',players(5),9,3000,63000),state=publicArena(g,'p0',3000),v=element(359,299),labels=element(359,299);
  const p=createArena3DRenderer(v,labels,state,'p0',true);p.draw(state,new Map(),4000,1000);
  const first=renders.at(-1),marker=first.scene.getObjectByName('arena-objective'),scale=marker.scale.toArray();
  p.draw(state,new Map(),4200,2000);assert.deepEqual(marker.scale.toArray(),scale);assert.equal(first.ratio,1.25);
  p.destroy();
 }finally{cleanup(old)}
});

test('royal arenas render three themes on CPU Three and cached Canvas without clipping the crown',async()=>{
 const old=save();setup();
 try{
  const {createArena3DRenderer,createArenaCanvasRenderer,bombCanvasFit}=await import('../arcade/rush-arena-view.mjs');
  for(const [w,h,n,theme] of [[359,270,6,'palace'],[414,190,10,'garden'],[950,445,6,'moon']]){
   const g=createArena('crown',players(n),9,3000,93000);g.arenaTheme=theme;
   const state=publicArena(g,'p0',3000),v=element(w,h),labels=element(w,h);
   const p=createArena3DRenderer(v,labels,state,'p0',false);state.players.forEach((q,i)=>{q.x=i%2?.35:10.65;q.y=i%3?.35:10.65;q.vx=1;q.vy=-1});
   p.draw(state,new Map(),4000,1000);const shot=renders.at(-1);
   assert.equal(shot.instances,121);assert.ok(shot.visible>=60);assert.equal(shot.scene.name,'arena-crown-'+theme);
   for(const q of state.players){for(const height of [0,1.28,1.87]){const point=new T.Vector3(q.x,height,q.y).project(shot.camera);assert.ok(Math.abs(point.x)<1&&Math.abs(point.y)<1,{theme,height,x:point.x,y:point.y})}}
   p.destroy();
   const c=element(w,h),flat=createArenaCanvasRenderer(c,state,'p0',false),ctx=c.children[0].getContext('2d');
   flat.draw(state,new Map(),4000,1000);const first=ctx.stats.fills;flat.draw(state,new Map(),4100,1100);
   assert.ok(first>300&&ctx.stats.fills-first<first/3);flat.destroy();
   const {unit,centerY}=bombCanvasFit(w,h,11),r=Math.max(13,unit*.8);const top=centerY+(0.7-11)*unit*.62;
   assert.ok(top-r*2.99>=-1,{w,h,top,r});
  }
 }finally{cleanup(old)}
});

test('crown reach ring shows authoritative shield range only when relevant',async()=>{
 const old=save();setup();
 try{
  const {createArena3DRenderer}=await import('../arcade/rush-arena-view.mjs');
  const g=createArena('crown',players(3),8,3000,93000),state=publicArena(g,'p0',3000),v=element(),labels=element(),p=createArena3DRenderer(v,labels,state,'p0',false);
  const h=state.players.find(x=>x.id===state.holder),self=state.players.find(x=>x.id==='p0');
  state.holder=state.players.find(x=>x.id!=='p0').id;const king=state.players.find(x=>x.id===state.holder);
  self.x=5;self.y=5;king.x=6.4;king.y=5;state.transferAt=5500;
  p.draw(state,new Map(),5000,1000);const ring=renders.at(-1).scene.getObjectByName('crown-reach');
  assert.equal(ring.visible,true);const protectedColor=ring.material.color.getHex();
  p.draw(state,new Map(),5600,1100);assert.notEqual(ring.material.color.getHex(),protectedColor);
  self.x=1;self.y=1;p.draw(state,new Map(),5700,1200);assert.equal(ring.visible,false);p.destroy();
 }finally{cleanup(old)}
});

test('royal coronation puts the marker on highest scorer, not the last holder; ties omit the single marker',async()=>{
 const old=save();setup();
 try{
  const {createArena3DRenderer}=await import('../arcade/rush-arena-view.mjs');
  const {crownCeremony}=await import('../arcade/rush-arena.mjs');
  const g=createArena('crown',players(3),8,3000,93000),state=publicArena(g,'p0',3000),v=element(),labels=element();
  const p=createArena3DRenderer(v,labels,state,'p0',false);
  state.holder='p1';state.finished=true;state.finishedAt=93000;state.winners=['p0'];state.players[0].score=400;state.players[1].score=300;
  state.players[0].x=2;state.players[0].y=3;state.players[1].x=8;state.players[1].y=9;
  assert.deepEqual(crownCeremony(state),{winners:['p0'],names:['Player 0'],sole:'p0',tie:false,score:400});
  p.draw(state,new Map(),93020,1000);const marker=renders.at(-1).scene.getObjectByName('arena-objective');
  assert.equal(marker.visible,true);assert.equal(marker.position.x,2);assert.equal(marker.position.z,3);
  state.winners=['p0','p1'];state.players[1].score=400;p.draw(state,new Map(),93030,1100);assert.equal(marker.visible,false);assert.equal(crownCeremony(state).tie,true);
  state.players[1].left=state.players[2].left=true;assert.equal(crownCeremony(state),null);
  p.destroy();
 }finally{cleanup(old)}
});

test('crown labels prioritize the current player and carrier without overlap at phone edges or in crowds',async()=>{
 const {placeCrownLabels}=await import('../arcade/rush-arena-view.mjs');
 for(const [W,H] of [[359,286],[417,247],[950,440]]){
  for(const x of [0,W/2,W]){
   const input=Array.from({length:10},(_,i)=>({id:i,x,y:H/2,width:i===1?80:40,priority:i===0?2:i===1?1:0}));
   const placed=placeCrownLabels(input,W,H,19);assert.ok(placed.some(q=>q.id===0)&&placed.some(q=>q.id===1));
   for(const q of placed){assert.ok(q.x-q.width/2>=1&&q.x+q.width/2<=W-1&&q.y>=0&&q.y+19<=H)}
   for(let i=0;i<placed.length;i++)for(let j=i+1;j<placed.length;j++)assert.ok(Math.abs(placed[i].x-placed[j].x)>=(placed[i].width+placed[j].width)/2||Math.abs(placed[i].y-placed[j].y)>=19);
  }
 }
});

test('royal coach distinguishes shield, reach, first place and impossible chase without misleading player',async()=>{
 const {crownCoachTip}=await import('../arcade/rush-arena-view.mjs');
 const b={started:true,ended:false,holding:false,gap:40,remaining:15000,inReach:false,recapture:0,guard:0,near:true,name:'Rival'};
 assert.match(crownCoachTip({...b,guard:1.4}),/escudo termina en 2 s/);
 assert.match(crownCoachTip({...b,inReach:true}),/Pulsa Robar/);
 assert.match(crownCoachTip({...b,recapture:1.4}),/volver a robar en 2 s/);
 assert.match(crownCoachTip({...b,holding:true,gap:0}),/corres más rápido/);
 assert.match(crownCoachTip({...b,remaining:1500}),/subir puestos/);
 assert.match(crownCoachTip({...b,holding:true,remaining:1500}),/sube de puesto/);
});

test('floor renderer uses dynamic instanced platform batches, safe full view and useful close-camera/landing preview',async()=>{
 const old=save();setup();
 try{
  const {createArena3DRenderer}=await import('../arcade/rush-arena-view.mjs');
  for(const [w,h,n,theme] of [[359,260,6,'glacier'],[417,247,10,'lava'],[950,445,6,'galaxy']]){
   const g=createArena('floor',players(n),13,3000,63000,false,{theme}),state=publicArena(g,'p0',3000),v=element(w,h),labels=element(w,h);
   const painter=createArena3DRenderer(v,labels,state,'p0',false);const size=g.size;
   painter.draw(state,new Map(),4000,1000);
   let shot=renders.at(-1);assert.equal(shot.instances,size*size);assert.equal(shot.scene.name,'arena-floor-'+theme);
   const full=shot.camera.top;
   for(const [x,z] of [[.35,.35],[size-.35,.35],[.35,size-.35],[size-.35,size-.35]])for(const y of [0,1.7]){
     const p=new T.Vector3(x,y,z).project(shot.camera);assert.ok(Math.abs(p.x)<=1&&Math.abs(p.y)<=1,{w,h,x,z,y,px:p.x,py:p.y})
   }
   state.tiles[0]=-1;state.tiles[1]=4099;state.tiles[2]=5100;
   painter.setLanding({x:3.4,y:4.5,tile:'hole'});painter.draw(state,new Map(),4000,1100);
   const marker=renders.at(-1).scene.getObjectByName('floor-landing-preview');assert.ok(marker.visible);assert.equal(marker.material.color.getHex(),new T.Color('#ff655f').getHex());
   const red=renders.at(-1).scene.getObjectByName('floor-tile-batch-4');assert.ok(red.count>=1);
   painter.draw(state,new Map(),4600,1700);shot=renders.at(-1);assert.equal(shot.instances,size*size-1);
   painter.setLanding({x:4.5,y:5.5,tile:'solid'});painter.setCameraMode('follow');painter.setFocus('p1');painter.draw(state,new Map([['p1',{x:2,y:2}]]),4700,1800);
   assert.ok(renders.at(-1).camera.top<full);assert.equal(marker.material.color.getHex(),new T.Color('#72ffbd').getHex());
   painter.setCameraMode('full');painter.draw(state,new Map(),4800,1900);assert.equal(renders.at(-1).camera.top,full);
   painter.destroy();
  }
 }finally{cleanup(old)}
});
test('floor Canvas fallback displays three dynamic themes and transitions falling tiles safely',async()=>{
 const old=save();setup();
 try{
  const {createArenaCanvasRenderer}=await import('../arcade/rush-arena-view.mjs');
  for(const theme of ['glacier','lava','galaxy']){
   const g=createArena('floor',players(6),13,3000,63000,false,{theme}),state=publicArena(g,'p0',3000),v=element(359,260);
   const painter=createArenaCanvasRenderer(v,state,'p0',false),ctx=v.children[0].getContext('2d');
   state.tiles[0]=-1;state.tiles[1]=4500;
   painter.setLanding({x:2.5,y:4.5,tile:'solid'});painter.draw(state,new Map(),4000,1000);const first=ctx.stats.fills;
   painter.draw(state,new Map(),4600,1700);assert.ok(ctx.stats.fills>first);
   painter.setCameraMode('follow');painter.setFocus('p1');painter.draw(state,new Map([['p1',{x:2,y:2}]]),4700,1800);
   painter.setCameraMode('full');painter.draw(state,new Map(),4800,1900);painter.destroy();
  }
 }finally{cleanup(old)}
});
test('floor Canvas world-space tile cache survives camera motion and only repaints tile-category transitions',async()=>{
 const old=save();setup();
 try{
  const {createArenaCanvasRenderer,arenaRenderQuality}=await import('../arcade/rush-arena-view.mjs');
  const g=createArena('floor',players(10),12,3000,63000,false,{theme:'lava'}),state=publicArena(g,'p0',3000),v=element(359,280);
  const p=createArenaCanvasRenderer(v,state,'p0',false);p.setCameraMode('follow');
  p.draw(state,new Map([['p0',{x:3,y:3}]]),4000,1000);const cache=counts.at(-1),first=cache.fills;
  assert.ok(first>900,{first});
  p.draw(state,new Map([['p0',{x:6,y:3}]]),4100,1100);assert.equal(cache.fills,first,'camera pan must not repaint all tiles');
  state.tiles[0]=4600;p.draw(state,new Map([['p0',{x:6.2,y:3}]]),4200,1200);assert.ok(cache.fills>first);
  const low=arenaRenderQuality({mode:'floor',players:10,width:390,cores:2,memory:2,dpr:3});
  assert.equal(low.lod,'low');assert.ok(low.pixelRatio<=1.25&&low.canvasRatio<=1.5);
  p.destroy();
 }finally{cleanup(old)}
});
test('floor coach gives time and landing corrections before a fall, without claiming safe landings',async()=>{
 const {floorCoachTip}=await import('../arcade/rush-arena-view.mjs'),base={started:true,ended:false,watching:false,jumping:false,under:'solid',tileLeft:1.2,landing:'solid',remaining:4000};
 assert.match(floorCoachTip({...base,under:'danger',tileLeft:.43}),/0.4 s/);
 assert.match(floorCoachTip({...base,jumping:true,landing:'hole'}),/Corrige/);
 assert.match(floorCoachTip({...base,watching:true}),/Sigue la final/);
 assert.match(floorCoachTip({...base,landing:'hole'}),/Destino rojo/);
});
