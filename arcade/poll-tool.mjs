import {esc} from './ui.mjs'
import {roomEndpoint} from './room-request.mjs'
const storageKey='gq-polls-v1', validId=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)
const validToken=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')
const getLocal=()=>{try{const x=JSON.parse(localStorage.getItem(storageKey)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?{...x,owners:x.owners&&typeof x.owners==='object'?x.owners:{}}:{owners:{}}}catch{return {owners:{}}}}
const saveLocal=x=>{try{localStorage.setItem(storageKey,JSON.stringify(x));return true}catch{return false}}
export function pollLink(id,base=location.href){if(!validId(id))throw Error('Encuesta inválida.');const url=new URL(base);url.hash='';url.search='';url.searchParams.set('herramienta','encuestas');url.searchParams.set('encuesta',id);return url.href}
export async function pollRequest(action,data,{fetcher=globalThis.fetch,location=globalThis.location}={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000)
 try{let response;try{response=await fetcher(roomEndpoint('polls/'+action,location),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal})}catch{throw Error('No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.')}
 let out;try{out=await response.json()}catch{throw Error('El servidor no respondió correctamente.')}
 if(!response.ok)throw Object.assign(Error(out?.error||'No pudimos completar la solicitud.'),{code:out?.code,status:response.status});return out
 }finally{clearTimeout(timer)}
}
const header=(title,sub)=>`<div class="poll-hero"><div class="poll-kicker">HERRAMIENTAS · GAMEQUIZ</div><h2>${esc(title)}</h2><p>${esc(sub)}</p><div class="poll-decoration" aria-hidden="true"><i></i><i></i><i></i></div></div>`
const status=(el,msg='',error=false)=>{el.hidden=!msg;el.textContent=msg;el.classList.toggle('poll-error',error)}
export function renderPollTool(root,{request=pollRequest,id=new URLSearchParams(location.search).get('encuesta')}={}){
 let local=getLocal(),alive=true,epoch=0,poll=null,busy=false,selection=[],selectedDirty=false
 if(!validToken(local.voter)){local.voter=random();saveLocal(local)}
 const credentials=()=>({id:poll?.id||id,voterToken:local.voter,...(validToken(local.owners[id]?.token)?{ownerToken:local.owners[id].token}:{})})
 const isAlive=e=>alive&&e===epoch&&root.isConnected
 const q=x=>root.querySelector(x)
 function renderCreate(){
  poll=null;const current=++epoch
  const previous=Object.entries(local.owners).filter(([id,p])=>validId(id)&&validToken(p?.token)).reverse()
  root.innerHTML=`<section class="poll-shell">${header('Encuestas','Decidan juntos. Haz una pregunta, comparte el enlace y mira cómo vota tu grupo.')}
  <form class="poll-card poll-form"><label>Tu pregunta<textarea name="question" placeholder="¿Qué hacemos este finde?" maxlength="160" required rows="2"></textarea></label>
  <label>Opciones <small>Una opción por línea · entre 2 y 10</small><textarea name="options" placeholder="Ir a la playa&#10;Comer pizza&#10;Ver una película" required rows="5" maxlength="810"></textarea></label>
  <fieldset><legend>Tipo de respuesta</legend><label class="poll-mode"><input type="radio" name="mode" value="single" checked><span><b>Una opción</b><small>Solo una elección por navegador.</small></span></label><label class="poll-mode"><input type="radio" name="mode" value="multiple"><span><b>Varias opciones</b><small>Se pueden marcar varias.</small></span></label></fieldset>
  <p class="poll-hint">🌐 La encuesta usa internet y no pide nombre. Los votos se pueden actualizar desde el mismo navegador. Quien tenga el enlace puede ver los resultados.</p>
  <button type="submit" class="poll-primary">Crear encuesta</button><p class="poll-feedback" role="status" hidden></p></form>
  ${previous.length?`<div class="poll-card"><h3>Mis encuestas</h3>${previous.map(([i,p])=>`<button class="poll-history" data-id="${i}">${esc(p.question||'Encuesta')} <span>›</span></button>`).join('')}</div>`:''}</section>`
  q('form').onsubmit=async e=>{
   e.preventDefault();const f=e.currentTarget,button=f.querySelector('button'),message=f.querySelector('.poll-feedback');if(button.disabled)return
   const data=new FormData(f),options=data.get('options').split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
   button.disabled=true;status(message,'Creando encuesta…')
   try{const result=await request('create',{question:data.get('question'),options,mode:data.get('mode')});if(!isAlive(current))return
    if(!validId(result.id)||!validToken(result.ownerToken))throw Error('No pudimos confirmar la encuesta.')
    local=getLocal();local.voter=validToken(local.voter)?local.voter:random();local.owners[result.id]={token:result.ownerToken,question:result.question}
    const persisted=saveLocal(local);id=result.id;poll=result;delete poll.ownerToken;selection=[];selectedDirty=false;renderPoll()
    if(!persisted)status(q('.poll-feedback'),'No pudimos guardar tu acceso de organizador en este navegador. Mantén abierta esta pantalla.',true)
   }catch(err){if(isAlive(current))status(message,err.message,true)}finally{button.disabled=false}
  }
  root.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{id=b.dataset.id;openPoll()})
 }
 async function openPoll(){
  const current=++epoch;poll=null;selection=[];selectedDirty=false
  root.innerHTML=`<section class="poll-shell">${header('Encuestas','Cargando encuesta…')}<div class="poll-card"><p class="poll-feedback" role="status">Buscando resultados.</p><button class="poll-secondary" hidden id="poll-retry">Reintentar</button><button class="poll-secondary" id="poll-create-new">Crear otra encuesta</button></div></section>`
  q('#poll-create-new').onclick=renderCreate
  if(!validId(id)){status(q('.poll-feedback'),'El enlace no es válido. Pídele al organizador otro enlace.',true);return}
  try{const p=await request('lookup',credentials());if(!isAlive(current))return;poll=p;selection=p.myVote||[];renderPoll()}catch(err){if(isAlive(current)){status(q('.poll-feedback'),err.message,true);q('#poll-retry').hidden=false;q('#poll-retry').onclick=openPoll}}
 }
 function renderPoll(){
  const current=++epoch,link=pollLink(poll.id),p=poll,total=p.total||0
  root.innerHTML=`<section class="poll-shell">${header(p.question,p.closed?'Encuesta finalizada':'Encuesta abierta · Vota y comparte')}
  <div class="poll-card"><div class="poll-overview"><span class="poll-pill ${p.closed?'poll-closed':''}">${p.closed?'● Cerrada':'● Abierta'}</span><span><b>${total}</b> ${total===1?'persona':'personas'}</span></div>
  ${!p.closed?`<form class="poll-form"><fieldset><legend>${p.mode==='single'?'Elige una opción':'Elige todas las opciones que quieras'}</legend>${p.options.map((o,i)=>`<label class="poll-choice"><input name="choice" value="${i}" type="${p.mode==='single'?'radio':'checkbox'}" ${selection.includes(i)?'checked':''}><span>${esc(o)}</span></label>`).join('')}</fieldset><button class="poll-primary" type="submit" ${selection.length?'':'disabled'}>${p.myVote?'Actualizar mi voto':'Enviar mi voto'}</button></form>`:''}
  ${p.myVote?`<p class="poll-voted">✓ Tu voto está registrado.</p>`:''}<p class="poll-hint">Una respuesta por navegador; puedes cambiarla cuando la encuesta esté abierta. No es una verificación de identidad personal.</p></div>
  <div class="poll-card poll-results"><div class="poll-result-head"><h3>Resultados</h3><button class="poll-secondary" id="poll-refresh">↻ Actualizar</button></div>${p.options.map((o,i)=>{const count=p.counts[i]||0,percent=total?Math.round(100*count/total):0;return `<div class="poll-result"><div><b>${esc(o)}</b><span>${percent}% · ${count} ${count===1?'voto':'votos'}</span></div><div class="poll-track" role="meter" aria-label="${esc(o)}" aria-valuenow="${percent}" aria-valuemin="0" aria-valuemax="100"><span style="width:${percent}%"></span></div></div>`}).join('')}
  ${p.mode==='multiple'?'<p class="poll-hint">Cada porcentaje se basa en personas. Pueden sumar más del 100% porque se aceptan varias opciones.</p>':''}</div>
  <div class="poll-card"><h3>Invita al grupo</h3><input class="poll-link" value="${esc(link)}" readonly aria-label="Enlace público de la encuesta"><div class="poll-two"><button class="poll-secondary" id="poll-copy">Copiar enlace</button><button class="poll-primary" id="poll-share">Compartir</button></div>
  ${p.organizer?`<p class="poll-hint">🔐 Tu acceso de organizador se guarda solo en este navegador y no viaja en el enlace.</p><button class="poll-secondary" id="poll-close">${p.closed?'Reabrir encuesta':'Cerrar encuesta'}</button>`:''}
  <p class="poll-feedback" role="status" hidden></p><button class="poll-text" id="poll-new">Crear otra encuesta</button></div></section>`
  const message=q('.poll-feedback')
  const update=async(action,extra={})=>{
   if(busy)return;busy=true;status(message,'Conectando…')
   try{const result=await request(action,{...credentials(),...extra});if(!isAlive(current))return;poll=result;if(action!=='lookup'||!selectedDirty){selection=result.myVote||[];selectedDirty=false}renderPoll();if(action==='vote')status(q('.poll-feedback'),'✓ Voto guardado.')}
   catch(err){if(isAlive(current))status(message,err.message,true)}
   finally{busy=false}
  }
  const form=q('form');if(form){form.onchange=()=>{selection=Array.from(form.querySelectorAll('[name=choice]:checked'),el=>+el.value);selectedDirty=true;form.querySelector('button').disabled=!selection.length};form.onsubmit=e=>{e.preventDefault();if(selection.length)update('vote',{selection})}}
  q('#poll-refresh').onclick=()=>update('lookup')
  if(q('#poll-close'))q('#poll-close').onclick=()=>update('status',{closed:!p.closed})
  const copy=async()=>{try{await navigator.clipboard.writeText(link);if(isAlive(current))status(message,'✓ Enlace copiado.')}catch{if(isAlive(current)){q('.poll-link').focus();q('.poll-link').select();status(message,'Selecciona y copia el enlace.')}}}
  q('#poll-copy').onclick=copy
  q('#poll-share').onclick=async()=>{try{if(navigator.share){await navigator.share({title:p.question,text:'¡Vota en mi encuesta de GameQuiz!',url:link});return}}catch(err){if(err.name==='AbortError')return}await copy()}
  q('#poll-new').onclick=renderCreate
 }
 if(id!==null)openPoll();else renderCreate()
 let autoPending=false;
 const timer=setInterval(async()=>{
  if(!alive||!poll||busy||autoPending||document.hidden||!navigator.onLine)return
  const current=epoch,previous=poll;
  autoPending=true;
  try{
   const result=await request('lookup',credentials());
   if(!isAlive(current)||busy)return;
   const changed=previous.closed!==result.closed||previous.total!==result.total||JSON.stringify(previous.counts)!==JSON.stringify(result.counts);
   if(!changed)return;
   if(previous.closed!==result.closed){
    poll=result;if(!selectedDirty)selection=result.myVote||[];renderPoll();return;
   }
   poll=result;
   const n=result.total||0;const overview=q('.poll-overview');
   if(overview){const count=overview.lastElementChild;count.textContent=n+' '+(n===1?'persona':'personas');}
   root.querySelectorAll('.poll-result').forEach((row,i)=>{
    const v=result.counts[i]||0,percent=n?Math.round(100*v/n):0;
    row.firstElementChild.lastElementChild.textContent=percent+'% · '+v+' '+(v===1?'voto':'votos');
    const track=row.querySelector('.poll-track');track.setAttribute('aria-valuenow',String(percent));track.firstElementChild.style.width=percent+'%';
   });
  }catch{}finally{autoPending=false}
 },15000)
 return {destroy(){alive=false;epoch++;clearInterval(timer)}}

}
