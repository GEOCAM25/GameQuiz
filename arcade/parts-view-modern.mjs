import {PARTS_LESSONS,PARTS_STEPS,PARTS_ALBUM_LIMIT,partsDraft,partsAlbum,partsAlbumMerge,partsStats,partsValidLayer} from './parts-core.mjs'
import {partsIcon} from './parts-icons.mjs'
import {partsPieceGuide} from './parts-guide.mjs'
import {PARTS_SCENES,normalizeScene,preparePairScene,drawPairScene,animatePairScene,pairScenePNG,pairSceneVideo} from './parts-scene.mjs'
import {partsCanvas,partsEditorHTML,partsEditor} from './parts-editor.mjs'
import {partsPaint,partsVisible,partsCompose,partsReplay,partsPNG,partsDownload} from './parts-art.mjs'
import {prepareSmartParts,drawSmartParts,smartReplay,animateSmartParts,smartPartsPNG,PARTS_ACTIONS,partsVideoType,smartPartsVideo} from './parts-smart.mjs'
import {storage,esc,toast,modal} from './ui.mjs'
import {Audio} from './audio.mjs'
const scopeValue=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v)?v.toLowerCase():'guest'
const makeId=()=>{try{return crypto.randomUUID()}catch{return 'obra-'+Date.now()+'-'+Math.random().toString(36).slice(2,10)}}
const blank=()=>Array.from({length:PARTS_STEPS},()=>[])
async function shareReadyVideo(out,name){
 const ext=out.extension==='mp4'?'mp4':'webm',filename=name+'.'+ext,kind=ext==='mp4'?'video/mp4':'video/webm';
 try{if(typeof File==='function'&&navigator.share){const file=new File([out.blob],filename,{type:kind});if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:name});return}}}catch(e){if(e?.name==='AbortError')return}
 partsDownload(out.blob,filename)
}
const readyVideoLabel=out=>out?'🎞 Compartir '+out.extension.toUpperCase():'🎞 Guardar animación';

