// Reproducible 3D portraits from the same avatar mesh and software stage as games.
// Writes raw RGBA for the companion local image encoder; no network or UI automation.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import vm from 'node:vm'
import {CHARACTERS} from '../arcade/characters.mjs'
import {createAvatarFactory} from '../arcade/avatar-model.mjs'
import {stage} from '../arcade/world.mjs'
const scope={console:{warn(){},log(){}}};vm.runInNewContext(readFileSync('js/vendor/three.min.js','utf8'),scope);
const T=scope.THREE;globalThis.window={THREE:T};globalThis.devicePixelRatio=1;
const size=192,dir=process.argv[2]||'tools/avatar-render';mkdirSync(dir,{recursive:true});
for(const c of CHARACTERS){
 const canvas={style:{},clientWidth:size,clientHeight:size,getContext:type=>type==='2d'?ctx:null};
 const ctx={canvas,createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(){}};
 const w=stage(canvas,'#fff',true),factory=createAvatarFactory(T,{lod:'high',merge:false});const avatar=factory.build({character:c.id,color:c.color,outfit:'Deportista',accessory:'none'},{lod:'high'});w.scene.add(avatar.root);
 const bounds=new T.Box3().setFromObject(avatar.root),center=bounds.getCenter(new T.Vector3());
 const camera=w.camera;camera.position.copy(center).add(new T.Vector3(1.2,0.65,6));camera.lookAt(center);camera.updateMatrixWorld();
 const p=new T.Vector3();let maxX=0,maxY=0;
 for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){p.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);maxX=Math.max(maxX,Math.abs(p.x));maxY=Math.max(maxY,Math.abs(p.y))}
 const zoom=Math.max(maxX,maxY)*1.1;camera.left=-zoom;camera.right=zoom;camera.top=zoom;camera.bottom=-zoom;camera.updateProjectionMatrix();
 w.draw();writeFileSync(dir+'/'+c.id+'.rgba',ctx.frame.data);factory.dispose();w.destroy();
}
console.log('40 portraits rendered from actual 3D geometry')
