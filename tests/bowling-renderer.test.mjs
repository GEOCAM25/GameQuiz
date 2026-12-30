import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {modernBowlSettings,modernBowlLane,simulateModernBowl} from '../arcade/bowling-modern.mjs'
const ctx=vm.createContext({console:{warn(){},log(){}},performance})
vm.runInContext(fs.readFileSync('js/vendor/three.min.js','utf8'),ctx)
const T=ctx.THREE
test('Bowling 3D meshes, all three cameras and themes remain finite at four aspect ratios and release renderer',async()=>{
 const saved=Object.fromEntries(['window','navigator','document','devicePixelRatio'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),rendered=[]
 let destroyed=0
 class Renderer{setPixelRatio(v){this.ratio=v}setSize(){}render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);assert.ok(camera.matrixWorld.elements.every(Number.isFinite));let count=0;scene.traverseVisible(n=>{if(n.isMesh){count++;assert.ok(n.matrixWorld.elements.every(Number.isFinite));assert.ok(n.geometry.attributes.position.count>0)}});assert.ok(count>25);rendered.push({ratio:this.ratio,count,aspect:camera.aspect||1})}dispose(){destroyed++}}
 const set=(k,v)=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:v})
 try{set('window',{THREE:{...T,WebGLRenderer:Renderer}});set('devicePixelRatio',2);set('navigator',{deviceMemory:4});set('document',{addEventListener(){},createElement(){return {style:{},getContext(){return null}}}})
  const {bowlScene}=await import('../arcade/bowling-view.mjs'),controls={x:8,angle:0,power:.85,spin:.1}
  for(const theme of ['club','ocean','neon']){const cfg=modernBowlSettings({bowlingTheme:theme,bowlingBumpers:true}),l=modernBowlLane(0,3,cfg),shot=simulateModernBowl(1023,controls,cfg),canvas={width:320,height:568,clientWidth:320,clientHeight:568,style:{},getContext(){return {}}},scene=bowlScene(canvas,cfg);assert.ok(scene.webgl)
   for(const [w,h] of [[320,568],[375,667],[390,740],[740,390]]){canvas.clientWidth=w;canvas.clientHeight=h;for(const mode of ['lane','top','pins']){scene.mode(mode);scene.draw(l,0,controls,true,false,1023);scene.draw({...l,shot:{...shot,at:0,readyAt:shot.duration}},shot.duration*.75,controls,false,false,1023)}}
   scene.destroy()
  }
  assert.equal(destroyed,3);assert.equal(rendered.length,72);assert.ok(rendered.every(r=>r.ratio<1.6))
 }finally{for(const [k,d] of Object.entries(saved)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}}
})
