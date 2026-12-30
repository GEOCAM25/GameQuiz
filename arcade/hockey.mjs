// Plane in table coordinates. Positive y belongs to red. Fixed 120 Hz steps.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function serve(sign=1,angle=.15){
 const paddles=[-1,1].map(side=>({side,x:0,y:side*54,tx:0,ty:side*54}))
 return {paddles,puck:{x:0,y:0,vx:angle*68,vy:sign*68},impact:0}
}
function bounce(p,x,y,r,vx=0,vy=0){
 const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)
 if(d>=r)return 0
 const nx=d?dx/d:0,ny=d?dy/d:-Math.sign(y)||1
 p.x=x+nx*r;p.y=y+ny*r
 const dot=(p.vx-vx)*nx+(p.vy-vy)*ny
 if(dot>=0)return 0
 p.vx-=1.91*dot*nx;p.vy-=1.91*dot*ny
 return -dot
}
export function stepRink(g,dt=1/120){
 const p=g.puck
 p.x+=p.vx*dt;p.y+=p.vy*dt
 g.impact=0
 for(const m of g.paddles){
  const dx=clamp(m.tx,-41,41)-m.x,dy=m.side*clamp(m.ty*m.side,9,66)-m.y
  const speed=Math.min(1,(m.speed||255)*dt/(Math.hypot(dx,dy)||1))
  m.x+=dx*speed;m.y+=dy*speed
  g.impact=Math.max(g.impact,bounce(p,m.x,m.y,13,dx*speed/dt,dy*speed/dt))
 }
 for(const side of [-1,1]){
  if(p.x*side>46){p.x=side*46;p.vx=-side*Math.abs(p.vx);g.impact=Math.abs(p.vx)}
  for(const end of [-1,1])g.impact=Math.max(g.impact,bounce(p,21*side,75*end,4))
  if(p.y*side>71&&Math.abs(p.x)>=21){p.y=side*71;p.vy=-side*Math.abs(p.vy);g.impact=Math.abs(p.vy)}
  if(p.y*side>=79)return side===1?0:1
 }
 // Disc keeps gliding even after a glancing hit.
 let speed=Math.hypot(p.vx,p.vy)
 if(!speed){p.vy=50;speed=50}
 g.age=(g.age||0)+dt
 const f=clamp(speed*.9998,Math.min(135,62+g.age*3),215)/speed
 p.vx*=f;p.vy*=f
 if(Math.abs(p.vy)<14)p.vy=(Math.sign(p.vy)||1)*18
 if(g.impact&&Math.abs(p.vx)<3)p.vx=(p.x<0?1:-1)*14
 return -1
}

