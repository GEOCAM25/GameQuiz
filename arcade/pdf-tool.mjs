// PDF bytes and parsed documents exist only in this browser session.
export const PDF_LIMITS=Object.freeze({files:12,fileBytes:25*1024*1024,totalBytes:60*1024*1024,pages:200,exportPages:400,exportBytes:80*1024*1024});
const angle=a=>((a%360)+360)%360;
const mb=n=>(n/1024/1024).toFixed(n>=10*1024*1024?0:1)+' MB';
const cleanName=s=>String(s||'documento').replace(/\.pdf$/i,'').replace(/[^\p{L}\p{N} ._-]/gu,'').trim().slice(0,64)||'documento';
export function parsePdfRanges(text,count){
 const raw=String(text).trim();if(!raw||!Number.isInteger(count)||count<1)throw Error('Escribe un rango válido.');
 const groups=raw.split(';');if(groups.length>12)throw Error('Máximo 12 archivos de salida.');
 const ranges=groups.map(g=>{
 const result=[],seen=new Set();
 for(const part of g.split(',')){
 const m=part.trim().match(/^(\d+)\s*(?:-\s*(\d+))?$/);if(!m)throw Error('Usa números y rangos, por ejemplo: 1-3,5; 4.');
 const a=Number(m[1]),b=Number(m[2]||m[1]);if(a<1||b<a||b>count)throw Error('Los rangos deben estar entre 1 y '+count+'.');
 for(let i=a;i<=b;i++){if(seen.has(i))throw Error('Una página se repite dentro del mismo rango.');seen.add(i);result.push(i-1);}
 }return result;
 });
 if(ranges.reduce((n,g)=>n+g.length,0)>PDF_LIMITS.exportPages)throw Error('Máximo 400 páginas acumuladas entre todos los PDF de salida.');
 return ranges;
}
export async function readPdfSource(bytes,name,id){
 const {PDFDocument}=await import('./vendor/pdf-lib.mjs');
 if(!bytes?.length||bytes.length>PDF_LIMITS.fileBytes)throw Error('Archivo vacío o superior a 25 MB.');
 let doc;
 try{doc=await PDFDocument.load(bytes,{updateMetadata:false,throwOnInvalidObject:true});}
 catch(e){throw Error(/encrypt|password/i.test(String(e))?'PDF cifrado o protegido con contraseña: desbloquéalo primero.':'No se pudo leer el PDF. Puede estar dañado o no ser un PDF válido.');}
 try{
 const pg=doc.getPages();if(!pg.length||pg.length>PDF_LIMITS.pages)throw Error('El PDF debe tener entre 1 y 200 páginas.');
 return {id,name: String(name||'Documento'),size:bytes.length,doc,pages:pg.map((p,index)=>({...p.getSize(),source:id,index,baseAngle:angle(p.getRotation().angle),rotation:0,selected:true}))};
 }catch(e){throw Error(String(e.message||e));}
}
export async function buildPdf(sources,refs,title='Documento'){
 const {PDFDocument,degrees}=await import('./vendor/pdf-lib.mjs');
 if(!refs.length||refs.length>PDF_LIMITS.pages)throw Error('Selecciona entre 1 y 200 páginas.');
 const out=await PDFDocument.create();out.setTitle(title);out.setCreator('GameQuiz');
 // Copy shared resources together for each source; add pages in global requested order.
 const grouped=new Map(), copied=new Map();
 refs.forEach((ref,pos)=>{if(!Number.isInteger(ref.index)||ref.index<0||!Number.isInteger(ref.rotation)||ref.rotation%90!==0)throw Error('Página o rotación inválida.');if(!grouped.has(ref.source))grouped.set(ref.source,[]);grouped.get(ref.source).push({ref,pos});});
 for(const [id,items] of grouped){
 const s=sources.find(x=>x.id===id);if(!s||items.some(x=>x.ref.index>=s.doc.getPageCount()))throw Error('Falta el PDF original de una página.');
 const ps=await out.copyPages(s.doc,items.map(x=>x.ref.index));
 items.forEach(({ref,pos},i)=>{const p=ps[i];p.setRotation(degrees(angle(p.getRotation().angle+ref.rotation)));copied.set(pos,p);});
 }refs.forEach((_,pos)=>out.addPage(copied.get(pos)));
 return out.save();
}
export function movePdfPage(pages,from,to){if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=pages.length||to>=pages.length)throw Error('Orden inválido.');const next=[...pages];next.splice(to,0,next.splice(from,1)[0]);return next;}
export function renderPdfTool(root){
 root.innerHTML=`<section class="gqp-card"><header class="gqp-head"><img src="./arcade/media/tool-pdf.svg" alt=""><div><small>DOCUMENTOS · PRIVADO</small><h2>Herramientas PDF</h2><p>Une archivos, separa rangos, ordena y gira páginas.</p></div></header><label class="gqp-drop"><span>＋</span><strong>Añadir archivos PDF</strong><small>Hasta 12 archivos · 60 MB en total · 200 páginas</small><input type="file" accept="application/pdf,.pdf" multiple data-pdf="upload"></label><p class="gqp-privacy">🔒 El procesamiento es local, incluso sin conexión. No se suben archivos ni se guardan en la nube.</p><p role="status" aria-live="polite" data-pdf="status" class="gqp-status"></p><div data-pdf="empty" class="gqp-empty">Agrega uno o más PDF para comenzar.</div><div data-pdf="workspace" hidden><section class="gqp-block"><div class="gqp-line"><h3>Archivos originales</h3><button data-pdf="clear" class="gqp-quiet">Limpiar todo</button></div><div data-pdf="sources"></div></section><section class="gqp-block"><div class="gqp-line"><h3>Organizar páginas</h3><output data-pdf="count"></output></div><p class="gqp-help">Marca las páginas que quieres exportar. Cambia su orden con las flechas o gira cada hoja. El icono indica su orientación y no muestra el contenido.</p><div class="gqp-actions"><button data-pdf="all">Marcar todas</button><button data-pdf="none">Desmarcar</button><button data-pdf="rotate">↻ Girar marcadas</button><button data-pdf="remove">Quitar marcadas</button></div><div data-pdf="pages" class="gqp-pages"></div></section><section class="gqp-block"><h3>Exportar PDF</h3><label>Nombre del archivo<input data-pdf="name" maxlength="64" value="Mi documento"></label><div class="gqp-modes" role="group" aria-label="Salida"><button data-pdf="combine" aria-pressed="true">Unir / extraer marcadas</button><button data-pdf="split" aria-pressed="false">Separar por rangos</button></div><label data-pdf="rangebox" hidden>Rangos de salida<input data-pdf="ranges" placeholder="1-3,5; 4" inputmode="text"><small>Usa los números del orden actual (no las páginas originales). Ejemplo: 1-3,5; 4 genera dos PDF. En este modo se usan tanto páginas marcadas como desmarcadas.</small></label><button data-pdf="prepare" class="gqp-primary">Generar PDF</button><div data-pdf="results" class="gqp-results"></div><p class="gqp-help">Conserva el contenido de página sin convertirlo a imagen. Formularios interactivos, firmas y marcadores pueden no conservarse.</p></section></div></section>`;
 const $=key=>root.querySelector('[data-pdf="'+key+'"]');let sources=[],pages=[],output=[],urls=new Set(),sourceURLs=new Map(),busy=false,dead=false,mode='combine',id=0;
 const status=s=>{if(!dead)$('status').textContent=s;};
 function clearOutput(){for(const u of urls)URL.revokeObjectURL(u);urls.clear();output=[];$('results').replaceChildren();}
 function button(text,fn,label){const b=document.createElement('button');b.type='button';b.textContent=text;if(label)b.setAttribute('aria-label',label);b.onclick=fn;b.disabled=busy;return b;}
 function draw(){
 if(dead)return;const exists=sources.length>0;$('workspace').hidden=!exists;$('empty').hidden=exists;$('upload').disabled=busy||sources.length>=PDF_LIMITS.files;$('count').textContent=pages.filter(p=>p.selected).length+' / '+pages.length;
 for(const k of ['clear','all','none','rotate','remove','combine','split','prepare'])$(k).disabled=busy;for(const k of ['name','ranges'])$(k).disabled=busy;
 $('prepare').disabled=busy||!pages.length||(mode==='combine'&&!pages.some(p=>p.selected));
 $('sources').replaceChildren();
 sources.forEach(s=>{const div=document.createElement('div');div.className='gqp-source';const text=document.createElement('span');text.textContent=s.name+' · '+s.pages.length+' págs · '+mb(s.size);div.append(text);const view=document.createElement('a');view.className='gqp-open';view.href=sourceURLs.get(s.id);view.target='_blank';view.rel='noopener noreferrer';view.textContent='Ver original ↗';div.append(view,button('Quitar',()=>{if(!confirm('¿Quitar todas las páginas de este archivo?'))return;pages=pages.filter(p=>p.source!==s.id);sources=sources.filter(x=>x!==s);const url=sourceURLs.get(s.id);if(url)URL.revokeObjectURL(url);sourceURLs.delete(s.id);changed();},'Quitar '+s.name));$('sources').append(div);});
 $('pages').replaceChildren();pages.forEach((p,i)=>{
 const s=sources.find(x=>x.id===p.source),row=document.createElement('article');row.className='gqp-page';row.classList.toggle('gqp-selected',p.selected);
 const select=document.createElement('input');select.type='checkbox';select.checked=p.selected;select.disabled=busy;select.setAttribute('aria-label','Marcar página '+(i+1));select.onchange=()=>{p.selected=select.checked;changed();};
 const tile=document.createElement('div');tile.className='gqp-pageicon';const paper=document.createElement('span');paper.textContent='PDF';const sideways=(angle(p.baseAngle+p.rotation)%180)!==0;paper.style.aspectRatio=String(Math.max(.6,Math.min(1.6,sideways?p.height/p.width:p.width/p.height)));tile.append(paper);
 const details=document.createElement('div');details.className='gqp-details'; const title=document.createElement('strong');title.textContent=(i+1)+'. '+s.name;const sub=document.createElement('small');sub.textContent='Página original '+(p.index+1)+' · '+Math.round(p.width)+' × '+Math.round(p.height)+' pt · '+angle(p.baseAngle+p.rotation)+'°';details.append(title,sub);
 const actions=document.createElement('div');actions.className='gqp-row-actions';const up=button('↑',()=>{pages=movePdfPage(pages,i,i-1);changed();},'Subir página '+(i+1));up.disabled=busy||i===0;const down=button('↓',()=>{pages=movePdfPage(pages,i,i+1);changed();},'Bajar página '+(i+1));down.disabled=busy||i===pages.length-1;const inspect=document.createElement('a');inspect.className='gqp-open';inspect.href=sourceURLs.get(s.id)+'#page='+(p.index+1);inspect.target='_blank';inspect.rel='noopener noreferrer';inspect.textContent='Ver ↗';inspect.setAttribute('aria-label','Ver página original '+(p.index+1)+' de '+s.name);actions.append(up,down,button('↻',()=>{p.rotation=angle(p.rotation+90);changed();},'Girar página '+(i+1)),button('×',()=>{pages.splice(i,1);changed();},'Quitar página '+(i+1)),inspect);
 row.append(select,tile,details,actions);$('pages').append(row);
 });
 }
 function changed(){clearOutput();draw();}
 $('upload').onchange=async e=>{const list=Array.from(e.target.files||[]);e.target.value='';if(busy||!list.length)return;busy=true;clearOutput();draw();const errors=[];let added=0;for(const f of list){
 if(dead)break;try{if(!(/\.pdf$/i.test(f.name)||f.type==='application/pdf'))throw Error('Elige únicamente archivos PDF.');if(f.size>PDF_LIMITS.fileBytes||f.size<1)throw Error('Máximo 25 MB por archivo.');if(sources.length>=PDF_LIMITS.files||sources.reduce((a,x)=>a+x.size,0)+f.size>PDF_LIMITS.totalBytes)throw Error('Se alcanzó el límite de archivos o peso total.');const src=await readPdfSource(new Uint8Array(await f.arrayBuffer()),f.name,++id);if(dead)break;if(pages.length+src.pages.length>PDF_LIMITS.pages)throw Error('Máximo 200 páginas.');sourceURLs.set(src.id,URL.createObjectURL(f));sources.push(src);pages.push(...src.pages.map(p=>({...p})));added++;}catch(err){errors.push(f.name+': '+err.message);}
 }busy=false;draw();status((added?added+' PDF añadido(s). ':'')+errors.join(' '));};
 $('all').onclick=()=>{pages.forEach(p=>p.selected=true);changed();};$('none').onclick=()=>{pages.forEach(p=>p.selected=false);changed();};
 $('rotate').onclick=()=>{pages.filter(p=>p.selected).forEach(p=>p.rotation=angle(p.rotation+90));changed();};
 $('remove').onclick=()=>{if(pages.some(p=>p.selected)&&confirm('¿Quitar las páginas marcadas?')){pages=pages.filter(p=>!p.selected);changed();}};
 $('clear').onclick=()=>{if(confirm('¿Limpiar todos los archivos?')){for(const u of sourceURLs.values())URL.revokeObjectURL(u);sourceURLs.clear();sources=[];pages=[];changed();status('Archivos retirados.');}};
 function setMode(m){mode=m;$('rangebox').hidden=m!=='split';$('combine').setAttribute('aria-pressed',String(m==='combine'));$('split').setAttribute('aria-pressed',String(m==='split'));changed();}
 $('combine').onclick=()=>setMode('combine');$('split').onclick=()=>setMode('split');$('name').oninput=clearOutput;$('ranges').oninput=clearOutput;
 $('prepare').onclick=async()=>{
 if(busy)return;clearOutput();busy=true;draw();status('Generando archivos…');
 try{const groups=mode==='combine'?[pages.filter(p=>p.selected)]:parsePdfRanges($('ranges').value,pages.length).map(g=>g.map(i=>pages[i]));const name=cleanName($('name').value);let totalOutput=0;
 for(let i=0;i<groups.length;i++){const bytes=await buildPdf(sources,groups[i],name);if(dead)return;totalOutput+=bytes.byteLength;if(totalOutput>PDF_LIMITS.exportBytes)throw Error('La salida supera 80 MB en total. Separa menos páginas por vez.');const filename=name+(groups.length>1?' - '+(i+1):'')+'.pdf';const blob=new Blob([bytes],{type:'application/pdf'}),url=URL.createObjectURL(blob);urls.add(url);output.push({filename,blob,url,count:groups[i].length});}
 if(dead)return;showResults();status(groups.length+' PDF listo(s) para descargar o compartir.');
 }catch(err){if(!dead){clearOutput();status(err.message||'No se pudo exportar el PDF.');}}finally{busy=false;draw();}
 };
 function showResults(){
 $('results').replaceChildren();output.forEach(o=>{const row=document.createElement('article');row.className='gqp-result';const title=document.createElement('strong');title.textContent=o.filename;const sub=document.createElement('small');sub.textContent=o.count+' páginas · '+mb(o.blob.size);const anchor=document.createElement('a');anchor.href=o.url;anchor.download=o.filename;anchor.textContent='⬇ Descargar';const share=button('Compartir',async()=>{const f=new File([o.blob],o.filename,{type:'application/pdf'});if(navigator.canShare?.({files:[f]})&&navigator.share){try{await navigator.share({files:[f],title:o.filename});return;}catch(e){if(e.name==='AbortError')return;}}anchor.click();status('PDF descargado. Puedes adjuntarlo desde Archivos.');});share.disabled=false;row.append(title,sub,anchor,share);$('results').append(row);});
 }
 draw();return {destroy(){dead=true;for(const u of urls)URL.revokeObjectURL(u);urls.clear();for(const u of sourceURLs.values())URL.revokeObjectURL(u);sourceURLs.clear();sources=[];pages=[];output=[];}};
}
