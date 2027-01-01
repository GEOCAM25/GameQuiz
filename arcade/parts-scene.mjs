import {PARTS_LESSONS} from './parts-core.mjs';
import {partsCompose} from './parts-art.mjs';
import {prepareSmartParts,drawSmartParts,recordPartsCanvas} from './parts-smart.mjs';
export const PARTS_SCENES={park:{name:'Parque',sky:['#b6e9ff','#f4fbce'],ground:'#a3d9a6',accent:'#f7d570'},night:{name:'Noche estrellada',sky:['#242c69','#664e91'],ground:'#354d70',accent:'#fcdf94'},party:{name:'Fiesta de color',sky:['#fcd6ef','#ffe4a3'],ground:'#c5b2eb',accent:'#ed729b'}};
export const normalizeScene=v=>Object.hasOwn(PARTS_SCENES,v)?v:'park';
const mk=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function fillEllipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,Math.max(1,rx),Math.max(1,ry),0,0,Math.PI*2);c.fill()}
function star(c,x,y,s,color){c.fillStyle=color;c.beginPath();for(let a=0;a<10;a++){let r=a%2?s*.38:s,angle=a*Math.PI/5-Math.PI/2;c[a?'lineTo':'moveTo'](x+Math.cos(angle)*r,y+Math.sin(angle)*r)}c.closePath();c.fill()}
export function preparePairScene(works,{size=420,symmetry=true}={}){
 if(!Array.isArray(works)||works.length!==2||works[0]?.id===works[1]?.id||works.some(w=>!PARTS_LESSONS[w?.lesson]||!Array.isArray(w.layers)||w.layers.length!==7))return null;
 const people=works.map(w=>({work:w,name:PARTS_LESSONS[w.lesson].name,buffer:mk(size),prepared:prepareSmartParts(w.layers,w.lesson,{size,symmetry})}));
 return {people};
}
export function drawPairScene(canvas,scene,{theme='park',time=null,action=true}={}){
 if(!scene)return canvas;theme=normalizeScene(theme);const pal=PARTS_SCENES[theme],ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height,t=Number.isFinite(time)?time:0;
 ctx.clearRect(0,0,W,H);const sky=ctx.createLinearGradient(0,0,W,H);sky.addColorStop(0,pal.sky[0]);sky.addColorStop(1,pal.sky[1]);ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);ctx.fillStyle=pal.ground;ctx.fillRect(0,H*.75,W,H*.25);
 if(theme==='park'){fillEllipse(ctx,W*.85,H*.15,H*.075,H*.075,pal.accent);for(let i=0;i<3;i++){let x=W*(.09+i*.28)+Math.sin(t*.5+i)*W*.025,y=H*(.12+(i%2)*.07);fillEllipse(ctx,x,y,W*.07,H*.038,'#fff9');fillEllipse(ctx,x+W*.045,y-H*.012,W*.06,H*.05,'#fff9')}for(let i=0;i<8;i++){const x=(i+.55)*W/8;fillEllipse(ctx,x,H*.79,W*.07,H*.019,'#76b98b')}}
 else if(theme==='night'){fillEllipse(ctx,W*.88,H*.14,H*.075,H*.075,pal.accent);fillEllipse(ctx,W*.91,H*.12,H*.061,H*.061,pal.sky[0]);for(let i=0;i<23;i++)star(ctx,(i*79%91+4)/100*W,(i*31%55+5)/100*H,H*.008*(1+.35*Math.sin(t*3+i)),i%3?'#fbf1c4':'#b8e4ff')}
 else{for(let i=0;i<26;i++){let x=(i*47%97+1)/100*W,y=((i*29%65+Math.sin(t*2+i)*2)+2)/100*H;star(ctx,x,y,H*(i%3===0?.015:.008),['#ee72ae','#59c9c1','#6b85ec','#ffbb4a'][i%4])}}
 const tile=Math.min(W*.46,H*.72),baseY=H*.79-tile,centers=[W*.25,W*.75];
 for(let i=0;i<2;i++){
  const p=scene.people[i],x=centers[i]-tile/2,offset=time==null?0:Math.sin(t*2+i*1.4)*H*.012;fillEllipse(ctx,centers[i],H*.82,tile*.32,H*.024,'#24445428');
  if(theme==='night'){const halo=ctx.createRadialGradient(centers[i],baseY+tile*.50,tile*.25,centers[i],baseY+tile*.50,tile*.55);halo.addColorStop(0,'#f9f5de');halo.addColorStop(.65,'#eff8eee8');halo.addColorStop(1,'#eff8ee00');fillEllipse(ctx,centers[i],baseY+tile*.50,tile*.56,tile*.54,halo)}
  if(p.prepared)drawSmartParts(p.buffer,p.prepared,{time:time==null?null:t+i*.83,style:action?'action':'idle'});else partsCompose(p.buffer,p.work.layers);
  ctx.drawImage(p.buffer,x,baseY+offset,tile,tile);ctx.font='700 '+Math.round(H*.038)+'px sans-serif';ctx.textAlign='center';ctx.fillStyle=theme==='night'?'#e9f6ff':'#284557';ctx.fillText(p.name,centers[i],H*.93);
 }
 return canvas;
}
export function animatePairScene(canvas,scene,{theme='park',action=true,reduced=false}={}){
 if(reduced||!scene){drawPairScene(canvas,scene,{theme,time:null,action});return ()=>{}}
 let id=null,previous=null,elapsed=0,last=0,stopped=false;const lowPower=(Number(globalThis.navigator?.deviceMemory)||8)<=2||(Number(globalThis.navigator?.hardwareConcurrency)||8)<=2,interval=lowPower?50:33;
 function frame(now){if(stopped||!canvas.isConnected)return;if(document.hidden)previous=null;else{if(previous!=null)elapsed+=Math.max(0,Math.min(100,now-previous));previous=now;if(now-last>=interval){last=now;drawPairScene(canvas,scene,{theme,time:elapsed/1000,action})}}id=requestAnimationFrame(frame)}
 id=requestAnimationFrame(frame);return()=>{stopped=true;if(id!=null)cancelAnimationFrame(id)};
}
export function pairScenePNG(scene,{theme='park',size=1080}={}){const canvas=mk(size,Math.round(size*.69));drawPairScene(canvas,scene,{theme,time:null});return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo guardar.')),'image/png'))}
export function pairSceneVideo(works,{theme='park',symmetry=true,signal,onProgress=()=>{},duration=4500}={}){const scene=preparePairScene(works,{size:420,symmetry});if(!scene)return Promise.reject(Error('Selecciona dos dibujos distintos.'));const c=mk(900,620);return recordPartsCanvas(c,t=>drawPairScene(c,scene,{theme,time:t,action:true}),{signal,onProgress,duration,fps:24})}
