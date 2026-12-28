// Sharing only ever opens a destination chosen by the player. Keep the
// invite code explicit and strip any unrelated location query or fragment.
import {esc,modal,toast} from './ui.mjs'
export function cleanShareURL(url){
 const u=new URL(url)
 if(!['https:','http:'].includes(u.protocol))throw Error('Enlace no válido.')
 u.username='';u.password='';u.search='';u.hash=''
 return u
}
export function roomInvitationURL(url,code){
 if(!/^[A-Z0-9]{5}$/i.test(String(code)))throw Error('Código de sala no válido.')
 const u=cleanShareURL(url)
 u.searchParams.set('room',String(code).toUpperCase())
 return u.href
}
export function shareDestinations({text,url}){
 const link=new URL(url)
 if(!['https:','http:'].includes(link.protocol))throw Error('Enlace no válido.')
 const message=[text,url].filter(Boolean).join('\n')
 const query=(base,params)=>{const u=new URL(base);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);return u.href}
 return [
   {id:'whatsapp',name:'WhatsApp',mark:'W',url:query('https://wa.me/',{text:message})},
   {id:'telegram',name:'Telegram',mark:'➤',url:query('https://t.me/share/url',{url,text})},
   {id:'facebook',name:'Facebook',mark:'f',url:query('https://www.facebook.com/sharer/sharer.php',{u:url})},
   {id:'x',name:'X',mark:'𝕏',url:query('https://twitter.com/intent/tweet',{text,url})}
 ]
}
export async function tryNativeShare(payload,nav=globalThis.navigator){
 if(typeof nav?.share!=='function')return 'fallback'
 try{
  if(typeof nav.canShare==='function'&&!nav.canShare(payload))return 'fallback'
  await nav.share(payload)
  return 'shared'
 }catch(e){return e?.name==='AbortError'?'cancelled':'fallback'}
}
function shareSheet(payload,title){
 const {text,url}=payload,options=shareDestinations(payload)
 const d=modal(title,`<div class="gq-share-sheet"><p class="gq-share-preview">${esc(text)}</p>
 <div class="gq-share-grid">${options.map(o=>`<a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer" class="gq-share-choice"><span class="gq-share-mark gq-social-${o.id}" aria-hidden="true">${esc(o.mark)}</span><b>${esc(o.name)}</b></a>`).join('')}</div>
 <label class="field">Enlace directo<input class="input" id="gq-share-url" readonly value="${esc(url)}" type="url"></label>
 <button class="btn btn-primary full" type="button" id="gq-share-copy">Copiar enlace</button>
 <button class="btn btn-outline full" type="button" id="gq-share-message">Copiar invitación completa</button>
 <p class="hint">Para Instagram, historias o cualquier otro chat, copia el enlace y pégalo en la app que prefieras.</p>
 <p id="gq-share-status" role="status" aria-live="polite" class="gq-share-status"></p></div>`)
 const $=q=>d.querySelector(q)
 $('#gq-share-url').addEventListener('focus',e=>e.target.select())
 async function copy(value){
  let ok=false
  try{
   if(typeof navigator.clipboard?.writeText==='function'){
     await navigator.clipboard.writeText(value);ok=true
   }
  }catch{}
  // Safari/private browsers may deny clipboard permissions. The selected
  // text stays editable enough to copy with the operating-system menu.
  if(!ok){
    const area=document.createElement('textarea')
    area.value=value;area.className='input';area.readOnly=true
    area.rows=3;area.setAttribute('aria-label','Texto para copiar')
    $('#gq-share-status').after(area);area.focus();area.select();area.setSelectionRange(0,value.length)
    try{ok=!!document.execCommand?.('copy')}catch{}
    if(ok)area.remove()
  }
  $('#gq-share-status').textContent=ok?'✓ Listo, copiado.':'Selecciona y copia el texto para enviarlo.'
  if(ok)toast('Copiado para compartir.')
 }
 $('#gq-share-copy').onclick=()=>copy(url)
 $('#gq-share-message').onclick=()=>copy([text,url].filter(Boolean).join('\n'))
 return d
}
export async function sharePayload({title='GameQuiz',text='',url},sheetTitle='Comparte este juego'){
 const payload={title,text,url}
 // Always validate before passing the URL to the OS or rendering links.
 shareDestinations(payload)
 const result=await tryNativeShare(payload)
 if(result==='fallback')shareSheet(payload,sheetTitle)
 return result
}
