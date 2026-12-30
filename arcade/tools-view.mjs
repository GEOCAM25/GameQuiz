import {pulseTool} from './pulse-tools.mjs'
import {renderLifeTool} from "./life-tool.mjs";
import {renderCountdownTool} from './countdown-tool.mjs';
import {renderShoppingTool} from './shopping-tool.mjs';
import {renderPdfTool} from './pdf-tool.mjs';
import {renderScannerTool} from './scanner-tool.mjs';
import {renderEventTool} from './event-tool.mjs';
import {renderPollTool} from './poll-tool.mjs';
import {renderDiceTool} from './dice-tool.mjs';
import {renderWheelTool} from './wheel-tool.mjs';
import {renderRaffleTool} from './raffle-tool.mjs';
import {renderExpensesTool} from './expenses-tool.mjs';
import {renderTournamentTool} from './tournament-tool.mjs';
import {renderTimerTool} from './timer-tool.mjs';
import {renderMemeTool} from './meme-tool.mjs';
import {renderSecretSanta} from './secret-santa.mjs';
import {renderInviteCreator} from './invite-editor.mjs';
import {encodeQR,qrByteLength,qrContrast,drawQR,MAX_QR_BYTES,qrPayload,qrCopyTextLimit,copyQrText} from './qr-tool.mjs';
import {esc,icon,toast} from './ui.mjs';
import {cleanShareURL,sharePayload} from './share.mjs';

const qrGlyph='<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M3 3h13v13H3zM24 3h13v13H24zM3 24h13v13H3z" stroke="currentColor" stroke-width="3"/><path d="M7 7h5v5H7zM28 7h5v5h-5zM7 28h5v5H7zM21 21h4v4h-4zM29 20h4v5h4v4h-8zM20 29h5v8h-5zM29 33h4v4h-4zM35 33h3v4h-3z" fill="currentColor"/></svg>';