export function partsModernView(root,{exit,record,reduced=false,profileScope=()=> 'guest'}){
 const motionReduced=reduced||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 let scope=scopeValue(profileScope()),lesson=-1,index=0,layers=blank(),workId=null,editor=null,stopReplay=null,stopLife=null,stopVideo=null,stopAlbum=null,screen='menu',recorded=false,dead=false,migratingLegacy=false,pageEpoch=0,guideEnabled=storage.get('gq-parts-guide-v3',false)===true
 const controller=new AbortController(),$=s=>root.querySelector(s),draftKey=(i,owner=scope)=>'gq-parts-v2:'+owner+':'+i,albumKey=(owner=scope)=>'gq-parts-album-v2:'+owner,legacyKey=i=>'gq-steps-v1-'+i
 const savedAlbum=()=>partsAlbum(storage.get(albumKey(),[]))
 function getDraft(i){
  const modern=partsDraft(storage.get(draftKey(i),null),i);if(modern)return modern;
  return scope==='guest'?partsDraft(storage.get(legacyKey(i),null),i):null
 }
 function saveDraft(){
  if(lesson<0||screen!=='step')return false
  const key=draftKey(lesson);
  if(!layers.some(l=>l.length)){storage.remove(key);return false}
  const value={rules:2,lesson,index,workId,layers:layers.map(l=>l.slice()),date:Date.now()};storage.set(key,value);
  const check=partsDraft(storage.get(key,null),lesson),ok=!!check&&check.index===value.index&&check.workId===value.workId&&check.layers.every((l,i)=>JSON.stringify(l)===JSON.stringify(value.layers[i]));
  // An older guest draft is removed only when the new representation
  // was actually saved, preventing an old draft from returning after finish.
  if(ok&&(scope==='guest'||migratingLegacy)){storage.remove(legacyKey(lesson));migratingLegacy=false}return ok
 }
 function closeOwnedModal(){const d=document.querySelector('dialog[open]');if(d?.querySelector('#parts-large-preview,#parts-import-ok,#parts-del-ok,#parts-discard-ok'))d.close()}
 function teardown(){if(editor){const old=editor;editor=null;old.destroy()}stopReplay?.();stopReplay=null;stopLife?.();stopLife=null;stopVideo?.();stopVideo=null;stopAlbum?.();stopAlbum=null}
 function page(html,next){teardown();pageEpoch++;screen=next;root.innerHTML=`<section class="art-screen parts-v2" data-screen="${next}"><div class="parts-desk"><header class="parts-head"><button data-out aria-label="Salir del dibujo">×</button><div><b>Dibujo sorpresa</b><small>ESTUDIO DE IMAGINACIÓN</small></div>${next==='step'?'<button data-focus aria-label="Ampliar lienzo" aria-pressed="false">⛶</button>':'<button data-menu aria-label="Volver a los modelos">⌂</button>'}</header>${html}</div></section>`;const leave=()=>{if(screen==='step'){editor?.finish();saveDraft()}exit()};$('[data-out]').onclick=leave;
  if($('[data-menu]'))$('[data-menu]').onclick=()=>menu();
  if($('[data-focus]'))$('[data-focus]').onclick=()=>{const on=$('.parts-v2').classList.toggle('parts-focus');$('[data-focus]').setAttribute('aria-pressed',String(on));$('[data-focus]').setAttribute('aria-label',on?'Volver a las herramientas':'Ampliar lienzo');$('[data-focus]').textContent=on?'↔':'⛶';$('.parts-head b').textContent=on?PARTS_LESSONS[lesson].steps[index][0]+' · '+(index+1)+'/7':'Dibujo sorpresa'}}
 function menu(){
  if(screen==='step'){editor?.finish();saveDraft()}
  lesson=-1;index=0;layers=blank();workId=null;recorded=false;migratingLegacy=false;const items=savedAlbum()
  page(`<div class="parts-welcome"><div><h1>¿Qué dibujamos?</h1><p>Siete partes separadas, una sola sorpresa. Los dibujos anteriores se ocultan; al final cada parte se acomoda automáticamente y tu obra cobra vida.</p></div><button id="parts-random" class="parts-primary">Sorpréndeme</button></div><div class="parts-library"><strong>12 dibujos</strong><button id="parts-album">Mis obras · ${items.length}</button></div><div class="parts-lessons">${PARTS_LESSONS.map((l,i)=>{const saved=getDraft(i),old=!saved&&scope!=='guest'&&partsDraft(storage.get(legacyKey(i),null),i);return'<button data-lesson="'+i+'"><span class="parts-icon" aria-hidden="true">'+partsIcon(i)+'</span><b>'+l.name+'</b><small>'+(saved?(saved.complete?'Obra pendiente de guardar':'Continuar '+(saved.index+1)+'/7'):old?'Borrador anterior':'7 partes')+'</small></button>'}).join('')}</div>`, 'menu')
  for(const b of root.querySelectorAll('[data-lesson]'))b.onclick=()=>openLesson(+b.dataset.lesson)
  $('#parts-random').onclick=()=>{let v;try{v=crypto.getRandomValues(new Uint32Array(1))[0]}catch{v=Math.floor(Math.random()*2**32)}openLesson(v%PARTS_LESSONS.length)}
  $('#parts-album').onclick=album
 }
 function openLesson(i){
  const l=PARTS_LESSONS[i];if(!l)return;
  function launch(draft,adopt=false){
   const archived=draft?.workId&&savedAlbum().find(a=>a.id===draft.workId);if(archived){storage.remove(draftKey(i));result(archived,true,false);return}
   if(draft?.complete){const work={...draft.complete,lesson:i,layers:draft.layers};result(work,false,false,true);return}migratingLegacy=adopt;lesson=i;index=draft?.index||0;layers=draft?.layers||blank();workId=draft?.workId||makeId();recorded=false;step()}
  const draft=getDraft(i),old=!draft&&scope!=='guest'?partsDraft(storage.get(legacyKey(i),null),i):null;
  if(old){const d=modal('¿Recuperar borrador anterior?','<p>Hay un dibujo guardado en este dispositivo antes de separar perfiles. Puedes recuperarlo en tu perfil o empezar uno nuevo sin abrirlo.</p><div class="dialog-actions"><button type="button" id="parts-import-ok" class="btn btn-primary">Recuperar</button><button type="button" id="parts-import-new" class="btn btn-outline">Empezar nuevo</button></div>');d.querySelector('#parts-import-ok').onclick=()=>{d.close();launch(old,true)};d.querySelector('#parts-import-new').onclick=()=>{d.close();launch(null)};return}
  launch(draft)
 }
 function step(){
  const l=PARTS_LESSONS[lesson],part=l.steps[index];
  page(`<div class="parts-step"><span>${l.icon} ${l.name} · Paso ${index+1}/7</span><progress aria-label="Partes preparadas" max="7" value="${index}"></progress><div class="parts-step-dots">${l.steps.map((_,i)=>'<i class="'+(i<index?'done':i===index?'active':'')+'"></i>').join('')}</div></div><div class="parts-instruction parts-guide-instruction"><div><h1>${part[0]}</h1><p>${part[1]}</p><small>Dibuja esta pieza como quieras. Al final se ajustará a su lugar.</small></div><button id="parts-guide-toggle" aria-pressed="${guideEnabled}">✎ Guía</button></div><div class="parts-edit">${partsEditorHTML(partsPieceGuide(lesson,index))}</div><div class="parts-step-actions"><button id="parts-back">Atrás</button><button id="parts-next" class="parts-primary" disabled>${index===6?'Revelar dibujo':'Siguiente'}</button></div><div id="parts-draft" role="status"></div>`,'step')
  editor=partsEditor($('.parts-edit'),layers[index],(lines,meta)=>{if(screen!=='step')return;layers[index]=lines;$('#parts-next').disabled=meta.active||!meta.visible||!partsValidLayer(lines);$('#parts-back').disabled=meta.active;if(!meta.active){const saved=saveDraft();$('#parts-draft').textContent=!meta.visible&&lines.length?'Lienzo vacío · dibuja un trazo visible':lines.length?(saved?'Borrador guardado en este dispositivo':'El borrador no pudo guardarse'):'Dibuja al menos un trazo visible'}})
  const showGuide=()=>{const g=$('.parts-piece-guide'),b=$('#parts-guide-toggle');if(g)g.hidden=!guideEnabled;if(b){b.setAttribute('aria-pressed',String(guideEnabled));b.setAttribute('aria-label',guideEnabled?'Ocultar guía de esta parte':'Mostrar guía de esta parte')}};
  showGuide();$('#parts-guide-toggle').onclick=()=>{guideEnabled=!guideEnabled;storage.set('gq-parts-guide-v3',guideEnabled);showGuide()};
  $('#parts-back').onclick=()=>{editor?.finish();saveDraft();if(index===0)menu();else{index--;step()}}
  $('#parts-next').onclick=()=>{
   if(!editor?.visible())return;const current=editor.read();if(!partsValidLayer(current))return;layers[index]=current;saveDraft();
   Audio.sfx('art-step');if(index<6){index++;step()}else finish()
  }
 }
 function visibleLayer(l){const canvas=document.createElement('canvas');canvas.width=canvas.height=640;partsPaint(canvas,l);return partsVisible(canvas)}
 function finish(){
  if(recorded)return;
  const missing=layers.findIndex(l=>!partsValidLayer(l)||!visibleLayer(l));if(missing>=0){index=missing;step();toast('Una parte quedó vacía. Dibuja algo para revelar.');return}
  recorded=true;teardown();const work={id:workId||makeId(),date:Date.now(),lesson,layers:layers.map(l=>l.slice())};const merged=partsAlbumMerge(savedAlbum(),[work]);if(merged.ok)storage.set(albumKey(),merged.items);
  const stored=savedAlbum().some(a=>a.id===work.id);let pending=false;
  if(stored){storage.remove(draftKey(lesson));if(scope==='guest')storage.remove(legacyKey(lesson))}
  else{
   const fallback={rules:2,index:6,lesson,workId:work.id,layers:work.layers,date:work.date,complete:{id:work.id,date:work.date}};storage.set(draftKey(lesson),fallback);
   const check=getDraft(lesson);pending=check?.complete?.id===work.id&&JSON.stringify(check.layers)===JSON.stringify(work.layers);
  }
  const stats=partsStats(lesson,work.layers);record(stats.points,7,PARTS_LESSONS[lesson].name+' · 7 partes','solo',null,stats,work.id);
  result(work,stored,true,pending)
 }
 function album(){
  const items=savedAlbum();
  page(`<div class="parts-welcome"><div><h1>Mis obras</h1><p>Hasta ${PARTS_ALBUM_LIMIT} obras en este dispositivo, solo para este perfil. No se borran automáticamente; puedes descargar y eliminar copias cuando quieras.</p></div><div class="parts-album-actions"><button id="parts-new-home">Nuevo dibujo</button>${items.length>=2?'<button id="parts-pair">✨ Escena con 2 dibujos</button>':''}</div></div><div class="parts-album">${items.length?items.map((a,i)=>`<article><canvas width="200" height="200" aria-label="Vista previa de ${esc(PARTS_LESSONS[a.lesson].name)}"></canvas><b>${esc(PARTS_LESSONS[a.lesson].name)}</b><small>${new Date(a.date).toLocaleDateString('es-CL')}</small><button data-work="${i}">Abrir</button></article>`).join(''):'<p>Aquí aparecerán tus dibujos completos.</p>'}</div>`,'album')
  $('#parts-new-home').onclick=menu;if($('#parts-pair'))$('#parts-pair').onclick=()=>sceneView(items);
  const canvases=[...root.querySelectorAll('.parts-album canvas')],pending=[],seen=new Set();let previewFrame=null,observer=null,albumStopped=false;
  function nextPreview(){previewFrame=null;if(albumStopped||screen!=='album'||!pending.length)return;const c=pending.shift(),i=canvases.indexOf(c),work=items[i];if(work&&c.isConnected){let smart=null;try{smart=prepareSmartParts(work.layers,work.lesson,{size:256})}catch{}if(smart)drawSmartParts(c,smart,{background:'#fff'});else partsCompose(c,work.layers,{background:'#fff'})}if(pending.length)previewFrame=requestAnimationFrame(nextPreview)}
  function queuePreview(c){if(seen.has(c)||albumStopped)return;seen.add(c);pending.push(c);if(previewFrame==null)previewFrame=requestAnimationFrame(nextPreview)}
  if(typeof IntersectionObserver==='function'){observer=new IntersectionObserver(entries=>entries.forEach(x=>{if(x.isIntersecting){queuePreview(x.target);observer.unobserve(x.target)}}),{root:$('.parts-v2'),rootMargin:'140px 0px'});canvases.forEach(c=>observer.observe(c))}else canvases.forEach(queuePreview);
  stopAlbum=()=>{albumStopped=true;observer?.disconnect();if(previewFrame!=null)cancelAnimationFrame(previewFrame);pending.length=0};
  root.querySelectorAll('[data-work]').forEach(b=>b.onclick=()=>result(items[+b.dataset.work],true,false))
 }
 function sceneView(items){
  if(!Array.isArray(items)||items.length<2){album();return}
  lesson=-1;index=0;layers=blank();let a=0,b=1,theme=normalizeScene(storage.get('gq-parts-scene-theme','park')),active=false,scene=null,busy=false,videoBusy=false,readyVideo=null;
  const labels=items.map((w,i)=>'<option value="'+i+'">'+esc(PARTS_LESSONS[w.lesson].name)+' · '+new Date(w.date).toLocaleDateString('es-CL')+' (#'+(i+1)+')</option>').join('');
  page(`<div class="parts-welcome"><div><h1>¡Dos dibujos cobran vida!</h1><p>Une dos obras de tu galería en una escena animada. Tus dibujos originales no se modifican.</p></div><button id="parts-scene-back">Mis obras</button></div><div class="parts-scene-board"><canvas id="parts-scene-canvas" width="900" height="620" aria-label="Dos dibujos animados en una escena"></canvas></div><div class="parts-scene-selects"><label>Dibujo 1<select id="parts-scene-a">${labels}</select></label><label>Dibujo 2<select id="parts-scene-b">${labels}</select></label></div><div class="parts-scene-themes">${Object.entries(PARTS_SCENES).map(([key,pal])=>'<button data-scene-theme="'+key+'" aria-pressed="'+(theme===key)+'">'+esc(pal.name)+'</button>').join('')}</div><div class="parts-scene-controls"><button id="parts-scene-life" class="parts-primary" aria-pressed="false">▶ Dar vida</button><button id="parts-scene-save">Guardar escena PNG</button>${partsVideoType()?'<button id="parts-scene-video">🎞 Guardar animación</button>':''}</div><small id="parts-scene-status" role="status">Selecciona dos dibujos diferentes.</small>`,'scene');
  const epoch=pageEpoch,owner=scope,still=()=>!dead&&pageEpoch===epoch&&scope===owner,canvas=$('#parts-scene-canvas'),sa=$('#parts-scene-a'),sb=$('#parts-scene-b'),play=$('#parts-scene-life'),save=$('#parts-scene-save'),video=$('#parts-scene-video'),status=$('#parts-scene-status');
  sa.value='0';sb.value='1';
  function stop(){stopLife?.();stopLife=null;active=false;play.setAttribute('aria-pressed','false');play.textContent='▶ Dar vida'}
  function style(){root.querySelectorAll('[data-scene-theme]').forEach(x=>{x.setAttribute('aria-pressed',String(x.dataset.sceneTheme===theme));x.disabled=busy});sa.disabled=sb.disabled=busy;play.disabled=save.disabled=busy||!scene;if(video)video.disabled=busy||!scene;status.textContent=scene?active?'¡Tus dos dibujos están vivos!':'Escena preparada · '+PARTS_SCENES[theme].name:'Selecciona dos dibujos diferentes.'}
  function render(animate=active){stop();if(a===b){b=(a+1)%items.length;sb.value=String(b)}scene=preparePairScene([items[a],items[b]],{size:420});if(scene){drawPairScene(canvas,scene,{theme,time:null});if(animate){active=true;stopLife=animatePairScene(canvas,scene,{theme,reduced:false});play.setAttribute('aria-pressed','true');play.textContent='Ⅱ Pausar escena'}}style()}
  sa.onchange=()=>{readyVideo=null;if(video)video.textContent=readyVideoLabel(null);a=+sa.value;if(a===b){b=(a+1)%items.length;sb.value=String(b)}render()};
  sb.onchange=()=>{readyVideo=null;if(video)video.textContent=readyVideoLabel(null);b=+sb.value;if(a===b){a=(b+1)%items.length;sa.value=String(a)}render()};
  root.querySelectorAll('[data-scene-theme]').forEach(x=>x.onclick=()=>{readyVideo=null;if(video)video.textContent=readyVideoLabel(null);theme=normalizeScene(x.dataset.sceneTheme);storage.set('gq-parts-scene-theme',theme);render()});
  play.onclick=()=>{if(active){stop();drawPairScene(canvas,scene,{theme,time:null});style()}else render(true)};
  $('#parts-scene-back').onclick=album;
  save.onclick=async()=>{if(busy||!scene)return;busy=true;style();try{const blob=await pairScenePNG(scene,{theme});if(still())partsDownload(blob,'GameQuiz-escena-viva.png')}catch{if(still())toast('No se pudo guardar la escena.')}finally{busy=false;if(still())style()}};
  if(video)video.onclick=async()=>{if(busy||!scene)return;if(readyVideo){await shareReadyVideo(readyVideo,'GameQuiz-escena-animada');return}stop();drawPairScene(canvas,scene,{theme,time:null});busy=videoBusy=true;style();const abort=new AbortController(),cancel=()=>abort.abort();stopVideo=cancel;video.textContent='Grabando 0%…';
   try{const out=await pairSceneVideo([items[a],items[b]],{theme,signal:abort.signal,onProgress:p=>{if(still())video.textContent='Grabando '+p+'%…'}});if(still()){readyVideo=out;partsDownload(out.blob,'GameQuiz-escena-animada.'+out.extension);toast('Escena animada lista. También puedes compartirla.')}}
   catch(e){if(still()&&!abort.signal.aborted)toast(e.message||'No se pudo grabar.')}
   finally{if(stopVideo===cancel)stopVideo=null;busy=videoBusy=false;if(still()){video.textContent=readyVideoLabel(readyVideo);style()}}
  };
  render(!motionReduced)
 }
 function result(work,stored,newCompletion,pending=false){
  const l=PARTS_LESSONS[work.lesson];lesson=-1;index=0;layers=blank();let busy=false,finished=false,smart=true,symmetry=true,smartUnavailable=false,prepared=null,animating=false,lifeStyle='idle',videoBusy=false,readyVideo=null
  page(`<div class="parts-welcome"><div><h1>${newCompletion?'¡Tu obra completa!':l.name}</h1><p>${l.icon} ${l.name} · 7 partes reunidas. ${stored?'Guardada en Mis obras.':(pending?'Tu obra está pendiente de guardar. Puedes descargarla o liberar espacio en Mis obras.':'No se pudo conservar una copia local. Descarga tu PNG antes de salir.')}</p></div></div><div class="parts-result-board"><canvas class="parts-final" width="640" height="640" aria-label="Dibujo completo"></canvas></div><div id="parts-reveal-status" role="status"></div><div class="parts-life-tools"><button id="parts-smart" aria-pressed="true">✨ Montaje inteligente</button><button id="parts-life" aria-pressed="false">▶ Dar vida</button><button id="parts-action" aria-pressed="false">${PARTS_ACTIONS[work.lesson]}</button><button id="parts-symmetry" aria-pressed="true">↔ Simetría</button></div><small id="parts-layout-note">Tus trazos se acomodan sin reemplazar tu dibujo original.</small><div class="parts-result-buttons"><button id="parts-replay">Repetir montaje</button><button id="parts-skip">Ver dibujo completo</button><button id="parts-save">Guardar PNG</button><button id="parts-share">Compartir dibujo</button><button id="parts-transparent">PNG transparente</button>${partsVideoType()?'<button id="parts-video">🎞 Guardar animación</button>':''}<button data-dare="partes">Compartir juego</button>${stored?'<button id="parts-delete">Eliminar de Mis obras</button>':pending?'<button id="parts-retry-save">Guardar en Mis obras</button><button id="parts-discard">Descartar copia pendiente</button>':''}</div><button id="parts-another" class="parts-primary">Otro dibujo</button>`,'result')
  const resultEpoch=pageEpoch,owner=scope,current=()=>!dead&&pageEpoch===resultEpoch&&scope===owner,canvas=$('.parts-final'),buttons=['#parts-save','#parts-share','#parts-transparent'];
  function getPrepared(){if(!prepared&&!smartUnavailable){try{const width=canvas.getBoundingClientRect().width||canvas.width,density=Math.min(2,Math.max(1,globalThis.devicePixelRatio||1)),size=Math.min(canvas.width,Math.max(256,Math.round(width*density)));prepared=prepareSmartParts(work.layers,work.lesson,{size,symmetry})}catch{}if(!prepared){smartUnavailable=true;smart=false}}return prepared}
  function lifeStop(){stopLife?.();stopLife=null;animating=false}
  function paintCurrent(){if(smart){const plan=getPrepared();if(plan){drawSmartParts(canvas,plan);return}}partsCompose(canvas,work.layers)}
  function controls(){const mode=$('#parts-smart'),life=$('#parts-life'),action=$('#parts-action'),sym=$('#parts-symmetry'),note=$('#parts-layout-note');mode.setAttribute('aria-pressed',String(smart));mode.textContent=smart?'✨ Montaje inteligente':'✏ Original';life.setAttribute('aria-pressed',String(animating));life.textContent=animating?'Ⅱ Pausar vida':'▶ Dar vida';life.disabled=!smart||!finished||videoBusy;action.disabled=!smart||!finished||videoBusy;action.setAttribute('aria-pressed',String(animating&&lifeStyle==='action'));mode.disabled=videoBusy||smartUnavailable;sym.setAttribute('aria-pressed',String(symmetry));sym.textContent=symmetry?'↔ Simetría activa':'↔ Sin simetría';sym.disabled=!smart||videoBusy;const vb=$('#parts-video');if(vb)vb.disabled=!smart||!finished||videoBusy||busy;note.textContent=smartUnavailable?'Este navegador muestra el dibujo original; tus trazos siguen intactos.':smart?(prepared?.duplicates?'Piezas simétricas copiadas de tu propio trazo; puedes desactivarlas.':(prepared?.trimmed?'Las marcas diminutas alejadas no distorsionan el encuadre. Tu original se conserva.':'Tus trazos originales se ajustan a su lugar.')):'Ves exactamente los trazos y posiciones que dibujaste.'}
  function enable(value){finished=value;for(const q of buttons)$(q).disabled=!value||busy;$('#parts-skip').disabled=false;$('#parts-skip').textContent=value?'Ampliar dibujo':'Ver dibujo completo';$('#parts-reveal-status').textContent=value?(smart?'Montaje inteligente · 7/7':'Montaje original · 7/7'):'Montando 7 partes…';controls()}
  function startLife(style='idle'){if(!finished||!smart||animating||videoBusy)return;lifeStyle=style;const plan=getPrepared();if(!plan)return;animating=true;stopLife=animateSmartParts(canvas,plan,{reduced:false,style:lifeStyle});controls();$('#parts-reveal-status').textContent=lifeStyle==='action'?'¡'+PARTS_ACTIONS[work.lesson].replace(/^\S+\s/,'')+'!':'¡Tu dibujo cobra vida!'}
  function complete(auto=false){enable(true);if(auto&&!motionReduced&&smart)startLife()}
  function replay(){if(videoBusy)return;stopReplay?.();stopReplay=null;lifeStop();enable(false);const opts={duration:motionReduced?0:3300,onStep:(step,total)=>$('#parts-reveal-status').textContent='Montando '+step+'/'+total,onFinish:()=>{complete(true);Audio.sfx('art-reveal')}};stopReplay=smart&&getPrepared()?smartReplay(canvas,getPrepared(),opts):partsReplay(canvas,work.layers,opts)}
  function toggleLayout(){if(videoBusy)return;stopReplay?.();stopReplay=null;lifeStop();smart=!smart;paintCurrent();complete(false)}
  $('#parts-smart').onclick=toggleLayout;$('#parts-symmetry').onclick=()=>{stopReplay?.();stopReplay=null;lifeStop();symmetry=!symmetry;readyVideo=null;const v=$('#parts-video');if(v)v.textContent=readyVideoLabel(null);prepared=null;paintCurrent();complete(false)};
  $('#parts-life').onclick=()=>{if(videoBusy)return;if(animating){lifeStop();paintCurrent();complete(false)}else startLife()};
  $('#parts-action').onclick=()=>{if(videoBusy)return;const wasAction=animating&&lifeStyle==='action';lifeStop();paintCurrent();complete(false);if(!wasAction)startLife('action')};
  const videoButton=$('#parts-video');if(videoButton)videoButton.onclick=async()=>{
   if(videoBusy||busy||!finished||!smart)return;if(readyVideo){await shareReadyVideo(readyVideo,'GameQuiz-'+l.name.toLowerCase()+'-animado');return}lifeStop();paintCurrent();videoBusy=true;busy=true;enable(true);
   const abort=new AbortController(),cancel=()=>abort.abort();stopVideo=cancel;videoButton.textContent='Grabando 0%…';
   try{const out=await smartPartsVideo(work.layers,work.lesson,{symmetry,style:'action',signal:abort.signal,onProgress:p=>{if(current())videoButton.textContent='Grabando '+p+'%…'}});
    if(!current())return;readyVideo=out;partsDownload(out.blob,'GameQuiz-'+l.name.toLowerCase()+'-animado.'+out.extension);toast('Animación lista. También puedes compartirla.');Audio.sfx('art-export')
   }catch(e){if(current()&&!abort.signal.aborted)toast(e.message||'No se pudo guardar la animación.')}
   finally{if(stopVideo===cancel)stopVideo=null;videoBusy=false;busy=false;if(current()){videoButton.textContent=readyVideoLabel(readyVideo);complete(false)}}
  };
  $('#parts-skip').onclick=()=>{
   if(videoBusy)return;if(!finished){stopReplay?.();stopReplay=null;paintCurrent();complete(false);return}
   const wasAlive=animating,style=lifeStyle;lifeStop();paintCurrent();complete(false);
   const d=modal('Tu dibujo completo','<canvas id="parts-large-preview" width="720" height="720" aria-label="Vista ampliada del dibujo" style="display:block;width:min(100%,calc(90dvh - 158px));height:auto;margin:auto;background:white;border-radius:10px"></canvas>'+(smart?'<button class="btn btn-primary" style="display:block;margin:8px auto 0" id="parts-large-life" aria-pressed="false">▶ Dar vida</button>':''));
   const preview=d.querySelector('#parts-large-preview'),largeButton=d.querySelector('#parts-large-life');let previewLife=null,largeActive=false,plan=null;
   if(smart){plan=prepareSmartParts(work.layers,work.lesson,{size:720,symmetry});if(plan)drawSmartParts(preview,plan,{background:'#fff'});else partsCompose(preview,work.layers,{background:'#fff'})}else partsCompose(preview,work.layers,{background:'#fff'});
   const largeStop=()=>{previewLife?.();previewLife=null;largeActive=false;if(largeButton){largeButton.setAttribute('aria-pressed','false');largeButton.textContent='▶ Dar vida'}};
   const largeStart=()=>{if(!plan||!largeButton)return;largeActive=true;largeButton.setAttribute('aria-pressed','true');largeButton.textContent='Ⅱ Pausar vida';previewLife=animateSmartParts(preview,plan,{background:'#fff',style});};
   if(largeButton){largeButton.disabled=!plan;largeButton.onclick=()=>{if(largeActive){largeStop();drawSmartParts(preview,plan,{background:'#fff'})}else largeStart()};if(wasAlive&&!motionReduced)largeStart()}
   d.addEventListener('close',()=>{largeStop();if(current()&&wasAlive&&!motionReduced)startLife(style)},{once:true});
  };$('#parts-replay').onclick=replay;
  async function exportDrawing(transparent=false,share=false){if(!finished||busy)return;busy=true;enable(true);try{const blob=await (smart?smartPartsPNG(work.layers,work.lesson,{transparent,symmetry}):partsPNG(work.layers,{transparent})),name='GameQuiz-'+l.name.toLowerCase().replace(/[^a-záéíóúñ0-9]+/gi,'-')+(transparent?'-transparente':'')+'.png';
    if(!current())return;
    if(share&&typeof File==='function'&&navigator.canShare?.({files:[new File([blob],name,{type:'image/png'})]})&&navigator.share){try{await navigator.share({files:[new File([blob],name,{type:'image/png'})],title:l.name+' · Dibujo sorpresa'})}catch(e){if(e.name!=='AbortError')partsDownload(blob,name)}}
    else partsDownload(blob,name);Audio.sfx('art-export');
   }catch{toast('No fue posible guardar el dibujo. Inténtalo nuevamente.')}finally{busy=false;if(current())enable(true)}}
  $('#parts-save').onclick=()=>exportDrawing();$('#parts-transparent').onclick=()=>exportDrawing(true);$('#parts-share').onclick=()=>exportDrawing(false,true);$('#parts-another').onclick=menu;
  if($('#parts-retry-save'))$('#parts-retry-save').onclick=()=>{
   const next=partsAlbumMerge(savedAlbum(),[work]);if(!next.ok){toast('No hay espacio en Mis obras. Descarga esta obra o elimina otra.');return}
   storage.set(albumKey(),next.items);if(!savedAlbum().some(a=>a.id===work.id)){toast('No se pudo guardar la obra.');return}
   if(getDraft(work.lesson)?.complete?.id===work.id)storage.remove(draftKey(work.lesson));result(work,true,false)
  };
  if($('#parts-discard'))$('#parts-discard').onclick=()=>{const d=modal('¿Descartar la copia pendiente?','<p>Si necesitas el dibujo, descarga primero el PNG. Tu progreso no se elimina.</p><div class="dialog-actions"><button type="button" id="parts-discard-ok" class="btn btn-primary">Descartar</button><button type="button" id="parts-discard-no" class="btn btn-outline">Cancelar</button></div>');d.querySelector('#parts-discard-no').onclick=()=>d.close();d.querySelector('#parts-discard-ok').onclick=()=>{if(getDraft(work.lesson)?.complete?.id===work.id)storage.remove(draftKey(work.lesson));d.close();if(getDraft(work.lesson)?.complete?.id===work.id)toast('No se pudo descartar la copia.');else menu()}};
  if($('#parts-delete'))$('#parts-delete').onclick=()=>{const d=modal('¿Eliminar esta obra?','<p>Se elimina solo la copia de Mis obras en este dispositivo. No se elimina tu progreso.</p><div class="dialog-actions"><button type="button" id="parts-del-ok" class="btn btn-primary">Eliminar</button><button type="button" id="parts-del-no" class="btn btn-outline">Cancelar</button></div>');d.querySelector('#parts-del-no').onclick=()=>d.close();d.querySelector('#parts-del-ok').onclick=()=>{storage.set(albumKey(),savedAlbum().filter(a=>a.id!==work.id));d.close();if(savedAlbum().some(a=>a.id===work.id))toast('No se pudo eliminar la copia.');else album()}}
  if(newCompletion)replay();else{paintCurrent();complete(true)}
 }
 window.addEventListener('pagehide',()=>{editor?.finish();saveDraft()},{signal:controller.signal});
 window.addEventListener('gamequiz:profile-changed',e=>{const next=scopeValue(profileScope());if(next===scope)return;
  if(screen==='step'){editor?.finish();saveDraft()}if(scope==='guest'&&next!=='guest'&&e.detail?.reason==='create'){
   const previous=scope;for(let i=0;i<PARTS_LESSONS.length;i++){
    const modern=partsDraft(storage.get(draftKey(i,previous),null),i),legacy=!modern&&partsDraft(storage.get(legacyKey(i),null),i),d=modern||legacy;
    if(d&&!storage.get(draftKey(i,next),null)){
     storage.set(draftKey(i,next),d);const copied=partsDraft(storage.get(draftKey(i,next),null),i);
     if(copied&&copied.index===d.index&&copied.workId===d.workId&&copied.complete?.id===d.complete?.id&&JSON.stringify(copied.layers)===JSON.stringify(d.layers)){if(modern)storage.remove(draftKey(i,previous));if(legacy)storage.remove(legacyKey(i))}
    }
   }
   const works=savedAlbum();scope=next;const merged=partsAlbumMerge(savedAlbum(),works);if(merged.ok){storage.set(albumKey(),merged.items);if(works.every(w=>savedAlbum().some(a=>a.id===w.id)))storage.remove(albumKey(previous))}if(screen==='step')saveDraft();return
  }
  closeOwnedModal();exit()
 },{signal:controller.signal});
 menu();return{destroy(){if(dead)return;dead=true;closeOwnedModal();if(screen==='step'){editor?.finish();saveDraft()}teardown();controller.abort()}}
}
