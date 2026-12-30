import {SERPENT_MAPS,SERPENT_SPEEDS,serpentMap,serpentSpeed,createSerpentMatch,advanceSerpent,queueSerpent,serpentDelay,serpentScore,mirroredSerpentDirection} from './serpent-modern.mjs';
import {SERPENT_ART_SIZE,paintSerpentFloor,paintSerpentBoard} from './serpent-art.mjs';
import {avatarThumbnail} from './characters.mjs';
import {esc} from './ui.mjs';
import {Audio} from './audio.mjs';
const keys=['KeyW','KeyD','KeyS','KeyA','ArrowUp','ArrowRight','ArrowDown','ArrowLeft'];
const arrows=['▲','▶','▼','◀'],directions=['arriba','derecha','abajo','izquierda'];
function pad(i,label,local=false){return '<section class="serpent-pad serpent-seat-'+i+(local?' serpent-local-pad':'')+'"><div class="serpent-pad-label"><b>'+esc(label)+'</b>'+(!local?'<small>Flechas / WASD</small>':'')+'</div><div class="serpent-dpad" role="group" aria-label="'+esc(label)+'">'+arrows.map((a,d)=>'<button type="button" data-snake-seat="'+i+'" data-snake-dir="'+d+'" aria-label="'+esc(label+' '+directions[d])+'" aria-pressed="false">'+a+'</button>').join('')+'</div></section>'}
function scores(players,me){
 return '<section class="serpent-scores" aria-label="Marcador del duelo">'+players.map((p,i)=>'<article class="serpent-score serpent-score-'+i+(i===me?' mine':'')+'"><img src="'+esc(avatarThumbnail(p.look))+'" alt=""><div><b title="'+esc(p.name)+'">'+esc(p.name)+(i===me?' · tú':'')+'</b><span class="serpent-hearts" aria-label="3 vidas">♥♥♥</span><small><span data-food="'+i+'">0 frutas</span> · <span data-gold="'+i+'">0 doradas</span></small></div><strong data-score="'+i+'">0</strong></article>').join('')+'</section>';
}
function stage(theme){return '<div class="serpent-stage" data-serpent-theme="'+theme+'"><canvas aria-label="Tablero con dos serpientes, frutas y obstáculos" role="img"></canvas><div class="serpent-overlay" role="status" hidden></div></div>'}
function setupPainter(root,reduced){
 const cv=root.querySelector('canvas'),c=cv.getContext('2d'),background=document.createElement('canvas');
 const {width,height}=SERPENT_ART_SIZE,low=(navigator.hardwareConcurrency||4)<=4,ratio=low?1:Math.min(1.5,Math.max(1,window.devicePixelRatio||1));
 cv.width=Math.floor(width*ratio);cv.height=Math.floor(height*ratio);c.setTransform(ratio,0,0,ratio,0,0);
 background.width=width;background.height=height;let bgTheme='',lastPaint=-Infinity,lastSig='',previous=null,scene=null,transitionAt=0,frame=0,dead=false;
 function loop(t){
  if(dead)return;
  if(scene){
   const moving=!reduced&&previous&&performance.now()-transitionAt<140,animated=!reduced&&(scene.warning||scene.hit.length);
   const sig=scene.epoch+':'+scene.steps+':'+scene.nextEvent+':'+scene.ended;
   if((sig!==lastSig||moving||animated)&&t-lastPaint>=(moving?22:35)){
    if(bgTheme!==scene.theme){bgTheme=scene.theme;paintSerpentFloor(background.getContext('2d'),bgTheme)}
    const alpha=reduced?1:Math.min(1,(performance.now()-transitionAt)/135);
    paintSerpentBoard(c,scene,{previous,alpha,phase:(Math.sin(t/140)+1)/2,background,reduced});lastPaint=t;lastSig=sig;
   }
  }
  frame=requestAnimationFrame(loop);
 }
 frame=requestAnimationFrame(loop);
 return {set(m){if(!scene||m.steps!==scene.steps||m.epoch!==scene.epoch){previous=scene;transitionAt=performance.now()}scene=m;if(lastSig===''){if(bgTheme!==m.theme){bgTheme=m.theme;paintSerpentFloor(background.getContext('2d'),bgTheme)}paintSerpentBoard(c,m,{background,reduced});} },destroy(){dead=true;cancelAnimationFrame(frame)}};
}
function paintScores(root,m,players){
 for(let i=0;i<2;i++){const h=root.querySelector('.serpent-score-'+i+' .serpent-hearts');const lives=Math.max(0,Math.min(3,m.lives[i]));h.textContent='♥'.repeat(lives)+'♡'.repeat(3-lives);h.setAttribute('aria-label',lives+' '+(lives===1?'vida':'vidas'));root.querySelector('[data-food="'+i+'"]').textContent=m.food[i]+' '+(m.food[i]===1?'fruta':'frutas');root.querySelector('[data-gold="'+i+'"]').textContent=m.gold[i]+' '+(m.gold[i]===1?'dorada':'doradas');root.querySelector('[data-score="'+i+'"]').textContent=serpentScore(m,i).toLocaleString('es-CL');}
}
function decorate(root,m,mySeat,now,next,startAt){
 root.querySelector('.serpent-map-tag').textContent=SERPENT_MAPS[m.theme].icon+' '+SERPENT_MAPS[m.theme].name;
 root.querySelector('.serpent-speed-tag').textContent=SERPENT_SPEEDS[m.speed].name+' · '+(1000/serpentDelay(m)).toLocaleString('es-CL',{maximumFractionDigits:1})+' pasos/s';
 root.querySelector('.serpent-walls-tag').textContent=(m.warning?'⚠ Nuevos muros en '+Math.max(1,m.warning.atStep-m.steps)+' pasos':m.landedObstacles+' obstáculos nuevos');
 const overlay=root.querySelector('.serpent-overlay');
 const alive=m.hit.length&&!m.ended&&now<next,seconds=Math.max(1,Math.ceil((next-now)/1000));
 const text=alive?(m.hit.length===2?'¡Choque doble!':m.hit.includes(mySeat)?'¡Perdiste una vida!':'¡Rival perdió una vida!')+' · '+seconds:'';
 if(overlay.textContent!==text){overlay.textContent=text;overlay.hidden=!text}
 root.querySelector('.serpent-stage').classList.toggle('serpent-alert',!!m.warning);
}
function bind(root,{send,local=false,seat=0,enabled=()=>true}){
 const ac=new AbortController(),opts={signal:ac.signal};
 const fire=(i,d)=>{if(enabled())send(i,d)};
 for(const b of root.querySelectorAll('[data-snake-dir]')){
  const i=+b.dataset.snakeSeat,d=+b.dataset.snakeDir,dir=()=>local?mirroredSerpentDirection(d,i,root.classList.contains('serpent-mirror')&&matchMedia('(orientation:portrait)').matches):d;
  b.addEventListener('pointerdown',e=>{e.preventDefault();fire(i,dir())},opts);
  b.addEventListener('click',e=>{if(!e.detail)fire(i,dir())},opts);
 }
 window.addEventListener('keydown',e=>{if(e.repeat||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]')||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)||document.activeElement?.isContentEditable)return;
  const j=keys.indexOf(e.code);if(j<0)return;e.preventDefault();fire(local?j>>2:seat,j%4)
 },opts);
 if(!local){const cv=root.querySelector('canvas');let gesture=null;
  cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.setPointerCapture?.(e.pointerId);gesture={id:e.pointerId,x:e.clientX,y:e.clientY}},opts);
  cv.addEventListener('pointermove',e=>{if(gesture?.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.max(Math.abs(dx),Math.abs(dy))<15)return;const dir=Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0;fire(seat,dir);gesture.x=e.clientX;gesture.y=e.clientY;},opts);
  const end=e=>{if(gesture?.id===e.pointerId)gesture=null};cv.addEventListener('pointerup',end,opts);cv.addEventListener('pointercancel',end,opts);
 }
 return ac;
}
function playEvents(m,last,seat){
 let next=last;for(const ev of m.events||[]){if(ev.seq<=last)continue;next=Math.max(next,ev.seq);
  if(ev.type==='fruit')Audio.sfx(ev.seat===seat||seat<0?'serpent-fruit':'serpent-other');
  else if(ev.type==='gold')Audio.sfx(ev.seat===seat||seat<0?'serpent-gold':'serpent-other');
  else if(ev.type==='hit'||ev.type==='double-hit')Audio.sfx(ev.seats.includes(seat)||seat<0?'serpent-hit':'serpent-rival-hit');
  else if(ev.type==='warning')Audio.sfx('serpent-warning');
  else if(ev.type==='walls')Audio.sfx('serpent-wall');
 }
 return next;
}
const info='<div class="serpent-info"><b class="serpent-map-tag"></b><small class="serpent-speed-tag"></small><span class="serpent-walls-tag"></span></div>';
export function netSerpentView(root,initial,{id,send,now,reduced=false}){
 let state=initial,seat=state.players.findIndex(p=>p.id===id),dead=false,busy=false,buffer=null,lastEvent=state.match.nextEvent||0,lastEpoch=state.match.epoch;
 root.innerHTML='<div class="serpent-modern serpent-online">'+scores(state.players,seat)+info+stage(state.match.theme)+pad(seat,seat?'Roja · tu control':'Azul · tu control')+'<div class="serpent-help"><span>Desliza sobre el tablero o usa las flechas</span><b class="serpent-command" role="status">Dirección lista</b></div></div>';
 const shell=root.firstElementChild,painter=setupPainter(shell,reduced),feedback=shell.querySelector('.serpent-command');
 function controls(){const my=state.my;for(const b of shell.querySelectorAll('[data-snake-dir]')){const d=+b.dataset.snakeDir,blocked=!my||now()<state.startAt||state.finished||my.queued>=2||d===my.dir||(d+my.dir)%2===0;b.setAttribute('aria-pressed',String(d===my?.dir));b.setAttribute('aria-disabled',String(blocked));b.classList.toggle('is-current',d===my?.dir);}}
 async function direction(_,d){
  if(dead||state.finished||!state.my||now()<state.startAt||now()>=state.endAt)return;
  const m=state.my;
  if(busy){buffer={dir:d,epoch:m.epoch};return}
  if(m.queued>=2||d===m.dir||(d+m.dir)%2===0){return}
  busy=true;const epoch=m.epoch;feedback.textContent='Giro enviado · '+directions[d];Audio.sfx('serpent-turn');
  try{await send({kind:'turn',dir:d,seq:m.seq,epoch:m.epoch,step:state.match.steps});if(!dead)feedback.textContent='Giro recibido';}catch(e){if(!dead)feedback.textContent=e?.message||'No se recibió el giro';}
  finally{busy=false;if(dead)return;controls();const pending=buffer;buffer=null;if(pending&&pending.epoch===state.my?.epoch&&epoch===state.my?.epoch)direction(seat,pending.dir)}
 }
 const ac=bind(shell,{send:direction,seat,enabled:()=>!dead});
 function update(g,first=false){if(dead)return;const was=state;state=g;
  if(g.match.epoch!==lastEpoch){buffer=null;lastEpoch=g.match.epoch;feedback.textContent='Nueva vida · prepara el giro';}
  if(!first&&g.lastStepAt>=now()-1700)lastEvent=playEvents(g.match,lastEvent,seat);else lastEvent=Math.max(lastEvent,g.match.nextEvent||0);
  painter.set(g.match);paintScores(shell,g.match,g.players);decorate(shell,g.match,seat,now(),g.next,g.startAt);controls();
 }
 update(initial,true);const timer=setInterval(()=>{if(!dead){decorate(shell,state.match,seat,now(),state.next,state.startAt);controls()}},135);
 return {update,destroy(){dead=true;clearInterval(timer);ac.abort();painter.destroy();root.innerHTML=''}};
}
export function localSerpentView(root,{back,exit,mode='classic',difficulty='normal',record,reduced=false}){
 const theme={classic:'neon',wrap:'oasis',maze:'ruins'}[mode]||'neon',speed={easy:'relax',normal:'normal',turbo:'turbo'}[difficulty]||'normal';
 const players=[{name:'Azul',look:{character:'c9'}},{name:'Rojo',look:{character:'c24'}}];let seed=Date.now(),m=createSerpentMatch(seed,theme,speed),timer=0,phase='new',lastEvent=0,dead=false,nextAt=0,started=0;
 root.innerHTML='<section class="serpent-local-wrap"><header class="serpent-local-top"><button id="sn-back" aria-label="Volver">‹</button><b>Serpiente · duelo local</b><button id="sn-out" aria-label="Salir">×</button></header><div class="serpent-modern serpent-local serpent-mirror">'+pad(1,'Roja · Flechas',true)+scores(players,-1)+info+stage(theme)+pad(0,'Azul · WASD',true)+'<div class="serpent-local-actions"><small id="sn-hint">Tres vidas por lado</small><button id="sn-begin">Empezar</button></div></div></section>';
 const shell=root.querySelector('.serpent-modern'),btn=root.querySelector('#sn-begin'),overlay=shell.querySelector('.serpent-overlay'),hint=root.querySelector('#sn-hint'),painter=setupPainter(shell,reduced),ac=bind(shell,{local:true,send:(i,d)=>{if(['count','play'].includes(phase)&&queueSerpent(m,i,d))Audio.sfx('serpent-turn')},enabled:()=>!dead});
 function paint(message=''){painter.set(m);paintScores(shell,m,players);decorate(shell,m,-1,Date.now(),nextAt,started);if(message){overlay.hidden=false;overlay.textContent=message}}
 function step(){if(dead||phase!=='play')return;advanceSerpent(m);lastEvent=playEvents(m,lastEvent,-1);if(m.ended){phase='end';btn.textContent='Revancha';hint.textContent='Resultado';const win=m.winner===null?'¡Empate!':'Ganó '+players[m.winner].name;paint(win);record(0,m.steps,win+' · '+serpentScore(m,0)+' – '+serpentScore(m,1)+' pts · '+m.food.join(' – ')+' frutas','shared');return}
  if(m.hit.length){start(m.hit.length===2?'Choque doble':'Choque');return}
  paint();timer=setTimeout(step,serpentDelay(m));
 }
 function start(label=''){clearTimeout(timer);phase='count';btn.textContent='Pausa';hint.textContent='Atrapa frutas y evita muros';let n=3;
  const next=()=>{if(dead||phase!=='count')return;if(n){paint((label?label+' · ':'')+n--);Audio.sfx('count');timer=setTimeout(next,900)}else{phase='play';overlay.hidden=true;paint();Audio.sfx('go');timer=setTimeout(step,serpentDelay(m))}};
  next();
 }
 function pause(){if(!['count','play'].includes(phase))return;clearTimeout(timer);phase='pause';paint('En pausa');btn.textContent='Seguir'}
 btn.onclick=()=>{if(['count','play'].includes(phase))return pause();if(phase==='end'){m=createSerpentMatch(++seed,theme,speed);lastEvent=0}start()};
 root.querySelector('#sn-back').onclick=back;root.querySelector('#sn-out').onclick=exit;document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()},{signal:ac.signal});paint('Azul vs. Rojo');
 return {destroy(){dead=true;clearTimeout(timer);ac.abort();painter.destroy()}}
}
