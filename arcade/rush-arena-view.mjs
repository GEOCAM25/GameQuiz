import {stick} from './stick.mjs'
// Three.js arena presentation with an isometric canvas fallback. The view
// interpolates only visual positions. All moves and scores remain server-side.
import {avatarThumbnail,characterFor} from './characters.mjs'
import {createAvatarFactory} from './avatar-model.mjs'
import {esc} from './ui.mjs'
import {Audio} from './audio.mjs'
import {BOMB_MOVE_INTERVAL,BOMB_SPECIAL_INTERVAL,bombMoveDue,bombTheme,compareBombRanks,bombDisplayFuse,crownTheme,crownRank,crownCeremony,crownCanSteal,CROWN_CARRIER_SPEED,FLOOR_SPEED,FLOOR_JUMP_MS,FLOOR_JUMP_COOLDOWN,floorMoveDue,floorTheme,floorTileState,floorLanding,floorReinforced,floorRules} from './rush-arena.mjs'

const CONFIG={
 bomb:{title:'La bomba loca',icon:'💣',sub:'Pasa la bomba antes de que explote. Pisa una estación ⚡ para acelerar.',theme:'bomb',special:'Pasar / Turbo',status:'¡Aléjate!',accent:'#f87b63'},
 crown:{title:'Roba la corona',icon:'👑',sub:'Roba la corona y escapa con las estaciones ⚡. Más tiempo = más puntos.',theme:'crown',special:'Robar / Turbo',status:'¡Atrapa al rey!',accent:'#f8c545'},
 floor:{title:'Piso que desaparece',icon:'⚡',sub:'Las baldosas se rompen tras pisarlas. Corre o salta sobre los huecos.',theme:'floor',special:'Saltar',status:'¡No te detengas!',accent:'#53d9d2'}
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const directions={ArrowUp:[-1,-1],ArrowDown:[1,1],ArrowLeft:[-1,1],ArrowRight:[1,-1],w:[-1,-1],s:[1,1],a:[-1,1],d:[1,-1]};
// Shared non-overlap layout: your label and the objective take priority.
export function placeCrownLabels(candidates,W,H,height=15){
 const accepted=[];
 for(const q of [...candidates].sort((a,b)=>b.priority-a.priority||a.y-b.y)){
   const width=Math.min(q.width,Math.max(4,W-4)),attempts=q.priority?[[0,0],[width*.75,2],[-width*.75,2],[0,height+2],[0,-height-3]]:[[0,0]];
   for(const [ox,oy] of attempts){
     const x=clamp(q.x+ox,width/2+2,W-width/2-2),y=clamp(q.y+oy,1,H-height-2);
     if(!accepted.some(v=>Math.abs(v.x-x)<(v.width+width)/2+3&&Math.abs(v.y-y)<height+3)){
       accepted.push({...q,x,y,width});break;
     }
   }
 }
 return accepted;
}
export function crownCoachTip({started,ended,holding,gap,remaining,inReach,recapture,guard,near,name}){
 if(!started)return 'Toca al rey o pulsa Robar / Espacio desde cerca.';
 if(ended)return 'Partida terminada';
 const behind=gap>0,impossible=gap*100>remaining;
 if(holding)return behind?(impossible?'Conserva la corona · suma segundos y sube de puesto.':'Conserva la corona · faltan '+Math.ceil(gap/10)+' s para alcanzar al líder.'):'Conserva la corona: ahora corres más rápido. Usa las estaciones ⚡.';
 if(inReach)return '¡A TU ALCANCE! Pulsa Robar.';
 if(recapture>0)return 'Recupérate · podrás volver a robar en '+Math.ceil(recapture)+' s.';
 if(guard>0&&near)return 'Mantente cerca · el escudo termina en '+Math.ceil(guard)+' s.';
 return 'Persigue a '+(name||'quien tenga la corona')+(behind?(impossible?' · suma segundos para subir puestos.':' · faltan '+Math.ceil(gap/10)+' s para alcanzar al líder.'):'.');
}
export function floorCoachTip({started,ended,watching,jumping,under,tileLeft,landing,remaining,legacy=false}){
 if(!started&&legacy)return 'Muévete y salta los huecos.';
 if(!started)return 'Tu loseta inicial resiste más. Muévete y salta los huecos.';
 if(ended)return 'Final de la partida';
 if(watching)return '👀 Sigue la final o vuelve al menú.';
 if(jumping)return landing==='hole'?'¡Hueco al aterrizar! Corrige la dirección.':landing==='danger'?'Aterrizaje frágil · continúa moviéndote.':'En el aire · aterriza en una loseta firme.';
 if(under==='danger')return '¡Cede en '+Math.max(0,tileLeft).toFixed(1)+' s! Muévete o salta.';
 if(under==='crack')return 'Loseta frágil · '+Math.max(0,tileLeft).toFixed(1)+' s para que caiga.';
 if(landing==='hole')return 'Destino rojo · no saltes al hueco.';
 if(remaining<10000)return '¡Últimos segundos! Evita las rojas.';
 return 'Corre entre las losetas; salta los huecos.';
}
const PALETTE=['#74e3b8','#fdcb71','#a698fb','#ff8a8f','#6fcaff','#f7a4dc','#78deea','#eccc7a','#a2d16c','#d0e4f9'];
const describe=(g,p)=>{
 if(!p)return'';
 if(p.eliminated)return 'Eliminado · puedes mirar a tus amigos';
 if(g.mode==='bomb')return g.holder===p.id?'¡TIENES LA BOMBA! Acércate a alguien.':'¡Corre! Aléjate de la bomba.';
 if(g.mode==='crown')return g.holder===p.id?'¡ERES EL REY! Escapa de todos.':'¡Roba la corona acercándote al rey!';
 return '¡Sigue en movimiento! Salta sobre las baldosas rojas.';
};

export function arenaRushView(root,g,{id,send,now=Date.now,reduced=false,onExit}={}){
 let state=g,destroyed=false,raf=0,frameAt=0,sendBusy=false,sendAgain=false,lastSend=-Infinity,lastSignature='',specialBusy=false,lastSpecial=-Infinity,seenEvent=0,gesture=null;
 const cfg=CONFIG[g.mode];
 root.innerHTML='<section class="arush arush-'+cfg.theme+'"><div class="arush-info"><div class="arush-icon">'+cfg.icon+'</div><div><strong>'+cfg.title+'</strong><p>'+cfg.sub+'</p></div><div class="arush-badge" role="status"></div></div><div class="arush-stage"><div class="arush-render" role="img" aria-label="Arena de juego"></div><div class="arush-labels" aria-hidden="true"></div><div class="arush-notice" role="status"></div><div class="arush-flash" aria-hidden="true"></div><div class="arush-stage-badge"></div><div class="arush-event" aria-hidden="true"></div></div><div class="arush-leader" aria-label="Puntos de jugadores"></div><div class="arush-controls"><div class="arush-dpad" role="group" aria-label="Joystick de movimiento"></div><div class="arush-action"><button class="arush-special" aria-label="'+cfg.special+'">'+(g.mode==='floor'?'⬆':g.mode==='bomb'?'💨':'⚡')+'<span>'+cfg.special+'</span></button><div class="arush-charge" aria-hidden="true"><i></i></div><small class="arush-ready"></small><small class="arush-hint">Flechas / WASD · Espacio</small></div></div><p class="arush-touch-hint">Mueve el círculo y usa el poder de la derecha.</p></section>';
 const section=root.querySelector('.arush'),stage=root.querySelector('.arush-stage'),visual=root.querySelector('.arush-render'),labels=root.querySelector('.arush-labels'),badge=root.querySelector('.arush-badge'),notice=root.querySelector('.arush-notice'),flash=root.querySelector('.arush-flash'),leaders=root.querySelector('.arush-leader'),stageBadge=root.querySelector('.arush-stage-badge'),special=root.querySelector('.arush-special'),eventText=root.querySelector('.arush-event'),charge=root.querySelector('.arush-charge i'),ready=root.querySelector('.arush-ready');
 const bombGame=g.mode==='bomb',crownGame=g.mode==='crown',floorGame=g.mode==='floor',paced=bombGame||crownGame||floorGame;if(crownGame||floorGame)visual.tabIndex=-1;let fuseHUD=null,crownHUD=null,lastBeat='',spectatorBar=null,fuseDisplay=null,lastRoyalMilestone='',royalCueUntil=0,lastCoachUpdate=-Infinity,lastCoachCategory="";let floorHUD=null,floorSpectator=null,floorMinimap=null,cameraMode='full',floorFocus=id,lastFloorCue='',lastMiniDraw=0,lastFloorAnnouncement=-Infinity,lastFloorWarningAt=-Infinity,lastFloorCollapseStage=0,lastFloorTouched=null,lastFloorCrack=-Infinity;
 if(bombGame){
 const panel=document.createElement('div');panel.className='bomb-hud';
 panel.innerHTML='<div class="bomb-top"><small class="bomb-round"></small><strong class="bomb-time"></strong><span class="bomb-holder"></span></div><div class="bomb-track" role="progressbar" aria-label="Mecha" aria-valuemin="0" aria-valuemax="100"><i></i></div><small class="bomb-alive"></small>';
 stage.before(panel);const status=document.createElement('div');status.className='bomb-status';status.id='bomb-coach';status.setAttribute('role','status');leaders.before(status);visual.setAttribute('aria-describedby','bomb-coach');root.querySelector('.arush-dpad').setAttribute('aria-describedby','bomb-coach');
 const controls=root.querySelector('.arush-controls');
 spectatorBar=document.createElement('div');spectatorBar.className='bomb-spectator';spectatorBar.hidden=true;
 spectatorBar.innerHTML='<div><strong>Sigues como espectador</strong><small>Espera el final para guardar tu resultado.</small></div><button type="button" class="bomb-exit">Salir</button>';
 controls.after(spectatorBar);if(typeof onExit!=='function')spectatorBar.querySelector('button').hidden=true;
 fuseHUD={panel,status,round:panel.querySelector('.bomb-round'),time:panel.querySelector('.bomb-time'),holder:panel.querySelector('.bomb-holder'),track:panel.querySelector('.bomb-track'),bar:panel.querySelector('i'),alive:panel.querySelector('.bomb-alive')};
 }
 if(crownGame){
   const panel=document.createElement('div');panel.className='crown-hud';
   panel.innerHTML='<div class="crown-top"><small class="crown-map"></small><strong class="crown-holder"></strong><span class="crown-lock"></span></div><div class="crown-compare"><div><small>TU TIEMPO</small><strong class="crown-own"></strong><div class="crown-track" aria-hidden="true"><i class="crown-own-bar"></i></div></div><div><small class="crown-leader-name">LÍDER</small><strong class="crown-leader-time"></strong><div class="crown-track" aria-hidden="true"><i class="crown-lead-bar"></i></div></div></div><div class="crown-tip" id="crown-coach"></div><div class="crown-announcement" role="status" aria-atomic="true"></div>';
   stage.before(panel);visual.setAttribute('aria-describedby','crown-coach');root.querySelector('.arush-dpad').setAttribute('aria-describedby','crown-coach');
   const q=selector=>panel.querySelector(selector);
   crownHUD={panel,map:q('.crown-map'),holder:q('.crown-holder'),lock:q('.crown-lock'),own:q('.crown-own'),ownBar:q('.crown-own-bar'),leaderName:q('.crown-leader-name'),leaderTime:q('.crown-leader-time'),leadBar:q('.crown-lead-bar'),tip:q('.crown-tip'),announcement:q('.crown-announcement')};
 }
 if(floorGame){
   const panel=document.createElement('div');panel.className='floor-hud';
   panel.innerHTML='<div class="floor-top"><span class="floor-map"></span><strong class="floor-alive"></strong><button type="button" class="floor-camera" aria-label="Cambiar vista de juego" aria-pressed="false">Vista: Arena</button></div><div class="floor-tiles"><div><i class="floor-good"></i><b class="floor-solid"></b><small>Firmes</small></div><div><i class="floor-warn"></i><b class="floor-crack"></b><small>Frágiles</small></div><div><i class="floor-gap"></i><b class="floor-hole"></b><small>Huecos</small></div></div><p class="floor-coach" id="floor-coach"></p><span class="floor-announcement" role="status" aria-atomic="true"></span>';
   stage.before(panel);visual.setAttribute('aria-describedby','floor-coach');root.querySelector('.arush-dpad').setAttribute('aria-describedby','floor-coach');
   const q=selector=>panel.querySelector(selector);
   floorHUD={panel,map:q('.floor-map'),alive:q('.floor-alive'),camera:q('.floor-camera'),solid:q('.floor-solid'),crack:q('.floor-crack'),hole:q('.floor-hole'),coach:q('.floor-coach'),announcement:q('.floor-announcement')};
   floorSpectator=document.createElement('div');floorSpectator.className='floor-spectator';floorSpectator.hidden=true;
   floorSpectator.innerHTML='<div><strong>Sigues como espectador</strong><small class="floor-watch-name">Mira a tus amigos hasta que termine.</small></div><button type="button" class="floor-next">Siguiente</button><button type="button" class="floor-exit">Salir</button>';
   root.querySelector('.arush-controls').after(floorSpectator);
   floorMinimap=document.createElement('canvas');floorMinimap.className='floor-minimap';floorMinimap.width=140;floorMinimap.height=140;floorMinimap.hidden=true;floorMinimap.setAttribute('role','img');floorMinimap.setAttribute('aria-label','Vista general de plataformas y jugadores');stage.appendChild(floorMinimap);
   if(window.innerWidth<=480&&window.innerHeight>window.innerWidth){cameraMode='follow';floorHUD.camera.textContent='Vista: Cerca';floorHUD.camera.setAttribute('aria-pressed','true');floorMinimap.hidden=false;}
 }
 const buttons=[...root.querySelectorAll('[data-dir]')],ctrl=new AbortController(),on=(el,event,fn,options={})=>el.addEventListener(event,fn,{...options,signal:ctrl.signal});
 if(spectatorBar&&typeof onExit==='function')on(spectatorBar.querySelector('button'),'click',onExit);
 if(floorHUD){
   const setCamera=mode=>{const changed=cameraMode!==mode;cameraMode=mode;floorHUD.camera.textContent=mode==='follow'?'Vista: Cerca':'Vista: Arena';floorHUD.camera.setAttribute('aria-pressed',String(mode==='follow'));floorMinimap.hidden=mode!=='follow';if(changed)painter?.setCameraMode?.(mode);if(!floorSpectator.hidden){const focus=state.players.find(q=>q.id===floorFocus&&!q.eliminated&&!q.left);floorSpectator.querySelector('.floor-watch-name').textContent=mode==='follow'&&focus?'Siguiendo a '+focus.name:'Sigue la final desde la arena.'}};
   on(floorHUD.camera,'click',()=>setCamera(cameraMode==='full'?'follow':'full'));
   on(floorSpectator.querySelector('.floor-next'),'click',()=>{const living=state.players.filter(p=>!p.eliminated&&!p.left);if(!living.length)return;const index=living.findIndex(p=>p.id===floorFocus);const next=living[(index+1)%living.length];floorFocus=next.id;painter?.setFocus?.(floorFocus);setCamera('follow');floorSpectator.querySelector('.floor-watch-name').textContent='Siguiendo a '+next.name;});
   const exit=floorSpectator.querySelector('.floor-exit');if(typeof onExit==='function')on(exit,'click',onExit);else exit.hidden=true;
 }
 const held=new Map(),keyboard=new Set(),positions=new Map();
 const me=()=>state.players.find(x=>x.id===id);
 const canMove=()=>!destroyed&&!state.finished&&!!me()&&!me().eliminated&&!me().left&&now()>=state.startAt;
 let analog=[0,0],floorMoveHistory=[]
 stick(root.querySelector('.arush-dpad'),ctrl.signal,(x,y)=>{
  analog=[(x+y)/Math.SQRT2,(y-x)/Math.SQRT2]
  if(!x&&!y||performance.now()-lastSend>64)input(true)
 })
 function direction(){
   let [x,y]=analog;
   for(const key of [...new Set([...held.values(),...keyboard])]){const d=directions[key];if(d){x+=d[0];y+=d[1]}}
   if(gesture?.dx||gesture?.dy){x+=gesture.dx;y+=gesture.dy;}
   const n=Math.max(1,Math.hypot(x,y));return {dx:x/n,dy:y/n};
 }
 function input(force=false){
   if(!canMove())return;
   const d=direction(),key=d.dx.toFixed(3)+':'+d.dy.toFixed(3),t=performance.now();
   if(floorGame){if(!floorMoveDue(t,lastSend,lastSignature,key,floorMoveHistory))return;}
   else if(paced){if(!bombMoveDue(t,lastSend,lastSignature,key))return}
   else {if(!force&&t-lastSend<60)return;
     if(!force&&key===lastSignature&&(key==='0.000:0.000'||t-lastSend<190))return;}
   if(sendBusy){sendAgain=true;return}
   sendBusy=true;sendAgain=false;lastSend=t;lastSignature=key;if(floorGame)floorMoveHistory.push(t);
   Promise.resolve(send({kind:'move',...d})).catch(()=>{}).finally(()=>{sendBusy=false;if(sendAgain&&!destroyed){sendAgain=false;input(true)}});
 }
 function clearInput(){const had=held.size||keyboard.size||gesture||analog.some(Boolean);held.clear();keyboard.clear();gesture=null;analog=[0,0];buttons.forEach(b=>b.classList.remove('held'));if(had){input(true);if(paced&&document.hidden&&!destroyed)setTimeout(()=>input(true),BOMB_MOVE_INTERVAL)}}
 function trigger(){
   if(!canMove()||specialBusy||special.disabled)return;
   const t=performance.now();if(paced&&t-lastSpecial<(floorGame?floorRules(state).cooldown-100:BOMB_SPECIAL_INTERVAL))return;lastSpecial=t;
   Audio.sfx(state.mode==='floor'?'jump':'go');specialBusy=true;Promise.resolve(send({kind:'special'})).catch(()=>{}).finally(()=>{specialBusy=false});
 }
 for(const b of buttons){
   on(b,'pointerdown',e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);held.set(e.pointerId,b.dataset.dir);b.classList.add('held');input(true)});
   const release=e=>{held.delete(e.pointerId);b.classList.remove('held');input(true)};
   on(b,'pointerup',release);on(b,'pointercancel',release);on(b,'lostpointercapture',release);
   on(b,'click',e=>{if(e.detail===0){keyboard.add(b.dataset.dir);input(true);setTimeout(()=>{keyboard.delete(b.dataset.dir);input(true)},240)}});
 }
 on(special,'click',trigger);
 on(document,'keydown',e=>{if(e.target?.matches('input,textarea,select,[contenteditable=true]')||document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey)return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(directions[k]){e.preventDefault();if((crownGame||floorGame)&&e.target?.closest?.('#rush-exit'))visual.focus?.({preventScroll:true});if(!keyboard.has(k)){keyboard.add(k);input(true)}}else if(e.code==='Space'){const focused=e.target?.closest?.('button');if(focused&&focused!==special)return;e.preventDefault();if(!e.repeat)trigger()}});
 on(document,'keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(keyboard.delete(k)){e.preventDefault();input(true)}});
 on(window,'blur',clearInput);on(document,'visibilitychange',()=>{if(document.hidden)clearInput()});
 // Screen directions are mapped to diagonal world vectors in the isometric
 // camera, so up/right feel like up/right, not "north-east" on a grid.
 on(visual,'pointerdown',e=>{if(!canMove()||gesture)return;visual.setPointerCapture?.(e.pointerId);gesture={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};e.preventDefault()});
 on(visual,'pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y,mag=Math.hypot(dx,dy);if(mag<9){gesture.dx=gesture.dy=0}else{const scale=Math.max(24,mag);gesture.dx=(dx+dy)/Math.SQRT2/scale;gesture.dy=(-dx+dy)/Math.SQRT2/scale;}input(false)});
 const release=e=>{if(gesture?.id===e.pointerId){gesture=null;input(true)}};
 on(visual,'pointerup',release);on(visual,'pointercancel',release);on(visual,'lostpointercapture',release);
 function animateEvent(){
   const list=paced?(state.recentEvents||[state.event]):[state.event];
   const fresh=list.filter(ev=>ev&&ev.seq>seenEvent);
   if(!fresh.length)return;seenEvent=fresh.at(-1).seq;
   const recent=fresh.filter(ev=>now()-ev.at<=1500&&now()+100>=ev.at&&['boom','fall','pass','steal','crown-claim','pad','jump','land','collapse'].includes(ev.kind));
   if(!recent.length)return;
   // A pickup in the same snapshot must not conceal a pass or elimination.
   const ev=recent.findLast(e=>e.kind==='boom')||(floorGame?recent.findLast(e=>e.kind==='fall'&&e.id===id):null)||(crownGame?recent.findLast(e=>e.kind==='steal'||e.kind==='crown-claim'):null)||(floorGame?recent.findLast(e=>e.kind==='collapse'):null)||recent.findLast(e=>e.id===id||e.from===id)||recent.at(-1);
   if(bombGame){if(ev.kind==='boom')Audio.sfx(ev.id===id?'bomb-blast':'bomb-distant');else if(ev.kind==='pass'&&(ev.id===id||ev.from===id))Audio.sfx('bomb-pass');else if(ev.id===id||ev.from===id)Audio.sfx('correct')}
   else if(floorGame){if(ev.kind==='fall')Audio.sfx(ev.id===id?'floor-fall':'floor-distant');else if(ev.kind==='land'&&ev.id===id)Audio.sfx('floor-land');}
   else if(crownGame&&['steal','crown-claim'].includes(ev.kind))Audio.sfx(ev.id===id?'crown-steal':ev.from===id?'crown-lost':'crown-shift');
   else if(ev.id===id||ev.from===id)Audio.sfx(ev.kind==='fall'?'wrong':ev.kind==='jump'?'go':'correct');
   if(!reduced){flash.classList.remove('pop');void flash.offsetWidth;flash.classList.add('pop')}
 }
 let previousLeader='',previousHud='';
 function setText(el,text){if(el.textContent!==text)el.textContent=text}
 function specialReady(p,clock){
   const cooldown=state.mode==='floor'?floorRules(state).cooldown:2600;
   const remaining=Math.max(0,(p?.specialAt??-10000)+cooldown-clock);
   const h=state.players.find(x=>x.id===state.holder&&!x.eliminated);
   const inReach=p&&h&&clock>=state.transferAt&&(
     state.mode==='bomb'&&p.id===h.id&&state.players.some(x=>x.id!==id&&!x.eliminated&&!x.left&&dist(x,p)<1.65)
     ||state.mode==='crown'&&crownCanSteal(state,p,clock)&&dist(p,h)<1.55);
   const boostRemaining=state.mode==='crown'?Math.max(0,(p?.boostUntil||0)-clock):0;
   return {remaining,ratio:1-remaining/cooldown,inReach,boostRemaining};
 }
 function updateHud(){
   const p=me(),clock=now(),remaining=Math.max(0,state.endAt-clock),live=state.players.filter(x=>!x.eliminated&&!x.left).length;
   setText(badge,state.mode==='crown'?Math.ceil(remaining/1000)+' s':live+' en pie');
   const ability=specialReady(p,clock);
   const royalFinal=crownGame?crownCeremony(state):null;
   setText(notice,royalFinal?(royalFinal.tie?'¡Reinado compartido!':royalFinal.sole===id?'¡La corona es tuya!':'👑 Ganó '+royalFinal.names[0]):clock<state.startAt?'Prepárate':describe(state,p));
   notice.classList.toggle('urgent',!!p&&(p.eliminated||state.mode==='bomb'&&state.holder===p.id));notice.classList.toggle('gold',state.mode==='crown'&&state.holder===p?.id);
   const h=state.players.find(x=>x.id===state.holder);if(bombGame)fuseDisplay=bombDisplayFuse(state,clock,fuseDisplay);const fuse=bombGame?fuseDisplay.ms/1000:Math.max(0,(state.fuseAt-clock)/1000);
   let hudText;
   if(state.mode==='bomb'){
     hudText='💣 '+fuse.toFixed(fuse<4?1:0)+' s · '+(h?.name||'Bomba');
     stageBadge.classList.toggle('danger',fuse<3.2);
     stage.classList.toggle('arush-danger',fuse<3.2);
   }else if(state.mode==='crown'){
     hudText='👑 '+(h?.name||'Sin corona')+' · '+((h?.score||0)/10).toFixed(1)+' s';
   }else{
     const safe=state.tiles?.filter(x=>x===0).length||0,crack=state.tiles?.filter(x=>x>0).length||0;
     hudText='🟩 '+safe+' firmes · ⚠ '+crack+' frágiles';
   }
   if(previousHud!==hudText){setText(stageBadge,hudText);previousHud=hudText}
   const ev=state.event,person=state.players.find(x=>x.id===ev?.id);
   const events={boom:'💥 Bomba explotó: ',fall:'💨 Cayó: ',pass:'💣 Bomba para ',steal:'👑 Corona para ','crown-claim':'👑 Corona reasignada a ',pad:'⚡ Turbo: '};
   setText(eventText,ev?.kind==='collapse'&&clock>=ev.at&&clock-ev.at<2200?'⚠ Se derrumba el borde':ev&&clock>=ev.at&&clock-ev.at<1550&&events[ev.kind]?events[ev.kind]+(person?.id===id?'¡tú!':person?.name||'')+(bombGame&&ev.kind==='pass'&&ev.from===id&&ev.bonus?' · +'+ev.bonus+' pts':''):'');
   if(fuseHUD){
     const started=clock>=state.startAt,ended=state.finished,holding=!!p&&!p.eliminated&&p.id===state.holder,watching=!!p?.eliminated;
     const ratio=ended?0:clamp((fuse*1000)/Math.max(1,state.fuseAt-(state.fuseStartedAt??state.startAt)),0,1);
     const percent=String(Math.round(ratio*100));fuseHUD.bar.style.width=percent+'%';
     if(fuseHUD.track.getAttribute('aria-valuenow')!==percent)fuseHUD.track.setAttribute('aria-valuenow',percent);
     const spoken=ended?'Mecha terminada':!started?'Preparados':Math.ceil(fuse)+' segundos';
     if(fuseHUD.track.getAttribute('aria-valuetext')!==spoken)fuseHUD.track.setAttribute('aria-valuetext',spoken);
     const urgent=started&&!ended&&fuse<=3;fuseHUD.panel.classList.toggle('critical',urgent);Audio.setBombUrgency(urgent);fuseHUD.panel.classList.toggle('holding',holding);
     setText(fuseHUD.round,'MECHA '+(state.bombRound??1));setText(fuseHUD.time,!started?'LISTOS':ended?'FIN':fuse<=3?fuse.toFixed(1)+' s':Math.ceil(fuse)+' s');
     setText(fuseHUD.holder,holding?'¡TÚ LA TIENES!':h?.name?'💣 '+h.name:'Sin bomba');setText(fuseHUD.alive,live+' / '+state.players.length+' en pie · '+bombTheme(state.arenaTheme).name);
     const winning=state.players.filter(q=>state.winners?.includes(q.id)).map(q=>q.id===id?'tú':q.name).join(' y ');
     setText(fuseHUD.status,!started?'Muévete con el joystick o las flechas. Usa Turbo.':ended?winning?'🏁 '+(winning==='tú'?'¡Ganaste!':'Ganó '+winning):'Partida terminada':watching?'👀 Modo espectador · sigue la final':holding?(ability.inReach?'¡A tu alcance! Pulsa Pasar.':'Acércate a un rival y pasa la bomba.'):'Evita a '+(h?.name||'quien tiene la bomba')+'. Usa las estaciones de turbo.');
     const beat=(state.bombRound??state.fuseAt)+':'+Math.ceil(fuse);
     if(started&&!ended&&fuse>0&&fuse<=3&&beat!==lastBeat){lastBeat=beat;Audio.sfx(holding?'bomb-held-tick':'bomb-tick')}
     section.classList.toggle('bomb-watching',watching);spectatorBar.hidden=!watching||ended;
   }
   if(crownHUD){
     const started=clock>=state.startAt,ended=state.finished,holding=p?.id===state.holder,own=p?.score??0,ceremony=crownCeremony(state);
     const livePlayers=state.players.filter(q=>!q.left&&!q.eliminated),top=Math.max(0,...livePlayers.map(q=>q.score)),leadersNow=livePlayers.filter(q=>q.score===top);
     const duration=Math.max(10,top),guard=Math.max(0,(state.transferAt-clock)/1000);
     setText(crownHUD.map,crownTheme(state.arenaTheme).name);setText(crownHUD.holder,ceremony?(ceremony.tie?'👑 EMPATE':ceremony.sole===id?'👑 ¡CAMPEÓN!':'👑 '+ceremony.names[0]):holding?'👑 ¡TÚ REINAS!':h?'👑 '+h.name:'Sin corona');
     setText(crownHUD.lock,!started?'LISTOS':ended?'FIN':guard>0?'Escudo '+guard.toFixed(1)+' s':holding?'Racha '+((p?.holdStreakMs??0)/1000).toFixed(1)+' s':'En juego');
     setText(crownHUD.own,(own/10).toFixed(1)+' s');setText(crownHUD.leaderTime,(top/10).toFixed(1)+' s');
     setText(crownHUD.leaderName,top===0?'LÍDER':leadersNow.length>1?'EMPATE · '+leadersNow.length:leadersNow[0]?.id===id?'TÚ LIDERAS':'LÍDER · '+(leadersNow[0]?.name||''));
     crownHUD.ownBar.style.width=Math.min(100,own/duration*100)+'%';crownHUD.leadBar.style.width=Math.min(100,top/duration*100)+'%';
     crownHUD.panel.classList.toggle('holding',holding);const finalSeconds=started&&!ended&&remaining<=10000;crownHUD.panel.classList.toggle('close-finish',finalSeconds);Audio.setCrownUrgency(finalSeconds);
     const recapture=Math.max(0,((p?.crownLockUntil||0)-clock)/1000),gap=Math.max(0,top-own),near=!!p&&!!h&&dist(p,h)<3.5;
     const tip=crownCoachTip({started,ended,holding,gap,remaining,inReach:ability.inReach,recapture,guard,near,name:h?.name});
     setText(crownHUD.tip,ceremony?'Final · '+(ceremony.score/10).toFixed(1)+' s con la corona':tip);
     const category=ended?'end':!started?'start':holding?'holder':ability.inReach?'reach':recapture>0?'locked':'chase';
     if(category!==lastCoachCategory&&(ended||clock-lastCoachUpdate>=650)){lastCoachCategory=category;lastCoachUpdate=clock;setText(crownHUD.announcement,{end:ceremony?(ceremony.tie?'Empate':ceremony.sole===id?'Ganaste':'Ganó '+ceremony.names[0]):'Partida terminada',start:'Prepárate',holder:'Tienes la corona',reach:'Roba la corona ahora',locked:'Espera para volver a robar',chase:'Persigue la corona'}[category]);}
     const milestone=[20,10,5].find(n=>(p?.holdStreakMs??0)>=n*1000);
     if(holding&&started&&!ended&&milestone){const key=(state.holderSince??state.startAt)+':'+milestone;
       if(key!==lastRoyalMilestone){lastRoyalMilestone=key;royalCueUntil=clock+1250;Audio.sfx('crown-milestone')}
       if(clock<royalCueUntil)setText(eventText,'👑 ¡Reinado de '+milestone+' segundos!')
     }
   }
   if(floorHUD){
     const started=clock>=state.startAt,ended=state.finished,watching=!!p?.eliminated,counts={solid:0,crack:0,hole:0};
     for(const value of state.tiles||[]){if(value===0)counts.solid++;else if(value<0)counts.hole++;else counts.crack++}
     setText(floorHUD.map,floorTheme(state.arenaTheme).name);setText(floorHUD.alive,live+' / '+state.players.length+' en pie');
     setText(floorHUD.solid,counts.solid);setText(floorHUD.crack,counts.crack);setText(floorHUD.hole,counts.hole);
     const under=p?floorTileState(state,p.x,p.y,clock):'hole',jumping=p?.jumpUntil>clock;
     const dir=direction(),ld=p?floorLanding(state,p,clock,dir.dx,dir.dy):null;
     const tile=p?(state.tiles?.[Math.floor(p.y)*state.size+Math.floor(p.x)]||0):0;
     const collapseStage=state.collapseStage||0,collapseTime=state.startAt+[0,45000,50000,55000][Math.min(3,collapseStage)];
     const activeCollapse=started&&!ended&&!watching&&collapseStage>0&&clock>=collapseTime&&clock-collapseTime<2400;
     floorHUD.panel.classList.toggle('floor-collapse',activeCollapse);
     if(collapseStage>lastFloorCollapseStage){lastFloorCollapseStage=collapseStage;if(activeCollapse)Audio.sfx('floor-collapse');}
     const message=activeCollapse&&!jumping&&under!=='danger'?'⚠ El borde se derrumba. Ve hacia el centro.':floorCoachTip({started,ended,watching,jumping,under,legacy:floorRules(state).legacy,tileLeft:Math.max(0,(tile-clock)/1000),landing:ld?.tile,remaining});
     const danger=under==='danger'&&!watching&&!jumping&&!ended&&started;floorHUD.panel.classList.toggle('floor-danger',danger);Audio.setFloorUrgency(danger||activeCollapse);
     const touched=p?.touched??0;if(lastFloorTouched!==null&&touched>lastFloorTouched&&started&&!ended&&!watching&&clock-lastFloorCrack>=300){lastFloorCrack=clock;Audio.sfx('floor-crack')}lastFloorTouched=touched;
     setText(floorHUD.coach,message);
     const key=watching?'watch':ended?'end':!started?'start':jumping?'jump':under==='danger'?'danger':activeCollapse?'collapse':under==='crack'?'crack':'safe';
     if(key!==lastFloorCue&&(key==='watch'||key==='end'||clock-lastFloorAnnouncement>=650)){lastFloorCue=key;lastFloorAnnouncement=clock;setText(floorHUD.announcement,{watch:'Eliminado; modo espectador',end:'Fin del juego',start:'Prepárate',jump:'Saltando',collapse:'El borde se derrumba. Ve al centro',danger:'Loseta a punto de caer',crack:'Loseta frágil',safe:'Loseta firme'}[key]);}
     if(key==='danger'&&clock-lastFloorWarningAt>=1100){lastFloorWarningAt=clock;Audio.sfx('floor-warning')}
     if(watching&&!ended){const focused=state.players.find(q=>q.id===floorFocus&&!q.eliminated&&!q.left);if(floorSpectator.hidden||!focused){const next=state.players.find(q=>!q.eliminated&&!q.left);floorFocus=next?.id||id;painter?.setFocus?.(floorFocus);floorSpectator.querySelector('.floor-watch-name').textContent=cameraMode==='follow'&&next?'Siguiendo a '+next.name:'Sigue la final desde la arena.'}floorSpectator.hidden=false;section.classList.add('floor-watching');}
     else{floorSpectator.hidden=true;section.classList.remove('floor-watching');}
   }
   const enabled=canMove();special.disabled=!enabled||(!ability.inReach&&(ability.remaining>0||ability.boostRemaining>420));
   const label=ability.inReach?(state.mode==='bomb'?'¡Pasar!':'¡Robar!'):state.mode==='floor'?'Saltar':'Turbo';
   special.querySelector('span').textContent=label;special.setAttribute('aria-label',label);
   charge.style.width=(Math.min(1,Math.max(0,ability.inReach?1:ability.ratio))*100)+'%';
   setText(ready,!enabled?'Espera tu turno':ability.inReach?'¡A tu alcance!':ability.boostRemaining>420?'Impulso activo · '+(ability.boostRemaining/1000).toFixed(1)+' s':ability.remaining>0?'Recargando · '+(ability.remaining/1000).toFixed(1)+' s':'¡Listo para usar!');
   buttons.forEach(b=>b.disabled=!enabled);
   // Crown uses its compact two-score HUD. Its legacy standings strip is
   // hidden at every breakpoint, so avoid rebuilding ten DOM rows per tick.
   const signature=(crownGame||floorGame)?previousLeader:JSON.stringify(state.players.map(x=>[x.id,x.score,x.eliminated,x.left]));
   if(signature!==previousLeader){
     previousLeader=signature;
     leaders.innerHTML=state.players.filter(p=>!p.left).sort((a,b)=>bombGame?compareBombRanks(a,b):Number(a.eliminated)-Number(b.eliminated)||b.score-a.score).slice(0,10).map((p,i)=>'<span class="'+(p.id===id?'own ':'')+(p.eliminated?'out':'')+'"><b>'+esc(p.name)+'</b><small>'+(state.mode==='crown'?(p.score/10).toFixed(1)+' s':p.score+' pts')+'</small></span>').join('');
   }
 }
 let painter,using3D=false;const frameInterval=reduced?80:floorGame&&qualityFor(g,reduced).lod==='low'?33:25;
 try{painter=makeThree(visual,labels,state,id,reduced);using3D=true}catch{visual.innerHTML='';labels.innerHTML='';painter=makeCanvas(visual,state,id,reduced)}
 if(floorGame){painter.setCameraMode?.(cameraMode);painter.setFocus?.(floorFocus);}
 function drawFloorMinimap(t,clock){
   if(!floorMinimap||floorMinimap.hidden||t-lastMiniDraw<200)return;lastMiniDraw=t;
   const ctx=floorMinimap.getContext('2d');if(!ctx)return;
   const size=state.size,unit=128/size,base=6,palette=floorTheme(state.arenaTheme);
   ctx.clearRect(0,0,140,140);ctx.fillStyle='#14203ddd';ctx.fillRect(0,0,140,140);
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
     const st=state.tiles?.[y*size+x]??0;if(st<0)continue;
     ctx.fillStyle=st>0?st-clock<650?'#ff5465':'#ffb56d':!floorRules(state).legacy&&floorReinforced(state.arenaTheme,size,x,y)?palette.trim:palette.tiles[(x+y)%2];
     ctx.fillRect(base+x*unit,base+y*unit,Math.max(1,unit-.72),Math.max(1,unit-.72))
   }
   for(const q of state.players){if(q.eliminated||q.left)continue;const x=base+q.x*unit,y=base+q.y*unit,own=q.id===floorFocus;
     ctx.fillStyle=own?'#b5ffff':'#ffeeab';ctx.strokeStyle=own?'#103c67':'#75481b';ctx.lineWidth=1.3;
     if(own){ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x+5,y);ctx.lineTo(x,y+5);ctx.lineTo(x-5,y);ctx.closePath();ctx.fill();ctx.stroke()}
     else{ctx.beginPath();ctx.arc(x,y,2.8,0,Math.PI*2);ctx.fill();ctx.stroke()}
   }
 }
 function fallback(){
   if(!using3D||destroyed)return;using3D=false;
   try{painter.destroy()}catch{}
   visual.innerHTML='';labels.innerHTML='';painter=makeCanvas(visual,state,id,reduced);painter.setCameraMode?.(cameraMode);painter.setFocus?.(floorFocus);
 }
 // Mobile browsers may reclaim the WebGL context after backgrounding or
 // running low on memory. Preserve match state and input, only swap paint.
 on(visual,'webglcontextlost',e=>{e.preventDefault();fallback()},{capture:true});
 function draw(t){
   if(destroyed)return;raf=requestAnimationFrame(draw);
   if(t-frameAt<frameInterval)return;const elapsed=frameAt?Math.min(100,t-frameAt):25;frameAt=t;
   const clock=now();if(floorGame)drawFloorMinimap(t,clock);if((crownGame||floorGame)&&document.querySelector('dialog[open]'))clearInput();else input();animateEvent();updateHud();
   for(const p of state.players){
     let d=positions.get(p.id);if(!d){d={x:p.x,y:p.y};positions.set(p.id,d)}
     const age=clamp((clock-(state.stepAt??clock))/1000,0,.2),lead=p.id===id?.13:.0;
     let x=clamp(p.x+(p.vx||0)*(age+lead),.35,state.size-.35),y=clamp(p.y+(p.vy||0)*(age+lead),.35,state.size-.35);
     if(p.id===id&&canMove()){
       const input=direction(),speed=(state.mode==='floor'?floorRules(state).speed:state.mode==='bomb'?3.5:3.2)*(p.boostUntil>clock?1.52:1)*(p.jumpUntil>clock?1.25:1)*(state.mode==='crown'&&state.holder===p.id?CROWN_CARRIER_SPEED:1);
       if(Math.abs(input.dx)+Math.abs(input.dy)>.1){x=clamp(p.x+input.dx*speed*(age+lead),.35,state.size-.35);y=clamp(p.y+input.dy*speed*(age+lead),.35,state.size-.35)}
     }
     const f=reduced?1:1-Math.exp(-elapsed/85);d.x+=(x-d.x)*f;d.y+=(y-d.y)*f;
   }
   try{if(floorGame){const p=me(),d=direction();painter.setLanding?.(p&&!p.eliminated&&canMove()&&(Math.abs(d.dx)+Math.abs(d.dy)>.12||p.jumpUntil>clock)?floorLanding(state,p,clock,d.dx,d.dy):null)}painter.draw(state,positions,clock,t)}catch(err){if(using3D){fallback();painter.draw(state,positions,clock,t)}else throw err}
 }
 raf=requestAnimationFrame(draw);updateHud();
 return {update(next){if(!next)return;state=next;if(me()?.eliminated||state.finished)clearInput();updateHud()},destroy(){destroyed=true;if(bombGame)Audio.setBombUrgency(false);if(crownGame)Audio.setCrownUrgency(false);if(floorGame)Audio.setFloorUrgency(false);ctrl.abort();cancelAnimationFrame(raf);painter.destroy();root.innerHTML=''}};
}

