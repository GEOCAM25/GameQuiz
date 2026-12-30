import {esc} from './ui.mjs'
import {roomEndpoint} from './room-request.mjs'
const key='gq-shopping-v1',validId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x),validToken=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
const local=()=>{try{const x=JSON.parse(localStorage.getItem(key)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}}
const save=x=>{try{localStorage.setItem(key,JSON.stringify(x));return true}catch{return false}}
export function shoppingLink(id,base=location.href){if(!validId(id))throw Error('Lista inválida.');const url=new URL(base);url.hash='';url.search='';url.searchParams.set('herramienta','compras');url.searchParams.set('lista',id);return url.href}
export async function shoppingRequest(action,data,{fetcher=globalThis.fetch,location=globalThis.location}={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000)
 try{
 let response;try{response=await fetcher(roomEndpoint('shopping/'+action,location),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal})}catch{throw Error('Sin conexión con el servidor. No pudimos confirmar los cambios; vuelve a intentarlo.')}
 let out;try{out=await response.json()}catch{throw Error('El servidor no respondió correctamente.')}
 if(!response.ok)throw Object.assign(Error(out?.error||'No pudimos completar la solicitud.'),{code:out?.code,status:response.status})
 return out
 }finally{clearTimeout(timer)}
}
const hero=(title,sub)=>`<header class="shopping-hero"><small>HERRAMIENTAS · MARKET CLUB</small><h2>${esc(title)}</h2><p>${esc(sub)}</p><div class="shopping-hero-icon" aria-hidden="true">🛒</div></header>`
const fields=item=>`<label>Producto<input name="name" required maxlength="100" placeholder="Ej. Leche" value="${esc(item?.name||'')}"></label><div class="shopping-fields"><label>Cantidad<input name="quantity" maxlength="20" placeholder="Ej. 2" value="${esc(item?.quantity||'')}"></label><label>Unidad<input name="unit" maxlength="24" placeholder="Ej. litros" value="${esc(item?.unit||'')}"></label></div><label>Categoría (opcional)<input name="category" maxlength="40" placeholder="Ej. Lácteos" value="${esc(item?.category||'')}"></label>`
const formItem=form=>Object.fromEntries(new FormData(form))
export function renderShoppingTool(root,{request=shoppingRequest,id=new URLSearchParams(location.search).get('lista')}={}){
 let alive=true,epoch=0,list=null,busy=false,pending=false,filter='all',edit=null,connected=true
 const q=s=>root.querySelector(s),active=e=>alive&&epoch===e&&root.isConnected
 const creds=()=>{const token=local()[id]?.token;return {id,...(validToken(token)?{ownerToken:token}:{})}}
 function message(text='',error=false){const el=q('.shopping-feedback');if(el){el.hidden=!text;el.textContent=text;el.classList.toggle('shopping-error',error)}}
 function known(p,token){const data=local();data[p.id]={title:p.title,...(validToken(token)?{token}:validToken(data[p.id]?.token)?{token:data[p.id].token}:{})};return save(data)}
 function connection(ok){connected=ok;const el=q('.shopping-network');if(el){el.classList.toggle('shopping-offline',!ok);el.textContent=ok?'● Sincronizado':'● Sin conexión · última vista';}}
 function createScreen(){
  list=null;edit=null;const current=++epoch
  const previous=Object.entries(local()).filter(([i,p])=>validId(i)&&p?.title).reverse()
  root.innerHTML=`<section class="shopping-shell">${hero('Compras compartidas','Organiza tu próxima compra con tu familia o amigos. Todos pueden colaborar en vivo.')}<form class="shopping-card shopping-create"><h3>Nueva lista</h3><label>Nombre de la lista<input name="title" required maxlength="100" placeholder="Ej. Supermercado del sábado"></label><label>Productos iniciales (opcional)<textarea name="items" maxlength="5050" rows="4" placeholder="Un producto por línea"></textarea></label><p class="shopping-hint">El enlace concede permiso para ver, editar y borrar productos. Compártelo solo con personas de confianza. Necesitas internet.</p><button class="shopping-primary">Crear lista</button><p class="shopping-feedback" role="status" hidden></p></form>${previous.length?`<div class="shopping-card"><h3>Listas recientes</h3>${previous.map(([i,p])=>`<button class="shopping-recent" data-id="${i}">${esc(p.title)} <span>›</span></button>`).join('')}</div>`:''}</section>`
  q('form').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;const f=e.currentTarget,b=f.querySelector('button');b.disabled=true;message('Creando lista…');try{
   const d=new FormData(f),items=d.get('items').split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(name=>({name}))
   const p=await request('create',{title:d.get('title'),items});if(!active(current))return
   if(!validId(p.id)||!validToken(p.ownerToken))throw Error('No pudimos confirmar la lista.')
   const persisted=known(p,p.ownerToken);id=p.id;const owner=p.ownerToken;delete p.ownerToken;list=p;renderList()
   if(!persisted){ // keep owner capability in memory even if local storage cannot persist
    transientOwner=owner;message('La lista está guardada, pero este navegador no pudo guardar tu acceso de organizador. Mantén abierta esta pantalla.',true)
   }
  }catch(err){if(active(current))message(err.message,true)}finally{busy=false;b.disabled=false}}
  root.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{id=b.dataset.id;openList()})
 }
 let transientOwner=null
 function authorization(){const c=creds();if(!c.ownerToken&&transientOwner)c.ownerToken=transientOwner;return c}
 async function openList(){
  const current=++epoch;list=null;edit=null;transientOwner=null
  root.innerHTML=`<section class="shopping-shell">${hero('Compras compartidas','Abriendo lista…')}<div class="shopping-card"><p class="shopping-feedback" role="status">Conectando con el servidor…</p><button class="shopping-secondary" id="shopping-retry">Reintentar</button><button class="shopping-secondary" id="shopping-new">Crear otra lista</button></div></section>`
  q('#shopping-new').onclick=createScreen;q('#shopping-retry').onclick=openList
  if(!validId(id)){message('El enlace no es válido. Pide un enlace nuevo.',true);return}
  try{const p=await request('lookup',authorization());if(!active(current))return;known(p);list=p;renderList()}catch(err){if(active(current))message(err.message,true)}
 }
 function renderRows(){
  if(!list)return
  const n=list.items.length,bought=list.items.filter(x=>x.bought).length,percent=n?Math.round(100*bought/n):0
  q('.shopping-progress-label').textContent=`${bought} de ${n} productos comprados · ${percent}%`
  q('.shopping-track span').style.width=percent+'%';q('.shopping-track').setAttribute('aria-valuenow',String(percent))
  q('.shopping-state').textContent=list.closed?'Lista cerrada · solo lectura':'Lista abierta · colaboración'
  q('#shopping-add').hidden=list.closed
  q('#shopping-status')?.replaceChildren(document.createTextNode(list.closed?'Reabrir lista':'Cerrar lista'))
  root.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('active',b.dataset.filter===filter);b.setAttribute('aria-pressed',String(b.dataset.filter===filter))})
  const items=list.items.filter(i=>filter==='all'||(filter==='bought'?i.bought:!i.bought))
  const categories=new Map()
  for(const item of items){const c=item.category||'Sin categoría';if(!categories.has(c))categories.set(c,[]);categories.get(c).push(item)}
  q('.shopping-rows').innerHTML=items.length?[...categories].map(([category,group])=>`<section class="shopping-category"><h4>${esc(category)}</h4>${group.map(i=>`<div class="shopping-row ${i.bought?'shopping-done':''}"><label><input type="checkbox" data-check="${i.id}" ${i.bought?'checked':''} ${list.closed?'disabled':''}><span><b>${esc(i.name)}</b>${i.quantity||i.unit?`<small>${esc([i.quantity,i.unit].filter(Boolean).join(' '))}</small>`:''}</span></label>${list.closed?'':`<button class="shopping-icon" aria-label="Editar ${esc(i.name)}" data-edit="${i.id}">✎</button><button class="shopping-icon" aria-label="Eliminar ${esc(i.name)}" data-delete="${i.id}">✕</button>`}</div>`).join('')}</section>`).join(''):'<p class="shopping-empty">No hay productos en esta vista.</p>'
  root.querySelectorAll('[data-check]').forEach(el=>el.onchange=()=>{const item=list.items.find(i=>i.id===el.dataset.check);if(!item||busy){renderRows();return}mutate({op:'check',itemId:item.id,version:item.version,bought:el.checked})})
  root.querySelectorAll('[data-edit]').forEach(el=>el.onclick=()=>{const item=list.items.find(i=>i.id===el.dataset.edit);if(!item)return;edit={...item};q('#shopping-editor').hidden=false;q('#shopping-editor').innerHTML=`<form><h3>Editar producto</h3>${fields(item)}<div class="shopping-two"><button class="shopping-secondary" type="button" id="shopping-cancel">Cancelar</button><button class="shopping-primary">Guardar</button></div></form>`;q('#shopping-cancel').onclick=()=>{edit=null;q('#shopping-editor').hidden=true;q('#shopping-editor').innerHTML=''};q('#shopping-editor form').onsubmit=e=>{e.preventDefault();if(!edit)return;mutate({op:'edit',itemId:edit.id,version:edit.version,item:formItem(e.currentTarget)},()=>{edit=null;q('#shopping-editor').hidden=true;q('#shopping-editor').innerHTML=''})};q('#shopping-editor input').focus()})
  root.querySelectorAll('[data-delete]').forEach(el=>el.onclick=()=>{const item=list.items.find(i=>i.id===el.dataset.delete);if(item&&confirm('¿Eliminar '+item.name+'?'))mutate({op:'delete',itemId:item.id,version:item.version})})
  if(list.closed&&edit){edit=null;q('#shopping-editor').hidden=true;q('#shopping-editor').innerHTML=''}
 }
 function renderList(){
  const current=++epoch,link=shoppingLink(list.id)
  root.innerHTML=`<section class="shopping-shell">${hero(list.title,'Tu carrito colaborativo, siempre al día.')}<div class="shopping-card"><div class="shopping-overview"><span class="shopping-state"></span><span class="shopping-network" role="status"></span></div><b class="shopping-progress-label"></b><div class="shopping-track" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="Progreso de la compra"><span></span></div><div class="shopping-filters"><button data-filter="all">Todos</button><button data-filter="pending">Pendientes</button><button data-filter="bought">Comprados</button></div><div class="shopping-rows"></div><button class="shopping-secondary" id="shopping-refresh">↻ Actualizar ahora</button></div><div class="shopping-card" id="shopping-editor" hidden></div><form class="shopping-card" id="shopping-add"><h3>Añadir producto</h3>${fields()}<button class="shopping-primary">+ Agregar</button></form><div class="shopping-card"><h3>Comparte tu lista</h3><p class="shopping-hint">Quien tenga el enlace puede ver la lista y, mientras esté abierta, marcar, editar o borrar productos. No hace falta una cuenta.</p><input readonly class="shopping-link" aria-label="Enlace para colaborar" value="${esc(link)}"><div class="shopping-two"><button class="shopping-secondary" id="shopping-copy">Copiar enlace</button><button class="shopping-primary" id="shopping-share">Compartir</button></div>${list.organizer?'<p class="shopping-hint">🔐 Solo tú puedes cerrar o reabrir desde este navegador.</p><button class="shopping-secondary" id="shopping-status"></button>':''}<button class="shopping-text" id="shopping-new">Crear otra lista</button></div><p class="shopping-feedback" role="status" hidden></p></section>`
  connection(true);renderRows()
  root.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;renderRows()})
  let addId=null
  q('#shopping-add').onsubmit=e=>{e.preventDefault();if(busy)return;addId||=random();mutate({op:'add',itemId:addId,item:formItem(e.currentTarget)},()=>{q('#shopping-add').reset();addId=null})}
  q('#shopping-add').oninput=()=>{if(!busy)addId=null}
  q('#shopping-refresh').onclick=()=>refresh(true)
  if(q('#shopping-status'))q('#shopping-status').onclick=()=>mutate({closed:!list.closed},null,'status')
  const copy=async()=>{try{await navigator.clipboard.writeText(link);if(active(current))message('✓ Enlace copiado.')}catch{if(active(current)){q('.shopping-link').focus();q('.shopping-link').select();message('Selecciona y copia el enlace.')}}}
  q('#shopping-copy').onclick=copy;q('#shopping-share').onclick=async()=>{try{if(navigator.share){await navigator.share({title:list.title,text:'Ayúdame con esta lista de compras de GameQuiz',url:link});return}}catch(e){if(e.name==='AbortError')return}await copy()}
  q('#shopping-new').onclick=()=>{if(busy)return;transientOwner=null;createScreen()}
 }
 function accept(p){if(p.revision<list.revision)return;list=p;renderRows()}
 async function refresh(manual=false){
  if(!alive||!list||busy||pending)return
  if(!navigator.onLine){connection(false);if(manual)message('Sin internet. No es posible sincronizar.',true);return}
  const current=epoch;pending=true
  try{const p=await request('lookup',authorization());if(!active(current)||busy)return;if(p.revision!==list.revision)accept(p);connection(true);if(manual)message('✓ Lista actualizada.')}
  catch(err){if(active(current)){connection(false);if(manual)message(err.message,true)}}
  finally{pending=false}
 }
 async function mutate(extra,success,action='mutate'){
  if(busy||!list)return;busy=true;const current=epoch
  message('Guardando…');root.querySelectorAll('.shopping-row button,.shopping-row input,#shopping-add button,#shopping-add input,#shopping-editor button,#shopping-editor input,#shopping-status').forEach(el=>el.disabled=true)
  try{const p=await request(action,{...authorization(),...extra});if(!active(current))return;accept(p);connection(true);success?.();message('✓ Cambio guardado.')}
  catch(err){if(active(current)){message(err.message,true);if(!err.status)connection(false);renderRows()}}
  finally{busy=false;if(active(current)){root.querySelectorAll('#shopping-add button,#shopping-add input,#shopping-editor button,#shopping-editor input,#shopping-status').forEach(el=>el.disabled=false);renderRows()}}
 }
 const online=()=>refresh(true),offline=()=>{if(list){connection(false);message('Sin internet. Los cambios requieren conexión.',true)}}
 window.addEventListener('online',online);window.addEventListener('offline',offline)
 if(id!==null)openList();else createScreen()
 const timer=setInterval(()=>{if(!document.hidden)refresh()},8000)
 return {destroy(){alive=false;epoch++;clearInterval(timer);window.removeEventListener('online',online);window.removeEventListener('offline',offline)}}
}
