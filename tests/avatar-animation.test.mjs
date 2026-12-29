import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {CHARACTERS} from '../arcade/characters.mjs'
import {createAvatarFactory} from '../arcade/avatar-model.mjs'
import {AVATAR_EMOTES,AVATAR_EMOTE_MS,avatarPose,createAvatarAnimator} from '../arcade/avatar-animation.mjs'
const ctx={console:{warn(){},log(){}}};vm.createContext(ctx)
vm.runInContext(readFileSync(new URL('../js/vendor/three.min.js',import.meta.url),'utf8'),ctx)
const T=ctx.THREE
test('all fourteen emotes are distinct, deterministic, and actually move',()=>{
 const poses=AVATAR_EMOTES.map(kind=>{
   const samples=[400,850,1200,1900,2600,3200].map(t=>avatarPose(4,t,kind))
   assert.ok(new Set(samples.map(JSON.stringify)).size>1)
   assert.deepEqual(avatarPose(4,850,kind),avatarPose(4,850,kind))
   for(const p of samples)for(const v of Object.values(p).flat(Infinity))assert.ok(Number.isFinite(v))
   assert.deepEqual(avatarPose(4,AVATAR_EMOTE_MS,kind),avatarPose(4,Infinity,null))
   return JSON.stringify(samples)
 })
 assert.equal(new Set(poses).size,AVATAR_EMOTES.length)
 assert.equal(AVATAR_EMOTES.length,14)
})
test('reduced-motion emotes use static key poses without jumps or root displacement',()=>{
 for(const kind of AVATAR_EMOTES){
   const p=avatarPose(0,600,kind,{reduced:true})
   assert.deepEqual(p,avatarPose(8,3100,kind,{reduced:true}))
   assert.deepEqual(p.body,[0,0,0]);assert.deepEqual(p.scale,[1,1,1])
   assert.ok(p.rotate.every(v=>Math.abs(v)<=1))
 }
 const idle=avatarPose(1,Infinity,null,{reduced:true})
 assert.deepEqual(idle,avatarPose(12,Infinity,null,{reduced:true}))
})
test('all 40 actual Three avatar rigs remain finite and restore every original transform',()=>{
 const factory=createAvatarFactory(T,{merge:true})
 for(const c of CHARACTERS){
   const o=factory.build({character:c.id},{lod:'low'})
   const joints=[o.body,o.head,...o.arms,...o.legs]
   const read=()=>joints.map(j=>[...j.position.toArray(),...j.rotation.toArray().slice(0,3),...j.scale.toArray()])
   const rest=read()
   const animate=createAvatarAnimator(o,{reduced:true})
   const dynamic=createAvatarAnimator(o)
   dynamic(8,AVATAR_EMOTE_MS,null);const idle=read();animate(8,AVATAR_EMOTE_MS,null)
   for(const kind of AVATAR_EMOTES){
     animate(8,1400,kind)
     o.root.updateMatrixWorld(true)
     const box=new T.Box3().setFromObject(o.root)
     assert.ok(!box.isEmpty()&&[...box.min.toArray(),...box.max.toArray()].every(Number.isFinite),c.id+':'+kind)
     assert.ok(box.max.y-box.min.y<4)
     animate(8,AVATAR_EMOTE_MS,kind)
     assert.deepEqual(read(),rest,c.id+':'+kind)
     for(const age of [350,850,1550,2600,3900]){
       dynamic(8,age,kind)
       const b=new T.Box3().setFromObject(o.root)
       assert.ok(!b.isEmpty()&&[...b.min.toArray(),...b.max.toArray()].every(Number.isFinite),c.id+':'+kind+':'+age)
       assert.ok(b.max.y-b.min.y<4)
     }
     dynamic(8,AVATAR_EMOTE_MS,kind)
     assert.deepEqual(read(),idle,c.id+':'+kind+':dynamic recovery')
     animate(8,AVATAR_EMOTE_MS,null)
   }
   o.dispose()
 }
 factory.dispose()
})
test('stage centers and frames profile, accepts preview emotes, updates room and falls back to generated portraits',async()=>{
 const {createCharacterStage}=await import('../arcade/character-stage.mjs')
 class Node {
   constructor(){this.children=[];this.style={};this.clientWidth=350;this.clientHeight=250;this.attrs={};this.classList=new Set();this.classList.contains=this.classList.has}
   setAttribute(k,v){this.attrs[k]=v}
   appendChild(o){o.parent=this;this.children.push(o)}
   append(...os){for(const o of os)this.appendChild(o)}
   remove(){if(this.parent)this.parent.children=this.parent.children.filter(o=>o!==this)}
   set innerHTML(v){this.children=[]}
   animate(keyframes,options){this.animation={keyframes,options}}
 }
 const original={window:global.window,document:global.document,requestAnimationFrame:global.requestAnimationFrame,cancelAnimationFrame:global.cancelAnimationFrame}
 let next,scene,camera,t=10000
 class Renderer {
   domElement=new Node()
   setPixelRatio(){}setSize(){}dispose(){}
   render(s,c){scene=s;camera=c}
 }
 global.window={THREE:{...T,WebGLRenderer:Renderer},devicePixelRatio:2,addEventListener(){},removeEventListener(){}}
 global.document={createElement:()=>new Node(),hidden:false}
 global.requestAnimationFrame=fn=>{next=fn;return 1};global.cancelAnimationFrame=()=>{}
 try{
   const p={id:'preview',name:'Zorro',look:{character:'c0'}}
   const container=new Node();container.classList.add('profile-stage')
   const stage=createCharacterStage(container,[p],{now:()=>t})
   next(50)
   const avatar=scene.children.find(x=>x.isGroup)
   assert.ok(avatar&&avatar.position.x===0)
   const box=new T.Box3().setFromObject(avatar)
   const projected=[new T.Vector3(0,box.max.y,0),new T.Vector3(0,box.min.y,0)].map(v=>v.project(camera))
   assert.ok((projected[0].y-projected[1].y)/2>.57)
   assert.ok(projected.every(v=>Math.abs(v.y)<1))
   assert.ok(Number.parseFloat(container.children[1].children[0].style.top)<=89)
   assert.equal(stage.playEmote('preview','unknown'),false)
   assert.equal(stage.playEmote('missing','dance'),false)
   assert.equal(stage.playEmote('preview','cheer'),true)
   t+=850;next(120)
   assert.ok(avatar.children[0].position.y>0)
   stage.destroy()
   const lobby=new Node(),lobbyStage=createCharacterStage(lobby,[p,{...p,id:'player2'}],{now:()=>t})
   next(180)
   assert.equal(scene.children.filter(x=>x.isGroup).length,2)
   lobbyStage.update([p]);next(250)
   assert.equal(scene.children.find(x=>x.isGroup).position.x,0)
   lobbyStage.destroy()
   global.window.THREE=null
   const fallback=createCharacterStage(container,[p],{now:()=>t})
   const pic=container.children[0].children[0].children[0]
   assert.match(pic.src,/avatars\/c0.webp$/)
   assert.equal(fallback.playEmote('preview','shuffle'),true)
   assert.match(pic.animation.keyframes[0].transform,/translateX/)
   fallback.destroy()
 }finally{Object.assign(global,original)}
})

test('eyes blink together and tail/wings articulate without touching skeleton rest positions',()=>{
 const f=createAvatarFactory(T,{merge:true})
 for(const id of ['c0','c9','c13','c24']){
  const o=f.build({character:id},{lod:'high'}),animate=createAvatarAnimator(o);
  assert.ok(o.eyes.length>0);animate(.15,Infinity,null);assert.ok(o.eyes.every(e=>e.scale.y<.1))
  animate(1,Infinity,null);assert.ok(o.eyes.every(e=>e.scale.y===1))
  if(id!=='c9'){assert.ok(o.extra.length);const a=o.extra.map(e=>e.joint.rotation[e.axis]);animate(1.4,Infinity,null);assert.notDeepEqual(o.extra.map(e=>e.joint.rotation[e.axis]),a)}
  const reduced=createAvatarAnimator(o,{reduced:true});reduced(1,Infinity,null);assert.ok(o.eyes.every(e=>e.scale.y===1))
  o.dispose();
 }
 f.dispose()
})
