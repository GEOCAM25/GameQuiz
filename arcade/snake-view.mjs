import {cols,rows,freshSnake,turnSnake,advanceSnake} from './snake.mjs'
import {Audio} from './audio.mjs'
import {storage} from './ui.mjs'
export function snakeView(root,{record,exit}){
 root.innerHTML=`<section class="retro-screen"><div class="handset">
 <header><button id="sn-exit" aria-label="Salir de Serpiente">×</button><strong>PIXEL <i>24</i></strong><span aria-hidden="true">•••••</span></header>
 <div class="sn-frame"><div class="sn-lcd"><div class="sn-data"><span>PUNTOS <b>0</b></span><span>RÉCORD <b></b></span></div>
 <div class="sn-field"><canvas width="720" height="480" aria-label="Tablero de serpiente"></canvas><div id="sn-msg" role="status"></div></div>
 <div class="sn-data"><span id="sn-level">NIVEL 1</span><span>▮▮▮▮</span></div></div></div>
 <div class="sn-brand">S E R P I E N T E</div>
 <div class="sn-keys"><div><button id="sn-play">Jugar</button><button id="sn-light" aria-label="Cambiar luz de pantalla">☀ / ☾</button></div>
 <div class="sn-dpad">${['▲','▶','▼','◀'].map((x,i)=>`<button data-dir="${i}" aria-label="${['Arriba','Derecha','Abajo','Izquierda'][i]}">${x}</button>`).join('')}</div></div>
 <p>Desliza en la pantalla, usa la cruceta o las flechas.</p></div></section>`
 const $=q=>root.querySelector(q),cv=$('canvas'),ctx=cv.getContext('2d'),toggle=$('#sn-play')
 const events=new AbortController(),on=(el,key,f)=>el.addEventListener(key,f,{signal:events.signal})
 let state=freshSnake(),running=false,started=false,light=storage.get('sn-light',false),best=Number(storage.get('sn-best',0))||0,timer,gesture
 function paint(){
   const s=state
   $('.sn-lcd').classList.toggle('light',light)
   ctx.clearRect(0,0,720,480)
   ctx.fillStyle=light?'#092821':'#192310'
   for(const [i,k] of s.body.entries()){
     const x=k%cols*30,y=Math.floor(k/cols)*30
     ctx.fillRect(x+1,y+1,28,28)
     if(!i){
       for(const j of [-1,1])ctx.clearRect(x+12+(s.dir%2?0:j*6),y+12+(s.dir%2?j*6:0),5,5)
     }
   }
   if(!s.won){
     const x=s.food%cols*30,y=Math.floor(s.food/cols)*30
     ctx.fillRect(x+4,y+9,22,16);ctx.fillRect(x+8,y+6,14,22);ctx.fillRect(x+15,y,7,5)
   }
   $('.sn-data b').textContent=s.points;$('.sn-data span:last-child b').textContent=best
   $('#sn-level').textContent='NIVEL '+Math.min(12,1+Math.floor(s.points/40))
   $('#sn-msg').hidden=running
   $('#sn-msg').textContent=s.over?(s.won?'¡Tablero lleno!':'Fin · '+s.points+' puntos'):started?'En pausa':'Come la manzana'
   toggle.textContent=s.over?'Reintentar':running?'Pausa':started?'Seguir':'Jugar'
 }
 function tick(){
   const old=state.points;advanceSnake(state)
   if(state.points!==old){Audio.sfx('tap');if(state.points>best){best=state.points;storage.set('sn-best',best)}}
   if(state.over){
     running=false;Audio.sfx(state.won?'win':'wrong')
     record(state.points,state.body.length-4,(state.body.length-4)+' manzanas')
   }else timer=setTimeout(tick,Math.max(84,220-Math.floor(state.points/40)*13))
   paint()
 }
 function pause(){running=false;clearTimeout(timer);paint()}
 function play(){
   if(running){pause();return}
   if(state.over){state=freshSnake()}
   running=started=true;paint();timer=setTimeout(tick,230)
 }
 function direct(dir){
   if(state.over||!running&&started)return
   turnSnake(state,dir);if(!running)play()
 }
 $('#sn-exit').onclick=()=>{pause();exit()}
 toggle.onclick=play
 $('#sn-light').onclick=()=>{light=!light;storage.set('sn-light',light);paint()}
 root.querySelectorAll('[data-dir]').forEach(b=>{
   b.onpointerdown=e=>{e.preventDefault();direct(+b.dataset.dir)}
   b.onclick=e=>{if(!e.detail)direct(+b.dataset.dir)}
 })
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);gesture=e}
 cv.onpointermove=e=>{
   if(!gesture||gesture.pointerId!==e.pointerId)return
   const x=e.clientX-gesture.clientX,y=e.clientY-gesture.clientY
   if(Math.max(Math.abs(x),Math.abs(y))>=14){direct(Math.abs(x)>Math.abs(y)?x>0?1:3:y>0?2:0);gesture=e}
 }
 cv.onpointerup=cv.onpointercancel=()=>gesture=null
 on(document,'keydown',e=>{
   if(document.querySelector('dialog[open]')||e.repeat||e.metaKey||e.ctrlKey)return
   const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key)
   if(d>=0){e.preventDefault();direct(d)}
   else if(e.code==='Space'){e.preventDefault();play()}
 })
 on(document,'visibilitychange',()=>{if(document.hidden)pause()})
 on(window,'blur',pause);paint()
 return {destroy(){clearTimeout(timer);events.abort()}}
}
