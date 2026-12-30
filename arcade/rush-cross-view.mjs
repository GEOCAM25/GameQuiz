import {stick} from './stick.mjs'
import {avatarThumbnail,characterFor} from './characters.mjs'
import {crossObstacles,CROSS_WIDTH,CROSS_FINISH,CROSS_HOP_MS,CROSS_DISTRICTS,crossDistrict} from './rush-cross.mjs'
import {Audio} from './audio.mjs'

const W=720,H=typeof matchMedia==='function'&&matchMedia('(orientation:portrait)').matches?875:610,CELL=74,LANE=78,LEFT=(W-CELL*CROSS_WIDTH)/2;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),lerp=(a,b,t)=>a+(b-a)*t;
const palette=['#f6cf57','#5be8cd','#c99afa','#ff8d91','#7dbaff','#f9aa65'];
const districts=[
 {grass:'#76b85c',grassAlt:'#68a753',edge:'#b3d783',road:'#485465',roadDark:'#313b4b',water:'#61cfe4',waterDeep:'#2395b6',tree:'#46a355',flower:'#ffbd48',light:'#fff0a3'},
 {grass:'#71cda5',grassAlt:'#5cbe9c',edge:'#b5e3c5',road:'#526578',roadDark:'#344759',water:'#6becdc',waterDeep:'#2396ac',tree:'#219b83',flower:'#f7ef8d',light:'#b1f8f1'},
 {grass:'#595984',grassAlt:'#50527d',edge:'#8178ad',road:'#34364d',roadDark:'#292a3e',water:'#67a6f5',waterDeep:'#474296',tree:'#8b60d4',flower:'#fe98e5',light:'#f5adff'},
 {grass:'#91c46f',grassAlt:'#7ab769',edge:'#c6e9a9',road:'#615d76',roadDark:'#3b415c',water:'#72dce9',waterDeep:'#508bb4',tree:'#4cae85',flower:'#f4a4c9',light:'#ffe9ad'}
];
const directions={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
export function crossRushView(root,initial,{id,send,now=Date.now,reduced=false}={}){
 let g=initial,dead=false,busy=false,lastSend=0,frame=0,lastEvent=-1,camera=0,gesture=null,held=null,queued=null,flash=null,zone=-1;
 const pics=new Map(),display=new Map();
 root.innerHTML=`<section class="cross-game">
   <div class="cross-overview"><div><span>🏁 META</span><strong data-cross-progress>0 / ${CROSS_FINISH}</strong></div><div class="cross-progress"><i></i></div><div><span>POSICIÓN</span><strong data-cross-rank>—</strong></div></div>
   <div class="cross-district"><strong data-cross-zone></strong><span data-cross-zone-tip></span><span data-cross-checkpoint></span></div>
   <div class="cross-stage"><canvas width="${W}" height="${H}" aria-label="Camino de obstáculos de Cruza el caos"></canvas>
   <div class="cross-message" data-cross-message role="status"></div><div class="cross-legend"><span>🚗 Tráfico</span><span>🪵 Troncos / balsas</span><span>🚩 Refugio</span></div></div>
   <div class="cross-controls">
    <div class="cross-stick" role="group" aria-label="Joystick de salto"></div>
    <button type="button" data-cross-dir="up" aria-label="Avanzar">↑<small>Saltar</small></button>
    <div class="cross-info"><b>Salta con cuidado</b><small>Mueve el círculo o desliza el dedo. Toca el mapa para avanzar.</small><span data-cross-misses></span></div>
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
  const d=crossDistrict(p.lane);
  if(zone!==d){zone=d;q('[data-cross-zone]').textContent=CROSS_DISTRICTS[d].icon+' '+CROSS_DISTRICTS[d].name;q('[data-cross-zone-tip]').textContent=CROSS_DISTRICTS[d].label;}
  q('[data-cross-checkpoint]').textContent='🚩 '+p.checkpoint+' / '+CROSS_FINISH;
  q('[data-cross-misses]').textContent=p.misses?'💥 '+p.misses+' '+(p.misses===1?'caída':'caídas'):'✨ ¡Sin caídas!';
  q('.cross-progress i').style.width=100*p.best/CROSS_FINISH+'%';
  const e=p.lastEvent;
  if(e&&e.at!==lastEvent){
   lastEvent=e.at;
   if(['crash','splash','checkpoint','finish'].includes(e.kind))flash={kind:e.kind,at:e.at,x:p.x,lane:p.lane};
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
  const top=y-LANE*.5,theme=districts[crossDistrict(lane.y)];
  const grad=ctx.createLinearGradient(0,top,0,top+LANE);grad.addColorStop(0,theme.grass);grad.addColorStop(1,theme.grassAlt);ctx.fillStyle=grad;ctx.fillRect(LEFT,top,CROSS_WIDTH*CELL,LANE);
  ctx.fillStyle=theme.edge;ctx.fillRect(LEFT,top+1,CROSS_WIDTH*CELL,4);ctx.fillRect(LEFT,top+LANE-4,CROSS_WIDTH*CELL,4);
  for(let i=0;i<CROSS_WIDTH;i++)if(i%2===0){ctx.fillStyle='#ffffff09';ctx.fillRect(LEFT+i*CELL,top,CELL,LANE)}
  // Little gardens and flowers intentionally frame the path, not block it.
  for(let i=0;i<11;i++){const x=LEFT+14+i*62+Math.sin(lane.y+i)*8,yy=top+11+((i*29+lane.y*7)%19);
   oval(x,yy,3,2,theme.tree); if((i+lane.y)%4===0){oval(x,yy,5,4,theme.flower);oval(x,yy,2,2,theme.light)}
   if(i%3===0){oval(x+9,y+19,4,2,theme.tree);oval(x+4,y+25,2,3,theme.tree)}}
  for(const x of [LEFT-7,LEFT+CROSS_WIDTH*CELL+7]){
   oval(x,y+12,24,9,'#2b65456b');R(x-4,y-11,8,25,3,'#855439');oval(x,y-12,19,20,theme.tree);oval(x-6,y-19,15,16,theme.grass);oval(x+8,y-18,12,14,theme.edge);
  }
  if(lane.y!==0&&lane.type!=='finish'){
   // Checkpoint banners make safe islands unmistakable even on a phone.
   for(const x of [LEFT+35,LEFT+CROSS_WIDTH*CELL-35]){line(x,y-23,x,y+22,'#f7ecd5',3);ctx.fillStyle=theme.flower;ctx.beginPath();ctx.moveTo(x,y-23);ctx.lineTo(x+18,y-17);ctx.lineTo(x,y-10);ctx.fill();}
   R(W/2-55,top+4,110,21,10,'#173b3b95');ctx.fillStyle='#efffcf';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText('REFUGIO '+lane.y,W/2,top+19);
  }
 }
 function roadway(lane,y,elapsed){
  const top=y-LANE*.5,theme=districts[crossDistrict(lane.y)];
  const grad=ctx.createLinearGradient(0,top,0,top+LANE);grad.addColorStop(0,theme.road);grad.addColorStop(.5,theme.roadDark);grad.addColorStop(1,theme.road);
  ctx.fillStyle=grad;ctx.fillRect(LEFT,top,CROSS_WIDTH*CELL,LANE);
  ctx.fillStyle='#e6dcc7';ctx.fillRect(LEFT,top+1,CROSS_WIDTH*CELL,5);ctx.fillRect(LEFT,top+LANE-6,CROSS_WIDTH*CELL,5);
  for(let i=0;i<18;i++){const x=LEFT+i*38;ctx.fillStyle=i%2?'#e6dcc7':'#586477';ctx.fillRect(x,top+1,28,5);ctx.fillRect(x,top+LANE-6,28,5);}
  for(const x of [LEFT+14,LEFT+CROSS_WIDTH*CELL-14]){R(x-8,y-29,16,58,8,'#263347');for(let j=0;j<3;j++)oval(x,y-17+j*17,4,4,j===1?theme.light:'#8791a17a')}
  ctx.fillStyle='#fbea9695';for(let i=0;i<14;i++)ctx.fillRect(LEFT+i*48, y-1,26,3);
  ctx.save();ctx.beginPath();ctx.rect(LEFT,top,CROSS_WIDTH*CELL,LANE);ctx.clip();
  for(const o of crossObstacles(lane,elapsed)){
   const x=LEFT+o.x*CELL,w=o.len*CELL;
   const truck=lane.vehicle==='truck',taxi=lane.vehicle==='taxi',topCar=y-(truck?27:23),h=truck?54:46;
   ctx.save();ctx.shadowBlur=9;ctx.shadowColor='#121c2f9c';ctx.shadowOffsetY=5;R(x+4,topCar,w-8,h,9,lane.color);ctx.restore()
   const shade=ctx.createLinearGradient(x,topCar,x,topCar+h);shade.addColorStop(0,'#ffffff40');shade.addColorStop(1,'#10142545');R(x+6,topCar+2,w-12,h-4,8,shade)
   const bonnet=truck?lane.dir>0?x+w*.70:x+w*.04:lane.dir>0?x+w*.32:x+w*.18,glassW=w*(truck?.23:.44);
   if(truck){const cargoX=lane.dir>0?x+8:x+w*.30;R(cargoX,topCar+5,w*.63,h-10,5,'#ecf2ef');for(let k=0;k<4;k++)line(cargoX+10+k*(w*.63-20)/3,topCar+10,cargoX+10+k*(w*.63-20)/3,topCar+h-10,'#a5b9c0',1.5);}
   R(bonnet,topCar+4,glassW,h-8,7,'#d5f6ff')
   R(bonnet+5,topCar+9,glassW-10,h-18,5,'#4a728c')
   line(bonnet+glassW*.45,topCar+6,bonnet+glassW*.45,topCar+h-6,'#bce6f9',3)
   if(taxi){R(x+w*.43,y-7,w*.15,14,3,'#ffe67e');ctx.fillStyle='#333446';ctx.font='bold 7px system-ui';ctx.textAlign='center';ctx.fillText('TAXI',x+w*.50,y+3);}
   for(const wx of [x+w*.22,x+w*.76]){R(wx-8,topCar-2,16,8,3,'#171b29');R(wx-8,topCar+h-6,16,8,3,'#171b29')}
   const hx=lane.dir>0?x+w-13:x+7;
   R(hx,topCar+6,7,10,3,'#fff8bd');R(hx,topCar+h-16,7,10,3,'#fff8bd');
   ctx.save();ctx.globalAlpha=.2;ctx.fillStyle=theme.light;ctx.beginPath();const front=lane.dir>0?x+w-3:x+3;ctx.moveTo(front,topCar+5);ctx.lineTo(front+lane.dir*37,topCar-2);ctx.lineTo(front+lane.dir*37,topCar+h+2);ctx.lineTo(front,topCar+h-5);ctx.fill();ctx.restore();
   const bx=lane.dir>0?x+7:x+w-13;R(bx,topCar+7,6,10,2,'#b92e55');R(bx,topCar+h-17,6,10,2,'#b92e55')
  }
  ctx.restore()
 }
 function river(lane,y,elapsed){
  const top=y-LANE*.5,theme=districts[crossDistrict(lane.y)],grad=ctx.createLinearGradient(0,top,0,top+LANE);
  grad.addColorStop(0,theme.waterDeep);grad.addColorStop(.6,theme.water);grad.addColorStop(1,theme.waterDeep);
  ctx.fillStyle=grad;ctx.fillRect(LEFT,top,CROSS_WIDTH*CELL,LANE);
  for(let i=0;i<15;i++){
   const x=LEFT+((i*59+elapsed/50*lane.dir+90000)%(CELL*CROSS_WIDTH)),yy=top+11+(i*31)%55;
   ctx.strokeStyle='#baf7ff8b';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(x,yy,17,4,0,Math.PI*.15,Math.PI*.85);ctx.stroke();
  }
  ctx.save();ctx.beginPath();ctx.rect(LEFT,top,CROSS_WIDTH*CELL,LANE);ctx.clip();
  for(const o of crossObstacles(lane,elapsed)){
   const x=LEFT+o.x*CELL,w=o.len*CELL;
   oval(x+w*.5,y+20,w*.49,8,'#165b8c7d');
   if(lane.vehicle==='raft'){
    R(x+2,y-25,w-4,50,13,'#946232');
    for(let i=0;i<5;i++){R(x+5,y-23+9*i,w-10,8,4,i%2?'#dca25c':'#f1be77')}
    for(const at of [x+w*.16,x+w*.84])R(at-4,y-23,8,46,3,'#524436');
    for(const at of [x+12,x+w-12]){oval(at,y-20,5,5,'#fff9c9');oval(at,y+20,5,5,'#fff9c9')}continue;
   }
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
  ctx.clearRect(0,0,W,H);ctx.fillStyle=districts[crossDistrict(p.lane)].edge;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
  for(const lane of g.lanes){
   const y=base-lane.y*LANE;if(y<-LANE||y>H+LANE)continue;
   if(lane.type==='road')roadway(lane,y,elapsed);else if(lane.type==='river')river(lane,y,elapsed);else if(lane.type==='finish')goal(y);else lawn(lane,y,elapsed);
  }
  // All nearby avatars are visible; draw the local player last.
  g.players.forEach((o,i)=>{if(o.id!==id)drawChar(o,i,base,t)});drawChar(p,g.players.indexOf(p),base,t);
  // Feedback is anchored to the actual accepted server incident, not input.
  if(flash&&!reduced){const age=t-flash.at;if(age>=0&&age<800){const k=age/800,xx=LEFT+flash.x*CELL,yy=base-flash.lane*LANE,color=flash.kind==='splash'?'#c9faff':flash.kind==='crash'?'#ffcf5a':'#f9ffbc';ctx.save();ctx.globalAlpha=1-k;ctx.strokeStyle=color;ctx.lineWidth=4-2*k;ctx.beginPath();ctx.arc(xx,yy,20+35*k,0,Math.PI*2);ctx.stroke();for(let i=0;i<9;i++){const a=i*Math.PI*2/9;oval(xx+Math.cos(a)*(18+52*k),yy+Math.sin(a)*(12+30*k),3+2*(1-k),3,color)}ctx.restore()}}
  ctx.restore();
  let msg='';
  if(rawNow<g.startAt)msg='Prepárate';
  else if(p.finishAt!==null)msg='🏁 ¡Cruzaste la meta!';
  else if(p.respawnAt)msg=p.lastEvent?.kind==='splash'?'¡Al agua! Vuelves al último refugio.':'¡Chocaste! Vuelves al último refugio.';
  else if(p.lastEvent?.kind==='checkpoint'&&t-p.lastEvent.at<1350)msg='🚩 Refugio guardado · '+p.checkpoint+'/'+CROSS_FINISH;
  else if(p.lane===0)msg='Mueve el círculo o salta';
  const message=q('[data-cross-message]');
  if(message.textContent!==msg)message.textContent=msg;
  message.hidden=!msg;
  const enabled=canMove();root.querySelectorAll('[data-cross-dir]').forEach(b=>{if(b.disabled===enabled)b.disabled=!enabled});
  if(!enabled){held=null;queued=null;}else if(!busy&&(held||queued)&&performance.now()-lastSend>=CROSS_HOP_MS+12){const next=queued||held?.dir;queued=null;if(next)input(next);}
 }
 async function input(dir){
  if(!canMove())return;
  if(busy||performance.now()-lastSend<CROSS_HOP_MS+12){queued=dir;return}
  lastSend=performance.now();busy=true;
  try{await send({kind:'move',dir});Audio.sfx('jump')}catch{}finally{busy=false}
 }
 const handlers=new AbortController(),opts={signal:handlers.signal};
 stick(q('.cross-stick'),handlers.signal,(x,y)=>{
  if(!x&&!y){if(held?.id==='stick')held=queued=null;return}
  const dir=Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up'
  if(canMove()&&held?.dir!==dir){held={id:'stick',dir};input(dir)}
 })
 const halt=()=>{held=null;queued=null;gesture=null};
 root.querySelectorAll('[data-cross-dir]').forEach(b=>{
  b.addEventListener('pointerdown',e=>{e.preventDefault();if(held)return;held={id:e.pointerId,dir:b.dataset.crossDir};try{b.setPointerCapture(e.pointerId)}catch{}input(b.dataset.crossDir)},opts);
  const release=e=>{if(held?.id===e.pointerId)held=null};
  b.addEventListener('pointerup',release,opts);b.addEventListener('pointercancel',release,opts);b.addEventListener('lostpointercapture',release,opts);
  b.addEventListener('click',e=>{if(!e.detail)input(b.dataset.crossDir)},opts);
 });
 window.addEventListener('blur',halt,opts);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)halt()},opts);
 document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)||!directions[e.key])return;e.preventDefault();input(directions[e.key])},opts);
 cv.addEventListener('pointerdown',e=>{e.preventDefault();gesture={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};try{cv.setPointerCapture(e.pointerId)}catch{}},opts);
 cv.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.max(Math.abs(dx),Math.abs(dy))>=22){input(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');gesture.x=e.clientX;gesture.y=e.clientY;gesture.moved=true;}},opts);
 cv.addEventListener('pointerup',e=>{if(gesture?.id===e.pointerId){const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.max(Math.abs(dx),Math.abs(dy))>10)input(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');else if(!gesture.moved)input('up');gesture=null}},opts);
 cv.addEventListener('pointercancel',()=>{gesture=null;queued=null},opts);cv.addEventListener('lostpointercapture',()=>gesture=null,opts);
 refresh();draw();
 return {update(next){g=next;refresh()},destroy(){dead=true;cancelAnimationFrame(frame);handlers.abort();pics.clear();display.clear();root.replaceChildren()}}
}
