import {avatarThumbnail,characterFor} from './characters.mjs'
import {crossObstacles,CROSS_WIDTH,CROSS_FINISH,CROSS_HOP_MS} from './rush-cross.mjs'
import {Audio} from './audio.mjs'

const W=720,H=610,CELL=74,LANE=78,LEFT=(W-CELL*CROSS_WIDTH)/2;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),lerp=(a,b,t)=>a+(b-a)*t;
const palette=['#f6cf57','#5be8cd','#c99afa','#ff8d91','#7dbaff','#f9aa65'];
const directions={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
export function crossRushView(root,initial,{id,send,now=Date.now,reduced=false}={}){
 let g=initial,dead=false,busy=false,lastSend=0,frame=0,lastEvent=-1,camera=0,gesture=null;
 const pics=new Map(),display=new Map();
 root.innerHTML=`<section class="cross-game">
   <div class="cross-overview"><div><span>🏁 META</span><strong data-cross-progress>0 / ${CROSS_FINISH}</strong></div><div class="cross-progress"><i></i></div><div><span>POSICIÓN</span><strong data-cross-rank>—</strong></div></div>
   <div class="cross-stage"><canvas width="${W}" height="${H}" aria-label="Camino de obstáculos de Cruza el caos"></canvas>
   <div class="cross-message" data-cross-message role="status"></div><div class="cross-legend"><span>🚗 Autos</span><span>🪵 Troncos</span><span>🌳 Refugio</span></div></div>
   <div class="cross-controls">
    <button type="button" data-cross-dir="left" aria-label="Saltar a la izquierda">◀</button>
    <div class="cross-pad"><button type="button" data-cross-dir="up" aria-label="Avanzar">▲</button><button type="button" data-cross-dir="down" aria-label="Retroceder">▼</button></div>
    <button type="button" data-cross-dir="right" aria-label="Saltar a la derecha">▶</button>
    <div class="cross-info"><b>Salta con cuidado</b><small>Usa las flechas, WASD o desliza un dedo sobre el mapa.</small><span data-cross-misses></span></div>
   </div>
  </section>`;
 const q=s=>root.querySelector(s),cv=q('canvas'),ctx=cv.getContext('2d');
 function self(){return g?.players?.find(p=>p.id===id)}
 function canMove(){const p=self(),t=now();return !!p&&!g.finished&&!p.left&&p.finishAt==null&&!p.respawnAt&&t>=g.startAt&&t<g.endAt}
 function refresh(){
  const p=self();if(!p)return;
  const players=[...g.players].filter(a=>!a.left).sort((a,b)=>b.score-a.score);
  const rank=players.findIndex(a=>a.id===id)+1;
  q('[data-cross-progress]').textContent=p.best+' / '+CROSS_FINISH;
  q('[data-cross-rank]').textContent=rank+' de '+players.length;
  q('[data-cross-misses]').textContent=p.misses?'💥 '+p.misses+' '+(p.misses===1?'caída':'caídas'):'✨ ¡Sin caídas!';
  q('.cross-progress i').style.width=100*p.best/CROSS_FINISH+'%';
  const e=p.lastEvent;
  if(e&&e.at!==lastEvent){
   lastEvent=e.at;
   if(e.kind==='crash'||e.kind==='splash'){Audio.sfx('wrong');try{navigator.vibrate?.(65)}catch{}}
   if(e.kind==='checkpoint')Audio.sfx('correct');
   if(e.kind==='finish')Audio.sfx('win');
  }
 }
 function picture(p){
  let key=avatarThumbnail(p.look);let img=pics.get(key);
  if(!img){img=new Image();img.src=key;pics.set(key,img)}
  return img.complete&&img.naturalWidth?img:null;
 }
 const R=(x,y,w,h,r,fill)=>{
  ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,w,h,r):ctx.rect(x,y,w,h);ctx.fillStyle=fill;ctx.fill()
 }
 const line=(x,y,x2,y2,stroke,w=2)=>{ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
 const oval=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
 function lawn(lane,y,t){
  const top=y-LANE*.5;
  ctx.fillStyle=lane.y%2?'#5da95f':'#66bb68';ctx.fillRect(LEFT,top,CROSS_WIDTH*CELL,LANE);
  for(let i=0;i<CROSS_WIDTH;i++)if(i%2===0){ctx.fillStyle='#ffffff09';ctx.fillRect(LEFT+i*CELL,top,CELL,LANE)}
  // Little gardens and flowers intentionally frame the path, not block it.
  for(let i=0;i<11;i++){const x=LEFT+14+i*62+Math.sin(lane.y+i)*8,yy=top+11+((i*29+lane.y*7)%19);
   oval(x,yy,3,2,'#398549'); if((i+lane.y)%4===0){oval(x,yy,5,4,'#fff59e');oval(x,yy,2,2,'#ffa24c')}}
  for(const x of [LEFT-7,LEFT+CROSS_WIDTH*CELL+7]){
   oval(x,y+12,24,9,'#2b65456b');R(x-4,y-11,8,25,3,'#855439');oval(x,y-12,19,20,'#317b43');oval(x-6,y-19,15,16,'#46ad5c');oval(x+8,y-18,12,14,'#6dd874');
  }
  if(lane.y!==0&&lane.type!=='finish'){
   ctx.save();ctx.globalAlpha=.56;ctx.fillStyle='#efffcf';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText('REFUGIO',W/2,top+15);ctx.restore()
  }
 }
 function roadway(lane,y,elapsed){
  const top=y-LANE*.5;
  const grad=ctx.createLinearGradient(0,top,0,top+LANE);grad.addColorStop(0,'#4c586a');grad.addColorStop(.5,'#303d54');grad.addColorStop(1,'#435267');
  ctx.fillStyle=grad;ctx.fillRect(LEFT,top,CROSS_WIDTH*CELL,LANE);
  ctx.fillStyle='#e6dcc7';ctx.fillRect(LEFT,top+1,CROSS_WIDTH*CELL,5);ctx.fillRect(LEFT,top+LANE-6,CROSS_WIDTH*CELL,5);
  ctx.fillStyle='#fbea9695';for(let i=0;i<14;i++)ctx.fillRect(LEFT+i*48, y-1,26,3);
  ctx.save();ctx.beginPath();ctx.rect(LEFT,top,CROSS_WIDTH*CELL,LANE);ctx.clip();
  for(const o of crossObstacles(lane,elapsed)){
   const x=LEFT+o.x*CELL,w=o.len*CELL;
   const topCar=y-23,h=46;
   ctx.save();ctx.shadowBlur=9;ctx.shadowColor='#121c2f9c';ctx.shadowOffsetY=5;R(x+4,topCar,w-8,h,9,lane.color);ctx.restore()
   const shade=ctx.createLinearGradient(x,topCar,x,topCar+h);shade.addColorStop(0,'#ffffff40');shade.addColorStop(1,'#10142545');R(x+6,topCar+2,w-12,h-4,8,shade)
   const bonnet=lane.dir>0?x+w*.32:x+w*.18;
   R(bonnet,topCar+4,w*.44,h-8,7,'#d5f6ff')
   R(bonnet+5,topCar+9,w*.44-10,h-18,5,'#4a728c')
   line(bonnet+w*.19,topCar+6,bonnet+w*.19,topCar+h-6,'#bce6f9',3)
   for(const wx of [x+w*.22,x+w*.76]){R(wx-8,topCar-2,16,8,3,'#171b29');R(wx-8,topCar+h-6,16,8,3,'#171b29')}
   const hx=lane.dir>0?x+w-13:x+7;
   R(hx,topCar+6,7,10,3,'#fff8bd');R(hx,topCar+h-16,7,10,3,'#fff8bd');
   const bx=lane.dir>0?x+7:x+w-13;R(bx,topCar+7,6,10,2,'#b92e55');R(bx,topCar+h-17,6,10,2,'#b92e55')
  }
  ctx.restore()
 }
 function river(lane,y,elapsed){
  const top=y-LANE*.5,grad=ctx.createLinearGradient(0,top,0,top+LANE);
  grad.addColorStop(0,'#217bbb');grad.addColorStop(.6,'#41c6e5');grad.addColorStop(1,'#1478b1');
  ctx.fillStyle=grad;ctx.fillRect(LEFT,top,CROSS_WIDTH*CELL,LANE);
  for(let i=0;i<15;i++){
   const x=LEFT+((i*59+elapsed/50*lane.dir+90000)%(CELL*CROSS_WIDTH)),yy=top+11+(i*31)%55;
   ctx.strokeStyle='#baf7ff8b';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(x,yy,17,4,0,Math.PI*.15,Math.PI*.85);ctx.stroke();
  }
  ctx.save();ctx.beginPath();ctx.rect(LEFT,top,CROSS_WIDTH*CELL,LANE);ctx.clip();
  for(const o of crossObstacles(lane,elapsed)){
   const x=LEFT+o.x*CELL,w=o.len*CELL;
   oval(x+w*.5,y+20,w*.49,8,'#165b8c7d');
   R(x+1,y-23,w-2,46,16,'#72452e');R(x+3,y-26,w-6,43,15,'#bd7c4a');
   R(x+13,y-20,w-27,7,4,'#dda06a');
   for(let i=0;i<3;i++)line(x+17,y-6+i*8,x+w-22,y-7+i*8,'#855035',2.5)
   oval(x+13,y-3,12,21,'#eab580');oval(x+13,y-3,7,13,'#a86942');oval(x+13,y-3,3,7,'#eab580');
   oval(x+w-14,y-3,11,20,'#8d5134');
  }
  ctx.restore()
 }
 function goal(y){
  lawn({y:CROSS_FINISH,type:'finish'},y,0);
  const top=y-21,size=17;for(let a=0;a<3;a++)for(let i=0;i<39;i++){ctx.fillStyle=(a+i)%2?'#ebf6ed':'#2b3547';ctx.fillRect(LEFT+i*size,top+a*size,size,size)}
  R(W/2-90,y-34,180,25,10,'#f8d95d');ctx.fillStyle='#243044';ctx.font='900 17px system-ui';ctx.textAlign='center';ctx.fillText('META  ★',W/2,y-16)
 }
 function drawChar(p,i,base,ts){
  if(p.left||p.finishAt!==null)return;
  let x=p.x,py=p.lane;
  // Use the accepted jump timestamps to interpolate from the previous tile.
  if(!reduced&&p.hopFrom&&p.hopAt){
   const k=clamp((ts-p.hopAt)/145,0,1),eased=1-(1-k)*(1-k);
   x=lerp(p.hopFrom.x,p.x,eased);py=lerp(p.hopFrom.lane,p.lane,eased)
  }
  const d=display.get(p.id)||{x,py};
  if(!reduced&&Math.abs(d.py-py)<2&&!p.respawnAt){d.x=lerp(d.x,x,.35);d.py=lerp(d.py,py,.44)}else {d.x=x;d.py=py}
  display.set(p.id,d);
  const xx=LEFT+d.x*CELL,yy=base-d.py*LANE;
  if(yy<-54||yy>H+38)return;
  const mine=p.id===id,c=mine?'#ffdf59':palette[i%palette.length];
  const hop=!reduced&&p.hopAt?Math.sin(Math.PI*clamp((ts-p.hopAt)/160,0,1))*14:0;
  if(p.respawnAt){ctx.save();ctx.globalAlpha=.65;ctx.font='38px system-ui';ctx.textAlign='center';ctx.fillText(p.lastEvent?.kind==='splash'?'💦':'💫',xx,yy);ctx.restore();return}
  oval(xx,yy+18,23,8,'#1927395a');
  const r=mine?27:21,cy=yy-hop;
  ctx.save();ctx.shadowBlur=mine?17:7;ctx.shadowColor=mine?'#ffeb95':'#20294366';
  oval(xx,cy,r+3,r+3,c);ctx.restore()
  ctx.save();ctx.beginPath();ctx.arc(xx,cy,r,0,Math.PI*2);ctx.clip();
  ctx.fillStyle='#ebfff1';ctx.fillRect(xx-r,cy-r,r*2,r*2);const pic=picture(p);
  if(pic)ctx.drawImage(pic,xx-r,cy-r,r*2,r*2);
  else {ctx.textAlign='center';ctx.font='bold '+(mine?31:24)+'px system-ui';ctx.fillText(characterFor(p.look).emoji||'🐸',xx,cy+10)}
  ctx.restore();ctx.strokeStyle=mine?'#fff9cc':c;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(xx,cy,r,0,Math.PI*2);ctx.stroke();
  if(mine){ctx.fillStyle='#fff8c7';ctx.beginPath();ctx.moveTo(xx,cy-r-4);ctx.lineTo(xx-7,cy-r-13);ctx.lineTo(xx+7,cy-r-13);ctx.fill()}
  else if(g.players.length<=8){ctx.font='bold 12px system-ui';const name=(p.name||'Rival').slice(0,10),tw=ctx.measureText(name).width;R(xx-tw/2-5,cy+r+3,tw+10,17,6,'#263645d9');ctx.fillStyle='white';ctx.textAlign='center';ctx.fillText(name,xx,cy+r+15)}
 }
 function draw(){
  if(dead)return;frame=requestAnimationFrame(draw);if(!ctx||!g?.lanes)return;
  const p=self();if(!p)return;
  const rawNow=now(),t=clamp(rawNow,g.startAt,g.endAt),visual=Math.min(t,(g.simAt||g.startAt)+350),elapsed=visual-g.startAt;
  const target=clamp(p.lane-1.75,-.5,CROSS_FINISH-5.5);
  camera=reduced?target:lerp(camera,target,.105);
  const base=H-52+camera*LANE;
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#a8da88';ctx.fillRect(0,0,W,H);
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
  for(const lane of g.lanes){
   const y=base-lane.y*LANE;if(y<-LANE||y>H+LANE)continue;
   if(lane.type==='road')roadway(lane,y,elapsed);else if(lane.type==='river')river(lane,y,elapsed);else if(lane.type==='finish')goal(y);else lawn(lane,y,elapsed);
  }
  // All nearby avatars are visible; draw the local player last.
  g.players.forEach((o,i)=>{if(o.id!==id)drawChar(o,i,base,t)});drawChar(p,g.players.indexOf(p),base,t);
  ctx.restore();
  let msg='';
  if(rawNow<g.startAt)msg='Prepárate';
  else if(p.finishAt!==null)msg='🏁 ¡Cruzaste la meta!';
  else if(p.respawnAt)msg=p.lastEvent?.kind==='splash'?'¡Al agua! Vuelves al último refugio.':'¡Chocaste! Vuelves al último refugio.';
  else if(p.lastEvent?.kind==='checkpoint'&&t-p.lastEvent.at<1350)msg='✓ Refugio guardado';
  else if(p.lane===0)msg='Toca ▲ o desliza para empezar';
  const message=q('[data-cross-message]');
  if(message.textContent!==msg)message.textContent=msg;
  message.hidden=!msg;
  const enabled=canMove();root.querySelectorAll('[data-cross-dir]').forEach(b=>{if(b.disabled===enabled)b.disabled=!enabled});
 }
 async function input(dir){
  if(!canMove()||busy||performance.now()-lastSend<CROSS_HOP_MS-12)return;
  lastSend=performance.now();busy=true;
  try{await send({kind:'move',dir});Audio.sfx('tap')}catch{}finally{busy=false}
 }
 const handlers=new AbortController(),opts={signal:handlers.signal};
 root.querySelectorAll('[data-cross-dir]').forEach(b=>{
  b.addEventListener('pointerdown',e=>{e.preventDefault();input(b.dataset.crossDir)},opts);
  b.addEventListener('click',e=>{if(!e.detail)input(b.dataset.crossDir)},opts);
 });
 document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)||!directions[e.key])return;e.preventDefault();input(directions[e.key])},opts);
 cv.addEventListener('pointerdown',e=>{e.preventDefault();gesture={id:e.pointerId,x:e.clientX,y:e.clientY};try{cv.setPointerCapture(e.pointerId)}catch{}},opts);
 cv.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.max(Math.abs(dx),Math.abs(dy))>=22){input(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');gesture.x=e.clientX;gesture.y=e.clientY;}},opts);
 cv.addEventListener('pointerup',e=>{if(gesture?.id===e.pointerId){const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.max(Math.abs(dx),Math.abs(dy))>10)input(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');gesture=null}},opts);
 cv.addEventListener('pointercancel',()=>gesture=null,opts);
 refresh();draw();
 return {update(next){g=next;refresh()},destroy(){dead=true;cancelAnimationFrame(frame);handlers.abort();pics.clear();display.clear();root.replaceChildren()}}
}
