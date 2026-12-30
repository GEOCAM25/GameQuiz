import {models} from './art-game.mjs'
import {GALLERY_RULES,galleryWireValid,galleryHasInk} from './gallery-rules.mjs'
import {galleryEditor,galleryEditorHTML} from './gallery-editor.mjs'
import {galleryPaint,galleryReplay,galleryPNG,galleryDownload} from './gallery-render.mjs'
import {Audio} from './audio.mjs'
import {storage,esc,toast} from './ui.mjs'
const ref=i=>Number.isInteger(i)&&models[i]?'<span class="model-art'+(i>=9?' trip':'')+'" style="--x:'+(i%3*50)+'%;--y:'+(Math.floor(i%9/3)*50)+'%" role="img" aria-label="'+esc(models[i])+'"></span>':''
const thumb=(label,size=240)=>'<canvas width="'+size+'" height="'+size+'" aria-label="'+esc(label)+'"></canvas>'
const timeLabel=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
export function galleryModernView(root,initial,{send,onExit,now=Date.now,reduced=false}){
 let s=initial,signature='',timer=null,editor=null,draftKey=null,voteKey=null,notes=[],selected=0,epoch=0,busy=false,dead=false,lastBeat=-1,retryAt=0,expiredLocked=false,replayStop=null,thumbObserver=null,dialog=null,modalWork=null,exportBusy=false,pauseShown=false
 const $=q=>root.querySelector(q),local=s.code==='SOLO'
 function closeDialog(){replayStop?.();replayStop=null;if(dialog?.open)dialog.close();dialog=null;modalWork=null;exportBusy=false}
 function teardown(){editor?.destroy();editor=null;thumbObserver?.disconnect();thumbObserver=null;closeDialog()}
 function page(html,phase){
  teardown();epoch++;busy=false;retryAt=0;expiredLocked=false;lastBeat=-1;pauseShown=false;
  root.innerHTML='<section class="art-screen gallery-v2" data-phase="'+phase+'"><div class="gallery-desk"><header class="gallery-head"><button id="gallery-out" aria-label="Salir del concurso">×</button><div><b>Duelo de pinceles</b><small>ESTUDIO COMPETITIVO</small></div><span id="gallery-time" aria-label="Tiempo restante">✎</span><button id="gallery-pause" aria-label="Pausar grupo" hidden>Ⅱ</button></header>'+html+'</div></section>';
  $('#gallery-out').onclick=onExit;$('#gallery-pause').onclick=()=>send({type:'pause'}).catch(e=>toast(e.message));
 }
 function setFeedback(text){const el=$('#gallery-feedback');if(el)el.textContent=text}
 function makeModal(title,content){
  closeDialog();const d=document.createElement('dialog');d.className='gallery-modal';d.innerHTML='<div class="gallery-modal-inner"><header><h2>'+esc(title)+'</h2><button data-close aria-label="Cerrar">×</button></header>'+content+'</div>';
  $('.gallery-desk').append(d);dialog=d;d.querySelector('[data-close]').onclick=()=>d.close();d.onclose=()=>{if(dialog===d){replayStop?.();replayStop=null;dialog=null;modalWork=null;exportBusy=false}d.remove()};d.showModal();return d
 }
 function openReference(){const title=models[s.gallery.model]||'Modelo';makeModal(title,ref(s.gallery.model)+'<button class="gallery-primary" data-return>Volver al lienzo</button>').querySelector('[data-return]').onclick=()=>dialog?.close()}
 function draftFor(g){return 'gq-art-'+s.code+'-'+g.roundId+'-'+s.me}
 function ballotFor(g){return 'gq-art-vote-'+s.code+'-'+g.roundId+'-'+s.me}
 function setBusy(value){busy=value;const b=$('#gallery-submit');if(b)b.disabled=value;const pick=$('.gallery-pick');if(pick)for(const el of pick.querySelectorAll('button,select'))el.disabled=value;
  if($('#gallery-random'))$('#gallery-random').disabled=value;if(editor)editor.lock(value||!!s.pause);if($('#gallery-ballot'))updateBallot(false)
 }
 async function submit(kind,data,automatic=false){
  if(busy||dead||s.pause)return false;
  const e=epoch,round=s.gallery.roundId,k=draftKey,v=voteKey;
  if(kind==='draw'&&(!galleryWireValid(data.lines)||!galleryHasInk(data.lines)))return false;
  setBusy(true);setFeedback(automatic?'Guardando automáticamente…':'Enviando…');
  const button=$('#gallery-submit');if(button)button.textContent='Enviando…';
  try{
   await send({type:'art',kind,roundId:round,...data});if(kind==='draw')Audio.sfx('gallery-submit');else if(kind==='vote')Audio.sfx('gallery-vote-confirm');
   if(s.gallery?.submitted&&kind==='draw'&&k&&!local)storage.remove(k)
   if(s.gallery?.voted&&kind==='vote'&&v&&!local)storage.remove(v)
   if(epoch===e&&!dead){setFeedback('Envío confirmado. Esperando al grupo…');setBusy(false)}
   return true
  }catch(error){
   if(epoch===e&&!dead){setBusy(false);setFeedback(automatic?'Reintentando el envío…':error?.message||'No se pudo enviar. Inténtalo otra vez.');if(button)button.textContent='Entregar dibujo';if(!automatic)toast(error?.message||'No se pudo enviar.');retryAt=now()+700}
   return false
  }
 }
 function clock(){
  const g=s.gallery;if(!g||dead)return;const el=$('#gallery-time');if(!el)return;
  const left=s.deadline?Math.max(0,Math.ceil((s.deadline-(s.pause?.at||now()))/1000)):0;
  if(el.textContent!==(s.deadline?timeLabel(left):'✎'))el.textContent=s.deadline?timeLabel(left):'✎';const full=s.phase==='art-pick'?45:s.phase==='art-draw'?g.drawSeconds:Math.max(120,g.artists*10);el.style.setProperty('--gallery-time-fill',s.deadline?Math.max(0,Math.min(100,left/Math.max(1,full)*100))+'%':'100%');
  el.classList.toggle('urgent',!!s.deadline&&left<=10&&!s.pause);if(s.pause)return
  if(s.deadline&&left<=10&&left>0&&left!==lastBeat){lastBeat=left;if(left===10||left<=3)Audio.sfx('count')}
  if(s.phase==='art-draw'&&!g.submitted&&g.eligible&&s.deadline&&left<=5&&left>0&&editor&&!busy&&now()>=retryAt){
   editor.finish();if(editor.visible()){retryAt=now()+700;submit('draw',{lines:editor.read()},true)}
  }
  if(s.deadline&&left===0&&s.phase!=='results'&&!busy&&!expiredLocked){expiredLocked=true;if(editor)editor.lock(true);setFeedback('Tiempo terminado. Esperando al servidor…')}
 }
 function syncPause(){
  const g=s.gallery,b=$('#gallery-pause');if(!b)return;
  const can=!local&&['art-draw','art-vote'].includes(s.phase)&&g.eligible&&(s.phase==='art-draw'?!g.submitted:!g.voted);
  b.hidden=!can;b.disabled=!s.canPause||busy||!!s.pause;$('.gallery-head').classList.toggle('with-pause',can);
  // The app's existing authoritative group-pause overlay owns the countdown
  // and focus. Only freeze the drawing controls and close a private preview.
  if(s.pause&&!pauseShown){pauseShown=true;editor?.lock(true);closeDialog()}
  else if(!s.pause&&pauseShown){pauseShown=false;if(editor)editor.lock(busy)}
 }
 function pickPage(g,host){
  if(!host){page('<div class="gallery-wait"><div class="gallery-symbol">🎨</div><h1>Preparando los pinceles</h1><p>El anfitrión escogerá uno de los 18 modelos. Si falta tiempo, la sala elegirá uno automáticamente.</p></div>','pick');return}
  page('<div class="gallery-welcome"><div><h1>Elige el modelo</h1><p>Todos dibujan la misma referencia. Luego votan en secreto.</p></div><button id="gallery-random" class="gallery-primary">Al azar</button></div><div class="gallery-pick"><div class="gallery-pick-options"><div role="group" aria-label="Colección"><button data-pack="0" aria-pressed="true">Fantasía</button><button data-pack="1" aria-pressed="false">De paseo</button></div>'+(local?'':'<label>Tiempo<select id="gallery-seconds"><option value="90">90 s</option><option value="180" selected>3 min</option><option value="300">5 min</option></select></label>')+'</div><div class="gallery-models"></div></div><p id="gallery-feedback" role="status"></p>','pick');
  const seconds=()=>local?0:+$('#gallery-seconds').value;
  function choosePack(n){for(const b of root.querySelectorAll('[data-pack]'))b.setAttribute('aria-pressed',String(+b.dataset.pack===n));$('.gallery-models').innerHTML=models.map((name,i)=>Math.floor(i/9)===n?'<button data-model="'+i+'" aria-label="'+esc(name)+'">'+ref(i)+'<b>'+esc(name)+'</b></button>':'').join('');for(const b of root.querySelectorAll('[data-model]'))b.onclick=()=>submit('pick',{model:+b.dataset.model,seconds:seconds()})}
  for(const b of root.querySelectorAll('[data-pack]'))b.onclick=()=>choosePack(+b.dataset.pack);$('#gallery-random').onclick=()=>submit('pick',{random:true,seconds:seconds()});choosePack(0)
 }
 function drawPage(g){
  if(!g.eligible){page('<div class="gallery-wait"><h1>Observando la ronda</h1><p>Esta vez no estás en el grupo de artistas. Podrás ver la galería cuando termine el dibujo.</p><p id="gallery-count"></p></div>','wait');return}
  if(g.submitted){page('<div class="gallery-wait"><div class="gallery-symbol">✓</div><h1>¡Dibujo entregado!</h1><p id="gallery-count"></p><p>Las obras se muestran juntas, sin nombres, cuando todos terminen o se acabe el tiempo.</p>'+ref(g.model)+'</div>','wait');return}
  draftKey=draftFor(g);const activeDraft=draftKey,saved=local?[]:storage.get(activeDraft,[]);
  page('<button class="gallery-reference" aria-label="Ampliar modelo">'+ref(g.model)+'<span><b>'+esc(models[g.model]||'Modelo')+'</b><small>Toca para ampliar<span id="gallery-draw-count"></span></small></span><span aria-hidden="true">⛶</span></button><div class="gallery-edit">'+galleryEditorHTML()+'</div><div class="gallery-submit-row"><button id="gallery-focus" aria-label="Ampliar lienzo">⛶</button><button id="gallery-submit" class="gallery-primary" disabled>Entregar dibujo</button></div><p id="gallery-feedback" role="status">'+(local?'Dibuja algo visible':'Tu borrador se guarda localmente. Envío automático últimos 5 s.')+'</p>','draw');
  $('.gallery-reference').onclick=openReference;
  $('#gallery-focus').onclick=()=>{const expanded=$('.gallery-v2').classList.toggle('gallery-focus');$('#gallery-focus').setAttribute('aria-pressed',String(expanded));$('#gallery-focus').setAttribute('aria-label',expanded?'Volver a las herramientas':'Ampliar lienzo');$('#gallery-focus').textContent=expanded?'↔':'⛶'}
  editor=galleryEditor($('.gallery-edit'),galleryWireValid(saved,true)?saved:[],(lines,meta)=>{
   const b=$('#gallery-submit');if(!b)return;b.disabled=busy||meta.active||!meta.visible||meta.locked;
   let savedOk=true;
   if(!local&&!meta.active&&!g.submitted){if(lines.length){storage.set(activeDraft,lines);savedOk=JSON.stringify(storage.get(activeDraft,null))===JSON.stringify(lines)}else storage.remove(activeDraft)}
   if(!meta.active&&!busy&&!meta.locked)setFeedback(meta.visible?(local?'Listo para entregar':savedOk?'Borrador guardado · envío automático últimos 5 s':'No se pudo guardar el borrador. Mantén esta pestaña abierta.'):'Dibuja un trazo visible')
  });
  $('#gallery-submit').onclick=()=>{editor.finish();if(editor.visible())submit('draw',{lines:editor.read()})}
 }
 function openWork(g,index,final){
  const entry=g.rank?.find(x=>x.index===index),title=final?(entry?.name||'Obra'):(index===g.own?'Tu obra':'Obra '+(index+1));
  const own=index===g.own,canExport=final&&(own||local);
  const d=makeModal(title,thumb('Vista ampliada de '+title,640)+(final?'<div class="gallery-modal-actions"><button data-replay>Ver trazos</button>'+(canExport?'<button data-png>Guardar PNG</button><button data-transparent>PNG transparente</button><button data-share>Compartir dibujo</button>':'')+'</div>':''));
  const cv=d.querySelector('canvas'),lines=g.art[index];galleryPaint(cv,lines);modalWork=index;
  if(!final)return;
  const replay=d.querySelector('[data-replay]'),exports=[...d.querySelectorAll('[data-png],[data-transparent],[data-share]')];
  replay.onclick=()=>{replayStop?.();for(const b of exports)b.disabled=true;replayStop=galleryReplay(cv,lines,{duration:reduced?0:2600,onFinish:()=>{for(const b of exports)b.disabled=false;Audio.sfx('art-reveal')}})}
  async function exportArt(transparent,share){
   if(exportBusy)return;const e=epoch,owner=dialog;exportBusy=true;for(const b of exports)b.disabled=true;
   try{const blob=await galleryPNG(lines,transparent);if(dead||epoch!==e||dialog!==owner)return;const fileName='GameQuiz-Pinceles-'+(index+1)+(transparent?'-transparente':'')+'.png';
    if(share&&typeof File==='function'&&navigator.share&&navigator.canShare?.({files:[new File([blob],fileName,{type:'image/png'})]})){try{await navigator.share({files:[new File([blob],fileName,{type:'image/png'})],title:'Duelo de pinceles'})}catch(e){if(e.name!=='AbortError')galleryDownload(blob,fileName)}}else galleryDownload(blob,fileName);Audio.sfx('art-export')
   }catch{toast('No fue posible guardar el PNG.')}finally{exportBusy=false;if(dialog===owner)for(const b of exports)b.disabled=false}
  }
  if(canExport){d.querySelector('[data-png]').onclick=()=>exportArt(false,false);d.querySelector('[data-transparent]').onclick=()=>exportArt(true,false);d.querySelector('[data-share]').onclick=()=>exportArt(false,true)}
 }
 function updateBallot(render=true){
  const g=s.gallery;if(!g)return
  const count=notes.reduce((n,x,i)=>n+Number(i!==g.own&&x>=1&&x<=5),0),total=g.art.length-1;
  if($('#gallery-ballot')){$('#gallery-vote-progress').textContent=count+'/'+total+(total===1?' obra calificada':' obras calificadas');$('#gallery-ballot').disabled=busy||count!==total;$('#gallery-ballot').textContent=busy?'Enviando…':count===total?'Enviar notas':(total-count===1?'Falta 1 nota':'Faltan '+(total-count)+' notas')}
  for(const b of root.querySelectorAll('[data-art]')){const i=+b.dataset.art;b.classList.toggle('rated',i!==g.own&&notes[i]>0);b.classList.toggle('selected',i===selected);b.setAttribute('aria-pressed',String(i===selected));b.textContent=i===g.own?'Tú':String(i+1)+(notes[i]?' ✓':'')}
  if(render)renderSelected(g)
 }
 function renderSelected(g){
  const stage=$('#gallery-vote-art');if(!stage)return;const own=selected===g.own;
  stage.innerHTML='<div class="gallery-vote-title"><b>'+(own?'Tu obra':'Obra '+(selected+1))+'</b><button data-inspect aria-label="Ampliar obra '+(selected+1)+'">⛶</button></div>'+thumb('Vista previa de obra '+(selected+1),420)+(own?'<p>No puedes votar por tu propia obra.</p>':g.voted||!g.eligible?'<p>Obra anónima</p>':'<div class="gallery-stars" role="group" aria-label="Calificación de obra '+(selected+1)+'">'+[1,2,3,4,5].map(n=>'<button data-star="'+n+'" aria-label="'+n+(n===1?' estrella':' estrellas')+'" aria-pressed="'+(notes[selected]===n)+'">★<small>'+n+'</small></button>').join('')+'</div>');
  galleryPaint(stage.querySelector('canvas'),g.art[selected]);stage.querySelector('[data-inspect]').onclick=()=>openWork(g,selected,false)
  for(const b of stage.querySelectorAll('[data-star]'))b.onclick=()=>{
   if(busy||s.pause)return;notes[selected]=+b.dataset.star;if(!local){storage.set(voteKey,notes);if(JSON.stringify(storage.get(voteKey,null))!==JSON.stringify(notes))setFeedback('No se pudo guardar la nota localmente. Envía antes de cerrar.')}
   for(const m of stage.querySelectorAll('[data-star]'))m.setAttribute('aria-pressed',String(m===b));Audio.sfx('gallery-rate');updateBallot(false)
  }
  $('#gallery-prev').disabled=selected===0;$('#gallery-next').disabled=selected===g.art.length-1;$('#gallery-position').textContent=(selected+1)+'/'+g.art.length
 }
 function votePage(g){
  if(!g.art.length){page('<div class="gallery-wait"><h1>Sin obras</h1><p>Esperando al grupo.</p></div>','wait');return}
  voteKey=ballotFor(g);const stored=!local?storage.get(voteKey,[]):[],cached=Array.isArray(stored)?stored:[];notes=g.art.map((_,i)=>i===g.own?0:Number.isInteger(cached[i])&&cached[i]>=1&&cached[i]<=5?cached[i]:0);
  selected=Math.max(0,g.art.findIndex((_,i)=>i!==g.own&&!notes[i]));if(g.voted||!g.eligible)selected=0;
  page('<div class="gallery-welcome"><div><h1>'+(g.voted?'¡Voto registrado!':g.eligible?'Galería de obras':'Galería anónima')+'</h1><p>'+(g.voted?'Las notas se revelarán al final.':g.eligible?'Califica cada obra ajena del 1 al 5. Puedes cambiar una nota antes de enviar.':'Solo votan quienes entregaron un dibujo.')+'</p></div></div><div class="gallery-vote-layout"><div id="gallery-vote-art"></div><div class="gallery-vote-controls"><div class="gallery-vote-arrows"><button id="gallery-prev" aria-label="Obra anterior">‹</button><span id="gallery-position"></span><button id="gallery-next" aria-label="Obra siguiente">›</button></div><div class="gallery-vote-nav" role="group" aria-label="Elegir obra">'+g.art.map((_,i)=>'<button data-art="'+i+'" aria-label="'+(i===g.own?'Tu obra':'Obra '+(i+1))+'">'+(i===g.own?'Tú':i+1)+'</button>').join('')+'</div>'+(g.voted||!g.eligible?'<p id="gallery-count"></p>':'<p id="gallery-vote-progress" role="status"></p><button id="gallery-ballot" class="gallery-primary" disabled>Enviar notas</button>')+'<p id="gallery-feedback" role="status"></p></div></div>','vote');
  $('#gallery-prev').onclick=()=>{if(selected>0){selected--;renderSelected(g);updateBallot(false)}};$('#gallery-next').onclick=()=>{if(selected<g.art.length-1){selected++;renderSelected(g);updateBallot(false)}}
  for(const b of root.querySelectorAll('[data-art]'))b.onclick=()=>{selected=+b.dataset.art;renderSelected(g);updateBallot(false)}
  if($('#gallery-ballot'))$('#gallery-ballot').onclick=()=>submit('vote',{notes:notes.slice()})
  renderSelected(g);updateBallot(false)
 }
 function resultPage(g,host){
  const own=g.rank.find(r=>r.index===g.own),leftover=!local&&!g.submitted?storage.get(draftFor(g),null):null,canSaveDraft=galleryHasInk(leftover),contest=g.outcome==='voted',winners=g.rank.filter(r=>g.winners.includes(r.id)).map(r=>r.name),title=contest?winners.length===1?'🏆 Ganó '+winners[0]:'🏆 Empate · '+(winners.length>3?winners.length+' artistas':winners.join(' y ')):'Ronda cerrada';
  page('<div class="gallery-welcome"><div><h1>'+esc(title)+'</h1><p>'+(contest?'Notas anónimas reveladas · '+g.ballots+'/'+g.artists+' artistas votaron.':g.outcome==='insufficient-drawings'?'No hubo dos dibujos completos.':'Faltaron votos suficientes para declarar ganador. No se asignan puntos.')+'</p>'+(contest&&own?'<small class="gallery-own-score">Tu obra · '+own.mean.toFixed(2).replace('.',',')+'/5 · '+Math.round(own.mean*200).toLocaleString('es-CL')+' pts del concurso</small>':'')+'</div></div><div class="gallery-results">'+g.rank.map(r=>'<article class="'+(g.winners.includes(r.id)?'winner':'')+'"><button data-result="'+r.index+'" aria-label="Ampliar obra de '+esc(r.name)+'">'+thumb('Obra de '+r.name,220)+'</button><b>'+esc(r.name)+(r.index===g.own?' · Tú':'')+'</b><strong>'+(r.count?r.mean.toFixed(2).replace('.',',')+' / 5':'Sin notas')+'</strong><small>'+r.count+' '+(r.count===1?'voto':'votos')+' · '+r.strokes+(r.strokes===1?' trazo':' trazos')+'</small></article>').join('')+'</div><div class="gallery-result-actions"><button data-dare="galeria">Compartir juego</button>'+(canSaveDraft?'<button id="gallery-draft-export">Guardar mi borrador</button>':'')+(host?'<button class="gallery-primary" id="gallery-rematch">Otra partida</button>'+(local?'<button id="gallery-change-players">Cambiar jugadores</button>':''):'<p>Esperando al anfitrión</p>')+'</div>','result');
  const cards=[...root.querySelectorAll('[data-result]')];
  if(cards.length>8&&typeof IntersectionObserver==='function'){const observerEpoch=epoch,observer=new IntersectionObserver(entries=>{if(dead||epoch!==observerEpoch)return;for(const entry of entries)if(entry.isIntersecting){const b=entry.target;galleryPaint(b.querySelector('canvas'),g.art[+b.dataset.result]);observer.unobserve(b)}},{rootMargin:'100px'});thumbObserver=observer}
  for(const b of cards){const i=+b.dataset.result;if(thumbObserver)thumbObserver.observe(b);else galleryPaint(b.querySelector('canvas'),g.art[i]);b.onclick=()=>openWork(g,i,true)}
  if($('#gallery-draft-export'))$('#gallery-draft-export').onclick=async()=>{const e=epoch,b=$('#gallery-draft-export');b.disabled=true;try{const png=await galleryPNG(leftover,false);if(!dead&&e===epoch)galleryDownload(png,'GameQuiz-Pinceles-borrador.png')}catch{toast('No fue posible conservar este borrador.')}finally{if(!dead&&e===epoch)b.disabled=false}};
  if($('#gallery-rematch'))$('#gallery-rematch').onclick=()=>send({type:'replay',same:true}).catch(e=>toast(e.message));if($('#gallery-change-players'))$('#gallery-change-players').onclick=()=>send({type:'replay',same:false}).catch(e=>toast(e.message))
  if(contest)Audio.sfx('gallery-award')
 }
 function update(next){
  s=next;const g=s.gallery;if(!g||dead)return;
  if(g.submitted&&!local)storage.remove(draftFor(g));if((g.voted||s.phase==='results')&&!local)storage.remove(ballotFor(g));
  const key=[g.roundId,s.phase,s.me,['art-pick','results'].includes(s.phase)?s.hostId:'',g.submitted,g.voted,g.eligible].join('/');
  if(key!==signature){signature=key;const host=s.hostId===s.me;
   if(s.phase==='art-pick')pickPage(g,host);else if(s.phase==='art-draw')drawPage(g);else if(s.phase==='art-vote')votePage(g);else if(s.phase==='results')resultPage(g,host)
   const screen=$('.gallery-v2');if(screen)screen.scrollTop=0
  }
  if(g.submitted&&!local)storage.remove(draftFor(g));if((g.voted||s.phase==='results')&&!local)storage.remove(ballotFor(g));
  syncPause();const drawCount=$('#gallery-draw-count');if(drawCount)drawCount.textContent=local?'':' · '+g.sent+'/'+g.artists+' entregados';const count=$('#gallery-count');if(count)count.textContent=(s.phase==='art-vote'?g.ballots:g.sent)+' de '+g.artists+(s.phase==='art-vote'?' votos recibidos':' dibujos entregados');clock()
 }
 update(initial);timer=setInterval(clock,250)
 return{update,destroy(){if(dead)return;dead=true;clearInterval(timer);teardown()}}
}