export const TOOL_CATALOG=Object.freeze([
 {id:'calculadora',new:true,title:'Calculadora rápida',desc:'Suma, resta, multiplica y divide con decimales.',kind:'Sin conexión',cover:'tool-calculator.svg',keywords:'matemáticas calcular números operaciones'},
 {id:'conversor',new:true,title:'Conversor de medidas',desc:'Convierte longitud, masa y temperatura.',kind:'Sin conexión',cover:'tool-converter.svg',keywords:'unidades grados celsius metros centímetros kilogramos'},
 {id:'entre-fechas',new:true,title:'Días entre fechas',desc:'Calcula la diferencia de calendario entre dos fechas.',kind:'Sin conexión',cover:'tool-date-diff.svg',keywords:'fechas días semanas diferencia calendario'},

 {id:'vida',new:true,title:'Tu historia de vida',desc:'Descubre tu edad, estadísticas y qué pasó el día que naciste.',kind:'Parcial sin conexión',cover:'tool-life.svg',keywords:'nacimiento edad historia natal estadísticas curiosidades efemérides noticias'},
 {id: 'encuestas', new:true, title: 'Encuestas', desc: 'Crea votaciones y comparte el resultado en vivo.', kind: 'En línea', cover: 'tool-poll.svg', keywords: 'votos opciones preguntas'},
 {id: 'eventos', new:true, title: 'Organizador de eventos', desc: 'Invita a tu grupo y recibe confirmaciones de asistencia.', kind: 'En línea', cover: 'tool-event.svg', keywords: 'asistencia confirmar agenda reuniones invitados'},
 {id: 'escaner', new:true, title: 'Escáner de documentos', desc: 'Escanea, recorta y convierte varias fotos en PDF.', kind: 'Sin conexión', cover: 'tool-scanner.svg', keywords: 'fotos documentos escaner camara perspectiva digitalizar'},
 {id: 'pdf', new:true, title: 'Herramientas PDF', desc: 'Une, separa, ordena y gira páginas de documentos.', kind: 'Sin conexión', cover: 'tool-pdf.svg', keywords: 'pdf unir separarlos páginas archivos documentos'},
 {id: 'compras', new:true, title: 'Lista de compras', desc: 'Comparte tu lista y marca productos entre todos.', kind: 'En línea', cover: 'tool-shopping.svg', keywords: 'supermercado productos lista compras grupo carrito'},
 {id: 'contador', new:true, title: 'Contador de días', desc: 'Cuenta los días para tus fechas importantes y compártelas.', kind: 'Sin conexión', cover: 'tool-countdown.svg', keywords: 'cumpleaños aniversario vacaciones fecha cuenta regresiva dias'},
 {id:'qr',title:'Generador QR',desc:'Enlaces, textos y códigos para copiar.',kind:'Sin conexión',cover:'tool-qr.svg',keywords:'codigo escanear url'},
 {id:'invitacion',title:'Invitaciones',desc:'Tarjetas animadas para tus eventos.',kind:'Sin conexión',cover:'tool-invitation.svg',keywords:'cumpleaños carta fiesta boda'},
 {id:'amigo-secreto',title:'Amigo secreto',desc:'Sorteos con un código privado por persona.',kind:'En línea',cover:'tool-secret.svg',keywords:'regalo sorteo nombres navidad'},
 {id:'dados',title:'Dados 3D',desc:'Lanza hasta tres dados al mismo tiempo.',kind:'Sin conexión',cover:'tool-dice.svg',keywords:'azar lanzar decidir mesa'},
 {id:'ruleta',title:'Ruleta de decisiones',desc:'Agrega opciones, gira y deja que el azar elija.',kind:'Sin conexión',cover:'tool-wheel.svg',keywords:'ruleta sorteo azar decisiones'},
 {id:'sorteos',title:'Sorteos y premios',desc:'Elige ganadores al azar sin repetir.',kind:'Sin conexión',cover:'tool-raffle.svg',keywords:'sorteo rifas premios nombres'},
 {id:'gastos',title:'Dividir gastos',desc:'Calcula quién debe pagar y cuánto, en CLP.',kind:'Sin conexión',cover:'tool-expenses.svg',keywords:'pesos chilenos dinero cuenta dividir gastos amigos'},
 {id:'torneos',title:'Torneos y marcadores',desc:'Arma llaves y registra los resultados.',kind:'Sin conexión',cover:'tool-tournament.svg',keywords:'campeonato campeonato cup eliminacion futbol'},
 {id:'cronometro',title:'Cronómetro y temporizador',desc:'Mide tiempos, vueltas y cuenta regresiva.',kind:'Sin conexión',cover:'tool-timer.svg',keywords:'reloj alarma cronometro temporizador'},
 {id:'memes',title:'Memes y stickers',desc:'Crea imágenes divertidas y compártelas.',kind:'Sin conexión',cover:'tool-meme.svg',keywords:'foto imagen png pegatinas editar texto'}
]);
export const isTool=id=>TOOL_CATALOG.some(tool=>tool.id===id);
export function toolURL(url,id){
 if(!isTool(id))throw Error('Herramienta no disponible.');
 const u=cleanShareURL(url);u.searchParams.set('herramienta',id);return u.href;
}
const toolsHeader='<header class="tools-heading"><div><span class="tool-kicker">TU CAJA DE UTILIDADES</span><h1>Herramientas</h1><p>Organiza, crea y comparte, dentro de GameQuiz.</p></div></header>';
const normalize=text=>String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function findTools(query=''){
 const words=normalize(query).trim().split(/\s+/).filter(Boolean);
 return TOOL_CATALOG.filter(t=>words.every(w=>normalize(t.title+' '+t.desc+' '+t.keywords).includes(w)));
}
export function toolsCatalogHTML(){
 return `<div class="tools-shell tool-catalog-shell">${toolsHeader}<div class="tool-search-row"><div class="tool-search" role="search"><span>${icon('grid')}</span><input id="tool-search" aria-label="Buscar herramienta" type="search" placeholder="Buscar herramienta" autocomplete="off"><button type="button" id="tool-search-clear" aria-label="Limpiar búsqueda" hidden>×</button></div><span id="tool-count">${TOOL_CATALOG.length} herramientas</span></div>
 <section class="tool-tiles" aria-label="Todas las herramientas">${TOOL_CATALOG.map(t=>`<article class="tile tool-tile" data-tool-card="${t.id}"><button type="button" class="tile-body" data-tool="${t.id}"><span class="cover"><img src="arcade/media/${t.cover}" alt="" width="560" height="372"><span class="tool-card-kind ${t.kind==='En línea'?'online':''}">${t.kind}</span></span><span class="tile-info"><strong>${t.title}</strong>${t.new?'<span class="tool-new-tag">NUEVO</span>':''}<span class="tool-card-desc">${t.desc}</span><span class="tool-card-open">Abrir ${icon('play')}</span></span></button><button class="save tool-share-button" data-tool-share="${t.id}" aria-label="Compartir ${t.title}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 11 16 6M9 13 16 18"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/></svg></button></article>`).join('')}</section>
 <div class="tool-empty" id="tool-empty" hidden><h2>No encontramos esa herramienta</h2><p>Prueba con otra palabra.</p></div></div>`;
}
export function renderTools(root,selected=null,{resumeRoom=null}={}){
 let dispose=null;
 const release=()=>{dispose?.destroy?.();dispose=null};
 const show=id=>{
   release();
   const attachResume=()=>{
    if(!resumeRoom)return;
    const shell=root.querySelector('.tools-shell'),bar=document.createElement('div');
    bar.className='tool-resume-room';bar.innerHTML='<span>Tu sala sigue guardada.</span><button type="button" class="btn btn-outline">Volver a mi sala</button>';
    shell?.prepend(bar);bar.querySelector('button').onclick=resumeRoom;
   };
   if(!isTool(id)){
     root.innerHTML=toolsCatalogHTML();attachResume();
     const q=s=>root.querySelector(s),search=q('#tool-search'),clear=q('#tool-search-clear');
     const refresh=()=>{const results=findTools(search.value);root.querySelectorAll('[data-tool-card]').forEach(el=>{el.hidden=!results.some(t=>t.id===el.dataset.toolCard)});q('#tool-empty').hidden=!!results.length;clear.hidden=!search.value;q('#tool-count').textContent=results.length+(results.length===1?' herramienta':' herramientas');};
     search.oninput=refresh;clear.onclick=()=>{search.value='';refresh();search.focus()};
     root.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{show(b.dataset.tool);window.scrollTo(0,0)});
     root.querySelectorAll('[data-tool-share]').forEach(b=>b.onclick=()=>{const t=TOOL_CATALOG.find(x=>x.id===b.dataset.toolShare);if(t)sharePayload({title:t.title+' · GameQuiz',text:'Mira esta herramienta: '+t.title+' 🛠️',url:toolURL(location.href,t.id)},'Comparte '+t.title)});
     return;
   }
   dispose=renderToolPage(root,id,()=>{show(null);window.scrollTo(0,0)});attachResume();
 };
 show(selected);
 return {destroy:release};
}
function renderToolPage(root,selected,onBack){
 const t=TOOL_CATALOG.find(x=>x.id===selected);
 const header=`<header class="tools-detail-heading"><button class="tool-back" type="button" id="tools-back" aria-label="Volver a herramientas">‹</button><div><span class="tool-kicker">HERRAMIENTAS</span><h1>${esc(t.title)}</h1></div><button class="tool-detail-share" type="button" id="tool-detail-share" aria-label="Compartir herramienta">Compartir</button></header>`;
 const bindTabs=()=>{
   root.querySelector('#tools-back').onclick=onBack;
   root.querySelector('#tool-detail-share').onclick=()=>sharePayload({title:t.title+' · GameQuiz',text:'Mira esta herramienta: '+t.title+' 🛠️',url:toolURL(location.href,selected)},'Comparte '+t.title);
 };
 const pulseMap={calculadora:'calculator',conversor:'converter','entre-fechas':'date-counter'};if(Object.hasOwn(pulseMap,selected)){root.innerHTML=`<div class="tools-shell">${header}<div id="extra-tool-root"></div></div>`;bindTabs();return {destroy:pulseTool(root.querySelector('#extra-tool-root'),pulseMap[selected])}}
 const newTool={vida:renderLifeTool,'contador':renderCountdownTool,'compras':renderShoppingTool,'pdf':renderPdfTool,'escaner':renderScannerTool,'eventos':renderEventTool,'encuestas':renderPollTool,ruleta:renderWheelTool,sorteos:renderRaffleTool,gastos:renderExpensesTool,torneos:renderTournamentTool,cronometro:renderTimerTool,memes:renderMemeTool}[selected];
 if(newTool){root.innerHTML=`<div class="tools-shell">${header}<div id="extra-tool-root"></div></div>`;bindTabs();return newTool(root.querySelector('#extra-tool-root'));}
 if(selected==='dados'||selected==='amigo-secreto'){root.innerHTML=`<div class="tools-shell">${header}<div id="extra-tool-root"></div></div>`;bindTabs();const slot=root.querySelector('#extra-tool-root');if(selected==='dados')return renderDiceTool(slot);else return renderSecretSanta(slot)}
 if(selected==='invitacion'){root.innerHTML=`<div class="tools-shell">${header}<div id="invite-editor-root"></div></div>`;bindTabs();return renderInviteCreator(root.querySelector('#invite-editor-root'))}
 root.innerHTML=`<div class="tools-shell">${header}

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
