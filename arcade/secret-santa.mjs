import {esc,download} from './ui.mjs'
import {roomEndpoint} from './room-request.mjs'
import {SANTA_MIN,SANTA_MAX,normalizeSantaDraw,santaFormatPin,santaNameKey,santaNormalizePin,santaPinValid} from './secret-santa-core.mjs'

const giftIcon='🎁'
const validId=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)
export function santaLink(id,base=location.href){if(!validId(id))throw Error('Sorteo inválido.');const url=new URL('amigo-secreto.html',base);url.hash='s='+id;return url.href}
export function santaIdFromHash(hash){const id=/^#s=([a-f0-9]{32})$/.exec(hash||'')?.[1];return id||null}
export async function santaRequest(action,data,{fetcher=globalThis.fetch,location=globalThis.location,timeoutMs=12000}={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs)
 try{
  let response
  try{response=await fetcher(roomEndpoint('secret-santa/'+action,location),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal})}
  catch{throw Object.assign(Error('No pudimos conectar con el sorteo. Revisa tu conexión.'),{transport:true})}
  let result;try{result=await response.json()}catch{throw Object.assign(Error('El servidor de sorteos no respondió correctamente.'),{transport:true,status:response.status})}
  if(!response.ok||!result||typeof result!=='object')throw Object.assign(Error(result?.error||'No se pudo completar la solicitud.'),{status:response.status,code:result?.code})
  return result
 }finally{clearTimeout(timer)}
}
async function copyText(text,fallback){try{if(!navigator.clipboard?.writeText)throw Error('clipboard');await navigator.clipboard.writeText(text);return true}catch{if(fallback){fallback.hidden=false;fallback.value=text;fallback.focus();fallback.select()}return false}}
function formatDate(date){if(!date)return '';try{return new Date(date+'T12:00:00').toLocaleDateString('es-CL',{day:'numeric',month:'long',year:'numeric'})}catch{return date}}
const infoHTML=d=>`<div class="santa-info">${d.date?`<span>📅 ${esc(formatDate(d.date))}</span>`:''}${d.budget?`<span>💰 ${esc(d.budget)}</span>`:''}</div>${d.note?`<p class="santa-note">${esc(d.note)}</p>`:''}`
const head=(title,sub)=>`<div class="santa-head"><span class="santa-gift" aria-hidden="true">${giftIcon}</span><div><span class="santa-kicker">HERRAMIENTAS · GAMEQUIZ</span><h2>${esc(title)}</h2><p>${esc(sub)}</p></div></div>`
const feedback=(el,msg,error=false)=>{el.hidden=!msg;el.textContent=msg;el.className=error?'santa-feedback santa-bad':'santa-feedback'}
let lastReceipt=null
export function renderSecretSanta(root){
 if(lastReceipt){showOrganizerReceipt(root,lastReceipt);return}
 root.innerHTML=`<section class="santa-card" aria-label="Amigo secreto">${head('Amigo secreto','Crea un sorteo justo, comparte el enlace y que cada persona descubra a quién le toca regalar.')}
 <div class="santa-explainer"><span>① Crea el grupo</span><span>② Comparte los accesos</span><span>③ Revelen su amigo una sola vez</span></div>
 <form class="santa-form" id="santa-form">
 <label class="santa-label">Nombre del sorteo<input class="santa-input" name="title" maxlength="80" placeholder="Ej. Navidad en familia"></label>
 <label class="santa-label">Participantes <small>Un nombre por línea, de ${SANTA_MIN} a ${SANTA_MAX}</small><textarea class="santa-input" name="names" rows="7" placeholder="Ana&#10;Bruno&#10;Carla&#10;Diego" maxlength="3000" required></textarea><span id="santa-count" class="santa-hint">0 participantes</span></label>
 <div class="santa-two"><label class="santa-label">Fecha del intercambio (opcional)<input class="santa-input" name="date" type="date"></label><label class="santa-label">Presupuesto (opcional)<input class="santa-input" name="budget" maxlength="70" placeholder="Ej. $10.000"></label></div>
 <label class="santa-label">Mensaje del grupo (opcional)<textarea class="santa-input" name="note" rows="3" maxlength="250" placeholder="Ej. Lleva tu regalo envuelto el día de la cena"></textarea></label>
 <div class="santa-safety"><b>🔐 Cada participante recibe un código personal privado</b><p>Todos usan el mismo enlace y buscan su nombre, pero solo su código permite abrir el resultado. Nadie sale a sí mismo ni se repite. Se requiere internet.</p></div>
 <button class="santa-button santa-primary" id="santa-create" type="submit">🎁 Crear sorteo secreto</button><p id="santa-error" class="santa-feedback" role="alert" hidden></p></form></section>`
 const form=root.querySelector('#santa-form'),names=form.elements.namedItem('names'),count=root.querySelector('#santa-count'),error=root.querySelector('#santa-error'),submit=root.querySelector('#santa-create')
 names.addEventListener('input',()=>{const n=names.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).length;count.textContent=n+(n===1?' participante':' participantes')})
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(submit.disabled)return
  try{const values=Object.fromEntries(new FormData(form));values.names=values.names.split(/\r?\n/);const cleaned=normalizeSantaDraw(values)
   feedback(error,'');submit.disabled=true;submit.textContent='Creando sorteo…'
   const receipt=await santaRequest('create',cleaned)
   if(!validId(receipt.id)||!Array.isArray(receipt.people)||receipt.people.length!==cleaned.names.length)throw Error('No se pudo confirmar el sorteo.')
   lastReceipt=receipt
   if(root.isConnected)showOrganizerReceipt(root,receipt)
  }catch(e){feedback(error,e.message,true)}
  finally{submit.disabled=false;submit.textContent='🎁 Crear sorteo secreto'}
 })
}

