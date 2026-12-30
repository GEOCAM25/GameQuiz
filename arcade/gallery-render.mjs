import {GALLERY_PALETTE,GALLERY_WIDTHS,galleryDecode} from './gallery-editor-core.mjs'
import {galleryStrokeValid} from './gallery-rules.mjs'
function canvasFor(size){const c=document.createElement('canvas');c.width=c.height=size;return c}
export function galleryStroke(ctx,line,size=640){
 if(!galleryStrokeValid(line))return;
 const pig=+line[0],width=(GALLERY_WIDTHS[+line[1]]+(pig===8?2:0))*size/640,points=galleryDecode(line).map(([x,y])=>[x*size,y*size]);
 ctx.save();ctx.globalCompositeOperation=pig===8?'destination-out':'source-over';ctx.lineWidth=width;ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=ctx.fillStyle=pig===8?'#000':GALLERY_PALETTE[pig];
 ctx.beginPath();if(points.length===1||points.every(p=>p[0]===points[0][0]&&p[1]===points[0][1])){ctx.arc(points[0][0],points[0][1],width/2,0,Math.PI*2);ctx.fill()}
 else{ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.stroke()}
 ctx.restore()
}
export function galleryPaint(canvas,lines){const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);for(const line of Array.isArray(lines)?lines:[])galleryStroke(c,line,canvas.width);return canvas}
export function galleryVisible(canvas){try{const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>12)return true;return false}catch{return false}}
export function galleryLiveRenderer(canvas){
 const cache=canvasFor(canvas.width),ctx=canvas.getContext('2d');let signature=null;
 return {paint(lines,active){if(!active){galleryPaint(canvas,lines);signature=null;return}
 const base=lines.slice(0,-1),key=base.join('|');if(key!==signature){galleryPaint(cache,base);signature=key}ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(cache,0,0);if(lines.length)galleryStroke(ctx,lines.at(-1),canvas.width)}}
}
export function galleryReplay(canvas,lines,{duration=2800,onFinish=()=>{}}={}){
 const l=Array.isArray(lines)?lines:[],total=l.reduce((n,s)=>n+(s.length-2)/4,0),cache=canvasFor(canvas.width),ctx=canvas.getContext('2d'),base=cache.getContext('2d');let start=null,frame,done=0,used=0,stopped=false;
 function draw(now){if(stopped||!canvas.isConnected)return;start??=now;const target=duration?Math.min(total,Math.floor((now-start)*total/duration)):total;
 while(done<l.length&&target-used>=(l[done].length-2)/4){galleryStroke(base,l[done],canvas.width);used+=(l[done].length-2)/4;done++}
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(cache,0,0);if(done<l.length){const points=target-used;if(points>0)galleryStroke(ctx,l[done].slice(0,2+4*points),canvas.width);frame=requestAnimationFrame(draw)}else onFinish()
 }draw(performance.now());return()=>{stopped=true;cancelAnimationFrame(frame)}
}
export async function galleryPNG(lines,transparent=false){const paper=canvasFor(1280);galleryPaint(paper,lines);if(!transparent){const c=paper.getContext('2d');c.save();c.globalCompositeOperation='destination-over';c.fillStyle='#fff';c.fillRect(0,0,1280,1280);c.restore()}return new Promise((resolve,reject)=>paper.toBlob(b=>b?resolve(b):reject(Error('No fue posible guardar el dibujo.')),'image/png'))}
export function galleryDownload(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
