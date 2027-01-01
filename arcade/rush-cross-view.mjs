import {crossObstacleArt,CROSS_OBSTACLE_LABELS} from './cross-obstacle-art.mjs'
import {crossSpriteBank} from './cross-obstacle-sprites.mjs'
import {crossRunnerBank} from './cross-runner-sprites.mjs'
import {crossStickTransition,crossRenderProfile,crossSwipeDirection,crossMoveCue} from './cross-control.mjs'
import {CROSS_ROUTES,CROSS_PACES,crossRaceRank,crossPreview} from './cross-modern.mjs'
import {stick} from './stick.mjs'
import {avatarThumbnail,characterFor} from './characters.mjs'
import {crossObstacles,CROSS_WIDTH,CROSS_FINISH,CROSS_HOP_MS,CROSS_DISTRICTS,crossDistrict} from './rush-cross.mjs'
import {Audio} from './audio.mjs'
import {esc} from './ui.mjs'

const W=720,DEFAULT_H=typeof matchMedia==='function'&&matchMedia('(orientation:portrait)').matches?875:610,CELL=74,LANE=78,LEFT=(W-CELL*CROSS_WIDTH)/2;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),lerp=(a,b,t)=>a+(b-a)*t;
const palette=['#f6cf57','#5be8cd','#c99afa','#ff8d91','#7dbaff','#f9aa65'];
const districts=[
 {grass:'#76b85c',grassAlt:'#68a753',edge:'#b3d783',road:'#485465',roadDark:'#313b4b',water:'#61cfe4',waterDeep:'#2395b6',tree:'#46a355',flower:'#ffbd48',light:'#fff0a3'},
 {grass:'#71cda5',grassAlt:'#5cbe9c',edge:'#b5e3c5',road:'#526578',roadDark:'#344759',water:'#6becdc',waterDeep:'#2396ac',tree:'#219b83',flower:'#f7ef8d',light:'#b1f8f1'},
 {grass:'#595984',grassAlt:'#50527d',edge:'#8178ad',road:'#34364d',roadDark:'#292a3e',water:'#67a6f5',waterDeep:'#474296',tree:'#8b60d4',flower:'#fe98e5',light:'#f5adff'},
 {grass:'#91c46f',grassAlt:'#7ab769',edge:'#c6e9a9',road:'#615d76',roadDark:'#3b415c',water:'#72dce9',waterDeep:'#508bb4',tree:'#4cae85',flower:'#f4a4c9',light:'#ffe9ad'}
];
const directions={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};
export function crossRushView(root,initial,{id,send,now=Date.now,reduced=false,target=null}={}){
 let g=initial,modern=g.crossRules===3,H=DEFAULT_H,dead=false,busy=false,lastSend=-Infinity,queuedUntil=0,frame=0,lastEvent=-1,camera=0,gesture=null,held=null,queued=null,flash=null,zone=-1,watch=null,lastDraw=0,resizeObserver=null,renderDelta=16,renderScale=1,renderInterval=25,boardWidth=720;
 const pics=new Map(),display=new Map(),laneCache=new Map(),crowding=new Map(),sprites=g.crossFair?crossSpriteBank():null,runners=g.crossFair?crossRunnerBank():null;if(sprites)sprites.preload();if(runners)for(const p of g.players)runners.load(p.look);
 root.innerHTML=`<section class="cross-game ${modern?'cross-modern':''}">
   <div class="cross-overview"><div><span>🏁 META</span><strong data-cross-progress>0 / ${CROSS_FINISH}</strong></div><div class="cross-progress"><i></i></div><div><span>POSICIÓN</span><strong data-cross-rank>—</strong></div>${modern?'<div class="cross-own-score"><span>PUNTOS</span><strong data-cross-score>0</strong></div>':''}${modern&&target!=null?'<div class="cross-mark-live" data-cross-mark></div>':''}</div>
   <div class="cross-district"><strong data-cross-zone></strong><span data-cross-zone-tip></span><span data-cross-checkpoint></span>${modern&&g.crossFair?'<span data-cross-best></span>':''}${modern&&g.crossFair?'<span data-cross-position></span>':''}${modern?'<span data-cross-falls></span>':''}</div>
   ${modern?'<div class="cross-route-line"><b data-cross-route-label></b><span data-cross-hint></span><button type="button" data-cross-watch hidden>Ver rival</button></div>':''}
   <div class="cross-stage"><canvas width="${W}" height="${H}" aria-label="Camino de obstáculos de Cruza el caos"></canvas>
   <div class="cross-message" data-cross-message role="status"></div>${g.crossFair?'<div class="cross-lineup" hidden><div class="cross-lineup-head"><small>SALIDA COMÚN</small><strong data-cross-lineup-count>3</strong><b>Todos comienzan al llegar a cero</b></div><div class="cross-lineup-grid"></div></div>':''}<div class="cross-legend"><span class="cross-legend-road">⛔ Calle: esquiva</span><span class="cross-legend-water">✓ Río: súbete</span><span class="cross-legend-safe">🚩 Refugio</span></div></div>
   <div class="cross-controls">
    <div class="cross-stick" role="group" aria-label="Joystick de salto"></div>
    <div class="cross-dpad" role="group" aria-label="Controles de dirección"><button type="button" data-cross-dir="up" aria-label="Avanzar">↑ <small>Saltar</small></button><button type="button" data-cross-dir="left" aria-label="Izquierda">←</button><button type="button" data-cross-dir="down" aria-label="Retroceder">↓</button><button type="button" data-cross-dir="right" aria-label="Derecha">→</button></div>
    <div class="cross-info"><b>Salta con cuidado</b><small>${g.crossFair?'✓ Libre · × espera. Mantén el joystick para saltos continuos.':'Mantén el joystick o usa las flechas. Desliza en el mapa para saltar.'}</small><span data-cross-misses></span></div>
   </div>
  </section>`;
 const q=s=>root.querySelector(s),cv=q('canvas');let ctx=cv.getContext('2d');const gameEl=q('.cross-game'),message=q('[data-cross-message]'),hintEl=q('[data-cross-hint]'),lineupEl=q('.cross-lineup'),lineupCount=q('[data-cross-lineup-count]'),dirButtons=[...root.querySelectorAll('[data-cross-dir]')];
 if(g.crossFair){const own=g.players.find(p=>p.id===id),others=g.players.filter(p=>p.id!==id&&!p.left),show=[own,...others.slice(0,3)].filter(Boolean),grid=q('.cross-lineup-grid');grid.innerHTML=show.map((p,i)=>'<div class="cross-lineup-player '+(p.id===id?'mine':'')+'"><div><img src="'+esc(avatarThumbnail(p.look))+'" alt=""></div><b>'+esc(p.id===id?'TÚ':String(p.name||'Rival').slice(0,12))+'</b><small>'+(p.id===id?'Jugador':p.bot?'CPU':'Jugador')+'</small></div>').join('')+(others.length>3?'<span class="cross-lineup-more">+'+(others.length-3)+' corredores</span>':'');}
 const inPulse=modern&&!!root.closest?.('.pulso')
 if(inPulse)q('.cross-route-line').append(q('.cross-legend'))
 function self(){return g?.players?.find(p=>p.id===id)}
 function canMove(){const p=self(),t=now();return !!p&&!g.finished&&!p.left&&p.finishAt==null&&!p.respawnAt&&t>=g.startAt&&t<g.endAt}
 function readyMove(){const p=self();return canMove()&&(!modern||!p.hop&&now()>=(p.nextMoveAt||0))}
 function refresh(){
  const p=self();if(!p)return;
  const players=[...g.players].filter(a=>!a.left).sort((a,b)=>b.score-a.score);
  const rank=modern?crossRaceRank(g.players,id,g.startAt):players.findIndex(a=>a.id===id)+1;
  q('[data-cross-progress]').textContent=p.best+' / '+CROSS_FINISH;const section=gameEl;section.dataset.crossPlayerLane=String(p.lane);section.dataset.crossPlayerX=Number(p.x).toFixed(2);section.dataset.crossPlayerHops=String(p.moveSeq??p.hops??0);section.dataset.crossPlayerFalls=String(p.misses||0);
  q('[data-cross-rank]').textContent=(rank||'—')+' / '+players.length;const position=q('[data-cross-position]');if(position)position.textContent='🏆 '+(rank||'—')+'/'+players.length;
  if(modern){q('[data-cross-score]').textContent=p.score.toLocaleString('es-CL');const mark=q('[data-cross-mark]');if(mark){mark.textContent=p.score>=target?(p.score===target?'🎯 Marca igualada':'🎯 Marca superada'):'🎯 Faltan '+(target-p.score).toLocaleString('es-CL')+' pts';}q('[data-cross-falls]').textContent='💥 '+p.misses;const route=CROSS_ROUTES[g.route];q('[data-cross-route-label]').textContent=route.icon+' '+route.name+' · '+CROSS_PACES[g.pace].name;const btn=q('[data-cross-watch]'),active=g.players.filter(x=>!x.left&&x.id!==id&&x.finishAt==null);btn.hidden=p.finishAt==null||!active.length;if(watch&&!active.some(x=>x.id===watch))watch=null;btn.textContent=watch?(active.at(-1)?.id===watch?'Volver a meta':'Ver siguiente rival'):'Ver rival';}
  const d=crossDistrict(p.lane);
  if(zone!==d){zone=d;q('[data-cross-zone]').textContent=CROSS_DISTRICTS[d].icon+' '+CROSS_DISTRICTS[d].name;q('[data-cross-zone-tip]').textContent=CROSS_DISTRICTS[d].label;}
  q('[data-cross-checkpoint]').textContent=g.crossFair?'🚩 R'+p.checkpoint:'🚩 '+p.checkpoint+' / '+CROSS_FINISH;const bestBadge=q('[data-cross-best]');if(bestBadge)bestBadge.textContent='🏁 '+p.best+'/'+CROSS_FINISH;
  q('[data-cross-misses]').textContent=p.misses?'💥 '+p.misses+' '+(p.misses===1?'caída':'caídas'):'✨ ¡Sin caídas!';
  q('.cross-progress i').style.width=100*p.best/CROSS_FINISH+'%';
  const e=p.lastEvent;
  if(e&&(modern?e.seq:e.at)!==lastEvent){
   const isFresh=now()-e.at<1500;lastEvent=modern?e.seq:e.at;
   if(['crash','splash','checkpoint','finish'].includes(e.kind))flash={kind:e.kind,at:e.at,x:p.x,lane:p.lane};
   if(modern){if(isFresh){const sound={hop:'cross-hop',crash:'cross-crash',splash:'cross-splash',checkpoint:'cross-checkpoint',finish:'cross-finish',return:'cross-return'}[e.kind];if(sound)Audio.sfx(sound)}}else{if(e.kind==='crash'||e.kind==='splash')Audio.sfx('wrong');if(e.kind==='checkpoint')Audio.sfx('correct');if(e.kind==='finish')Audio.sfx('win');}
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
 function laneTheme(lane){const d=districts[crossDistrict(lane.y)];if(!modern)return d;
  if(g.route==='lagoon')return {...d,grass:'#73caa0',grassAlt:'#5caf91',edge:'#97e6c3',tree:'#227d6d',water:'#6af3e5',waterDeep:'#187fa4',flower:'#ffda72',light:'#cffff0'};
  if(g.route==='festival')return {...d,grass:crossDistrict(lane.y)%2?'#7777ad':'#7e91a9',grassAlt:'#64789d',edge:'#ada6d1',tree:'#a66ece',road:'#454266',roadDark:'#2f3155',water:'#888ee4',waterDeep:'#474293',flower:'#ffacd6',light:'#ffe3aa'};
  return d;
 }
 function cachedLane(lane,y,kind,paint){if(!modern){paint(lane,y);return;}
  const key=kind+':'+lane.y;let surface=laneCache.get(key);if(!surface){surface=document.createElement('canvas');surface.width=Math.round(W*renderScale);surface.height=Math.round(LANE*renderScale);const original=ctx;ctx=surface.getContext('2d');ctx.setTransform(renderScale,0,0,renderScale,0,0);try{paint(lane,LANE/2)}finally{ctx=original}laneCache.set(key,surface)}ctx.drawImage(surface,0,y-LANE/2,W,LANE);
 }
 function lawn(lane,y,t){
  const top=y-LANE*.5,theme=laneTheme(lane);
  const grad=ctx.createLinearGradient(0,top,0,top+LANE);grad.addColorStop(0,theme.grass);grad.addColorStop(1,theme.grassAlt);ctx.fillStyle=grad;ctx.fillRect(LEFT,top,CROSS_WIDTH*CELL,LANE);
  ctx.fillStyle=theme.edge;ctx.fillRect(LEFT,top+1,CROSS_WIDTH*CELL,4);ctx.fillRect(LEFT,top+LANE-4,CROSS_WIDTH*CELL,4);
  for(let i=0;i<CROSS_WIDTH;i++)if(i%2===0){ctx.fillStyle='#ffffff09';ctx.fillRect(LEFT+i*CELL,top,CELL,LANE)}
  // Little gardens and flowers intentionally frame the path, not block it.
  for(let i=0;i<11;i++){const x=LEFT+14+i*62+Math.sin(lane.y+i)*8,yy=top+11+((i*29+lane.y*7)%19);
   oval(x,yy,3,2,theme.tree); if((i+lane.y)%4===0){oval(x,yy,5,4,theme.flower);oval(x,yy,2,2,theme.light)}
   if(i%3===0){oval(x+9,y+19,4,2,theme.tree);oval(x+4,y+25,2,3,theme.tree)}}
  for(const x of [LEFT-7,LEFT+CROSS_WIDTH*CELL+7]){
   oval(x,y+12,24,9,'#2b65456b');R(x-4,y-11,8,25,3,'#855439');if(modern&&g.route==='lagoon'){for(let j=0;j<5;j++){const a=(j-2)*.72;oval(x+Math.sin(a)*14,y-15-Math.cos(a)*5,15,5,theme.tree)}}else if(modern&&g.route==='festival'){R(x-7,y-27,14,25,5,theme.tree);oval(x,y-25,9,10,theme.flower);oval(x,y-24,5,6,theme.light)}else{oval(x,y-12,19,20,theme.tree);oval(x-6,y-19,15,16,theme.grass);oval(x+8,y-18,12,14,theme.edge);}
  }
  if(g.crossFair&&lane.y===0){for(let i=0;i<24;i++){ctx.fillStyle=i%2?'#eef8df':'#23594c';ctx.fillRect(LEFT+i*(CROSS_WIDTH*CELL/24),top+4,CROSS_WIDTH*CELL/24,8);}R(W/2-70,top+11,140,21,8,'#17483f');ctx.fillStyle='#faffed';ctx.textAlign='center';ctx.font='900 '+(boardWidth<420?20:14)+'px system-ui';ctx.fillText('SALIDA',W/2,top+26);}
  if(lane.y!==0&&lane.type!=='finish'){
   // Checkpoint banners make safe islands unmistakable even on a phone.
   for(const x of [LEFT+35,LEFT+CROSS_WIDTH*CELL-35]){line(x,y-23,x,y+22,'#f7ecd5',3);ctx.fillStyle=theme.flower;ctx.beginPath();ctx.moveTo(x,y-23);ctx.lineTo(x+18,y-17);ctx.lineTo(x,y-10);ctx.fill();}
   const compact=boardWidth<420,refW=compact?150:110;R(W/2-refW/2,top+4,refW,compact?25:21,10,'#173b3b95');ctx.fillStyle='#efffcf';ctx.font='bold '+(compact?20:12)+'px system-ui';ctx.textAlign='center';ctx.fillText('REFUGIO '+lane.y,W/2,top+(compact?23:19));
  }
 }
 function roadBase(lane,y){
  const top=y-LANE*.5,theme=laneTheme(lane);
  const grad=ctx.createLinearGradient(0,top,0,top+LANE);grad.addColorStop(0,theme.road);grad.addColorStop(.5,theme.roadDark);grad.addColorStop(1,theme.road);
  ctx.fillStyle=grad;ctx.fillRect(LEFT,top,CROSS_WIDTH*CELL,LANE);
  ctx.fillStyle='#e6dcc7';ctx.fillRect(LEFT,top+1,CROSS_WIDTH*CELL,5);ctx.fillRect(LEFT,top+LANE-6,CROSS_WIDTH*CELL,5);
  for(let i=0;i<18;i++){const x=LEFT+i*38;ctx.fillStyle=i%2?'#e6dcc7':'#586477';ctx.fillRect(x,top+1,28,5);ctx.fillRect(x,top+LANE-6,28,5);}
  for(const x of [LEFT+14,LEFT+CROSS_WIDTH*CELL-14]){R(x-8,y-29,16,58,8,'#263347');for(let j=0;j<3;j++)oval(x,y-17+j*17,4,4,j===1?theme.light:'#8791a17a')}
  ctx.fillStyle='#fbea9695';for(let i=0;i<14;i++)ctx.fillRect(LEFT+i*48, y-1,26,3);
  if(g.crossFair){for(let i=0;i<16;i++){ctx.fillStyle=i%2?'#e16566':'#f8ded0';ctx.fillRect(LEFT+i*42,top+1,32,4);ctx.fillRect(LEFT+i*42,top+LANE-5,32,4);}}
 }
 function roadway(lane,y,elapsed){
  const top=y-LANE*.5,theme=laneTheme(lane);cachedLane(lane,y,'road',roadBase);
  ctx.save();ctx.beginPath();ctx.rect(LEFT,top,CROSS_WIDTH*CELL,LANE);ctx.clip();
  for(const o of crossObstacles(lane,elapsed)){
   const x=LEFT+o.x*CELL,w=o.len*CELL;
   if(g.crossFair){if(!sprites?.draw(ctx,lane,x,y,w,boardWidth<420))crossObstacleArt(ctx,lane,x,y,w);continue;}
   const bus=lane.vehicle==='bus',truck=lane.vehicle==='truck'||bus,taxi=lane.vehicle==='taxi',topCar=y-(truck?27:23),h=truck?54:46;
   ctx.save();ctx.shadowBlur=9;ctx.shadowColor='#121c2f9c';ctx.shadowOffsetY=5;R(x+4,topCar,w-8,h,9,lane.color);ctx.restore()
   const shade=ctx.createLinearGradient(x,topCar,x,topCar+h);shade.addColorStop(0,'#ffffff40');shade.addColorStop(1,'#10142545');R(x+6,topCar+2,w-12,h-4,8,shade)
   const bonnet=truck?lane.dir>0?x+w*.70:x+w*.04:lane.dir>0?x+w*.32:x+w*.18,glassW=w*(truck?.23:.44);
   if(bus){R(x+5,topCar+3,w-10,h-6,8,'#f4dc75');for(let j=0;j<4;j++){const wx=x+10+j*(w-23)/4;R(wx,topCar+7,Math.max(8,(w-26)/4-4),h-14,4,'#42657b')}R(x+w*.42,y-6,w*.16,12,3,'#203244');ctx.fillStyle='#fff3b4';ctx.font='bold 8px system-ui';ctx.textAlign='center';ctx.fillText('BUS',x+w*.5,y+3)}else if(truck){const cargoX=lane.dir>0?x+8:x+w*.30;R(cargoX,topCar+5,w*.63,h-10,5,'#ecf2ef');for(let k=0;k<4;k++)line(cargoX+10+k*(w*.63-20)/3,topCar+10,cargoX+10+k*(w*.63-20)/3,topCar+h-10,'#a5b9c0',1.5);}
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
 function riverBase(lane,y){
  const top=y-LANE*.5,theme=laneTheme(lane),grad=ctx.createLinearGradient(0,top,0,top+LANE);
  grad.addColorStop(0,g.crossFair?'#125a94':theme.waterDeep);grad.addColorStop(.6,g.crossFair?'#19a6cd':theme.water);grad.addColorStop(1,g.crossFair?'#12638e':theme.waterDeep);
  ctx.fillStyle=grad;ctx.fillRect(LEFT,top,CROSS_WIDTH*CELL,LANE);
  if(g.crossFair){ctx.fillStyle='#91eaff';ctx.fillRect(LEFT,top+1,CROSS_WIDTH*CELL,3);ctx.fillRect(LEFT,top+LANE-4,CROSS_WIDTH*CELL,3);}
 }
 function river(lane,y,elapsed){
  const top=y-LANE*.5;cachedLane(lane,y,'river',riverBase);
  for(let i=0;i<15;i++){
   const x=LEFT+((i*59+elapsed/50*lane.dir+90000)%(CELL*CROSS_WIDTH)),yy=top+11+(i*31)%55;
   ctx.strokeStyle='#baf7ff8b';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(x,yy,17,4,0,Math.PI*.15,Math.PI*.85);ctx.stroke();
  }
  ctx.save();ctx.beginPath();ctx.rect(LEFT,top,CROSS_WIDTH*CELL,LANE);ctx.clip();
  for(const o of crossObstacles(lane,elapsed)){
   const x=LEFT+o.x*CELL,w=o.len*CELL;
   if(g.crossFair){if(!sprites?.draw(ctx,lane,x,y,w,boardWidth<420))crossObstacleArt(ctx,lane,x,y,w);continue;}
   oval(x+w*.5,y+20,w*.49,8,'#165b8c7d');
   if(lane.vehicle==='ferry'){R(x+2,y-25,w-4,50,14,'#defff5');R(x+6,y-21,w-12,42,11,'#53a6b5');R(x+w*.27,y-16,w*.46,32,9,'#eef8da');R(x+w*.34,y-12,w*.32,24,6,'#426777');for(const at of [x+14,x+w-14]){oval(at,y-15,6,6,'#ffe99e');oval(at,y+15,6,6,'#ffe99e')}continue;}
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
  if(modern){for(const x of [LEFT+42,LEFT+CROSS_WIDTH*CELL-42]){R(x-7,y-53,14,62,5,'#e9f8ff');R(x-10,y-56,20,8,3,'#f3c45b')}R(LEFT+50,y-53,CROSS_WIDTH*CELL-100,16,7,'#4d4a9f');}
  R(W/2-90,y-34,180,25,10,'#f8d95d');ctx.fillStyle='#243044';ctx.font='900 '+(boardWidth<420?24:17)+'px system-ui';ctx.textAlign='center';ctx.fillText('META  ★',W/2,y-16)
 }
 function drawChar(p,i,base,ts){
  if(p.left||p.finishAt!==null&&(!modern||p.id!==id||watch))return;
  let x=p.x,py=p.lane;
  if(modern&&!p.hop&&!p.respawnAt&&p.finishAt==null&&g.lanes[p.lane]?.type==='river'){const lane=g.lanes[p.lane],elapsed=clamp(ts-(p.groundAt??g.simAt??ts),0,400);x=clamp(x+lane.dir*lane.speed*elapsed/1000,.24,CROSS_WIDTH-.24);}
  // Use the accepted jump timestamps to interpolate from the previous tile.
  if(modern&&p.hop){const h=p.hop,k=clamp((ts-h.at)/(h.landAt-h.at),0,1),eased=reduced?k:1-(1-k)*(1-k);x=lerp(h.from.x,h.x,eased);py=lerp(h.from.lane,h.lane,eased);}
  else if(!modern&&!reduced&&p.hopFrom&&p.hopAt){
   const k=clamp((ts-p.hopAt)/145,0,1),eased=1-(1-k)*(1-k);
   x=lerp(p.hopFrom.x,p.x,eased);py=lerp(p.hopFrom.lane,p.lane,eased)
  }
  const d=display.get(p.id)||{x,py};
  if(!reduced&&Math.abs(d.py-py)<2&&!p.respawnAt){d.x=lerp(d.x,x,1-Math.exp(-renderDelta/70));d.py=lerp(d.py,py,1-Math.exp(-renderDelta/55))}else {d.x=x;d.py=py}
  display.set(p.id,d);
  const crowded=modern&&!p.respawnAt&&(crowding.get(p.lane+':'+Math.round(p.x*5))||0)>1;const shift=crowded&&p.id!==id?((i%5)-2)*23:0;
  const xx=LEFT+d.x*CELL+shift,yy=base-d.py*LANE+(modern&&p.finishAt!=null?18:0);
  if(yy<-54||yy>H+38)return;
  const mine=p.id===id,watched=modern&&watch===p.id,c=mine?'#ffdf59':watched?'#b5edff':palette[i%palette.length];
  const hop=!reduced&&(modern?p.hop:p.hopAt)?Math.sin(Math.PI*clamp((ts-p.hopAt)/(modern?CROSS_HOP_MS:160),0,1))*(modern?21:14):0;
  if(p.respawnAt){ctx.save();ctx.globalAlpha=.65;ctx.font='38px system-ui';ctx.textAlign='center';ctx.fillText(p.lastEvent?.kind==='splash'?'💦':'💫',xx,yy);ctx.restore();return}
  oval(xx,yy+18,23,8,'#1927395a');
  if(g.crossFair&&runners?.draw(ctx,p.look,xx,yy-hop+21,!!p.hop&&!reduced,mine||watched)){
   // The sprite is a complete character, not a flat portrait. Its foot ring
   // preserves the selected player's color and is centered on the collision tile.
   ctx.save();ctx.strokeStyle=mine?'#fff36b':watched?'#c2f6ff':p.look?.color||c;ctx.lineWidth=mine?3:2;ctx.beginPath();ctx.ellipse(xx,yy+18,mine?23:19,7,0,0,Math.PI*2);ctx.stroke();ctx.restore();
   const top=yy-hop-(mine||watched?51:43);
   if(mine||watched){const compact=boardWidth<420,w=compact?44:30,h=compact?23:15;R(xx-w/2,top-h+2,w,h,6,mine?'#71531c':'#164d63');ctx.font='900 '+(compact?21:11)+'px system-ui';ctx.textAlign='center';ctx.fillStyle='#fffbd2';ctx.fillText(mine?'TÚ':'CPU',xx,top-2)}
   if((!mine&&g.players.length<=8&&!crowded)||watched){const compact=boardWidth<420,name=(p.name||'Rival').slice(0,compact?7:10)+(p.bot&&!compact?' · CPU':'');ctx.font='bold '+(compact?18:12)+'px system-ui';ctx.textAlign='center';const tw=ctx.measureText(name).width;R(xx-tw/2-4,yy+23,tw+8,compact?21:15,6,'#263645e8');ctx.fillStyle='#fff';ctx.fillText(name,xx,yy+(compact?38:34))}
   return
  }
  const r=modern?(mine||watched?20:17):(mine?27:21),cy=yy-hop-(modern?7:0);
  if(modern){const body=mine?'#ffdf59':(p.look?.color||c);oval(xx-9,yy-hop+18,7,5,'#283a50');oval(xx+9,yy-hop+18,7,5,'#283a50');R(xx-15,yy-hop-7,30,27,10,body);R(xx-13,yy-hop-5,26,9,5,'#ffffff35');oval(xx-16,yy-hop+5,6,8,body);oval(xx+16,yy-hop+5,6,8,body);line(xx-7,yy-hop+1,xx-7,yy-hop+12,'#ffffff75',2);line(xx+7,yy-hop+1,xx+7,yy-hop+12,'#ffffff75',2);}
  ctx.save();ctx.shadowBlur=mine||watched?17:7;ctx.shadowColor=mine?'#ffeb95':watched?'#bcf8ff':'#20294366';
  oval(xx,cy,r+3,r+3,c);ctx.restore()
  ctx.save();ctx.beginPath();ctx.arc(xx,cy,r,0,Math.PI*2);ctx.clip();
  ctx.fillStyle='#ebfff1';ctx.fillRect(xx-r,cy-r,r*2,r*2);const pic=picture(p);
  if(pic)ctx.drawImage(pic,xx-r,cy-r,r*2,r*2);
  else {ctx.textAlign='center';ctx.font='bold '+(mine?31:24)+'px system-ui';ctx.fillText(characterFor(p.look).emoji||'🐸',xx,cy+10)}
  ctx.restore();ctx.strokeStyle=mine?'#fff9cc':c;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(xx,cy,r,0,Math.PI*2);ctx.stroke();
  if(mine||watched){ctx.fillStyle=mine?'#fff8c7':'#d4ffff';ctx.beginPath();ctx.moveTo(xx,cy-r-4);ctx.lineTo(xx-7,cy-r-13);ctx.lineTo(xx+7,cy-r-13);ctx.fill()}
  if((!mine&&g.players.length<=8)||watched){ctx.font='bold 12px system-ui';const name=(p.name||'Rival').slice(0,watched?20:10)+(p.bot?' · CPU':''),tw=ctx.measureText(name).width;R(xx-tw/2-5,cy+r+3,tw+10,17,6,'#263645d9');ctx.fillStyle='white';ctx.textAlign='center';ctx.fillText(name,xx,cy+r+15)}
 }
 function resize(){if(!modern||dead)return;const stage=q('.cross-stage'),w=stage.clientWidth,h=stage.clientHeight;if(w<40||h<40)return;if((boardWidth<420)!==(w<420))laneCache.clear();boardWidth=w;const proposed=clamp(Math.round(W*h/w),365,1100),profile=crossRenderProfile({width:w,dpr:window.devicePixelRatio,memory:navigator.deviceMemory,cores:navigator.hardwareConcurrency,reduced});renderInterval=profile.interval;if(Math.abs(proposed-H)>5||Math.abs(profile.scale-renderScale)>.05||cv.width!==Math.round(W*renderScale)){H=proposed;renderScale=profile.scale;cv.width=Math.round(W*renderScale);cv.height=Math.round(H*renderScale);ctx=cv.getContext('2d');ctx.setTransform(renderScale,0,0,renderScale,0,0);laneCache.clear();camera=clamp((self()?.lane||0)-1.75,-.5,FMAX());}}
 function FMAX(){return CROSS_FINISH-Math.min(5.5,(H-95)/LANE)}
 function draw(){
  if(dead)return;frame=requestAnimationFrame(draw);if(!ctx||!g?.lanes)return;
  const perf=performance.now();if(modern&&perf-lastDraw<renderInterval-.7)return;renderDelta=clamp(perf-lastDraw,10,100);lastDraw=perf;
  const p=self();if(!p)return;
  const viewed=watch?g.players.find(x=>x.id===watch&&!x.left&&x.finishAt==null)||p:p;
  const rawNow=now();const currentPhase=rawNow<g.startAt?'countdown':g.finished?'done':'active';if(gameEl.dataset.crossPhase!==currentPhase)gameEl.dataset.crossPhase=currentPhase;const t=clamp(rawNow,g.startAt,g.endAt),visual=Math.min(t,(g.simAt||g.startAt)+350),elapsed=visual-g.startAt;
  const focusLane=viewed.hop?lerp(viewed.hop.from.lane,viewed.hop.lane,clamp((t-viewed.hop.at)/CROSS_HOP_MS,0,1)):viewed.lane;
  const target=clamp(focusLane-1.75,-.5,modern?FMAX():CROSS_FINISH-5.5);
  camera=reduced?target:lerp(camera,target,1-Math.exp(-renderDelta/170));
  const base=H-52+camera*LANE;
  ctx.clearRect(0,0,W,H);ctx.fillStyle=modern?CROSS_ROUTES[g.route].palette[2]:districts[crossDistrict(p.lane)].edge;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
  for(const lane of g.lanes){
   const y=base-lane.y*LANE;if(y<-LANE||y>H+LANE)continue;
   if(lane.type==='road')roadway(lane,y,elapsed);else if(lane.type==='river')river(lane,y,elapsed);else if(lane.type==='finish')goal(y);else if(modern)cachedLane(lane,y,'park',lawn);else lawn(lane,y,elapsed);
  }
  if(modern&&readyMove()&&viewed===p){const next=crossPreview(g,p,queued||held?.dir||'up',t);if(next){const x=LEFT+next.x*CELL,y=base-next.lane*LANE;ctx.save();ctx.strokeStyle=next.safe?'#b8ffce':'#ffb770';ctx.lineWidth=3;ctx.setLineDash([6,5]);ctx.strokeRect(x-CELL*.36,y-LANE*.34,CELL*.72,LANE*.68);if(g.crossFair){ctx.setLineDash([]);ctx.fillStyle=next.safe?'#145d3dcc':'#822a3dcc';ctx.beginPath();const badge=boardWidth<420?32:24;if(ctx.roundRect)ctx.roundRect(x-badge/2,y-LANE*.34-badge/2,badge,badge,7);else ctx.rect(x-badge/2,y-LANE*.34-badge/2,badge,badge);ctx.fill();ctx.fillStyle='#fff';ctx.font='900 '+(boardWidth<420?24:17)+'px system-ui';ctx.textAlign='center';ctx.fillText(next.safe?'✓':'×',x,y-LANE*.34+(boardWidth<420?8:6))}ctx.restore();const hint=hintEl,lane=g.lanes[next.lane],hintKind=lane?.type==='river'?'Río · '+(CROSS_OBSTACLE_LABELS[lane.vehicle]||'plataforma'):lane?.type==='road'?'Calle · '+(CROSS_OBSTACLE_LABELS[lane.vehicle]||'esquiva'):lane?.type==='finish'?'Meta':'Refugio',label=g.crossFair?(next.safe?'✓ Libre · ':'⛔ Espera · ')+hintKind:next.safe?'Próximo salto: libre':'Próximo salto: espera';if(hint.textContent!==label)hint.textContent=label;}}else if(modern)hintEl.textContent=watch?'Viendo '+viewed.name:p.finishAt!=null?'Meta alcanzada':p.respawnAt?'Regresando al refugio':p.hop?'Saltando':'';
  // All nearby avatars are visible; draw the local player last.
  crowding.clear();if(modern){for(const o of g.players){if(!o.left&&o.finishAt==null){const k=o.lane+':'+Math.round(o.x*5);crowding.set(k,(crowding.get(k)||0)+1)}}const groups=new Map();g.players.forEach((o,i)=>{if(o.id===id||o.id===watch||o.left||o.finishAt!=null)return;const k=o.hop?'hop-'+i:o.lane+':'+Math.round(o.x*5);const list=groups.get(k)||[];list.push([o,i]);groups.set(k,list)});for(const list of groups.values()){for(const [o,i] of list.slice(0,4))drawChar(o,i,base,t);if(g.crossFair&&list.length>1&&!list[0][0].hop){const o=list[0][0],xx=LEFT+o.x*CELL,yy=base-o.lane*LANE+30,tag=list.every(([p])=>p.bot)?list.length+' CPU':list.length+' rivales';if(yy>0&&yy<H){ctx.font='900 12px system-ui';ctx.textAlign='center';const tw=ctx.measureText(tag).width;R(xx-tw/2-5,yy-10,tw+10,17,6,'#233b48e8');ctx.fillStyle='#fff';ctx.fillText(tag,xx,yy+3)}}if(list.length>4){const o=list[0][0],x=LEFT+o.x*CELL+40,y=base-o.lane*LANE-25;R(x-15,y-9,30,18,7,'#254655ee');ctx.fillStyle='#fff6bf';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('+'+(list.length-4),x,y+4)}}}else g.players.forEach((o,i)=>{if(o.id!==id)drawChar(o,i,base,t)});if(watch&&viewed!==p)drawChar(viewed,g.players.indexOf(viewed),base,t);else drawChar(p,g.players.indexOf(p),base,t);
  // Feedback is anchored to the actual accepted server incident, not input.
  if(flash&&!reduced){const age=t-flash.at;if(age>=0&&age<800){const k=age/800,xx=LEFT+flash.x*CELL,yy=base-flash.lane*LANE,color=flash.kind==='splash'?'#c9faff':flash.kind==='crash'?'#ffcf5a':'#f9ffbc';ctx.save();ctx.globalAlpha=1-k;ctx.strokeStyle=color;ctx.lineWidth=4-2*k;ctx.beginPath();ctx.arc(xx,yy,20+35*k,0,Math.PI*2);ctx.stroke();for(let i=0;i<9;i++){const a=i*Math.PI*2/9;oval(xx+Math.cos(a)*(18+52*k),yy+Math.sin(a)*(12+30*k),3+2*(1-k),3,color)}ctx.restore()}}
  ctx.restore();
  let msg='';
  if(lineupEl){const waiting=rawNow<g.startAt;lineupEl.hidden=!waiting;if(waiting){const n=lineupCount,value=Math.max(1,Math.ceil((g.startAt-rawNow)/1000));if(n.textContent!==String(value))n.textContent=value}}
  if(rawNow<g.startAt)msg='Todos salen juntos · '+Math.ceil((g.startAt-rawNow)/1000);
  else if(g.crossFair&&rawNow-g.startAt<700)msg='¡YA! Comienza la carrera';
  else if(p.finishAt!==null)msg=modern&&watch?'Viendo '+viewed.name:modern?'🏁 Meta alcanzada · '+((p.finishAt-g.startAt)/1000).toFixed(2)+' s':'🏁 ¡Cruzaste la meta!';
  else if(p.respawnAt)msg=p.lastEvent?.kind==='splash'?'¡Al agua! Vuelves al último refugio.':'¡Chocaste! Vuelves al último refugio.';
  else if(p.lastEvent?.kind==='checkpoint'&&t-p.lastEvent.at<1350)msg='🚩 Refugio guardado · '+p.checkpoint+'/'+CROSS_FINISH;
  else if(p.lane===0&&!p.hop&&(!inPulse||rawNow-g.startAt<3200))msg='Mantén el joystick o usa las flechas';
  if(message.textContent!==msg)message.textContent=msg;
  message.hidden=!msg;
  const enabled=canMove()&&!document.querySelector('dialog[open]');dirButtons.forEach(b=>{if(b.disabled===enabled)b.disabled=!enabled;if(g.crossFair){const ready=enabled&&readyMove(),cue=crossMoveCue(ready?crossPreview(g,p,b.dataset.crossDir,t):null,ready);if(b.dataset.crossSafety!==cue){b.dataset.crossSafety=cue;const desc={safe:'Salto previsto libre',danger:'Peligro previsto, espera',blocked:'Límite del mapa',wait:'Espera el salto actual'}[cue];b.setAttribute('aria-description',desc);b.title=desc}}});
  if(!enabled){
   if(g.finished||p.finishAt!=null||p.left||document.querySelector('dialog[open]'))held=null
   queued=null
  }else{
   if(queued&&rawNow>queuedUntil)queued=null
   const repeat=held&&rawNow>=held.repeatAt
   if(!busy&&(queued||repeat)&&(modern?readyMove():performance.now()-lastSend>=CROSS_HOP_MS+12)){
    input(queued||held.dir)
   }
  }
 }
 async function input(dir){
  if(!canMove()||document.querySelector('dialog[open]'))return;
  if(busy||(modern?!readyMove():performance.now()-lastSend<CROSS_HOP_MS+12)){queued=dir;queuedUntil=now()+450;return}
  queued=null
  if(held)held.repeatAt=Math.max(held.repeatAt,now()+250)
  lastSend=performance.now();busy=true;
  try{await send({kind:'move',dir,...(modern?{seq:self().moveSeq}:{})});if(!modern)Audio.sfx('jump')}catch{if(modern)queued=null}finally{busy=false}
 }
 const handlers=new AbortController(),opts={signal:handlers.signal};
 const pad=q('.cross-stick')
 stick(pad,handlers.signal,(x,y,cancel)=>{
  const transition=crossStickTransition(x,y,held,queued,cancel),dir=transition.dir;held=transition.held;queued=transition.queued;
  if(!dir){delete pad.dataset.axis;return}
  pad.dataset.axis=dir
  if(held?.id==='stick'&&held.dir===dir)return
  if(g.finished||self()?.finishAt!=null)return
  held={id:'stick',dir,repeatAt:Math.max(now(),g.startAt)+350}
  if(canMove())input(dir)
  else held.repeatAt=g.startAt
 },true)
 pad.insertAdjacentHTML('beforeend','<span aria-hidden="true">▲</span><span aria-hidden="true">▶</span><span aria-hidden="true">▼</span><span aria-hidden="true">◀</span>')
 const halt=()=>{held=null;queued=null;gesture=null};
 root.querySelectorAll('[data-cross-dir]').forEach(b=>{
  b.addEventListener('pointerdown',e=>{e.preventDefault();if(held&&held.id!=='stick')return;held={id:e.pointerId,dir:b.dataset.crossDir,repeatAt:now()+350};queued=null;try{b.setPointerCapture(e.pointerId)}catch{}input(b.dataset.crossDir)},opts);
  const release=e=>{if(held?.id===e.pointerId)held=null};
  b.addEventListener('pointerup',release,opts);b.addEventListener('pointercancel',release,opts);b.addEventListener('lostpointercapture',release,opts);
  b.addEventListener('click',e=>{if(!e.detail)input(b.dataset.crossDir)},opts);
 });
 if(modern){q('[data-cross-watch]').onclick=()=>{const active=g.players.filter(x=>!x.left&&x.id!==id&&x.finishAt==null);const i=active.findIndex(x=>x.id===watch);watch=active[i+1]?.id||null;refresh()};if(typeof ResizeObserver==='function'){resizeObserver=new ResizeObserver(resize);resizeObserver.observe(q('.cross-stage'))}else window.addEventListener('resize',resize,opts);resize();}
 window.addEventListener('blur',halt,opts);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)halt()},opts);
 document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target?.isContentEditable||document.querySelector('dialog[open]')||['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName)||!directions[e.key])return;e.preventDefault();input(directions[e.key])},opts);
 cv.addEventListener('pointerdown',e=>{e.preventDefault();gesture={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};try{cv.setPointerCapture(e.pointerId)}catch{}},opts);
 cv.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId||gesture.moved)return;const dir=crossSwipeDirection(e.clientX-gesture.x,e.clientY-gesture.y,22);if(dir){gesture.moved=true;input(dir)}},opts);
 cv.addEventListener('pointerup',e=>{if(gesture?.id===e.pointerId){if(!gesture.moved)input(crossSwipeDirection(e.clientX-gesture.x,e.clientY-gesture.y,11)||'up');gesture=null}},opts);
 cv.addEventListener('pointercancel',()=>{gesture=null;queued=null},opts);cv.addEventListener('lostpointercapture',()=>gesture=null,opts);
 refresh();draw();
 return {update(next){g=next;refresh()},destroy(){dead=true;cancelAnimationFrame(frame);handlers.abort();resizeObserver?.disconnect();pics.clear();display.clear();laneCache.clear();crowding.clear();sprites?.clear();runners?.clear();root.replaceChildren()}}
}
