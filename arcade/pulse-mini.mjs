import {cluster,launch} from './pulse-rules.mjs'
import {Audio} from './audio.mjs'
import {storage} from './ui.mjs'
const tau=Math.PI*2,clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function miniGame(game,a,env){
 const {cv,c,ui,coords,oval,rect,sky,line}=a
 const cfg={
  hoops:['Canasta orbital','Tira la pelota hacia atrás, apunta con la línea y suelta. Encesta 5 de 10.'],
  reef:['Pesca pirata','Toca para bajar la pinza. Junta 15 puntos en 8 intentos. El pez dorado vale 5.'],
  gems:['Jardín de gemas','Toca grupos de 2 o más del mismo color. Llega a 300 puntos en 12 jugadas.'],
  fireflies:['Luces del bosque','Observa qué luciérnagas se iluminan y tócalas en el mismo orden. Completa 6 rondas.']
 }[game]
 cv.setAttribute('aria-label',cfg.join('. '))
 let t=0,last=0,frame=0,playing=false,score=0,tries=0,done=false,flash='',until=0
 let high=storage.get('pulse-best-'+game,0)
 let ball,drag,rim,shot,fish,hook,board,seq,showAt,cursor,lives,light,litUntil
 const label=(msg,x,y,size=18,color='white')=>{c.fillStyle=color;c.font='800 '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(msg,x,y)}
 function hint(msg){flash=msg;until=t+.85}
 function setup(){
  tries=score=0;done=false;until=0
  ball={x:181,y:435};drag=shot=null;rim=268
  fish=Array.from({length:11},(_,i)=>({x:(i*138)%530-50,y:245+(i%4)*77,v:(i%2?-1:1)*(52+(i%4)*17),kind:[2,3,-1,5,2,3,2,3,-1,2,3][i]}))
  hook={x:210,y:144,state:'swing',catch:null}
  board=Array.from({length:42},()=>Math.floor(Math.random()*4));ensurePair()
  seq=[0,1,2].map(()=>Math.floor(Math.random()*4));lives=3;replay()
 }
 function replay(){cursor=0;showAt=t+.75;litUntil=0;light=-1}
 function menu(end=false){
  if(end){high=Math.max(high,score);storage.set('pulse-best-'+game,high);Audio.sfx(done?'win':'tap')}
  playing=false;delete cv.dataset.gesture
  ui.innerHTML=`<div class="mini-menu"><small>${end?cfg[0]:'PULSO ARCADE'} · RÉCORD ${high}</small>
   <strong>${end?done?'¡Lo lograste!':'Fin de la partida':cfg[0]}</strong>
   <p>${end?'Puntaje '+score+' · ':''}${cfg[1]}</p><button>${end?'Otra partida':'Jugar'}</button></div>`
  ui.querySelector('button').onclick=()=>{
   Audio.unlock();setup();playing=true;ui.replaceChildren()
   if(game==='hoops')cv.dataset.gesture='ball'
  }
 }
 function finish(won){done=won;menu(true)}
 function hud(left,right,help){
  rect(16,17,388,52,'#091335ca',24);label(left,120,44,19);label(right,314,44,17,'#fff58b')
  rect(17,538,386,45,'#0b143bd9',20);label(t<until?flash:help,210,561,16,t<until?'#ffe772':'white')
 }
 function basket(dt){
  sky('#201850','#ae5095','#ffa85c')
  oval(325,211,96,96,'#ffd899')
  for(let i=0;i<50;i++)oval(i*89%420,i*i*63%300,1.4,1.4,'#fff9')
  for(let i=0;i<13;i++){
   const x=i*36,y=280+60*Math.sin(5*i)
   rect(x,y,35,150,'#342559')
   for(let j=0;j<5;j++)rect(x+5+(i+j)%3*9,y+7+17*j,5,8,'#ffb777')
  }
  rect(0,375,420,225,'#58388d');rect(0,387,420,5,'#ffb080')
  for(let i=-5;i<=5;i++)line(210+i*42,390,210+i*103,600,'#c17abb',1.4)
  if(!shot&&!drag)rim=260+65*Math.sin(t*(.65+tries*.055))
  const y=180
  line(rim+57,105,rim+57,369,'#211733',13)
  rect(rim+46,99,15,98,'#b4faff',5)
  for(let j=0;j<=6;j++){
   line(rim-46+j*15,y,rim-31+j*10,y+57,'#fff',2)
   line(rim-31+j*10,y+57,rim-46+(j+2)%7*15,y,'#fff9',1)
  }
  if(shot){
   const prev=ball.y
   ball.x+=shot.vx*dt;ball.y+=shot.vy*dt+570*dt*dt;shot.vy+=1140*dt
   if(prev<=y&&ball.y>=y&&Math.abs(ball.x-rim)<40){shot.hit=true;score++;hint('¡Canasta!');Audio.sfx('win')}
   if(ball.y>510||ball.x<-23||ball.x>443){
    if(!shot.hit)hint('Prueba otra vez')
    shot=null;ball={x:181,y:435}
    if(tries>=10||score===5)finish(score===5)
   }
  }
  if(drag){
   const {vx,vy}=launch(drag.dx,drag.dy)
   for(let j=1;j<=22;j++){const u=j*.043;oval(ball.x+vx*u,ball.y+vy*u+570*u*u,3,3,'#fffee4')}
   line(ball.x,ball.y,ball.x+drag.dx,ball.y+drag.dy,'#fff9',3)
  }
  const {x,y:b}=ball
  oval(x,477,22,6,'#19133565')
  oval(x,b,22,22,'#532447');oval(x,b,20,20,'#ff7436')
  c.save();c.translate(x,b);c.rotate(shot?t*7:.45)
  for(const off of [-1,1]){c.beginPath();c.arc(31*off,0,26,off>0?2.4:-.75,off>0?3.9:.75);c.strokeStyle='#602643';c.lineWidth=2;c.stroke()}
  line(0,-20,0,20,'#602643',2);line(-20,0,20,0,'#602643',2);c.restore()
  line(rim-45,y,rim+47,y,'#ff5333',9);line(rim-45,y-3,rim+47,y-3,'#ffd47e',3)
  hud('Canastas '+score+'/5','Tiros '+(10-tries),drag?'Suelta para lanzar':'Tira hacia abajo y suelta')
 }
 function fishery(dt){
  sky('#2ddfd7','#1477be','#150e53')
  for(let i=0;i<45;i++)oval(i*79%420,600-(i*51+t*35)%600,i%4+1,i%4+1,'#a6fcff50')
  for(let i=0;i<17;i++){
   let x=i*29;line(x,600,x+Math.sin(t+i)*12,535+Math.cos(i)*24,'#31aa99',10)
   oval(x,581,32,41,'#123166')
  }
  const h=hook
  if(h.state==='swing')h.x=210+169*Math.sin(t*1.85)
  else if(h.state==='fall'){h.y+=360*dt;if(h.y>=510)h.state='rise'}
  else{
   h.y-=430*dt
   if(h.y<=144){
    h.y=144;h.state='swing';const n=h.catch?.kind||0
    score=Math.max(0,score+n);hint(n<0?'¡Una bota! −1':n?'¡Captura! +'+n:'Se escapó')
    if(h.catch)h.catch.x=h.catch.v>0?-65:485
    h.catch=null
    if(tries>=8||score>=15)finish(score>=15)
   }
  }
  rect(0,114,420,5,'#094c6c');rect(h.x-31,85,62,33,'#ffd98c',12)
  line(h.x,114,h.x,h.y,'#fff8cf',3)
  if(h.state==='swing')for(let j=0;j<19;j++)oval(h.x,188+j*17,2,2,'#fff8')
  for(const f of fish){
   if(h.catch!==f){f.x+=dt*f.v;if(f.x>482)f.x=-60;if(f.x< -62)f.x=480}
   if(h.state==='fall'&&Math.abs(h.x-f.x)<32&&Math.abs(h.y+20-f.y)<22){h.state='rise';h.catch=f;Audio.sfx('tap')}
   c.save();c.translate(h.catch===f?h.x:f.x,h.catch===f?h.y+19:f.y);if(f.v<0)c.scale(-1,1)
   if(f.kind<0){rect(-17,-19,23,31,'#442847',5);rect(-17,0,41,18,'#422246',8);rect(-20,-18,28,6,'#eb6160',3)}
   else{
    const col=f.kind===5?'#ffcc30':f.kind===2?'#84eebf':'#ff7798'
    oval(-26,0,11,17,col,.25*Math.sin(t*8));oval(0,0,29,18,col);oval(0,9,17,7,'#fff7')
    oval(15,-5,7,7,'white');oval(17,-5,3,3,'#16335c');oval(-9,1,5,11,'#25335944',.4)
   }
   c.restore();label(''+f.kind,h.catch===f?h.x-7:f.x-7,h.catch===f?h.y+19:f.y,13,f.kind<0?'white':'#103958')
  }
  for(const sign of [-1,1]){line(h.x,h.y,h.x+21*sign,h.y+12,'#ffe19a',6);line(h.x+21*sign,h.y+12,h.x+(h.catch?7:23)*sign,h.y+32,'#fff8cd',5)}
  hud('Tesoro '+score+'/15','Intentos '+(8-tries),'Toca para bajar la pinza')
 }


 const colors=['#ff628e','#6cf3d2','#ffd24d','#af8aff']
 function ensurePair(){if(!board.some((v,i)=>cluster(board,i).length>1))board[1]=board[0]}
 function gemArt(x,y,k){
  oval(x,y+4,28,28,'#120d43')
  const g=c.createRadialGradient(x-6,y-11,2,x,y,28)
  g.addColorStop(0,'#ffffff');g.addColorStop(.32,colors[k]);g.addColorStop(.78,colors[k]);g.addColorStop(1,'#49244f')
  oval(x,y,28,28,g)
  label(['♥','◆','★','●'][k],x,y+2,23,'#302057a9')
  oval(x-11,y-14,7,3,'#fff9',-.55)
 }
 function puzzle(){
  sky('#115053','#203562','#170938')
  rect(16,77,388,448,'#04113188',22)
  for(let i=0;i<42;i++)gemArt(55+i%6*62,112+Math.floor(i/6)*62,board[i])
  hud(score+' / 300 puntos','Turnos '+(12-tries),'Une 2 o más · 5 juntas dan 25 puntos')
 }
 const bugs=[[118,200],[301,200],[118,395],[301,395]]
 function forest(){
  sky('#371c68','#0a3845','#071b1f')
  for(let j=0;j<14;j++)rect(j*33,0,7+j%6,600,'#0a183658',6)
  for(let j=0;j<65;j++)oval(j*143%420,300+260*Math.cos(j+t*.14),1.5,1.5,'#feff9999')
  const n=Math.floor((t-showAt)/.77),listening=n>=seq.length
  const active=listening?(t<litUntil?light:-1):(t-showAt)% .77<.54?seq[n]:-1
  bugs.forEach(([x,y],i)=>{
   const lit=active===i
   c.save();c.translate(x,y+6*Math.sin(t*2+i));c.scale(lit?1.1:1,lit?1.1:1)
   if(lit){c.shadowBlur=44;c.shadowColor=colors[i];oval(0,0,71,71,'#ffffff48')}
   for(const sign of [-1,1]){
    oval(40*sign,-7,21,34,'#cbf6ffbd',sign*(.41+.17*Math.sin(t*21)))
    line(0,-24,23*sign,-57,'#9dbecd',3);oval(23*sign,-57,5,5,colors[i])
   }
   oval(0,14,34,42,colors[i]);oval(0,-17,37,32,'#1b1f3a')
   for(const sign of [-1,1])oval(14*sign,-18,6,lit?2:8,'white')
   label(String(i+1),0,32,20,'#231647');c.restore()
  })
  if(!listening&&active!=null&&active>=0&&n!==light){light=n;Audio.sfx('tap')}
  for(let i=0;i<seq.length;i++)oval(210+25*(i-(seq.length-1)/2),510,6,6,i<cursor?'#9cffcc':'#fff5')
  hud('Ronda '+(seq.length-2)+'/6','♥ '.repeat(lives),listening?'Tu turno · Repite el orden':'Mira las luces…')
 }
 function tap(x,y){
  if(!playing||env.paused())return
  if(game==='reef'&&hook.state==='swing'){hook.state='fall';tries++;Audio.sfx('tap')}
  if(game==='gems'){
   const col=Math.round((x-55)/62),row=Math.round((y-112)/62)
   if(col<0||col>=6||row<0||row>=7)return
   const ids=cluster(board,row*6+col)
   if(ids.length<2)return hint('Busca dos o más del mismo color')
   const points=ids.length**2;score+=points;tries++;hint('+'+points+' puntos');Audio.sfx(points>=25?'win':'bite')
   for(let i=0;i<6;i++){
    const values=board.filter((v,j)=>j%6===i&&!ids.includes(j))
    while(values.length<7)values.unshift(Math.floor(Math.random()*4))
    for(let j=0;j<7;j++)board[i+6*j]=values[j]
   }
   ensurePair()
   if(tries>=12||score>=300)finish(score>=300)
  }
  if(game==='fireflies'&&t>=showAt+seq.length*.77){
   const hit=bugs.findIndex(([u,v])=>Math.hypot(u-x,v-y)<85)
   if(hit<0)return
   light=hit;litUntil=t+.32
   if(seq[cursor]!==hit){
    if(--lives===0)return finish(false)
    hint('Mira la misma secuencia de nuevo');replay();return
   }
   Audio.sfx('tap');cursor++
   if(cursor===seq.length){
    score+=seq.length*10
    if(seq.length===8)return finish(true)
    seq.push(Math.floor(Math.random()*4));hint('¡Bien!');replay()
   }
  }
 }
 cv.onpointerdown=e=>{
  if(!e.isPrimary||!playing||env.paused()||game!=='hoops'||shot)return
  const [x,y]=coords(e)
  if(Math.hypot(ball.x-x,ball.y-y)>102)return hint('Empieza sobre la pelota')
  cv.setPointerCapture(e.pointerId);drag={x,y,dx:0,dy:0}
 }
 cv.onpointermove=e=>{if(!e.isPrimary||!drag)return;const [x,y]=coords(e);drag.dx=x-drag.x;drag.dy=y-drag.y}
 cv.onpointerup=e=>{
  if(!e.isPrimary||!drag)return
  cv.onpointermove(e)
  if(!env.paused()&&drag.dy>15){shot=launch(drag.dx,drag.dy);tries++;Audio.sfx('tap')}
  drag=null
 }
 cv.onpointercancel=cv.onlostpointercapture=()=>drag=null
 cv.onclick=e=>tap(...coords(e))
 function draw(ms){
  if(env.signal.aborted)return
  frame=requestAnimationFrame(draw)
  if(env.paused()||ms-last<16||!playing&&last){if(env.paused())last=ms;return}
  const dt=playing?clamp((ms-last)/1000,0,.033):0;last=ms;t+=dt
  if(game==='hoops')basket(dt)
  if(game==='reef')fishery(dt)
  if(game==='gems')puzzle()
  if(game==='fireflies')forest()
 }
 setup();menu();draw(performance.now())
 return ()=>cancelAnimationFrame(frame)
}
