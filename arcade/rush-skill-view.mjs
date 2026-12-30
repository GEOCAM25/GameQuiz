import {towerLayout,towerWorldX,towerWorldWidth,paintTowerBlock,makeTowerBlockAtlas,paintTowerSky,paintTowerAtmosphere,paintTowerCrane} from './tower-art.mjs'
import {fruitPosition,fruitVisible,fruitWindow,fruitKeySlot,fruitStage,fruitComboRemaining,FRUIT_NAMES,FRUIT_HIT_GRACE,towerAlignment,towerStage,towerCanDrop,towerWidthPercent,towerPrecision,towerStyle,TOWER_MIN_HOLD} from './rush-skill.mjs';
import {Audio} from './audio.mjs';
import {FRUIT_ART,FRUIT_SCENES,makeFruitAtlas,paintFruitFace,paintOrchardBackdrop} from './fruit-art.mjs';
import {fruitInputRadius,fruitSegmentTargets,fruitCanvasLayout,fruitSweptTargets} from './fruit-input.mjs';
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hasFinePointer=()=>typeof matchMedia!=='function'||matchMedia('(pointer:fine)').matches;

function ellipse(ctx,x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=color;ctx.fill();}
function rounded(ctx,x,y,w,h,r=12){const rad=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+rad,y);ctx.arcTo(x+w,y,x+w,y+h,rad);ctx.arcTo(x+w,y+h,x,y+h,rad);ctx.arcTo(x,y+h,x,y,rad);ctx.arcTo(x,y,x+w,y,rad);ctx.closePath();}
function text(ctx,value,x,y,size,color='#fff',weight='800'){ctx.font=weight+' '+size+'px system-ui,sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(value,x,y);}
function polygon(ctx,points,c){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=c;ctx.fill();}
// A short predicted cut has a real cross-section and momentum in the
// direction of the swipe. Confirmed points are rendered separately.
function fruitCut(ctx,p,t,atlas){
 const age=(t-p.at)/1000;if(age<0||age>.68)return;
 ctx.save();ctx.globalAlpha=clamp(1-age/.68,0,1);
 const r=p.r,ax=p.ax??0;
 for(const side of [-1,1]){
  const xx=p.x+Math.cos(ax)*side*(age*155+5),yy=p.y+Math.sin(ax)*side*(age*155+5)+age*age*290;
  ctx.save();ctx.translate(xx,yy);ctx.rotate(ax+side*age*1.45);
  ctx.save();ctx.beginPath();ctx.rect(side<0?-r*1.5:0,-r*1.65,r*1.5,r*3.3);ctx.clip();atlas.draw(ctx,p.kind,0,0,r,p.rotation||0);ctx.restore();
  ctx.save();ctx.translate(-side*r*.055,0);ctx.scale(.27,1);paintFruitFace(ctx,p.kind,r*.94);ctx.restore();ctx.restore();
 }
 ctx.restore();
}
export function skillRushView(root,initial,{id,send,now=Date.now,reduced=false}){
 let g=initial,dead=false,raf=0,drag=null,trail=[],particles=[],slices=[],floaters=[],bursts=[],queue=new Map(),pending=new Map(),sending=false,dropBusy=false,lastFeedback=-1,lastLabel='',localNotice='',noticeAt=0,paintedAt=0,lastStage=0,flashAt=-Infinity,flashKind='',bestShown=0;
 const fruit=g.mode==='fruit',modern=fruit&&g.fruitRules===2,modernTower=!fruit&&g.towerRules===2,desktopKeys=hasFinePointer(),low=typeof navigator!=='undefined'&&(navigator.deviceMemory<=3||navigator.hardwareConcurrency<=3);
 let W=720,H=typeof matchMedia==='function'&&matchMedia('(orientation:portrait)').matches?990:570,backdrop=null,priorBackdrop=null,backdropStage=0,backdropChangedAt=0,resize=null,lastHud=0,cutSet=new Set(g.lane?.cuts||[]),accessibleKeys=false,overview=false,buttonPointerHandled=false,lastAlign=false,lastAlignSound=-Infinity,towerDropPreview=null,towerStackCache=null,towerStackKey='',watchBusy=false;
 // Restore scores, not historical sound/flash, when reconnecting.
 lastFeedback=g.lane?.feedback?.seq??-1;bestShown=g.lane?.bestCombo||0;
 const createCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const atlas=fruit?makeFruitAtlas(createCanvas,low||reduced?1:2):null,towerAtlas=fruit?null:makeTowerBlockAtlas(createCanvas,low||reduced?1:1.5);
 const radius=kind=>fruitInputRadius(kind,W,H);
 root.innerHTML=`<section class="rush-skill ${fruit?'rs-orchard':'rs-tower'}">
 <div class="rs-metrics"><div><small>Tus puntos</small><strong data-rs-points>0</strong></div><div><small>${fruit?'Combo':'Pisos'}</small><strong data-rs-combo>0</strong></div><div><small>${fruit?'Frutas cortadas':'Perfectos'}</small><strong data-rs-detail>0</strong></div></div>
 <div class="rs-coach">
 <div class="rs-phase"><span data-rs-stage-icon>✨</span><div><small data-rs-stage-step>FASE 1</small><strong data-rs-stage>Prepárate</strong></div></div>
 <div class="rs-coach-meter"><div><small data-rs-meter-label></small><b data-rs-best></b></div><div class="rs-track" aria-hidden="true"><i data-rs-meter></i></div></div>
 </div>
 ${fruit?'<div class="fruit-status"><span data-fruit-zone></span><span class="fruit-count-chip"><b data-fruit-count>0 frutas</b><small data-fruit-collection>0 tipos</small></span><span data-fruit-bombs>0 bombas</span><button type="button" class="fruit-key-toggle" aria-pressed="false" aria-label="Mostrar u ocultar teclas accesibles">⌨ Teclas</button></div>':'<div class="tower-status"><span data-tower-style></span><div><small>Pisos</small><b data-tower-floors>0</b></div><div><small>Anchura</small><b data-tower-width>100%</b></div><div><small>Perfectos</small><b data-tower-perfect>0</b></div><button type="button" class="tower-camera" aria-pressed="false" aria-label="Vista general de la torre">Vista general</button></div>'}
 <div class="rs-board"><canvas width="${W}" height="${H}" tabindex="0" aria-label="${fruit?'Frutas que saltan. Desliza el dedo sobre ellas o usa teclas numéricas.':'Torre en movimiento. Presiona Espacio o pulsa el área de juego para colocar un bloque.'}"></canvas><div class="rs-announcement" data-rs-notice role="status"></div></div>
 ${fruit?'<div class="fruit-keypad" hidden aria-label="Teclas de fruta">'+Array.from({length:9},(_,i)=>'<button type="button" data-fruit-key="'+(i+1)+'" aria-label="Tecla '+(i+1)+'" aria-disabled="true"><b>'+(i+1)+'</b><span>—</span></button>').join('')+'</div>':''}
 ${fruit?'':'<button type="button" class="rs-drop"><b data-tower-drop>Soltar bloque</b><small data-tower-drop-hint>Espacio · toca aquí</small></button><section class="tower-spectator" hidden aria-label="Mirar a otros jugadores"><div><small data-watch-own></small><strong data-watch-name></strong><small data-watch-height></small></div><nav aria-label="Cambiar jugador"><button type="button" data-watch-prev aria-label="Constructor anterior">‹</button><button type="button" data-watch-next aria-label="Constructor siguiente">›</button></nav></section>'}
 <p class="rs-help">${fruit?'Desliza para encadenar frutas y mantener tu racha. Las bombas restan puntos. En PC usa el mouse o las teclas 1–9 que aparecen junto a cada fruta.':'Espera la guía verde y coloca el bloque sin perder ancho. Encadena perfectos para sumar bonificaciones. En PC pulsa Espacio.'}</p></section>`;
 const $=s=>root.querySelector(s),cv=$('canvas'),ctx=cv.getContext('2d'),events=new AbortController(),on=(el,type,fn)=>el.addEventListener(type,fn,{signal:events.signal});
 const live=()=>!dead&&!g.finished&&g.lane&&!g.lane.done&&!document.querySelector('dialog[open]')&&(fruit||!document.querySelector('.chat-drawer:not([hidden])'))&&now()>=g.startAt&&now()<g.endAt;
 const player=()=>g.players.find(p=>p.id===id);
 const watchAt=t=>!fruit&&g.lane?.done&&g.towerSpectator&&(!g.lane.feedback||reduced||t-(g.lane.feedback.placedAt??g.lane.feedback.at)>600)?g.towerSpectator:null;
 async function changeWatch(delta){if(watchBusy||!g.lane?.done||g.finished)return;
  const list=g.players.filter(p=>p.id!==id&&!p.left&&!p.done).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));if(list.length<2)return;
  const i=list.findIndex(p=>p.id===g.towerSpectator?.id),p=list[(i+delta+list.length)%list.length];watchBusy=true;
  try{await send({op:'watch',target:p.id});}catch(e){if(!dead)pulse(e?.message||'No se pudo cambiar de constructor.');}
  finally{watchBusy=false;if(!dead)announce();}
 }
 const visible=(t=now())=>g.items.filter(o=>fruitVisible(o,t,modern)&&!cutSet.has(o.id)&&!pending.has(o.id)&&!queue.has(o.id)).map(o=>({item:o,...fruitPosition(o,t)}));
 function sizeCanvas(){if(dead)return;const b=cv.getBoundingClientRect();if(b.width<=0||b.height<=0)return;const layout=fruitCanvasLayout(b.width,b.height,window.devicePixelRatio,low||reduced);if(layout.px===cv.width&&layout.py===cv.height&&Math.abs(layout.h-H)<1)return;W=layout.w;H=layout.h;cv.width=layout.px;cv.height=layout.py;ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);backdrop=null;priorBackdrop=null;drag=null;trail=[];slices=[];particles=[];floaters=[];bursts=[];towerAtlas?.clear();towerStackCache=null;towerStackKey='';}
 sizeCanvas();if(typeof ResizeObserver==='function'){resize=new ResizeObserver(sizeCanvas);resize.observe(cv);}else on(window,'resize',sizeCanvas);
 function pulse(message){localNotice=message;noticeAt=now();}
 const put=(selector,value)=>{const el=$(selector),str=String(value);if(el.textContent!==str)el.textContent=str;};
 function announce(){
  const lane=g.lane,p=player();if(!lane)return;
  const t=now(),watch=watchAt(t),shown=watch?.lane??lane,left=t<g.startAt?Math.max(1,Math.ceil((g.startAt-t)/1000)):0;
  const remaining=fruit?fruitComboRemaining(lane,t):0;
  const phase=fruit?fruitStage(t-g.startAt):towerStage(shown.floor),align=fruit||lane.done?null:towerAlignment(lane,t);
  put('[data-rs-points]',(p?.score??0).toLocaleString('es-CL'));
  put('[data-rs-combo]',fruit?'×'+(remaining>0?lane.combo||0:0):Math.max(0,lane.floor-1));
  put('[data-rs-detail]',fruit?(lane.fruit||0):(lane.perfect||0));
  put('[data-rs-stage-step]','FASE '+phase.index+'/'+(fruit?3:4));
  put('[data-rs-stage]',phase.name);
  put('[data-rs-stage-icon]',fruit?['🍉','⚡','🔥'][phase.index-1]:['🏗️','🏙️','☁️','✨'][phase.index-1]);
  put('[data-rs-best]',fruit?'Récord ×'+(lane.bestCombo||0):watch?'Racha rival ×'+(shown.streak||0):'Racha ×'+(lane.streak||0)+' · récord ×'+(lane.bestCombo||0));
  if(fruit){
   put('[data-fruit-zone]',FRUIT_SCENES[phase.index-1].name);
   put('[data-fruit-count]',(lane.fruit||0)+' '+((lane.fruit||0)===1?'fruta':'frutas'));
   put('[data-fruit-collection]',modern?(lane.types?.length||0)+'/'+9+' tipos':'Combo ×'+(lane.bestCombo||0));
   put('[data-fruit-bombs]',(lane.bombs||0)+' '+((lane.bombs||0)===1?'bomba':'bombas'));
   if(accessibleKeys){const active=live()?visible(t):[],map=new Map(active.map(f=>[fruitKeySlot(f.item),f]));for(const btn of root.querySelectorAll('[data-fruit-key]')){
    const k=Number(btn.dataset.fruitKey),f=map.get(k),name=f?FRUIT_NAMES[f.item.kind]:'—',label='Tecla '+k+(f?' · '+name:' · sin fruta');if(btn.getAttribute('aria-label')!==label)btn.setAttribute('aria-label',label);if(btn.lastElementChild.textContent!==name)btn.lastElementChild.textContent=name;if(btn.getAttribute('aria-disabled')!==String(!f))btn.setAttribute('aria-disabled',String(!f));btn.classList.toggle('fruit-key-bomb',f?.item.kind==='bomb');
   }}
   Audio.setFruitUrgency?.(t>=g.endAt-6000&&!g.finished);
  }
  if(!fruit){
   const ready=live()&&!dropBusy&&towerCanDrop(lane,t),perfect=ready&&align?.perfect;
   put('[data-tower-style]',towerStyle(g.towerStyle).name);
   put('[data-tower-floors]',Math.max(0,shown.floor-1));
   put('[data-tower-width]',towerWidthPercent(shown)+'%');
   put('[data-tower-perfect]',shown.perfect||0);
   const spect=$('.tower-spectator');spect.hidden=!watch;$('.rs-tower').classList.toggle('tower-watching',!!watch);
   if(watch){
    put('[data-watch-own]','Tu torre · '+Math.max(0,lane.floor-1)+' '+(lane.floor===2?'piso':'pisos')+' · '+(p?.score||0)+' pts');
    put('[data-watch-name]','Viendo a '+watch.name);
    put('[data-watch-height]',Math.max(0,watch.lane.floor-1)+' '+(watch.lane.floor===2?'piso':'pisos')+' · '+watch.score+' pts'+(watch.connected?'':' · reconectando'));
    const multi=g.players.filter(x=>x.id!==id&&!x.left&&!x.done).length>1;
    $('[data-watch-prev]').disabled=!multi||watchBusy;$('[data-watch-next]').disabled=!multi||watchBusy;
   }
   const drop=$('.rs-drop'),wait=Math.max(0,lane.moveAt+TOWER_MIN_HOLD-t);
   put('[data-tower-drop]',lane.done?'Torre terminada':dropBusy?'Confirmando…':left?'Prepárate':wait>0?'Ajustando grúa':perfect?'¡SUELTA AHORA!':'Soltar bloque');
   put('[data-tower-drop-hint]',lane.done?(g.players.filter(p=>!p.left&&!p.done).length?'Esperando rivales':'Resultado listo'):dropBusy?'Validando la posición':wait>0?'Próximo piso':align?.miss?'Riesgo · sin apoyo':'Espacio · toca aquí');
   drop.classList.toggle('tower-drop-ready',!!perfect);drop.classList.toggle('tower-drop-risk',!!(ready&&align?.miss));drop.disabled=!ready;drop.hidden=!!watch;
   $('.tower-status').classList.toggle('tower-narrow',towerWidthPercent(lane)<30);
   if(perfect&&!lastAlign&&t-lastAlignSound>450){lastAlignSound=t;Audio.sfx('tower-align');}lastAlign=!!perfect;
   Audio.setTowerUrgency?.(!g.finished&&!lane.done&&(t>=g.endAt-9000||towerWidthPercent(lane)<24));
  }
  put('[data-rs-meter-label]',fruit?(remaining>0?'Racha ×'+lane.combo:'Racha activa'):(watch?'Vista de rival':lane.done?'Torre cerrada':!towerCanDrop(lane,t)?'Ajustando':align?.perfect?'¡AHORA!':align?.miss?'Sin apoyo · espera':'Apoyo '+Math.round((align?.ratio||0)*100)+'%'));
  const meter=$('[data-rs-meter]');meter.style.transform='scaleX('+(fruit?remaining:(t>=g.startAt&&towerCanDrop(lane,t)&&!dropBusy&&!watch?align?.ratio||0:0))+')';
  meter.parentElement.classList.toggle('rs-meter-good',fruit?remaining>0&&lane.combo>=3:!!align?.perfect&&towerCanDrop(lane,t)&&t>=g.startAt);meter.parentElement.classList.toggle('tower-meter-risk',!fruit&&!!align?.miss&&t>=g.startAt);
  if(lastStage!==phase.index){if(lastStage>0&&!left&&!watch){pulse(fruit?phase.name:'¡'+phase.name+'!');flashKind='stage';flashAt=t;Audio.sfx(fruit?'fruit-stage':'go');}lastStage=phase.index;}

  let label=g.finished?'':watch?'':lane.done?'¡Torre terminada! Espera a tus rivales…':left?'Prepárate · '+left:t<noticeAt+1300?localNotice:'';
  if(label!==lastLabel){lastLabel=label;const el=$('[data-rs-notice]');el.textContent=label;el.hidden=!label;}

 }
 function spark(x,y,kind){
  if(reduced)return;const c=kind==='bomb'?'#ffad6f':FRUIT_ART[kind]?.[3]||'#e0b5ff';
  const count=low?6:12;for(let i=0;i<count;i++){const a=i*TAU/count+Math.random()*.3,v=1.7+Math.random()*4;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:430+Math.random()*230,c,size:2+Math.random()*6,at:now(),drop:i%3===0});}
  if(particles.length>120)particles=particles.slice(-120);
 }
 async function flush(){
  if(sending||dead||!queue.size)return;
  const t=now();
  // A slow network must not turn an obsolete queued swipe into a valid
  // later gesture. Never retry a rejected hit automatically.
  if(modern){let expired=false;for(const [id,at] of queue)if(t-at>FRUIT_HIT_GRACE){queue.delete(id);expired=true;}if(expired&&t-noticeAt>600)pulse('Conexión lenta · un corte quedó sin confirmar');}
  if(!queue.size||!live()){queue.clear();return;}
  sending=true;const group=Array.from(queue).slice(0,6),ids=group.map(([id])=>id);
  group.forEach(([id,at])=>{queue.delete(id);pending.set(id,at)});
  try{await send({op:'slice',targets:ids,...(modern?{stamps:group.map(([,at])=>Math.round(at))}:{})});if(modern&&!dead&&live()&&ids.some(id=>!cutSet.has(id))&&now()-noticeAt>500)pulse('Corte sin confirmar · vuelve a intentarlo');}
  catch(e){if(!dead)pulse(e?.message||'No se pudo confirmar el corte.');}
  finally{ids.forEach(x=>pending.delete(x));sending=false;if(queue.size&&!dead)flush();}
 }
 function predict(f,ax,t){
  if(queue.has(f.item.id)||pending.has(f.item.id)||cutSet.has(f.item.id))return;
  const r=radius(f.item.kind);queue.set(f.item.id,t);spark(f.x*W,f.y*H,f.item.kind);
  if(!reduced&&f.item.kind!=='bomb')slices.push({x:f.x*W,y:f.y*H,r,kind:f.item.kind,rotation:f.rotation,ax,at:t});
 }
 function cut(a,b){
  if(!live())return;const t=now(),ax=Math.atan2(b.y-a.y,b.x-a.x)+Math.PI/2;
  const t1=Math.min(t,b.t??t),t0=Math.min(t1,a.t??t1);
  const found=modern?fruitSweptTargets(a,b,g.items.filter(o=>!cutSet.has(o.id)&&!pending.has(o.id)&&!queue.has(o.id)),W,H,t0,t1):fruitSegmentTargets(a,b,visible(t),W,H);
  for(const f of found)predict(f,ax,f.at??t);
  flush();
 }
 function keyCut(k){
  if(!live())return;const t=now(),f=visible(t).find(f=>fruitKeySlot(f.item)===k);if(!f)return;
  predict(f,0,t);flush();
 }
 function pos(e){const b=cv.getBoundingClientRect();return {x:clamp((e.clientX-b.left)/b.width*W,0,W),y:clamp((e.clientY-b.top)/b.height*H,0,H)}}
 async function drop(){
  const t=now();if(!live()||dropBusy||!towerCanDrop(g.lane,t))return;
  const lane=g.lane,preview=towerAlignment(lane,t);dropBusy=true;towerDropPreview={floor:lane.floor,x:preview.x,width:preview.width,t};announce();
  try{await send({op:'drop',floor:lane.floor,...(modernTower?{stamp:Math.round(t)}:{})});}
  catch(e){if(!dead)pulse(e?.message||'Espera un momento.');}
  finally{dropBusy=false;towerDropPreview=null;if(!dead)announce();}
 }
 on(cv,'pointerdown',e=>{
  if(!live()||e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();if(!fruit){cv.focus({preventScroll:true});drop();return;}
  if(drag&&drag.pointerId!==e.pointerId)return;
  try{cv.setPointerCapture(e.pointerId)}catch{}
  const p={...pos(e),t:now()};drag={pointerId:e.pointerId,...p};trail.push(p);cut(p,p);
 });
 on(cv,'pointermove',e=>{
  if(!fruit||!drag||drag.pointerId!==e.pointerId)return;e.preventDefault();
  const samples=e.getCoalescedEvents?.()||[];for(const sample of samples.length?samples.slice(-12):[e]){
   const receipt=now(),age=performance.now()-Number(sample.timeStamp),t=Math.min(receipt,Math.max(drag.t??receipt,receipt-(Number.isFinite(age)&&age>=0&&age<250?Math.min(100,age):0)));
   const p={...pos(sample),t};cut(drag,p);drag={pointerId:e.pointerId,...p};trail.push(p);if(trail.length>30)trail.shift();
  }
 });
 function release(e){if(drag?.pointerId===e.pointerId){if(e.type==='pointerup'&&live()){const p={...pos(e),t:now()};if(Math.hypot(p.x-drag.x,p.y-drag.y)>1.5||p.t-drag.t<100)cut(drag,p);}drag=null;}}
 on(cv,'pointerup',release);on(cv,'pointercancel',release);on(cv,'lostpointercapture',release);
 if(fruit){
  on(window,'blur',()=>{drag=null;trail=[];});on(document,'visibilitychange',()=>{if(document.hidden){drag=null;trail=[];queue.clear();}});
  on($('.fruit-key-toggle'),'click',()=>{accessibleKeys=!accessibleKeys;$('.fruit-key-toggle').setAttribute('aria-pressed',String(accessibleKeys));$('.fruit-keypad').hidden=!accessibleKeys;announce();});
  for(const btn of root.querySelectorAll('[data-fruit-key]'))on(btn,'click',()=>keyCut(Number(btn.dataset.fruitKey)));
 }
 if(!fruit){
  const button=$('.rs-drop');
  on($('[data-watch-prev]'),'click',()=>changeWatch(-1));on($('[data-watch-next]'),'click',()=>changeWatch(1));
  on(button,'pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;if(!live()||dropBusy||!towerCanDrop(g.lane,now()))return;buttonPointerHandled=true;e.preventDefault();drop();});
  on(button,'pointercancel',()=>{buttonPointerHandled=false;});
  button.onclick=e=>{if(e.detail&&buttonPointerHandled){buttonPointerHandled=false;return;}buttonPointerHandled=false;drop();};
  on($('.tower-camera'),'click',e=>{overview=!overview;const b=$('.tower-camera');b.setAttribute('aria-pressed',String(overview));b.textContent=overview?'Vista cercana':'Vista general';b.setAttribute('aria-label',overview?'Vista cercana de la torre':'Vista general de la torre');towerAtlas?.clear();towerStackCache=null;towerStackKey='';if(e.detail)cv.focus({preventScroll:true});});
 }
 on(window,'keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.isContentEditable||document.querySelector('dialog[open]'))return;
  if(fruit&&/^[1-9]$/.test(e.key)){e.preventDefault();keyCut(+e.key);}
  if(!fruit&&(e.code==='Space'||e.key==='Enter')&&!e.target?.closest('button')){e.preventDefault();drop();}
 });
 function paintFruit(t){
  const stage=fruitStage(t-g.startAt).index;
  if(!backdrop||backdropStage!==stage){const bg=createCanvas(cv.width,cv.height),c=bg.getContext('2d');c.setTransform(bg.width/W,0,0,bg.height/H,0,0);paintOrchardBackdrop(c,W,H,stage);priorBackdrop=!reduced&&!low?backdrop:null;backdropChangedAt=t;backdrop=bg;backdropStage=stage;}
  ctx.drawImage(backdrop,0,0,W,H);
  if(priorBackdrop){const fade=1-clamp((t-backdropChangedAt)/380,0,1);if(fade>0){ctx.globalAlpha=fade;ctx.drawImage(priorBackdrop,0,0,W,H);ctx.globalAlpha=1}else priorBackdrop=null;}
  if(!reduced&&!low){for(let i=0;i<12;i++){const x=i%2?W-12-(i*13%33):12+(i*13%33),y=H*(.07+((i*.157+t/16000)% .84));const fade=.16+.1*Math.sin(t/780+i);ellipse(ctx,x,y,2+i%3*.5,2+i%3*.5,'rgba(226,247,194,'+fade+')')}}
  const all=visible(t).sort((a,b)=>Number(a.item.kind==='bomb')-Number(b.item.kind==='bomb'));
  if(modern&&!reduced){
   // Subtle incoming cue below the flight, with a triangular hazard marker.
   for(const item of g.items){const window=fruitWindow(item),wait=window.start-t;if(wait<=0||wait>240||cutSet.has(item.id))continue;const x=item.x0*W,y=H-5,alpha=.45*(1-wait/240);ctx.globalAlpha=alpha;if(item.kind==='bomb'){polygon(ctx,[[x-11,y],[x+11,y],[x,y-22]],'#ffae77')}else ellipse(ctx,x,y,17,4,'#dcf7af');}ctx.globalAlpha=1;
  }
  all.forEach(f=>{
   const x=f.x*W,y=f.y*H,r=radius(f.item.kind);
   if(f.item.kind==='bomb'){ctx.beginPath();ctx.arc(x,y,r+6+(reduced?0:Math.sin(t/90)*2),0,TAU);ctx.strokeStyle='#ff9b67';ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.arc(x,y,r+11,0,TAU);ctx.strokeStyle='#ffbe72a0';ctx.lineWidth=1.6;ctx.setLineDash([7,7]);ctx.stroke();ctx.setLineDash([]);}
   if(f.item.rare){ctx.beginPath();ctx.arc(x,y,r+8,0,TAU);ctx.strokeStyle='#ffe59d9e';ctx.lineWidth=2;ctx.stroke();}
   atlas.draw(ctx,f.item.kind,x,y,r,reduced?0:f.rotation);
   if(desktopKeys||accessibleKeys){ellipse(ctx,x+r*.72,y+r*.71,13,13,f.item.kind==='bomb'?'#ffb28b':'#fffdeb');text(ctx,String(fruitKeySlot(f.item)),x+r*.72,y+r*.71,15,'#243140','950');}
  });
  if(!reduced){
   slices=slices.filter(p=>t-p.at<680).slice(-20);for(const p of slices)fruitCut(ctx,p,t,atlas);
   trail=trail.filter(p=>t-p.t<160);if(trail.length>1){
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';for(let i=1;i<trail.length;i++){const p=trail[i],a=trail[i-1],fade=clamp(1-(t-p.t)/160,0,1);ctx.globalAlpha=fade;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(p.x,p.y);ctx.lineWidth=11*fade+2;ctx.strokeStyle='#8ceaff8c';ctx.stroke();ctx.lineWidth=3.5*fade+1;ctx.strokeStyle='#fffefa';ctx.stroke();}ctx.restore();
   }
   particles=particles.filter(p=>t-p.at<p.life);for(const p of particles){const age=(t-p.at)/16;ctx.globalAlpha=clamp(1-(t-p.at)/p.life,0,1);const x=p.x+p.vx*age,y=p.y+p.vy*age+age*age*.13;ellipse(ctx,x,y,p.size,p.size*(p.drop?1.28:.82),p.c);if(!low&&p.drop)ellipse(ctx,x-p.size*.23,y-p.size*.25,p.size*.22,p.size*.32,'#fff8c7b0');}ctx.globalAlpha=1;
   bursts=bursts.filter(p=>t-p.at<500).slice(-6);for(const b of bursts){const age=(t-b.at)/500;ctx.save();ctx.globalAlpha=.75*(1-age);ctx.strokeStyle=b.kind==='bomb'?'#ffbb81':'#ffe9a2';ctx.lineWidth=4*(1-age)+1;ctx.beginPath();ctx.arc(b.x,b.y,b.r*(.75+age*2.9),0,TAU);ctx.stroke();if(b.kind==='starfruit'){for(let i=0;i<6;i++){const a=i*TAU/6+age;ellipse(ctx,b.x+Math.cos(a)*b.r*(1+age*2),b.y+Math.sin(a)*b.r*(1+age*2),3.2,3.2,'#fff1a0')}}ctx.restore();}
   floaters=floaters.filter(p=>t-p.at<720).slice(-10);for(const p of floaters){const age=t-p.at;ctx.globalAlpha=clamp(1-age/720,0,1);ctx.strokeStyle='#172939';ctx.lineWidth=4;ctx.font='950 23px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeText(p.label,p.x,p.y-18-age*.07);text(ctx,p.label,p.x,p.y-18-age*.07,23,p.color,'950');}ctx.globalAlpha=1;
  }
  const flashAge=t-flashAt;
  if(!reduced&&flashAge>=0&&flashAge<420){ctx.save();ctx.strokeStyle=flashKind==='bomb'?'#ff775a':'#ffde77';ctx.lineWidth=10;ctx.globalAlpha=.65*(1-flashAge/420);ctx.strokeRect(5,5,W-10,H-10);ctx.restore();}
  if(t<g.startAt){text(ctx,'¡A cortar!',W/2,H*.37,42);text(ctx,'Desliza o toca las frutas',W/2,H*.47,25,'#f8eed7','700');}
 }
 function paintTower(t){
  const watch=watchAt(t),lane=watch?.lane??g.lane;if(!lane)return;
  const style=g.towerStyle||'urban',stage=towerStage(lane.floor).index,stack=lane.blocks||[],f=lane.feedback,age=f?t-(f.placedAt??f.at):999;
  if(!backdrop||backdropStage!==stage){
   const bg=createCanvas(cv.width,cv.height),c=bg.getContext('2d');c.setTransform(bg.width/W,0,0,bg.height/H,0,0);paintTowerSky(c,W,H,style,stage);
   priorBackdrop=!reduced&&!low?backdrop:null;backdropChangedAt=t;backdrop=bg;backdropStage=stage;
  }
  ctx.drawImage(backdrop,0,0,W,H);if(priorBackdrop){const fade=1-clamp((t-backdropChangedAt)/420,0,1);if(fade>0){ctx.globalAlpha=fade;ctx.drawImage(priorBackdrop,0,0,W,H);ctx.globalAlpha=1}else priorBackdrop=null;}
  if(!low)paintTowerAtmosphere(ctx,W,H,stage,t,reduced);
  const l=towerLayout(W,H,stack.length,overview),fresh=!reduced&&f&&f.kind!=='fall'&&age>=0&&age<190;
  const landing=fresh?Math.max(0,1-age/190)**2:0,camera=l.first>0?-landing*l.step:0,base=l.base+camera,levelY=l.levelY+camera;
  function drawStack(c,animated=false){
   for(let i=l.first;i<stack.length;i++){
    const b=stack[i],last=i===stack.length-1,y=base-(i-l.first)*l.step-(animated&&last?landing*l.gap:0),x=towerWorldX(b.x-b.width/2,W),w=towerWorldWidth(b.width,W);
    towerAtlas.draw(c,x,y,w,l.step,style,i,{perfect:b.perfect&&i>0&&last&&animated});
   }
  }
  if(fresh)drawStack(ctx,true);
  else{
   const key=[watch?.id??id,lane.floor,style,overview,cv.width,cv.height,l.first].join(':');
   if(!towerStackCache||towerStackKey!==key){const layer=createCanvas(cv.width,cv.height),c=layer.getContext('2d');c.setTransform(layer.width/W,0,0,layer.height/H,0,0);drawStack(c);towerStackCache=layer;towerStackKey=key;}
   ctx.drawImage(towerStackCache,0,0,W,H);
  }
  // While waiting for server confirmation, show the actual requested block
  // at the player's contact position but don't add a floor or any score.
  const moving=towerAlignment(lane,t),ready=towerCanDrop(lane,t),active=!lane.done&&!g.finished&&t>=g.startAt;
  if(active&&(!fresh||ready)){
   const shown=!watch&&towerDropPreview?.floor===lane.floor?towerDropPreview:moving,xx=towerWorldX(shown.x-shown.width/2,W),ww=towerWorldWidth(shown.width,W),cx=towerWorldX(lane.center,W),sw=towerWorldWidth(lane.width,W);
   const valid=ready&&!dropBusy&&moving.perfect,miss=ready&&!dropBusy&&moving.miss,stroke=valid?'#38dca5':miss?'#ff8c78':'#ffe5a2',zone=towerWorldWidth(moving.window??.032,W),overlap=moving.overlap;
   ctx.save();ctx.setLineDash([7,5]);ctx.strokeStyle=stroke;ctx.lineWidth=2.4;ctx.strokeRect(cx-sw/2,levelY,sw,l.step);ctx.restore();
   const start=Math.max(shown.x-shown.width/2,lane.center-lane.width/2),finish=Math.min(shown.x+shown.width/2,lane.center+lane.width/2);
   if(finish>start){ctx.fillStyle=valid?'#44f2b2ba':miss?'#ff9277a6':'#ffe39da6';ctx.fillRect(towerWorldX(start,W),levelY+l.step-4,towerWorldWidth(finish-start,W),4);}
   const guideY=levelY-l.gap-l.depth-10;rounded(ctx,cx-zone,guideY,zone*2,5,3);ctx.fillStyle='#7ef2b8';ctx.fill();
   ctx.beginPath();ctx.moveTo(cx,guideY-6);ctx.lineTo(cx,levelY+l.step+6);ctx.strokeStyle='#89edbbbf';ctx.lineWidth=1.4;ctx.stroke();
   const hover=levelY-l.gap;paintTowerCrane(ctx,W,xx,hover,ww,l.depth,style,ready);paintTowerBlock(ctx,xx,hover,ww,l.step,style,lane.floor,{active:true,perfect:valid});
   if(ready){ctx.save();ctx.strokeStyle=stroke;ctx.lineWidth=valid?3:1.5;ctx.strokeRect(xx+1,hover+1,Math.max(0,ww-2),l.step-2);ctx.restore();}
   // The numeric perfectly-aligned zone always matches the server's exact window.
   const markW=144,markX=W-markW-13,markY=25;rounded(ctx,markX,markY,markW,31,11);ctx.fillStyle='#243650c9';ctx.fill();text(ctx,'Piso '+lane.floor,markX+markW/2,markY+15,19,'#fff');
  }
  if(!reduced&&f&&age>=0&&age<560&&f.kind!=='fall'){
   const x=towerWorldX(f.nextCenter??lane.center,W),y=levelY+l.step+hSafe(l.step),alpha=1-age/560;
   ctx.save();ctx.globalAlpha=alpha*.72;ctx.strokeStyle=f.kind==='perfect'?'#a1ffce':'#ffe2a6';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y,12+age*.24,4+age*.055,0,0,TAU);ctx.stroke();
   if(!low)for(let i=0;i<8;i++){const a=i*TAU/8+(f.level??lane.floor)*.14,r=age*.12+8;ellipse(ctx,x+Math.cos(a)*r,y-8+Math.sin(a)*r*.34,2.8*alpha+1,2*alpha+1,f.kind==='perfect'?'#d5ffe9':'#fff2c8');}
   ctx.restore();
  }
  if(!reduced&&f&&age>=0&&age<800&&(f.removed||f.kind==='fall')){
   const r=f.removed||{x:f.x,width:f.width},x=towerWorldX(r.x-r.width/2,W),y=(f.kind==='fall'?levelY-l.gap:levelY+l.step)+Math.pow(age/34,2)*.68,dir=r.x<(f.priorCenter??lane.center)?-1:1;
   ctx.save();ctx.globalAlpha=Math.max(0,1-age/800);ctx.translate(x+dir*age*.065,y);ctx.rotate(dir*age/680);paintTowerBlock(ctx,0,0,towerWorldWidth(r.width,W),l.step,style,f.level??lane.floor,{active:true});ctx.restore();
  }
  if(t<g.startAt){text(ctx,'¡Construye alto!',W/2,Math.max(75,H*.28),Math.min(43,H*.11),'#233e68');text(ctx,'Alinea y suelta cada bloque',W/2,Math.max(112,H*.37),24,'#385b78','700');}
  if(lane.done){rounded(ctx,W*.16,Math.max(23,H*.09),W*.68,65,16);ctx.fillStyle='#23344eeb';ctx.fill();text(ctx,'Torre terminada',W/2,Math.max(23,H*.09)+22,31,'#fff');text(ctx,Math.max(0,lane.floor-1)+' pisos · '+(player()?.score||0)+' pts',W/2,Math.max(23,H*.09)+48,20,'#dfedfa','700');}
  if(l.first>0){rounded(ctx,10,H-32,156,23,7);ctx.fillStyle='#24334bb0';ctx.fill();text(ctx,'+'+l.first+' pisos debajo',88,H-20,15,'#f0f9ff','700');}
 }
 function hSafe(step){return Math.min(7,step*.14);}
 function frame(){
  if(dead)return;const t=now();
  if((!reduced&&!low)||t-paintedAt>=32){paintedAt=t;if(fruit)paintFruit(t);else paintTower(t);if(t-lastHud>=65){lastHud=t;announce();}}
  raf=requestAnimationFrame(frame);
 }
 function update(state){
  if(dead)return;g=state;cutSet=new Set(g.lane?.cuts||[]);const latest=g.lane?.feedback;
  const fresh=(fruit&&modern||modernTower)?(g.lane?.events||[]).filter(e=>e.seq>lastFeedback):latest&&latest.seq!==lastFeedback?[latest]:[];
  for(const f of fresh){lastFeedback=f.seq;
   // Render only fresh effects on re-entry and lagged polls. Points never
   // originate in prediction. Exact event target positions are deterministic.
   if(fruit&&modern){for(const e of f.events||[]){if(reduced||now()-e.at>950)continue;const item=g.items.find(x=>x.id===e.id);if(!item)continue;const p=fruitPosition(item,e.at);floaters.push({x:p.x*W,y:p.y*H,label:(e.points>=0?'+':'−')+Math.abs(e.points),color:e.kind==='bomb'?'#ffba91':'#fff1a2',at:now()});if(e.kind==='bomb'||e.kind==='starfruit')bursts.push({x:p.x*W,y:p.y*H,r:radius(e.kind),kind:e.kind,at:now()});}}
   if(now()-f.at>1200)continue;
   if(f.kind==='bomb'){const penalty=modern?(f.events||[]).filter(e=>e.kind==='bomb').reduce((n,e)=>n+Math.abs(e.points),0):Math.max(0,-f.points);pulse('¡Bomba! −'+penalty+' pts · Racha reiniciada');flashKind='bomb';flashAt=now();Audio.sfx('fruit-bomb');}
   else if(f.kind==='fruit'){
    const milestone=[3,6,10,15].filter(k=>g.lane.bestCombo>=k&&bestShown<k).pop();
    const prefix=milestone===15?'¡LEYENDA! ':milestone===10?'¡INCREÍBLE! ':milestone===6?'¡SUPERCOMBO! ':milestone===3?'¡COMBO! ':'';
    bestShown=Math.max(bestShown,g.lane.bestCombo||0);
    const star=(f.events||[]).some(e=>e.kind==='starfruit');
    pulse(prefix+'+'+f.points+' pts'+(star?' · ✦ Carambola':f.fruitCut>=2?' · '+f.fruitCut+' cortes':f.burst>=3?' · ráfaga ×'+f.burst:'')+((f.combo??g.lane.combo)>=3?' · ×'+(f.combo??g.lane.combo):''));
    if(milestone){flashKind='combo';flashAt=now();}
    Audio.sfx(milestone?'fruit-combo':star?'fruit-star':f.fruitCut>=2||f.burst>=3?'fruit-double':'fruit-cut');
   }
   else if(f.kind==='perfect'){const chain=f.streak??g.lane.streak;const milestone=[3,5,10,15].filter(n=>chain>=n&&bestShown<n).pop();bestShown=Math.max(bestShown,chain);pulse((chain>=3?'¡PERFECTOS ×'+chain+'!':'¡PERFECTO!')+' +'+f.points);Audio.sfx(milestone?'tower-milestone':'tower-perfect');}
   else if(f.kind==='stack'){pulse('¡Piso firme! +'+f.points+(f.ratio!=null?' · '+Math.round(f.ratio/10)+'% apoyo':''));Audio.sfx('tower-land');}
   else if(f.kind==='fall'){pulse('¡Sin apoyo! Torre terminada');Audio.sfx('tower-fall');}
  }
  announce();
 }
 update(initial);raf=requestAnimationFrame(frame);
 return {update,destroy(){dead=true;cancelAnimationFrame(raf);events.abort();resize?.disconnect();atlas?.clear();towerAtlas?.clear();if(fruit)Audio.setFruitUrgency?.(false);else Audio.setTowerUrgency?.(false);queue.clear();pending.clear();slices=[];particles=[];floaters=[];bursts=[];drag=null;backdrop=null;priorBackdrop=null;towerStackCache=null;towerStackKey='';}};
}
