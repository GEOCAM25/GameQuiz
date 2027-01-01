// Transparent two-pose sprite sheets from GameQuiz's actual 40 avatar meshes.
// Uses the existing software renderer, not a browser or external assets.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import vm from 'node:vm';
import {CHARACTERS} from '../arcade/characters.mjs';
import {createAvatarFactory} from '../arcade/avatar-model.mjs';
import {stage} from '../arcade/world.mjs';
const scope={console:{warn(){},log(){}}};vm.runInNewContext(readFileSync('js/vendor/three.min.js','utf8'),scope);
const T=scope.THREE;globalThis.window={THREE:T};globalThis.devicePixelRatio=1;
const size=160,dir=process.argv[2]||'tools/cross-runners-render';
mkdirSync(dir,{recursive:true});
for(const c of CHARACTERS){
 const canvas={style:{},clientWidth:size,clientHeight:size,getContext:type=>type==='2d'?ctx:null};
 const ctx={canvas,createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(){}};
 const w=stage(canvas,'#fff',true),factory=createAvatarFactory(T,{lod:'high',merge:false}),avatar=factory.build({character:c.id,color:c.color,outfit:'Deportista',accessory:'none'},{lod:'high'});w.scene.add(avatar.root);
 const parts=[avatar.body,avatar.head,...avatar.arms,...avatar.legs],rest=parts.map(p=>p.rotation.clone());
 function pose(hop){parts.forEach((p,i)=>p.rotation.copy(rest[i]));if(hop){avatar.body.rotation.x-=.10;avatar.head.rotation.x-=.07;avatar.arms.forEach((a,i)=>{const side=i<avatar.arms.length/2?-1:1;a.rotation.z+=side*.63;a.rotation.x-=.28});avatar.legs.forEach((l,i)=>{l.rotation.x+=(i<avatar.legs.length/2?-.48:.48);l.rotation.z+=(i<avatar.legs.length/2?-.08:.08)})}avatar.root.updateMatrixWorld(true)}
 pose(false);const bounds=new T.Box3().setFromObject(avatar.root);pose(true);bounds.union(new T.Box3().setFromObject(avatar.root));const center=bounds.getCenter(new T.Vector3()),camera=w.camera;
 camera.position.copy(center).add(new T.Vector3(1.25,2.8,6.15));camera.lookAt(center);camera.updateMatrixWorld();
 const point=new T.Vector3();let maxX=0,maxY=0;
 for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){point.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);maxX=Math.max(maxX,Math.abs(point.x));maxY=Math.max(maxY,Math.abs(point.y))}
 const zoom=Math.max(maxX,maxY)*1.06;camera.left=-zoom;camera.right=zoom;camera.top=zoom;camera.bottom=-zoom;camera.updateProjectionMatrix();
 for(let hop=0;hop<2;hop++){pose(!!hop);w.draw();writeFileSync(dir+'/'+c.id+'-'+hop+'.rgba',ctx.frame.data)}
 factory.dispose();w.destroy();
}
console.log('40 avatars, 80 rendered poses from original meshes');
