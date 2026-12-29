import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {CHARACTERS, OUTFITS} from '../arcade/characters.mjs';
import {createAvatarFactory} from '../arcade/avatar-model.mjs';

const ctx={console:{warn(){},log(){}}};vm.createContext(ctx);
vm.runInContext(readFileSync(new URL('../js/vendor/three.min.js',import.meta.url),'utf8'),ctx);
const T=ctx.THREE;

test('expressive eyes are layered mesh geometry, with frontal catchlights visible at each LOD',()=>{
 const factory=createAvatarFactory(T);
 for(const lod of ['high','low']){
   let visible=0,total=0;
   for(const character of CHARACTERS){
     const model=factory.build({character:character.id},{lod});
     model.root.updateMatrixWorld(true);
     const lights=[];model.head.traverse(m=>{if(m.isMesh&&m.material.color.getHex()===0xfffaf5&&Math.max(m.scale.x,m.scale.y)<.07)lights.push(m)});
     // The robot has its own light-up LED eyes, not conventional pupils.
     if(character.species==='robot')continue;
     assert.ok(lights.length>0,character.name+' missing catchlight');
     for(const light of lights){
       const target=light.getWorldPosition(new T.Vector3());
       const ray=new T.Raycaster(new T.Vector3(target.x,target.y,target.z+5),new T.Vector3(0,0,-1));
       if(ray.intersectObjects(model.head.children,true)[0]?.object===light)visible++;
       total++;
     }
   }
   assert.ok(visible/total>.95,lod+' '+visible+'/'+total+' visible frontal catchlights');
 }
 factory.dispose();
});

test('outfits are distinct actual geometry without changing the character or exposing loose limb pivots',()=>{
 const factory=createAvatarFactory(T);
 for(const id of ['c0','c5','c10','c19','c22']){
   const signatures=new Set();
   for(const outfit of OUTFITS){
     const model=factory.build({character:id,outfit});
     assert.equal(model.character.id,id);
     const pieces=[];
     model.body.traverse(o=>{if(o.isMesh)pieces.push([o.geometry.type,o.material.color.getHex(),...o.position.toArray(),...o.scale.toArray()].join(','))});
     signatures.add(pieces.join('|'));
     for(const limb of [...model.arms,...model.legs])assert.equal(limb.parent,model.body);
   }
   assert.equal(signatures.size,6,id+' outfit variety');
 }
 factory.dispose();
});
