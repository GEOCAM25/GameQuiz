import {playSnakeOrchard} from './pulse-snake-orchard.mjs'
import {playOracleChance} from './pulse-oracle-chance.mjs'
import {playCentralRoutes} from './pulse-central-routes.mjs'
import {playTrainCase} from './pulse-train-case.mjs'
import {playAurora} from './pulse-aurora.mjs'
import {playFranco} from './pulse-franco.mjs'
import {playPenalties} from './pulse-penalty.mjs'
import {playPizza} from './pulse-pizza.mjs'
import {playNightDelivery} from './pulse-night-delivery.mjs'
import {playMeadowMagic} from './pulse-meadow-magic.mjs'
import {miniGame} from './pulse-mini.mjs'
import {pulseFrioV2} from './pulse-frio-v2.mjs';
import {pulseSnake} from './pulse-extra.mjs'
import {quickQuiz,pulseQuizIds,pulseMemory} from './pulse-quick.mjs'
import {pulseOrbita} from './pulse-orbita.mjs'
import {pulseGarden} from './pulse-garden-gems.mjs'
import {pulseForest} from './pulse-forest-lights.mjs'
import {pulseNeon} from './pulse-neon-run.mjs'
import {pulseMath} from './pulse-math-mind.mjs'
import {pulsePairs} from './pulse-pairs-flash.mjs'
import {pulseHoop} from './pulse-hoop-orbital.mjs'
import {pulseReef} from './pulse-reef-v2.mjs'
import {pulseLuna} from './pulse-luna-v2.mjs'
import {pulseTool} from './pulse-tools.mjs'
import {pulseTools} from './pulse-list.mjs'
import {Audio} from './audio.mjs'
import {storage,toast} from './ui.mjs'
import {consoleView} from './pulse-retro.mjs'
import {broadcast} from './pulse-live.mjs'
const tau=2*Math.PI
const choices=a=>a[Math.floor(Math.random()*a.length)]
function canvas(root,w=420,h=600){
 root.innerHTML='<canvas class="pulse-art" width="'+w*2+'" height="'+h*2+'"></canvas><div class="p-overlay"></div>'
 const cv=root.firstChild,c=cv.getContext('2d'),ui=cv.nextSibling
 c.scale(2,2)
 const coords=e=>{const b=cv.getBoundingClientRect();return [(e.clientX-b.left)*w/b.width,(e.clientY-b.top)*h/b.height]}
 function rect(x,y,a,b,col,r=0){c.fillStyle=col;c.beginPath();c.roundRect(x,y,a,b,r);c.fill()}
 function oval(x,y,a,b,col,slant=0){c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,slant,0,tau);c.fill()}
 function sky(...colors){const g=c.createLinearGradient(0,0,0,h);colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));rect(0,0,w,h,g)}
 function line(x,y,X,Y,col,size=2){c.strokeStyle=col;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 return {cv,c,coords,ui,rect,oval,sky,line}
}
function petals(a,x,y,r,angle,n,mask,leaf=false){
 const {c,oval,line}=a
 c.save();c.translate(x,y);c.rotate(angle)
 for(let i=0;i<n;i++){
  c.rotate(tau/n)
  if(mask?.has(i))continue
  const len=r*(.91+.065*Math.sin(i*9)),d=r*.16
  c.beginPath();c.moveTo(0,-r*.19);c.bezierCurveTo(-d*1.6,-r*.47,-d,-len,0,-len);c.bezierCurveTo(d,-len,d*1.55,-r*.45,0,-r*.19)
  c.fillStyle=i%2?'#f6f3ec':'#fffef8';c.strokeStyle='#283a44';c.lineWidth=.3+r*.008;c.fill();c.stroke()
  if(r>25)line(0,-r*.3,0,-r*.77,'#9d9e9e77',r*.009)
 }
 const gold=c.createRadialGradient(-r*.08,-r*.13,0,0,0,r*.31)
 gold.addColorStop(0,'#fff16a');gold.addColorStop(.65,'#ffbe0a');gold.addColorStop(1,'#e47908')
 oval(0,0,r*.303,r*.303,gold);c.strokeStyle='#6d4513';c.stroke()
 if(r>32)for(let i=0;i<58;i++)oval(Math.cos(2.4*i)*Math.sqrt(i)*r*.035,Math.sin(2.4*i)*Math.sqrt(i)*r*.035,r*.009,r*.009,i%3?'#af58183d':'#fffba262')
 c.restore()
}
function garden(root,ctx){
 const a=canvas(root),{cv,c,coords,ui,rect,oval,sky,line}=a
 cv.setAttribute('aria-label','Prado de margaritas. Toca una flor y luego sus pétalos.')
 let picked=false,n=12,mask=new Set(),lost=[],frame=0,yes=true,flowers=[],seed=177
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 function landscape(){
  sky('#1179e9','#56cafd','#f7fcf4')
  for(let j=0;j<14;j++)oval(34+(j*167)%412,106+Math.sin(j)*15,25+random()*44,8+random()*8,'#ffffff3b')
  oval(94,249,362,111,'#24744e');oval(350,224,242,89,'#409041')
  rect(0,204,420,396,'#125a3a')
  for(let i=0;i<800;i++){
   const x=random()*420,y=148+random()*465,k=(y-105)*.2
   line(x,y,x+random()*k-k/2,y+k,['#b3c926','#73ae35','#248746','#194b36'][i%4],2+random()*7)
  }
  flowers=[]
  for(let row=0;row<19;row++){
   const d=(row/18)**2,y=144+442*d,r=5+59*d
   for(let x=-r;x<420+r;x+=r*1.82){
    const X=x+random()*r,Y=y+random()*r*.72,R=r*(.82+random()*.38)
    line(X,Y,X+3,Y+R*2,'#17392b',R*.1);oval(X+R*.5,Y+R,R*.66,R*.17,'#80bf32',-.63)
    flowers.push([X,Y,R]);petals(a,X,Y,R,random()*3,11+row%4)
   }
  }
  ui.innerHTML='<h2 class="p-cloud">Elige una margarita</h2>'
 }
 function draw(){
  sky('#158fff','#47c3ff','#a3dfef')
  c.beginPath();c.moveTo(198,650);c.quadraticCurveTo(160,480,210,268);c.strokeStyle='#185936';c.lineWidth=17;c.stroke();c.strokeStyle='#6eb62a';c.lineWidth=10;c.stroke()
  for(const [x,y,s] of [[182,504,-1],[184,556,1]]){
   c.save();c.translate(x,y);c.scale(s,1);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(79,-16,96,-139);c.quadraticCurveTo(0,-86,0,0);c.fillStyle='#61ad28';c.fill();c.lineWidth=3;c.strokeStyle='#174a38';c.stroke();line(1,-3,76,-106,'#305b21',3);c.restore()
  }
  petals(a,210,255,184,0,n,mask,true)
  lost=lost.filter(p=>(ctx.now()-p.t)<850)
  for(const p of lost){const t=(ctx.now()-p.t)/850;oval(p.x+80*Math.sin(t*4),p.y+640*t*t,16,55,'#fff',p.rot+t*5)}
  if(lost.length)frame=requestAnimationFrame(draw)
 }
 function message(){
  ui.innerHTML='<h2 class="p-cloud">'+(mask.size?((mask.size%2===1)===yes?'Me quiere':'No me quiere'):'Quita un pétalo')+'</h2><button class="pulse-btn p-bottom">'+(mask.size===n?'Otra margarita':'Cambiar flor')+'</button>'
  ui.querySelector('button').onclick=reset
 }
 function reset(){cancelAnimationFrame(frame);picked=false;mask.clear();lost=[];landscape()}
 cv.onclick=e=>{
  const [x,y]=coords(e)
  if(!picked){
   if(!flowers.some(([X,Y,r])=>Math.hypot(X-x,Y-y)<r*1.34))return
   picked=true;n=choices([10,11,12,13,14]);yes=Math.random()>.5
  }else{
   if(mask.size>=n)return
   let i=(Math.round((Math.atan2(y-255,x-210)+Math.PI/2)*n/tau)-1+n)%n
   if(Math.hypot(x-210,y-255)>186)return
   while(mask.has(i))i=(i+1)%n
   mask.add(i);const rot=tau*(i+1)/n
   if(!ctx.reduced)lost.push({x:210+100*Math.sin(rot),y:255-100*Math.cos(rot),t:ctx.now(),rot})
  }
  Audio.sfx(mask.size===n?'win':'bite');message();cancelAnimationFrame(frame);draw()
 }
 landscape()
 return ()=>cancelAnimationFrame(frame)
}
function aurora(root,ctx){
 const {cv,c,coords,ui,sky,oval,rect,line}=canvas(root);cv.dataset.gesture=''
 let strokes=[],drawing=null,color=0
 const tones=['#5bffbc','#ed85ff','#78daff','#ffe376']
 function draw(){
  sky('#130c3f','#352069','#9c599f')
  for(let j=0;j<198;j++)oval(j*173%420,(j*176.367+Math.sin(j*5)*53+53)%470,.45+j%4*.25,.45+j%4*.25,'#fff9')
  c.save();c.globalCompositeOperation='screen';c.lineCap='round'
  for(const {pts,col} of strokes){
   c.beginPath()
   for(let j=0;j<pts.length;j++){
    const [x,y]=pts[j]
    c.lineTo(x,y)
   }
   for(const [w,alpha] of [[45,'12'],[27,'20'],[13,'40'],[4,'bf']]){c.lineWidth=w;c.strokeStyle=col+alpha;c.stroke()}
   for(let j=0;j<pts.length;j++){
    const [x,y]=pts[j],h=54+Math.sin(j*.42)*20,g=c.createLinearGradient(x,y,x,y-h)
    g.addColorStop(0,col+'9a');g.addColorStop(1,col+'00');line(x,y,x+6,y-h,g,5)
   }
  }
  c.restore()
  for(let k=0;k<3;k++){
   c.fillStyle=['#352b65','#231c4b','#101531'][k];c.beginPath();c.moveTo(0,600)
   for(let x=0;x<=420;x+=3)c.lineTo(x,415+k*36+34*Math.sin(x*.023+k*2)+10*Math.cos(x*.063+k))
   c.lineTo(420,600);c.fill()
  }
  for(let i=0;i<48;i++){
   const x=i*9,h=23+(i*27%37)+Math.abs(x-200)*.32
   for(let j=0;j<4;j++){const y=533-h+j*h*.18;c.fillStyle='#0a1029';c.beginPath();c.moveTo(x,y);c.lineTo(x-h*.16,y+h*.46);c.lineTo(x+h*.16,y+h*.46);c.fill()}
  }
  rect(0,530,420,70,'#0a1029')
 }
 ui.innerHTML=`<h2 class="p-cloud">Dibuja una aurora</h2><div class="p-brush">${tones.map((col,i)=>`<button aria-label="Color ${i+1}" style="background:${col}" aria-pressed="${i===0}"></button>`).join('')}<button>Deshacer</button><button>Guardar</button></div>`
 ui.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
  if(i<4){ui.querySelectorAll('button')[color].setAttribute('aria-pressed',false);color=i;b.setAttribute('aria-pressed',true)}
  else if(i===4){strokes.pop();draw()}
  else {const link=document.createElement('a');link.download='Mi-aurora.png';link.href=cv.toDataURL();link.click()}
 })
 cv.onpointerdown=e=>{if(!e.isPrimary)return;cv.setPointerCapture(e.pointerId);drawing={pts:[coords(e)],col:tones[color]};strokes.push(drawing);if(strokes.length>70)strokes.shift();ui.firstChild.hidden=true;draw()}
 cv.onpointermove=e=>{if(!drawing||!e.isPrimary)return;const [x,y]=coords(e),[u,v]=drawing.pts.at(-1);const d=Math.hypot(x-u,y-v)
  if(d>3&&drawing.pts.length<480){
   const steps=Math.ceil(d/3)
   for(let j=1;j<=steps;j++)drawing.pts.push([u+(x-u)*j/steps,v+(y-v)*j/steps])
   draw()
  }}
 cv.onpointercancel=cv.onpointerup=()=>drawing=null;draw()
}

