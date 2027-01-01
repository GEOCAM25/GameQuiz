// 40 full-body sprites rendered from GameQuiz's original 3D avatar factory.
// Their two poses reflect authoritative hop state; the sprite is visual only.
import {characterFor,sanitizeLook} from './characters.mjs';
export const CROSS_RUNNER_CELL=128;
export function crossRunnerURL(look){return new URL('./media/cross-runners/'+characterFor(sanitizeLook(look)).id+'.webp',import.meta.url).href}
export function crossRunnerBank(makeImage=()=>new Image()){
 const images=new Map();
 function load(look){const key=characterFor(sanitizeLook(look)).id;if(!images.has(key)){try{const im=makeImage();im.src=crossRunnerURL(look);images.set(key,im)}catch{return null}}return images.get(key)}
 function draw(ctx,look,x,footY,hop=false,local=false){
  const image=load(look);if(!image?.complete||!image.naturalWidth||!image.naturalHeight||image.naturalWidth!==CROSS_RUNNER_CELL*2||image.naturalHeight!==CROSS_RUNNER_CELL)return false;
  const size=local?72:64;
  ctx.drawImage(image,hop?CROSS_RUNNER_CELL:0,0,CROSS_RUNNER_CELL,CROSS_RUNNER_CELL,x-size/2,footY-size,size,size);
  return true
 }
 return {load,draw,clear(){images.clear()}}
}
