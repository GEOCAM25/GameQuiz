// All document pixels stay within the current browser session.
export const SCAN_LIMITS=Object.freeze({pages:12,fileBytes:20*1024*1024,sourcePixels:40_000_000,sourceEdge:10000,workingEdge:2400,totalBytes:64*1024*1024});
export const SCAN_QUALITY={draft:{edge:1100,jpeg:.68},normal:{edge:1700,jpeg:.83},high:{edge:2400,jpeg:.94}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const fullScanQuad=()=>[[0,0],[1,0],[1,1],[0,1]];
export function validScanFile(file){return !!file&&['image/jpeg','image/png','image/webp'].includes(String(file.type).toLowerCase())&&file.size>0&&file.size<=SCAN_LIMITS.fileBytes;}
export function validScanDimensions(w,h){return Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=SCAN_LIMITS.sourceEdge&&h<=SCAN_LIMITS.sourceEdge&&w*h<=SCAN_LIMITS.sourcePixels;}
export function validScanQuad(q){
 if(!Array.isArray(q)||q.length!==4||!q.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1)))return false;
 for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],c=q[(i+2)%4];if((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])<.003)return false;}
 return true;
}
// Projective map from the output unit square onto the source quadrilateral.
export function scanHomography(q){
 if(!validScanQuad(q))throw new RangeError('Recorte inválido');
 const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q;
 const dx1=x1-x2,dx2=x3-x2,dx3=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,dy3=y0-y1+y2-y3,den=dx1*dy2-dx2*dy1;
 const g=(dx3*dy2-dx2*dy3)/den,h=(dx1*dy3-dx3*dy1)/den;
 return [x1-x0+g*x1,x3-x0+h*x3,x0,y1-y0+g*y1,y3-y0+h*y3,y0,g,h];
}
export function scanProject(H,u,v){const d=H[6]*u+H[7]*v+1;return [(H[0]*u+H[1]*v+H[2])/d,(H[3]*u+H[4]*v+H[5])/d];}
export function scanOutputSize(q,w,h,edge=2400){
 const d=(a,b)=>Math.hypot((a[0]-b[0])*w,(a[1]-b[1])*h);
 const W=Math.max(d(q[0],q[1]),d(q[2],q[3])),H=Math.max(d(q[0],q[3]),d(q[1],q[2])),scale=Math.min(1,edge/Math.max(W,H));
 return [Math.max(1,Math.round(W*scale)),Math.max(1,Math.round(H*scale))];
}
export function scanPageLayout(w,h,format){
 const landscape=w>h;let page=format==='a4'?[595.28,841.89]:format==='letter'?[612,792]:[w*.5,h*.5];
 if(format!=='fit'&&landscape)page.reverse();
 const pad=format==='fit'?0:14,scale=Math.min((page[0]-pad*2)/w,(page[1]-pad*2)/h);
 return {page,width:w*scale,height:h*scale,x:(page[0]-w*scale)/2,y:(page[1]-h*scale)/2};
}
export async function buildScanPDF(pages,format='a4'){
 const {PDFDocument}=await import('./vendor/pdf-lib.mjs');const pdf=await PDFDocument.create();pdf.setTitle('Documentos escaneados');pdf.setCreator('GameQuiz');
 for(const bytes of pages){const image=await pdf.embedJpg(bytes),box=scanPageLayout(image.width,image.height,format);const p=pdf.addPage(box.page);p.drawImage(image,{x:box.x,y:box.y,width:box.width,height:box.height});}
 return pdf.save();
}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function resetCanvas(c){if(c){c.width=1;c.height=1;}}
function encode(c,quality){return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('No se pudo conservar la imagen.')),'image/jpeg',quality));}
function loadPhoto(blob){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(blob),img=new Image();img.onload=()=>{URL.revokeObjectURL(url);resolve(img);};img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('No se pudo abrir la foto. Usa JPEG, PNG o WebP.'));};img.src=url;});}
async function prepareScanPhoto(file){
 if(!validScanFile(file))throw Error('Formato no compatible o foto demasiado grande (máximo 20 MB). En iPhone, convierte HEIC a JPEG o usa el botón Cámara.');
 const img=await loadPhoto(file);if(!validScanDimensions(img.naturalWidth,img.naturalHeight))throw Error('La foto supera 40 megapíxeles o 10.000 píxeles de lado.');
 const s=Math.min(1,SCAN_LIMITS.workingEdge/Math.max(img.naturalWidth,img.naturalHeight)),c=canvas(Math.max(1,Math.round(img.naturalWidth*s)),Math.max(1,Math.round(img.naturalHeight*s))),ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
 try{return await encode(c,.94);}finally{resetCanvas(c);}
}
function rectified(img,page,maxEdge){
 const W=img.naturalWidth,H=img.naturalHeight,src=canvas(W,H);
 let dst,rot;
 try{
 const cx=src.getContext('2d',{willReadFrequently:true});cx.drawImage(img,0,0);const pixels=cx.getImageData(0,0,W,H).data, [w,h]=scanOutputSize(page.quad,W,H,maxEdge);dst=canvas(w,h);const dx=dst.getContext('2d'),out=dx.createImageData(w,h),d=out.data,Hm=scanHomography(page.quad);
 const contrast=(100+page.contrast)/100;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const u=(x+.5)/w,v=(y+.5)/h,div=Hm[6]*u+Hm[7]*v+1;
 const sx=clamp((Hm[0]*u+Hm[1]*v+Hm[2])/div*(W-1),0,W-1),sy=clamp((Hm[3]*u+Hm[4]*v+Hm[5])/div*(H-1),0,H-1);
 const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy,ix2=Math.min(ix+1,W-1),iy2=Math.min(iy+1,H-1);
 const i=(y*w+x)*4,a=(iy*W+ix)*4,b=(iy*W+ix2)*4,c=(iy2*W+ix)*4,e=(iy2*W+ix2)*4;
 for(let k=0;k<3;k++)d[i+k]=clamp((pixels[a+k]*(1-fx)*(1-fy)+pixels[b+k]*fx*(1-fy)+pixels[c+k]*(1-fx)*fy+pixels[e+k]*fx*fy-128)*contrast+128,0,255);
 if(page.filter!=='color'){let lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];if(page.filter==='bw')lum=lum>=155?255:0;d[i]=d[i+1]=d[i+2]=lum;}
 d[i+3]=255;
 }
 dx.putImageData(out,0,0);
 if(!page.rotate){const result=dst;dst=null;return result;}
 rot=canvas(page.rotate%2?h:w,page.rotate%2?w:h);const ctx=rot.getContext('2d');ctx.translate(rot.width/2,rot.height/2);ctx.rotate(page.rotate*Math.PI/2);ctx.drawImage(dst,-w/2,-h/2);const result=rot;rot=null;return result;
 }finally{resetCanvas(src);resetCanvas(dst);resetCanvas(rot);}
}
const safeName=s=>String(s||'documentos').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,64)||'documentos';
export function renderScannerTool(root){
 root.innerHTML=`<section class="sc-card"><header class="sc-heading"><img src="./arcade/media/tool-scanner.svg" alt=""><div><small>DOCUMENTOS · PRIVADO</small><h2>Escáner de documentos</h2><p>Fotografía, corrige la perspectiva y guarda todas tus páginas en un PDF.</p></div></header><div class="sc-actions"><label class="sc-primary">📷 Cámara<input data-sc="camera" type="file" accept="image/jpeg,image/png,image/webp" capture="environment"></label><label>＋ Añadir fotos<input data-sc="upload" type="file" multiple accept="image/jpeg,image/png,image/webp"></label></div><p class="sc-help">Hasta 12 páginas. JPEG, PNG o WebP. HEIC no está admitido directamente; usa Cámara o convierte a JPEG. Tus fotos no salen del dispositivo ni se guardan en la nube.</p><p class="sc-status" data-sc="status" role="status" aria-live="polite"></p><div data-sc="list" class="sc-list" aria-label="Páginas"></div><div data-sc="empty" class="sc-empty"><span>▤</span><strong>Tu documento comienza aquí</strong><p>Añade una foto de una hoja, boleta o apunte.</p></div><div data-sc="editor" class="sc-layout" hidden><section class="sc-preview"><div class="sc-tab" role="group" aria-label="Vista"><button data-sc="crop" aria-pressed="true">Recortar</button><button data-sc="preview" aria-pressed="false">Vista final</button></div><canvas data-sc="canvas" aria-label="Vista de documento"></canvas><p data-sc="hint" class="sc-help">Arrastra las cuatro esquinas sobre los bordes de la hoja.</p><div data-sc="corners" class="sc-corners"><label>Esquina<select data-sc="corner"><option value="0">Superior izquierda</option><option value="1">Superior derecha</option><option value="2">Inferior derecha</option><option value="3">Inferior izquierda</option></select></label><label>Horizontal <input data-sc="cornerX" type="range" min="0" max="100" step="1"></label><label>Vertical <input data-sc="cornerY" type="range" min="0" max="100" step="1"></label><button data-sc="reset">Restablecer recorte</button></div></section><section class="sc-control"><h3>Editar página <span data-sc="number"></span></h3><button data-sc="rotate">↻ Girar 90°</button><label>Acabado<select data-sc="filter"><option value="color">Color</option><option value="gray">Escala de grises</option><option value="bw">Blanco y negro</option></select></label><label>Contraste <output data-sc="contrastValue"></output><input data-sc="contrast" type="range" min="-40" max="100" value="10"></label><div class="sc-order"><button data-sc="up">↑ Subir</button><button data-sc="down">↓ Bajar</button><button data-sc="remove">Quitar</button></div><h3>Exportar PDF</h3><label>Nombre del archivo<input data-sc="name" type="text" maxlength="64" value="Mi documento"></label><label>Tamaño de hoja<select data-sc="format"><option value="a4">A4</option><option value="letter">Carta</option><option value="fit">Ajustado a la foto</option></select></label><label>Calidad<select data-sc="quality"><option value="draft">Ligera</option><option value="normal" selected>Normal</option><option value="high">Alta</option></select></label><button class="sc-primary" data-sc="download">⬇ Descargar PDF</button><button data-sc="share">Compartir PDF</button></section></div></section>`;
 const $=s=>root.querySelector('[data-sc="'+s+'"]'),c=$('canvas'),pages=[];let selected=0,img=null,view='crop',corner=0,drag=-1,serial=0,dead=false,busy=false,exporting=false,pendingURLs=new Map(),refreshTimer=0,prepared=null;
 const cur=()=>pages[selected], status=m=>{$('status').textContent=m;}, toggle=(el,v)=>{el.hidden=!v;};
 function buttons(){const has=pages.length>0&&!!img;for(const name of ['crop','preview','reset','rotate','filter','contrast','corner','cornerX','cornerY','remove','download','share'])$(name).disabled=!has||busy||exporting;$('up').disabled=!has||busy||exporting||selected===0;$('down').disabled=!has||busy||exporting||selected===pages.length-1;for(const n of ['camera','upload'])$(n).disabled=busy||exporting||pages.length>=SCAN_LIMITS.pages;}
 function showList(){
 const list=$('list');list.replaceChildren();pages.forEach((p,i)=>{const btn=document.createElement('button');btn.type='button';btn.className='sc-page';btn.setAttribute('aria-pressed',String(i===selected));btn.textContent='Página '+(i+1);btn.disabled=busy||exporting;btn.onclick=()=>select(i);list.append(btn);});toggle($('empty'),!pages.length);toggle($('editor'),!!pages.length);buttons();
 }
 function sync(){const p=cur();if(!p)return;$('number').textContent=String(selected+1);$('filter').value=p.filter;$('contrast').value=p.contrast;$('contrastValue').textContent=p.contrast+'%';$('corner').value=corner;$('cornerX').value=Math.round(p.quad[corner][0]*100);$('cornerY').value=Math.round(p.quad[corner][1]*100);$('crop').setAttribute('aria-pressed',String(view==='crop'));$('preview').setAttribute('aria-pressed',String(view==='preview'));toggle($('corners'),view==='crop');$('hint').textContent=view==='crop'?'Arrastra las cuatro esquinas sobre los bordes de la hoja.':'Vista previa del documento corregido. Los cambios se aplicarán al PDF.';}
 function paint(){
 clearTimeout(refreshTimer);if(dead||!img||!cur())return;const p=cur();
 if(view==='preview'){
 try{const out=rectified(img,p,720);c.width=out.width;c.height=out.height;c.getContext('2d').drawImage(out,0,0);resetCanvas(out);}catch(e){status(e.message||'No se pudo crear la vista previa.');}return;}
 const scale=Math.min(1,880/Math.max(img.naturalWidth,img.naturalHeight));c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=c.getContext('2d');ctx.drawImage(img,0,0,c.width,c.height);
 const points=p.quad.map(([x,y])=>[x*(c.width-1),y*(c.height-1)]),line=Math.max(2,c.width/200),r=Math.max(7,c.width/37);
 ctx.strokeStyle='#20ecbb';ctx.lineWidth=line;ctx.fillStyle='#12204542';ctx.beginPath();ctx.rect(0,0,c.width,c.height);ctx.moveTo(...points[0]);for(const pt of points.slice(1))ctx.lineTo(...pt);ctx.closePath();ctx.fill('evenodd');ctx.beginPath();ctx.moveTo(...points[0]);for(const pt of points.slice(1))ctx.lineTo(...pt);ctx.closePath();ctx.stroke();
 points.forEach(([x,y],i)=>{ctx.beginPath();ctx.arc(clamp(x,r,c.width-r),clamp(y,r,c.height-r),r,0,Math.PI*2);ctx.fillStyle=i===corner?'#ffdb4f':'#13c9af';ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=line;ctx.stroke();});
 }
 function schedulePaint(){clearTimeout(refreshTimer);refreshTimer=setTimeout(paint,view==='preview'?90:0);}
 async function select(i){if(dead||!pages[i])return;selected=i;img=null;view='crop';corner=0;const n=++serial;showList();sync();try{const decoded=await loadPhoto(cur().blob);if(dead||n!==serial)return;img=decoded;paint();buttons();}catch(e){if(!dead&&n===serial)status(e.message);}}
 async function add(files){if(busy||exporting)return;busy=true;showList();const first=pages.length,errs=[];let total=pages.reduce((a,p)=>a+p.blob.size,0);
 for(const file of Array.from(files)){if(dead)break;if(pages.length>=SCAN_LIMITS.pages){errs.push('Máximo 12 páginas.');break;}status('Preparando foto '+(pages.length+1)+'…');try{const b=await prepareScanPhoto(file);if(dead)break;if(total+b.size>SCAN_LIMITS.totalBytes){errs.push('Documento demasiado grande; crea un segundo PDF.');break;}total+=b.size;pages.push({blob:b,quad:fullScanQuad(),rotate:0,filter:'color',contrast:10});}catch(e){errs.push(e.message);}await new Promise(r=>setTimeout(r,0));}
 if(dead)return;busy=false;if(pages.length>first)await select(first);else showList();status(errs.length?errs[0]:pages.length+' páginas listas.');}
 for(const n of ['camera','upload'])$(n).onchange=e=>{const files=Array.from(e.target.files||[]);e.target.value='';if(files.length)add(files);};
 $('crop').onclick=()=>{view='crop';sync();paint();};$('preview').onclick=()=>{view='preview';sync();paint();};
 $('rotate').onclick=()=>{cur().rotate=(cur().rotate+1)%4;view='preview';sync();paint();};
 $('filter').onchange=e=>{cur().filter=e.target.value;view='preview';sync();paint();};
 $('contrast').oninput=e=>{cur().contrast=Number(e.target.value);view='preview';sync();schedulePaint();};
 $('corner').onchange=e=>{corner=Number(e.target.value);sync();paint();};
 function moveCorner(x,y){prepared=null;const p=cur();if(!p)return;const q=p.quad.map(pt=>[...pt]);q[corner]=[clamp(x,0,1),clamp(y,0,1)];if(validScanQuad(q)){p.quad=q;sync();schedulePaint();}else sync();}
 $('cornerX').oninput=e=>moveCorner(Number(e.target.value)/100,cur().quad[corner][1]);$('cornerY').oninput=e=>moveCorner(cur().quad[corner][0],Number(e.target.value)/100);
 $('reset').onclick=()=>{cur().quad=fullScanQuad();sync();paint();};
 function position(e){const rect=c.getBoundingClientRect();return [(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height];}
 c.onpointerdown=e=>{if(view!=='crop'||!img||busy||exporting)return;const pt=position(e);const r=c.getBoundingClientRect();let best=52,nearest=-1;cur().quad.forEach((p,i)=>{const d=Math.hypot((p[0]-pt[0])*r.width,(p[1]-pt[1])*r.height);if(d<best){nearest=i;best=d;}});if(nearest<0)return;drag=e.pointerId;corner=nearest;c.setPointerCapture(e.pointerId);sync();paint();};
 c.onpointermove=e=>{if(drag!==e.pointerId||view!=='crop')return;moveCorner(...position(e));};c.onpointerup=c.onpointercancel=()=>{drag=-1;};
 function reorder(dir){const i=selected+dir;if(i<0||i>=pages.length)return;[pages[i],pages[selected]]=[pages[selected],pages[i]];selected=i;showList();sync();}
 $('up').onclick=()=>reorder(-1);$('down').onclick=()=>reorder(1);
 $('remove').onclick=()=>{pages.splice(selected,1);if(pages.length)select(Math.min(selected,pages.length-1));else{++serial;img=null;resetCanvas(c);showList();status('Añade una página nueva.');}};
 function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();pendingURLs.set(url,setTimeout(()=>{URL.revokeObjectURL(url);pendingURLs.delete(url);},60000));}
 async function exportPDF(share){
 if(exporting||busy||!pages.length)return;
 if(share&&prepared){const {blob,name}=prepared;try{const file=new File([blob],name,{type:'application/pdf'});await navigator.share({title:name,files:[file]});status('PDF compartido.');prepared=null;return;}catch(e){if(e?.name==='AbortError'){status('Se canceló compartir.');return;}prepared=null;download(blob,name);status('PDF descargado. Puedes compartirlo desde Archivos.');return;}}exporting=true;showList();let result;
 try{const quality=SCAN_QUALITY[$('quality').value],format=$('format').value,name=safeName($('name').value)+'.pdf',jpegs=[];
 for(let i=0;i<pages.length;i++){if(dead)return;status('Procesando página '+(i+1)+' de '+pages.length+'…');await new Promise(r=>setTimeout(r,20));const pic=await loadPhoto(pages[i].blob),out=rectified(pic,pages[i],quality.edge);try{jpegs.push(new Uint8Array(await (await encode(out,quality.jpeg)).arrayBuffer()));}finally{resetCanvas(out);}}
 if(dead)return;status('Generando PDF…');result=new Blob([await buildScanPDF(jpegs,format)],{type:'application/pdf'});if(dead)return;
 if(share){try{const file=new File([result],name,{type:'application/pdf'});if(navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){await navigator.share({title:name,files:[file]});status('PDF compartido.');return;}}catch(e){if(e?.name==='AbortError'){status('Se canceló compartir.');return;}if(e?.name==='NotAllowedError'&&navigator.share){prepared={blob:result,name};status('PDF preparado. Pulsa Compartir PDF otra vez para abrir el menú del teléfono.');return;}}}
 download(result,name);status('PDF listo · '+Math.max(1,Math.round(result.size/1024))+' KB'+(share?' · Puedes compartirlo desde Archivos.':''));
 }catch(e){if(!dead)status('No se pudo crear el PDF. '+(e.message||''));}finally{exporting=false;if(!dead)showList();}
 }
 const invalidate=e=>{if(['camera','upload','rotate','filter','contrast','reset','up','down','remove','name','format','quality'].includes(e.target?.dataset?.sc))prepared=null;};
 root.addEventListener('click',invalidate);root.addEventListener('input',invalidate);root.addEventListener('change',invalidate);
 $('download').onclick=()=>exportPDF(false);$('share').onclick=()=>exportPDF(true);showList();
 return {destroy(){dead=true;++serial;prepared=null;root.removeEventListener('click',invalidate);root.removeEventListener('input',invalidate);root.removeEventListener('change',invalidate);clearTimeout(refreshTimer);for(const [url,t] of pendingURLs){clearTimeout(t);URL.revokeObjectURL(url);}pendingURLs.clear();pages.length=0;img=null;resetCanvas(c);root.replaceChildren();}};
}
