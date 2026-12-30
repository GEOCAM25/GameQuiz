import test from 'node:test';import assert from 'node:assert/strict'
import {retroCreate,retroStep,retroTurn} from '../arcade/snake-retro-core.mjs'
import {retroRenderer} from '../arcade/snake-retro-art.mjs'
test('retro renderer works without roundRect and caches static board across frames; long snake coordinates remain finite',()=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'document'),calls=[];
 const makeContext=()=>new Proxy({clearRect(){calls.push('clear')},drawImage(){calls.push('blit')},fillRect(...a){assert.ok(a.every(Number.isFinite));calls.push('grid')}},{get(o,k){if(k in o)return o[k];if(k==='roundRect')return undefined;return (...a)=>{assert.ok(a.every(x=>typeof x!=='number'||Number.isFinite(x)));calls.push(String(k))}},set(o,k,v){o[k]=v;return true}});
 const makeCanvas=()=>({width:720,height:480,getContext(){return makeContext()}});
 Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:makeCanvas}});
 try{
  const draw=retroRenderer(makeCanvas()),s=retroCreate('wrap','normal',5);
  let head=3; s.body=[3,2,1,0];s.dir=1
  for(let i=4;i<24;i++){s.food.cell=i;retroStep(s);head=i}
  retroTurn(s,2);s.food.cell=head+24;retroStep(s);
  for(const theme of ['lcd','neon','candy']){
    draw.draw(s,{theme});const before=calls.filter(x=>x==='grid').length;draw.draw(s,{theme,fraction:.5,previous:[...s.body]});
    assert.equal(calls.filter(x=>x==='grid').length,before,'static tiles cached between animation frames');
  }
  const wrap=retroCreate('wrap');wrap.body=[23,22,21,20];wrap.dir=1;wrap.food={cell:100,kind:'ice'};const oldBody=[...wrap.body];retroStep(wrap);draw.draw(wrap,{theme:'neon',fraction:.5,previous:oldBody});draw.draw(wrap,{theme:'neon',fraction:.5,previous:oldBody,reduced:true});
  const maze=retroCreate('maze');maze.warning=[0,383];maze.food.kind='gold';draw.draw(maze,{theme:'candy'});assert.ok(calls.includes('strokeRect'));assert.ok(calls.includes('blit'));
 }finally{if(old)Object.defineProperty(globalThis,'document',old);else delete globalThis.document}
})

test('all four palettes retain at least 3:1 direct contrast for gameplay objects against both tiles',async()=>{
 const {retroPalette}=await import('../arcade/snake-retro-art.mjs');
 const luminance=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
 const contrast=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
 for(const [theme,light]of [['lcd',false],['lcd',true],['neon',false],['candy',false]]){const p=retroPalette(theme,light);for(const k of ['head','body','fruit','gold','star','ice','wall','warning'])for(const bg of ['bg','grid'])assert.ok(contrast(p[k],p[bg])>=3,theme+' '+k+' vs '+bg)}
})