const colours=[['#89e4ff','#1982fa','#153893','#081e5c'],['#ffbc8b','#ff3842','#cf1033','#72152a']]
function projection(x,y,w,h){
 const v=(y+75)/150,f=.48/(1-.52*v)
 return [w*(.5+.91*x*f/100),h*(.304+.608*v*f),.0091*w*f]
}
function box(c,x,y,w,h,r,col){
 c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function oval(c,x,y,w,h,col){
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
}
function poly(c,col,...points){
 c.fillStyle=col;c.beginPath()
 for(const p of points)c.lineTo(p[0],p[1])
 c.closePath();c.fill()
}
function wash(c,y,h,a,b){
 const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g
}
function room(c,w,h){
 c.save();c.scale(w/400,h/400)
 c.fillStyle=wash(c,0,139,'#a94c32','#ffbf76');c.fillRect(0,0,400,400)
 // Sunset, timber floor and the sofa behind the goal
 for(let x=0;x<400;x+=15)box(c,x,0,2,128,0,'#ffe2a01a')
 box(c,0,108,400,8,0,'#ffcf8b');box(c,0,116,400,284,0,wash(c,116,284,'#c86736','#67302a'))
 for(let i=0;i<11;i++)box(c,0,119+i*i*3,400,1+i/5,0,'#54242350')
 box(c,17,13,78,77,3,'#743326');box(c,22,18,68,71,1,wash(c,15,71,'#fe7857','#ffe889'))
 oval(c,64,61,13,13,'#fff2a9');poly(c,'#df6048',[22,70],[42,57],[90,82],[90,89],[22,89])
 box(c,50,16,4,76,0,'#fff0ba');box(c,19,47,74,4,0,'#fff0ba')
 for(const x of [136,224]){
  box(c,x,6,40,37,2,'#6e3028');box(c,x+3,9,34,31,0,'#ffe4ae')
  oval(c,x+16,19,6,6,'#ff9a41');poly(c,'#167b78',[x+6,36],[x+22,16],[x+34,36])
 }
 box(c,91,53,218,71,18,'#153943');box(c,95,50,210,59,14,'#237071')
 for(let i=0;i<9;i++)oval(c,112+i*22,67,2,2,'#154653')
 box(c,90,91,220,31,12,'#114655');box(c,94,89,212,20,9,'#32958b')
 for(const x of [90,310]){
  box(c,x-18,78,36,49,11,'#184955');box(c,x-18,78,36,20,10,'#469990')
  c.save();c.translate(x===90?136:264,81);c.rotate(x===90?-.29:.29)
  box(c,-19,-17,38,34,6,x===90?'#ff6d39':'#ffbc38');c.restore()
 }
 box(c,352,50,4,66,1,'#593433');oval(c,354,116,16,4,'#64332b')
 c.shadowColor='#ffed94';c.shadowBlur=16;poly(c,'#fff0bd',[339,23],[367,23],[376,59],[330,59]);c.shadowBlur=0
 for(let i=-2;i<=2;i++)poly(c,i%2?'#225942':'#348151',[43,115],[43+14*i,75+Math.abs(i)*7],[52,115])
 poly(c,'#a94329',[25,108],[62,108],[57,133],[30,133])
 c.restore()
}
function table(c,w,h){
 room(c,w,h)
 const P=(x,y)=>projection(x,y,w,h)
 const rect=(a,b,x,y,col)=>poly(c,col,P(a,b),P(x,b),P(x,y),P(a,y))
 rect(-56,-83,56,84,'#301923')
 rect(-54,-81,54,81,'#843c26')
 rect(-54,-79,54,79,wash(c,h*.25,h*.7,'#ffaf50','#bd552b'))
 rect(-52,-77,52,77,'#50283a')
 rect(-50,-75,50,75,wash(c,h*.3,h*.62,'#ffda9d','#fff1c4'))
 for(let y=-70;y<=70;y+=5)for(let x=-45;x<=45;x+=5){
  const [X,Y,r]=P(x,y);oval(c,X,Y,.34*r,.24*r,'#8f49274d')
 }
 function ring(x,y,r,color,weight){
  c.beginPath()
  for(let a=0;a<6.32;a+=.08){const [u,v]=P(x+Math.cos(a)*r,y+Math.sin(a)*r);c.lineTo(u,v)}
  c.lineWidth=weight*P(x,y)[2];c.strokeStyle=color;c.closePath();c.stroke()
 }
 const ink='#e84839'
 rect(-50,-.48,50,.48,ink);ring(0,0,15,ink,1.3);ring(0,0,13,ink,.45)
 for(const d of [-1,1]){
  for(const x of [-26,26]){
   ring(x,42*d,10,ink,.85);const [X,Y,r]=P(x,42*d);oval(c,X,Y,1.5*r,r,ink)
  }
  rect(-21,75*d,21,81*d,'#211c2a')
  rect(-18,78*d,18,79*d,d===1?'#ff4752':'#52baff')
  rect(d*52,-73,d*53,73,'#ffcf72')
  for(let i=-52;i<70;i+=24)rect(d*50,i,d*54,i+3,'#512932')
 }
}
function piece(c,w,h,x,y,team){
 const [X,Y,u]=projection(x,y,w,h),disc=team<0,r=disc?4.1:9
 const [light,top,mid,dark]=disc?['#b1dfff','#334368','#172032','#0b1224']:colours[team]
 c.save();c.translate(X,Y);c.scale(u,u)
 oval(c,1.1,1.6,r+1,r*.71,'#61232755')
 function cylinder(radius,base,height,shine){
  box(c,-radius,base-height,radius*2,height+.2,0,dark)
  oval(c,0,base,radius,radius*.69,dark)
  oval(c,0,base-height,radius,radius*.69,mid)
  const g=c.createRadialGradient(-radius*.32,base-height-radius*.34,.1,0,base-height,radius)
  g.addColorStop(0,shine?light:top);g.addColorStop(.47,top);g.addColorStop(1,mid)
  oval(c,0,base-height-.35,radius*.93,radius*.64,g)
 }
 cylinder(r,0,disc?1.4:2,false)
 if(!disc){cylinder(5.3,-2,1.6,false);cylinder(3.9,-3,4,true)}
 else{oval(c,0,-1.8,2.7,1.76,'#e7fbff');oval(c,0,-1.8,2.1,1.35,dark)}
 c.restore()
}

export function hockeyView(root,{exit,record,reduced}){
 root.innerHTML=`<section class="rink-screen"><div class="rink">
 <canvas aria-label="Mesa de hockey. Desliza en tu lado para mover el mazo."></canvas>
 <div class="rink-hud"><button aria-label="Pausar">Ⅱ</button><div class="rink-tally" aria-live="polite"></div><button aria-label="Salir del hockey">×</button></div>
 <div class="rink-event" role="status"></div><div class="rink-menu"></div></div></section>`
 const find=s=>root.querySelector(s),canvas=find('canvas'),ctx=canvas.getContext('2d'),menu=find('.rink-menu'),stage=find('.rink'),hud=find('.rink-hud'),tally=find('.rink-tally'),event=find('.rink-event')
 const bg=document.createElement('canvas'),touches=new Map(),keys=new Set(),abort=new AbortController()
 let w,h,scale,frame=0,solo=false,goal=5,skill=1,phase='setup',game=serve(),score=[0,0],delay=0,trail=[],flash=0,acc=0,last=0,botClock=0,dirty=true
 const names=['Azul','Rojo']
 function resize(){
  w=stage.clientWidth;h=stage.clientHeight/(solo?1:2);scale=Math.min(devicePixelRatio||1,2)
  canvas.width=w*scale;canvas.height=stage.clientHeight*scale;bg.width=canvas.width;bg.height=Math.ceil(h*scale)
  const b=bg.getContext('2d');b.scale(scale,scale);table(b,w,h);dirty=true
 }
 function draw(){
  ctx.setTransform(scale,0,0,scale,0,0)
  for(const d of solo?[1]:[1,-1]){
   ctx.save()
   if(!solo)ctx.translate(w/2,h)
   else ctx.translate(w/2,0)
   if(d<0)ctx.rotate(Math.PI)
   ctx.translate(-w/2,0)
   ctx.drawImage(bg,0,0,w,h)
   for(const [i,p] of trail.entries()){
    const [x,y,r]=projection(p.x*d,p.y*d,w,h)
    oval(ctx,x,y,r*(1+i*.32),r*(.7+i*.21),'rgba(49,122,225,'+(.04+i*.03)+')')
   }
   if(flash>0){
    const [x,y,u]=projection(game.puck.x*d,game.puck.y*d,w,h)
    ctx.strokeStyle='rgba(255,255,255,'+flash*6+')';ctx.lineWidth=u*.8
    ctx.beginPath();ctx.arc(x,y,(11-flash*45)*u,0,Math.PI*2);ctx.stroke()
   }
   const objects=[...game.paddles,game.puck].sort((a,b)=>(a.y-b.y)*d)
   for(const m of objects)piece(ctx,w,h,m.x*d,m.y*d,game.paddles.indexOf(m))
   ctx.restore()
  }
 }
 function updateScore(){
  tally.innerHTML=score.map((n,i)=>`<span>${names[i]} <b>${n}</b></span>`).join('')+`<small>A ${goal}</small>`
 }
 function overlay(title,body){
  touches.clear();keys.clear();menu.hidden=false;hud.hidden=true
  menu.innerHTML=`<div class="rink-sheet"><small>GAMEQUIZ &nbsp; / &nbsp; ARCADE</small><h1>${title}</h1>${body}</div>`
 }
 function setup(){
  phase='setup'
  overlay('Hockey de mesa',`<img class="rink-cover" src="arcade/media/hockey.webp" alt="">
  <p>Desliza para golpear el disco. Si juegan dos, pónganse frente a frente y usen un lado cada uno. El perfil local juega en rojo.</p>
  <div class="rink-options"><label>Goles para ganar<select id="rink-goal">${[3,5,7].map(n=>`<option ${goal===n?'selected':''}>${n}</option>`).join('')}</select></label>
  <label>Máquina<select id="rink-skill">${['Fácil','Normal','Experta'].map((n,i)=>`<option value="${i}" ${skill===i?'selected':''}>${n}</option>`).join('')}</select></label></div>
  <button data-rink="two" class="btn btn-primary">Dos en este teléfono</button>
  <button data-rink="one" class="btn btn-outline">Contra la máquina</button>
  <button data-rink="exit" class="btn-text">Volver a juegos</button>
  <small class="rink-keys">Teclado · WASD azul / Flechas rojo / P pausa</small>`)
 }
 function play(){
  phase='play';menu.hidden=true;hud.hidden=false;updateScore();last=performance.now();dirty=true
 }
 function start(){
  score=[0,0];stage.classList.toggle('solo-rink',solo);resize();reset(1);play()
 }
 function reset(sign,notice=''){
  game=serve(sign,(Math.random()-.5)*1.5);delay=notice?1.45:3;trail=[];botClock=0
  event.textContent=notice||'¿Listos?';event.hidden=false;touches.clear()
 }
 function pause(){
  if(phase!=='play')return
  phase='pause'
  overlay('Pausa',`<p>Azul ${score[0]} · ${score[1]} Rojo</p><button class="btn btn-primary" data-rink="resume">Continuar</button><button data-rink="setup" class="btn btn-outline">Nueva partida</button><button class="btn-text" data-rink="exit">Salir</button>`)
 }
 function finish(winner){
  phase='done';event.hidden=true
  const pts=score[1]*100+(winner===1?150:0)
  record(pts,score[0]+score[1],'Rojo '+score[1]+' · '+score[0]+' Azul',solo?'solo':'shared',winner===1)
  overlay(solo?(winner?'¡Ganaste!':'Ganó la máquina'):'¡Gana '+names[winner]+'!',`<p>Azul ${score[0]} · ${score[1]} Rojo</p><p>Perfil local · Rojo · ${pts} pts</p>
   <button data-rink="again" class="btn btn-primary">Revancha</button><button data-rink="setup" class="btn btn-outline">Cambiar modo</button>
   <button data-dare="hockey" class="btn-text">Compartir juego</button><button data-rink="exit" class="btn-text">Volver a juegos</button>`)
 }
 function step(dt){
  if(delay>0){
   delay-=dt;if(delay<.28)event.textContent='¡Ya!';else if(!score[0]&&!score[1])event.textContent=Math.ceil(delay)
   if(delay<=0)event.hidden=true
   return
  }
  const [blue,red]=game.paddles,p=game.puck
  flash=Math.max(0,flash-dt);botClock-=dt
  if(solo&&botClock<=0){
   botClock=[.235,.143,.078][skill]
   const attack=p.y<-9&&p.y>blue.y-6
   blue.speed=[64,95,137][skill]
   blue.tx=clamp(p.x+(p.vy<0?p.vx*.11:0),-34,34)+(Math.random()-.5)*[24,13,6][skill]
   blue.ty=attack?p.y+9:-55
   if(p.y>17)blue.tx*=.43
  }
  function move(m,l,r,u,d){
   const a=Number(keys.has(r))-Number(keys.has(l)),b=Number(keys.has(d))-Number(keys.has(u))
   if(a)m.tx=m.x+dt*150*a
   if(b)m.ty=m.y+dt*150*b
  }
  if(!solo)move(blue,'a','d','w','s')
  move(red,'arrowleft','arrowright','arrowup','arrowdown')
  if(!reduced){trail.push({x:p.x,y:p.y});if(trail.length>9)trail.shift()}
  const goalBy=stepRink(game,dt)
  if(!reduced&&game.impact>35)flash=.13
  if(goalBy===-1)return
  score[goalBy]++;updateScore()
  if(score[goalBy]>=goal)finish(goalBy)
  else reset(goalBy===1?-1:1,'¡Gol '+names[goalBy]+'!')
 }
 function loop(now){
  if(phase==='play'){
   acc+=Math.min(.06,(now-last)/1000)
   while(acc>=1/120&&phase==='play'){step(1/120);acc-=1/120}
   dirty=true
  }
  if(dirty){draw();dirty=false}
  last=now;frame=requestAnimationFrame(loop)
 }
 canvas.onpointerdown=e=>{
  if(phase!=='play')return
  const bounds=canvas.getBoundingClientRect(),i=solo||e.clientY-bounds.top>=h?1:0
  if([...touches.values()].some(t=>t.i===i))return
  const m=game.paddles[i];canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,{i,x:e.clientX,y:e.clientY,mx:m.x,my:m.y})
 }
 canvas.onpointermove=e=>{
  const t=touches.get(e.pointerId);if(!t)return
  const m=game.paddles[t.i]
  m.tx=clamp(t.mx+130*(e.clientX-t.x)/w,-41,41)
  m.ty=m.side*clamp(m.side*(t.my+176*(e.clientY-t.y)/h),9,66)
 }
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>touches.delete(e.pointerId)
 hud.firstElementChild.onclick=pause;hud.lastElementChild.onclick=()=>{pause();menu.querySelector('[data-rink=exit]').focus()}
 menu.onclick=e=>{
  const a=e.target.closest('[data-rink]')?.dataset.rink
  if(a==='exit')exit()
  if(a==='setup')setup()
  if(a==='resume')play()
  if(a==='again')start()
  if(a==='two'||a==='one'){
   goal=+find('#rink-goal').value;skill=+find('#rink-skill').value;solo=a==='one';start()
  }
 }
 const listen=(type,handler)=>window.addEventListener(type,handler,{signal:abort.signal})
 listen('blur',()=>{keys.clear();touches.clear()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()},{signal:abort.signal})
 listen('keydown',e=>{
  const key=e.key.toLowerCase()
  if(key==='p'&&!e.repeat){if(phase==='pause')play();else pause()}
  if(phase==='play'&&['a','d','s','w','arrowleft','arrowright','arrowup','arrowdown'].includes(key)){keys.add(key);e.preventDefault()}
 })
 listen('keyup',e=>keys.delete(e.key.toLowerCase()))
 const observer=new ResizeObserver(resize);observer.observe(stage);resize();setup()
 frame=requestAnimationFrame(loop)
 return {destroy(){cancelAnimationFrame(frame);observer.disconnect();abort.abort()}}
}