export function arenaRenderQuality({mode,players,width,cores=2,memory=4,dpr=1,reduced=false}){
 const chase=mode==='bomb'||mode==='crown'||mode==='floor',constrained=chase&&(reduced||players>=8||cores<=4||memory<=3);
 const detailed=chase&&!constrained&&players<=6&&width>=850&&cores>=6&&memory>=4;
 return {lod:detailed?'high':'low',pixelRatio:Math.min(constrained?1.25:1.8,Math.max(1,dpr)),canvasRatio:Math.min(constrained?1.5:2,Math.max(1,dpr)),antialias:!constrained,powerPreference:detailed?'high-performance':'low-power'}
}
function qualityFor(g,reduced){return arenaRenderQuality({mode:g.mode,players:g.players.length,width:window.innerWidth||400,cores:navigator.hardwareConcurrency||2,memory:navigator.deviceMemory??4,dpr:window.devicePixelRatio||1,reduced})}
function makeThree(visual,labels,g,id,reduced){
 const T=window.THREE;if(!T?.WebGLRenderer)throw Error('WebGL no disponible');
 const quality=qualityFor(g,reduced),lod=quality.lod;
 let renderer,observer;const disposables=new Set(),factory=createAvatarFactory(T,{lod,merge:true});
 const own=x=>{disposables.add(x);return x},material=(c,extra={})=>own(new T.MeshStandardMaterial({color:c,roughness:.65,...extra}));
 try{
   renderer=new T.WebGLRenderer({alpha:true,antialias:quality.antialias,powerPreference:quality.powerPreference});
 }catch(e){factory.dispose();throw e}
 const palette=g.mode==='floor'?floorTheme(g.arenaTheme):g.mode==='crown'?crownTheme(g.arenaTheme):bombTheme(g.arenaTheme),decor=backdrop(visual,g.mode,g.arenaTheme)
 renderer.setPixelRatio(quality.pixelRatio);renderer.setClearColor(0,0);visual.appendChild(renderer.domElement);
 const scene=new T.Scene(),size=g.size,center=size/2,camera=new T.OrthographicCamera(-1,1,1,-1,.1,150);scene.name='arena-'+g.mode+'-'+(g.arenaTheme??'default');
 const light=new T.HemisphereLight(0xfff5da,0x53558d,2.25),key=new T.DirectionalLight(0xfff1d6,2.7),rim=new T.DirectionalLight(0x9acfff,1.0);
 key.position.set(-6,15,9);rim.position.set(12,6,-9);scene.add(light,key,rim);
 let floorCamera='full',focusId=id,landingHint=null,floorBatches=null,floorBatchKey='',floorFirstFrame=true;
 function floorSurfaceTexture(kind){
   if(g.mode!=='floor'||!T.CanvasTexture)return null;
   const cv=document.createElement('canvas');cv.width=64;cv.height=64;const c=cv.getContext('2d');if(!c)return null;
   c.fillStyle='#ffffff';c.fillRect(0,0,64,64);
   if(kind==='crack'){
     c.strokeStyle='#492f35';c.lineWidth=3;c.lineJoin='round';c.beginPath();c.moveTo(8,0);c.lineTo(24,21);c.lineTo(18,30);c.lineTo(41,41);c.lineTo(34,51);c.lineTo(56,64);c.stroke();
     c.lineWidth=2;c.beginPath();c.moveTo(24,21);c.lineTo(39,10);c.lineTo(49,0);c.moveTo(41,41);c.lineTo(56,35);c.lineTo(64,27);c.moveTo(18,30);c.lineTo(0,39);c.stroke();
   }else{c.strokeStyle='#949494';c.lineWidth=3;c.strokeRect(3,3,58,58);c.lineWidth=2;c.beginPath();c.moveTo(32,12);c.lineTo(48,32);c.lineTo(32,52);c.lineTo(16,32);c.closePath();c.stroke();}
   const tex=own(new T.CanvasTexture(cv));tex.needsUpdate=true;return tex;
 }
 function floorSlabGeometry(){
   if(g.mode!=='floor'||lod!=='high'||!T.ExtrudeGeometry)return new T.BoxGeometry(.94,.26,.94);
   const shape=new T.Shape(),w=.435,c=.075;
   shape.moveTo(-w+c,-w);shape.lineTo(w-c,-w);shape.lineTo(w,-w+c);shape.lineTo(w,w-c);shape.lineTo(w-c,w);shape.lineTo(-w+c,w);shape.lineTo(-w,w-c);shape.lineTo(-w,-w+c);shape.closePath();
   const geo=new T.ExtrudeGeometry(shape,{depth:.20,steps:1,bevelEnabled:true,bevelThickness:.026,bevelSize:.026,bevelSegments:1,curveSegments:1});geo.rotateX(-Math.PI/2);geo.translate(0,-.10,0);
   const position=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(position.getX(i)+.48)/.96,(position.getZ(i)+.48)/.96);uv.needsUpdate=true;geo.computeVertexNormals();return geo;
 }
 const tileGeo=own(floorSlabGeometry()),tileMats=g.mode==='bomb'?palette.tiles.map(c=>material(c,{roughness:.58})):g.mode==='crown'?palette.tiles.map(c=>material(c,{roughness:.52})):palette.tiles.map(c=>material(c,{roughness:.48})),warning=material('#ff8d42',{emissive:0xe94822,emissiveIntensity:.22}),critical=material('#dc3547',{emissive:0xef2642,emissiveIntensity:.35}),tileMeshes=[];
 const crackTexture=floorSurfaceTexture('crack');if(crackTexture){warning.map=crackTexture;critical.map=crackTexture;warning.needsUpdate=critical.needsUpdate=true;}
 // The royal board is static. Two instanced batches replace 121 tile
 // draw calls; the destructible floor still has individually animated tiles.
 if(g.mode==='floor'&&T.InstancedMesh){
   const reinforcedTexture=floorSurfaceTexture('reinforced');const reinforced=material(palette.trim,{metalness:.14,roughness:.42,...(reinforcedTexture?{map:reinforcedTexture}:{})});
   floorBatches=[tileMats[0],tileMats[1],reinforced,warning,critical,warning].map((mat,i)=>{
     const mesh=new T.InstancedMesh(tileGeo,mat,size*size);mesh.count=0;mesh.name='floor-tile-batch-'+i;mesh.frustumCulled=false;scene.add(mesh);if(typeof mesh.dispose==='function')disposables.add(mesh);return mesh;
   });
 }else if(g.mode==='crown'&&T.InstancedMesh){
   const m=new T.Matrix4();
   for(let parity=0;parity<2;parity++){
     const count=Math.floor((size*size+(parity===0?1:0))/2),mesh=new T.InstancedMesh(tileGeo,tileMats[parity],count);let i=0;
     mesh.name='crown-tile-batch-'+parity;
     for(let y=0;y<size;y++)for(let x=0;x<size;x++)if((x+y)%2===parity){m.makeTranslation(x+.5,-.15,y+.5);mesh.setMatrixAt(i++,m)}
     mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere?.();scene.add(mesh);
     if(typeof mesh.dispose==='function')disposables.add(mesh);
   }
 }else for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   let o=new T.Mesh(tileGeo,tileMats[(x+y)%2]);o.position.set(x+.5,-.15,y+.5);scene.add(o);tileMeshes.push(o)
 }
 const platformGeo=own(new T.BoxGeometry(size+.38,.42,size+.38)),platformMat=material(g.mode!=='floor'?palette.base:'#8576b9');
 if(g.mode!=='floor'){const base=new T.Mesh(platformGeo,platformMat);base.position.set(center,-.46,center);scene.add(base)}
 // Beveled corner posts and thin lane trim frame the stage.
 const rails=material(palette.trim,{metalness:.2});
 if(g.mode!=='floor'){
   const hor=own(new T.BoxGeometry(size,.15,.10)),ver=own(new T.BoxGeometry(.10,.15,size));
   for(const n of [0,size]){const a=new T.Mesh(hor,rails);a.position.set(center,.04,n);scene.add(a);const b=new T.Mesh(ver,rails);b.position.set(n,.04,center);scene.add(b)}
 }
 const postGeo=own(new T.CylinderGeometry(.13,.18,.6,8)),ballGeo=own(new T.SphereGeometry(.18,12,8));
 for(const x of [0,size])for(const z of [0,size]){let post=new T.Mesh(postGeo,rails);post.position.set(x,.21,z);scene.add(post);let bulb=new T.Mesh(ballGeo,rails);bulb.position.set(x,.60,z);scene.add(bulb)}
 // Decorative suspended clouds/orbs provide parallax depth without covering
 // the playable tiles. No assets or network fetch are required.
 const orbitGeo=own(new T.SphereGeometry(.34,12,8)),orbitMat=material(g.mode==='crown'?'#f9e4f8':g.mode==='floor'?palette.trim:'#a890ef');
 for(let j=0;j<12;j++){
   const a=j*Math.PI/6;const o=new T.Mesh(orbitGeo,orbitMat);const r=size*.86+(j%3)*.4;
   o.position.set(center+Math.cos(a)*r,-.9-(j%3)*.45,center+Math.sin(a)*r);o.scale.set(1.5+(j%2),.58,1.1);scene.add(o)
 }
 const shadowGeo=own(new T.CircleGeometry(.36,20)),shadowMat=own(new T.MeshBasicMaterial({color:'#201f47',transparent:true,opacity:.24,depthWrite:false}));
 let bombGlow=null,bombSpark=null;
 if(g.mode!=='floor'){
   const edge=material(palette.trim,{emissive:palette.trim,emissiveIntensity:.55,metalness:.2});if(g.mode==='bomb')bombGlow=edge;
   const outer=own(new T.BoxGeometry(size+.44,.16,.08)),side=own(new T.BoxGeometry(.08,.16,size+.44));
   for(const at of [-.18,size+.18]){const a=new T.Mesh(outer,edge),b=new T.Mesh(side,edge);a.position.set(center,-.23,at);b.position.set(at,-.23,center);scene.add(a,b)}
   const emblem=new T.Mesh(own(new T.RingGeometry(.98,1.04,48)),own(new T.MeshBasicMaterial({color:palette.emblem,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false})));emblem.position.set(center,.025,center);emblem.rotation.x=-Math.PI/2;scene.add(emblem);
 }
 if(g.mode==='crown'){
   // Decorative royal landmarks sit below the board's edge and never
   // participate in collisions. Shared geometries keep draw cost bounded.
   const stone=material(palette.sides[0]),gold=material(palette.trim,{metalness:.25,roughness:.45}),leaf=material('#4e9e77'),petal=material('#eb9cae');
   const towerGeo=own(new T.CylinderGeometry(.16,.22,.62,8)),capGeo=own(new T.ConeGeometry(.24,.35,8)),budGeo=own(new T.SphereGeometry(.16,8,6)),lanternGeo=own(new T.BoxGeometry(.19,.23,.19));
   const lightMat=material('#fff0b6',{emissive:0xffd36b,emissiveIntensity:.6});
   function prop(geo,mat,x,y,z){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);scene.add(o);return o}
   for(const [x,z] of [[-.24,-.24],[size+.24,-.24],[size+.24,size+.24],[-.24,size+.24]]){
     prop(towerGeo,stone,x,-.43,z);
     if(g.arenaTheme==='garden'){
       prop(budGeo,leaf,x,-.04,z).scale.set(1.6,1.6,1.6);
       for(const [dx,dz] of [[.18,0],[-.18,0],[0,.18]])prop(budGeo,petal,x+dx,-.11,z+dz).scale.setScalar(.38)
     }else if(g.arenaTheme==='moon'){
       prop(lanternGeo,lightMat,x,-.05,z);prop(capGeo,stone,x,.14,z).scale.setScalar(.75)
     }else{
       prop(capGeo,gold,x,.07,z);prop(budGeo,gold,x,.29,z).scale.setScalar(.48)
     }
   }
   const crest=new T.Shape();crest.moveTo(-.65,.05);crest.lineTo(-.7,-.5);crest.lineTo(-.25,-.16);crest.lineTo(0,-.71);crest.lineTo(.25,-.16);crest.lineTo(.7,-.5);crest.lineTo(.65,.05);crest.closePath();
   const emblem=new T.Mesh(own(new T.ShapeGeometry(crest)),own(new T.MeshBasicMaterial({color:palette.emblem,transparent:true,opacity:.32,side:T.DoubleSide,depthWrite:false})));
   emblem.rotation.x=-Math.PI/2;emblem.position.set(center,.025,center);scene.add(emblem);
   // A slim inlaid ornament marks a clear route around the outer lanes.
   const inlayGeo=own(new T.BoxGeometry(.19,.02,.19)),inlayMat=material(palette.emblem,{metalness:.12,roughness:.55});
   for(let j=1;j<size;j+=2){for(const [x,z] of [[j,.39],[size-.39,j],[size-j,size-.39],[.39,size-j]]){
     const m=prop(inlayGeo,inlayMat,x,.004,z);m.rotation.y=Math.PI/4;
   }}
 }
 if(g.mode==='floor'){
   // Distinct environmental geometry is below the board, not collision.
   const prop=(geo,mat,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);scene.add(m);return m;};
   const solid=material(palette.sides[0],{roughness:.52}),glow=material(palette.trim,{emissive:palette.trim,emissiveIntensity:.30,roughness:.28,metalness:.18});
   const prism=own(new T.CylinderGeometry(.13,.33,.72,5)),tip=own(new T.OctahedronGeometry(.27)),block=own(new T.BoxGeometry(.48,.62,.48)),ring=own(new T.TorusGeometry(.26,.055,6,18)),panel=own(new T.BoxGeometry(.58,.06,.32));
   const anchors=[[-.35,-.35],[size+.35,-.35],[size+.35,size+.35],[-.35,size+.35]];
   if(lod==='high')anchors.push([center,-.47],[size+.47,center],[center,size+.47],[-.47,center]);
   for(const [x,z] of anchors){
     if(g.arenaTheme==='glacier'){
       prop(prism,solid,x,-.7,z);const crystal=prop(tip,glow,x,-.22,z);crystal.scale.set(1,1.5,1);crystal.rotation.y=Math.PI/5;
     }else if(g.arenaTheme==='lava'){
       prop(block,solid,x,-.72,z);const brazier=prop(ring,glow,x,-.28,z);brazier.rotation.x=Math.PI/2;
       prop(tip,glow,x,-.34,z).scale.setScalar(.52);
     }else{
       prop(block,solid,x,-.72,z);const disc=prop(ring,glow,x,-.26,z);disc.rotation.x=Math.PI/2;
       const solar=prop(panel,glow,x+.32,-.51,z);solar.rotation.y=Math.PI/4;
     }
   }
 }
 const marker=new T.Group(),bombMat=material('#323052',{metalness:.18}),goldMat=material('#f8c745',{metalness:.36,emissive:0xf8a440,emissiveIntensity:.13}),whiteMat=material('#fff0c2');
 if(g.mode==='bomb'){
   const body=new T.Mesh(own(new T.SphereGeometry(.27,18,13)),bombMat);marker.add(body);
   const fuse=new T.Mesh(own(new T.CylinderGeometry(.025,.038,.22,10)),whiteMat);fuse.rotation.z=-.55;fuse.position.set(.1,.3,0);marker.add(fuse);
   const spark=new T.Mesh(own(new T.SphereGeometry(.095,12,8)),material('#ff8643',{emissive:0xff6b21,emissiveIntensity:.8}));spark.position.set(.16,.39,0);marker.add(spark);bombSpark=spark
 }else if(g.mode==='crown'){
   const ring=new T.Mesh(own(new T.CylinderGeometry(.29,.24,.15,12,1,true)),goldMat);marker.add(ring);
   const peakGeo=own(new T.ConeGeometry(.105,.25,4)),gemGeo=own(new T.OctahedronGeometry(.06)),gemMat=material('#ff6395');
   for(let j=0;j<5;j++){const a=j*2*Math.PI/5;let o=new T.Mesh(peakGeo,goldMat);o.position.set(Math.cos(a)*.22,.17,Math.sin(a)*.22);o.rotation.y=a;marker.add(o);let gem=new T.Mesh(gemGeo,gemMat);gem.position.set(Math.cos(a)*.22,.25,Math.sin(a)*.22);marker.add(gem)}
 }
 marker.name='arena-objective';scene.add(marker);marker.visible=g.mode!=='floor';
 const people=new Map(),v=new T.Vector3(),drops=new Map();
 const padBase=own(new T.CylinderGeometry(.41,.45,.09,8)),padActive=material('#7dffcd',{emissive:0x13c87d,emissiveIntensity:.5}),padOff=material('#61718b'),sparkGeo=own(new T.RingGeometry(.26,.42,8)),sparkMat=own(new T.MeshBasicMaterial({color:'#ffed76',side:T.DoubleSide})),pads=(g.pads||[]).map(p=>{
   const base=new T.Mesh(padBase,padOff);base.position.set(p.x,.015,p.y);scene.add(base);
   const ringMaterial=g.mode!=='floor'?own(sparkMat.clone()):sparkMat;const ring=new T.Mesh(sparkGeo,ringMaterial);ring.rotation.x=-Math.PI/2;ring.position.set(p.x,.075,p.y);scene.add(ring);return {base,ring};
 });
 const rippleGeo=own(new T.RingGeometry(.82,1,32)),selfMat=own(new T.MeshBasicMaterial({color:'#ffffff',side:T.DoubleSide,transparent:true,opacity:.9,depthWrite:false})),holdMat=own(new T.MeshBasicMaterial({color:g.mode==='bomb'?'#ff6b64':'#ffe37b',side:T.DoubleSide,transparent:true,opacity:.86,depthWrite:false}));
 const watchMat=g.mode==='floor'?own(new T.MeshBasicMaterial({color:'#77f7e6',side:T.DoubleSide,transparent:true,opacity:.9,depthWrite:false})):null;
 const burstMat=own(new T.MeshBasicMaterial({color:'#ffdf77',side:T.DoubleSide,transparent:true,opacity:0,depthWrite:false}));
 const burst=new T.Mesh(rippleGeo,burstMat);burst.rotation.x=-Math.PI/2;burst.visible=false;scene.add(burst);
 let reachRing=null,landingRing=null;
 if(g.mode==='floor'){landingRing=new T.Mesh(own(new T.RingGeometry(.34,.48,24)),own(new T.MeshBasicMaterial({color:'#72ffbd',side:T.DoubleSide,transparent:true,opacity:.78,depthWrite:false})));landingRing.rotation.x=-Math.PI/2;landingRing.name='floor-landing-preview';landingRing.visible=false;scene.add(landingRing);}
 if(g.mode==='crown'){
   reachRing=new T.Mesh(own(new T.RingGeometry(1.49,1.55,48)),own(new T.MeshBasicMaterial({color:'#ffe39a',side:T.DoubleSide,transparent:true,opacity:.42,depthWrite:false})));
   reachRing.name='crown-reach';reachRing.rotation.x=-Math.PI/2;reachRing.visible=false;scene.add(reachRing);
 }
 const particles=[];
 if(g.mode==='bomb'||g.mode==='crown'||g.mode==='floor'){
   const geo=own(new T.OctahedronGeometry(.08));
   const colors=g.mode==='bomb'?['#fff5bb','#ff9a43','#ff5b70']:g.mode==='floor'?[palette.trim,'#ffb267','#ff836e']:['#fff3b0','#ffd86d','#dda5fa'];
   for(let i=0;i<(g.mode==='bomb'?24:12);i++){const m=own(new T.MeshBasicMaterial({color:colors[i%3],transparent:true,depthWrite:false})),p=new T.Mesh(geo,m);p.visible=false;scene.add(p);particles.push(p)}
 }
 function add(p,i){
   const o=factory.build(p.look||{character:'c'+i},{lod});o.root.name='arena-player-'+p.id;o.root.scale.setScalar(g.mode!=='floor'?.62:.58);scene.add(o.root);
   const shadow=new T.Mesh(shadowGeo,shadowMat);shadow.rotation.x=-Math.PI/2;shadow.position.y=.006;scene.add(shadow);
   const label=document.createElement('span');label.className='arush-player-label'+(p.id===id?' own':'');label.textContent=p.name;labels.appendChild(label);
   const halo=new T.Mesh(rippleGeo,p.id===id?selfMat:holdMat);halo.rotation.x=-Math.PI/2;halo.scale.setScalar(.47);scene.add(halo);
   const base=joint=>[joint.rotation.x,joint.rotation.y,joint.rotation.z];
   people.set(p.id,{o,shadow,label,halo,phase:i*.8,angle:0,rest:{arms:o.arms.map(base),legs:o.legs.map(base),body:base(o.body),head:base(o.head)}})
 }
 function fit(){
   const w=visual.clientWidth||600,h=visual.clientHeight||450;renderer.setSize(w,h,false);decor.draw(w,h);
   const ratio=w/h,span=size*.88+.9;
   if(g.mode!=='floor'){const yspan=Math.max(size*.63+1.2,(size*Math.SQRT1_2+.7)/ratio);camera.left=-yspan*ratio;camera.right=yspan*ratio;camera.top=yspan;camera.bottom=-yspan;camera.position.set(center+size,size*2.15,center+size);camera.lookAt(center,0,center);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return}
   const full=Math.max(size*.64+1.6,(size*Math.SQRT1_2+.9)/ratio),yspan=full*(floorCamera==='follow'?.64:1);
   camera.left=-yspan*ratio;camera.right=yspan*ratio;camera.top=yspan;camera.bottom=-yspan;
   camera.position.set(center+size,size*2.15,center+size);camera.lookAt(center,0,center);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 }
 observer=typeof ResizeObserver==='function'?new ResizeObserver(fit):null;observer?.observe(visual);fit();
 function draw(state,positions,clock,t){
   const focus=positions.get(id)
   if(g.mode==='floor'){
     const f=positions.get(focusId)||state.players.find(p=>p.id===focusId&&!p.eliminated&&!p.left),zoom=floorCamera==='follow'&&f;
     const x=zoom?center+(f.x-center)*.82:center,z=zoom?center+(f.y-center)*.82:center;
     camera.position.set(x+size,size*2.15,z+size);camera.lookAt(x,0,z);camera.updateMatrixWorld()
   }
   const phase=t/1000,ceremony=crownCeremony(state);
   (state.pads||[]).forEach((p,i)=>{const obj=pads[i];if(!obj)return;const active=clock>=p.readyAt;obj.base.material=active?padActive:padOff;obj.ring.visible=active||g.mode!=='floor';obj.ring.rotation.z=reduced?0:phase*1.7;if(g.mode!=='floor'){const ratio=active?1:clamp(1-(p.readyAt-clock)/6000,0,1);obj.ring.material.color.set(active?'#ffed76':'#9497bf');obj.ring.scale.setScalar(.45+ratio*.55)}});
   const ev=g.mode==='crown'?(state.recentEvents?.findLast(e=>e.kind==='steal'&&clock-e.at>=0&&clock-e.at<650)||state.event):state.event,person=state.players.find(p=>p.id===ev?.id),age=clock-(ev?.at||0);
   if(bombGlow){const near=state.fuseAt-clock<3000&&!state.finished&&clock>=state.startAt;bombGlow.emissiveIntensity=near&&!reduced?.55+.2*Math.sin(phase*9):.55;
     bombSpark?.scale.setScalar(near&&!reduced?1+.2*Math.sin(phase*14):1);
     const blast=(state.recentEvents||[ev]).findLast(e=>e?.kind==='boom'&&clock-e.at>=0&&clock-e.at<850);
     const victim=state.players.find(p=>p.id===blast?.id),f=blast?clamp((clock-blast.at)/850,0,1):1;
     particles.forEach((p,i)=>{p.visible=!!victim&&!reduced;if(!p.visible)return;const a=i*2.399963,r=f*(1+(i%5)*.33);p.position.set(victim.x+Math.cos(a)*r,.18+Math.sin(f*Math.PI)*(.55+(i%4)*.23),victim.y+Math.sin(a)*r);p.rotation.set(f*5+i,a,f*3);p.scale.setScalar(Math.max(.03,1-f*.8));p.material.opacity=1-f})
   }
   if(g.mode==='crown'){
     const flight=state.recentEvents?.findLast(e=>e.kind==='steal'&&clock-e.at>=0&&clock-e.at<540),a=state.players.find(p=>p.id===flight?.from),b=state.players.find(p=>p.id===flight?.id);
     const progress=flight?clamp((clock-flight.at)/540,0,1):1;
     particles.forEach((p,i)=>{p.visible=!!a&&!!b&&!reduced&&!state.finished;if(!p.visible)return;
       const f=clamp(progress*1.7-i*.045,0,1),start=positions.get(a.id)||a,end=positions.get(b.id)||b,angle=i*2.399963;
       const spread=f*.27; p.position.set(start.x+(end.x-start.x)*f+Math.cos(angle)*spread,.45+Math.sin(f*Math.PI)*.96+(i%3)*.08,end.y*f+start.y*(1-f)+Math.sin(angle)*spread);
       p.rotation.set(f*3,angle+f*4,i);p.material.opacity=1-progress;p.scale.setScalar(.6+Math.sin(Math.PI*f)*.7);
     });
   }
   if(g.mode==='floor'){
     const fall=(state.recentEvents||[]).findLast(e=>e.kind==='fall'&&clock-e.at>=0&&clock-e.at<650),f=fall?clamp((clock-fall.at)/650,0,1):1;
     particles.forEach((p,i)=>{p.visible=!!fall&&!reduced;if(!p.visible)return;const a=i*2.399963,r=f*(.6+(i%4)*.26);p.position.set((fall.x??0)+Math.cos(a)*r,-f*f*1.9+Math.sin(Math.PI*f)*.33,(fall.y??0)+Math.sin(a)*r);p.rotation.set(a,f*4,i);p.material.opacity=1-f;p.scale.setScalar(1-f*.65)})
   }
   burst.visible=!!person&&!reduced&&['boom','fall','steal','pass','pad','jump','land'].includes(ev?.kind)&&age>=0&&age<500;
   if(burst.visible){burst.position.set(ev.x??person.x,.045,ev.y??person.y);burst.scale.setScalar(.55+age/200);burstMat.opacity=1-age/500;burstMat.color.set(ev.kind==='boom'?'#ff664b':ev.kind==='fall'?'#7ce5f4':'#ffdf77');}
   if(floorBatches){
     const codes=state.tiles||[],keyParts=[];let falling=false;
     for(let k=0;k<size*size;k++){const st=codes[k]??0;
       if(st<0){if(!drops.has(k))drops.set(k,floorFirstFrame?t-460:t);const d=reduced?1:Math.min(1,(t-drops.get(k))/460);keyParts.push(d>=1?'h':'f'+k);if(d<1)falling=true;}
       else {drops.delete(k);keyParts.push(st>0?(st-clock<650?'r':'w'):'s');}
     }
     const kStr=keyParts.join('|');floorFirstFrame=false;
     if(kStr!==floorBatchKey||falling){
       floorBatchKey=kStr;const mat=new T.Matrix4(),counts=[0,0,0,0,0,0];
       for(let k=0;k<size*size;k++){const st=codes[k]??0,x=k%size,y=Math.floor(k/size);let batch=(x+y)%2,lift=-.15,scale=1;
         if(st<0){const d=reduced?1:Math.min(1,(t-drops.get(k))/460);if(d>=1)continue;batch=5;lift=-.15-d*d*3;scale=1-d*.42}
         else if(st>0)batch=st-clock<650?4:3;
         else if(!floorRules(state).legacy&&floorReinforced(g.arenaTheme,size,x,y))batch=2;
         mat.makeScale(scale,scale,scale);mat.setPosition(x+.5,lift,y+.5);floorBatches[batch].setMatrixAt(counts[batch]++,mat);
       }
       floorBatches.forEach((mesh,i)=>{mesh.count=counts[i];mesh.instanceMatrix.needsUpdate=true;})
     }
   }
   for(let k=0;k<tileMeshes.length;k++){
     const mesh=tileMeshes[k],status=state.tiles?.[k]??0;
     if(status===-1){
       if(!drops.has(k))drops.set(k,t);
       const d=reduced?1:Math.min(1,(t-drops.get(k))/450);
       mesh.position.y=-.15-d*d*3;mesh.visible=d<1;
     }else{
       drops.delete(k);mesh.position.y=-.15;mesh.visible=true;
       const tileM=tileMats[(k%size+Math.floor(k/size))%2];mesh.material=status>0?(status-clock<650?critical:warning):tileM;
     }
   }
   const tags=[],crownTags=[];
   state.players.forEach((p,i)=>{
     if(!people.has(p.id))add(p,i);
     const rig=people.get(p.id),{o,shadow,label,halo,rest}=rig,d=positions.get(p.id)||p;
     const fall=state.mode==='floor'&&p.eliminated&&!p.left&&!reduced?(state.recentEvents||[]).findLast(e=>e.kind==='fall'&&e.id===p.id&&clock-e.at>=0&&clock-e.at<570):null;
     const fallen=fall?clamp((clock-fall.at)/570,0,1):0,hidden=(p.eliminated||p.left)&&!fall;
     o.root.visible=!hidden;shadow.visible=!hidden&&!fall;if(hidden||fall||!['crown','floor'].includes(g.mode))label.hidden=hidden||!!fall;const champion=state.finished&&state.winners?.includes(p.id);halo.visible=!hidden&&!fall&&(p.id===id||g.mode==='floor'&&p.id===focusId||state.holder===p.id||p.boostUntil>clock||champion);
     if(hidden)return;
     if(fall){o.root.position.set(d.x,-2.7*fallen*fallen,d.y);o.root.scale.setScalar(.58*(1-.35*fallen));o.root.rotation.z=.35*fallen;return}
     if(g.mode==='floor'){o.root.scale.setScalar(.58);o.root.rotation.z=0}
     const jumping=p.jumpUntil>clock,air=jumping&&!reduced?Math.sin(Math.PI*clamp((p.jumpUntil-clock)/floorRules(state).jumpMs,0,1))*.82:0;
     const speed=Math.hypot(p.vx||0,p.vy||0),bounce=!reduced?.035*Math.sin(phase*10+i)+(speed>.1?.045*Math.abs(Math.sin(phase*17)):0):0;
     if(g.mode==='crown')holdMat.color.set(!state.finished&&clock<state.transferAt?'#b5e8ff':'#ffe37b');halo.material=champion?holdMat:g.mode==='floor'&&p.id===focusId&&focusId!==id?watchMat:state.holder===p.id&&!state.finished?holdMat:selfMat;halo.position.set(d.x,.025,d.y);halo.scale.setScalar(champion?.90:state.holder===p.id?.68:.48);
     o.root.position.set(d.x,air+bounce,d.y);shadow.position.set(d.x,.006,d.y);shadow.scale.setScalar(1-Math.min(.3,air*.25));
     if(speed>.1){
       const heading=Math.atan2(p.vx,p.vy);
       if(g.mode!=='floor'&&!reduced){const delta=Math.atan2(Math.sin(heading-rig.angle),Math.cos(heading-rig.angle));rig.angle+=delta*.28;o.root.rotation.y=rig.angle}
       else{o.root.rotation.y=heading;rig.angle=heading}
     }
     if(!reduced&&g.mode!=='floor'){
       const running=speed>.1,boosted=p.boostUntil>clock,stride=running?Math.sin(phase*(boosted?22:17)+i)*(boosted?.60:.43):0;
       const gesture=(state.recentEvents||[]).findLast(e=>(e.kind==='pass'&&e.from===p.id||e.kind==='steal'&&e.id===p.id)&&clock-e.at>=0&&clock-e.at<420);
       const pass=gesture?Math.sin(Math.PI*clamp((clock-gesture.at)/420,0,1)):0;
       const isWinner=state.finished&&state.winners?.includes(p.id),cheer=isWinner?Math.max(.35,Math.sin(phase*14)*.18+.7):0;
       o.body.rotation.set(rest.body[0]+(running?.07:0)+(boosted?.10:0),rest.body[1],rest.body[2]+(running?stride*.09:0));
       o.head.rotation.set(rest.head[0]-(running?.06:0),rest.head[1],rest.head[2]+(running?stride*.055:0));
       for(let j=0;j<o.arms.length;j++){const r=rest.arms[j],side=j<o.arms.length/2?-1:1;o.arms[j].rotation.set(r[0]+(j%2?-1:1)*stride-pass*.9,r[1],r[2]+side*(pass*.5+cheer*1.7))}
       for(let j=0;j<o.legs.length;j++){const r=rest.legs[j];o.legs[j].rotation.set(r[0]+(j%2?1:-1)*stride,r[1],r[2])}
     }else if(!reduced){
       const run=speed>.1?Math.sin(phase*17+i)*.44:0,leap=jumping?.65:0,cheer=champion?.8:0;
       o.body.rotation.set(rest.body[0]+(jumping?-.13:speed>.1?.07:0),rest.body[1],rest.body[2]);
       for(let j=0;j<o.arms.length;j++){const r=rest.arms[j],side=j<o.arms.length/2?-1:1;o.arms[j].rotation.set(r[0]+(j%2?-1:1)*run-leap*.8,r[1],r[2]+side*(leap*.9+cheer))}
       for(let j=0;j<o.legs.length;j++){const r=rest.legs[j];o.legs[j].rotation.set(r[0]+(j%2?1:-1)*run+leap*.45,r[1],r[2])}
     }
     v.set(d.x,1.28+air,d.y).project(camera);
     if(g.mode==='crown'||g.mode==='floor'){
       const W=visual.clientWidth||1,H=visual.clientHeight||1,keeper=champion||state.holder===p.id&&!state.finished,focusPriority=p.id===id||g.mode==='floor'&&p.id===focusId;
       crownTags.push({label,x:(v.x*.5+.5)*W,y:(.5-v.y*.5)*H-19,width:Math.max(28,Math.min(85,String(p.name).length*6.3+14)),priority:focusPriority?2:keeper?1:0,keeper});
     }else{
       label.hidden=p.id!==id&&!(g.mode!=='floor'&&state.holder===p.id)&&(tags.some(t=>Math.abs(t.x-v.x)*visual.clientWidth<128&&Math.abs(t.y-v.y)*visual.clientHeight<44)||focus&&Math.hypot(focus.x-d.x,focus.y-d.y)<1.7);
       if(!label.hidden)tags.push({x:v.x,y:v.y});
       label.style.left=(v.x*.5+.5)*100+'%';label.style.top=(.5-v.y*.5)*100+'%';
     }
     label.classList.toggle('held-item',champion||state.holder===p.id&&!state.finished);
   });
   if(g.mode==='crown'||g.mode==='floor'){
     const W=visual.clientWidth||1,H=visual.clientHeight||1;
     const accepted=placeCrownLabels(crownTags,W,H,19),visible=new Set(accepted.map(q=>q.label));
     for(const q of crownTags){const hide=!visible.has(q.label);if(q.label.hidden!==hide)q.label.hidden=hide;}
     for(const q of accepted){q.label.style.left=q.x/W*100+'%';q.label.style.top=(q.y+19)/H*100+'%'}
   }
   const holder=state.players.find(p=>p.id===state.holder&&!p.eliminated&&!p.left);
   if(reachRing){const self=state.players.find(p=>p.id===id&&!p.left&&!p.eliminated),near=self&&holder&&(self.id===holder.id?state.players.some(q=>q.id!==id&&!q.left&&!q.eliminated&&dist(q,holder)<3.5):dist(self,holder)<3.5);
     reachRing.visible=!!near&&!state.finished&&clock>=state.startAt;
     if(reachRing.visible){const d=positions.get(holder.id)||holder;reachRing.position.set(d.x,.038,d.y);reachRing.material.color.set(clock<state.transferAt?'#b5e8ff':self.id!==holder.id&&(self.crownLockUntil||0)>clock?'#c5becf':'#ffe39a')}
   }
   const objective=state.mode==='crown'&&state.finished?state.players.find(p=>p.id===ceremony?.sole):holder;
   marker.visible=!!objective&&state.mode!=='floor'&&!(state.mode==='bomb'&&state.finished);
   if(objective){const d=positions.get(objective.id)||objective;marker.position.set(d.x,1.53+(reduced?0:Math.sin(phase*6)*.05),d.y);marker.rotation.y=phase*.85;marker.scale.setScalar(state.mode==='bomb'&&state.fuseAt-clock<2500&&!reduced?1+.11*Math.sin(phase*18):state.mode==='crown'&&!reduced?1+.05*Math.sin(phase*5):1)}
   if(landingRing){landingRing.visible=!!landingHint&&!state.finished;if(landingRing.visible){landingRing.position.set(landingHint.x,.048,landingHint.y);landingRing.material.color.set(landingHint.tile==='hole'?'#ff655f':landingHint.tile==='danger'?'#ffb65c':'#72ffbd')}}
   renderer.render(scene,camera);
 }
 return {draw,setCameraMode(mode){if(g.mode==='floor'){floorCamera=mode;fit()}},setFocus(who){focusId=who},setLanding(value){landingHint=value},destroy(){decor.remove();observer?.disconnect();for(const {o,label} of people.values()){o.dispose();label.remove();}factory.dispose();for(const item of disposables)item.dispose();renderer.dispose();renderer.domElement.remove()}}
}
// Reserve extra top space for heads, the carrier marker and spark, and
// bottom space for player labels even in a short landscape viewport.
export function bombCanvasFit(w,h,size){
 const unit=Math.max(3,Math.min(w/(size*2+1.8),h/(size*1.24+5),Math.max(3,(h-58)/(size*1.24))));
 return {unit,centerY:h*.5+7}
}
function makeCanvas(visual,g,id,reduced){
 const canvas=document.createElement('canvas');canvas.className='arush-flat';visual.appendChild(canvas);const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas no disponible');
 let W=600,H=420,unit=24,pixel=1,staticBoard=null,floorCamera='full',focusId=id,landingHint=null,floorCache=null,floorCacheKey='',floorFirstFrame=true;const images=new Map(),drops=new Map();
 const mode=g.mode,size=g.size,palette=g.mode==='floor'?floorTheme(g.arenaTheme):g.mode==='crown'?crownTheme(g.arenaTheme):bombTheme(g.arenaTheme),decor=backdrop(visual,g.mode,g.arenaTheme);
 function fit(){
   W=visual.clientWidth||600;H=visual.clientHeight||420;staticBoard=null;floorCache=null;floorCacheKey='';pixel=qualityFor(g,reduced).canvasRatio;decor.draw(W,H);canvas.width=W*pixel;canvas.height=H*pixel;canvas.style.width=W+'px';canvas.style.height=H+'px';unit=mode!=='floor'?bombCanvasFit(W,H,size).unit:Math.max(3,Math.min(W/(size*2+2),(H-40)/(size*1.56+2)))*(floorCamera==='follow'?1.48:1)
 }
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(fit):null;observer?.observe(visual);fit();
 let shift=0,shiftY=0
 const point=(x,y,z=0)=>[W/2+(x-y)*unit-shift,H*.50+7-shiftY+(x+y-size)*unit*(mode!=='floor'?.62:.78)-z*unit];
 function poly(points,fill,stroke){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.7;ctx.stroke()}}
 // Render the stationary floor into a world-space image only when tile
 // categories change. Moving the camera can then pan a single texture.
 function paintFloorTile(c,project,x,y,lift,category){
   const w=.93,points=[project(x+.04,y+.04,lift),project(x+w,y+.04,lift),project(x+w,y+w,lift),project(x+.04,y+w,lift)],depth=Math.max(2,unit*.23);
   const path=(q,color,stroke)=>{c.beginPath();q.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=.7;c.stroke()}};
   path([points[1],points[2],[points[2][0],points[2][1]+depth],[points[1][0],points[1][1]+depth]],palette.sides[0]);
   path([points[2],points[3],[points[3][0],points[3][1]+depth],[points[2][0],points[2][1]+depth]],palette.sides[1]);
   const reinforced=!floorRules(g).legacy&&floorReinforced(g.arenaTheme,size,x,y),warn=category==='warn'||category==='red'||category==='drop';
   path(points,warn?(category==='red'?'#e83f53':'#ff984b'):reinforced?palette.trim:palette.tiles[(x+y)%2],'#ffffff35');
   const [cx,cy]=project(x+.5,y+.5,lift);
   if(warn){c.beginPath();c.moveTo(cx-unit*.32,cy-unit*.1);c.lineTo(cx-unit*.04,cy);c.lineTo(cx-unit*.1,cy+unit*.09);c.lineTo(cx+unit*.29,cy+unit*.17);c.strokeStyle='#7c3129';c.lineWidth=Math.max(.8,unit*.10);c.stroke();}
   else if(reinforced){c.beginPath();c.moveTo(cx,cy-unit*.17);c.lineTo(cx+unit*.18,cy);c.lineTo(cx,cy+unit*.17);c.lineTo(cx-unit*.18,cy);c.closePath();c.strokeStyle=palette.sides[0];c.lineWidth=Math.max(.8,unit*.075);c.stroke()}
 }
 function drawFloorBoard(state,clock,t){
   const codes=(state.tiles||[]).map(v=>v<0?'hole':v>0?(v-clock<650?'red':'warn'):'solid'),first=floorFirstFrame;floorFirstFrame=false;
   const cw=(size*2+2)*unit,ch=(size*1.56+4)*unit,cx=cw/2,cy=ch/2;
   const world=(x,y,z=0)=>[cx+(x-y)*unit,cy+(x+y-size)*unit*.78-z*unit];
   if(!floorCache){floorCache=document.createElement('canvas');floorCache.width=Math.ceil(cw*pixel);floorCache.height=Math.ceil(ch*pixel);floorCacheKey=''}
   const key=codes.join(',');
   if(key!==floorCacheKey){
     floorCacheKey=key;const c=floorCache.getContext('2d');c.setTransform(pixel,0,0,pixel,0,0);c.clearRect(0,0,cw,ch);
     for(let sum=0;sum<size*2-1;sum++)for(let y=0;y<size;y++){
       const x=sum-y;if(x<0||x>=size)continue;const k=y*size+x,category=codes[k]||'solid';
       if(category==='hole'){if(!drops.has(k))drops.set(k,first?t-460:t);continue;}
       drops.delete(k);paintFloorTile(c,world,x,y,0,category);
     }
   }
   if(!reduced)for(const [k,at] of drops){const f=clamp((t-at)/460,0,1);if(f>=1)continue;paintFloorTile(ctx,point,k%size,Math.floor(k/size),-f*f*3,'drop')}
   ctx.drawImage(floorCache,W/2-cx-shift,H*.5+7-cy-shiftY,cw,ch);
 }
 function draw(state,positions,clock,t){
   const focus=positions.get(id),f=positions.get(focusId)||state.players.find(p=>p.id===focusId&&!p.eliminated&&!p.left);shift=mode==='floor'&&floorCamera==='follow'&&f?(f.x-f.y)*unit*.82:0;shiftY=mode==='floor'&&floorCamera==='follow'&&f?(f.x+f.y-size)*unit*.78*.82:0;ctx.setTransform(pixel,0,0,pixel,0,0);ctx.clearRect(0,0,W,H);
   if(mode==='floor')drawFloorBoard(state,clock,t);
   else if(staticBoard)ctx.drawImage(staticBoard,0,0,W,H);
   else {
   if(mode!=='floor'){
     const a=point(0,0),b=point(size,0),c=point(size,size),d=point(0,size),depth=Math.max(5,unit*.5);
     poly([b,c,[c[0],c[1]+depth],[b[0],b[1]+depth]],palette.sides[0]);
     poly([c,d,[d[0],d[1]+depth],[c[0],c[1]+depth]],palette.sides[1]);
     poly([a,b,c,d],palette.base);
   }
   for(let sum=0;sum<size*2-1;sum++)for(let y=0;y<size;y++){
     const x=sum-y;if(x<0||x>=size)continue;const k=y*size+x,st=state.tiles?.[k]??0;
     let lift=0;if(st===-1){if(!drops.has(k))drops.set(k,t);const f=reduced?1:(t-drops.get(k))/430;if(f>=1)continue;lift=-f*f*3}
     const w=.93,points=[point(x+.04,y+.04,lift),point(x+w,y+.04,lift),point(x+w,y+w,lift),point(x+.04,y+w,lift)],depth=Math.max(4,unit*.28);
     const warn=st>0;
     const top=warn?(st-clock<650?'#e83f53':'#ff984b'):mode==='bomb'?palette.tiles[(x+y)%2]:mode==='crown'?palette.tiles[(x+y)%2]:floorReinforced(g.arenaTheme,size,x,y)?palette.trim:palette.tiles[(x+y)%2];
     const left=mode==='bomb'?palette.sides[0]:mode==='crown'?palette.sides[0]:palette.sides[0];
     const right=mode==='bomb'?palette.sides[1]:mode==='crown'?palette.sides[1]:palette.sides[1];
     poly([points[1],points[2],[points[2][0],points[2][1]+depth],[points[1][0],points[1][1]+depth]],left);
     poly([points[2],points[3],[points[3][0],points[3][1]+depth],[points[2][0],points[2][1]+depth]],right);
     poly(points,top,'#ffffff35');
     if(warn){const [cx,cy]=point(x+.5,y+.5,lift);ctx.beginPath();ctx.moveTo(cx-unit*.32,cy-unit*.1);ctx.lineTo(cx-unit*.04,cy);ctx.lineTo(cx-unit*.1,cy+unit*.09);ctx.lineTo(cx+unit*.29,cy+unit*.17);ctx.strokeStyle='#7c3129';ctx.lineWidth=1.4;ctx.stroke();}
     else if(mode==='crown'&&(x+y)%4===0){const [cx,cy]=point(x+.5,y+.5);ctx.fillStyle='#f2be6366';ctx.fillRect(cx-2,cy-2,4,4);}

   }
   if(mode!=='floor'){
     const corners=[point(0,0),point(size,0),point(size,size),point(0,size)];
     ctx.beginPath();corners.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.lineWidth=Math.max(2,unit*.17);ctx.strokeStyle=palette.trim;ctx.stroke();
     const [cx,cy]=point(size/2,size/2);ctx.beginPath();ctx.ellipse(cx,cy,unit*1.35,unit*.85,0,0,Math.PI*2);ctx.strokeStyle=palette.emblem+'88';ctx.lineWidth=2;ctx.stroke();
     if(mode==='crown'){const r=unit*.75;poly([[cx-r,cy+r*.35],[cx-r,cy-r*.4],[cx-r*.36,cy-r*.05],[cx,cy-r*.68],[cx+r*.36,cy-r*.05],[cx+r,cy-r*.4],[cx+r,cy+r*.35]],palette.emblem+'66');}
     corners.forEach(([x,y],i)=>{
      ctx.fillStyle=mode==='crown'?palette.sides[0]:'#241a45';ctx.fillRect(x-unit*.15,y-unit*.55,unit*.30,unit*.55);
      if(mode==='crown'&&g.arenaTheme==='garden'){ctx.beginPath();ctx.arc(x,y-unit*.5,unit*.26,0,Math.PI*2);ctx.fillStyle='#57a56c';ctx.fill();ctx.beginPath();ctx.arc(x+unit*.12,y-unit*.58,Math.max(2,unit*.07),0,Math.PI*2);ctx.fillStyle='#ffe4b3';ctx.fill()}
      else if(mode==='crown'&&g.arenaTheme==='moon'){ctx.fillStyle='#ffefb3';ctx.fillRect(x-unit*.12,y-unit*.78,unit*.24,unit*.25);poly([[x-unit*.22,y-unit*.78],[x,y-unit*1.02],[x+unit*.22,y-unit*.78]],palette.sides[1])}
      else if(mode==='crown'){poly([[x-unit*.25,y-unit*.5],[x,y-unit*.95],[x+unit*.25,y-unit*.5]],palette.trim);ctx.beginPath();ctx.arc(x,y-unit*.96,Math.max(2,unit*.08),0,Math.PI*2);ctx.fillStyle='#fff2bd';ctx.fill()}
      else{ctx.beginPath();ctx.arc(x,y-unit*.58,Math.max(3,unit*.18),0,Math.PI*2);ctx.fillStyle=i%2?'#ff9c64':'#a0d9ff';ctx.fill()}
     });
     // Cache the stationary board, including its trim, for low-power phones.
     staticBoard=document.createElement('canvas');staticBoard.width=canvas.width;staticBoard.height=canvas.height;
     staticBoard.getContext('2d').drawImage(canvas,0,0);
   }
   }
   if(mode==='bomb'){
     const blast=(state.recentEvents||[state.event]).findLast(e=>e?.kind==='boom'&&clock-e.at>=0&&clock-e.at<850);
     const victim=state.players.find(p=>p.id===blast?.id);
     if(victim&&!reduced){const f=(clock-blast.at)/850,[x,y]=point(victim.x,victim.y);ctx.save();ctx.globalAlpha=1-f;
      for(let i=0;i<24;i++){const a=i*2.399963,r=unit*f*(1+(i%5)*.38);ctx.fillStyle=['#fff3a5','#ff9a45','#ff4e69'][i%3];ctx.beginPath();ctx.arc(x+Math.cos(a)*r,y+Math.sin(a)*r*.6-Math.sin(Math.PI*f)*unit*(.6+(i%3)*.25),Math.max(1,unit*.13*(1-f)),0,Math.PI*2);ctx.fill()}ctx.restore()
     }
   }
   for(const pad of state.pads||[]){
     const [x,y]=point(pad.x,pad.y),active=clock>=pad.readyAt,r=unit*.68;
     ctx.beginPath();ctx.ellipse(x,y,r,r*.52,0,0,Math.PI*2);ctx.fillStyle=active?'#47fbb9':'#71819a';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=active?'#e8ffc8':'#506176';ctx.stroke();
     if(active){ctx.font='bold '+Math.max(12,unit*.8)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#184849';ctx.fillText('⚡',x,y);}
     else if(mode!=='floor'){
       const ratio=clamp(1-(pad.readyAt-clock)/6000,0,1);ctx.beginPath();ctx.ellipse(x,y,r*.83,r*.43,0,-Math.PI/2,-Math.PI/2+Math.PI*2*ratio);ctx.strokeStyle='#bde8f3';ctx.lineWidth=2;ctx.stroke();
       if(unit>=15){ctx.font='bold '+Math.max(9,unit*.48)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f2f7ff';ctx.fillText(Math.ceil((pad.readyAt-clock)/1000),x,y)}
     }
   }
   const ev=state.event,person=state.players.find(p=>p.id===ev?.id),age=clock-(ev?.at||0);
   if(person&&!reduced&&age>=0&&age<500&&['boom','fall','steal','pass','pad','jump'].includes(ev.kind)){
     const [x,y]=point(ev.x??person.x,ev.y??person.y),r=unit*(.4+age/220);
     ctx.save();ctx.globalAlpha=1-age/500;ctx.beginPath();ctx.ellipse(x,y,r,r*.51,0,0,Math.PI*2);ctx.strokeStyle=ev.kind==='boom'?'#ff7959':'#ffe580';ctx.lineWidth=3;ctx.stroke();ctx.restore();
   }
   if(mode==='crown'&&!state.finished&&clock>=state.startAt){
     const h=state.players.find(p=>p.id===state.holder&&!p.left&&!p.eliminated),self=state.players.find(p=>p.id===id&&!p.left&&!p.eliminated);
     const near=h&&self&&(h.id===self.id?state.players.some(q=>q.id!==id&&!q.left&&!q.eliminated&&dist(q,h)<3.5):dist(self,h)<3.5);
     if(near){const d=positions.get(h.id)||h,[x,y]=point(d.x,d.y),r=1.55*Math.SQRT2*unit;ctx.save();ctx.beginPath();ctx.ellipse(x,y,r,r*.62,0,0,Math.PI*2);ctx.setLineDash([4,4]);ctx.strokeStyle=clock<state.transferAt?'#b5e8ffbb':self.id!==h.id&&(self.crownLockUntil||0)>clock?'#c5becf99':'#ffe39abb';ctx.lineWidth=2;ctx.stroke();ctx.restore()}
   }
   if(mode==='crown'&&!reduced){
     const steal=state.recentEvents?.findLast(e=>e.kind==='steal'&&clock-e.at>=0&&clock-e.at<550);
     const target=state.players.find(p=>p.id===steal?.id),old=state.players.find(p=>p.id===steal?.from);
     if(target&&old){const f=clamp((clock-steal.at)/550,0,1),a=point(old.x,old.y,.4),b=point(target.x,target.y,.4);ctx.save();ctx.globalAlpha=1-f;ctx.strokeStyle='#ffe7a1';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(...a);ctx.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2-unit*1.5,...b);ctx.stroke();for(let n=0;n<8;n++){const angle=n*Math.PI/4,r=unit*f*1.5;ctx.fillStyle='#fff0a6';ctx.beginPath();ctx.arc(b[0]+Math.cos(angle)*r,b[1]+Math.sin(angle)*r*.65,2.5*(1-f)+.7,0,Math.PI*2);ctx.fill()}ctx.restore()}
   }
   if(mode==='floor'&&landingHint&&!state.finished){
     const [x,y]=point(landingHint.x,landingHint.y),r=Math.max(4,unit*.51);ctx.save();ctx.beginPath();ctx.ellipse(x,y,r,r*.60,0,0,Math.PI*2);ctx.strokeStyle=landingHint.tile==='hole'?'#ff655f':landingHint.tile==='danger'?'#ffb65c':'#72ffbd';ctx.lineWidth=2.5;ctx.stroke();ctx.restore();
   }
   if(mode==='floor'&&!reduced){
     for(const ev of (state.recentEvents||[]).filter(e=>e.kind==='fall'&&clock-e.at>=0&&clock-e.at<600)){
       const victim=state.players.find(p=>p.id===ev.id);if(!victim)continue;const f=clamp((clock-ev.at)/600,0,1),[x,y]=point(ev.x??victim.x,ev.y??victim.y,-2*f*f),r=Math.max(5,unit*.62*(1-f*.35));
       ctx.save();ctx.globalAlpha=1-f;ctx.beginPath();ctx.arc(x,y-r,r,0,Math.PI*2);ctx.fillStyle=palette.trim;ctx.fill();
       const asset=avatarThumbnail(victim.look);let image=images.get(asset);if(!image){image=new Image();image.src=asset;images.set(asset,image)}if(image.complete&&image.naturalWidth){ctx.clip();ctx.drawImage(image,x-r,y-r*2,r*2,r*2)}
       ctx.restore();
       for(let i=0;i<8;i++){const a=i*Math.PI/4,s=unit*f*(.45+i%3*.2);ctx.save();ctx.globalAlpha=1-f;ctx.fillStyle=palette.trim;ctx.fillRect(x+Math.cos(a)*s,y+Math.sin(a)*s-3,Math.max(1,unit*.12),Math.max(1,unit*.12));ctx.restore()}
     }
   }
   const ceremony=crownCeremony(state);
   const order=state.players.map((p,i)=>({p,i,d:positions.get(p.id)||p})).filter(x=>!x.p.eliminated&&!x.p.left).sort((a,b)=>a.d.x+a.d.y-b.d.x-b.d.y);
   const tags=[];const crownTags=[]
   for(const {p,i,d} of order){
     const [x,y]=point(d.x,d.y),air=p.jumpUntil>clock&&!reduced?Math.sin(Math.PI*clamp((p.jumpUntil-clock)/floorRules(state).jumpMs,0,1))*unit:0,rad=mode==='crown'&&state.players.length>=8?Math.max(11,unit*.71):Math.max(mode!=='floor'?13:11,unit*(mode!=='floor'?.8:.69));
     if(mode==='crown'&&state.holder===p.id&&!state.finished&&!reduced&&Math.hypot(p.vx||0,p.vy||0)>.1){
       ctx.save();for(let n=1;n<=4;n++){const [sx,sy]=point(d.x-(p.vx||0)*n*.055,d.y-(p.vy||0)*n*.055);ctx.globalAlpha=(5-n)*.12;ctx.beginPath();ctx.arc(sx,sy,Math.max(2,rad*.13),0,Math.PI*2);ctx.fillStyle='#ffe59e';ctx.fill()}ctx.restore()
     }
     ctx.beginPath();ctx.ellipse(x,y,rad*.79,rad*.31,0,0,Math.PI*2);ctx.fillStyle='#19133444';ctx.fill();
     if(p.id===id||mode==='floor'&&p.id===focusId||!state.finished&&state.holder===p.id||p.boostUntil>clock||ceremony?.winners.includes(p.id)||mode==='floor'&&state.finished&&state.winners?.includes(p.id)){ctx.beginPath();ctx.ellipse(x,y,rad*.96,rad*.45,0,0,Math.PI*2);ctx.strokeStyle=ceremony?.winners.includes(p.id)||mode==='floor'&&state.finished&&state.winners?.includes(p.id)?'#ffe192':mode==='floor'&&p.id===focusId&&focusId!==id?'#77f7e6':state.holder===p.id?(mode==='bomb'?'#ff735e':clock<state.transferAt?'#b5e8ff':'#ffe192'):p.boostUntil>clock?'#65ffd0':'white';ctx.lineWidth=2.5;ctx.stroke();}
     const py=y-rad-air,asset=avatarThumbnail(p.look||{character:'c'+i});let image=images.get(asset);if(!image){image=new Image();image.src=asset;images.set(asset,image)}
     ctx.save();ctx.beginPath();ctx.arc(x,py,rad,0,Math.PI*2);ctx.clip();ctx.fillStyle=PALETTE[i%PALETTE.length];ctx.fillRect(x-rad,py-rad,2*rad,2*rad);
     if(image.complete&&image.naturalWidth)ctx.drawImage(image,x-rad,py-rad,rad*2,rad*2);
     else{ctx.font=Math.max(14,rad)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(characterFor(p.look)?.emoji||'😀',x,py)}
     ctx.restore();ctx.beginPath();ctx.arc(x,py,rad,0,Math.PI*2);ctx.strokeStyle=mode!=='floor'&&state.finished&&state.winners?.includes(p.id)?'#ffd66b':p.id===id?'#fff':'#e6d8ff';ctx.lineWidth=p.id===id?3:1.5;ctx.stroke();
     if((mode==='crown'&&state.finished?ceremony?.winners.includes(p.id):state.holder===p.id)&&!(mode==='bomb'&&state.finished)){
      if(mode==='bomb'){
       const by=py-rad*.95,r=Math.max(8,rad*.47),urgent=state.fuseAt-clock<3000;
       ctx.beginPath();ctx.arc(x,by,r,0,Math.PI*2);ctx.fillStyle='#241a38';ctx.fill();ctx.strokeStyle=urgent?'#ff4c69':'#ffb958';ctx.lineWidth=2;ctx.stroke();
       ctx.beginPath();ctx.moveTo(x+r*.3,by-r*.9);ctx.quadraticCurveTo(x+r*.65,by-r*1.5,x+r,by-r*1.16);ctx.strokeStyle='#fff3ca';ctx.stroke();
       ctx.beginPath();ctx.arc(x+r,by-r*1.16,3+(urgent&&!reduced?.6*Math.sin(t/75):0),0,Math.PI*2);ctx.fillStyle='#fff29c';ctx.fill()
      }else {
       const w=Math.max(9,rad*.68),by=py-rad*1.16;
       const path=[[x-w,by-w*.2],[x-w*1.05,by-w*1.03],[x-w*.42,by-w*.56],[x,by-w*1.22],[x+w*.42,by-w*.56],[x+w*1.05,by-w*1.03],[x+w,by-w*.2]];
       poly(path,'#ffd35b','#704b16');ctx.fillStyle='#ffe998';ctx.fillRect(x-w,by-w*.17,w*2,w*.24);ctx.beginPath();ctx.arc(x,by-w*.46,Math.max(2,w*.16),0,Math.PI*2);ctx.fillStyle='#eb6c83';ctx.fill();
      }
     }
     ctx.font='bold '+Math.max(10,Math.min(13,unit*.57))+'px system-ui';ctx.textAlign='center';ctx.textBaseline='top';
     if(mode==='crown'||mode==='floor'){const name=String(p.id===id?'Tú':p.name).slice(0,13),keeper=state.finished?state.winners?.includes(p.id):state.holder===p.id,focused=mode==='floor'&&p.id===focusId;
       crownTags.push({p,x,y:y+3,name,width:ctx.measureText(name).width+8,priority:p.id===id||focused?2:keeper?1:0,keeper,focused});continue;}
     if(p.id!==id&&!(mode!=='floor'&&state.holder===p.id)&&(order.some(o=>o.p!==p&&Math.hypot(o.d.x-d.x,o.d.y-d.y)<1.4)||tags.some(t=>Math.abs(t.x-x)<60&&Math.abs(t.y-y)<20)||focus&&Math.hypot(focus.x-d.x,focus.y-d.y)<1.75))continue
     tags.push({x,y})
     const name=String(p.id===id?'Tú':p.name).slice(0,13),tw=ctx.measureText(name).width;
     ctx.fillStyle=p.id===id?'#5c43cb':'#201e4c';ctx.fillRect(x-tw/2-3,y+3,tw+6,15);ctx.fillStyle='white';ctx.fillText(name,x,y+4)
   }
   if(mode==='crown'||mode==='floor'){
     // Reserve the local identity and current crown first. Try small alternate
     // positions to keep these labels visible even when avatars collide.
     const accepted=placeCrownLabels(crownTags,W,H);
     ctx.font='bold '+Math.max(10,Math.min(13,unit*.57))+'px system-ui';ctx.textAlign='center';ctx.textBaseline='top';
     for(const q of accepted.reverse()){
       const {x,y,width,name,p,keeper,focused}=q;
       ctx.fillStyle=p.id===id?'#5c43cb':focused?'#246579':keeper?'#674819':'#201e4c';ctx.fillRect(x-width/2,y,width,15);
       ctx.fillStyle=keeper?'#fff2ba':'white';ctx.fillText(name,x,y+1);
     }
   }
 }
 return {draw,setCameraMode(v){if(mode==='floor'){floorCamera=v;fit()}},setFocus(who){focusId=who},setLanding(value){landingHint=value},destroy(){decor.remove();observer?.disconnect();canvas.remove();staticBoard=null;floorCache=null;images.clear()}}
}

