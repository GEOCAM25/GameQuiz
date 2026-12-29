import {INVITE_TEMPLATES,INVITE_EVENTS,REVEALS,DEMO_INVITE,eventFor,invitePhrase,normalizeInvite,inviteLink,drawInvitation,pngBlob,downloadInvite,copyInvite,downloadCalendar,inviteDetails} from './invite-card.mjs';
import {esc,toast,modal} from './ui.mjs';
import {encodeQR,drawQR} from './qr-tool.mjs';

const newDraft=()=>({v:1,event:'birthday',title:'',name:'',age:'',date:'',time:'',address:'',message:'',template:'fiesta',reveal:'letter'});
const DRAFT_KEY='gamequiz-invitation-draft-v1';
function restoreDraft(){try{const stored=JSON.parse(localStorage.getItem(DRAFT_KEY));return stored?normalizeInvite(stored,{strict:false}):newDraft()}catch{return newDraft()}}
let draft=restoreDraft(),showAllTemplates=false;
function saveDraft(data){try{localStorage.setItem(DRAFT_KEY,JSON.stringify(normalizeInvite(data,{strict:false})));return true}catch{return false}}

export function renderInviteCreator(root){
 const data={...draft},initialEvent=eventFor(data.event);
 root.innerHTML=`<section class="invite-studio" aria-labelledby="invite-title"><header class="invite-studio-heading"><span class="invite-gift-icon" aria-hidden="true">💌</span><div><h2 id="invite-title">Invitaciones para cualquier ocasión</h2><p>Diseña una tarjeta hermosa para tu evento y sorprende a tus invitados con una experiencia interactiva.</p></div></header>
 <div class="inv-draft-banner"><span aria-hidden="true">📝</span><div><b>Tu espacio creativo</b><p id="inv-draft-status" role="status">El borrador se guarda solo en este dispositivo.</p></div><button type="button" id="inv-jump-preview" class="inv-gallery-toggle">Vista previa</button></div>
 <div class="invite-studio-grid"><form id="inv-form" class="inv-form">
 <div class="inv-section"><span class="inv-step">1</span><h3>¿Qué celebramos?</h3></div>
 <label class="inv-label">Tipo de evento<select class="input" name="event" aria-label="Tipo de evento">${INVITE_EVENTS.map(e=>`<option value="${e.id}" ${e.id===initialEvent.id?'selected':''}>${esc(e.name)}</option>`).join('')}</select></label>
 <label class="inv-label" id="inv-title-custom" ${initialEvent.id!=='custom'?'hidden':''}>Nombre del evento<input class="input" name="title" maxlength="50" placeholder="Ej. Inauguración de nuestra casa" value="${esc(data.title||'')}"></label>
 <label class="inv-label"><span id="inv-name-label">${esc(initialEvent.label)}</span><input class="input" name="name" maxlength="60" required placeholder="Ej. ${esc(initialEvent.example)}" value="${esc(data.name)}"></label>
 <label class="inv-label" id="inv-age-field" ${initialEvent.id!=='birthday'?'hidden':''}>Edad (opcional)<input class="input" name="age" type="number" min="1" max="125" placeholder="Ej. 25" value="${esc(data.age)}"></label>
 <div class="inv-form-pair"><label class="inv-label">Fecha<input class="input" name="date" type="date" required value="${esc(data.date)}"></label><label class="inv-label">Hora<input class="input" name="time" type="time" required value="${esc(data.time)}"></label></div>
 <label class="inv-label">Dirección o lugar<input class="input" name="address" maxlength="115" required placeholder="Ej. Av. Los Jardines 120" value="${esc(data.address)}"></label>
 <label class="inv-label">Mensaje (opcional)<textarea class="input" name="message" rows="3" maxlength="230" placeholder="¡Te espero para celebrar juntos!">${esc(data.message)}</textarea></label>
 <div class="inv-section inv-gallery-heading"><span class="inv-step">2</span><h3>Elige tu diseño</h3><button type="button" id="inv-full-gallery" class="inv-gallery-toggle" aria-pressed="${showAllTemplates}">${showAllTemplates?'Recomendadas':'Ver todas · '+INVITE_TEMPLATES.length}</button></div>
 <p class="inv-gallery-note">Toca una plantilla para personalizarla en vivo. Puedes ver el diseño completo en tamaño grande.</p>
 <div class="inv-template-grid" id="inv-templates" role="group" aria-label="Plantillas de invitación"></div>
 <button type="button" id="inv-gallery-preview" class="btn btn-outline inv-expand">Ver diseño en grande</button>
 <div class="inv-section"><span class="inv-step">3</span><h3>¿Cómo se abre la invitación?</h3></div><div class="inv-reveal-grid" role="group" aria-label="Experiencia al abrir">${REVEALS.map(r=>`<button type="button" class="inv-mode" data-reveal="${r.id}" aria-pressed="${data.reveal===r.id}"><span>${r.icon}</span><div><b>${r.name}</b><small>${r.desc}</small></div></button>`).join('')}</div>
 <p class="inv-private">La invitación no requiere cuenta. Quien tenga el enlace podrá ver los datos del evento; compártelo solo con tus invitados.</p>
 <button class="btn btn-primary full inv-create" type="submit">Crear enlace de invitación</button><button class="inv-reset" type="button" id="inv-clear">Limpiar y crear otra</button><p id="inv-error" role="alert" class="qr-error" hidden></p>
 </form>
 <aside class="inv-preview-column"><div class="inv-preview-head"><span class="inv-live-dot"></span> Vista previa en vivo <button type="button" class="inv-preview-zoom" id="inv-preview-zoom" aria-label="Ampliar vista previa">⤢ Ampliar</button></div><canvas id="inv-preview" role="img" aria-label="Vista previa de la tarjeta de invitación"></canvas><p class="inv-preview-note">La imagen incluye los detalles del evento y se puede descargar después de crearla.</p>
 <div class="inv-result" id="inv-result" hidden><h3>¡Invitación lista!</h3><p>Abre el enlace para probar la sorpresa tal como la recibirán tus invitados.</p><label class="inv-label">Enlace para compartir<input class="input" id="inv-link" readonly aria-label="Enlace para compartir"></label>
 <div class="inv-result-actions"><button class="btn btn-outline" id="inv-copy" type="button">Copiar enlace</button><button class="btn btn-primary" id="inv-share" type="button">Compartir invitación</button><a class="btn btn-outline" id="inv-open" target="_blank" rel="noopener noreferrer">Ver como invitado</a><button class="btn btn-outline" id="inv-download" type="button">Descargar PNG</button><button class="btn btn-outline inv-copy-image" id="inv-copy-image" type="button">Copiar imagen</button><button class="btn btn-outline" id="inv-copy-details" type="button">Copiar detalles</button><button class="btn btn-outline" id="inv-calendar" type="button">Guardar fecha</button><button class="btn btn-outline inv-qr-action" id="inv-qr" type="button">Crear QR de la invitación</button></div><p class="inv-ready" id="inv-feedback" role="status"></p></div></aside>
 </div></section>`;
 const q=id=>root.querySelector('#'+id),form=q('inv-form'),preview=q('inv-preview'),result=q('inv-result');
 let template=data.template,reveal=data.reveal,link='',blob=null,revision=0;
 const values=()=>({...Object.fromEntries(new FormData(form)),template,reveal,v:1});
 const render=()=>{draft=values();drawInvitation(preview,draft);q('inv-draft-status').textContent=saveDraft(draft)?'Borrador guardado en este dispositivo.':'No se pudo guardar el borrador. Mantenemos esta edición abierta.';};
 const invalidate=()=>{revision++;blob=null;link='';result.hidden=true;render();};
 const gallery=()=>{
  const event=eventFor(form.elements.event.value),ids=showAllTemplates?INVITE_TEMPLATES.map(t=>t.id):[...new Set([template,...event.templates])];
  q('inv-templates').innerHTML=ids.map(id=>{
   const t=INVITE_TEMPLATES.find(t=>t.id===id);return `<button type="button" class="inv-template" data-template="${t.id}" aria-pressed="${template===t.id}"><canvas aria-hidden="true"></canvas><span class="inv-template-caption"><strong>${esc(t.name)}</strong><small>${esc(t.detail)}</small></span><span class="inv-template-check" aria-hidden="true">✓</span></button>`
  }).join('');
  q('inv-full-gallery').textContent=showAllTemplates?'Recomendadas':'Ver todas · '+INVITE_TEMPLATES.length;q('inv-full-gallery').setAttribute('aria-pressed',String(showAllTemplates));
  q('inv-templates').querySelectorAll('[data-template]').forEach(b=>{drawInvitation(b.querySelector('canvas'),{...DEMO_INVITE,event:event.id,title:event.id==='custom'?'Nuestra fiesta':'',name:event.example,age:event.id==='birthday'?'25':'',message:'¡Te esperamos para compartir un momento inolvidable!',template:b.dataset.template},270);b.onclick=()=>{template=b.dataset.template;q('inv-templates').querySelectorAll('[data-template]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));invalidate()}});
 };
 const updateEvent=()=>{const event=eventFor(form.elements.event.value);q('inv-name-label').textContent=event.label;form.elements.name.placeholder='Ej. '+event.example;q('inv-title-custom').hidden=event.id!=='custom';form.elements.title.required=event.id==='custom';form.elements.title.disabled=event.id!=='custom';q('inv-age-field').hidden=event.id!=='birthday';form.elements.age.disabled=event.id!=='birthday';if(!event.templates.includes(template)&&!showAllTemplates)template=event.templates[0];gallery();invalidate()};
 form.addEventListener('input',e=>{if(e.target===form.elements.event)updateEvent();else invalidate()});
 q('inv-full-gallery').onclick=()=>{showAllTemplates=!showAllTemplates;gallery()};
 function enlarge(){const d=modal('Tu diseño en grande','<div class="inv-large-preview"><canvas id="inv-big-canvas" role="img" aria-label="Invitación ampliada"></canvas><p>Vista previa del diseño. Puedes cerrar y seguir editando.</p></div>');drawInvitation(d.querySelector('#inv-big-canvas'),values());}
 q('inv-preview-zoom').onclick=q('inv-gallery-preview').onclick=q('inv-jump-preview').onclick=enlarge;
 root.querySelectorAll('[data-reveal]').forEach(b=>b.onclick=()=>{reveal=b.dataset.reveal;root.querySelectorAll('[data-reveal]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));invalidate()});
 q('inv-clear').onclick=()=>{draft=newDraft();showAllTemplates=false;try{localStorage.removeItem(DRAFT_KEY)}catch{}renderInviteCreator(root);};
 form.onsubmit=async e=>{
  e.preventDefault();const error=q('inv-error');error.hidden=true;
  try{const d=normalizeInvite(values()),current=++revision;draft=d;drawInvitation(preview,d,1200);link=inviteLink(d,location.href);q('inv-link').value=link;q('inv-open').href=link;result.hidden=false;q('inv-download').disabled=q('inv-copy-image').disabled=true;q('inv-feedback').textContent='✓ Enlace creado. Preparando imagen…';const b=await pngBlob(preview);if(current!==revision||!root.contains(preview))return;blob=b;q('inv-download').disabled=q('inv-copy-image').disabled=false;q('inv-feedback').textContent='✓ Enlace e imagen listos';result.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'});}
  catch(err){error.textContent=err.message;error.hidden=false;}
 };
 q('inv-copy').onclick=async()=>{if(!link)return;if(await copyInvite(link)){q('inv-feedback').textContent='✓ Enlace copiado';}else{q('inv-link').focus();q('inv-link').select();q('inv-feedback').textContent='Selecciona y copia el enlace.'}};
 q('inv-share').onclick=async()=>{if(!link)return;try{if(navigator.share){await navigator.share({title:'¡Estás invitado '+invitePhrase(normalizeInvite(values()))+'!',text:'Abre esta invitación sorpresa 🎁',url:link});return}}catch(err){if(err.name==='AbortError')return;}q('inv-copy').click();};
 q('inv-copy-details').onclick=async()=>{if(!link)return;if(await copyInvite(inviteDetails(normalizeInvite(values()))))q('inv-feedback').textContent='✓ Detalles copiados';else{const d=modal('Detalles para copiar','<textarea class="input inv-copy-fallback" readonly aria-label="Detalles del evento"></textarea>');d.querySelector('textarea').value=inviteDetails(normalizeInvite(values()));d.querySelector('textarea').select()}};
 q('inv-calendar').onclick=()=>{if(link)downloadCalendar(values())};
 q('inv-qr').onclick=async()=>{
  if(!link)return;
  let code;try{code=encodeQR(link)}catch{q('inv-feedback').textContent='El enlace es muy largo para este QR. Comparte el enlace directamente o acorta el mensaje.';return}
  const d=modal('QR de tu invitación','<div class="inv-qr-dialog"><canvas role="img" aria-label="Código QR de la invitación"></canvas><p>Escanea con la cámara de otro celular para abrir la sorpresa. Quien tenga el QR podrá acceder a los datos.</p><button type="button" class="btn btn-primary full" id="inv-qr-download">Descargar QR (PNG)</button></div>');
  const canvas=d.querySelector('canvas');drawQR(canvas,code,'#111111','#ffffff',1024);
  d.querySelector('#inv-qr-download').onclick=async()=>{const b=await pngBlob(canvas),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='GameQuiz-QR-invitacion.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)};
 };
 q('inv-download').onclick=()=>{if(blob){downloadInvite(blob);toast('Invitación descargada')}};
 q('inv-copy-image').onclick=async()=>{if(!blob)return;try{if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw Error('clipboard');await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);q('inv-feedback').textContent='✓ Imagen copiada';}catch{downloadInvite(blob);q('inv-feedback').textContent='Tu navegador no permite copiar imágenes. Descargamos el PNG.'}};
 // Respect a previously selected custom template when returning to this tool.
 q('inv-title-custom').hidden=initialEvent.id!=='custom';form.elements.title.required=initialEvent.id==='custom';form.elements.title.disabled=initialEvent.id!=='custom';form.elements.age.disabled=initialEvent.id!=='birthday';
 gallery();render();
}
