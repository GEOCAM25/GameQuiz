import {Audio} from './audio.mjs'
import {dayKey} from './penalty-cup-core.mjs'
import {storage} from './ui.mjs'
import {cleanShareURL,sharePayload} from './share.mjs'
import {trainScenes,trainCases,trainDailySeed,trainDailyCase,trainTasks,validTrainAnswer,trainCorrect,normalizeTrainStats,trainProgressRow} from './train-case-core.mjs'
const asset=name=>'arcade/media/train-case-'+name+'.webp'
const sceneURL=i=>new URL(asset('scene-'+i),document.baseURI).href
const rand=()=>crypto.getRandomValues(new Uint32Array(1))[0]
const token=()=>[rand(),rand(),rand()].map(n=>n.toString(36)).join('-')
const fmt=x=>x.toLocaleString('es-CL')
const modes={reto:'Caso rápido',diario:'Caso del día',escuela:'Escuela'}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export function playTrainCase(root,ctx,classic){
 const q=s=>root.querySelector(s),owner=()=>ctx.profileScope?.()||'guest',opts={signal:ctx.signal}
 const reduced=ctx.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches
 let phase='intro',caseId=0,mode='reto',profile=owner(),day='',seed=0,tasks=[],answers=[],seen=new Set(),evidence=-1,notes=false,panelMode='evidence',selection=null,matchLeft=0,matchHistory=[],hinted=false,feedback=null,resultBest=0,dead=false,legacyAbort=null,legacyStop=null
 function wrap(body,p=phase){return '<section class="tc-game" data-train-phase="'+p+'" data-reduced="'+reduced+'" style="--tc-scene:url('+sceneURL(trainCases[caseId].scene)+')">'+body+'</section>'}
 function closeClassic(){legacyAbort?.abort();legacyStop?.();legacyAbort=null;legacyStop=null}
 function bestKey(id=caseId,m=mode){return 'train-case-best-v1:'+encodeURIComponent(profile)+':'+m+':'+(m==='diario'?(phase==='intro'?dayKey():day):id)}
 function bestScore(id=caseId,m=mode){return Math.max(0,Math.min(800,Math.floor(Number(storage.get(bestKey(id,m),0))||0)))}
 function menu(){
  closeClassic();phase='intro';profile=owner();if(mode==='diario')caseId=trainDailyCase(dayKey())
  root.innerHTML=wrap('<div class="tc-lobby p-scroll"><div class="tc-cover"><img src="'+asset('inspector')+'" alt="Inspector del tren"><div><small>ARCHIVO DEL ANDÉN</small><h1>El último tren</h1><p>Cuatro misterios por resolver</p></div></div><div class="tc-menu"><div class="tc-modes" aria-label="Modalidad">'+Object.entries(modes).map(([k,v])=>'<button data-mode="'+k+'" aria-pressed="'+(mode===k)+'">'+v+'</button>').join('')+'</div><div class="tc-cases">'+trainCases.map((c,i)=>'<button data-case="'+i+'" aria-pressed="'+(i===caseId)+'" '+(mode==='diario'?'disabled':'')+'><span>'+c.icon+'</span><div><b>'+esc(c.name)+'</b><small>'+ (bestScore(i,'reto')?'★ '+fmt(bestScore(i,'reto'))+' pts':'Sin marca')+'</small></div></button>').join('')+'</div><small>'+ (mode==='escuela'?'Aprende y vuelve a intentar sin récord.':'Mejor marca: '+fmt(bestScore())+' pts')+'</small><button class="tc-main" data-action="brief">Abrir expediente</button><div class="tc-links"><button data-action="help">Cómo jugar</button><button data-action="classic">Original</button></div></div></div>')
 }
 function help(){phase='help';root.innerHTML=wrap('<div class="tc-help p-scroll"><header class="tc-top"><button data-action="menu" aria-label="Volver">✕</button><b>Cómo investigar</b></header><h2>¡Conviértete en inspector!</h2><p>Abre las tarjetas de evidencia: verás objetos, registros y horarios. Compara lo que dicen, une parejas, ordena horas y confirma tus decisiones.</p><div class="tc-guide"><span><img src="'+asset('clock')+'" alt="">Ordena horarios</span><span><img src="'+asset('ticket')+'" alt="">Compara códigos</span><span><img src="'+asset('note')+'" alt="">Comprueba testimonios</span></div><p>Cada decisión correcta da 120 puntos; los aciertos seguidos suman 20 extra por racha. Usar una pista cuesta 40 puntos solo si aciertas. Los errores nunca restan puntos.</p><p>No todas las pistas prueban lo mismo. En estos casos ficticios evita acusar sin comprobar. El Diario usa el mismo expediente para todos y cuenta tu mejor intento. Escuela permite reintentar sin registrar puntos.</p><p><b>Teclado PC:</b> 1–4 selecciona opciones, eventos o columna izquierda; Q/W/E elige la pareja derecha. H pista, N notas, X Examinar, R Resolver. Enter confirma cuando no hay un botón enfocado.</p><button class="tc-main" data-action="menu">¡Entendido!</button></div>')}
 function brief(){phase='brief';const c=trainCases[caseId];root.innerHTML=wrap('<div class="tc-brief p-scroll"><header class="tc-top"><button data-action="menu" aria-label="Volver">✕</button><b>NUEVO EXPEDIENTE</b></header><div class="tc-portrait"><img src="'+asset('inspector')+'" alt="Inspector"><span>'+c.icon+'</span></div><div class="tc-ticket"><small>'+esc(trainScenes[c.scene])+'</small><h2>'+esc(c.name)+'</h2><p>'+esc(c.brief)+'</p><strong>5 decisiones · sin cuenta regresiva</strong></div><button class="tc-main" data-action="start">¡A investigar!</button></div>')}
 function start(){
  if(dead||ctx.paused())return;profile=owner();day=dayKey();seed=mode==='diario'?trainDailySeed(day):rand();if(mode==='diario')caseId=trainDailyCase(day);tasks=trainTasks(caseId,seed);answers=[];resetTask();Audio.sfx('train-open');renderTask()
 }
 function resetTask(){seen=new Set();evidence=-1;notes=false;panelMode='evidence';selection=null;matchLeft=0;matchHistory=[];hinted=false;feedback=null;phase='task'}
 function points(){let score=0,streak=0,correct=0;answers.forEach((r,i)=>{if(trainCorrect(tasks[i],r.answer)){correct++;streak++;score+=120+20*(streak-1)-(r.hint?40:0)}else streak=0});return {score,streak,correct}}
 function current(){return tasks[answers.length-(feedback?1:0)]}
 function renderTask(keep=false){
  const old=q('.tc-task'),scroll=keep&&old?old.scrollTop:0,t=current();if(!t){finish();return}
  const n=feedback?answers.length:answers.length+1,st=points(),isTimeline=t.kind==='timeline',isMatch=t.kind==='match'
  const cards=t.clues.map((c,i)=>'<button class="tc-evidence" data-evidence="'+i+'" aria-expanded="'+(evidence===i)+'" aria-label="Examinar '+esc(c.title)+'"><img src="'+asset(c.kind)+'" alt=""><span>'+esc(c.title)+'</span><small>'+(seen.has(i)?'✓ Visto':'Examinar')+'</small></button>').join('')
  const detail=evidence>=0?t.clues[evidence]:null
  const board='<div class="tc-evidence-group"><div class="tc-evidence-head"><small>PRUEBAS · '+seen.size+'/'+t.clues.length+' vistas</small><button data-action="notes" aria-pressed="'+notes+'" '+(!seen.size?'disabled':'')+'>'+ (notes?'Cerrar notas':'Comparar notas')+'</button></div><div class="tc-evidence-strip" aria-label="Pruebas del expediente">'+cards+'</div><div class="tc-detail" role="status">'+(notes?[...seen].map(i=>{const c=t.clues[i];return '<article><b>'+esc(c.title)+'</b><p>'+esc(c.text)+'</p></article>'}).join(''):detail?'<b>'+esc(detail.title)+'</b><p>'+esc(detail.text)+'</p>':'<p>Toca una tarjeta para examinar su contenido.</p>')+'</div></div>'
  let choice=''
  if(isTimeline){
   const s=Array.isArray(selection)?selection:[],correct=feedback?t.correct:[]
   choice='<div class="tc-timeline"><div class="tc-order" aria-label="Orden elegido">'+t.events.map((_,i)=>'<span>'+(s[i]===undefined?(i+1):esc(t.events[s[i]].time))+'</span>').join('')+'</div><div class="tc-event-list">'+t.events.map((ev,i)=>'<button data-event="'+i+'" '+(s.includes(i)||feedback?'disabled':'')+'><b>'+esc(ev.time)+'</b><span>'+esc(ev.label)+'</span>'+(s.includes(i)?'<small>✓ '+(s.indexOf(i)+1)+'</small>':'')+'</button>').join('')+'</div><div class="tc-actions"><button data-action="undo" '+(!s.length||feedback?'disabled':'')+'>Deshacer</button><button data-action="reset-order" '+(!s.length||feedback?'disabled':'')+'>Reiniciar</button></div></div>'
   if(feedback)choice+='<div class="tc-correct-order"><b>Orden correcto</b><p>'+correct.map(i=>esc(t.events[i].time)).join(' → ')+'</p></div>'
  }else if(isMatch){
   const selected=Array.isArray(selection)?selection:Array(t.left.length).fill(null)
   choice='<div class="tc-match"><p>Elige una tarjeta de la izquierda y su pareja de la derecha.</p><div class="tc-match-grid"><div aria-label="Evidencias">'+t.left.map((v,i)=>'<button data-left="'+i+'" aria-pressed="'+(matchLeft===i)+'" '+(feedback?'disabled data-correct="'+(selected[i]===t.correct[i])+'"':'')+'><b>'+esc(v)+'</b><small>'+ (selected[i]===null?'Sin unir':'🔗 '+esc(t.right[selected[i]]))+'</small></button>').join('')+'</div><div aria-label="Parejas">'+t.right.map((v,i)=>'<button data-right="'+i+'" '+(feedback?'disabled':'')+' data-linked="'+selected.includes(i)+'"><b>'+esc(v)+'</b><small>'+(selected.includes(i)?'✓ Unido':'Elegir')+'</small></button>').join('')+'</div></div><div class="tc-actions"><button data-action="undo" '+(!matchHistory.length||feedback?'disabled':'')+'>Deshacer</button><button data-action="reset-order" '+(!selected.some(x=>x!==null)||feedback?'disabled':'')+'>Reiniciar</button></div></div>'
   if(feedback)choice+='<div class="tc-correct-order"><b>Coincidencias correctas</b>'+t.left.map((v,i)=>'<p>'+esc(v)+' = '+esc(t.right[t.correct[i]])+'</p>').join('')+'</div>'
  }else{
   choice='<div class="tc-answers" aria-label="Respuestas">'+t.options.map((v,i)=>'<button data-answer="'+i+'" aria-pressed="'+(selection===i)+'" '+(feedback?'disabled data-correct="'+(i===t.correct)+'"':'')+'><span>'+String.fromCharCode(65+i)+'</span><b>'+esc(v)+'</b></button>').join('')+'</div>'
  }
  const foot=feedback?'<div class="tc-feedback" data-ok="'+feedback.ok+'" role="status"><strong>'+(feedback.ok?'¡Pista resuelta! +'+feedback.delta+' pts':'Aún falta comprobar…')+'</strong><p>'+esc(t.lesson)+'</p><div class="tc-actions">'+(mode==='escuela'&&!feedback.ok?'<button data-action="retry">Intentar otra vez</button>':'')+'<button class="tc-main" data-action="next">'+(answers.length===5?'Cerrar expediente':'Siguiente decisión')+'</button></div></div>':'<div class="tc-confirm"><div class="tc-actions"><button data-action="hint" '+(hinted?'disabled':'')+'>💡 '+(hinted?'Pista usada':'Pista')+'</button><button class="tc-main" data-action="confirm" '+(!validTrainAnswer(t,selection)?'disabled':'')+'>Confirmar</button></div>'+(hinted?'<p class="tc-hint" role="status">'+esc(t.hint)+(mode==='escuela'?'':' · −40 si aciertas')+'</p>':'')+'</div>'
  root.innerHTML=wrap('<div class="tc-task p-scroll" data-panel="'+panelMode+'"><header class="tc-top"><button data-action="menu" aria-label="Volver al menú">✕</button><b>ARCHIVO '+n+'/5</b><span>'+fmt(st.score)+' pts</span></header><div class="tc-progress" aria-label="Progreso '+Math.min(5,answers.length)+' de 5">'+Array.from({length:5},(_,i)=>'<i data-complete="'+(i<answers.length)+'"></i>').join('')+'</div><div class="tc-dossier"><small>'+esc(trainCases[caseId].name)+' · '+modes[mode]+'</small><h2>'+esc(t.title)+'</h2><p>'+esc(t.prompt)+'</p></div><div class="tc-tabs"><button data-panel-choice="evidence" aria-pressed="'+(panelMode==='evidence')+'">🔎 Examinar '+seen.size+'/'+t.clues.length+'</button><button data-panel-choice="solve" aria-pressed="'+(panelMode==='solve')+'">🧩 Resolver</button></div>'+board+choice+foot+'<div class="tc-scene-strip" aria-hidden="true"><span>ARCHIVO DEL ANDÉN</span></div></div>')
  if(keep)q('.tc-task').scrollTop=scroll
 }
 function submit(){
  const t=current();if(phase!=='task'||ctx.paused()||profile!==owner()||!validTrainAnswer(t,selection))return
  const before=points().score,ok=trainCorrect(t,selection);answers.push({answer:Array.isArray(selection)?selection.slice():selection,hint:hinted});const st=points();feedback={ok,delta:st.score-before};phase='feedback';panelMode='solve';Audio.sfx(ok?'train-correct':'train-miss');renderTask(false);{const panel=q('.tc-task'),f=q('.tc-feedback');if(panel&&f)panel.scrollTop=Math.max(0,panel.scrollTop+f.getBoundingClientRect().bottom-panel.getBoundingClientRect().bottom+6)}
 }
 function renderResult(s){
  phase='done'
  root.innerHTML=wrap('<div class="tc-final p-scroll"><img src="'+asset('inspector')+'" alt="Inspector"><small>EXPEDIENTE TERMINADO</small><h2>'+esc(trainCases[caseId].name)+'</h2><strong>'+fmt(s.points)+' pts</strong><b>'+('★'.repeat(s.medals)+'☆'.repeat(3-s.medals))+'</b><p>'+s.correct+'/5 decisiones · '+s.hints+(s.hints===1?' pista usada':' pistas usadas')+'</p><p>'+esc(s.correct===5?trainCases[caseId].ending:'Revisa las decisiones para descubrir las pruebas que faltaron.')+'</p><small>'+(mode==='escuela'?'Escuela · no registra puntos':mode==='diario'?'Cuenta el mejor intento de hoy':'Mejor marca '+fmt(resultBest)+' pts')+'</small><div class="tc-links"><button data-action="review">Revisar decisiones</button><button data-action="menu">Elegir otro caso</button></div><div class="tc-links"><button data-action="share">Compartir resultado</button><button class="tc-main" data-action="again">Investigar otra vez</button></div></div>')
 }
 function finish(){
  phase='done';const s=normalizeTrainStats({rules:1,mode:mode==='diario'?'diario':'reto',caseId,seed,day,answers});if(!s)return menu()
  resultBest=s.points
  if(mode!=='escuela'&&profile===owner()){
   const key=bestKey();resultBest=Math.max(bestScore(),s.points);storage.set(key,resultBest)
   const row=trainProgressRow(s,'train:'+token(),Date.now());if(row)try{ctx.recordResult?.(row)}catch{}
  }
  Audio.sfx('train-finish');renderResult(s)
 }
 function shareResult(){
  const s=normalizeTrainStats({rules:1,mode:mode==='diario'?'diario':'reto',caseId,seed,day,answers});if(!s)return
  const u=cleanShareURL(location.href);u.hash='pulso/casefile';sharePayload({title:'El último tren · GameQuiz',text:'🚂 '+(mode==='escuela'?'Practiqué ':'Resolví ')+trainCases[caseId].name+' con '+fmt(s.points)+' puntos y '+s.correct+'/5 decisiones. ¿Puedes superar mi marca?',url:u.href},'Compartir resultado').catch(()=>{})
 }
 function review(){phase='review';root.innerHTML=wrap('<div class="tc-review p-scroll"><header class="tc-top"><button data-action="back-result" aria-label="Volver al resultado">✕</button><b>Tu expediente</b></header>'+tasks.map((t,i)=>'<article><small>Decisión '+(i+1)+'</small><b>'+(trainCorrect(t,answers[i]?.answer)?'✓':'○')+' '+esc(t.title)+'</b><p>'+esc(t.lesson)+'</p></article>').join('')+'<button class="tc-main" data-action="menu">Otro caso</button></div>')}
 function resultAgain(){
  const s=normalizeTrainStats({rules:1,mode:mode==='diario'?'diario':'reto',caseId,seed,day,answers});if(!s)return menu();renderResult(s)
 }
 function openClassic(){phase='classic';legacyAbort=new AbortController();const inner=document.createElement('div');inner.className='tc-legacy-view';inner.dataset.trainPhase='classic';root.replaceChildren(inner);legacyStop=classic(inner,{...ctx,signal:legacyAbort.signal});const b=document.createElement('button');b.className='tc-classic-back';b.textContent='Volver a expedientes';b.onclick=menu;root.append(b)}
 root.addEventListener('click',e=>{
  if(dead||ctx.paused()||phase==='classic')return;const b=e.target.closest('button');if(!b||b.disabled)return;Audio.unlock();const d=b.dataset
  if(phase==='intro'&&d.mode){mode=d.mode;if(mode==='diario')caseId=trainDailyCase(dayKey());menu();return}
  if(phase==='intro'&&d.case!==undefined){caseId=+d.case;menu();return}
  if(['task','feedback'].includes(phase)&&d.panelChoice){panelMode=d.panelChoice;renderTask(false);return}
  if(['task','feedback'].includes(phase)&&d.evidence!==undefined){const n=+d.evidence;if(!current()?.clues[n])return;evidence=n;seen.add(n);Audio.sfx('train-clue');renderTask(true);if(e.detail===0)q('[data-evidence="'+n+'"]')?.focus({preventScroll:true});return}
  if(phase==='task'&&d.answer!==undefined){selection=+d.answer;Audio.sfx('train-select');renderTask(true);if(e.detail===0)q('[data-answer="'+selection+'"]')?.focus({preventScroll:true});return}
  if(phase==='task'&&d.event!==undefined){const n=+d.event;if(!Array.isArray(selection))selection=[];if(selection.includes(n))return;selection.push(n);Audio.sfx('train-select');renderTask(true);if(e.detail===0)q('[data-event]:not(:disabled)')?.focus({preventScroll:true});return}
  if(phase==='task'&&d.left!==undefined&&current()?.kind==='match'){matchLeft=+d.left;Audio.sfx('train-select');renderTask(true);if(e.detail===0)q('[data-left="'+matchLeft+'"]')?.focus({preventScroll:true});return}
  if(phase==='task'&&d.right!==undefined&&current()?.kind==='match'){const t=current(),n=+d.right;if(!Array.isArray(selection))selection=Array(t.left.length).fill(null);matchHistory.push(selection.slice());if(matchHistory.length>12)matchHistory.shift();const at=selection.indexOf(n);if(at>=0)selection[at]=null;selection[matchLeft]=n;const next=selection.findIndex(x=>x===null);if(next>=0)matchLeft=next;Audio.sfx('train-select');renderTask(true);if(e.detail===0)q('[data-left="'+matchLeft+'"]')?.focus({preventScroll:true});return}
  switch(d.action){
   case'menu':menu();break;case'help':help();break;case'brief':brief();break;case'start':start();break;case'classic':openClassic();break
   case'confirm':submit();break;case'hint':if(phase==='task'){hinted=true;Audio.sfx('train-hint');renderTask(true)}break
   case'notes':if(['task','feedback'].includes(phase)){notes=!notes;renderTask(true)}break
   case'undo':if(phase==='task'&&Array.isArray(selection)){if(current()?.kind==='match'){if(matchHistory.length){selection=matchHistory.pop();const i=selection.findIndex(x=>x===null);matchLeft=i>=0?i:0}}else selection.pop();renderTask(true)}break
   case'reset-order':if(phase==='task'){selection=current()?.kind==='match'?Array(current().left.length).fill(null):[];matchLeft=0;matchHistory=[];renderTask(true)}break
   case'retry':if(phase==='feedback'&&mode==='escuela'&&!feedback?.ok){answers.pop();resetTask();renderTask(false)}break
   case'next':if(phase==='feedback'){resetTask();renderTask(false)}break
   case'again':start();break;case'share':if(phase==='done')shareResult();break;case'review':if(phase==='done')review();break;case'back-result':if(phase==='review')resultAgain();break
  }
 },opts)
 window.addEventListener('keydown',e=>{
  if(dead||ctx.paused()||!['task','feedback'].includes(phase)||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return
  const key=e.key.toLowerCase(),t=current()
  let b=null;
  if(key==='enter'&&!e.target.closest?.('button'))b=q(phase==='feedback'?'[data-action=next]':'[data-action=confirm]')
  else if(key==='n'){panelMode='evidence';renderTask(false);b=q('[data-action=notes]')}
  else if(key==='h'&&phase==='task'){panelMode='solve';renderTask(false);b=q('[data-action=hint]')}
  else if(key==='r')b=q('[data-panel-choice=solve]')
  else if(key==='x')b=q('[data-panel-choice=evidence]')
  else if(phase==='task'&&/^[1-4]$/.test(key)){if(panelMode!=='solve'){panelMode='solve';renderTask(false)}const sel=t.kind==='timeline'?'event':t.kind==='match'?'left':'answer';b=q('[data-'+sel+'="'+(+key-1)+'"]')}
  else if(phase==='task'&&t?.kind==='match'&&['q','w','e'].includes(key)){if(panelMode!=='solve'){panelMode='solve';renderTask(false)}b=q('[data-right="'+['q','w','e'].indexOf(key)+'"]')}
  if(b&&!b.disabled){e.preventDefault();b.click()}
 },opts)
 window.addEventListener('gamequiz:profile-changed',()=>{if(profile!==owner())menu()},opts)
 menu();return()=>{dead=true;closeClassic()}
}