function runner(root,ctx,road){
 const {c,cv,ui,coords,rect,oval,sky,line}=canvas(root)
 const key=road?'road':'neon'
 let best=storage.get('best-'+key,0),active=false,frame,t0,last,dist=0,y=0,vy=0,lane=1,carX=210,buffer=0,targets=[],count=0
 const lanes=[100,210,320],goal=road?24:18
 function car(x,y,col){
  c.save();c.translate(x,y);rect(-30,-43,60,98,'#130e297f',13)
  for(const u of [-29,18])for(const v of [-31,21])rect(u,v,11,22,'#0d0d20',3)
  rect(-26,-46,52,92,col,12);rect(-21,-29,42,57,'#16203e',9);rect(-18,-10,36,23,col,4)
  rect(-15,-26,30,5,'#72c7f8',4);rect(-2,-45,4,90,'#fff6')
  for(const u of [-21,9]){rect(u,-42,12,6,'#fffece',4);rect(u,36,12,6,'#ff134c',4)}
  c.restore()
 }
 function paint(){
  if(road){
   sky('#08102c','#613e86','#572865')
   for(let i=0;i<16;i++){
    const k=(i*108+dist*.63)%925-140,x=i%2?383:-33
    rect(x,k,70,100,'#172442')
    for(let j=0;j<7;j++)rect(x+8,k+6+j*13,53,4,j%3?'#6a78be':'#f993b9')
   }
   rect(41,0,338,600,'#232438')
   for(const x of [43,372])line(x,0,x,600,'#32e8d9',5)
   for(let i=0;i<16;i++){
    const y=(dist+i*42)%672-50
    for(const x of [155,265])rect(x,y,4,21,'#c7bcce')
    for(const x of [26,382])rect(x,y,12,24,i%2?'#ffd44b':'#ee497b',2)
   }
   for(const o of targets)car(lanes[o.lane],dist-o.d,['#ffbe48','#88ceff','#fd4e68'][o.lane])
   car(carX,485,'#40ffbf')
  }else{
   sky('#10082f','#302072','#e853a2')
   oval(307,220,81,81,'#ffab65')
   for(let i=0;i<10;i++)rect(222,225+i*8,170,2+i*.45,'#733a97')
   for(let i=0;i<32;i++){
    const x=460-((i*29+.23*dist)%928),h=48+(i*37%160)
    rect(x,450-h,30,h,'#211747')
    for(let j=0;j<h/12-1;j++)rect(x+4,458-h+j*12,i%3?6:20,3,j%2?'#663671':'#b368ba')
   }
   rect(0,450,420,150,'#131032')
   for(let i=-13;i<14;i++)line(210+i*32-dist%32,450,210+3*(i*32-dist%32),600,'#592d8e')
   for(let i=0;i<9;i++)line(0,450+i*i*2,420,450+i*i*2,'#703188')
   line(0,450,420,450,'#73fff8',4)
   for(const o of targets){
    const x=o.d-dist
    c.beginPath();c.moveTo(x,448);c.lineTo(x+21,451-o.h);c.lineTo(x+42,448);c.closePath();c.fillStyle='#390c43';c.fill();c.strokeStyle='#ff558d';c.lineWidth=4;c.stroke()
   }
   c.save();c.translate(91,430-y);c.rotate(y?dist/35:0);c.shadowColor='#0affcb';c.shadowBlur=26;rect(-18,-18,36,36,'#46ffea',7);c.shadowBlur=0
   rect(-13,-10,26,16,'#11284c',5);for(const x of [-8,4])rect(x,-6,5,8,'#efffff',2);c.restore()
  }
 }
 function end(win){
  active=false;best=Math.max(best,count);storage.set('best-'+key,best);Audio.sfx(win?'win':'wrong')
  menu(win?'¡Meta!':count+' de '+goal,'Reintentar')
 }
 function step(){
  if(!active)return
  frame=requestAnimationFrame(step)
  if(ctx.paused())return
  const now=ctx.now()
  if(now<t0){ui.querySelector('strong').textContent=Math.ceil((t0-now)/1000);return}
  if(last===0){ui.innerHTML='<b class="p-score"></b>';last=now;Audio.sfx('go')}
  const dt=Math.min(.05,(now-last)/1000);last=now
  dist+=(road?286+7*count:243+6*count)*dt
  if(road)carX+=Math.sign(lanes[lane]-carX)*Math.min(Math.abs(lanes[lane]-carX),dt*680)
  else{
   if(y===0&&now<=buffer){vy=635;buffer=0;Audio.sfx('jump')}
   vy-=1700*dt;y=Math.max(0,y+vy*dt)
  }
  paint()
  for(const o of targets){
   if(o.passed)continue
   const pos=road?dist-o.d:o.d-dist
   if(road?Math.abs(pos-485)<82&&Math.abs(lanes[o.lane]-carX)<48:pos<105&&pos+42>77&&y<o.h-7-Math.max(0,Math.abs(pos+21-91)-14)*o.h/21){end(false);return}
   if(road?pos>568:pos<35){o.passed=true;count++;Audio.sfx('bite')}
  }
  ui.firstChild.textContent=count+' / '+goal+'  ·  '+(road?'Santiago de noche':'Fuga de neón')
  if(count===goal)end(true)
 }
 function start(){
  dist=y=vy=count=buffer=last=0;lane=1;carX=210;active=true
  targets=Array.from({length:goal},(_,i)=>({d:road?100+i*225:490+i*307+(i%3)*20,h:choices([42,54,69]),lane:Math.floor(Math.random()*3)}))
  t0=ctx.now()+3000;ui.innerHTML='<strong class="p-count">3</strong>';paint();step()
 }
 function menu(label,cta){
  ui.innerHTML=`<div class="p-run"><small>RÉCORD · ${best} / ${goal}</small><strong>${label}</strong><span>${road?'Toca izquierda o derecha para cambiar de carril':'Toca la pantalla para saltar los pinchos'}</span><button class="pulse-btn">${cta}</button></div>`
  ui.querySelector('button').onclick=start
 }
 function move(change){if(!active)return;if(road)lane=Math.max(0,Math.min(2,lane+change));else if(ctx.now()>=t0)buffer=ctx.now()+120}
 cv.onpointerdown=e=>move(coords(e)[0]<210?-1:1)
 window.addEventListener('keydown',e=>{if(!ctx.paused()&&!e.repeat&&['ArrowLeft','ArrowRight','Space'].includes(e.code)){e.preventDefault();move(e.code==='ArrowLeft'?-1:1)}},{signal:ctx.signal})
 targets=road?[{d:-136,lane:0},{d:-295,lane:2}]:[{d:274,h:59}];paint();menu(road?'Turno de noche':'Fuga de neón','Empezar')
 return ()=>cancelAnimationFrame(frame)
}
function lucky(root,ctx={}){
 root.innerHTML='<div class="p-lucky"><h2>Tu oráculo</h2><div class="p-orb"><strong>Elige una pregunta y mezcla</strong></div><div class="p-nums"></div><button class="pulse-btn">Mezclar</button></div>'
 const q=s=>root.querySelector(s)
 q('button').onclick=()=>{
  if(ctx.paused?.())return;if(!ctx.reduced&&!matchMedia('(prefers-reduced-motion: reduce)').matches)q('.p-orb').animate([{transform:'rotateY(180deg) scale(.7)'},{transform:'none'}],{duration:530})
  q('strong').textContent=choices(['Hoy te toca dar el primer paso','Sí, pero con paciencia','Es hora de cambiar de plan','Dile lo que piensas','Pregunta de nuevo al atardecer','Hazlo con amigos','La respuesta está en un mensaje pendiente'])
  const nums=new Set();while(nums.size<3)nums.add(1+Math.floor(Math.random()*99))
  q('.p-nums').innerHTML=[...nums].map(n=>'<b>'+n+'</b>').join('');Audio.sfx('dice')
 }
}

