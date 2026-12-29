import {renderDiceTool} from './dice-tool.mjs';
import {renderSecretSanta} from './secret-santa.mjs';
import {renderInviteCreator} from './invite-editor.mjs';
import {encodeQR,qrByteLength,qrContrast,drawQR,MAX_QR_BYTES,qrPayload,qrCopyTextLimit,copyQrText} from './qr-tool.mjs';
import {icon,toast} from './ui.mjs';

const qrGlyph='<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M3 3h13v13H3zM24 3h13v13H24zM3 24h13v13H3z" stroke="currentColor" stroke-width="3"/><path d="M7 7h5v5H7zM28 7h5v5h-5zM7 28h5v5H7zM21 21h4v4h-4zM29 20h4v5h4v4h-8zM20 29h5v8h-5zM29 33h4v4h-4zM35 33h3v4h-3z" fill="currentColor"/></svg>';

export function toolsHomeHTML(){
 return `<section class="tool-home-panel"><div class="tool-home-icon">${qrGlyph}</div><div><span class="tool-kicker">Herramientas</span><h2>Más que juegos</h2><p>Códigos QR, invitaciones, amigo secreto y dados para tus reuniones.</p></div><button class="btn btn-outline" data-nav="tools">Abrir herramientas</button></section>`;
}

