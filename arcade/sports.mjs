import {modernGolfTerrain,GOLF_TERRAINS,golfMotionPoint,golfHoleLabel} from './golf-modern.mjs'
import {RACE_RULES,modernTrack,modernRunner,modernSpawn,modernStep,modernPilot,modernRaceOrder,modernHazard} from './race-modern.mjs'
import {MOTOR_RULES,motorKeysValid,motorControl,motorDecode,motorDifficulty,motorWeather,MOTOR_WEATHER,motorLiveOrder,motorRouteMap} from './motor-modern.mjs'
import {bindSteering,raceRibbon,placeInRace} from './track-controls.mjs'
import {avatarBadge} from './characters.mjs'
import {esc,toast,storage} from './ui.mjs'
import {Audio} from './audio.mjs'
import {tracks,runner,hz,step,pilot,raceSpawn,raceBots} from './race.mjs'
import {course} from './course.mjs'
import {circuits,driver,drive,autoDrive,model,vehicles,powers,pulseTarget,stepRival} from './motor.mjs'
import {coast} from './coast.mjs'
import {green} from './green.mjs'
import {GOLF_VIEW_LABELS,normalizeAngle} from './golf-camera.mjs'

import {bindFlick,flickPanel} from './flick.mjs'
export function sportsView(root,initial,{send,relay,onExit,now,reduced}){
 let s=initial,disposed=false,raf,lastDraw=-100,game,busy=false,finishKey=''
 const q=s.question,motor=q.kind==='motor',modernMotor=motor&&q.motorRules===MOTOR_RULES,weather=motor?motorWeather(q.motorWeather):'clear',golf=q.kind==='golf',modernGolf=golf&&q.course.rules===2,salto=q.kind==='race',modernRace=salto&&q.raceRules===RACE_RULES,solo=s.code==='SOLO',level=motor?circuits[q.track]:golf?q.course:modernRace?modernTrack(q.track,q.raceDifficulty):tracks[q.track],$=sel=>root.querySelector(sel)
 const controller=new AbortController()
 const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:controller.signal})
 const vehicle=model(s.players.find(p=>p.id===s.me)?.vehicle)
 const rivals=vehicles.filter(v=>v!==vehicle).sort((a,b)=>b.top-a.top)
 const bots=solo&&!golf?['Lima','Chispa','Chicle'].map((name,i)=>({name,id:'bot'+i,vehicle:rivals[i].id,look:{character:['c1','c3','c9'][i],color:['#72dbb5','#ffac82','#f594bc'][i],outfit:'Deportista'}})).filter(b=>!salto||!s.race||s.race.active.includes(b.id)):[]
 const people=[...s.players.filter(p=>!salto||!s.race||s.race.active.includes(p.id)||p.id===s.me),...bots],others=new Map(),live=new Map()
 const routeMap=modernMotor?motorRouteMap(level):null;
 const init=motor?(i=0)=>driver(i,i?rivals[i-1].id:vehicle.id,q.motorRules||1,weather):modernRace?modernRunner:runner,simulate=motor?drive:modernRace?modernStep:step,ai=motor?autoDrive:modernRace?modernPilot:pilot
 const spawn=modernRace?modernSpawn:raceSpawn,run=salto?spawn(s.race?.active,s.me,solo,q.raceDifficulty):init()
 const recordKey=motor?(modernMotor?'gq-motor-v2-'+weather+'-':'gq12-best-')+vehicle.id+'-'+q.track:modernRace?'gq-race2-best-'+q.raceDifficulty+'-'+q.track:'gq96-best-'+q.kind+'-'+q.track
 const saved=solo&&!golf?storage.get(recordKey,null):null
 const ghost=typeof saved==='string'&&(motor?motorKeysValid(saved,q.motorRules)&&saved.length<=2250:/^[0-5]{1,2250}$/.test(saved))?init():null
 if(ghost)people.push({id:'record',vehicle:vehicle.id,look:{character:'c27',color:'#a69afa',outfit:'Deportista'}})
 const penalties=[0,0,0]
 const delay=i=>motor?[0,6,14][i]+penalties[i]:0
 let use=false,startCue=null,goCue=(modernMotor||modernRace)&&s.phase==='playing'&&now()-s.startedAt>=900,watching=!!(modernRace&&s.race?.status==='eliminated'&&storage.get('gq-race-watch',null)===s.matchId)
 const zByFrame=[0];
 let keys='',direction=0,jump=0,lastPost=-1e5,posting=false,lastTry=0,noticeUntil=0,brakeHeld=new Set(),driftHeld=new Set()
 const proofSlot=modernRace?'gq-race-proof-v2':'gq-motor-proof-v2',proofId=[s.matchId||s.code,s.me,q.id,s.startedAt,modernRace?q.raceDifficulty:weather,modernRace?q.track:vehicle.id].join('|');
 let lastProof=-1000;
 function saveProof(force=false){if(!modernMotor&&!modernRace||!keys.length||s.phase!=='playing'||s.myAnswer||modernRace&&s.race?.status!=='racing')return;const t=performance.now();if(force||t-lastProof>=250){lastProof=t;storage.set(proofSlot,{id:proofId,keys})}}
 function forgetProof(){if((modernMotor||modernRace)&&storage.get(proofSlot,null)?.id===proofId)storage.set(proofSlot,null)}
 let angle=0,power=.5,ready=false,golfSeenShot=-1,golfEventIndex=-1,golfSoundAt=-Infinity,golfReplay=null,watchGolf=false
 const cameraKey='gq10-camera-'+q.kind
 let elevated=storage.get(cameraKey,false)===true,raceView=storage.get('gq-race2-camera','chase'),motorView=storage.get('gq-motor-camera-v2','chase');if(!['chase','high','hood'].includes(motorView))motorView='chase';if(!['chase','high','close'].includes(raceView))raceView='chase'
 let raceSound='',redrawRibbon,resetSteering,previousPlace=0,lastMap=-1e5,mapMarkers=[],lastProgress=0,progressBusy=false
 if(golf)angle=Math.atan2(level.hole[1]-level.start[1],level.hole[0]-level.start[0])
 else if(salto){for(const p of people)if(p.id!==s.me)others.set(p.id,spawn(s.race?.active,p.id,solo,q.raceDifficulty))}
 else if(solo)bots.forEach((bot,i)=>others.set(bot.id,init(i+1)))
 else for(const player of people)if(player.id!==s.me&&player.id!=='record')others.set(player.id,driver(0,player.vehicle,q.motorRules||1,weather))
 if(modernMotor&&s.phase==='playing'&&!s.myAnswer){
  const proof=storage.get(proofSlot,null),max=Math.min(2250,Math.max(0,Math.floor((now()-s.startedAt)*hz/1000)+3));
  if(proof?.id===proofId&&motorKeysValid(proof.keys,MOTOR_RULES)&&proof.keys.length<=max){
   for(const k of proof.keys){if(run.finish)break;const used=run.used;keys+=k;drive(run,level,k);zByFrame[run.f]=run.z;for(const [i,b] of bots.entries()){const bot=others.get(b.id);if(!bot.finish&&bot.f<run.f-delay(i))stepRival(bot,level,i,run,motorDifficulty(s.settings.motorDifficulty))}
    if(solo&&run.used!==used&&run.effect==='pulse'){const pack=bots.map(b=>others.get(b.id)),i=pack.indexOf(pulseTarget(run,pack));if(i>=0)penalties[i]=Math.min(90,penalties[i]+30)}
   }
  }
 }
 if(modernRace&&s.phase==='playing'&&s.race?.status==='racing'&&!s.myAnswer){
  const proof=storage.get(proofSlot,null),max=Math.min(2250,Math.max(0,Math.floor((now()-s.startedAt)*hz/1000)+3))
  if(proof?.id===proofId&&typeof proof.keys==='string'&&/^[0-5]+$/.test(proof.keys)&&proof.keys.length<=max){for(const k of proof.keys){if(run.finish)break;keys+=k;simulate(run,level,+k);zByFrame[run.f]=run.z}}
 }
 root.innerHTML=`<section class="sports ${golf?'putt'+(modernGolf?' golf-v2 golf-world-'+level.world:''):motor?'sprint driving'+(modernMotor?' motor-v2 motor-weather-'+weather+(reduced?' motor-reduced':''):''):'sprint salto-turbo'+(modernRace?' salto-v2':'')}">
   <canvas ${modernGolf?'tabindex="0"':''} aria-label="${golf?'Campo de minigolf. Toca para apuntar y tira hacia abajo para golpear.':motor?'Carrera de autos en tres dimensiones':'Pista de obstáculos en tres dimensiones'}"></canvas>${modernGolf?'<div class="golf-zone-labels" aria-hidden="true"></div>':''}
   <div class="sport-top">
    <button class="sport-out" aria-label="Salir de la partida">×</button>
    <div><small>${avatarBadge(s.players.find(p=>p.id===s.me)?.look)} ${golf?`Hoyo ${s.index+1}/${s.total} · Par ${level.par}`:`Pista ${s.index+1} de ${s.total}${motor?' · '+vehicle.name:''}`}</small><b>${esc(level.name)}</b></div>
    ${golf?'<div class="golf-score"><b id="sport-label"></b><small id="golf-distance"></small></div>'+(modernGolf?'<button id="golf-help" aria-label="Cómo jugar">?</button>'+(!solo?'<button id="golf-pause" aria-label="Pausar a todos">Ⅱ</button>':''):''):'<button id="race-camera" title="Cambiar cámara (C)" aria-label="Vista elevada" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/></svg></button>'}<strong id="seconds"></strong>
   </div>
   ${golf?'':'<div class="sport-hud"><b id="sport-label"></b><b id="place"></b></div>'}
   ${salto?'<div id="race-slots" class="race-slots"></div><div class="race-start" role="status" hidden></div>':''}
   ${modernRace?'<div class="salto-instruments"><span id="salto-next">Salida</span><span id="salto-checkpoint">Refugio 0 m</span><span id="salto-misses">Caídas 0</span></div>':''}
   ${motor?'<div class="race-start" role="status" hidden></div><div class="road-info"><span id="road8"></span><span id="reserve9"></span><span id="combo8"></span></div>':''}
   ${modernMotor?`<div class="motor-weather-overlay" aria-hidden="true"></div><div class="motor-instruments"><span id="motor-sector">Sector 1/3</span><span id="motor-condition">${MOTOR_WEATHER[weather].icon} ${MOTOR_WEATHER[weather].name}</span><span id="motor-gap"></span></div>`:''}
   ${routeMap?`<div class="motor-minimap" aria-hidden="true"><svg viewBox="0 0 ${routeMap.width} ${routeMap.height}"><path d="${routeMap.path}" fill="none" stroke="#0d1030" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${routeMap.path}" fill="none" stroke="#c2def5" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><g id="motor-map-rivals"></g><circle id="motor-map-self" cx="${routeMap.pointAt(0).x}" cy="${routeMap.pointAt(0).y}" r="4" fill="#ffe546" stroke="#fff" stroke-width="1.4"/></svg><small>MAPA · ${Math.round(level.length/1000*10)/10} km</small></div>`:''}
   <div class="sport-tip" role="status"></div>${modernGolf?'<div id="golf-replay-tag" hidden>REPETICIÓN</div><button id="golf-watch-return" hidden>Volver al resultado</button>':''}
   ${golf?`<div class="golf-camera" aria-label="Controles de cámara">
      <div class="golf-views" role="group" aria-label="Vista">${Object.entries(GOLF_VIEW_LABELS).map(([id,label])=>`<button data-golf-view="${id}" aria-pressed="${id==='ball'}">${label}</button>`).join('')}</div>
      <div class="golf-orbit" role="group" aria-label="Mueve la cámara"><button id="orbit-left" aria-label="Girar cámara a la izquierda">↺</button><button id="orbit-right" aria-label="Girar cámara a la derecha">↻</button><button id="golf-out" aria-label="Alejar cámara">−</button><button id="golf-in" aria-label="Acercar cámara">+</button><button id="golf-reset" aria-label="Centrar cámara hacia el hoyo">◎</button></div>
   </div><div class="swing">${modernGolf?'<div class="golf-precision"><button id="golf-left" aria-label="Apuntar un grado a izquierda">← 1°</button><label>Fuerza <b id="golf-power-label">50%</b><input type="range" id="golf-power" aria-label="Potencia de golpe" min="4" max="100" value="50"></label><button id="golf-right" aria-label="Apuntar un grado a derecha">1° →</button><button id="golf-hit">Golpear</button></div><div class="golf-info"><span id="golf-terrain">Pasto</span><span id="golf-penalty">0 penalizaciones</span><span id="golf-total">0 puntos</span><span id="golf-prediction" hidden></span></div>':''}${flickPanel('Toca para apuntar y tira ↓ y suelta')}
   </div>`:`<div class="pad"><button data-steer="-1" aria-label="Izquierda" ${modernMotor||modernRace?'data-key="A / ←"':''}>◀</button><button data-steer="1" aria-label="Derecha" ${modernMotor||modernRace?'data-key="D / →"':''}>▶</button>${motor?'<button id="cast" title="Poder (E)" disabled><b>◇</b><small>Poder</small></button>':''}${modernMotor?'<button id="motor-brake" aria-label="Freno">Freno<small>S / ↓</small></button><button id="motor-drift" aria-label="Derrape">Derrape<small>F</small></button>':''}<button id="jump" ${modernMotor||modernRace?'data-key="Espacio / ↑"':''}>${motor?'Nitro':'Saltar'}</button></div>
   <div class="distance" aria-hidden="true"><i></i>${ghost?'<b id="pace"></b>':''}</div>`}
   <div class="sport-finish" hidden></div>${modernGolf?'<div class="golf-help-panel" hidden></div>':''}
 </section>`
 const cv=$('canvas'),tip=$('.sport-tip')
 window.scrollTo(0,0)
 $('.sport-out').onclick=()=>{resetSteering?.();jump=0;use=false;brakeHeld.clear();driftHeld.clear();onExit()}
 function say(msg,ms=2000){tip.textContent=msg;noticeUntil=performance.now()+ms}
 function raceName(id){return id===s.me?'Tú':people.find(p=>p.id===id)?.name||s.players.find(p=>p.id===id)?.name||['Lima','Chispa','Chicle'][raceBots.indexOf(id)]||'Participante'}
 function drawRaceResult(){
   if(!salto||!s.race)return false
   const r=s.race,end=s.phase==='reveal',status=r.status,panel=$('.sport-finish')
   if(status==='racing'&&!end){panel.hidden=true;watching=false;return true}
   if(watching&&!end){panel.hidden=true;return true}
   if(status==='racing'&&end)return false
   if(modernRace&&status==='checking'){const k='checking:'+s.question?.id;if(finishKey===k&&!panel.hidden)return true;finishKey=k;panel.hidden=false;panel.innerHTML='<div><small>META</small><h2>Verificando puesto…</h2><p>Se ordenan los tiempos de llegada cercanos.</p></div>';return true}
   const eliminated=status==='eliminated',final=s.index>=s.total-1,win=final&&r.champion===s.me&&(!modernRace||solo||r.competitive)
   const key=[r.seq,s.phase,status,s.me,s.hostId,watching].join(':')
   if(key===finishKey&&!panel.hidden)return true
   finishKey=key;panel.hidden=false
   const finish=r.finished.find(f=>f.id===s.me),myRound=r.eliminated[s.me]
   const title=eliminated?'¡Eliminado!':win?'🏆 ¡Campeón!':modernRace&&final?'¡Meta completada!':'¡Clasificado!';if(modernRace&&raceSound!==status){raceSound=status;Audio.sfx(eliminated?'race-out':'race-finish')}
   const explanation=eliminated?(myRound===s.index?'Se llenaron los cupos de clasificación o terminó el tiempo.':'Tu carrera terminó en la pista '+(myRound+1)+'.'):(win?'Ganaste la final.':modernRace&&final?'Completaste la final.':'Estás entre los '+r.quota+' mejores.')
   if(!eliminated&&finish&&solo&&run.finish&&(!ghost||run.finish<saved.length))storage.set(recordKey,keys);if(modernRace&&(eliminated||finish))forgetProof()
   const done=final||(eliminated&&solo),canNext=end&&s.me===s.hostId,proof=modernRace?(r.records.find(row=>row.index===s.index)?.me?.proof||s.race.myProgress):null
   panel.innerHTML='<div><small>'+esc(level.name)+'</small><h2>'+title+'</h2><p>'+esc(explanation)+'</p><b>'+r.finished.length+' / '+r.quota+' cupos ocupados</b><ol>'+r.finished.map(f=>'<li class="'+(f.id===s.me?'self7':'')+'">'+f.place+'º '+esc(raceName(f.id))+' <strong>'+(f.frame/hz).toFixed(2)+' s</strong></li>').join('')+'</ol>'+(proof?'<p class="salto-round-detail">'+proof.miss+' caídas · '+proof.jumps+' saltos · '+proof.pads+' impulsos</p>':'')+'<div class="race-result-actions">'+(canNext?'<button class="btn btn-primary full" id="sport-next">'+(done?'Ver resultados':'Siguiente pista')+'</button>':'')+(eliminated?'<button class="btn btn-outline full" id="race-exit">Salir de la partida</button>':'')+((eliminated&&!solo||modernRace&&!end)?'<button class="btn btn-outline full" id="race-watch">Ver resto</button>':'')+'</div><p>'+(end?(done?'Torneo terminado':'Siguiente pista en unos segundos'):'Esperando la clasificación…')+'</p></div>'
   if($('#sport-next'))$('#sport-next').onclick=async e=>{e.currentTarget.disabled=true;try{await send({type:'next'})}catch(err){toast(err.message);e.currentTarget.disabled=false}}
   if($('#race-exit'))$('#race-exit').onclick=onExit
   if($('#race-watch'))$('#race-watch').onclick=()=>{watching=true;if(modernRace)storage.set('gq-race-watch',s.matchId);panel.hidden=true}
   return true
 }
 function drawResult(){
   if(drawRaceResult())return
   const h=s.history.at(-1),mine=h?.mine,key=s.hostId+':'+s.phase+':'+s.players.length
   if(key===finishKey)return
   finishKey=key;if(modernMotor){Audio.gpEngine(null);if(s.phase==='reveal'||s.myAnswer)forgetProof()}
   const end=s.phase==='reveal',panel=$('.sport-finish')
   panel.hidden=false
   if(modernMotor){panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Resultado del circuito');panel.tabIndex=-1;for(const el of root.querySelectorAll('.sport-top,.pad,.distance,.motor-instruments'))el.inert=true;brakeHeld.clear();driftHeld.clear();resetSteering?.()}
   const places=[...bots.map((b,i)=>({name:b.name,time:others.get(b.id).finish?others.get(b.id).finish+delay(i):Infinity})),{name:'Tú',time:run.finish||Infinity}].sort((a,b)=>a.time-b.time)
   const ranked=modernMotor&&end&&Array.isArray(h?.motorRank)?h.motorRank:null;const won=ranked?ranked.length>1&&ranked[0]?.id===s.me&&ranked[0].finished&&ranked[0].elapsed!==ranked[1]?.elapsed:bots.length&&run.finish&&places[0].name==='Tú'
   const record=solo&&!golf&&run.finish&&(!ghost||run.finish<saved.length)
   if(record&&end&&mine?.correct)storage.set(recordKey,keys)
   const status=won?'¡Primer lugar!':golf?(modernGolf?golfHoleLabel(level,s.golf[s.me].strokes,!!mine?.correct):mine?.correct?'¡Dentro!':'Fin del hoyo'):mine?.correct?'¡Meta!':'Fin del tiempo'
   const official=modernMotor&&end?mine?.motorStats:null,display=official||run,splits=official?.splits||run.splits;
   const self=golf?s.golf[s.me].strokes+(s.golf[s.me].strokes===1?' golpe':' golpes'):run.finish?(run.finish/hz).toFixed(2)+' s':'Sin llegar a meta'
   panel.innerHTML=`<div><small>${esc(level.name)}</small><h2>${end?status:golf?'Hoyo terminado':'¡Meta!'}</h2>
    <b>${end?(mine?.correct?esc(golf?self:mine.value)+' · ':'')+'+'+(mine?.points||0)+' puntos':self}</b>
    ${modernGolf?'<p class="golf-result-detail">Par '+level.par+' · '+(s.golf[s.me].totalPenalties||0)+(s.golf[s.me].totalPenalties===1?' penalización · ':' penalizaciones · ')+(s.golf[s.me].totalBanks||0)+' rebotes</p><div class="golf-result-grid"><span><b>'+s.golf[s.me].strokes+'</b>Golpes</span><span><b>'+(end?(mine?.points||0):'—')+'</b>Puntos</span><span><b>'+(s.golf[s.me].sunk?(s.golf[s.me].strokes-level.par>0?'+':'')+(s.golf[s.me].strokes-level.par):'—')+'</b>Al par</span></div>':''}
    ${solo&&!golf&&run.finish?`<p class="record7">${record&&ghost?'¡Nuevo récord! · ':''}Mejor tiempo · ${((record?run.finish:saved.length)/hz).toFixed(2)} s</p>`:''}
    ${motor?`<p class="stats8">Poderes ${official?.powers??run.used} · Saltos ${display.jumps} · Derrapes ${display.slides}${modernMotor?' · Casi choques '+display.nearMiss:''}</p>${modernMotor&&splits?.length?`<div class="motor-result-splits">${splits.map((v,i)=>'<span><small>Sector '+(i+1)+'</small><b>'+((v-(splits[i-1]||0))/hz).toFixed(2)+' s</b></span>').join('')}</div>`:''}`:''}
    ${ranked?`<ol>${ranked.map((p,i)=>`<li class="${p.id===s.me?'self7':''}">${p.finished?(i&&ranked[i-1].elapsed===p.elapsed?'=':i+1+'º'):'—'} ${esc(p.id===s.me?'Tú':p.name)} <strong>${p.finished?(p.elapsed/1000).toFixed(2)+' s'+(p.penalty?' (+ '+p.penalty+' s)':''):'Sin meta'}</strong></li>`).join('')}</ol>`:bots.length?`<ol>${places.map(p=>`<li class="${p.name==='Tú'?'self7':''}">${p.name} <strong>${isFinite(p.time)?(p.time/hz).toFixed(2)+' s':'En pista'}</strong></li>`).join('')}</ol>`:
    `<ol>${s.players.slice().sort((a,b)=>b.score-a.score).map(p=>`<li>${avatarBadge(p.look)} ${esc(p.name)} <strong>${p.score} pts</strong></li>`).join('')}</ol>`}
    ${modernGolf&&!end&&!solo?'<button class="btn btn-outline full" id="golf-watch">Ver a los demás</button>':''}
    ${modernGolf&&end&&s.golf[s.me].path?.length>1?'<button class="btn btn-outline full" id="golf-replay">Ver último golpe</button>':''}
    ${end&&s.me===s.hostId?`<button class="btn btn-primary full" id="sport-next">${s.index===s.total-1?'Ver resultados':golf?'Siguiente hoyo':'Siguiente pista'}</button>`:`<p>${end?'Esperando al anfitrión…':'Esperando al grupo…'}</p>`}${modernMotor?'<button class="btn btn-outline full motor-result-leave" id="motor-exit">Salir de la carrera</button>':''}</div>`
   if(modernGolf){if($('#golf-pause'))$('#golf-pause').disabled=true;if(end){watchGolf=false;$('#golf-watch-return').hidden=true;$('#golf-distance').textContent='Al hoyo · '+(Math.hypot(level.hole[0]-s.golf[s.me].x,level.hole[1]-s.golf[s.me].y)/20).toFixed(1)+' m';$('#golf-total').textContent=(s.players.find(p=>p.id===s.me)?.score||0)+' puntos';}if(end&&mine?.correct&&!(s.golf[s.me].events||[]).slice(0,golfEventIndex+1).some(e=>e.type==='hole'))Audio.sfx('golf-hole');panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Resultado de hoyo');panel.tabIndex=-1;panel.focus({preventScroll:true});if($('#golf-watch'))$('#golf-watch').onclick=()=>{watchGolf=true;panel.hidden=true;$('#golf-watch-return').hidden=false;game.select('field');root.querySelectorAll('[data-golf-view]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.golfView==='field')));};if($('#golf-replay'))$('#golf-replay').onclick=()=>{golfReplay={started:performance.now(),ball:s.golf[s.me]};panel.hidden=true;$('#golf-replay-tag').hidden=false;};}
   if(modernMotor){panel.focus({preventScroll:true});$('#motor-exit').onclick=onExit;}
   if($('#sport-next'))$('#sport-next').onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{await send({type:'next'})}catch(err){toast(err.message);b.disabled=false}}
 }
 function update(state){
   s=state
   if((modernMotor||modernRace)&&!solo){const ids=new Set(s.players.map(p=>p.id));for(const id of live.keys())if(!ids.has(id))live.delete(id);for(const id of others.keys())if(id!=='record'&&!ids.has(id))others.delete(id)}
   if(!golf&&(state.phase!=='playing'||state.race&&state.race.status!=='racing'))resetSteering?.()
   if(modernRace&&state.race?.status==='checking')direction=jump=0
   if(salto&&state.race){$('#race-slots').textContent=state.race.finished.length+' / '+state.race.quota+' clasificados'+(modernRace&&state.race.pending?' · '+state.race.pending+' verificando':'');if(state.race.status!=='racing'||state.phase==='reveal')drawRaceResult();}else if(state.phase==='reveal'||state.myAnswer)drawResult()
 }
 function aim(a){
   if(!Number.isFinite(a))return
   angle=normalizeAngle(a)
 }
 function shoot(){
   if(!ready||busy||s.phase!=='playing'||s.myAnswer)return
   busy=true;Audio.sfx(modernGolf?'golf-strike':'stroke')
   send({type:'golf',roundId:q.id,angle,power,...(modernGolf?{seq:s.golf[s.me].seq}: {})}).catch(e=>toast(e.message)).finally(()=>busy=false)
 }
 function initGolf(){
   game=green(cv,s);aim(angle)
   const select=mode=>{
     if(!game.select(mode))return
     root.querySelectorAll('[data-golf-view]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.golfView===mode)));if(modernGolf)storage.set('golf-view-v2',mode)
   }
   root.querySelectorAll('[data-golf-view]').forEach(btn=>btn.onclick=()=>select(btn.dataset.golfView));if(modernGolf){const savedView=storage.get('golf-view-v2','ball');if(['ball','field','top'].includes(savedView))select(savedView)}
   $('#orbit-left').onclick=()=>game.orbit(-40)
   $('#orbit-right').onclick=()=>game.orbit(40)
   $('#golf-in').onclick=()=>game.zoom(1.17)
   $('#golf-out').onclick=()=>game.zoom(1/1.17)
   const resetGolf=()=>{const b=s.golf[s.me];game.recenter(b);if(modernGolf&&ready)aim(Math.atan2(level.hole[1]-b.y,level.hole[0]-b.x))};$('#golf-reset').onclick=resetGolf;if(modernGolf)$('#golf-reset').setAttribute('aria-label','Centrar cámara y apuntar al hoyo');
   if(modernGolf){
     $('#golf-watch-return').onclick=()=>{watchGolf=false;$('#golf-watch-return').hidden=true;$('.sport-finish').hidden=false;$('.sport-finish').focus()};
     $('#golf-power').oninput=e=>power=+e.target.value/100;$('#golf-left').onclick=()=>aim(angle-Math.PI/180);$('#golf-right').onclick=()=>aim(angle+Math.PI/180);$('#golf-hit').onclick=shoot;
     if($('#golf-pause'))$('#golf-pause').onclick=()=>send({type:'pause'}).catch(e=>toast(e.message));
     $('#golf-help').onclick=()=>{const panel=$('.golf-help-panel');panel.hidden=false;for(const e of panel.parentElement.children)if(e!==panel)e.inert=true;panel.innerHTML='<section role="dialog" aria-modal="true" aria-label="Guía de minigolf"><h2>Cómo jugar</h2><p>Toca el campo para apuntar, ajusta la fuerza y pulsa Golpear. También puedes arrastrar hacia atrás. Flechas en PC y espacio.</p><p><b>Par '+level.par+'</b> es la cantidad de golpes esperada. El agua devuelve tu bola y suma un golpe. La arena y el pasto alto frenan; los impulsos, pendientes y portales cambian la trayectoria.</p><button class="btn btn-primary" id="golf-help-close">Entendido</button></section>';$('#golf-help-close').onclick=()=>{panel.hidden=true;for(const e of panel.parentElement.children)e.inert=false;$('#golf-help').focus()};$('#golf-help-close').focus()};
   }
   let anchor
   const swipe=(f,a)=>{
     if(anchor?.start!==a)anchor={start:a,angle}
     power=f.power
     if(f.dy>8)aim(anchor.angle-Math.atan2(f.dx,Math.max(40,f.dy))*.38)
   }
   bindFlick(cv,root,{ready:()=>ready&&!busy&&s.phase==='playing'&&!s.myAnswer,signal:controller.signal,
     tap:e=>{const a=game.aim(e,s.golf[s.me]);if(a!==null)aim(a)},move:swipe,
     release:(f,a)=>{if(f.shot&&f.dy>18){swipe(f,a);shoot()}}})
   on(cv,'wheel',e=>{e.preventDefault();game.zoom(Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.003))})
   on(window,'keydown',e=>{
     if(modernGolf&&e.key==='Escape'&&!$('.golf-help-panel').hidden){$('#golf-help-close').click();e.preventDefault();return;}
     if(e.target.matches('input,textarea,button,select')||document.querySelector('dialog[open]'))return
     if(e.code==='Digit1')select('ball')
     else if(e.code==='Digit2')select('field')
     else if(e.code==='Digit3')select('top')
     else if(e.code==='ArrowLeft')aim(angle-.022)
     else if(e.code==='ArrowRight')aim(angle+.022)
     else if(e.code==='ArrowUp'||e.code==='ArrowDown')power=Math.max(.05,Math.min(1,power+(e.code==='ArrowUp'?.04:-.04)))
     else if(e.code==='KeyC')resetGolf()
     else if(e.code==='Space'){if(!e.repeat)shoot()}
     else return
     e.preventDefault()
   })
 }
 function initRace(){
   game=(motor?coast:course)(cv,level,people,s.me,{rules:q.motorRules||1,weather})

   redrawRibbon=raceRibbon($('.distance'),level.length)
   const cameraButton=$('#race-camera')
   const applyView=()=>{
     if(modernMotor){game.setView?.(motorView);cameraButton.setAttribute('aria-label','Cámara '+({chase:'seguimiento',high:'elevada',hood:'capó'}[motorView]));cameraButton.setAttribute('aria-pressed',String(motorView!=='chase'));cameraButton.classList.toggle('motor-hood',motorView==='hood');}
     else if(modernRace){game.setRaceView?.(raceView);cameraButton.setAttribute('aria-label','Cámara '+({chase:'seguimiento',high:'elevada',close:'cercana'}[raceView]));cameraButton.setAttribute('aria-pressed',String(raceView!=='chase'))}
     else{cameraButton.setAttribute('aria-pressed',String(elevated));game.setElevated(elevated)}
   }
   const toggleCamera=()=>{
     if(modernMotor){const modes=['chase','high','hood'];motorView=modes[(modes.indexOf(motorView)+1)%modes.length];storage.set('gq-motor-camera-v2',motorView);applyView();say('Cámara '+({chase:'de seguimiento',high:'elevada',hood:'capó'}[motorView]),900)}
     else if(modernRace){const views=['chase','high','close'];raceView=views[(views.indexOf(raceView)+1)%views.length];storage.set('gq-race2-camera',raceView);applyView();say('Cámara '+({chase:'de seguimiento',high:'elevada',close:'cercana'}[raceView]),900)}
     else{elevated=!elevated;storage.set(cameraKey,elevated);applyView();say(elevated?'Cámara elevada':'Cámara de seguimiento',900)}
   }
   applyView()
   cameraButton.onclick=toggleCamera
   resetSteering=bindSteering(root.querySelectorAll('[data-steer]'),on,
     ()=>s.phase==='playing'&&!s.myAnswer&&(!salto||!s.race||s.race.status==='racing'),dir=>direction=dir)
   if(motor){
     const trigger=()=>{if(run.held&&!run.effect)use=true}
     $('#cast').onpointerdown=e=>{e.preventDefault();trigger()}
     $('#cast').onclick=e=>{if(e.detail===0)trigger()}
   }
   if(modernMotor){for(const [id,held] of [['motor-brake',brakeHeld],['motor-drift',driftHeld]]){const b=$('#'+id);b.onpointerdown=e=>{if(e.button!==0||s.phase!=='playing'||run.finish)return;e.preventDefault();b.setPointerCapture(e.pointerId);held.add(e.pointerId)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>held.delete(e.pointerId);b.onclick=e=>{if(e.detail===0){held.add('at');setTimeout(()=>held.delete('at'),220)}}}}
   $('#jump').onpointerdown=e=>{e.preventDefault();if(!salto||s.phase==='playing'&&(!s.race||s.race.status==='racing'))jump=5}
   $('#jump').onclick=e=>{if(e.detail===0&&(!salto||s.phase==='playing'&&(!s.race||s.race.status==='racing')))jump=5}
   on(window,'keydown',e=>{
     if(modernMotor&&(s.phase!=='playing'||s.myAnswer)||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select')||document.querySelector('dialog[open]')||salto&&(s.phase!=='playing'||s.race&&s.race.status!=='racing'))return
     if(e.code==='KeyC'){if(!e.repeat)toggleCamera()}
     else if(modernMotor&&['KeyS','ArrowDown'].includes(e.code)){brakeHeld.add(e.code)}
     else if(modernMotor&&e.code==='KeyF'){driftHeld.add(e.code)}
     else if(motor&&e.code==='KeyE'){if(!e.repeat&&run.held&&!run.effect)use=true}
     else if(['Space','ArrowUp','KeyW'].includes(e.code)){if(!e.repeat&&run.effect!=='comet')jump=5}
     else return
     e.preventDefault()
   })
   on(window,'keyup',e=>{brakeHeld.delete(e.code);driftHeld.delete(e.code)})
   on(document,'visibilitychange',()=>{jump=0;use=false;brakeHeld.clear();driftHeld.clear()})
   on(window,'blur',()=>{direction=jump=0;use=false;brakeHeld.clear();driftHeld.clear();saveProof(true)})
   on(window,'pagehide',()=>saveProof(true))
 }
 async function sync(ms,spectate=false){
   if(posting||solo||ms-lastPost<550||!spectate&&(!keys.length||s.myAnswer))return
   posting=true;lastPost=ms
   try{
     const result=await relay(spectate?{roundId:q.id,spectate:true}:{roundId:q.id,keys})
     for(const p of result.runners)if(p.id!==s.me&&(!modernMotor||s.players.some(x=>x.id===p.id))){
       const prev=live.get(p.id);if(!modernRace||!prev||p.f>prev.f||p.finish!==prev.finish)live.set(p.id,{...p,receivedAt:ms})
       if(!others.has(p.id))others.set(p.id,{...p})
     }
   }catch{if(!disposed&&s.phase==='playing')say('Sincronizando…',700)}
   finally{posting=false}
 }
 function raceFrame(ms,t){
   const goal=Math.min(2250,Math.floor((t-s.startedAt)*hz/1000))
   const gap=goal-run.f;
   while(!run.finish&&run.f<goal){
     const k=modernMotor?motorControl({direction,power:use,nitro:!!jump,brake:brakeHeld.size>0,drift:driftHeld.size>0}):modernRace&&gap>10&&goal-run.f>4?1:direction+1+(use?6:jump?3:0)
     if(!use&&jump)jump=run.y>0?jump-1:0
     use=false
     const held=run.held,used=run.used,saves=run.saves
     const hits=run.miss,pads=run.pads,jumps=run.jumps,landings=run.landings,checkpoint=run.checkpoint,slides=run.slides,near=run.nearMiss,sector=run.splits?.length
     keys+=k;simulate(run,level,k);if(modernMotor||modernRace)zByFrame[run.f]=run.z
     if(motor){
       // Step opponents on the same clock even if several frames were batched.
       for(const [i,b] of bots.entries()){
         const bot=others.get(b.id)
         if(!bot.finish&&bot.f<run.f-delay(i))stepRival(bot,level,i,run,motorDifficulty(s.settings.motorDifficulty))
       }
       if(run.used!==used){
         let msg=powers[run.effect].name+' · '+powers[run.effect].tip
         if(run.effect==='pulse'){
           if(solo){
             const pack=bots.map(b=>others.get(b.id)),target=pulseTarget(run,pack)
             const i=pack.indexOf(target)
             if(i>=0&&penalties[i]<90){
               penalties[i]+=30;target.burst=18
               msg='¡Pulso! '+bots[i].name+' +1 s'
             }else msg='Pulso · Nitro recargado'
           }else msg='Pulso · Impacto al cierre de pista'
         }
         say(msg,1050);Audio.sfx(modernMotor?'motor-power':'go')
       }else if(!held&&run.held){
         const effect=powers[run.held]
         say(effect.name+' · '+effect.tip,1080);Audio.sfx(modernMotor?'motor-crystal':'join')
       }else if(saves!==run.saves)say('¡Barrera rota!',650)
       else if(run.miss!==hits){say('¡Choque!',550);Audio.sfx(modernMotor?'motor-impact':'wrong')}
       else if(run.jumps!==jumps){say('¡En el aire!',740);if(modernMotor)Audio.sfx('motor-jump')}
       else if(run.slides!==slides){say('¡Derrape! + Nitro',750);if(modernMotor)Audio.sfx('motor-drift')}
       else if(run.pads!==pads&&run.charge<100)say('¡Recarga!',650)
       else if(run.boost===56){say('¡Nitro!',700);if(modernMotor)Audio.sfx('motor-nitro')}
       if(modernMotor&&run.nearMiss>near){say('¡Pasada milimétrica!',700);Audio.sfx('motor-near')}
       if(modernMotor&&run.splits?.length>sector){Audio.sfx(run.finish?'motor-finish':'motor-sector');if(!run.finish)say('Sector '+(sector+1)+' completado',850)}
       continue
     }
     if(modernRace){if(run.miss!==hits){const hit={gap:'Caíste al vacío',edge:'Fuera de la pista',bar:'Golpe con barra',double:'Doble valla',spin:'Barra giratoria',gate:'Fuera del paso',gateMove:'Puerta móvil',slide:'Bloque móvil',pendulum:'Péndulo'};say(hit[run.hit]||'¡Ups!',900);Audio.sfx('race-fall')}else if(run.pads!==pads){say('¡Impulso!',750);Audio.sfx('race-pad')}else if(run.jumps!==jumps)Audio.sfx('race-jump');else if(run.landings!==landings)Audio.sfx('race-land');if(run.checkpoint!==checkpoint){say('Refugio '+run.checkpoint+' m',650);Audio.sfx('race-checkpoint')}}else{if(run.fall===17)say('¡Ups! Vuelve a intentarlo',900);if(run.boost===29)say('¡Turbo!',800)}
   }
   if(!motor)for(const [i,b] of bots.entries()){
     const p=others.get(b.id)
     while(!p.finish&&p.f<goal-delay(i))simulate(p,level,ai(p,level,salto?raceBots.indexOf(b.id):i))
   }
   if(ghost){
     while(!ghost.finish&&ghost.f<goal&&ghost.f<saved.length)simulate(ghost,level,motor?motorDecode(saved[ghost.f]):+saved[ghost.f])
     $('#pace').style.left=(100*ghost.z/level.length)+'%'
   }
   if(modernRace){saveProof();if(!run.finish&&!progressBusy&&s.phase==='playing'&&ms-lastProgress>2500&&keys.length>15){lastProgress=ms;progressBusy=true;send({type:'raceProgress',roundId:q.id,keys}).catch(()=>{}).finally(()=>progressBusy=false)}}
   if(modernMotor){saveProof();if(run.finish)Audio.gpEngine(null);else Audio.gpEngine({speed:Math.round(run.speed*108),gear:1+Math.floor(run.speed*108/42),gas:brakeHeld.size===0,braking:brakeHeld.size>0,boosting:!!run.boost,off:!!run.wall});}
   if(run.finish&&!busy&&!s.myAnswer&&s.phase==='playing'&&ms-lastTry>450){
     lastTry=ms;busy=true
     send({type:'race',roundId:q.id,keys}).catch(e=>{if(!disposed)say(e.message)}).finally(()=>busy=false)
   }else if(!run.finish&&s.phase==='playing')sync(ms)
   for(const [id,p] of live){
     const v=others.get(id)
     for(const k of ['x','y','z'])v[k]+=(p[k]-v[k])*.16
     v.f++;v.finish=p.finish;v.boost=p.boost;v.air=p.air;v.dx=p.dx;v.effect=p.effect;v.left=p.left;v.burst=p.burst;v.yaw=p.yaw??v.yaw;v.speed=p.speed??v.speed;if(modernRace){v.vx=p.vx||0;v.fall=p.fall||0;v.grace=p.grace||0;v.land=p.land||0;v.miss=p.miss||0}
   }
   others.delete('record')
   const liveOrder=modernMotor&&!solo?motorLiveOrder(run,live,zByFrame):modernRace&&!solo?modernRaceOrder(run,live,zByFrame,s.race.active.filter(id=>s.players.some(p=>p.id===id)),s.me,ms):null;const pos=liveOrder?.place??placeInRace(run,others,bots.length?delay:undefined)
   if(previousPlace>pos&&!reduced){
     $('#place').animate?.([{scale:1},{scale:1.18,offset:.4},{scale:1}],{duration:350})
   }
   previousPlace=pos
   $('#place').textContent=(liveOrder&&!liveOrder.known&&s.players.length>1?(modernRace&&liveOrder.fresh?'≈'+pos+'º':'—'):pos+'º')+' de '+(salto&&s.race?s.race.active.length:bots.length+s.players.length)
   if(motor){
     $('.driving').classList.toggle('motor-impact',!!run.wall)
     const span=level.spans.find(a=>a.end>run.z+12)||level.spans.at(-1)
     const ramp=level.items.find(a=>a.type==='ramp'&&a.z>run.z&&a.z-run.z<48)
     $('#road8').textContent=run.wall?(run.wall>0?'◀ Gira a la izquierda':'Gira a la derecha ▶'):ramp?'Rampa '+(ramp.x===0?'↑':ramp.x<0?'↖':'↗'):span.dir?(span.dir<0?'↰ Izquierda':'↱ Derecha')+(span.strong?' · cerrada':''):'↑ Recta'
     $('#combo8').textContent=run.streak>1?'Racha ×'+run.streak:''
     $('#sport-label').textContent=Math.round(run.speed*108)+' km/h · '+Math.ceil(level.length-run.z)+' m'
     const btn=$('#cast'),fx=powers[run.effect||run.held]
     const queue=$('#reserve9')
     const target=run.held==='pulse'&&!run.effect&&pulseTarget(run,others.values())
     queue.textContent=run.effect&&run.held?'Luego · '+powers[run.held].name:target?'◎ A tiro':''
     btn.disabled=!!run.effect||!run.held
     btn.classList.toggle('lit',!!fx)
     btn.classList.toggle('inuse',!!run.effect)
     btn.style.setProperty('--gem',fx?.color||'#d8d8ff')
     btn.firstElementChild.textContent=fx?.icon||'◇'
     btn.lastElementChild.textContent=run.effect?(run.left/hz).toFixed(1)+' s':fx?.name||'Poder'
     btn.setAttribute('aria-label',fx?(run.effect?'Activo · ':'Usar ')+fx.name:'Recoge un cristal')
     $('#jump').style.setProperty('--tank',run.charge+'%')
     $('#jump').textContent=run.boost?'¡Turbo!':run.charge>=100?'Nitro ⚡':Math.floor(run.charge)+'%'
     $('#jump').disabled=run.boost>0||run.charge<100||run.effect==='comet'
     root.querySelector('.driving').classList.toggle('boosting',(!!run.boost||run.effect==='comet')&&!reduced)
     if(modernMotor){$('#motor-brake').classList.toggle('steering',brakeHeld.size>0);$('#motor-drift').classList.toggle('steering',driftHeld.size>0);$('#motor-sector').textContent='Sector '+Math.min(3,(run.splits?.length||0)+1)+'/3';const ahead=[...others.values()].filter(p=>p.z>run.z&&!p.finish).sort((a,b)=>a.z-b.z)[0];$('#motor-gap').textContent=liveOrder?(liveOrder.gap!=null?'Rival +'+Math.round(liveOrder.gap)+' m':liveOrder.known&&pos===1?'Líder':s.players.length===1?'Contrarreloj':'Sincronizando'):ahead?'Rival +'+Math.round(ahead.z-run.z)+' m':pos===1?'Líder':''}

   }else {$('#sport-label').textContent=Math.floor(run.z)+' / '+level.length+' m';if(modernRace){const obstacle=level.obstacles.find(([kind,z])=>z+(kind==='double'?2.15:0)>=run.z),gap=level.gaps.find(([a])=>a>=run.z),labels={bar:'Salta la barra',double:'Doble valla',gate:'Busca el paso',gateMove:'Puerta móvil',slide:'Esquiva el bloque',pendulum:'Péndulo',spin:'Barra giratoria',wind:'Corriente lateral',spring:'Resorte',pad:'Turbo'};const d=gap&&(!obstacle||gap[0]<obstacle[1])?gap[0]-run.z:obstacle?obstacle[1]+(obstacle[0]==='double'&&run.z>obstacle[1]?2.15:0)-run.z:level.length-run.z;const next=$('#salto-next'),isGap=gap&&(!obstacle||gap[0]<obstacle[1]),kind=isGap?'gap':obstacle?.[0],urgent=d<(kind==='spin'?5.9:3.3)&&['gap','bar','double','spin'].includes(kind);let advice=isGap?'Salto de vacío':obstacle?labels[kind]:'Meta';if(urgent)advice='¡SALTA!';else if(!isGap&&d<7&&['gate','gateMove'].includes(kind)){const target=modernHazard(kind,obstacle[1],run.f+d/level.tuning.speed,obstacle[2],level);advice=Math.abs(run.x-target)>1.1?(target>run.x?'→ Busca el paso':'← Busca el paso'):'✓ Paso alineado'}next.textContent=advice+' · '+Math.ceil(d)+' m';next.classList.toggle('urgent',urgent);$('#jump').classList.toggle('salto-jump-ready',urgent&&!run.fall);$('#salto-checkpoint').textContent='Refugio '+run.checkpoint+' m';$('#salto-misses').textContent='Caídas '+run.miss;root.querySelector('.salto-v2').classList.toggle('salto-boost',!!run.boost&&!reduced)}}
   if(routeMap&&ms-lastMap>=100){
    lastMap=ms;const mePt=routeMap.pointAt(run.z),self=$('#motor-map-self');self.setAttribute('cx',mePt.x);self.setAttribute('cy',mePt.y)
    const nearest=[...others.values()].sort((a,b)=>Math.abs(a.z-run.z)-Math.abs(b.z-run.z)).slice(0,6),layer=$('#motor-map-rivals')
    while(mapMarkers.length<nearest.length){const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');dot.setAttribute('r','2.8');dot.setAttribute('fill','#f85bba');dot.setAttribute('stroke','#fff');dot.setAttribute('stroke-width','.8');layer.append(dot);mapMarkers.push(dot)}
    mapMarkers.forEach((dot,i)=>{const r=nearest[i];dot.style.display=r?'':'none';if(r){const pt=routeMap.pointAt(r.z);dot.setAttribute('cx',pt.x);dot.setAttribute('cy',pt.y)}})
   }
   redrawRibbon(ms,run,others)
   if(ghost)others.set('record',ghost)
   game.draw(run,others,reduced)
 }
 function render(ms){
   if(disposed)return
   raf=requestAnimationFrame(render)
   if(document.hidden||ms-lastDraw<(game.webgl?14:31))return
   lastDraw=ms
   const t=modernGolf?(s.pause?.at??now()):now()
   if(ms>=noticeUntil)tip.textContent=''
   $('#seconds').textContent=s.phase==='playing'?Math.max(0,Math.ceil((s.deadline-t)/1000))+' s':'✓'
   if(motor){
     const count=$('.race-start'),left=s.startedAt-t
     if(s.phase==='countdown'||left>0){
       direction=jump=0;use=false;brakeHeld.clear();driftHeld.clear()
       root.querySelectorAll('.pad button').forEach(b=>b.disabled=true)
       const cue=left>3000?0:Math.max(1,Math.ceil(left/1000))
       count.hidden=false;count.classList.toggle('grid-intro',!cue)
       count.textContent=cue||'En parrilla'
       if(cue&&startCue!==cue){startCue=cue;Audio.sfx('count')}
       $('#seconds').textContent='Salida';$('#sport-label').textContent='0 km/h';$('#place').textContent=(people.length-Number(!!ghost))+' pilotos'
       game.draw(run,others,reduced,Math.min(1,Math.max(0,(left-3000)/3000)));return
     }
     if(!goCue&&s.phase==='playing'){
       goCue=true;Audio.sfx('go');count.hidden=false;count.classList.remove('grid-intro');count.textContent='¡YA!'
       root.querySelectorAll('[data-steer],#motor-brake,#motor-drift').forEach(b=>b.disabled=false)
       setTimeout(()=>{if(!disposed)count.hidden=true},650)
     }
   }
   if(salto&&s.race){
     const count=$('.race-start'),isRacing=s.race.status==='racing',waiting=s.phase==='countdown'||t<s.startedAt;
     root.querySelectorAll('.pad button').forEach(b=>b.disabled=waiting||!isRacing);
     if(waiting){
       direction=jump=0;
       const n=Math.max(1,Math.min(3,Math.ceil((s.startedAt-t)/1000)));
       count.hidden=!isRacing;count.textContent=n;
       if(isRacing&&startCue!==n){startCue=n;Audio.sfx('count')}
       $('#seconds').textContent='Salida';$('#sport-label').textContent='0 / '+level.length+' m';$('#place').textContent='Salida conjunta';
       game.draw(run,others,reduced,true,false,Math.max(0,Math.min(1,(s.startedAt-t)/3000)));return
     }
     if(isRacing&&!goCue){goCue=true;Audio.sfx('go');count.hidden=false;count.textContent='¡YA!';setTimeout(()=>{if(!disposed)count.hidden=true},650)}
     if(!isRacing&&watching&&s.phase==='playing'){
       const goal=Math.max(0,Math.min(2250,Math.floor((t-s.startedAt)*hz/1000)));
       for(const [i,b] of bots.entries()){const p=others.get(b.id);while(!p.finish&&p.f<goal)simulate(p,level,ai(p,level,raceBots.indexOf(b.id)))}
       sync(ms,true);redrawRibbon(ms,run,others);
       for(const [id,p] of live){const v=others.get(id);for(const k of ['x','y','z'])v[k]+=(p[k]-v[k])*.2;v.f=p.f;v.finish=p.finish}
       const leaderEntry=[...others.entries()].filter(([id])=>id!=='record').sort((a,b)=>b[1].z-a[1].z)[0];if(leaderEntry){const [id,leader]=leaderEntry;game.draw(leader,others,reduced,false,true);$('#sport-label').textContent='Viendo carrera';$('#place').textContent='Espectador';if(modernRace){$('#salto-next').textContent='Viendo '+raceName(id);$('#salto-checkpoint').textContent=Math.floor(leader.z)+' m';$('#salto-misses').textContent='En carrera';$('#salto-next').classList.remove('urgent')}}return
     }
     if(!isRacing)return;
   }
   if(modernGolf&&watchGolf&&s.phase==='playing'){game.draw(s,t,angle,power,false,reduced);return;}
   if(modernGolf&&golfReplay){const elapsed=ms-golfReplay.started,dur=golfReplay.ball.readyAt-golfReplay.ball.at;if(elapsed<dur){game.draw(s,golfReplay.ball.at+elapsed,angle,power,false,reduced);return;}golfReplay=null;$('#golf-replay-tag').hidden=true;$('.sport-finish').hidden=false;return;}
   if(s.phase!=='playing'||s.myAnswer)return
   if(!golf){raceFrame(ms,t);return}
   const b=s.golf[s.me]
   ready=!b.sunk&&b.strokes<(level.maxStrokes||8)&&t>=b.readyAt&&(!modernGolf||(!s.pause&&t<s.deadline&&$('.golf-help-panel').hidden))
   $('.flick-panel').classList.toggle('rolling',!ready||busy)
   $('#sport-label').textContent='Golpes · '+b.strokes+'/'+(level.maxStrokes||8)
   const bp=modernGolf?golfMotionPoint(b,t):b;$('#golf-distance').textContent=(modernGolf&&t<b.readyAt?'Rodando · ':'Al hoyo · ')+(Math.hypot(level.hole[0]-bp.x,level.hole[1]-bp.y)/20).toFixed(1)+' m'
   if(modernGolf){$('#golf-hit').disabled=!ready||busy;$('#golf-power').disabled=!ready||busy;$('#golf-left').disabled=!ready||busy;$('#golf-right').disabled=!ready||busy;$('#golf-power').value=Math.round(power*100);$('#golf-power-label').textContent=Math.round(power*100)+'%';const z=modernGolfTerrain(level,bp.x,bp.y);$('#golf-terrain').textContent=z?GOLF_TERRAINS[z[0]].name:'Pasto corto';$('#golf-penalty').textContent=(b.totalPenalties||0)+(b.totalPenalties===1?' penalización':' penalizaciones');$('#golf-total').textContent=(s.players.find(p=>p.id===s.me)?.score||0)+' puntos';if($('#golf-pause'))$('#golf-pause').disabled=!!s.pause||!s.canPause||!!s.myAnswer;}
   if(modernGolf&&b.at){if(golfSeenShot!==b.seq){golfSeenShot=b.seq;golfEventIndex=-1;golfSoundAt=-Infinity}const offset=t-b.at;for(let i=golfEventIndex+1;i<(b.events||[]).length;i++){const e=b.events[i];if(e.at>offset)break;golfEventIndex=i;if(offset-e.at>180)continue;if(['hole','water-reset','portal','bumper','moving-bumper'].includes(e.type)||e.type==='bank'&&e.at-golfSoundAt>=70){golfSoundAt=e.at;Audio.sfx(e.type==='hole'?'golf-hole':e.type==='water-reset'?'golf-water':e.type==='portal'?'golf-portal':'golf-bank');if(e.type==='water-reset')say('Agua: +1 golpe · vuelve al punto anterior');else if(e.type==='portal')say('¡Portal!');}}}
   game.draw(s,t,angle,power,ready,reduced)
 }
 if(golf)initGolf();else initRace()
 update(s);raf=requestAnimationFrame(render)
 return {update,destroy(){if(modernMotor||modernRace){saveProof(true);if(modernMotor)Audio.gpEngine(null)};disposed=true;cancelAnimationFrame(raf);controller.abort();game.destroy()}}
}