const stories={
 central:[
 ['Una voz en la niebla','«No veo el sendero. La llamada se corta…»','¿Qué le preguntas primero?',['Su ubicación y último punto visible','Qué llevaba en la mochila','A qué hora sale el sol'],0,'La mochila no aparece en el mapa. Primero hay que ubicar la llamada.'],
 ['El muelle','«Veo una boya roja, un letrero con un 7 y dos grúas».','¿Qué referencia anotas?',['Plaza del Faro','Muelle 7, junto a las grúas','Playa Norte'],1,'El número de muelle permite distinguir dos zonas con boyas rojas.'],
 ['Dos voces','«Vine con mi hermana. Vemos las luces de su vehículo».','¿Qué dato corriges en el reporte?',['El clima','La hora de llegada','El número de personas'],2,'El equipo recibió un reporte inicial de una persona. Eran dos.']
 ],
 casefile:[
 ['Un reloj detenido','Alguien retiró un violín de la consigna a las 22:14. La cámara del andén marca las 22:09. El reloj atrasa cinco minutos.','¿A qué hora real se grabó la imagen?',['22:04','22:14','22:19'],1,'Al reloj atrasado hay que sumarle cinco minutos.'],
 ['Una pista de papel','Una foto tomada a las 22:14 muestra a Bruno dentro de un tren en marcha. Luz y Vera seguían en la estación.','¿Quién tiene una coartada?',['Bruno','Luz','Vera'],0,'La imagen sitúa a Bruno fuera de la estación en el momento del robo.'],
 ['Una sola llave','En el bolsillo del abrigo verde hallaron la llave. Vera vestía azul. La encargada vio a Luz colgar un abrigo verde.','¿A quién interrogarías?',['Vera','Bruno','Luz'],2,'El abrigo verde conecta a Luz con la llave. El violín estaba en la sala de espera.']
 ]
}
function story(root,game){
 let i=0,points=0
 function page(feedback=''){
  const entry=stories[game][i],end=!entry
  const [title,detail,question,options,answer,why]=entry||['Caso cerrado',points+' de 3 decisiones acertadas','',[],0,'']
  root.innerHTML=`<div class="p-story p-scroll ${game}"><small>${game==='central'?'CENTRAL · SIMULACIÓN FICTICIA':'ARCHIVO 07 · MISTERIO'} · ${Math.min(3,i+1)}/3</small><div class="p-waves">${Array.from({length:34},(_,j)=>'<i style="height:'+(15+Math.abs(Math.sin(j*19)*Math.cos(j*.4))*80)+'%"></i>').join('')}</div><h2>${title}</h2><p>${detail}</p><b>${feedback||question}</b>${(end?['Volver a jugar']:feedback?['Continuar']:options).map(t=>'<button>'+t+'</button>').join('')}</div>`
  root.querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{
   if(end){i=points=0;page();return}
   if(feedback){i++;page();return}
   const ok=answer===j;if(ok)points++;Audio.sfx(ok?'correct':'wrong');page((ok?'¡Bien! ':'Revisa la pista. ')+why)
  })
 }
 page()
}
function lazySlideFlash(root,ctx){
 let disposed=false,stop=null;
 function load(){
  root.innerHTML='<section class="p-slide-flash p-scroll" data-sl-phase="intro"><div class="sl-result sl-paused"><h2>Rompecabezas flash 3D</h2><p role="status">Preparando tus piezas…</p></div></section>';
  import('./pulse-slide-flash.mjs').then(m=>{if(!disposed&&!ctx.signal.aborted)stop=m.pulseSlideFlash(root,ctx)}).catch(()=>{if(disposed||ctx.signal.aborted)return;root.innerHTML='<section class="p-slide-flash p-scroll" data-sl-phase="intro"><div class="sl-result sl-paused"><h2>No se pudieron cargar las piezas</h2><p>Comprueba la conexión e inténtalo de nuevo.</p><button class="sl-main" data-sl-retry>Reintentar</button></div></section>';root.querySelector('[data-sl-retry]').onclick=load})
 }
 load();return()=>{disposed=true;stop?.()}
}
function lazyEcoFlash(root,ctx){
 let disposed=false,stop=null;function load(){root.innerHTML='<section class="p-eco-flash p-scroll" data-eco-phase="intro"><div class="ec-result ec-paused"><h2>Clasifica y recicla 3D</h2><p role="status">Preparando la eco misión…</p></div></section>';import('./pulse-eco-flash.mjs').then(m=>{if(!disposed&&!ctx.signal.aborted)stop=m.pulseEcoFlash(root,ctx)}).catch(()=>{if(disposed||ctx.signal.aborted)return;root.innerHTML='<section class="p-eco-flash p-scroll" data-eco-phase="intro"><div class="ec-result ec-paused"><h2>La eco misión no pudo cargar</h2><button class="ec-main" data-ec-retry>Reintentar</button></div></section>';root.querySelector('[data-ec-retry]').onclick=load})}load();return()=>{disposed=true;stop?.()}
}
function lazyLupa(root,ctx){
 let disposed=false,stop=null;function load(){root.innerHTML='<section class="p-lupa p-scroll" data-lupa-phase="intro"><h2>Agencia Lupa 3D</h2><p role="status">Preparando la investigación…</p></section>';import('./pulse-lupa.mjs').then(m=>{if(!disposed&&!ctx.signal.aborted)stop=m.pulseLupa(root,ctx)}).catch(()=>{if(disposed||ctx.signal.aborted)return;root.innerHTML='<section class="p-lupa p-scroll" data-lupa-phase="intro"><h2>No se pudo abrir la agencia</h2><button class="lu-main" data-lu-retry>Reintentar</button></section>';root.querySelector('[data-lu-retry]').onclick=load})}load();return()=>{disposed=true;stop?.()}
}
function lazyWordsFlash(root,ctx){
 let disposed=false,stop=null;function load(){root.innerHTML='<section class="p-words-flash p-scroll" data-wf-phase="intro"><h2>Palabras amigas 3D</h2><p role="status">Preparando el libro…</p></section>';import('./pulse-words-flash.mjs').then(m=>{if(!disposed&&!ctx.signal.aborted)stop=m.pulseWordsFlash(root,ctx)}).catch(()=>{if(disposed||ctx.signal.aborted)return;root.innerHTML='<section class="p-words-flash p-scroll" data-wf-phase="intro"><h2>No se pudo abrir el libro</h2><button class="wf-main" data-wf-retry>Reintentar</button></section>';root.querySelector('[data-wf-retry]').onclick=load})}load();return()=>{disposed=true;stop?.()}
}
function lazyPatterns(root,ctx){
 let disposed=false,stop=null;function load(){root.innerHTML='<section class="p-patterns p-scroll" data-pt-phase="intro"><h2>Patrones al vuelo 3D</h2><p role="status">Preparando el taller…</p></section>';import('./pulse-patterns.mjs').then(m=>{if(!disposed&&!ctx.signal.aborted)stop=m.pulsePatterns(root,ctx)}).catch(()=>{if(disposed||ctx.signal.aborted)return;root.innerHTML='<section class="p-patterns p-scroll" data-pt-phase="intro"><h2>No se pudo abrir el taller</h2><button class="pt-main" data-pt-retry>Reintentar</button></section>';root.querySelector('[data-pt-retry]').onclick=load})}load();return()=>{disposed=true;stop?.()}
}
function lazyChroma(root,ctx){
 let disposed=false,stop=null;function load(){root.innerHTML='<section class="p-chroma p-scroll" data-ch-phase="intro"><h2>Color o palabra 3D</h2><p role="status">Preparando el laboratorio…</p></section>';import('./pulse-chroma.mjs').then(m=>{if(!disposed&&!ctx.signal.aborted)stop=m.pulseChroma(root,ctx)}).catch(()=>{if(disposed||ctx.signal.aborted)return;root.innerHTML='<section class="p-chroma p-scroll" data-ch-phase="intro"><h2>No se pudo abrir el laboratorio</h2><button class="ch-main" data-ch-retry>Reintentar</button></section>';root.querySelector('[data-ch-retry]').onclick=load})}load();return()=>{disposed=true;stop?.()}
}
function lazyScale(root,ctx){
 let disposed=false,stop=null;function load(){root.innerHTML='<section class="p-scale-workshop p-scroll" data-bl-phase="intro"><h2>Balanza exprés 3D</h2><p role="status">Preparando el taller…</p></section>';import('./pulse-scale.mjs').then(m=>{if(!disposed&&!ctx.signal.aborted)stop=m.pulseScale(root,ctx)}).catch(()=>{if(disposed||ctx.signal.aborted)return;root.innerHTML='<section class="p-scale-workshop p-scroll" data-bl-phase="intro"><h2>No se pudo abrir el taller</h2><button class="bl-main" data-bl-retry>Reintentar</button></section>';root.querySelector('[data-bl-retry]').onclick=load})}load();return()=>{disposed=true;stop?.()}
}
function lazyFiesta(root,ctx){
 let disposed=false,stop=null;function load(){root.innerHTML='<section class="p-fiesta p-scroll" data-fx-phase="intro"><h2>Fiesta exprés 3D</h2><p role="status">Preparando el festival…</p></section>';import('./pulse-fiesta.mjs').then(m=>{if(!disposed&&!ctx.signal.aborted)stop=m.pulseFiesta(root,ctx)}).catch(()=>{if(disposed||ctx.signal.aborted)return;root.innerHTML='<section class="p-fiesta p-scroll"><h2>No se pudo abrir el festival</h2><button class="fx-main" data-fx-retry>Reintentar</button></section>';root.querySelector('[data-fx-retry]').onclick=load})}load();return()=>{disposed=true;stop?.()}
}
function lazyTriviaArena(root,ctx){
 let disposed=false,stop=null;function load(){root.innerHTML='<section class="p-trivia-arena p-scroll" data-ta-phase="intro"><h2>Trivia exprés 3D</h2><p role="status">Preparando el concurso…</p></section>';import('./pulse-trivia-arena.mjs').then(m=>{if(!disposed&&!ctx.signal.aborted)stop=m.pulseTriviaArena(root,ctx)}).catch(()=>{if(disposed||ctx.signal.aborted)return;root.innerHTML='<section class="p-trivia-arena p-scroll"><h2>No se pudo abrir el concurso</h2><button class="ta-main" data-ta-retry>Reintentar</button></section>';root.querySelector('[data-ta-retry]').onclick=load})}load();return()=>{disposed=true;stop?.()}
}
export function playPulse(root,game,ctx){
 const ac=new AbortController()
 ctx.signal=ac.signal
 const mini=(r,c)=>miniGame(game,canvas(r),c)
 const init={zumba:playFranco,penales:playPenalties,pizza:playPizza,hoops:pulseHoop,reef:pulseReef,gems:pulseGarden,fireflies:pulseForest,'maestro-frio':pulseFrioV2,'party-quick':lazyFiesta,'balance-quick':lazyScale,'impostor-quick':lazyLupa,meadow:(r,c)=>playMeadowMagic(r,c,garden),aurora:(r,c)=>playAurora(r,c,aurora),neon:pulseNeon,road:(r,c)=>playNightDelivery(r,c,(a,b)=>runner(a,b,true)),cake:pulseLuna,luck:(r,c)=>playOracleChance(r,c,lucky),
  casefile:(r,c)=>playTrainCase(r,c,a=>story(a,'casefile')),central:(r,c)=>playCentralRoutes(r,c,a=>story(a,'central')),retro:consoleView,tv:(r,c)=>broadcast(r,game,c),radio:(r,c)=>broadcast(r,game,c),memory:pulsePairs,reaction:pulseOrbita,snake:(r,c)=>playSnakeOrchard(r,c,pulseSnake),'sliding-puzzle':lazySlideFlash,'eco-sort':lazyEcoFlash}
 if(['zumba','aurora','casefile','central','luck','snake'].includes(game))Audio.setScene('');else if(!['tv','radio','retro',...pulseTools].includes(game))Audio.setScene(['road','neon'].includes(game)?'race':'tower')
 const stop=game==='numbers'?pulseMath(root,ctx):game==='trivia'?lazyTriviaArena(root,ctx):game==='stroop'?lazyChroma(root,ctx):game==='words'?lazyWordsFlash(root,ctx):game==='sequence'?lazyPatterns(root,ctx):pulseQuizIds.includes(game)?quickQuiz(root,game,ctx):pulseTools.includes(game)?pulseTool(root,game):init[game]?.(root,ctx)
 return {destroy(){ac.abort();stop?.()}}
}