function showOrganizerReceipt(root,receipt){
 const link=santaLink(receipt.id)
 root.innerHTML=`<section class="santa-card santa-receipt">${head(receipt.title,'¡El sorteo está listo! Nadie ha visto todavía un resultado.')}${infoHTML(receipt)}
 <div class="santa-invite-block"><span class="santa-kicker">PASO 1 · EL ENLACE COMÚN</span><h3>Invita a tu grupo</h3><label class="santa-label">Enlace para todos<input id="santa-link" class="santa-input" readonly value="${esc(link)}"></label><div class="santa-two"><button class="santa-button santa-secondary" id="santa-copy-link">Copiar enlace</button><button class="santa-button santa-primary" id="santa-share-link">Compartir enlace</button></div></div>
 <div class="santa-code-block"><span class="santa-kicker">PASO 2 · CÓDIGOS PERSONALES</span><h3>Envía cada código en privado</h3><div class="santa-safety"><b>Solo tú puedes ver esta lista ahora.</b><p>No la envíes al grupo. Guarda el respaldo, porque si recargas la página no podremos recuperar los códigos. Tú tampoco ves las asignaciones.</p></div>
 <div class="santa-code-list">${receipt.people.map((p,i)=>`<div class="santa-code-row"><span class="santa-initial">${esc(Array.from(p.name)[0]?.toUpperCase()||'🎁')}</span><div><strong>${esc(p.name)}</strong><code>${esc(santaFormatPin(p.pin))}</code></div><button class="santa-button santa-small santa-secondary" data-santa-person="${i}" aria-label="Copiar acceso de ${esc(p.name)}">Copiar acceso</button></div>`).join('')}</div>
 <button class="santa-button santa-secondary" id="santa-download">↓ Descargar respaldo privado (.txt)</button></div>
 <textarea id="santa-copy-fallback" class="santa-input" rows="5" readonly hidden aria-label="Texto para copiar manualmente"></textarea><p class="santa-feedback" id="santa-feedback" role="status" hidden></p><button id="santa-new" class="santa-text-button">Crear otro sorteo</button>
 </section>`
 const q=id=>root.querySelector('#'+id),status=q('santa-feedback'),fallback=q('santa-copy-fallback')
 const copied=async text=>feedback(status,await copyText(text,fallback)?'✓ Copiado.':'Selecciona y copia el texto.')
 q('santa-copy-link').onclick=()=>copied(link)
 q('santa-share-link').onclick=async()=>{try{if(navigator.share){await navigator.share({title:receipt.title,text:'🎁 Busca tu nombre y usa el código personal que te envié en privado.',url:link});return}}catch(e){if(e.name==='AbortError')return}await copied(link)}
 root.querySelectorAll('[data-santa-person]').forEach(button=>button.onclick=()=>{const person=receipt.people[Number(button.dataset.santaPerson)];if(person)copied(`🎁 ${receipt.title}\nHola ${person.name}, busca tu nombre en ${link}\nTu código privado: ${santaFormatPin(person.pin)}\n¡Solo podrás abrir tu amigo secreto una vez!`)})
 q('santa-download').onclick=()=>download('amigo-secreto-accesos-privados.txt',`RESPALDO PRIVADO — ${receipt.title}\nNo compartir con todo el grupo.\nEnlace común: ${link}\n\n`+receipt.people.map(p=>p.name+'\t'+santaFormatPin(p.pin)).join('\n'))
 q('santa-new').onclick=()=>{if(window.confirm('¿Guardaste los códigos privados? Otro sorteo no borra este, pero perderás esta lista de accesos de la pantalla.')){lastReceipt=null;renderSecretSanta(root)}}
}

