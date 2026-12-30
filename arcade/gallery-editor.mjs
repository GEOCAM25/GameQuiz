import {GALLERY_INK_LIMIT,galleryWireValid,galleryHasInk} from './gallery-rules.mjs'
import {GALLERY_PALETTE,GALLERY_COLOR_NAMES,galleryPoint,galleryShape,galleryHistory} from './gallery-editor-core.mjs'
import {galleryLiveRenderer,galleryVisible} from './gallery-render.mjs'
import {storage,toast} from './ui.mjs'
import {Audio} from './audio.mjs'
export const galleryCanvas='<canvas class="gallery-paper" width="640" height="640" aria-label="Lienzo de dibujo" aria-describedby="gallery-keys" tabindex="0"></canvas>'
export function galleryEditorHTML(){return '<div class="gallery-board"><div class="gallery-paper-wrap">'+galleryCanvas+'<i class="gallery-cursor" aria-hidden="true"></i></div><small id="gallery-keys" class="gallery-keys">Flechas para mover, espacio para trazar, Enter punto, Esc terminar.</small></div><div class="gallery-palette-wrap"><div class="gallery-palette" role="group" aria-label="Colores">'+GALLERY_PALETTE.slice(0,8).map((c,i)=>'<button data-pig="'+i+'" aria-label="'+GALLERY_COLOR_NAMES[i]+'" style="--pig:'+c+'" aria-pressed="'+(i===0)+'">'+(i===8?'⌫':'')+'</button>').join('')+'</div><button class="gallery-eraser" data-pig="8" aria-label="Goma" aria-pressed="false">⌫</button></div><div class="gallery-tools"><label>Forma<select data-shape aria-label="Herramienta"><option value="free">Lápiz libre</option><option value="line">Línea</option><option value="rect">Rectángulo</option><option value="oval">Óvalo</option></select></label><label>Grosor<select data-width aria-label="Grosor"><option value="0">Fino</option><option value="1" selected>Normal</option><option value="2">Grueso</option></select></label><button data-grid aria-pressed="false">Cuadrícula</button></div><div class="gallery-tools gallery-actions"><button data-undo aria-label="Deshacer último trazo">↶</button><button data-redo aria-label="Rehacer último trazo">↷</button><button data-clear>Limpiar</button></div><div class="gallery-budget"><span>Capacidad</span><progress value="0" max="100" aria-label="Capacidad del lienzo"></progress><b>0%</b></div>'}
export function galleryEditor(root,initial=[],onChange=()=>{}){
 const $=q=>root.querySelector(q),canvas=$('.gallery-paper'),cursor=$('.gallery-cursor'),history=galleryHistory(initial),renderer=galleryLiveRenderer(canvas),controller=new AbortController(),on=(el,type,fn)=>el.addEventListener(type,fn,{signal:controller.signal})
 const pref=storage.get('gq-gallery-brush-v2',{}),valid=(v,max,d)=>Number.isInteger(v)&&v>=0&&v<=max?v:d
 let pig=valid(pref?.pig,7,0),width=valid(pref?.width,2,1),shape=['free','line','rect','oval'].includes(pref?.shape)?pref.shape:'free',grid=storage.get('gq-gallery-grid-v2',false)===true,pointer=null,start='',last='',raf=null,visible=false,locked=false,dead=false,kx=.5,ky=.5
 function savePref(){storage.set('gq-gallery-brush-v2',{pig:pig===8?0:pig,width,shape})}
 function setPressed(attr,value){for(const b of root.querySelectorAll('[data-'+attr+']'))b.setAttribute('aria-pressed',String(+b.dataset[attr]===value))}
 function budget(){const n=Math.min(100,Math.round((GALLERY_INK_LIMIT-history.remaining)*100/GALLERY_INK_LIMIT));$('.gallery-budget progress').value=n;$('.gallery-budget b').textContent=n+'%';$('.gallery-budget').classList.toggle('warning',n>=90);return n}
 function paint(){raf=null;renderer.paint(history.lines,history.active);budget()}
 function schedule(){if(raf==null)raf=requestAnimationFrame(paint)}
 function sync(active=history.active){
  if(!active){cancelAnimationFrame(raf);raf=null;renderer.paint(history.lines,false);visible=galleryVisible(canvas)&&galleryHasInk(history.lines)}
  for(const x of root.querySelectorAll('[data-pig],[data-shape],[data-width],[data-grid]'))x.disabled=active||locked;
  $('[data-undo]').disabled=locked||!history.canUndo;$('[data-redo]').disabled=locked||!history.canRedo;$('[data-clear]').disabled=locked||active||!history.lines.length;
  onChange(history.lines.slice(),{active,visible:!active&&visible,locked,percent:budget()})
 }
 const showGrid=()=>{canvas.classList.toggle('guide',grid);$('[data-grid]').setAttribute('aria-pressed',String(grid))}
 for(const b of root.querySelectorAll('[data-pig]'))b.onclick=()=>{if(locked||history.active)return;pig=+b.dataset.pig;setPressed('pig',pig);savePref()}
 $('[data-shape]').onchange=e=>{if(!locked&&!history.active){shape=e.target.value;savePref()}}
 $('[data-width]').onchange=e=>{if(!locked&&!history.active){width=+e.target.value;savePref()}}
 $('[data-grid]').onclick=()=>{grid=!grid;storage.set('gq-gallery-grid-v2',grid);showGrid()}
 $('[data-undo]').onclick=()=>{if(!locked&&history.undo()){Audio.sfx('tap');sync()}}
 $('[data-redo]').onclick=()=>{if(!locked&&history.redo()){Audio.sfx('tap');sync()}}
 $('[data-clear]').onclick=()=>{if(!locked&&history.clear()){Audio.sfx('tap');sync()}}
 function point(e){const r=canvas.getBoundingClientRect();return galleryPoint((e.clientX-r.left)/Math.max(1,r.width),(e.clientY-r.top)/Math.max(1,r.height))}
 function begin(id,p){if(dead||locked||pointer!==null)return false;if(!history.begin(''+pig+width,p)){toast('Lienzo lleno. Deshaz un trazo.');return false}pointer=id;start=last=p;sync(true);schedule();return true}
 function move(p){if(p===last)return;if(shape==='free'){if(history.extend(p)){last=p;schedule()}}else{const points=galleryShape(shape,start,p);if(history.shape(points)){last=p;schedule()}}}
 function updateCursor(){cursor.style.left=kx*100+'%';cursor.style.top=ky*100+'%';cursor.classList.toggle('inking',pointer==='keyboard')}
 function finish(e){if(pointer===null||e&&pointer!==e.pointerId)return;if(e?.type==='pointerup'&&Number.isFinite(e.clientX))move(point(e));pointer=null;history.end();sync(false);updateCursor();Audio.sfx(pig===8?'art-erase':'art-stroke')}
 canvas.onpointerdown=e=>{if(pointer==='keyboard')finish();cursor.classList.remove('active');if(e.button!==0||!begin(e.pointerId,point(e)))return;e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch{}}
 canvas.onpointermove=e=>{if(e.pointerId!==pointer||locked)return;const samples=e.getCoalescedEvents?.()||[];if(shape==='free')for(const x of samples.length?samples:[e])move(point(x));else move(point(e))}
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=finish;on(window,'pointerup',finish);on(window,'pointercancel',finish)
 on(canvas,'focus',updateCursor);on(canvas,'blur',()=>{if(pointer==='keyboard')finish();cursor.classList.remove('active')})
 on(canvas,'keydown',e=>{
  if(dead||locked||e.ctrlKey||e.metaKey||e.altKey||(pointer!==null&&pointer!=='keyboard'))return;
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter','Escape'].includes(e.key))return;
  e.preventDefault();cursor.classList.add('active')
  if(e.key===' '&&!e.repeat){if(pointer==='keyboard')finish();else begin('keyboard',galleryPoint(kx,ky))}
  else if(e.key==='Enter'&&!e.repeat){if(pointer==='keyboard')finish();else if(begin('keyboard',galleryPoint(kx,ky)))finish()}
  else if(e.key==='Escape'){if(pointer==='keyboard')finish()}
  else if(e.key.startsWith('Arrow')){const d=e.shiftKey?.045:.012;kx=Math.max(.015,Math.min(.985,kx+(e.key==='ArrowRight'?d:e.key==='ArrowLeft'?-d:0)));ky=Math.max(.015,Math.min(.985,ky+(e.key==='ArrowDown'?d:e.key==='ArrowUp'?-d:0)));if(pointer==='keyboard')move(galleryPoint(kx,ky))}
  updateCursor()
 })
 on(document,'keydown',e=>{if(locked||history.active||document.querySelector('dialog[open]')||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName))return;if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();const redo=e.key.toLowerCase()==='y'||e.shiftKey;if(redo?history.redo():history.undo())sync()}})
 setPressed('pig',pig);$('[data-shape]').value=shape;$('[data-width]').value=String(width);showGrid();sync()
 return {read:()=>history.lines.slice(),visible:()=>!history.active&&visible,finish:()=>finish(),lock(v){if(v)finish();locked=Boolean(v);sync();canvas.setAttribute('aria-disabled',String(locked))},
 destroy(){if(dead)return;finish();dead=true;canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=null;controller.abort();cancelAnimationFrame(raf)}}
}
