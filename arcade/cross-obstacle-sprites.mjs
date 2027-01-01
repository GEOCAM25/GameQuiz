// Original Blender-rendered obstacles. Geometry and hit tests remain authoritative
// in cross-modern; the paint function never changes collision bounds.
import {CROSS_OBSTACLE_LABELS} from './cross-obstacle-art.mjs';
export const CROSS_SPRITE_KINDS=Object.freeze(['car','taxi','bus','truck','motorbike','van','tractor','log','raft','ferry','turtle','lily','pontoon']);
const known=new Set(CROSS_SPRITE_KINDS);
export const crossSpriteURL=kind=>known.has(kind)?new URL('./media/cross3d-'+kind+'.webp',import.meta.url).href:null;
export function crossSpriteLayout(kind,w){const river=['log','raft','ferry','turtle','lily','pontoon'].includes(kind);const h=river?51:kind==='motorbike'?39:kind==='bus'||kind==='truck'||kind==='tractor'?53:47;return {river,w:Math.max(4,w-4),height:h,top:-h/2-5,labelY:27,label: CROSS_OBSTACLE_LABELS[kind]||''}}
export function crossSpriteBank(makeImage=()=>new Image()){
 const images=new Map(),labelWidths=new Map();
 function load(kind){if(!known.has(kind))return null;if(!images.has(kind)){try{const image=makeImage();image.src=crossSpriteURL(kind);images.set(kind,image)}catch{return null}}return images.get(kind)}
 function draw(ctx,lane,x,y,w,compact=false){
  const kind=lane.vehicle,img=load(kind);if(!img?.complete||!img.naturalWidth||!img.naturalHeight||!Number.isFinite(w)||w<18)return false;
  const layout=crossSpriteLayout(kind,w),h=layout.height;
  ctx.save();ctx.translate(x+w/2,y);ctx.fillStyle=layout.river?'#08476370':'#1017209c';ctx.beginPath();ctx.ellipse(0,14,w*.46,8,0,0,Math.PI*2);ctx.fill();
  ctx.save();if(lane.dir<0)ctx.scale(-1,1);ctx.imageSmoothingEnabled=true;ctx.drawImage(img,-layout.w/2,layout.top,layout.w,h);ctx.restore();
  // Labels remain upright when the image travels left; shape, words and cue
  // are redundant so players are not forced to distinguish color alone.
  const name=layout.label,tag=(layout.river?'✓ ':'! ')+name,fontsize=compact?(kind==='motorbike'?21:24):(kind==='motorbike'?15:17),labelH=compact?28:20,labelY=compact?24:layout.labelY;
  ctx.font='900 '+fontsize+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
  const key=ctx.font+':'+tag;let measured=labelWidths.get(key);if(measured===undefined){measured=ctx.measureText(tag).width;labelWidths.set(key,measured)}const labelWidth=Math.min(w-2,Math.max(35,measured+10));
  ctx.beginPath();if(ctx.roundRect)ctx.roundRect(-labelWidth/2,labelY-labelH/2,labelWidth,labelH,6);else ctx.rect(-labelWidth/2,labelY-labelH/2,labelWidth,labelH);
  ctx.fillStyle=layout.river?'#115b3de8':'#722231ea';ctx.fill();ctx.strokeStyle=layout.river?'#b7ffc6':'#ffd6c4';ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle='#fff';ctx.fillText(tag,0,labelY,labelWidth-4);ctx.restore();return true
 }
 return {load,draw,preload(){for(const k of CROSS_SPRITE_KINDS)load(k)},clear(){images.clear();labelWidths.clear()}}
}
