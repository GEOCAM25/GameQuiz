import {cols,rows,freshSnake,turnSnake,advanceSnake,snakeModes,snakeSpeeds,snakeDelay} from './snake.mjs'
import {Audio} from './audio.mjs'
import {storage} from './ui.mjs'
import {duelSnakeView} from './snake-duel.mjs'
export function snakeView(root,options){
 let panel
 function solo(){panel?.destroy();panel=soloView(root,{...options,duel})}
 function duel(mode,difficulty){panel?.destroy();panel=duelSnakeView(root,{...options,mode,difficulty,back:solo})}
 solo()
 return {destroy(){panel.destroy()}}
}
function soloView(root,{record,exit,duel,online}){
 root.innerHTML=`<section class="retro-screen"><div class="handset">
 <header><button id="sn-exit" aria-label="Salir de Serpiente">×</button><strong>PIXEL <i>24</i></strong><span aria-hidden="true">•••••</span></header>
 <div class="sn-modebar"><label>Modo<select id="sn-mode">${Object.entries(snakeModes).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select></label><label>Velocidad<select id="sn-speed"><option value="easy">Tranquila</option><option value="normal">Normal</option><option value="turbo">Turbo</option></select></label></div><div class="sn-frame"><div class="sn-lcd"><div class="sn-data"><span>PUNTOS <b>0</b></span><span>RÉCORD <b></b></span></div>
 <div class="sn-field"><canvas width="720" height="480" aria-label="Tablero de serpiente"></canvas><div id="sn-msg" role="status"></div></div>
 <div class="sn-data"><span id="sn-level">NIVEL 1</span><span>▮▮▮▮</span></div></div></div>
 <div class="sn-brand">S E R P I E N T E</div>
 <div class="sn-keys"><div><button id="sn-play">Jugar</button><button id="sn-light" aria-label="Cambiar luz de pantalla">☀ / ☾</button></div>
 <div class="sn-dpad">${['▲','▶','▼','◀'].map((x,i)=>`<button data-dir="${i}" aria-label="${['Arriba','Derecha','Abajo','Izquierda'][i]}">${x}</button>`).join('')}</div></div>
 <div class="sn-extra"><button id="sn-two">Duelo local</button><button id="sn-net">En línea</button><button id="sn-new">Nueva partida</button><button data-dare="snake">Compartir</button></div><p>Desliza en la pantalla, usa la cruceta o las flechas.</p></div></section>`
 const $=q=>root.querySelector(q),cv=$('canvas'),ctx=cv.getContext('2d'),toggle=$('#sn-play')
 const events=new AbortController(),on=(el,key,f)=>el.addEventListener(key,f,{signal:events.signal})
 let mode=storage.get('sn-mode','classic'),difficulty=storage.get('sn-speed','normal');if(!Object.hasOwn(snakeModes,mode))mode='classic';if(!Object.hasOwn(snakeSpeeds,difficulty))difficulty='normal';
 const bestKey=()=>mode==='classic'&&difficulty==='normal'?'sn-best':'sn-best-'+mode+'-'+difficulty;
 let state=freshSnake(mode),running=false,started=false,light=storage.get('sn-light',false),best=Number(storage.get(bestKey(),0))||0,timer,gesture,bonusUntil=0;$('#sn-mode').value=mode;$('#sn-speed').value=difficulty
 function paint(){
   const s=state
   $('.sn-lcd').classList.toggle('light',light)
   ctx.clearRect(0,0,720,480)
   ctx.fillStyle=light?'#092821':'#192310'
   const ink=ctx.fillStyle;ctx.fillStyle=light?'#47695c':'#687047';for(const k of s.walls){const x=k%cols*30,y=Math.floor(k/cols)*30;ctx.fillRect(x+1,y+1,28,28);ctx.clearRect(x+4,y+4,22,3);ctx.clearRect(x+4,y+15,22,3)}ctx.fillStyle=ink
   for(const [i,k] of s.body.entries()){
     const x=k%cols*30,y=Math.floor(k/cols)*30
     ctx.fillStyle=i?ink:(light?'#115b38':'#14280c');ctx.fillRect(x+1,y+1,28,28);if(i){ctx.clearRect(x+5,y+5,19,3)}
     if(!i){
       for(const j of [-1,1])ctx.clearRect(x+12+(s.dir%2?0:j*6),y+12+(s.dir%2?j*6:0),5,5)
     }
   }
   if(!s.won){
     const x=s.food%cols*30,y=Math.floor(s.food/cols)*30
     ctx.fillStyle=s.gold?(light?'#a66e03':'#72511d'):ink;ctx.fillRect(x+4,y+9,22,16);ctx.fillRect(x+8,y+6,14,22);ctx.fillRect(x+15,y,7,5)
   }
   $('.sn-data b').textContent=s.points;$('.sn-data span:last-child b').textContent=best
   $('#sn-level').textContent='NIVEL '+Math.min(12,1+Math.floor(s.eaten/4))
   $('#sn-msg').hidden=running&&performance.now()>bonusUntil
   $('#sn-msg').textContent=s.over?(s.won?'¡Tablero lleno!':'Fin · '+s.points+' puntos'):running?'+'+s.lastGain+' pts':started?'En pausa':s.mode==='wrap'?'Cruza los bordes':s.mode==='maze'?'Esquiva los muros':'Come la manzana'
   toggle.textContent=s.over?'Reintentar':running?'Pausa':started?'Seguir':'Jugar';$('#sn-mode').disabled=started&&!s.over;$('#sn-speed').disabled=started&&!s.over;$('#sn-new').disabled=running;$('#sn-two').disabled=running
 }
 function tick(){
   const old=state.points;advanceSnake(state)
   if(state.points!==old){Audio.sfx(state.lastGain===30?'correct':'tap');if(state.lastGain===30)bonusUntil=performance.now()+900;if(state.points>best){best=state.points;storage.set(bestKey(),best)}}
   if(state.over){
     running=false;Audio.sfx(state.won?'win':'wrong')
     record(state.points,state.eaten,snakeModes[mode]+' · '+state.eaten+' manzanas')
   }else timer=setTimeout(tick,snakeDelay(state,difficulty))
   paint()
 }
 function pause(){running=false;clearTimeout(timer);paint()}
 function play(){
   if(running){pause();return}
   if(state.over){state=freshSnake(mode);bonusUntil=0}
   running=started=true;paint()
   let n=3
   const count=()=>{if(!n){paint();timer=setTimeout(tick,snakeDelay(state,difficulty));return}
    $('#sn-msg').hidden=false;$('#sn-msg').textContent=n--;Audio.sfx('count');timer=setTimeout(count,950)}
   count()
 }
 function direct(dir){
   if(state.over||!running&&started)return
   turnSnake(state,dir);if(!running)play()
 }
 function newGame(){pause();state=freshSnake(mode);started=false;bonusUntil=0;best=Number(storage.get(bestKey(),0))||0;paint()}
 $('#sn-mode').onchange=e=>{mode=e.target.value;storage.set('sn-mode',mode);newGame()};$('#sn-speed').onchange=e=>{difficulty=e.target.value;storage.set('sn-speed',difficulty);newGame()};$('#sn-new').onclick=newGame;
 $('#sn-net').onclick=()=>{pause();online()}
 $('#sn-two').onclick=()=>duel(mode,difficulty)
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
   if(e.target.tagName==='SELECT'||document.querySelector('dialog[open]')||e.repeat||e.metaKey||e.ctrlKey)return
   const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key)
   if(d>=0){e.preventDefault();direct(d)}
   else if(e.code==='Space'){e.preventDefault();play()}
 })
 on(document,'visibilitychange',()=>{if(document.hidden)pause()})
 paint()
 return {destroy(){clearTimeout(timer);events.abort()}}
}
