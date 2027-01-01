import {PARTS_COLORS,PARTS_COLOR_NAMES,PARTS_WIDTHS,PARTS_LAYER_LIMIT,PARTS_STROKE_LIMIT,partsPoint,partsHistory} from './parts-core.mjs'
import {partsLiveRenderer,partsVisible} from './parts-art.mjs'
import {storage,toast} from './ui.mjs'
import {Audio} from './audio.mjs'
export const partsCanvas='<canvas class="parts-paper" width="640" height="640" aria-label="Lienzo de dibujo" aria-describedby="parts-key-help" tabindex="0"></canvas>'
export function partsEditorHTML(guide=''){return '<div class="parts-board"><div class="parts-paper-wrap">'+partsCanvas+(guide?'<div class="parts-piece-guide" aria-hidden="true" hidden>'+guide+'</div>':'')+'<i class="parts-key-cursor" aria-hidden="true"></i></div><span id="parts-key-help" class="parts-key-help">Teclado: flechas mueven el cursor, espacio inicia o termina el trazo, Enter dibuja un punto, Esc termina.</span></div><div class="parts-palette" role="group" aria-label="Colores">'+PARTS_COLORS.map((c,i)=>'<button type="button" data-color="'+i+'" aria-label="'+PARTS_COLOR_NAMES[i]+'" style="--swatch:'+c+'" aria-pressed="'+(i===0)+'"></button>').join('')+'</div><div class="parts-tools"><button type="button" data-tool="0" aria-pressed="true">Lápiz</button><button type="button" data-tool="1" aria-pressed="false">Marcador</button><button type="button" data-tool="2" aria-pressed="false">Goma</button><button type="button" data-grid aria-pressed="false">Cuadrícula</button></div><div class="parts-tools secondary"><button type="button" data-undo aria-label="Deshacer">↶</button><button type="button" data-redo aria-label="Rehacer">↷</button><button type="button" data-empty>Limpiar</button><label>Grosor<select data-width>'+PARTS_WIDTHS.map((w,i)=>'<option value="'+i+'" '+(i===2?'selected':'')+'>'+['Muy fino','Fino','Normal','Grueso','Extra'][i]+'</option>').join('')+'</select></label></div><div class="parts-budget"><span>Capacidad</span><progress value="0" max="100" aria-label="Capacidad de dibujo"></progress><b>0%</b></div>'}
export function partsEditor(root,initial=[],onChange=()=>{}){
 const $=s=>root.querySelector(s),canvas=$('.parts-paper'),history=partsHistory(initial),controller=new AbortController(),on=(el,k,f)=>el.addEventListener(k,f,{signal:controller.signal})
 const preference=storage.get('gq-parts-brush-v2',{}),valid=(value,max,fallback)=>Number.isInteger(value)&&value>=0&&value<=max?value:fallback,renderer=partsLiveRenderer(canvas)
 let pointer=null,raf=null,color=valid(preference?.color,PARTS_COLORS.length-1,0),width=valid(preference?.width,PARTS_WIDTHS.length-1,2),tool=valid(preference?.tool,1,0),grid=storage.get('gq-parts-grid-v2',false)===true,last='',dead=false,visible=false,kx=.5,ky=.5
 function budget(){const percent=Math.min(100,Math.round((PARTS_LAYER_LIMIT-history.remaining)/PARTS_LAYER_LIMIT*100));$('.parts-budget progress').value=percent;$('.parts-budget b').textContent=percent+'%';$('.parts-budget').classList.toggle('warning',percent>=90);return percent}
 const repaint=()=>{raf=null;renderer.paint(history.lines,history.active);budget()}
 function schedule(){if(raf==null)raf=requestAnimationFrame(repaint)}
 function sync(active=history.active){
  if(!active){cancelAnimationFrame(raf);raf=null;renderer.paint(history.lines,history.active);visible=partsVisible(canvas)}
  $('[data-undo]').disabled=!history.canUndo;$('[data-redo]').disabled=!history.canRedo;$('[data-empty]').disabled=active||!history.lines.length;
  for(const b of root.querySelectorAll('[data-color],[data-tool],[data-width],[data-grid]'))b.disabled=active;const percent=budget();
  onChange(history.lines.slice(),{active,visible:!active&&visible,percent})
 }
 const saveBrush=()=>storage.set('gq-parts-brush-v2',{color,width,tool:tool===2?0:tool})
 const setPressed=(attr,n)=>{for(const b of root.querySelectorAll('[data-'+attr+']'))b.setAttribute('aria-pressed',String(+b.dataset[attr]===n))}
 for(const b of root.querySelectorAll('[data-color]'))b.onclick=()=>{if(history.active)return;color=+b.dataset.color;if(tool===2){tool=0;setPressed('tool',tool)}setPressed('color',color);saveBrush()};
 for(const b of root.querySelectorAll('[data-tool]'))b.onclick=()=>{if(history.active)return;tool=+b.dataset.tool;setPressed('tool',tool);saveBrush()};
 $('[data-width]').onchange=e=>{if(!history.active){width=+e.target.value;saveBrush()}};
 $('[data-undo]').onclick=()=>{if(history.undo()){Audio.sfx('tap');sync()}};
 $('[data-redo]').onclick=()=>{if(history.redo()){Audio.sfx('tap');sync()}};
 $('[data-empty]').onclick=()=>{if(history.clear()){Audio.sfx('tap');sync()}};
 const showGrid=()=>{canvas.classList.toggle('guide',grid);$('[data-grid]').setAttribute('aria-pressed',String(grid))}
 $('[data-grid]').onclick=()=>{grid=!grid;storage.set('gq-parts-grid-v2',grid);showGrid()}
 function point(e){const r=canvas.getBoundingClientRect();return partsPoint((e.clientX-r.left)/Math.max(1,r.width),(e.clientY-r.top)/Math.max(1,r.height))}
 function finish(e){if(pointer===null||e&&e.pointerId!==pointer)return;if(e?.type==='pointerup'&&typeof e.clientX==='number'){const p=point(e);if(p!==last)history.extend(p)}pointer=null;history.end();sync(false);Audio.sfx(tool===2?'art-erase':'art-stroke')}
 const cursor=$('.parts-key-cursor'),updateCursor=()=>{cursor.style.left=(kx*100)+'%';cursor.style.top=(ky*100)+'%';cursor.classList.toggle('inking',pointer==='keyboard')};
 function beginKeyboard(){const p=partsPoint(kx,ky),header=(tool===2?'f':color.toString(16))+width+tool;if(!history.begin(header,p)){toast('Lienzo lleno. Deshaz un trazo o continúa.');return false}pointer='keyboard';last=p;sync(true);schedule();updateCursor();return true}
 on(canvas,'focus',()=>{updateCursor()});on(canvas,'blur',()=>{if(pointer==='keyboard')finish();cursor.classList.remove('active');updateCursor()});
 on(canvas,'keydown',e=>{
  if(dead||e.ctrlKey||e.metaKey||e.altKey||(pointer!==null&&pointer!=='keyboard'))return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter','Escape'].includes(e.key)){
   e.preventDefault();cursor.classList.add('active');
   if(e.key===' '&&!e.repeat){if(pointer==='keyboard')finish();else beginKeyboard()}
   else if(e.key==='Enter'&&!e.repeat){if(pointer==='keyboard')finish();else if(beginKeyboard())finish()}
   else if(e.key==='Escape'){if(pointer==='keyboard')finish()}
   else if(e.key.startsWith('Arrow')){const d=e.shiftKey?.045:.009;kx=Math.max(.015,Math.min(.985,kx+(e.key==='ArrowRight'?d:e.key==='ArrowLeft'?-d:0)));ky=Math.max(.015,Math.min(.985,ky+(e.key==='ArrowDown'?d:e.key==='ArrowUp'?-d:0)));if(pointer==='keyboard'&&history.extend(partsPoint(kx,ky)))schedule()}
   updateCursor()
  }
 });
 canvas.onpointerdown=e=>{if(pointer==='keyboard')finish();cursor.classList.remove('active');if(dead||pointer!==null||e.button!==0)return;const p=point(e),header=(tool===2?'f':color.toString(16))+width+tool;
  if(!history.begin(header,p)){toast('Lienzo lleno. Deshaz un trazo o continúa.');return}
  e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch{}pointer=e.pointerId;last=p;sync(true);schedule()
 }
 canvas.onpointermove=e=>{if(e.pointerId!==pointer||!history.active)return;const samples=e.getCoalescedEvents?.()||[];let changed=false;for(const sample of samples.length?samples:[e]){const p=point(sample);if(p===last)continue;if(history.extend(p)){last=p;changed=true}else if(history.remaining<6)break}if(changed)schedule()}
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=finish;on(window,'pointerup',finish);on(window,'pointercancel',finish)
 on(document,'keydown',e=>{if(document.querySelector('dialog[open]')||history.active||['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName))return;if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();const redo=e.key.toLowerCase()==='y'||e.shiftKey;if(redo?history.redo():history.undo())sync()}});
 setPressed('color',color);setPressed('tool',tool);$('[data-width]').value=String(width);showGrid();sync();
 return{read:()=>history.lines.slice(),visible:()=>!history.active&&visible,finish:()=>finish(),destroy(){if(dead)return;finish();dead=true;canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=null;cancelAnimationFrame(raf);controller.abort()}}
}
