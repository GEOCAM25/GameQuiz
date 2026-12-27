import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {CHARACTERS,COLORS,OUTFITS,avatarPortrait,sanitizeLook,reserveLook} from '../arcade/characters.mjs';
import {createAvatarFactory} from '../arcade/avatar-model.mjs';
const ctx={console:{warn(){},log(){}}};vm.createContext(ctx);
vm.runInContext(readFileSync(new URL('../js/vendor/three.min.js',import.meta.url),'utf8'),ctx);
const T=ctx.THREE;
test('40 persistent avatar IDs, distinct original portraits, unchanged uniqueness rules',()=>{
 const images=new Set(),ids=new Set(),participants=[];
 for(const [i,c] of CHARACTERS.entries()){
   assert.equal(c.id,'c'+i);assert.equal(sanitizeLook({character:c.id}).character,c.id);
   assert.ok(c.species&&c.base&&c.mark&&c.cream)
   const img=avatarPortrait({character:c.id,color:COLORS[0]})
   assert.match(img,/^data:image\/svg\+xml,/);assert.match(decodeURIComponent(img),/<svg /);
   images.add(img);ids.add(c.id)
   const look=reserveLook(participants,{character:'c0'});participants.push({look});assert.equal(look.character,c.id)
 }
 assert.equal(images.size,40);assert.equal(ids.size,40)
 assert.notEqual(avatarPortrait({character:'c0',accessory:'crown'}),avatarPortrait({character:'c0'}))
})
test('40 avatar models at both LODs have identifiable geometry, actual poseable limbs and sane bounds',()=>{
 const factory=createAvatarFactory(T),signatures=new Set()
 for(const lod of ['high','low'])for(const [i,c] of CHARACTERS.entries()){
   const model=factory.build({character:c.id,color:COLORS[0],outfit:OUTFITS[0]},{lod})
   assert.ok(model.root.isGroup&&model.body.isGroup&&model.head.isGroup)
   const pieces=[];let vertices=0
   model.root.traverse(o=>{if(o.isMesh){
     assert.ok(o.geometry.attributes.position.count>0)
     assert.ok(Number.isFinite(o.position.x)&&Number.isFinite(o.scale.x))
     vertices+=o.geometry.attributes.position.count
     pieces.push(o.geometry.type+':'+[o.position.x,o.position.y,o.position.z,o.scale.x,o.scale.y,o.scale.z].map(v=>v.toFixed(2)).join(',')+':'+o.material.color.getHex())
   }})
   if(lod==='high')signatures.add(pieces.join('|'))
   assert.ok(pieces.length>=8&&pieces.length<90,c.name)
   assert.ok(vertices<14000,c.name+' '+vertices)
   // Confirms valid shared pivot hierarchy and bounded playable body.
   const bounds=new T.Box3().setFromObject(model.root)
   assert.ok(bounds.min.y>-.12&&bounds.max.y<2.65,c.name+' '+bounds.min.y+' '+bounds.max.y)
   assert.ok(bounds.max.x-bounds.min.x<2.2,c.name)
   model.arms.forEach(a=>a.rotation.z=.4);model.feet.forEach(a=>a.rotation.x=.3)
   assert.ok(model.feet.every(a=>a.parent===model.body))
 }
 assert.equal(signatures.size,40)
 factory.dispose()
})
test('30 participants in batched WebGL lobby: bounded draw calls, shared factory, cleanup',()=>{
 const factory=createAvatarFactory(T,{lod:'low',merge:true}),scene=new T.Scene()
 let batches=0,vertices=0
 const models=CHARACTERS.slice(0,30).map((c,i)=>factory.build({character:c.id,color:COLORS[i%COLORS.length],outfit:OUTFITS[i%OUTFITS.length],accessory:['none','glasses','crown','headphones'][i%4]}))
 for(const [i,model] of models.entries()){
   model.root.position.set((i%6)*2.1,0,Math.floor(i/6)*2.2);scene.add(model.root)
   model.root.traverse(o=>{if(o.isMesh){batches++;vertices+=o.geometry.attributes.position.count}})
 }
 assert.ok(batches<230,'drawcalls '+batches)
 assert.ok(vertices<550000,'vertices '+vertices)
 for(const model of models){model.dispose();scene.remove(model.root)}
 factory.dispose()
 assert.equal(scene.children.length,0)
})
