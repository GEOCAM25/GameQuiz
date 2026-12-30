import {snakeModes} from './snake.mjs'
import {retroCreate,restoreRetro,retroTurn,retroStep,retroDelay,retroStats,retroParticipated,retroMode,retroSpeed,retroTheme,RETRO_THEMES,RETRO_FRUITS} from './snake-retro-core.mjs'
import {retroRenderer} from './snake-retro-art.mjs'
import {retroPersonalBest,retroBestTable,retroProfileScope,retroProfileTransition} from './snake-retro-progress.mjs'
import {Audio} from './audio.mjs'
import {storage,modal} from './ui.mjs'
import {duelSnakeView} from './snake-duel.mjs'

export function snakeView(root,options){
 let panel
 function solo(){panel?.destroy();panel=soloView(root,{...options,duel})}
 function duel(mode,difficulty){panel?.destroy();panel=duelSnakeView(root,{...options,mode,difficulty,back:solo})}
 if(options.localDuel)duel(options.initialMode||'classic',options.initialDifficulty||'normal');else solo()
 return {destroy(){panel?.destroy()}}
}
const dirNames=['Arriba','Derecha','Abajo','Izquierda']
const randomSeed=()=>{try{return crypto.getRandomValues(new Uint32Array(1))[0]||1}catch{return Math.floor(Math.random()*4294967295)||1}}
function soloView(root,{record,exit,duel,online,reduced=false,profileScope=()=> 'guest',history=()=>[]}){
 let mode=retroMode(storage.get('sn-mode','classic')),difficulty=retroSpeed(storage.get('sn-speed','normal')),theme=retroTheme(storage.get('sn-theme-v2','lcd')),light=storage.get('sn-light',false)===true
 let scope=retroProfileScope(profileScope());
 const sessionKey=()=> 'gq-snake-retro-session-v2:'+scope,restored=restoreRetro(storage.get(sessionKey(),null));
 if(restored){mode=restored.mode;difficulty=restored.difficulty}else storage.remove(sessionKey());
 const bestKey=(m=mode,d=difficulty)=> 'sn13-best-'+scope+'-'+m+'-'+d;
 const oldKey=()=>mode==='classic'&&difficulty==='normal'?'sn-best':'sn-best-'+mode+'-'+difficulty;
 const readBest=k=>Math.max(0,Math.floor(Number(storage.get(k,0))||0));
 const legacyRecord=()=>scope==='guest'?readBest(oldKey()):0;
 const currentBest=()=>Math.max(readBest(bestKey()),retroPersonalBest(history(),mode,difficulty),scope==='guest'&&mode==='classic'&&difficulty==='normal'?legacyRecord():0);
 let best=currentBest(),legacyBest=mode==='classic'&&difficulty==='normal'?0:legacyRecord(),state=restored||retroCreate(mode,difficulty,randomSeed()),phase=restored?'pause':'ready',timer,frame,epoch=0,previous=null,startedAt=0,duration=1,lastDraw=0,startCount=3,gesture=null,recorded=false,notice='',noticeUntil=0,lastSeq=restored?.seq||0,lastInteraction=performance.now(),drawCost=0,drawInterval=22,pauseReason=restored?'Partida recuperada':null
 root.innerHTML=`<section class="retro-screen retro-v2" data-theme="${theme}"><div class="handset retro-handset">
  <header><button id="sn-exit" aria-label="Salir de Serpiente">×</button><div><strong>SERPIENTE <i>24</i></strong><small>ARCADE DE BOLSILLO</small></div><button id="sn-records" aria-label="Ver récords de todos los modos y velocidades" title="Tus récords">🏆</button></header>
  <div class="sn-modebar"><label>Modo<select id="sn-mode">${Object.entries(snakeModes).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label><label>Velocidad<select id="sn-speed"><option value="easy">Tranquila</option><option value="normal">Normal</option><option value="turbo">Turbo</option></select></label><label>Estilo<select id="sn-theme">${Object.entries(RETRO_THEMES).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label></div>
  <div class="sn-frame"><div class="sn-lcd"><div class="sn-data"><span>PUNTOS <b id="sn-points">0</b></span><span>RÉCORD <b id="sn-best">0</b></span></div>
  <div class="sn-field"><canvas width="720" height="480" aria-label="Tablero de Serpiente retro"></canvas><div id="sn-msg" role="status"></div></div>
  <div class="sn-data sn-meta"><span id="sn-level">NIVEL 1</span><span id="sn-food">0 frutas</span><span id="sn-next">Manzana</span></div><div id="sn-alert" class="sn-alert" role="status"></div></div></div>
  <div class="sn-keys"><div class="sn-actions"><button id="sn-play">Jugar</button><button id="sn-light" aria-label="Cambiar luz de pantalla">☀ / ☾</button></div><div class="sn-dpad">${['▲','▶','▼','◀'].map((x,i)=>`<button data-dir="${i}" aria-label="${dirNames[i]}">${x}</button>`).join('')}</div></div>
  <div class="sn-extra"><button id="sn-two">Duelo local</button><button id="sn-net">En línea</button><button id="sn-new">Nueva partida</button><button data-dare="snake">Compartir</button></div><p class="sn-legend">Desliza o usa la cruceta · PC: WASD / flechas · espacio: pausa</p></div></section>`
 const $=q=>root.querySelector(q),cv=$('canvas'),renderer=retroRenderer(cv),toggle=$('#sn-play'),events=new AbortController()
 const on=(el,key,f)=>el.addEventListener(key,f,{signal:events.signal})
 $('#sn-mode').value=mode;$('#sn-speed').value=difficulty;$('#sn-theme').value=theme
 const active=()=>phase==='count'||phase==='play'
 const elapsed=()=>Math.max(0,performance.now()-startedAt)
 function saveSession(){if(!state.over&&state.steps>0)storage.set(sessionKey(),state)}
 function clearSession(){storage.remove(sessionKey())}
 function showRecords(){
  if(active())pause()
  const byMode=retroBestTable(history()),modes=Object.keys(snakeModes),speeds=['easy','normal','turbo'],labels={easy:'Tranquila',normal:'Normal',turbo:'Turbo'};
  const score=(m,d)=>Math.max(readBest(bestKey(m,d)),byMode[m+':'+d]||0,scope==='guest'&&m==='classic'&&d==='normal'?readBest('sn-best'):0);
  const table='<div class="sn-record-table" role="table" aria-label="Récords por modalidad y velocidad"><div role="row" class="sn-record-row header"><b role="columnheader">Modo</b>'+speeds.map(d=>'<b role="columnheader">'+labels[d]+'</b>').join('')+'</div>'+modes.map(m=>'<div role="row" class="sn-record-row"><b role="rowheader">'+snakeModes[m]+'</b>'+speeds.map(d=>'<span role="cell" '+(m===mode&&d===difficulty?'class="selected"':'')+'>'+score(m,d).toLocaleString('es-CL')+'</span>').join('')+'</div>').join('')+'</div>';
  modal('Tus récords de Serpiente',table+'<p class="hint">Cada modalidad y velocidad tiene su propia marca. Las partidas sincronizadas recuperan el récord de tu perfil. Las marcas de una partida sin conducción no se guardan.</p>');
 }
 function confirmTransition(title,body,action,{save=false}={}){
   if(active())pause()
   if(state.steps===0||phase==='done'||phase==='ready'){if(!save)clearSession();action();return}
   const d=modal(title,`<p class="muted">${body}</p><div class="dialog-actions"><button type="button" class="btn btn-primary" id="sn-confirm">${save?'Guardar y salir':'Confirmar'}</button><button type="button" class="btn btn-outline" id="sn-cancel">Cancelar</button></div>${save?'<button type="button" class="btn btn-text full" id="sn-discard">Salir sin guardar</button>':''}`);
   d.querySelector('#sn-cancel').onclick=()=>d.close();
   d.querySelector('#sn-confirm').onclick=()=>{if(save)saveSession();else clearSession();d.close();action()}
   if(save)d.querySelector('#sn-discard').onclick=()=>{clearSession();d.close();action()}
 }
 function draw(fraction=1){
  const start=performance.now();renderer.draw(state,{theme,light,previous,fraction,reduced});
  const cost=performance.now()-start;drawCost=drawCost?drawCost*.86+cost*.14:cost;
  const floor=state.body.length>200?42:state.body.length>100?32:22;
  drawInterval=drawCost>15?Math.max(floor,45):drawCost>9?Math.max(floor,33):floor;
 }
 function animation(t){
  if(phase!=='play'||reduced)return;
  if(t-lastDraw>=drawInterval){lastDraw=t;draw(Math.min(1,elapsed()/duration))}
  frame=requestAnimationFrame(animation)
 }
 function stop(){epoch++;clearTimeout(timer);cancelAnimationFrame(frame);frame=null}
 function syncUI(){
  $('.retro-v2').dataset.theme=theme;$('.sn-lcd').classList.toggle('light',light&&theme==='lcd');
  $('#sn-points').textContent=state.points;$('#sn-best').textContent=best;
  $('#sn-points').dataset.ahead=String(state.points>best&&retroParticipated(state)&&phase!=='done');
  for(const b of root.querySelectorAll('[data-dir]')){const d=+b.dataset.dir,current=d===state.dir;b.dataset.current=String(current);b.dataset.queued=String(state.queue.includes(d));b.setAttribute('aria-pressed',String(current))}
  $('.retro-v2').dataset.motion=reduced?'reduced':'smooth';$('.retro-v2').dataset.end=state.over?(state.won?'win':'crash'):'';

  const previousBest=legacyBest;$('#sn-best').title=previousBest?'Récord anterior: '+previousBest:'Récord de este modo y velocidad';
  $('#sn-level').textContent='NIVEL '+Math.min(12,1+Math.floor(state.eaten/4))+(state.slow>0?' ❄':'');$('#sn-level').title=state.slow>0?'Hielo: '+state.slow+' pasos de velocidad reducida':'La velocidad sube cada cuatro frutas';$('#sn-food').textContent=state.eaten+(state.eaten===1?' fruta':' frutas');
  $('#sn-next').textContent=state.food?RETRO_FRUITS[state.food.kind].name:state.won?'Completo':'—';$('#sn-next').dataset.kind=state.food?.kind||'';$('#sn-next').setAttribute('aria-label',state.food?'Fruta actual: '+RETRO_FRUITS[state.food.kind].name+', '+(5-state.eaten%5)+' hasta una dorada':'Sin fruta');
  const msg=$('#sn-msg'),message=phase==='count'?String(startCount):phase==='pause'?(pauseReason||'En pausa'):phase==='done'?(state.won?'¡Tablero lleno!':retroParticipated(state)?'Fin · '+state.points+' pts':'Sin conducción'):phase==='ready'?(mode==='wrap'?'Cruza los bordes':mode==='maze'?'Esquiva los muros':'Come la manzana'):'';
  msg.hidden=!message;if(msg.textContent!==message)msg.textContent=message;
  const now=performance.now(),reason=({edge:'Borde',wall:'Muro',body:'Cuerpo',full:'Tablero completo'})[state.reason]||'',alert=phase==='done'?!retroParticipated(state)?'Sin XP ni récord · conduce para guardar':reason+' · combo máximo '+state.bestCombo:phase==='pause'?(pauseReason==='Pausa por inactividad'?'Sin movimiento · toca Seguir':'Pulsa Seguir para continuar'):state.warning.length?'⚠ Muros nuevos en '+Math.max(0,state.wallAt-state.steps)+' pasos':noticeUntil>now?notice:state.slow>0?'❄ Velocidad reducida':state.points>best&&retroParticipated(state)?'¡Vas superando tu récord!':phase==='ready'?(previousBest?'Anterior '+previousBest+' · ':'')+'Dorada cada 5 frutas':'';
  const box=$('#sn-alert');if(box.textContent!==alert)box.textContent=alert;
  toggle.textContent=phase==='done'?'Reintentar':active()?'Pausa':phase==='pause'?'Seguir':'Jugar';
  $('#sn-mode').disabled=!['ready','done'].includes(phase);$('#sn-speed').disabled=!['ready','done'].includes(phase);for(const id of ['#sn-new','#sn-two','#sn-net'])$(id).disabled=active();
  $('#sn-light').disabled=theme!=='lcd';$('#sn-light').setAttribute('aria-pressed',String(light&&theme==='lcd'));$('.retro-v2').dataset.phase=phase;
 }
 function finish(){
  stop();clearSession();phase='done';previous=null;draw();
  if(retroParticipated(state)&&!recorded){recorded=true;const stats=retroStats(state);record(state.points,state.eaten,snakeModes[mode]+' · '+state.eaten+(state.eaten===1?' fruta':' frutas'),'solo',state.won?true:null,stats);if(state.points>best){best=state.points;storage.set(bestKey(),best)}}
  Audio.sfx(state.won?'win':'retro-crash');syncUI();
 }
 function step(mark){
  if(mark!==epoch||phase!=='play')return
  startedAt=performance.now();if(startedAt-lastInteraction>30000){pause('Pausa por inactividad');return}previous=[...state.body];retroStep(state);duration=retroDelay(state);
  for(const e of state.events){if(e.seq<=lastSeq)continue;lastSeq=e.seq;if(e.kind==='fruit'){notice=(e.fruit==='gold'?'Dorada · ':e.fruit==='ice'?'Hielo · ':e.fruit==='star'?'Estrella · ':'')+'+'+e.gain+' pts'+(e.combo>2?' · Combo ×'+e.combo:'');noticeUntil=startedAt+1450;Audio.sfx(({gold:'retro-gold',star:'retro-star',ice:'retro-ice',apple:'retro-fruit'})[e.fruit])}else if(e.kind==='warning')Audio.sfx('retro-warning');else if(e.kind==='wall'){notice='Muros +'+e.cells.length+' · cuidado';noticeUntil=startedAt+1450;Audio.sfx('retro-wall')}else if(e.kind==='wall-cancel'){notice='Aviso cancelado · ruta segura';noticeUntil=startedAt+1000}else if(e.kind==='wrap')Audio.sfx('retro-wrap');else if(e.kind==='level'){notice='Nivel '+e.level+' · '+notice;Audio.sfx('retro-level')}else if(e.kind==='combo'){notice='¡Combo '+e.combo+'! · '+notice;Audio.sfx('retro-combo')}}
  if(state.over){finish();return}
  if(state.steps%16===0)saveSession();syncUI();if(reduced)draw();timer=setTimeout(()=>step(mark),Math.max(0,duration-elapsed()))
 }
 function reset(){stop();clearSession();pauseReason=null;state=retroCreate(mode,difficulty,randomSeed());best=currentBest();legacyBest=mode==='classic'&&difficulty==='normal'?0:legacyRecord();phase='ready';previous=null;recorded=false;notice='';noticeUntil=0;lastSeq=0;syncUI();draw()}
 function pause(reason='En pausa'){if(!active())return;stop();phase='pause';pauseReason=reason;previous=null;saveSession();draw();syncUI()}
 function play(){
  if(active()){pause();return}if(phase==='done')reset();best=Math.max(best,currentBest());
  phase='count';pauseReason=null;lastInteraction=performance.now();startCount=3;stop();const mark=epoch;
  function count(){
   if(mark!==epoch||phase!=='count')return;
   if(startCount>0){syncUI();draw();Audio.sfx('count');timer=setTimeout(()=>{startCount--;count()},900)}
   else{phase='play';previous=null;startedAt=performance.now();duration=retroDelay(state);syncUI();draw();Audio.sfx('go');if(!reduced)frame=requestAnimationFrame(animation);timer=setTimeout(()=>step(mark),duration)}
  }
  count()
 }
 function direct(d){if(phase==='done'||phase==='pause')return;if(phase==='ready')play();if(retroTurn(state,d)){lastInteraction=performance.now();Audio.sfx('retro-turn');syncUI()}}
 $('#sn-mode').onchange=e=>{mode=retroMode(e.target.value);storage.set('sn-mode',mode);reset()}
 $('#sn-speed').onchange=e=>{difficulty=retroSpeed(e.target.value);storage.set('sn-speed',difficulty);reset()}
 $('#sn-theme').onchange=e=>{theme=retroTheme(e.target.value);storage.set('sn-theme-v2',theme);syncUI();draw()}
 $('#sn-records').onclick=showRecords;$('#sn-light').onclick=()=>{light=!light;storage.set('sn-light',light);syncUI();draw()}
 $('#sn-net').onclick=()=>{if(!active()){saveSession();stop();online?.(mode,difficulty)}}
 $('#sn-two').onclick=()=>{if(!active()){saveSession();stop();duel(mode,difficulty)}}
 $('#sn-exit').onclick=()=>confirmTransition('¿Salir de Serpiente?','Puedes guardar la partida para seguir en este mismo teléfono.',()=>{stop();exit()},{save:true})
 $('#sn-new').onclick=()=>{if(!active())confirmTransition('¿Nueva partida?','La partida pausada se reiniciará sin registrar puntos.',reset)}
 $('[data-dare=snake]').onclick=()=>{if(active())pause()}
 toggle.onclick=play
 for(const b of root.querySelectorAll('[data-dir]')){b.onpointerdown=e=>{e.preventDefault();direct(+b.dataset.dir)};b.onclick=e=>{if(!e.detail)direct(+b.dataset.dir)}}
 cv.onpointerdown=e=>{if(gesture)return;try{cv.setPointerCapture(e.pointerId)}catch{}gesture={id:e.pointerId,x:e.clientX,y:e.clientY}}
 cv.onpointermove=e=>{if(!gesture||gesture.id!==e.pointerId)return;const x=e.clientX-gesture.x,y=e.clientY-gesture.y;if(Math.max(Math.abs(x),Math.abs(y))>=14){direct(Math.abs(x)>Math.abs(y)?x>0?1:3:y>0?2:0);gesture={id:e.pointerId,x:e.clientX,y:e.clientY}}}
 cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=e=>{if(gesture?.id===e.pointerId)gesture=null}
 on(document,'keydown',e=>{
  if(['SELECT','INPUT','TEXTAREA'].includes(e.target?.tagName)||document.querySelector('dialog[open]')||e.repeat||e.metaKey||e.ctrlKey)return
  const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','KeyW','KeyD','KeyS','KeyA'].indexOf(e.code);if(d>=0){e.preventDefault();direct(d%4)}
  else if(e.code==='KeyP'||e.code==='Space'&&e.target?.tagName!=='BUTTON'){e.preventDefault();play()}
 })
 on(document,'visibilitychange',()=>{if(document.hidden)pause();else{best=Math.max(best,currentBest());syncUI()}});on(window,'pagehide',saveSession);on(window,'blur',()=>{gesture=null;pause()})
 on(window,'gamequiz:profile-changed',e=>{
  const next=retroProfileScope(profileScope()),transition=retroProfileTransition(scope,next,e.detail?.reason);if(transition==='same')return;
  const oldSession=sessionKey();
  if(transition==='adopt'){
   const verified=Math.max(readBest(bestKey()),retroPersonalBest(history(),mode,difficulty));scope=next;storage.remove(oldSession);if(verified>0)storage.set(bestKey(),verified);saveSession();best=Math.max(verified,currentBest());legacyBest=0;syncUI();return
  }
  // A different restored/login profile never inherits another player's
  // unsaved board or local high score. Keep the previous snapshot isolated.
  if(active())pause();else saveSession();stop();exit()
 })
 syncUI();draw()
 return {destroy(){if(active())saveSession();stop();events.abort();gesture=null}}
}
