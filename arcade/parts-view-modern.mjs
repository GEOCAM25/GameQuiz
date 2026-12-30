import {PARTS_LESSONS,PARTS_STEPS,PARTS_ALBUM_LIMIT,partsDraft,partsAlbum,partsAlbumMerge,partsStats,partsValidLayer} from './parts-core.mjs'
import {partsIcon} from './parts-icons.mjs'
import {partsCanvas,partsEditorHTML,partsEditor} from './parts-editor.mjs'
import {partsPaint,partsVisible,partsCompose,partsReplay,partsPNG,partsDownload} from './parts-art.mjs'
import {storage,esc,toast,modal} from './ui.mjs'
import {Audio} from './audio.mjs'
const scopeValue=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v)?v.toLowerCase():'guest'
const makeId=()=>{try{return crypto.randomUUID()}catch{return 'obra-'+Date.now()+'-'+Math.random().toString(36).slice(2,10)}}
const blank=()=>Array.from({length:PARTS_STEPS},()=>[])
export function partsModernView(root,{exit,record,reduced=false,profileScope=()=> 'guest'}){
 let scope=scopeValue(profileScope()),lesson=-1,index=0,layers=blank(),workId=null,editor=null,stopReplay=null,screen='menu',recorded=false,dead=false,migratingLegacy=false,pageEpoch=0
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
 function teardown(){if(editor){const old=editor;editor=null;old.destroy()}stopReplay?.();stopReplay=null}
 function page(html,next){teardown();pageEpoch++;screen=next;root.innerHTML=`<section class="art-screen parts-v2" data-screen="${next}"><div class="parts-desk"><header class="parts-head"><button data-out aria-label="Salir del dibujo">×</button><div><b>Dibujo sorpresa</b><small>ESTUDIO DE IMAGINACIÓN</small></div>${next==='step'?'<button data-focus aria-label="Ampliar lienzo" aria-pressed="false">⛶</button>':'<button data-menu aria-label="Volver a los modelos">⌂</button>'}</header>${html}</div></section>`;const leave=()=>{if(screen==='step'){editor?.finish();saveDraft()}exit()};$('[data-out]').onclick=leave;
  if($('[data-menu]'))$('[data-menu]').onclick=()=>menu();
  if($('[data-focus]'))$('[data-focus]').onclick=()=>{const on=$('.parts-v2').classList.toggle('parts-focus');$('[data-focus]').setAttribute('aria-pressed',String(on));$('[data-focus]').setAttribute('aria-label',on?'Volver a las herramientas':'Ampliar lienzo');$('[data-focus]').textContent=on?'↔':'⛶';$('.parts-head b').textContent=on?PARTS_LESSONS[lesson].steps[index][0]+' · '+(index+1)+'/7':'Dibujo sorpresa'}}
 function menu(){
  if(screen==='step'){editor?.finish();saveDraft()}
  lesson=-1;index=0;layers=blank();workId=null;recorded=false;migratingLegacy=false;const items=savedAlbum()
  page(`<div class="parts-welcome"><div><h1>¿Qué dibujamos?</h1><p>Siete partes separadas, una sola sorpresa. Los dibujos anteriores se ocultan para que uses tu imaginación.</p></div><button id="parts-random" class="parts-primary">Sorpréndeme</button></div><div class="parts-library"><strong>12 dibujos</strong><button id="parts-album">Mis obras · ${items.length}</button></div><div class="parts-lessons">${PARTS_LESSONS.map((l,i)=>{const saved=getDraft(i),old=!saved&&scope!=='guest'&&partsDraft(storage.get(legacyKey(i),null),i);return'<button data-lesson="'+i+'"><span class="parts-icon" aria-hidden="true">'+partsIcon(i)+'</span><b>'+l.name+'</b><small>'+(saved?(saved.complete?'Obra pendiente de guardar':'Continuar '+(saved.index+1)+'/7'):old?'Borrador anterior':'7 partes')+'</small></button>'}).join('')}</div>`, 'menu')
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
  page(`<div class="parts-step"><span>${l.icon} ${l.name} · Paso ${index+1}/7</span><progress aria-label="Partes preparadas" max="7" value="${index}"></progress><div class="parts-step-dots">${l.steps.map((_,i)=>'<i class="'+(i<index?'done':i===index?'active':'')+'"></i>').join('')}</div></div><div class="parts-instruction"><h1>${part[0]}</h1><p>${part[1]}</p><small>Solo ves esta parte. Las anteriores están guardadas.</small></div><div class="parts-edit">${partsEditorHTML()}</div><div class="parts-step-actions"><button id="parts-back">Atrás</button><button id="parts-next" class="parts-primary" disabled>${index===6?'Revelar dibujo':'Siguiente'}</button></div><div id="parts-draft" role="status"></div>`,'step')
  editor=partsEditor($('.parts-edit'),layers[index],(lines,meta)=>{if(screen!=='step')return;layers[index]=lines;$('#parts-next').disabled=meta.active||!meta.visible||!partsValidLayer(lines);$('#parts-back').disabled=meta.active;if(!meta.active){const saved=saveDraft();$('#parts-draft').textContent=!meta.visible&&lines.length?'Lienzo vacío · dibuja un trazo visible':lines.length?(saved?'Borrador guardado en este dispositivo':'El borrador no pudo guardarse'):'Dibuja al menos un trazo visible'}})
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
  page(`<div class="parts-welcome"><div><h1>Mis obras</h1><p>Hasta ${PARTS_ALBUM_LIMIT} obras en este dispositivo, solo para este perfil. No se borran automáticamente; puedes descargar y eliminar copias cuando quieras.</p></div><button id="parts-new-home">Nuevo dibujo</button></div><div class="parts-album">${items.length?items.map((a,i)=>`<article><canvas width="200" height="200" aria-label="Vista previa de ${esc(PARTS_LESSONS[a.lesson].name)}"></canvas><b>${esc(PARTS_LESSONS[a.lesson].name)}</b><small>${new Date(a.date).toLocaleDateString('es-CL')}</small><button data-work="${i}">Abrir</button></article>`).join(''):'<p>Aquí aparecerán tus dibujos completos.</p>'}</div>`,'album')
  $('#parts-new-home').onclick=menu;root.querySelectorAll('.parts-album canvas').forEach((c,i)=>partsCompose(c,items[i].layers,{background:'#fff'}));root.querySelectorAll('[data-work]').forEach(b=>b.onclick=()=>result(items[+b.dataset.work],true,false))
 }
 function result(work,stored,newCompletion,pending=false){
  const l=PARTS_LESSONS[work.lesson];lesson=-1;index=0;layers=blank();let busy=false,finished=false
  page(`<div class="parts-welcome"><div><h1>${newCompletion?'¡Tu obra completa!':l.name}</h1><p>${l.icon} ${l.name} · 7 partes reunidas. ${stored?'Guardada en Mis obras.':(pending?'Tu obra está pendiente de guardar. Puedes descargarla o liberar espacio en Mis obras.':'No se pudo conservar una copia local. Descarga tu PNG antes de salir.')}</p></div></div><div class="parts-result-board"><canvas class="parts-final" width="640" height="640" aria-label="Dibujo completo"></canvas></div><div id="parts-reveal-status" role="status"></div><div class="parts-result-buttons"><button id="parts-replay">Repetir montaje</button><button id="parts-skip">Ver dibujo completo</button><button id="parts-save">Guardar PNG</button><button id="parts-share">Compartir dibujo</button><button id="parts-transparent">PNG transparente</button><button data-dare="partes">Compartir juego</button>${stored?'<button id="parts-delete">Eliminar de Mis obras</button>':pending?'<button id="parts-retry-save">Guardar en Mis obras</button><button id="parts-discard">Descartar copia pendiente</button>':''}</div><button id="parts-another" class="parts-primary">Otro dibujo</button>`,'result')
  const resultEpoch=pageEpoch,owner=scope,current=()=>!dead&&pageEpoch===resultEpoch&&scope===owner,canvas=$('.parts-final'),buttons=['#parts-save','#parts-share','#parts-transparent'];
  function enable(value){finished=value;for(const q of buttons)$(q).disabled=!value||busy;$('#parts-skip').disabled=false;$('#parts-skip').textContent=value?'Ampliar dibujo':'Ver dibujo completo';$('#parts-reveal-status').textContent=value?'Montaje terminado · 7/7':'Montando 7 partes…'}
  function complete(){enable(true)}
  function replay(){stopReplay?.();enable(false);stopReplay=partsReplay(canvas,work.layers,{duration:reduced?0:3300,onStep:(step,total)=>$('#parts-reveal-status').textContent='Montando '+step+'/'+total,onFinish:()=>{complete();Audio.sfx('art-reveal')}})}
  $('#parts-skip').onclick=()=>{if(!finished){stopReplay?.();partsCompose(canvas,work.layers);complete();return}const d=modal('Tu dibujo completo','<canvas id="parts-large-preview" width="960" height="960" aria-label="Vista ampliada del dibujo" style="display:block;width:min(100%,calc(90dvh - 108px));height:auto;margin:auto;background:white;border-radius:10px"></canvas>');partsCompose(d.querySelector('#parts-large-preview'),work.layers,{background:'#fff'})};$('#parts-replay').onclick=replay;
  async function exportDrawing(transparent=false,share=false){if(!finished||busy)return;busy=true;enable(true);try{const blob=await partsPNG(work.layers,{transparent}),name='GameQuiz-'+l.name.toLowerCase().replace(/[^a-záéíóúñ0-9]+/gi,'-')+(transparent?'-transparente':'')+'.png';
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
  if(newCompletion)replay();else{partsCompose(canvas,work.layers);complete()}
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