const toolOptions=[['qr','▦','Códigos QR'],['invitacion','💌','Invitaciones'],['amigo-secreto','🎁','Amigo secreto'],['dados','🎲','Dados']];
function toolsTabs(selected){return `<div class="tools-tabs" role="group" aria-label="Elegir herramienta">${toolOptions.map(([id,glyph,label])=>`<button type="button" class="tools-tab" data-tool="${id}" aria-pressed="${selected===id}"><span aria-hidden="true">${glyph}</span> ${label}</button>`).join('')}</div>`}
const toolsHeader='<header class="tools-heading"><div><span class="tool-kicker">UTILIDADES · GAMEQUIZ</span><h1>Herramientas</h1><p>Un espacio para las cosas útiles de todos los días.</p></div></header>';
export function renderTools(root,selected='qr'){
 if(!toolOptions.some(([id])=>id===selected))selected='qr';
 const bindTabs=()=>root.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>renderTools(root,b.dataset.tool));
 if(selected==='dados'||selected==='amigo-secreto'){root.innerHTML=`<div class="tools-shell">${toolsHeader}${toolsTabs(selected)}<div id="extra-tool-root"></div></div>`;bindTabs();const slot=root.querySelector('#extra-tool-root');if(selected==='dados')renderDiceTool(slot);else renderSecretSanta(slot);return}
 if(selected==='invitacion'){root.innerHTML=`<div class="tools-shell">${toolsHeader}${toolsTabs(selected)}<div id="invite-editor-root"></div></div>`;bindTabs();renderInviteCreator(root.querySelector('#invite-editor-root'));return}
 root.innerHTML=`<div class="tools-shell">${toolsHeader}${toolsTabs(selected)}

 <section class="qr-tool-card" aria-labelledby="qr-title">
 <div class="qr-tool-title"><span class="tool-qr-icon">${qrGlyph}</span><div><h2 id="qr-title">Generador de código QR</h2><p>Crea tu código, personalízalo y compártelo.</p></div></div>
 <div class="qr-workspace">
 <form class="qr-editor" id="qr-form">
   <div class="qr-mode-grid" role="group" aria-label="Tipo de código">
   <button type="button" data-qr-mode="url" aria-pressed="false"><span aria-hidden="true">↗</span><b>Enlace web</b><small>Abre una página</small></button>
   <button type="button" data-qr-mode="text" aria-pressed="true"><span aria-hidden="true">Aa</span><b>Texto</b><small>Escanea el contenido</small></button>
   <button type="button" data-qr-mode="copy" aria-pressed="false"><span aria-hidden="true">▤</span><b>Texto para copiar</b><small>Abre y copia fácilmente</small></button>
   </div>
   <p class="qr-mode-description" id="qr-mode-description"></p>
   <label for="qr-content" class="qr-label" id="qr-content-label">Texto</label>
   <textarea id="qr-content" rows="4" class="input qr-input" placeholder="Escribe o pega el texto…" autocomplete="off" spellcheck="false" autocapitalize="off" maxlength="1200"></textarea>
   <div class="qr-meta"><span>El texto se genera en tu dispositivo.</span><span id="qr-count">0 / ${MAX_QR_BYTES} bytes</span></div>
   <div class="qr-colors">
    <label class="qr-color"><span><b>Color del código</b><output id="qr-fg-value">#111111</output></span><input id="qr-fg" type="color" value="#111111" aria-label="Color del código"></label>
    <label class="qr-color"><span><b>Fondo</b><output id="qr-bg-value">#FFFFFF</output></span><input id="qr-bg" type="color" value="#ffffff" aria-label="Fondo"></label>
   </div>
   <div class="qr-color-options"><button type="button" class="qr-preset" data-qr-colors="#111111,#ffffff" aria-label="Negro sobre blanco" style="--qfg:#111111;--qbg:#ffffff"></button><button type="button" class="qr-preset" data-qr-colors="#4826a8,#f4f0ff" aria-label="Morado sobre lila" style="--qfg:#4826a8;--qbg:#f4f0ff"></button><button type="button" class="qr-preset" data-qr-colors="#12473f,#ecfcf2" aria-label="Verde sobre menta" style="--qfg:#12473f;--qbg:#ecfcf2"></button><button type="button" class="qr-preset" data-qr-colors="#17345c,#eef6ff" aria-label="Azul sobre celeste" style="--qfg:#17345c;--qbg:#eef6ff"></button><button type="button" class="qr-text-button" id="qr-reset">Restablecer colores</button></div>
   <p class="qr-contrast" id="qr-contrast" role="status">✓ Buen contraste</p>
   <button type="submit" class="btn btn-primary full" id="qr-generate" disabled>${icon('sparkles')} Generar código QR</button>
   <button type="button" class="qr-text-button qr-clear" id="qr-clear">Limpiar todo</button>
   <p class="qr-error" id="qr-error" role="alert" hidden></p>
 </form>
 <div class="qr-result">
   <div class="qr-preview">
    <div class="qr-placeholder" id="qr-placeholder"><span>${qrGlyph}</span><strong>Tu código aparecerá aquí</strong><p>Escribe un enlace o texto para empezar.</p></div>
    <canvas id="qr-canvas" role="img" aria-label="Código QR generado" hidden></canvas>
    <p class="qr-ready" id="qr-ready" aria-live="polite" hidden></p>
   </div>
   <div class="qr-actions">
     <button class="btn btn-outline" type="button" id="qr-copy" disabled>Copiar texto</button><button class="btn btn-primary" type="button" id="qr-download" disabled>Descargar PNG</button>
     <a class="btn btn-outline qr-text-open" id="qr-text-open" hidden target="_blank" rel="noopener noreferrer">Probar página de texto</a>
     <button class="btn btn-outline qr-share" type="button" id="qr-share" disabled>Compartir imagen</button>
   </div>
   <p class="qr-hint">El código no caduca. Escanéalo con la cámara para comprobarlo antes de imprimir o compartir.</p>
 </div>
 </div></section></div>`;
 bindTabs();
 const q=id=>root.querySelector('#'+id),input=q('qr-content'),fg=q('qr-fg'),bg=q('qr-bg'),canvas=q('qr-canvas'),form=q('qr-form'),generate=q('qr-generate'),copy=q('qr-copy'),download=q('qr-download'),share=q('qr-share');
 let image=null,encoded=null,revision=0,contrastGood=true,mode='text';
 const modes={url:['Enlace web','https://ejemplo.cl','Al escanear, abre directamente la dirección web.'],text:['Texto','Escribe o pega el texto…','Guarda el texto exacto dentro del QR, sin enlaces ni servidores.'],copy:['Texto para copiar','Escribe el mensaje que quieres compartir…','Abre una página con el texto y un botón para copiar. El mensaje viaja en el enlace, no se almacena en servidores. Cualquiera con el QR puede leerlo.']};
 const setStatus=message=>{q('qr-error').textContent=message;q('qr-error').hidden=!message;};
 const clearImage=()=>{
  revision++;image=null;encoded=null;canvas.hidden=true;q('qr-placeholder').hidden=false;q('qr-ready').hidden=true;
  copy.disabled=download.disabled=share.disabled=true;q('qr-text-open').hidden=true;q('qr-text-open').removeAttribute('href');
 };
 const validate=()=>{
  const bytes=qrByteLength(input.value);
  let limit=MAX_QR_BYTES;
  try{if(mode==='copy')limit=qrCopyTextLimit(location.href)}catch{limit=0}
  q('qr-count').textContent=bytes+' / '+limit+' bytes';
  const [label,placeholder,description]=modes[mode];
  q('qr-content-label').textContent=label;input.placeholder=placeholder;q('qr-mode-description').textContent=description;
  copy.textContent=mode==='url'?'Copiar enlace':'Copiar texto';
  root.querySelectorAll('[data-qr-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.qrMode===mode)));
  let error='';
  if(input.value.trim())try{qrPayload(mode,input.value,location.href)}catch(err){error=err.message}
  q('qr-fg-value').textContent=fg.value.toUpperCase();q('qr-bg-value').textContent=bg.value.toUpperCase();
  contrastGood=qrContrast(fg.value,bg.value).valid;
  q('qr-contrast').textContent=contrastGood?'✓ Buen contraste':'Usa un código más oscuro y un fondo más claro.';
  q('qr-contrast').classList.toggle('warning',!contrastGood);
  generate.disabled=!input.value.trim()||!!error||!contrastGood;
  setStatus(error);
 };
 const changed=()=>{clearImage();validate()};
 root.querySelectorAll('[data-qr-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.qrMode;changed()});
 input.addEventListener('input',changed);fg.addEventListener('input',changed);bg.addEventListener('input',changed);
 root.querySelectorAll('[data-qr-colors]').forEach(button=>button.onclick=()=>{[fg.value,bg.value]=button.dataset.qrColors.split(',');changed()});
 q('qr-reset').onclick=()=>{fg.value='#111111';bg.value='#ffffff';changed()};
 q('qr-clear').onclick=()=>{input.value='';fg.value='#111111';bg.value='#ffffff';changed();input.focus()};
 form.onsubmit=e=>{
  e.preventDefault();if(generate.disabled)return;
  try{
   const result=qrPayload(mode,input.value,location.href),qr=encodeQR(result.payload);clearImage();const current=revision;
   const {size}=drawQR(canvas,qr,fg.value,bg.value);
   encoded=result.copy;if(mode==='copy'){q('qr-text-open').href=result.payload;q('qr-text-open').hidden=false}canvas.hidden=false;q('qr-placeholder').hidden=true;q('qr-ready').hidden=false;q('qr-ready').textContent='✓ Código listo · preparando imagen';
   copy.disabled=false;
   canvas.toBlob(blob=>{
    if(current!==revision||!root.contains(canvas))return;
    if(!blob){setStatus('No se pudo preparar el PNG. Intenta generar nuevamente.');return}
    image=blob;download.disabled=share.disabled=false;q('qr-ready').textContent='✓ Listo para escanear · PNG de '+size+' × '+size;
   },'image/png');
  }catch(err){setStatus(err.message||'No se pudo generar el código.')}
 };
 copy.onclick=async()=>{
  if(encoded==null)return;
  if(await copyQrText(encoded,navigator.clipboard)){toast(mode==='url'?'Enlace copiado':'Texto copiado');}
  else{input.focus();input.select();toast('Texto seleccionado. Mantén presionado para copiarlo.')}
 };
 function savePNG(){
  if(!image)return;
  const url=URL.createObjectURL(image),a=document.createElement('a');a.href=url;a.download='GameQuiz-codigo-QR.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 }
 download.onclick=savePNG;
 share.onclick=async()=>{
  if(!image)return;
  const file=new File([image],'GameQuiz-codigo-QR.png',{type:'image/png'});
  try{if(navigator.share&&navigator.canShare?.({files:[file]})){await navigator.share({title:'Código QR · GameQuiz',files:[file]});return;}}
  catch(err){if(err.name==='AbortError')return;}
  savePNG();toast('PNG descargado. Puedes compartirlo desde tus archivos.');
 };
 validate();
}