const recipientEpoch=new WeakMap()
export function renderSecretSantaRecipient(root,{id=santaIdFromHash(location.hash),request=santaRequest}={}){
 const epoch={};recipientEpoch.set(root,epoch)
 let step=0,selected=null,verifiedPin='',draw=null
 const alive=()=>root.isConnected&&recipientEpoch.get(root)===epoch&&root.childNodes.length>0
 root.innerHTML=`<section class="santa-card santa-guest">${head('Amigo secreto','Buscamos tu sorteo…')}<p id="santa-loading" class="santa-hint" role="status">Cargando enlace seguro.</p></section>`
 if(!validId(id)){root.querySelector('#santa-loading').textContent='Este enlace no es válido. Pídele al organizador que lo copie nuevamente.';return}
 const showList=()=>{
  if(!alive())return
  selected=null;verifiedPin=''
  root.innerHTML=`<section class="santa-card santa-guest">${head(draw.title,'Busca tu nombre y descubre a quién le darás un regalo.')}${infoHTML(draw)}<label class="santa-label">Buscar mi nombre<input id="santa-search" class="santa-input" type="search" placeholder="Escribe tu nombre" autocomplete="off"></label><div id="santa-people" class="santa-people" role="group" aria-label="Participantes"></div><p class="santa-hint">Tu código privado impide que otra persona revele tu resultado por accidente.</p></section>`
  const search=root.querySelector('#santa-search'),list=root.querySelector('#santa-people')
  const paint=()=>{const query=santaNameKey(search.value),found=draw.people.filter(p=>santaNameKey(p.name).includes(query))
   list.innerHTML=found.length?found.map(p=>`<button class="santa-person" data-person="${esc(p.id)}"><span class="santa-initial">${esc(Array.from(p.name)[0]?.toUpperCase()||'🎁')}</span><strong>${esc(p.name)}</strong><span aria-hidden="true">›</span></button>`).join(''):'<p class="santa-hint">No encontramos ese nombre.</p>'
   list.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>{selected=draw.people.find(p=>p.id===b.dataset.person);if(selected)showPin()})}
  search.oninput=paint;paint()
 }
 const showPin=()=>{
  root.innerHTML=`<section class="santa-card santa-guest">${head('Hola, '+selected.name,'Confirma tu código personal antes de abrir el regalo.')}${infoHTML(draw)}<form id="santa-verify-form" class="santa-form">
  <label class="santa-label">Tu código privado<input class="santa-input santa-pin" name="pin" placeholder="ABCD-2345" maxlength="12" type="password" autocapitalize="characters" autocomplete="off" spellcheck="false" required></label>
  <p class="santa-hint">El organizador debe enviártelo por privado. Verifica que elegiste tu propio nombre.</p><button class="santa-button santa-primary" type="submit">Verificar mi código</button><button class="santa-text-button" id="santa-back" type="button">Volver a los nombres</button><p class="santa-feedback" role="alert" hidden id="santa-verify-status"></p></form></section>`
  const form=root.querySelector('#santa-verify-form'),submit=form.querySelector('[type=submit]'),status=root.querySelector('#santa-verify-status'),back=root.querySelector('#santa-back')
  back.onclick=showList
  form.onsubmit=async e=>{e.preventDefault();if(submit.disabled)return
   const pin=santaNormalizePin(form.elements.namedItem('pin').value)
   if(!santaPinValid(pin)){feedback(status,'El código debe tener 8 caracteres.',true);return}
   submit.disabled=back.disabled=true;submit.textContent='Verificando…';const current=++step
   try{await request('verify',{id,personId:selected.id,pin});if(current!==step||!alive())return;verifiedPin=pin;showConfirm()}
   catch(e){if(current===step&&alive())feedback(status,e.message,true)}
   finally{submit.disabled=back.disabled=false;submit.textContent='Verificar mi código'}
  }
 }
 const showConfirm=()=>{
  root.innerHTML=`<section class="santa-card santa-guest">${head('¡Código correcto, '+selected.name+'!','Tu regalo está preparado. Todavía no has visto tu resultado.')}<div class="santa-envelope" aria-hidden="true"><span>🎁</span><div>Solo para ti</div></div>
  <div class="santa-safety"><b>Podrás abrir este resultado una sola vez.</b><p>Guarda el nombre o anótalo antes de cerrar o recargar. Si pierde conexión justo al revelar, podría quedar consumido.</p></div>
  <label class="santa-check"><input type="checkbox" id="santa-accept"> Confirmo que soy ${esc(selected.name)} y entiendo que no podré volver a verlo.</label>
  <button id="santa-reveal" class="santa-button santa-primary" disabled>🎁 Revelar mi amigo secreto</button><button class="santa-text-button" id="santa-cancel">Volver sin revelar</button><p class="santa-feedback" role="alert" id="santa-reveal-status" hidden></p></section>`
  const accept=root.querySelector('#santa-accept'),submit=root.querySelector('#santa-reveal'),back=root.querySelector('#santa-cancel'),status=root.querySelector('#santa-reveal-status')
  accept.onchange=()=>{submit.disabled=!accept.checked};back.onclick=showList
  submit.onclick=async()=>{if(!accept.checked||submit.disabled)return
   submit.disabled=back.disabled=accept.disabled=true;submit.textContent='Abriendo regalo…';const current=++step
   try{const result=await request('claim',{id,personId:selected.id,pin:verifiedPin,confirm:true});verifiedPin='';if(current!==step||!alive())return;showResult(result)}
   catch(e){if(current!==step||!alive())return;feedback(status,e.transport?'No pudimos confirmar la respuesta. El servidor puede haber registrado la apertura. No se puede repetir si ya se abrió.':e.message,true);if(e.code!=='ALREADY_REVEALED'&&!e.transport){submit.disabled=accept.disabled=false;submit.textContent='🎁 Revelar mi amigo secreto'}back.disabled=false}
  }
 }
 const showResult=result=>{
  if(!result||typeof result.friend!=='string'||!result.friend)throw Error('No pudimos confirmar el resultado.')
  root.innerHTML=`<section class="santa-card santa-guest santa-unwrapped">${head('¡Sorpresa, '+result.name+'!','Tu amigo secreto es…')}<div class="santa-confetti" aria-hidden="true">🎉 ✨ 🎁</div><div class="santa-friend" role="status">${esc(result.friend)}</div>${infoHTML(result)}<p class="santa-hint">Anota este nombre ahora. Ya se registró tu única apertura en el servidor.</p><button id="santa-finish" class="santa-button santa-secondary">Ocultar y terminar</button></section>`
  root.querySelector('#santa-finish').onclick=()=>{root.innerHTML=`<section class="santa-card santa-guest">${head('¡Listo! 🎉','Tu resultado se guardó como leído. ¡Disfruta el intercambio!')}</section>`}
 }
 request('lookup',{id}).then(data=>{if(!alive())return;if(!Array.isArray(data.people))throw Error('Sorteo inválido.');draw=data;showList()}).catch(e=>{if(alive()){const loading=root.querySelector('#santa-loading');if(loading){feedback(loading,e.message,true);const b=document.createElement('button');b.className='santa-button santa-secondary';b.textContent='Reintentar';b.onclick=()=>renderSecretSantaRecipient(root,{id,request});loading.after(b)}}})
}
