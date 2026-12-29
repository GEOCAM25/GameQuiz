import {decodeQrText,copyQrText} from './qr-tool.mjs';

export function renderQrTextPage(doc,hash,clipboard){
 const content=doc.querySelector('#qr-copy-content'),message=doc.querySelector('#qr-copy-message'),button=doc.querySelector('#qr-copy-button'),status=doc.querySelector('#qr-copy-status'),invalid=doc.querySelector('#qr-copy-invalid');
 let text;
 status.textContent='';
 try{text=decodeQrText(hash)}catch{
  message.value='';content.hidden=true;invalid.hidden=false;button.onclick=null;return false;
 }
 invalid.hidden=true;content.hidden=false;message.value=text;
 button.onclick=async()=>{
  if(await copyQrText(text,clipboard)){status.textContent='✓ Texto copiado';return}
  message.focus();message.select();message.setSelectionRange(0,text.length);
  status.textContent='Texto seleccionado. Mantén presionado y elige Copiar.';
 };
 return true;
}
if(typeof document!=='undefined'){
 const render=()=>renderQrTextPage(document,location.hash,navigator.clipboard);
 render();addEventListener('hashchange',render);
}