// Keep the scenery on a separate static layer, drawn once per resize.
function backdrop(stage,mode,arenaTheme='neon'){
 const bg=document.createElement('canvas')
 bg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
 stage.before(bg)
 const c=bg.getContext('2d')
 function draw(w,h){
  const k=Math.min(2,devicePixelRatio||1)
  bg.width=w*k;bg.height=h*k;c.scale(k,k)
  const sky=c.createLinearGradient(0,0,0,h)
  const colors=mode==='crown'?crownTheme(arenaTheme).sky:mode==='bomb'?bombTheme(arenaTheme).sky:floorTheme(arenaTheme).sky
  colors.forEach((col,i)=>sky.addColorStop(i/3,col))
  function rect(x,y,a,b,color){c.fillStyle=color;c.fillRect(x,y,a,b)}
  function oval(x,y,a,b,color){c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=color;c.fill()}
  function tri(x,y,a,b,color){c.beginPath();c.moveTo(x-a,y);c.lineTo(x+a,y);c.lineTo(x,y-b);c.fillStyle=color;c.fill()}
  rect(0,0,w,h,sky)
  const unit=Math.min(w,h)/380
  for(let i=1;i<76;i++)oval(w*(i*.618%1),h*(i*.193%1),unit,unit,'#fff9')
  if(mode==='crown'){
   if(arenaTheme==='garden'){
     oval(w*.72,h*.2,64*unit,64*unit,'#fff3b74d');oval(w*.72,h*.2,42*unit,42*unit,'#fff2b3');
     for(let i=0;i<12;i++){const x=w*i/11,y=h*(.53+(i*7%5)*.04),r=w*.16;oval(x,y+r*.4,r,r*.75,i%2?'#3d826f':'#4e987a');rect(x-r*.08,y,r*.16,h-y,'#775d4b');oval(x,y,r*.38,r*.55,'#85bd88')}
     for(let i=0;i<24;i++){const x=w*((i*.618)%1),y=h*(.76+(i%5)*.04);oval(x,y,6*unit,3*unit,'#fff0a4');oval(x+5*unit,y+1,3*unit,3*unit,'#e8b6b7')}
   }else if(arenaTheme==='moon'){
     oval(w*.67,h*.22,62*unit,62*unit,'#c5c9ed36');oval(w*.67,h*.22,45*unit,45*unit,'#e9eaff');
     for(let i=0;i<8;i++){const x=w*i/7,y=h*(.36+(i%3)*.06),r=(12+i%3*5)*unit;rect(x-r,y,2*r,h,'#263759');tri(x,y,r*1.15,2.4*r,'#465989');rect(x-r*.35,y+r,r*.7,r,'#f3dca67a')}
     for(let i=0;i<11;i++){const x=w*((i*.29)%1),y=h*(.16+(i%4)*.11);oval(x,y,1.8*unit,1.8*unit,'#dbe5ff')}
   }else{
    for(const r of [70,54,42])oval(w*.68,h*.21,r*unit,r*unit,r===42?'#fff4bb':'#ffdc9b40');
    for(let i=0;i<13;i++){
     const x=w*i/12,y=(.19+(i*13%7)/28)*h,r=(9+i%3*4)*unit;
     rect(x-r,y,r*2,h,'#7953a4');rect(x,y,r,h,'#513b82');tri(x,y,r*1.25,3*r,'#98487b');tri(x-r*.3,y,.45*r,2.8*r,'#f3777b');
     rect(x-1,y-4*r,1,r,'#fff9ce');rect(x,y-4*r,r,r*.5,'#ffbf46');for(let n=0;n<6;n++)rect(x-r*.55,y+r*(1+n*2),r*.3,r*.75,'#ffda8899');
    }
   }
  }else if(mode==='bomb'){
   if(arenaTheme==='solar'){
    // Warm dusk, layered desert rock silhouettes and illuminated circuit.
    oval(w*.73,h*.25,55*unit,55*unit,'#ffcfa44d');
    oval(w*.73,h*.25,42*unit,42*unit,'#ffcc86');
    for(let i=0;i<10;i++){const x=w*(i*.111),y=h*(.44+(i*11%5)*.035),r=w*(.08+(i%3)*.018);
     c.beginPath();c.moveTo(x-r,h);c.lineTo(x-r*.72,y+r*.15);c.lineTo(x-r*.45,y-r*.48);c.lineTo(x+r*.3,y-r*.48);c.lineTo(x+r*.7,y+r*.22);c.lineTo(x+r,h);c.closePath();c.fillStyle=i%2?'#663f69':'#724568';c.fill()}
    for(let i=0;i<8;i++){const x=w*(i*.17-.05),y=h*(.70+(i%3)*.08),r=w*.12;tri(x,y,r,h*.21,'#39294e')}
    for(let i=0;i<9;i++)rect(0,h*(.83+i*.018),w,Math.max(1,unit),'#f7ab8444');
    for(const x of [w*.06,w*.94]){rect(x-2,h*.5,4,h*.36,'#382d4d');rect(x-13*unit,h*.51,26*unit,6*unit,'#ffe2ab')}
   }else if(arenaTheme==='aurora'){
    // Icy blue twilight; softly curved bands behind distant islands.
    for(let i=0;i<5;i++){
      c.beginPath();c.moveTo(-w*.1,h*(.14+i*.033));c.bezierCurveTo(w*.2,h*(-.05+i*.045),w*.5,h*(.38-i*.023),w*1.1,h*(.06+i*.04));
      c.lineWidth=(i+1)*8*unit;c.strokeStyle=['#a2ffc54a','#47d9d138','#79a8ff31','#65b9ef28','#b4f4e922'][i];c.stroke()
    }
    for(let i=0;i<12;i++){const x=w*i/11,y=h*(.57+(i*7%5)*.045),r=w*.12;
      tri(x,y+r*.12,r,r*.85,i%2?'#224969':'#244f70');
      tri(x,y-r*.12,r*.22,r*.37,'#83bcd04d')}
    for(let i=0;i<13;i++){const y=h*(.70+i*.024),x=w*((i*.37)%1);rect(x-w*.15,y,w*.30,Math.max(1,unit),'#82d7e942')}
   }else{
    // Parallax-like depth from two static city layers; skyline is quiet in
    // the center so the orange carrier marker remains visually distinct.
    const glow=c.createLinearGradient(0,h*.42,0,h);
    glow.addColorStop(0,'#c665b900');glow.addColorStop(1,'#ff719c38');rect(0,h*.42,w,h*.58,glow);
    for(let i=0;i<23;i++){const x=w*i/23,y=h*(.18+(i*7%13)*.022),a=w/19;
      rect(x,y,a,h,'#372760');if(i%3===0)rect(x+a*.42,y-h*.035,2*unit,h*.035,'#62518c');
      for(let row=1;row<12;row++)for(let col=0;col<2;col++)if((row*7+i*3+col)%5<3)rect(x+a*(.18+col*.30),y+row*10*unit,a*.14,3*unit,'#7867b24d');
    }
    for(let i=0;i<14;i++){const x=w*i/14-w*.012,y=h*(.37+(i*13%9)*.028),a=w*(.052+(i%3)*.008);
      rect(x,y,a,h,'#201a43');rect(x,y,a,2*unit,i%2?'#ff7d9c':'#a19df7');
      if(i%4===1){rect(x+a*.62,y-13*unit,3*unit,13*unit,'#6b638d');rect(x+a*.62,y-13*unit,3*unit,3*unit,'#ffb8a2')}
      for(let row=1;row<24;row++)for(let col=0;col<3;col++)if((row*5+i*11+col*3)%7<4)rect(x+a*(.13+col*.27),y+row*11*unit,a*.13,4*unit,i%3?'#917dd06b':'#ff9bad77');
    }
    for(let i=0;i<8;i++)rect(0,h*(.86+i*.015),w,Math.max(1,unit),'#ff9da53b');
   }
  }else if(arenaTheme==='lava'){
    // Ember-lit caldera, basalt pillars and a lava river under falling tiles.
    oval(w*.73,h*.21,82*unit,82*unit,'#ff9f6c35');oval(w*.73,h*.21,52*unit,52*unit,'#ffc077');
    for(let i=0;i<10;i++){const x=w*i/9,y=h*(.43+(i*7%5)*.065),a=w*.17;tri(x,y+a,a,a,i%2?'#603548':'#4e3147');tri(x,y+.35*a,.18*a,.3*a,'#b35d4a')}
    const river=c.createLinearGradient(0,h*.62,0,h);river.addColorStop(0,'#6f2e44');river.addColorStop(.5,'#dd503f');river.addColorStop(1,'#ffb14e');rect(0,h*.63,w,h*.37,river);
    for(let i=0;i<15;i++){const x=w*((i*.613)%1),y=h*(.70+.27*(i*.227%1)),a=(20+i%4*11)*unit;oval(x,y,a,a*.16,'#fff39844');oval(x+a*.4,y-2*unit,a*.42,a*.08,'#ffdb8c99')}
    for(let i=0;i<11;i++){const x=w*i/10,y=h*(.48+(i*13%4)*.06),a=w*.04;rect(x-a,y,a*2,h-y,'#483343');tri(x,y,a,7*unit,'#e67b52');rect(x-a,y+7*unit,a*2,4*unit,'#9f4b46')}
    for(let i=0;i<24;i++)oval(w*(i*.317%1),h*(i*.273%1),(i%3+1)*unit,(i%3+1)*unit,'#ffc38299')
  }else if(arenaTheme==='galaxy'){
    // Orbital station with planets, rings and sparse star clusters. Keep the
    // central playfield contrast high, avoid bright background behind holes.
    oval(w*.78,h*.21,80*unit,80*unit,'#b9b4ff26');oval(w*.78,h*.21,55*unit,55*unit,'#9e9bd4');oval(w*.80,h*.18,35*unit,22*unit,'#c0d2f54d');
    c.save();c.translate(w*.78,h*.21);c.rotate(-.32);c.beginPath();c.ellipse(0,0,98*unit,20*unit,0,0,Math.PI*2);c.strokeStyle='#e8dcff6b';c.lineWidth=7*unit;c.stroke();c.restore();
    for(let i=0;i<4;i++){const x=w*(.12+i*.23),y=h*(.84+(i%2)*.07),a=w*.09;
     rect(x-a,y,a*2,11*unit,'#283052');rect(x-a*.68,y-12*unit,a*1.36,14*unit,'#495d8d');rect(x-a*.5,y-9*unit,a*.28,4*unit,'#86d6ea');rect(x+a*.18,y-9*unit,a*.28,4*unit,'#b8eaff');
     rect(x-a*1.18,y+12*unit,a*.75,18*unit,'#5c75b5');rect(x+a*.43,y+12*unit,a*.75,18*unit,'#5c75b5')
    }
    for(let i=0;i<40;i++){const x=w*((i*.618)%1),y=h*((i*.117)%1);oval(x,y,(i%4?1:2)*unit,(i%4?1:2)*unit,i%5?'#c9d8ff8a':'#ffe5a8')}
  }else{
   for(let i=0;i<11;i++){
    const x=w*i/10,y=h*(.2+(i%3)*.09),a=w*.25
    tri(x,y+a,a,a,'#3e86bc');tri(x,y+.26*a,.26*a,.26*a,'#cff7ff')
   }
   for(let i=0;i<18;i++){const x=w*(i*.365%1),y=h*(i*.26%1);tri(x,y,10*unit,-36*unit,'#88daff');tri(x,y,10*unit,10*unit,'#efffff')}
  }
  if(mode==='floor'&&arenaTheme==='glacier'||mode==='crown'&&arenaTheme==='palace')for(let i=0;i<(mode==='crown'?13:26);i++){
   const x=w*((i*.617)%1),y=h*(.3+.7*(i*.352%1)),r=unit*(20+i%6*6)
   oval(x,y,r*2,r*.75,mode==='crown'?'#fdf6ff30':'#fdf6ff5c');oval(x+r*.4,y-r*.34,r,r*.8,mode==='crown'?'#fffcff36':'#fffcff61')
  }
 }
 return {draw,remove:()=>bg.remove()}
}

// Isolate the painters for CPU geometry and Canvas regression tests.
export {makeThree as createArena3DRenderer,makeCanvas as createArenaCanvasRenderer};
