import {PARTS_COLORS,PARTS_WIDTHS,partsDecode,partsValidStroke} from './parts-core.mjs'
export function partsStroke(ctx,line,size=640){
 if(!partsValidStroke(line))return;
 const tool=+line[2],width=(PARTS_WIDTHS[+line[1]]+(tool===2?2:0))*size/640,points=partsDecode(line).map(p=>[p[0]*size,p[1]*size])
 ctx.save();ctx.globalCompositeOperation=tool===2?'destination-out':'source-over';ctx.globalAlpha=tool===1?.43:1;
 ctx.strokeStyle=ctx.fillStyle=tool===2?'#000':PARTS_COLORS[parseInt(line[0],16)]||'#23223d';ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';
 if(points.length===1){ctx.beginPath();ctx.arc(points[0][0],points[0][1],width/2,0,Math.PI*2);ctx.fill()}
 else{ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length-1;i++){const cur=points[i],next=points[i+1];ctx.quadraticCurveTo(cur[0],cur[1],(cur[0]+next[0])/2,(cur[1]+next[1])/2)}ctx.lineTo(points.at(-1)[0],points.at(-1)[1]);ctx.stroke()}
 ctx.restore()
}
export function partsPaint(canvas,lines){const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);for(const l of lines)partsStroke(c,l,canvas.width)}
// Repaint committed strokes only when a gesture starts or changes history.
 // During a gesture the cached bitmap is copied, then the active vector is
 // drawn once. This preserves marker opacity and destination-out exactly.
export function partsLiveRenderer(canvas){
 const size=canvas.width,cache=makeCanvas(size),ctx=canvas.getContext('2d');let signature=null;
 return {paint(lines,active=false){
  if(!active){partsPaint(canvas,lines);signature=null;return}
  const base=lines.slice(0,-1),key=base.join('|');
  if(signature!==key){partsPaint(cache,base);signature=key}
  ctx.clearRect(0,0,size,size);ctx.drawImage(cache,0,0);if(lines.length)partsStroke(ctx,lines.at(-1),size)
 }}
}
export function partsVisible(canvas){
 try{const a=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;for(let i=3;i<a.length;i+=4)if(a[i]>12)return true;return false}catch{return false}
}
function makeCanvas(size){const c=document.createElement('canvas');c.width=c.height=size;return c}
export function partsCompose(canvas,layers,{background=null}={}){
 const size=canvas.width,c=canvas.getContext('2d'),buffer=makeCanvas(size);c.clearRect(0,0,size,size);if(background){c.fillStyle=background;c.fillRect(0,0,size,size)}
 for(const l of layers){partsPaint(buffer,l);c.drawImage(buffer,0,0)}
 return canvas
}
export function partsReplay(canvas,layers,{duration=3200,onStep=()=>{},onFinish=()=>{}}={}){
 const size=canvas.width,ctx=canvas.getContext('2d'),cache=makeCanvas(size),partial=makeCanvas(size),base=cache.getContext('2d');
 const sizes=layers.map(l=>l.reduce((n,s)=>n+(s.length-3)/6,0)),total=sizes.reduce((n,s)=>n+s,0);
 let start=null,frame,done=0,used=0,stopped=false;
 ctx.clearRect(0,0,size,size);
 function draw(now){
  if(stopped||!canvas.isConnected)return;
  start??=now;const target=duration?Math.min(total,Math.floor((now-start)*total/duration)):total;
  while(done<layers.length&&target-used>=sizes[done]){partsPaint(partial,layers[done]);base.drawImage(partial,0,0);used+=sizes[done];done++;onStep(done,layers.length)}
  ctx.clearRect(0,0,size,size);ctx.drawImage(cache,0,0);
  if(done<layers.length){let remaining=target-used;const strokes=[];for(const l of layers[done]){if(remaining<=0)break;const count=(l.length-3)/6;strokes.push(remaining>=count?l:l.slice(0,3+remaining*6));remaining-=count}
   partsPaint(partial,strokes);ctx.drawImage(partial,0,0);frame=requestAnimationFrame(draw)
  }else onFinish()
 }
 draw(performance.now());return ()=>{stopped=true;cancelAnimationFrame(frame)}
}
export async function partsPNG(layers,{transparent=false,size=1280}={}){
 const c=makeCanvas(size);partsCompose(c,layers,{background:transparent?null:'#ffffff'});return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('No se pudo crear el PNG.')),'image/png'))
}
export function partsDownload(blob,name){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
