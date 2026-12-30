// Original, locally rendered artwork and user-selected photos. Nothing is uploaded.
export const MEME_MAX_BYTES=10*1024*1024;
export const MEME_MAX_PIXELS=24_000_000;
export const MEME_FORMATS=Object.freeze({square:{width:1080,height:1080,label:'Cuadrado'},story:{width:1080,height:1920,label:'Historia vertical'},sticker:{width:512,height:512,label:'Sticker PNG'}});
export const MEME_TEMPLATES=Object.freeze([
 {id:'joy',name:'¡Qué risa!',mark:'😆',colors:['#fee179','#f38c4f'],fill:'#ffdb54',accent:'#fa6948',expression:'joy'},
 {id:'shock',name:'¡No puede ser!',mark:'😱',colors:['#9fdfff','#7b73ed'],fill:'#f7ed9b',accent:'#7758cb',expression:'shock'},
 {id:'cool',name:'Modo leyenda',mark:'😎',colors:['#b18dff','#4b4bcc'],fill:'#95ffdc',accent:'#4b3d96',expression:'cool'},
 {id:'love',name:'Me encanta',mark:'😍',colors:['#ffe2ef','#e48aba'],fill:'#ffd87c',accent:'#d94d92',expression:'love'},
 {id:'fire',name:'¡En llamas!',mark:'🔥',colors:['#fdbb76','#dd3658'],fill:'#ffd456',accent:'#ab314c',expression:'fire'},
 {id:'blank',name:'Mi diseño',mark:'✏️',colors:['#e8dfff','#c5d3ff'],fill:'#ad9cf5',accent:'#7763c8',expression:'blank'}
]);
export const MEME_EMOJIS=Object.freeze(['😂','❤️','🔥','✨','💀','🤯','😎','🙌','💯','🎉','👀','💬','💪','🚀','😬','😜']);
const IMAGE_TYPES=new Set(['image/jpeg','image/png','image/webp','image/gif','image/avif']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function memeDimensions(format){const f=MEME_FORMATS[format]||MEME_FORMATS.square;return {width:f.width,height:f.height};}
export function clipMemeText(value,limit=120){return Array.from(String(value??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'')).slice(0,limit).join('');}
export function validMemeImage(file){return !!file&&IMAGE_TYPES.has(String(file.type).toLowerCase())&&Number.isFinite(file.size)&&file.size>0&&file.size<=MEME_MAX_BYTES;}
export function validMemeDimensions(w,h){return Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0&&w<=8192&&h<=8192&&w*h<=MEME_MAX_PIXELS;}
export function memeCoverRect(sourceW,sourceH,width,height){
 if(![sourceW,sourceH,width,height].every(n=>Number.isFinite(n)&&n>0))throw new RangeError('Dimensiones inválidas');
 const scale=Math.max(width/sourceW,height/sourceH);
 return {x:(width-sourceW*scale)/2,y:(height-sourceH*scale)/2,width:sourceW*scale,height:sourceH*scale};
}
export function wrapMemeLines(value,maxWidth,measure){
 const lines=[];
 for(const paragraph of clipMemeText(value).split('\n')){
  if(!paragraph.trim()){lines.push('');continue;}
  let line='';
  for(const word of paragraph.trim().split(/\s+/)){
   if(line&&measure(line+' '+word)<=maxWidth){line+=' '+word;continue;}
   if(line){lines.push(line);line='';}
   if(measure(word)<=maxWidth){line=word;continue;}
   // Split long words without separating code points, including emoji.
   for(const ch of Array.from(word)){
    if(line&&measure(line+ch)>maxWidth){lines.push(line);line='';}
    line+=ch;
   }
  }
  if(line)lines.push(line);
 }
 return lines;
}
function pathRound(ctx,x,y,w,h,r){
 const q=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+q,y);ctx.lineTo(x+w-q,y);ctx.quadraticCurveTo(x+w,y,x+w,y+q);ctx.lineTo(x+w,y+h-q);ctx.quadraticCurveTo(x+w,y+h,x+w-q,y+h);ctx.lineTo(x+q,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-q);ctx.lineTo(x,y+q);ctx.quadraticCurveTo(x,y,x+q,y);ctx.closePath();
}
function ellipse(ctx,x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function star(ctx,x,y,r,color){
 ctx.save();ctx.translate(x,y);ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2;const rr=i%2?r*.31:r;const vx=Math.cos(a)*rr,vy=Math.sin(a)*rr;if(i===0)ctx.moveTo(vx,vy);else ctx.lineTo(vx,vy);}ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.restore();
}
function heart(ctx,x,y,r,color){ctx.save();ctx.translate(x,y);ctx.scale(r/20,r/20);ctx.beginPath();ctx.moveTo(0,19);ctx.bezierCurveTo(-35,-3,-15,-26,0,-12);ctx.bezierCurveTo(15,-26,35,-3,0,19);ctx.fillStyle=color;ctx.fill();ctx.restore();}
function cartoon(ctx,cx,cy,r,t){
 if(t.expression==='blank')return;
 ctx.save();ctx.translate(cx,cy);ctx.scale(r/100,r/100);ctx.lineCap='round';ctx.lineJoin='round';
 // White silhouette makes the artwork useful on any transparent sticker background.
 ctx.shadowColor='#17104438';ctx.shadowBlur=8;ctx.shadowOffsetY=7;ellipse(ctx,0,0,105,105,'#fff');ctx.shadowColor='transparent';
 const glow=ctx.createRadialGradient(-28,-40,12,10,18,100);glow.addColorStop(0,'#fff4bb');glow.addColorStop(.49,t.fill);glow.addColorStop(1,t.accent);
 ellipse(ctx,0,0,96,96,glow);ellipse(ctx,-30,-50,30,13,'#ffffff6b');
 const ink='#292041';
 if(t.expression==='love'){heart(ctx,-38,-16,25,'#e74684');heart(ctx,38,-16,25,'#e74684');}
 else if(t.expression==='cool'){
  ctx.fillStyle=ink;pathRound(ctx,-78,-37,69,43,13);ctx.fill();pathRound(ctx,9,-37,69,43,13);ctx.fill();
  ctx.strokeStyle=ink;ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(-9,-21);ctx.lineTo(9,-21);ctx.stroke();ctx.strokeStyle='#a7daff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-65,-27);ctx.lineTo(-43,-5);ctx.moveTo(23,-27);ctx.lineTo(44,-5);ctx.stroke();
 }else if(t.expression==='shock'){
  ellipse(ctx,-37,-19,25,34,'#fff');ellipse(ctx,37,-19,25,34,'#fff');ellipse(ctx,-37,-13,11,18,ink);ellipse(ctx,37,-13,11,18,ink);
  ellipse(ctx,-40,-20,4,6,'#fff');ellipse(ctx,34,-20,4,6,'#fff');
  ctx.strokeStyle=ink;ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-57,-57);ctx.lineTo(-30,-66);ctx.moveTo(29,-66);ctx.lineTo(57,-57);ctx.stroke();
 }else if(t.expression==='fire'){
  ctx.strokeStyle=ink;ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(-58,-23);ctx.lineTo(-17,-6);ctx.moveTo(58,-23);ctx.lineTo(17,-6);ctx.stroke();
 }else{
  ctx.strokeStyle=ink;ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(-57,-11);ctx.quadraticCurveTo(-39,-39,-19,-11);ctx.moveTo(19,-11);ctx.quadraticCurveTo(39,-39,57,-11);ctx.stroke();
 }
 ellipse(ctx,-61,14,15,9,'#ef797c90');ellipse(ctx,61,14,15,9,'#ef797c90');
 if(t.expression==='shock') {ellipse(ctx,0,43,27,33,ink);ellipse(ctx,0,58,13,9,'#ec83a1');}
 else{
  ctx.beginPath();ctx.moveTo(-52,23);ctx.quadraticCurveTo(0,47,52,23);ctx.bezierCurveTo(48,95,-48,95,-52,23);ctx.closePath();ctx.fillStyle=ink;ctx.fill();
  ctx.save();ctx.clip();ellipse(ctx,0,80,33,18,'#ee7e96');ctx.fillStyle='#fff';ctx.fillRect(-43,25,86,16);ctx.restore();
 }
 if(t.expression==='joy'){ellipse(ctx,-68,-4,7,18,'#8cdcfb');ellipse(ctx,68,-4,7,18,'#8cdcfb');}
 ctx.restore();
}
function artwork(ctx,w,h,t,sticker,bg){
 const unit=Math.min(w,h);
 if(!sticker){
  const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,bg||t.colors[0]);grad.addColorStop(1,bg||t.colors[1]);ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  // Editorial comic burst, drawn entirely from original geometry.
  const cx=w*.5,cy=h*.5;ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=.13;
  for(let i=0;i<18;i++){const a=i*Math.PI/9;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*h*1.7,Math.sin(a)*h*1.7);ctx.lineTo(Math.cos(a+.12)*h*1.7,Math.sin(a+.12)*h*1.7);ctx.closePath();ctx.fillStyle=i%2?'#fff':'#412d78';ctx.fill();}ctx.restore();
  ctx.globalAlpha=.4;
  for(let i=0;i<16;i++){const x=(i*157%883)/883*w,y=(i*307%983)/983*h;ellipse(ctx,x,y,unit*.007,unit*.007,'#fff');}
  ctx.globalAlpha=1;
 }
 if(t.expression!=='blank'){
  const r=unit*(sticker?.30:.265),cx=w*.5,cy=h*.5;
  cartoon(ctx,cx,cy,r,t);
  star(ctx,w*.17,h*.34,unit*.055,sticker?'#f4c94d':'#ffffffcf');star(ctx,w*.83,h*.65,unit*.061,sticker?'#e987cb':'#fdf4be');star(ctx,w*.79,h*.31,unit*.03,'#fff');
 }
}
function drawPhoto(ctx,photo,w,h,sticker){
 if(!sticker){const r=memeCoverRect(photo.naturalWidth,photo.naturalHeight,w,h);ctx.drawImage(photo,r.x,r.y,r.width,r.height);return;}
 const side=w*.72,x=(w-side)/2,y=(h-side)/2;
 ctx.save();pathRound(ctx,x-8,y-8,side+16,side+16,side*.18);ctx.fillStyle='#fff';ctx.fill();
 pathRound(ctx,x,y,side,side,side*.16);ctx.clip();const r=memeCoverRect(photo.naturalWidth,photo.naturalHeight,side,side);ctx.drawImage(photo,x+r.x,y+r.y,r.width,r.height);ctx.restore();
}
function drawCaption(ctx,text,w,h,size,color,stroke,colorStroke,font,position,uppercase){
 if(!text.trim())return;const unit=Math.min(w,h),fontFamily=font==='rounded'?'Nunito, Arial Rounded MT Bold, Arial, sans-serif':font==='classic'?'Impact, Arial Black, sans-serif':'Arial Black, Nunito, Arial, sans-serif';
 let value=clipMemeText(text);if(uppercase)value=value.toLocaleUpperCase('es-CL');
 let fontSize=unit*size/100,lines=[];const width=w*.9,maxHeight=h*(position==='center'?.42:.21);
 // Fit both width and height, including long unbroken text.
 while(fontSize>unit*.014){
  ctx.font='900 '+fontSize+'px '+fontFamily;lines=wrapMemeLines(value,width,s=>ctx.measureText(s).width);
  if(lines.length*fontSize*1.1<=maxHeight&&lines.every(s=>ctx.measureText(s).width<=width))break;fontSize*=.91;
 }
 const lineHeight=fontSize*1.13,pad=unit*.052,maxLines=Math.max(1,Math.floor(maxHeight/lineHeight));
 if(lines.length>maxLines){lines=lines.slice(0,maxLines);lines[maxLines-1]=lines[maxLines-1]+'…';}
 let y=position==='top'?pad+fontSize*.55:position==='bottom'?h-pad-fontSize*.55-(lines.length-1)*lineHeight:h/2-(lines.length-1)*lineHeight/2;
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 '+fontSize+'px '+fontFamily;ctx.lineJoin='round';ctx.lineWidth=Math.max(2,fontSize*.115);ctx.strokeStyle=colorStroke;ctx.fillStyle=color;
 for(const line of lines){if(stroke){ctx.strokeText(line,w/2,y,width);}ctx.fillText(line,w/2,y,width);y+=lineHeight;}ctx.restore();
}
function drawComposition(canvas,s,photo){
 const {width:w,height:h}=memeDimensions(s.format);if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Tu navegador no permite editar imágenes.');
 ctx.clearRect(0,0,w,h);const sticker=s.format==='sticker',t=MEME_TEMPLATES.find(t=>t.id===s.template)||MEME_TEMPLATES[0],unit=Math.min(w,h);
 if(photo)drawPhoto(ctx,photo,w,h,sticker);else artwork(ctx,w,h,t,sticker,s.customBg?s.bg:null);
 if(s.emoji){ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=unit*s.emojiSize/100+'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';ctx.shadowColor='#21163e50';ctx.shadowBlur=unit*.012;ctx.shadowOffsetY=unit*.005;ctx.fillText(s.emoji,w*s.emojiX,h*s.emojiY);ctx.restore();}
 drawCaption(ctx,s.top,w,h,s.size,s.color,s.stroke,s.outline,s.font,'top',s.uppercase);
 drawCaption(ctx,s.center,w,h,s.size,s.color,s.stroke,s.outline,s.font,'center',s.uppercase);
 drawCaption(ctx,s.bottom,w,h,s.size,s.color,s.stroke,s.outline,s.font,'bottom',s.uppercase);
}
const DEFAULT=()=>({format:'square',template:'joy',top:'CUANDO GANAS',center:'',bottom:'POR UN PUNTO',emoji:'',emojiX:.81,emojiY:.68,emojiSize:17,size:8,color:'#ffffff',outline:'#251b3c',font:'classic',stroke:true,uppercase:true,customBg:false,bg:'#9e87ec'});
export function renderMemeTool(root){
 let s=DEFAULT(),photo=null,dead=false,request=0,frame=0,encodeTimer=0,revision=0,blob=null,drag=null,loadState=false,exportURLs=new Set();
 root.innerHTML=`<section class="mt-card" aria-labelledby="mt-title">
 <header class="mt-heading"><span class="mt-icon" aria-hidden="true">🎨</span><div><span class="mt-kicker">ESTUDIO CREATIVO · GAMEQUIZ</span><h2 id="mt-title">Meme y sticker studio</h2><p>Crea una imagen divertida con tus fotos, textos y emojis.</p></div><span class="mt-offline">✓ Sin conexión</span></header>
 <div class="mt-layout"><div class="mt-preview-panel">
 <div class="mt-preview-title"><b>Vista previa</b><output id="mt-dimensions"></output></div><div class="mt-canvas-frame"><canvas id="mt-canvas" role="img" aria-label="Vista previa de tu meme o sticker"></canvas></div>
 <p class="mt-preview-hint" id="mt-hint">La descarga mantiene la resolución completa y no incluye la interfaz de edición.</p>
 <div class="mt-export"><button type="button" class="btn btn-primary" id="mt-download" disabled>⬇ Descargar PNG</button><button type="button" class="btn btn-outline" id="mt-share" disabled>Compartir imagen</button></div>
 <p class="mt-export-status" id="mt-export-status" role="status" aria-live="polite">Preparando imagen…</p></div>
 <div class="mt-settings"><div class="mt-section"><div class="mt-section-title"><span>1</span><h3>Elige el formato</h3></div>
 <div class="mt-formats" role="group" aria-label="Formato de imagen">${Object.entries(MEME_FORMATS).map(([id,f])=>`<button type="button" data-mt-format="${id}" aria-pressed="${id===s.format}"><span class="mt-format-shape mt-shape-${id}" aria-hidden="true"></span><b>${f.label}</b></button>`).join('')}</div>
 </div><div class="mt-section"><div class="mt-section-title"><span>2</span><h3>Escoge una plantilla o tu foto</h3></div>
 <div class="mt-templates" role="group" aria-label="Plantillas originales">${MEME_TEMPLATES.map(t=>`<button type="button" style="--mt-a:${t.colors[0]};--mt-b:${t.colors[1]}" data-mt-template="${t.id}" aria-pressed="${s.template===t.id}"><span>${t.mark}</span><small>${t.name}</small></button>`).join('')}</div>
 <label class="mt-upload">📸 Elegir foto<input id="mt-photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" aria-label="Elegir foto desde el dispositivo"></label>
 <p class="mt-small">Solo en tu dispositivo. PNG, JPG, WebP, GIF o AVIF · máx. 10 MB. Las fotos no se envían a ningún servidor.</p>
 <div id="mt-photo-status" class="mt-photo-status" role="status" aria-live="polite"></div><button class="mt-link" id="mt-remove-photo" type="button" hidden>Quitar foto</button>
 <label class="mt-check"><input type="checkbox" id="mt-custom-bg"> Fondo de un solo color (plantillas)</label><label class="mt-color" id="mt-bg-row" hidden>Color de fondo <input id="mt-bg" type="color" value="${s.bg}"></label>
 </div><div class="mt-section"><div class="mt-section-title"><span>3</span><h3>Escribe lo que quieras</h3></div>
 <div class="mt-text-fields"><label>Texto superior<textarea id="mt-top" maxlength="240" rows="2" class="input"></textarea></label><label>Texto central (opcional)<textarea id="mt-center" maxlength="240" rows="2" class="input"></textarea></label><label>Texto inferior<textarea id="mt-bottom" maxlength="240" rows="2" class="input"></textarea></label></div>
 <div class="mt-style-grid"><label>Tipografía<select id="mt-font"><option value="classic">Meme clásico</option><option value="bold">Negrita</option><option value="rounded">Redonda</option></select></label><label>Tamaño del texto <output id="mt-size-label"></output><input type="range" id="mt-size" min="4" max="18" step="1" value="${s.size}"></label></div>
 <div class="mt-colors"><label class="mt-color">Color de texto <input type="color" id="mt-color" value="${s.color}"></label><label class="mt-color">Borde del texto <input type="color" id="mt-outline" value="${s.outline}"></label></div>
 <div class="mt-check-row"><label class="mt-check"><input type="checkbox" id="mt-stroke" checked> Contorno</label><label class="mt-check"><input type="checkbox" id="mt-uppercase" checked> Mayúsculas</label></div>
 </div><div class="mt-section"><div class="mt-section-title"><span>4</span><h3>Agrega un emoji o sticker</h3></div>
 <div role="group" aria-label="Emojis disponibles" class="mt-emoji-grid">${[...new Set(MEME_EMOJIS)].map(e=>`<button type="button" data-mt-emoji="${e}" aria-label="Agregar ${e}" aria-pressed="false">${e}</button>`).join('')}<button type="button" data-mt-emoji="" aria-label="Quitar emoji" aria-pressed="true">×</button></div>
 <label class="mt-emoji-size" id="mt-emoji-size-row" hidden>Tamaño del emoji <output id="mt-emoji-size-label"></output><input type="range" id="mt-emoji-size" min="8" max="40" step="1" value="17"></label>
 <div class="mt-position" id="mt-position" hidden role="group" aria-label="Posición del emoji"><p>Mueve el emoji desde la vista previa o elige una posición:</p><div class="mt-position-buttons"><button data-mt-pos="left" type="button" aria-label="Emoji a la izquierda">↖</button><button data-mt-pos="center" type="button" aria-label="Emoji al centro">●</button><button data-mt-pos="right" type="button" aria-label="Emoji a la derecha">↘</button></div></div>
 </div><button type="button" id="mt-reset" class="mt-reset">↺ Empezar de nuevo</button></div></div></section>`;
 const q=id=>root.querySelector('#'+id),canvas=q('mt-canvas'),download=q('mt-download'),share=q('mt-share'),status=q('mt-export-status');
 function reflect(){
  root.querySelectorAll('[data-mt-format]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mtFormat===s.format)));
  root.querySelectorAll('[data-mt-template]').forEach(b=>b.setAttribute('aria-pressed',String(!photo&&b.dataset.mtTemplate===s.template)));
  root.querySelectorAll('[data-mt-emoji]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mtEmoji===s.emoji)));
  q('mt-size-label').textContent=s.size+'%';q('mt-emoji-size-label').textContent=s.emojiSize+'%';
  q('mt-position').hidden=q('mt-emoji-size-row').hidden=!s.emoji;q('mt-bg-row').hidden=!s.customBg;
  q('mt-custom-bg').disabled=!!photo||s.format==='sticker';q('mt-bg').disabled=!!photo||s.format==='sticker';
  q('mt-bg-row').hidden=!s.customBg||!!photo||s.format==='sticker';q('mt-remove-photo').hidden=!photo;
  q('mt-hint').textContent=s.format==='sticker'?'El fondo cuadriculado indica zonas transparentes del PNG. Tu foto conserva su contenido dentro del recorte redondeado.':'La descarga mantiene la resolución completa y no incluye la interfaz de edición.';
  const {width,height}=memeDimensions(s.format);q('mt-dimensions').textContent=width+' × '+height+' px';
  canvas.classList.toggle('mt-canvas-story',s.format==='story');canvas.classList.toggle('mt-canvas-sticker',s.format==='sticker');
  canvas.style.touchAction=s.emoji?'none':'auto';canvas.style.cursor=s.emoji?'grab':'default';
 }
 function update(){
  if(dead)return;reflect();blob=null;download.disabled=share.disabled=true;status.textContent='Preparando imagen…';const rev=++revision;
  if(frame)cancelAnimationFrame(frame);if(encodeTimer)clearTimeout(encodeTimer);
  frame=requestAnimationFrame(()=>{frame=0;if(dead||rev!==revision)return;
   try{drawComposition(canvas,s,photo);encodeTimer=setTimeout(()=>{encodeTimer=0;if(dead||rev!==revision)return;canvas.toBlob(result=>{if(dead||rev!==revision)return;if(!result){status.textContent='No se pudo exportar. Prueba con otra plantilla.';return;}blob=result;download.disabled=share.disabled=loadState;status.textContent=loadState?'Cargando foto…' :'PNG listo para guardar.';},'image/png');},100);}
   catch(e){status.textContent=e?.message||'No se pudo crear la imagen.';}
  });
 }
 function bind(){
  ['top','center','bottom'].forEach(k=>{const input=q('mt-'+k);input.value=s[k];input.oninput=()=>{const v=clipMemeText(input.value);if(v!==input.value)input.value=v;s[k]=v;update();};});
  ['size','emoji-size'].forEach((k,i)=>{const input=q('mt-'+k),key=i?'emojiSize':'size';input.value=s[key];input.oninput=()=>{s[key]=Number(input.value);update();};});
  ['color','outline','font','bg'].forEach(key=>{const input=q('mt-'+key);input.value=s[key];input.oninput=()=>{s[key]=input.value;update();};});
  ['stroke','uppercase','custom-bg'].forEach((k,i)=>{const input=q('mt-'+k),key=i===2?'customBg':k;input.checked=s[key];input.onchange=()=>{s[key]=input.checked;update();};});
 }
 bind();
 root.querySelectorAll('[data-mt-format]').forEach(b=>b.onclick=()=>{s.format=b.dataset.mtFormat;update();});
 function clearPhoto(){++request;loadState=false;photo=null;q('mt-photo').value='';q('mt-photo-status').textContent='';update();}
 root.querySelectorAll('[data-mt-template]').forEach(b=>b.onclick=()=>{s.template=b.dataset.mtTemplate;clearPhoto();});
 root.querySelectorAll('[data-mt-emoji]').forEach(b=>b.onclick=()=>{s.emoji=b.dataset.mtEmoji;update();});
 root.querySelectorAll('[data-mt-pos]').forEach(b=>b.onclick=()=>{const [x,y]=b.dataset.mtPos==='left'?[.18,.31]:b.dataset.mtPos==='center'?[.5,.5]:[.81,.68];s.emojiX=x;s.emojiY=y;update();});
 function move(e){const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return;const radius=s.emojiSize/200;const ratio=canvas.width/canvas.height;s.emojiX=clamp((e.clientX-box.left)/box.width,radius,1-radius);s.emojiY=clamp((e.clientY-box.top)/box.height,radius*ratio,1-radius*ratio);update();}
 canvas.onpointerdown=e=>{if(!s.emoji)return;const box=canvas.getBoundingClientRect(),dx=(e.clientX-box.left)/box.width-s.emojiX,dy=(e.clientY-box.top)/box.height-s.emojiY;
  if(Math.hypot(dx,dy*canvas.height/canvas.width)>s.emojiSize/130)return;
  drag=e.pointerId;try{canvas.setPointerCapture(drag);}catch{}canvas.style.cursor='grabbing';e.preventDefault();};
 canvas.onpointermove=e=>{if(drag!==e.pointerId)return;move(e);};canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;canvas.style.cursor=s.emoji?'grab':'default';};
 q('mt-remove-photo').onclick=clearPhoto;
 q('mt-photo').onchange=()=>{
  const file=q('mt-photo').files?.[0];if(!file)return;
  const token=++request,feedback=q('mt-photo-status');if(!validMemeImage(file)){loadState=false;feedback.textContent='Elige una imagen válida de hasta 10 MB.';q('mt-photo').value='';update();return;}
  feedback.textContent='Abriendo foto…';loadState=true;update();const url=URL.createObjectURL(file),img=new Image();exportURLs.add(url);
  const done=()=>{URL.revokeObjectURL(url);exportURLs.delete(url);};
  img.onload=()=>{done();if(dead||token!==request)return;loadState=false;
   if(!validMemeDimensions(img.naturalWidth,img.naturalHeight)){feedback.textContent='Imagen demasiado grande. Usa una foto de hasta 24 megapíxeles.';q('mt-photo').value='';update();return;}
   photo=img;feedback.textContent='✓ Foto cargada en tu dispositivo.';update();};
  img.onerror=()=>{done();if(dead||token!==request)return;loadState=false;feedback.textContent='No se pudo leer esa foto. Prueba con PNG o JPG.';q('mt-photo').value='';update();};img.src=url;
 };
 function filename(){return s.format==='sticker'?'GameQuiz-sticker.png':'GameQuiz-meme.png';}
 function savePNG(b,name){const url=URL.createObjectURL(b);exportURLs.add(url);const a=document.createElement('a');a.href=url;a.download=name;a.rel='noopener';document.body.append(a);a.click();a.remove();setTimeout(()=>{URL.revokeObjectURL(url);exportURLs.delete(url);},1500);}
 download.onclick=()=>{if(blob){savePNG(blob,filename());status.textContent='Imagen preparada para guardar.';}};
 share.onclick=async()=>{if(!blob)return;const b=blob,name=filename();
  try{if(typeof File!=='function')throw Error('No disponible');const file=new File([b],name,{type:'image/png'});if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){await navigator.share({title:'Mi creación · GameQuiz',files:[file]});return;}}
  catch(err){if(err?.name==='AbortError')return;}
  if(!dead){savePNG(b,name);status.textContent='Tu navegador no permite compartir archivos directamente. Guardamos el PNG para que puedas enviarlo.';}
 };
 q('mt-reset').onclick=()=>{s=DEFAULT();clearPhoto();bind();update();};
 update();
 return {destroy(){dead=true;++request;++revision;if(frame)cancelAnimationFrame(frame);if(encodeTimer)clearTimeout(encodeTimer);for(const url of exportURLs)URL.revokeObjectURL(url);exportURLs.clear();blob=photo=null;drag=null;canvas.width=canvas.height=1;}};
}
