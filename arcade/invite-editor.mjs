import {INVITE_TEMPLATES,REVEALS,DEMO_INVITE,normalizeInvite,inviteLink,drawInvitation,pngBlob,downloadInvite,copyInvite} from './invite-card.mjs';
import {esc,toast} from './ui.mjs';

let draft={v:1,name:'',age:'',date:'',time:'',address:'',message:'',template:'fiesta',reveal:'letter'};
export function renderInviteCreator(root){
 const data={...draft};
 root.innerHTML=`<section class="invite-studio" aria-labelledby="invite-title"><header class="invite-studio-heading"><span class="invite-gift-icon" aria-hidden="true">💌</span><div><h2 id="invite-title">Invitaciones de cumpleaños</h2><p>Diseña una tarjeta y sorprende a tus invitados con una experiencia interactiva.</p></div></header>
 <div class="invite-studio-grid"><form id="inv-form" class="inv-form">
 <div class="inv-section"><span class="inv-step">1</span><h3>Los datos de tu fiesta</h3></div>
 <label class="inv-label">Nombre del cumpleañero/a<input class="input" name="name" maxlength="42" required placeholder="Ej. Sofía" value="${esc(data.name)}"></label>
 <label class="inv-label">Edad (opcional)<input class="input" name="age" type="number" min="1" max="125" placeholder="Ej. 25" value="${esc(data.age)}"></label>
 <div class="inv-form-pair"><label class="inv-label">Fecha<input class="input" name="date" type="date" required value="${esc(data.date)}"></label><label class="inv-label">Hora<input class="input" name="time" type="time" required value="${esc(data.time)}"></label></div>
 <label class="inv-label">Dirección o lugar<input class="input" name="address" maxlength="115" required placeholder="Ej. Av. Los Jardines 120" value="${esc(data.address)}"></label>
 <label class="inv-label">Mensaje (opcional)<textarea class="input" name="message" rows="3" maxlength="230" placeholder="¡Te espero para celebrar juntos!">${esc(data.message)}</textarea></label>
 <div class="inv-section"><span class="inv-step">2</span><h3>Elige una plantilla</h3></div>
 <div class="inv-template-grid" role="group" aria-label="Plantillas de invitación">${INVITE_TEMPLATES.map(t=>`<button type="button" class="inv-template" data-template="${t.id}" aria-pressed="${data.template===t.id}"><canvas aria-hidden="true"></canvas><strong>${t.name}</strong><small>${t.detail}</small></button>`).join('')}</div>
 <div class="inv-section"><span class="inv-step">3</span><h3>¿Cómo se abre la invitación?</h3></div><div class="inv-reveal-grid" role="group" aria-label="Experiencia al abrir">${REVEALS.map(r=>`<button type="button" class="inv-mode" data-reveal="${r.id}" aria-pressed="${data.reveal===r.id}"><span>${r.icon}</span><div><b>${r.name}</b><small>${r.desc}</small></div></button>`).join('')}</div>
 <p class="inv-private">La invitación no requiere cuenta. Quien tenga el enlace podrá ver los datos de la fiesta; compártelo solo con tus invitados.</p>
 <button class="btn btn-primary full inv-create" type="submit">Crear enlace de invitación</button><button class="inv-reset" type="button" id="inv-clear">Limpiar y crear otra</button><p id="inv-error" role="alert" class="qr-error" hidden></p>
 </form>
 <aside class="inv-preview-column"><div class="inv-preview-head"><span class="inv-live-dot"></span> Vista previa en vivo</div><canvas id="inv-preview" role="img" aria-label="Vista previa de la tarjeta de cumpleaños"></canvas><p class="inv-preview-note">La imagen incluye los detalles del cumpleaños y se puede descargar después de crearla.</p>
 <div class="inv-result" id="inv-result" hidden><h3>¡Invitación lista!</h3><p>Abre el enlace para probar la sorpresa tal como la recibirán tus invitados.</p><label class="inv-label">Enlace para compartir<input class="input" id="inv-link" readonly aria-label="Enlace para compartir"></label>
 <div class="inv-result-actions"><button class="btn btn-outline" id="inv-copy" type="button">Copiar enlace</button><button class="btn btn-primary" id="inv-share" type="button">Compartir invitación</button><a class="btn btn-outline" id="inv-open" target="_blank" rel="noopener noreferrer">Ver como invitado</a><button class="btn btn-outline" id="inv-download" type="button">Descargar PNG</button></div><p class="inv-ready" id="inv-feedback" role="status"></p></div></aside>
 </div></section>`;
 const q=id=>root.querySelector('#'+id),form=q('inv-form'),preview=q('inv-preview'),result=q('inv-result');
 let template=data.template,reveal=data.reveal,link='',blob=null,revision=0;
 const values=()=>({...Object.fromEntries(new FormData(form)),template,reveal,v:1});
 const render=()=>{draft=values();drawInvitation(preview,draft);};
 const invalidate=()=>{revision++;blob=null;link='';result.hidden=true;render();};
 form.addEventListener('input',invalidate);
 root.querySelectorAll('[data-template]').forEach(b=>{drawInvitation(b.querySelector('canvas'),{...DEMO_INVITE,template:b.dataset.template},150);b.onclick=()=>{template=b.dataset.template;root.querySelectorAll('[data-template]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));invalidate()}});
 root.querySelectorAll('[data-reveal]').forEach(b=>b.onclick=()=>{reveal=b.dataset.reveal;root.querySelectorAll('[data-reveal]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));invalidate()});
 q('inv-clear').onclick=()=>{draft={v:1,name:'',age:'',date:'',time:'',address:'',message:'',template:'fiesta',reveal:'letter'};renderInviteCreator(root);};
 form.onsubmit=async e=>{
  e.preventDefault();const error=q('inv-error');error.hidden=true;
  try{const d=normalizeInvite(values()),current=++revision;draft=d;drawInvitation(preview,d);link=inviteLink(d,location.href);q('inv-link').value=link;q('inv-open').href=link;result.hidden=false;q('inv-download').disabled=true;q('inv-feedback').textContent='✓ Enlace creado. Preparando imagen…';const b=await pngBlob(preview);if(current!==revision||!root.contains(preview))return;blob=b;q('inv-download').disabled=false;q('inv-feedback').textContent='✓ Enlace e imagen listos';result.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'});}
  catch(err){error.textContent=err.message;error.hidden=false;}
 };
 q('inv-copy').onclick=async()=>{if(!link)return;if(await copyInvite(link)){q('inv-feedback').textContent='✓ Enlace copiado';}else{q('inv-link').focus();q('inv-link').select();q('inv-feedback').textContent='Selecciona y copia el enlace.'}};
 q('inv-share').onclick=async()=>{if(!link)return;try{if(navigator.share){await navigator.share({title:'¡Estás invitado a mi cumpleaños!',text:'Abre la sorpresa de cumpleaños 🎁',url:link});return}}catch(err){if(err.name==='AbortError')return;}q('inv-copy').click();};
 q('inv-download').onclick=()=>{if(blob){downloadInvite(blob);toast('Invitación descargada')}};
 render();
}
