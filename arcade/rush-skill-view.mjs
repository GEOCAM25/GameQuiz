import {skyline,facade,crane} from './skyline.mjs'
import {fruitPosition,towerAlignment,fruitKeySlot,fruitStage,fruitComboRemaining,towerStage} from './rush-skill.mjs';
import {Audio} from './audio.mjs';
const W=720,H=typeof matchMedia==='function'&&matchMedia('(orientation:portrait)').matches?990:570, TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hasFinePointer=()=>typeof matchMedia!=='function'||matchMedia('(pointer:fine)').matches;
const fruitRadius=kind=>kind==='pineapple'?37:39;
const colors=['#8269e8','#fd9d65','#4cbfc0','#f1c555','#ec79ac','#6f9fe8','#91be53'];
const fruitPalette={watermelon:['#eb5b6f','#ff96a1'],orange:['#F89125','#ffc95e'],apple:['#e8495a','#ff8a83'],berry:['#e94670','#ff91bf'],lemon:['#f3c945','#ffeb96'],pineapple:['#e7aa32','#ffcf69'],bomb:['#24304d','#595b8a']};
function fill(ctx,path,c){ctx.fillStyle=c;path();ctx.fill();}
function ellipse(ctx,x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=color;ctx.fill();}
function rounded(ctx,x,y,w,h,r=12){const rad=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+rad,y);ctx.arcTo(x+w,y,x+w,y+h,rad);ctx.arcTo(x+w,y+h,x,y+h,rad);ctx.arcTo(x,y+h,x,y,rad);ctx.arcTo(x,y,x+w,y,rad);ctx.closePath();}
function text(ctx,value,x,y,size,color='#fff',weight='800'){ctx.font=weight+' '+size+'px system-ui,sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(value,x,y);}
function polygon(ctx,points,c){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=c;ctx.fill();}
function fruitShape(ctx,kind,x,y,r,angle){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 const pal=fruitPalette[kind],grad=ctx.createRadialGradient(-r*.25,-r*.35,r*.12,0,0,r*1.12);
 grad.addColorStop(0,pal[1]);grad.addColorStop(.5,pal[0]);grad.addColorStop(1,kind==='bomb'?'#182139':pal[0]);
 ctx.shadowColor='#17244750';ctx.shadowBlur=12;ctx.shadowOffsetY=7;
 if(kind==='watermelon'){
  ellipse(ctx,0,0,r*1.05,r,'#248c68');ctx.shadowBlur=0;ctx.strokeStyle='#a0d883';ctx.lineWidth=r*.09;
  for(let i=-2;i<=2;i++){ctx.beginPath();ctx.ellipse(i*r*.13,0,r*(.18+Math.abs(i)*.19),r*.92,0,-Math.PI*.57,Math.PI*.57);ctx.stroke();}
  ellipse(ctx,-r*.25,-r*.35,r*.21,r*.10,'#d5f7bd99');
 }else if(kind==='apple'){
  ctx.beginPath();ctx.moveTo(0,-r*.68);ctx.bezierCurveTo(-r*.75,-r*1.25,-r*1.12,-r*.22,-r*.86,r*.42);ctx.bezierCurveTo(-r*.64,r*1.02,-r*.22,r*1.03,0,r*.77);ctx.bezierCurveTo(r*.22,r*1.03,r*.67,r*.96,r*.87,r*.38);ctx.bezierCurveTo(r*1.18,-r*.39,r*.66,-r*1.25,0,-r*.68);ctx.fillStyle=grad;ctx.fill();ctx.shadowBlur=0;
  ctx.strokeStyle='#814b2f';ctx.lineWidth=r*.12;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,-r*.7);ctx.lineTo(r*.09,-r*1.10);ctx.stroke();
  ellipse(ctx,r*.35,-r*.92,r*.35,r*.13,'#6ab95b');ellipse(ctx,-r*.4,-r*.32,r*.16,r*.26,'#fff7d36e');
 }else if(kind==='berry'){
  ctx.beginPath();ctx.moveTo(0,r*.97);ctx.bezierCurveTo(-r*.5,r*.54,-r*1.12,-r*.12,-r*.82,-r*.61);ctx.bezierCurveTo(-r*.46,-r*1.10,r*.46,-r*1.10,r*.82,-r*.61);ctx.bezierCurveTo(r*1.12,-r*.12,r*.5,r*.54,0,r*.97);ctx.fillStyle=grad;ctx.fill();ctx.shadowBlur=0;
  polygon(ctx,[[0,-r*.76],[-r*.6,-r*.98],[-r*.30,-r*.48],[0,-r*.69],[r*.30,-r*.48],[r*.6,-r*.98]],'#45af72');
  for(let j=0;j<3;j++)for(let i=0;i<3-j;i++)ellipse(ctx,(i-(2-j)/2)*r*.48,(j-1)*r*.41,r*.049,r*.083,'#fff4b5');
 }else if(kind==='lemon'){
  ctx.rotate(-.30);ellipse(ctx,0,0,r*1.1,r*.77,grad);ctx.shadowBlur=0;
  ellipse(ctx,-r*.94,0,r*.22,r*.23,pal[0]);ellipse(ctx,r*.94,0,r*.22,r*.23,pal[0]);ellipse(ctx,-r*.25,-r*.26,r*.37,r*.12,'#fff7c69a');
 }else if(kind==='pineapple'){
  ellipse(ctx,0,r*.09,r*.72,r*.88,grad);ctx.shadowBlur=0;
  ctx.save();ctx.beginPath();ctx.ellipse(0,r*.09,r*.68,r*.83,0,0,TAU);ctx.clip();ctx.strokeStyle='#be7e38';ctx.lineWidth=r*.07;
  for(let i=-4;i<=4;i++){ctx.beginPath();ctx.moveTo(i*r*.35-r,r);ctx.lineTo(i*r*.35+r,-r);ctx.stroke();ctx.beginPath();ctx.moveTo(i*r*.35-r,-r);ctx.lineTo(i*r*.35+r,r);ctx.stroke();}ctx.restore();
  for(let i=-2;i<=2;i++)polygon(ctx,[[i*r*.16,-r*.68],[i*r*.33,-r*(1.40-Math.abs(i)*.13)],[i*r*.28+r*.24,-r*.66]],i%2?'#39a579':'#72c86a');
 }else if(kind==='bomb'){
  ellipse(ctx,0,0,r*.95,r*.95,grad);ctx.shadowBlur=0;
  ellipse(ctx,-r*.29,-r*.37,r*.21,r*.14,'#e0edff62');
  rounded(ctx,-r*.24,-r*1.1,r*.48,r*.35,5);ctx.fillStyle='#4d4e68';ctx.fill();
  ctx.strokeStyle='#5b4739';ctx.lineWidth=r*.1;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,-r*1.08);ctx.quadraticCurveTo(r*.38,-r*1.4,r*.58,-r*1.17);ctx.stroke();
  polygon(ctx,[[r*.58,-r*1.4],[r*.65,-r*1.18],[r*.87,-r*1.19],[r*.70,-r*1.05],[r*.76,-r*.84],[r*.55,-r*.99],[r*.36,-r*.85],[r*.45,-r*1.06],[r*.30,-r*1.20],[r*.51,-r*1.17]],'#ffbd50');
  text(ctx,'!',0,r*.16,r*.93,'#f2e5e9','950');
 }else { // orange 
  ellipse(ctx,0,0,r*.95,r*.95,grad);ctx.shadowBlur=0;
  ellipse(ctx,-r*.25,-r*.34,r*.21,r*.13,'#fff2ca8c');ellipse(ctx,r*.1,-r*.9,r*.34,r*.12,'#51aa5c');
  for(let j=0;j<8;j++){const a=j*2.39996,d=r*(.35+(j%3)*.12);ellipse(ctx,Math.cos(a)*d,Math.sin(a)*d,1.4,1.4,'#c6732855');}
 }
 ctx.restore();
}
// A short locally predicted blade cut. Points still only come from server
// feedback. Clipped half-fruit drawings keep the species recognizable.
function fruitCut(ctx,p,t){
 const age=(t-p.at)/1000;
 if(age<0||age>.55)return;
 ctx.save();ctx.globalAlpha=clamp(1-age/.55,0,1);
 const r=p.r;
 for(const side of [-1,1]){
  const xx=p.x+side*(age*130+4),yy=p.y+age*age*240;
  ctx.save();ctx.translate(xx,yy);ctx.rotate(side*age*.85);
  ctx.beginPath();ctx.rect(side<0?-r*1.5:0,-r*1.5,r*1.5,r*3);ctx.clip();
  fruitShape(ctx,p.kind,0,0,r,0);ctx.restore();
  ctx.save();ctx.translate(xx,yy);ctx.rotate(side*age*.85);
  ellipse(ctx,side*-1.2,0,r*.10,r*.71,p.kind==='watermelon'?'#ff9f9f':'#fff1b9');
  if(p.kind==='watermelon')for(let j=-1;j<=1;j++)ellipse(ctx,0,j*r*.29,1.7,2.9,'#702b3e');
  ctx.restore();
 }
 ctx.restore();
}
function boardBackground(ctx,mode,t,reduced,stage=1){
 const grad=ctx.createLinearGradient(0,0,0,H);
 if(mode==='fruit'){
  const g=[['#183d4f','#295568','#61436d'],['#292753','#4a3266','#8a4862'],['#381c48','#623151','#9b493d']][stage-1];
  grad.addColorStop(0,g[0]);grad.addColorStop(.63,g[1]);grad.addColorStop(1,g[2]);
 }else{
  const g=[['#78a9e8','#b5d9f8','#e5f2fc'],['#69a8de','#b2d7fc','#f7dbe0'],['#656ec7','#add0f3','#eee6fd'],['#313a86','#8194d9','#c7c9f4']][stage-1];
  grad.addColorStop(0,g[0]);grad.addColorStop(.65,g[1]);grad.addColorStop(1,g[2]);
 }
 ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 if(mode==='fruit'){
  for(let i=0;i<6;i++){const xx=80+i*140,yy=10+Math.sin(i*2)*32;
   const glow=ctx.createRadialGradient(xx,yy,0,xx,yy,190);glow.addColorStop(0,'#c8acd819');glow.addColorStop(1,'#d9d8ff00');ctx.fillStyle=glow;ctx.fillRect(xx-190,0,380,220);
  }
  ctx.strokeStyle='#d9f7ff09';ctx.lineWidth=1.6;
  for(let x=-H;x<W;x+=118){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+H,H);ctx.stroke();}
  ctx.strokeStyle='#ffffff09';for(let y=100;y<H;y+=95){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
  for(let i=0;i<24;i++){const x=(i*137.3)%W,y=(i*71.6+(reduced?0:(t/160)%H))%H;ellipse(ctx,x,y,1.5+(i%3),1.5+(i%3),'#f7c6ff26');}
  // Curved wooden counter/frame contributes a tactile arcade-stage feel.
  ctx.fillStyle='#26304d55';ctx.fillRect(0,H-27,W,27);
  ctx.fillStyle='#f0a56a40';ctx.fillRect(0,H-25,W,4);
 }else{
  if(stage>=3){
   for(let i=0;i<28;i++)ellipse(ctx,(i*181.1)%W,18+(i*53.7)%300,1+(i%3)*.4,1+(i%3)*.4,'#ffffe475');
  }
  const clouds=[[70,100,80],[555,140,120],[229,240,60],[650,327,80]];
  clouds.forEach(([x,y,r],i)=>{const d=reduced?0:Math.sin(t/12000+i)*12;ellipse(ctx,x+d,y,r,r*.22,'#ffffffe0');ellipse(ctx,x+d-r*.2,y-11,r*.6,r*.28,'#ffffffb0');ellipse(ctx,x+d+r*.25,y-6,r*.45,r*.21,'#ffffffe0')});
  polygon(ctx,[[0,H],[0,450],[75,425],[157,472],[225,415],[300,475],[410,435],[480,477],[620,405],[720,460],[720,H]],'#82bddd60');
  polygon(ctx,[[0,H],[0,505],[120,470],[215,520],[385,469],[505,520],[620,462],[720,504],[720,H]],'#90c1ddad');
  if(stage<3)for(let i=0;i<19;i++){const x=i*42-15,w=24+(i%3)*7,h=32+(i*17)%52;
   ctx.fillStyle='#5783ae42';ctx.fillRect(x,H-9-h,w,h);
   for(let j=0;j<3;j++)for(let k=0;k<Math.floor(h/13);k++){ctx.fillStyle='#f7f2d861';ctx.fillRect(x+4+j*8,H-h+k*13,3,5);}
  }
 }
}
function block(ctx,x,y,w,h,color,shadow=true){
 const dep=27,dx=18,frontY=y;
 ctx.save();
 if(shadow){ctx.shadowColor='#4b629240';ctx.shadowBlur=15;ctx.shadowOffsetY=8;}
 polygon(ctx,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],color);
 ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 polygon(ctx,[[x,y],[x+dx,y-dep],[x+w+dx,y-dep],[x+w,y]],'#ffffff5e');
 polygon(ctx,[[x+w,y],[x+w+dx,y-dep],[x+w+dx,y+h-dep],[x+w,y+h]],'#11234146');
 ctx.strokeStyle='#ffffff58';ctx.lineWidth=1.2;ctx.strokeRect(x+.6,y+.6,w-1.2,h-1.2);
 if(w>20){const gloss=ctx.createLinearGradient(0,y,0,y+h);gloss.addColorStop(0,'#ffffff30');gloss.addColorStop(.24,'#ffffff06');gloss.addColorStop(1,'#15294221');ctx.fillStyle=gloss;ctx.fillRect(x+1,y+1,w-2,h-2);ctx.fillStyle='#ffffff35';ctx.fillRect(x+4,y+4,w-8,2);}
 ctx.restore();
}
function hitDistance(x1,y1,x2,y2,x,y){
 const dx=x2-x1,dy=y2-y1,den=dx*dx+dy*dy;
 const k=den?clamp(((x-x1)*dx+(y-y1)*dy)/den,0,1):0;
 return Math.hypot(x-(x1+k*dx),y-(y1+k*dy));
}
export function skillRushView(root,initial,{id,send,now=Date.now,reduced=false}){
 let g=initial,dead=false,raf=0,drag=null,trail=[],particles=[],slices=[],queue=new Set(),pending=new Set(),sending=false,dropBusy=false,lastFeedback=-1,lastLabel='',localNotice='',noticeAt=0,paintedAt=0,lastStage=0,flashAt=-Infinity,flashKind='',bestShown=0;
 const fruit=g.mode==='fruit',desktopKeys=hasFinePointer();
 root.innerHTML=`<section class="rush-skill ${fruit?'rs-orchard':'rs-tower'}">
 <div class="rs-metrics"><div><small>Tus puntos</small><strong data-rs-points>0</strong></div><div><small>${fruit?'Combo':'Pisos'}</small><strong data-rs-combo>0</strong></div><div><small>${fruit?'Frutas cortadas':'Perfectos'}</small><strong data-rs-detail>0</strong></div></div>
 <div class="rs-coach">
 <div class="rs-phase"><span data-rs-stage-icon>✨</span><div><small data-rs-stage-step>FASE 1</small><strong data-rs-stage>Prepárate</strong></div></div>
 <div class="rs-coach-meter"><div><small data-rs-meter-label></small><b data-rs-best></b></div><div class="rs-track" aria-hidden="true"><i data-rs-meter></i></div></div>
 </div>
 <div class="rs-board"><canvas width="${W}" height="${H}" tabindex="0" aria-label="${fruit?'Frutas que saltan. Desliza el dedo sobre ellas o usa teclas numéricas.':'Torre en movimiento. Presiona Espacio o pulsa el área de juego para colocar un bloque.'}"></canvas><div class="rs-announcement" data-rs-notice role="status"></div></div>
 ${fruit?'':'<button type="button" class="rs-drop">Construir piso <span>Espacio</span></button>'}
 <p class="rs-help">${fruit?'Desliza para encadenar frutas y mantener tu racha. Las bombas restan puntos. En PC usa el mouse o las teclas 1–9 que aparecen junto a cada fruta.':'Espera la guía verde y coloca el bloque sin perder ancho. Encadena perfectos para sumar bonificaciones. En PC pulsa Espacio.'}</p></section>`;
 const $=s=>root.querySelector(s),cv=$('canvas'),ctx=cv.getContext('2d'),events=new AbortController(),on=(el,type,fn)=>el.addEventListener(type,fn,{signal:events.signal});
 const live=()=>!dead&&!g.finished&&g.lane&&!g.lane.done&&now()>=g.startAt&&now()<g.endAt;
 const player=()=>g.players.find(p=>p.id===id);
 const visible=(t=now())=>g.items.filter(o=>t>=o.at&&t<=o.at+o.duration&&!g.lane?.cuts?.includes(o.id)&&!pending.has(o.id)&&!queue.has(o.id)).map(o=>({item:o,...fruitPosition(o,t)})).filter(o=>o.y<1.08);
 function pulse(message){localNotice=message;noticeAt=now();}
 const put=(selector,value)=>{const el=$(selector),str=String(value);if(el.textContent!==str)el.textContent=str;};
 function announce(){
  const lane=g.lane,p=player();if(!lane)return;
  const t=now(),left=t<g.startAt?Math.max(1,Math.ceil((g.startAt-t)/1000)):0;
  const remaining=fruit?fruitComboRemaining(lane,t):0;
  const phase=fruit?fruitStage(t-g.startAt):towerStage(lane.floor),align=fruit||lane.done?null:towerAlignment(lane,t);
  put('[data-rs-points]',(p?.score??0).toLocaleString('es-CL'));
  put('[data-rs-combo]',fruit?'×'+(remaining>0?lane.combo||0:0):Math.max(0,lane.floor-1));
  put('[data-rs-detail]',fruit?(lane.fruit||0):(lane.perfect||0));
  put('[data-rs-stage-step]','FASE '+phase.index+'/'+(fruit?3:4));
  put('[data-rs-stage]',phase.name);
  put('[data-rs-stage-icon]',fruit?['🍉','⚡','🔥'][phase.index-1]:['🏗️','🏙️','☁️','✨'][phase.index-1]);
  put('[data-rs-best]',fruit?'Récord ×'+(lane.bestCombo||0):'Perfectos seguidos ×'+(lane.streak||0));
  put('[data-rs-meter-label]',fruit?(remaining>0?'Racha ×'+lane.combo:'Racha activa'):(align?.perfect?'¡AHORA!':'Alineación'));
  const meter=$('[data-rs-meter]');meter.style.transform='scaleX('+(fruit?remaining:(t>=g.startAt?align?.ratio||0:0))+')';
  meter.parentElement.classList.toggle('rs-meter-good',fruit?remaining>0&&lane.combo>=3:!!align?.perfect&&t>=g.startAt);
  if(lastStage!==phase.index){if(lastStage>0&&!left){pulse(fruit?phase.name:'¡'+phase.name+'!');flashKind='stage';flashAt=t;if(!reduced)Audio.sfx('go');}lastStage=phase.index;}

  let label=g.finished?'':lane.done?'¡Torre terminada! Espera a tus rivales…':left?'Prepárate · '+left:t<noticeAt+1300?localNotice:'';
  if(label!==lastLabel){lastLabel=label;const el=$('[data-rs-notice]');el.textContent=label;el.hidden=!label;}
  if(!fruit)$('.rs-drop').disabled=!live()||dropBusy;
 }
 function spark(x,y,kind){
  if(reduced)return;const c=fruitPalette[kind]?.[0]||'#e0b5ff';
  for(let i=0;i<10;i++){const a=i*TAU/10+Math.random()*.3,v=1.7+Math.random()*4;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:450+Math.random()*190,c,size:3+Math.random()*7,at:now()});}
  if(particles.length>120)particles=particles.slice(-120);
 }
 async function flush(){
  if(sending||dead||!queue.size)return;sending=true;
  const ids=Array.from(queue).slice(0,6);ids.forEach(x=>{queue.delete(x);pending.add(x)});
  try{await send({op:'slice',targets:ids});}
  catch(e){pulse(e?.message||'No se pudo enviar el corte.');}
  finally{ids.forEach(x=>pending.delete(x));sending=false;if(queue.size&&!dead)flush();}
 }
 function cut(a,b){
  if(!live())return;
  const fruits=visible();
  for(const f of fruits){
   const r=fruitRadius(f.item.kind);
   if(hitDistance(a.x,a.y,b.x,b.y,f.x*W,f.y*H)<r+7){
    queue.add(f.item.id);spark(f.x*W,f.y*H,f.item.kind);
    if(!reduced&&f.item.kind!=='bomb')slices.push({x:f.x*W,y:f.y*H,r,kind:f.item.kind,at:now()});
   }
  }
  flush();
 }
 function keyCut(k){
  if(!live())return;const f=visible().find(f=>fruitKeySlot(f.item)===k);if(!f)return;
  queue.add(f.item.id);spark(f.x*W,f.y*H,f.item.kind);
  if(!reduced&&f.item.kind!=='bomb')slices.push({x:f.x*W,y:f.y*H,r:fruitRadius(f.item.kind),kind:f.item.kind,at:now()});
  flush();
 }
 function pos(e){const b=cv.getBoundingClientRect();return {x:clamp((e.clientX-b.left)/b.width*W,0,W),y:clamp((e.clientY-b.top)/b.height*H,0,H)}}
 async function drop(){
  if(!live()||dropBusy)return;dropBusy=true;announce();
  try{await send({op:'drop',floor:g.lane.floor});}
  catch(e){pulse(e?.message||'Espera un momento.');}
  finally{dropBusy=false;if(!dead)announce();}
 }
 on(cv,'pointerdown',e=>{
  if(!live())return;e.preventDefault();if(!fruit){drop();return;}
  if(drag&&drag.pointerId!==e.pointerId)return;
  try{cv.setPointerCapture(e.pointerId)}catch{}
  const p=pos(e);drag={pointerId:e.pointerId,...p};trail.push({...p,t:now()});cut(p,p);
 });
 on(cv,'pointermove',e=>{
  if(!fruit||!drag||drag.pointerId!==e.pointerId)return;e.preventDefault();
  const p=pos(e);cut(drag,p);drag={pointerId:e.pointerId,...p};trail.push({...p,t:now()});if(trail.length>22)trail.shift();
 });
 function release(e){if(drag?.pointerId===e.pointerId)drag=null;}
 on(cv,'pointerup',release);on(cv,'pointercancel',release);on(cv,'lostpointercapture',release);
 if(!fruit)$('.rs-drop').onclick=drop;
 on(window,'keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.isContentEditable||document.querySelector('dialog[open]'))return;
  if(fruit&&/^[1-9]$/.test(e.key)){e.preventDefault();keyCut(+e.key);}
  if(!fruit&&(e.code==='Space'||e.key==='Enter')&&!e.target?.closest('button')){e.preventDefault();drop();}
 });
 function paintFruit(t){
  boardBackground(ctx,'fruit',t,reduced,fruitStage(t-g.startAt).index);
  const all=visible(t);all.forEach((f,i)=>{
   const x=f.x*W,y=f.y*H,r=fruitRadius(f.item.kind);
   if(f.item.kind==='bomb'){ctx.beginPath();ctx.arc(x,y,r+8,0,TAU);ctx.strokeStyle='#ff855ac0';ctx.lineWidth=2.5;ctx.stroke();}
   fruitShape(ctx,f.item.kind,x,y,r,reduced?0:f.rotation);
   if(desktopKeys){ellipse(ctx,x+r*.73,y+r*.72,11,11,'#fffef0ee');text(ctx,String(fruitKeySlot(f.item)),x+r*.73,y+r*.72,14,'#4e3760');}
  });
  if(!reduced){
   slices=slices.filter(p=>t-p.at<550).slice(-18);for(const p of slices)fruitCut(ctx,p,t);
   trail=trail.filter(p=>t-p.t<170);if(trail.length>1){ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=8;ctx.strokeStyle='#fff8dfb0';ctx.beginPath();trail.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.stroke();}
   particles=particles.filter(p=>t-p.at<p.life);for(const p of particles){const age=(t-p.at)/16;ctx.globalAlpha=clamp(1-(t-p.at)/p.life,0,1);ellipse(ctx,p.x+p.vx*age,p.y+p.vy*age+age*age*.13,p.size,p.size*.82,p.c);}ctx.globalAlpha=1;
  }
  const flashAge=t-flashAt;
  if(!reduced&&flashAge>=0&&flashAge<420){ctx.save();ctx.strokeStyle=(flashKind==='bomb'?'#ff5b55':'#ffde77');ctx.lineWidth=12;ctx.globalAlpha=.7*(1-flashAge/420);ctx.strokeRect(5,5,W-10,H-10);ctx.restore();}
  if(t<g.startAt){text(ctx,'🍉',W/2,200,96);text(ctx,'¡A cortar!',W/2,295,50);text(ctx,'Atrapa las frutas en el aire',W/2,355,27,'#f8ddfd','600');}
 }
 function paintTower(t){
  const lane=g.lane;if(!lane)return;
  const ageMs=t-(lane.feedback?.at??0),rise=!reduced&&lane.floor>1&&ageMs>=0?Math.max(0,1-ageMs/230)**2:0
  skyline(ctx,W,H,lane.floor-1-rise,reduced?0:t);
  const step=H>700?54:36,h=step,stack=lane.blocks||[],base=H-h-9-(stack.length>10?rise*step:0);
  const first=Math.max(0,stack.length-10);
  // Camera follows the tower upwards so the moving block always remains well
  // inside the visible stage, even after dozens of floors.
  for(let i=first;i<stack.length;i++){const b=stack[i];const y=base-(i-first)*step;const x=W*.10+(b.x-b.width/2)*W*.77,w=b.width*W*.77;
   block(ctx,x,y,w,h,colors[Math.floor(i/4)%colors.length]);facade(ctx,x,y,w,h,i);if(i===0){ctx.fillStyle='#5368ac55';ctx.fillRect(x-18,y+h+6,w+60,8);}
  }
  const levelY=base-(stack.length-first)*step;
  const moving=towerAlignment(lane,t),xx=W*.10+(moving.x-moving.width/2)*W*.77,ww=moving.width*W*.77;
  if(!lane.done&&!g.finished&&t>=g.startAt){
   const cx=W*.1+lane.center*W*.77,sw=lane.width*W*.77;
   ctx.save();ctx.setLineDash([8,7]);ctx.strokeStyle=moving.perfect?'#118a64':'#364d8c';ctx.lineWidth=moving.perfect?4:2;ctx.strokeRect(cx-sw/2,levelY,sw,h);ctx.restore();
   const zone=.032*W*.77;rounded(ctx,cx-zone,levelY-34,zone*2,6,3);ctx.fillStyle='#27be88';ctx.fill();
   ctx.beginPath();ctx.moveTo(cx,levelY-35);ctx.lineTo(cx,levelY+h+4);ctx.strokeStyle='#148c72a0';ctx.lineWidth=1.4;ctx.stroke();
   const lineY=levelY+h+10;ctx.beginPath();ctx.moveTo(65,lineY);ctx.lineTo(W-60,lineY);ctx.strokeStyle='#ffffff60';ctx.lineWidth=2;ctx.stroke();
   crane(ctx,xx,levelY,ww);block(ctx,xx,levelY,ww,h,moving.perfect?'#21ad87':colors[stack.length%colors.length]);
   facade(ctx,xx,levelY,ww,lane.floor);ellipse(ctx,xx+ww/2,levelY-30,4.5,4.5,moving.perfect?'#0b805a':'#344d84');
   if(moving.perfect){ctx.save();ctx.strokeStyle='#a3ffbf';ctx.lineWidth=4;ctx.strokeRect(xx+1,levelY+1,ww-2,h-2);ctx.restore();}
   const markW=160,markX=W-180,markY=19;
   rounded(ctx,markX,markY,markW,36,12);ctx.fillStyle='#213758b8';ctx.fill();
   text(ctx,'Piso '+lane.floor,markX+markW/2,markY+18,20,'#fff');
  }
  const f=lane.feedback,age=f?t-f.at:999;
  if(!reduced&&f?.kind==='perfect'&&age>=0&&age<520){ctx.save();ctx.globalAlpha=.6*(1-age/520);ctx.strokeStyle='#fff8b0';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(W*.1+lane.center*W*.77,levelY+step+h/2,20+age*.25,12+age*.08,0,0,TAU);ctx.stroke();ctx.restore();}
  if(!reduced&&f&&age>=0&&age<650&&(f.removed||f.kind==='fall')){
   const r=f.removed||{x:f.x,width:f.width};ctx.globalAlpha=1-age/650;
   ctx.save();const cx=W*.1+(r.x-r.width/2)*W*.77,yy=levelY+step+(age/22)**2*.7;
   ctx.translate(cx,yy);ctx.rotate(age/800*(r.x<lane.center?-1:1));block(ctx,0,0,r.width*W*.77,h,'#f4a76c',false);ctx.restore();ctx.globalAlpha=1;
  }
  if(t<g.startAt){text(ctx,'¡Construye alto!',W/2,155,44,'#324c81');text(ctx,'Haz coincidir los bloques',W/2,210,27,'#476995','600');}
  if(lane.done){text(ctx,'Fin de tu torre',W/2,143,40,'#354f82');text(ctx,Math.max(0,lane.floor-1)+' pisos · '+(player()?.score||0)+' pts',W/2,199,25,'#435f8f','700');}
  if(first>0)text(ctx,'+'+first+' pisos debajo',W/2,H-12,16,'#43668d','700');
 }
 function frame(){
  if(dead)return;const t=now();
  if(!reduced||t-paintedAt>=32){paintedAt=t;if(fruit)paintFruit(t);else paintTower(t);announce();}
  raf=requestAnimationFrame(frame);
 }
 function update(state){
  if(dead)return;g=state;const f=g.lane?.feedback;
  if(f&&f.seq!==lastFeedback){lastFeedback=f.seq;
   if(f.kind==='bomb'){pulse('¡Bomba! '+f.points+' pts · Racha perdida');flashKind='bomb';flashAt=now();Audio.sfx('wrong');}
   else if(f.kind==='fruit'){
    const milestone=[3,6,10,15].filter(k=>g.lane.bestCombo>=k&&bestShown<k).pop();
    const prefix=milestone===15?'¡LEYENDA! ':milestone===10?'¡INCREÍBLE! ':milestone===6?'¡SUPERCOMBO! ':milestone===3?'¡COMBO! ':'';
    bestShown=Math.max(bestShown,g.lane.bestCombo||0);
    pulse(prefix+'+'+f.points+' pts'+(g.lane.combo>=3?' · ×'+g.lane.combo:''));
    if(milestone){flashKind='combo';flashAt=now();}
    Audio.sfx(milestone?'correct':'tap');
   }
   else if(f.kind==='perfect'){pulse((g.lane.streak>=3?'¡PERFECTOS ×'+g.lane.streak+'!':'¡PERFECTO!')+' +'+f.points);Audio.sfx('correct');}
   else if(f.kind==='stack'){pulse('¡Bien! +'+f.points);Audio.sfx('tap');}
   else if(f.kind==='fall'){pulse('¡Uy! Tu torre se cayó');Audio.sfx('wrong');}
  }
  announce();
 }
 update(initial);raf=requestAnimationFrame(frame);
 return {update,destroy(){dead=true;cancelAnimationFrame(raf);events.abort();queue.clear();pending.clear();slices=[];particles=[];drag=null;}};
}
