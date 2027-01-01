import {partsPaint} from './parts-art.mjs';
import {PARTS_LAYOUTS,arrangeMask} from './parts-layout.mjs';
export const PARTS_ACTIONS=['🐾 Saltar','🤖 Bailar','🌬️ Viento','🐕 Jugar','🚀 Despegar','👾 Bailar','🦕 Caminar','🍦 Rebote','🐙 Nadar','🦉 Volar','⛵ Navegar','🏡 Saludar'];
const mk=size=>{const c=document.createElement('canvas');c.width=c.height=size;return c};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function alphaOf(c){const a=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data,out=new Uint8Array(c.width*c.height);for(let i=0;i<out.length;i++)out[i]=a[i*4+3];return out}
export function prepareSmartParts(layers,lesson,{size=640,symmetry=true}={}){
 if(!PARTS_LAYOUTS[lesson]||!Array.isArray(layers)||layers.length!==7)return null;
 size=clamp(Math.round(size)||640,128,1280);const model=PARTS_LAYOUTS[lesson],pieces=[];
 for(let step=0;step<7;step++){
  const c=mk(size);partsPaint(c,layers[step]);let a;try{a=alphaOf(c)}catch{return null}const arr=arrangeMask(a,size,size,lesson,step,{symmetry});
  for(const part of arr)if(part.target)pieces.push({...part,step,canvas:c});
 }
 if(!pieces.length)return null;return {lesson,size,model,pieces,order:model.order,layers,symmetry,duplicates:pieces.filter(x=>x.duplicate).length,trimmed:new Set(pieces.filter(x=>x.trimmed).map(x=>x.step)).size};
}
const deg=Math.PI/180;
export function partsMotion(lesson,part,time,style='idle'){
 if(time==null||!Number.isFinite(time))return {dx:0,dy:0,rotation:0,sx:1,sy:1,globalX:0,globalY:0,globalRot:0,globalScaleX:1,globalScaleY:1,pivotX:.5,pivotY:.52};
 const t=time,role=part?.motion||'rest',step=Number.isInteger(part?.step)?part.step:0,side=part?.side===1?1:-1,animal=[0,1,3,5,6,8,9].includes(lesson),rocket=lesson===4&&!['twinkle','planet'].includes(role),boat=lesson===10&&['boat','sail','flag'].includes(role);
 let globalX=animal ? .008*Math.sin(t*1.8):rocket ? .017*Math.sin(t*1.7):boat ? .012*Math.sin(t*1.6):0;
 let globalY=animal?-.013*Math.sin(t*2.4):rocket?-.045*(.5+.5*Math.sin(t*2.4)):boat ? .012*Math.sin(t*2.1):0;
 let globalRot=(animal?1.3*Math.sin(t*1.8):rocket?3*Math.sin(t*2):boat?4*Math.sin(t*1.9):0)*deg;
 let dx=0,dy=0,rotation=0,sx=1,sy=1,globalScaleX=1,globalScaleY=1;
 if(role==='eyes'&&animal){const blink=(t+.9)%3.7;sy=blink<.18?Math.max(.10,Math.abs(blink-.09)/.09):1;dx=.006*Math.sin(t*2.2)}
 if(role==='ears'){rotation=side*Math.sin(t*2.7+.7)*6*deg;dy=.005*Math.sin(t*2.7)}
 if(role==='whiskers'){rotation=side*Math.sin(t*3.2)*5*deg;dx=side*.005*Math.sin(t*3.2)}
 if(role==='mouth'){sy=1+.07*Math.sin(t*4)}
 if(role==='nose'||role==='detail'){dy=.005*Math.sin(t*2.7)}
 if(role==='antenna'||role==='neck'){rotation=Math.sin(t*2.7)*4*deg}
 if(role==='tail'){rotation=Math.sin(t*3.2)*9*deg}
 if(role==='feet'){dy=.008*Math.sin(t*3+step)}
 if(role==='wings'){rotation=side*Math.sin(t*2.8)*6*deg}
 if(role==='tentacles'){rotation=Math.sin(t*3+step*.9)*6*deg;sy=1+.035*Math.sin(t*3+step)}
 if(role==='flame'){sy=1+.16*Math.sin(t*9);sx=1+.08*Math.sin(t*8);dy=.012*Math.sin(t*8)}
 if(role==='bounce'){dy=-.014*(.5+.5*Math.sin(t*2.5));sx=1+.025*Math.sin(t*2.5)}
 if(role==='sun'||role==='planet'){rotation=Math.sin(t*.8)*4*deg;dy=.008*Math.sin(t)}
 if(role==='cloud'){dx=.028*Math.sin(t*.9)}
 if(role==='waves'){dx=.018*Math.sin(t*2);dy=.009*Math.sin(t*2.1)}
 if(role==='tree'){rotation=Math.sin(t*2)*2*deg}
 if(role==='twinkle'){sx=1+.035*Math.sin(t*3);sy=sx;dy=.006*Math.sin(t*2)}
 if(role==='flag'||role==='sail'){sx=1+.035*Math.sin(t*3)}
 if(style==='action'){
  const wave=Math.sin(t*3.4),hop=Math.abs(Math.sin(t*2.8));
  if([0,3].includes(lesson)){globalScaleX=.89+.015*Math.sin(t*5.6);globalScaleY=.89-.018*Math.sin(t*5.6);globalY=-.05*hop;globalRot=3*wave*deg}
  if([1,5].includes(lesson)){globalScaleX=globalScaleY=.88;globalX=.055*wave;globalY=-.035*hop;globalRot=5*wave*deg}
  if(lesson===6){globalScaleX=globalScaleY=.87;globalX=.055*Math.sin(t*1.7);globalY=-.013*hop;globalRot=2*wave*deg;if(role==='feet')dy=.028*Math.sin(t*5)}
  if(lesson===8){globalScaleX=globalScaleY=.89;globalX=.047*Math.sin(t*2);globalY=.025*Math.cos(t*2);if(role==='tentacles')rotation*=1.8}
  if(lesson===9){globalScaleX=globalScaleY=.87;globalY=-.04*hop;globalRot=2*wave*deg;if(role==='wings')rotation*=2.5}
  if(rocket){globalScaleX=globalScaleY=.87;globalY=-.075*hop;globalX=.030*wave;globalRot=3*wave*deg}
  if(boat){globalScaleX=globalScaleY=.87;globalX=.055*Math.sin(t*1.1);globalY=-.018*hop;globalRot=6*Math.sin(t*1.9)*deg}
  if(lesson===7&&role!=='twinkle'){globalScaleX=.89+.025*wave;globalScaleY=.89-.025*wave;globalY=-.037*hop}
  if(lesson===2&&role==='cloud'){dx=.06*Math.sin(t*1.1)}
  if(lesson===2&&role==='tree'){rotation=5*Math.sin(t*2.1)*deg}
  if(lesson===11&&role==='door'){sx=.35+.65*(.5+.5*Math.sin(t*2));rotation=3*Math.sin(t*2)*deg}
  if(lesson===11&&role==='eyes'){sy=.85+.15*Math.sin(t*2.6)}
 }
 return {dx,dy,rotation,sx,sy,globalX,globalY,globalRot,globalScaleX,globalScaleY,pivotX:.5,pivotY:boat ? .65:.52};
}
function paintPiece(ctx,p,size,lesson,time,opacity=1,enter=1,style='idle'){
 const a=partsMotion(lesson,p,time,style),s=p.source,d=p.target,cx=(d.x+d.w/2)*size,cy=(d.y+d.h/2)*size;
 ctx.save();ctx.globalAlpha=opacity;
 const globalPivotX=a.pivotX*size,globalPivotY=a.pivotY*size;
 ctx.translate(globalPivotX+a.globalX*size,globalPivotY+a.globalY*size);ctx.rotate(a.globalRot);ctx.scale(a.globalScaleX,a.globalScaleY);ctx.translate(-globalPivotX,-globalPivotY);
 ctx.translate(cx+a.dx*size,cy+a.dy*size+(1-enter)*size*.06);ctx.rotate(a.rotation);ctx.scale(a.sx*(p.mirror?-1:1),a.sy);ctx.scale(0.86+enter*.14,0.86+enter*.14);
 ctx.drawImage(p.canvas,s.x,s.y,s.w,s.h,-d.w*size/2,-d.h*size/2,d.w*size,d.h*size);ctx.restore();
}
export function drawSmartParts(canvas,prepared,{background=null,time=null,showCount=7,enter=1,style='idle'}={}){
 const size=canvas.width,ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);if(background){ctx.fillStyle=background;ctx.fillRect(0,0,size,size)}if(!prepared)return canvas;
 const order=prepared.order.slice(0,Math.min(7,Math.ceil(showCount)));
 for(const step of order){const visible=prepared.order.indexOf(step)<Math.floor(showCount);const v=visible?1:clamp(showCount-Math.floor(showCount),0,1);if(!v)continue;for(const p of prepared.pieces)if(p.step===step)paintPiece(ctx,p,size,prepared.lesson,time,v,visible?1:Math.min(1,enter*v+.1),style);}
 return canvas;
}
export function smartReplay(canvas,prepared,{duration=2700,onStep=()=>{},onFinish=()=>{},background=null}={}){
 if(!prepared)return()=>{};
 let frame=null,begin=null,stopped=false,last=0;
 function draw(now){if(stopped||!canvas.isConnected)return;begin??=now;let partCount=duration?Math.min(7,7*(now-begin)/duration):7;
  for(let i=last+1;i<=Math.floor(partCount);i++)onStep(i,7);last=Math.floor(partCount);
  drawSmartParts(canvas,prepared,{background,showCount:partCount});
  if(partCount>=7){onFinish();return}frame=requestAnimationFrame(draw);}
 draw(performance.now());return()=>{stopped=true;if(frame!=null)cancelAnimationFrame(frame)};
}
export function animateSmartParts(canvas,prepared,{reduced=false,background=null,style='idle'}={}){
 if(!prepared||reduced){drawSmartParts(canvas,prepared,{background});return()=>{}}
 let previous=null,elapsed=0,frame=null,stopped=false,last=0;const lowPower=(Number(globalThis.navigator?.deviceMemory)||8)<=2||(Number(globalThis.navigator?.hardwareConcurrency)||8)<=2;const fps=1000/(lowPower?20:30);
 function draw(now){if(stopped||!canvas.isConnected)return;if(document.hidden)previous=null;else{if(previous!=null)elapsed+=clamp(now-previous,0,100);previous=now;if(now-last>=fps){last=now;drawSmartParts(canvas,prepared,{background,time:elapsed/1000,style})}}frame=requestAnimationFrame(draw)}
 frame=requestAnimationFrame(draw);return()=>{stopped=true;if(frame!=null)cancelAnimationFrame(frame)};
}
export function smartPartsPNG(layers,lesson,{transparent=false,symmetry=true,size=1280}={}){
 const c=mk(size),prepared=prepareSmartParts(layers,lesson,{size,symmetry});if(prepared)drawSmartParts(c,prepared,{background:transparent?null:'#fff'});else{const ctx=c.getContext('2d'),buffer=mk(size);if(!transparent){ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size)}for(const layer of layers){partsPaint(buffer,layer);ctx.drawImage(buffer,0,0)}}
 return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('No se pudo crear el PNG.')),'image/png'));
}
// Silent, local recording of the user's own vector layers. Nothing is uploaded.
export function partsVideoType(Recorder=globalThis.MediaRecorder,canvasProto=globalThis.HTMLCanvasElement?.prototype){
 if(typeof Recorder!=='function'||typeof canvasProto?.captureStream!=='function')return null;
 const candidates=['video/mp4;codecs=avc1.42E01E','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
 if(typeof Recorder.isTypeSupported!=='function')return 'video/webm';
 for(const mime of candidates){try{if(Recorder.isTypeSupported(mime))return mime}catch{}}
 return null;
}
export function smartPartsVideo(layers,lesson,{symmetry=true,style='action',duration=3600,fps=24,size=720,signal,onProgress=()=>{}}={}){
 size=clamp(Math.round(size)||720,360,960);
 const canvas=mk(size),prepared=prepareSmartParts(layers,lesson,{size,symmetry});if(!prepared)return Promise.reject(Error('No se encontró una obra para animar.'));
 return recordPartsCanvas(canvas,time=>drawSmartParts(canvas,prepared,{background:'#fff',time,style}),{duration,fps,signal,onProgress});
}
export async function recordPartsCanvas(canvas,paint,{duration=3600,fps=24,signal,onProgress=()=>{}}={}){

 const mime=partsVideoType();if(!mime)throw Error('Este navegador no admite la grabación.');
 if(signal?.aborted||document.hidden)throw Error('Mantén abierta la pantalla del dibujo.');
 duration=clamp(Math.round(duration)||3600,1500,6000);fps=clamp(Math.round(fps)||24,15,30);
 paint(0);const stream=canvas.captureStream(fps);
 let recorder;
 try{recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2500000})}catch(error){for(const track of stream.getTracks())track.stop();throw error}
 return new Promise((resolve,reject)=>{
  let frame=null,timer=null,settled=false,begin=null,rendered=0,chunks=[];
  function cleanup(){if(frame!=null)cancelAnimationFrame(frame);if(timer!=null)clearTimeout(timer);signal?.removeEventListener('abort',onAbort);document.removeEventListener('visibilitychange',visibility);for(const t of stream.getTracks())t.stop()}
  function fail(error){if(settled)return;settled=true;try{if(recorder.state!=='inactive')recorder.stop()}catch{}cleanup();reject(error instanceof Error?error:Error('No se pudo grabar.'))}
  function onAbort(){fail(Error('Grabación cancelada.'))}
  function visibility(){if(document.hidden)fail(Error('Mantén abierta la pantalla para grabar.'))}
  function finish(){if(frame!=null)cancelAnimationFrame(frame);frame=null;try{if(recorder.state!=='inactive')recorder.stop();else fail(Error('La grabación no comenzó.'))}catch(e){fail(e)}}
  recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
  recorder.onerror=e=>fail(e.error||Error('No se pudo grabar.'));
  recorder.onstop=()=>{if(settled)return;const type=recorder.mimeType||mime,blob=new Blob(chunks,{type});if(rendered<duration*.8||!blob.size){fail(Error('La grabación quedó incompleta.'));return}settled=true;cleanup();resolve({blob,mime:type,extension:type.includes('mp4')?'mp4':'webm'})};
  function frameDraw(now){if(settled)return;begin??=now;const elapsed=Math.min(duration,now-begin);rendered=elapsed;if(signal?.aborted||document.hidden){onAbort();return}try{paint(elapsed/1000);onProgress(Math.round(elapsed/duration*100));}catch(e){fail(e);return}if(elapsed>=duration){finish();return}frame=requestAnimationFrame(frameDraw)}
  signal?.addEventListener('abort',onAbort,{once:true});document.addEventListener('visibilitychange',visibility);timer=setTimeout(()=>fail(Error('La grabación tardó demasiado.')),duration+12000);
  try{recorder.start(250);frame=requestAnimationFrame(frameDraw)}catch(e){fail(e)}
 });
}
