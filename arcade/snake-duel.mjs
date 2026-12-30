import {netSerpentView,localSerpentView} from './serpent-view.mjs'
import {matchSnake,movePair} from './serpent.mjs'
import {turnSnake,snakeDelay,cols,snakeModes} from './snake.mjs'
import {Audio} from './audio.mjs'
import {esc} from './ui.mjs'

const pad=(i,label)=>`<div class="sn-pad-wrap control-${i}"><b>${esc(label)}</b><div class="sn-dpad">${['▲','▶','▼','◀'].map((arrow,d)=>`<button aria-label="${esc(label)} ${['arriba','derecha','abajo','izquierda'][d]}" data-player="${i}" data-dir="${d}">${arrow}</button>`).join('')}</div></div>`
const board=names=>`<div class="sn-versus">${names.map(n=>`<div><b>${esc(n)}</b><strong></strong><span></span></div>`).join('')}</div><div class="sn-lcd"><div class="sn-field"><canvas width="720" height="480" aria-label="Tablero del duelo"></canvas><div id="sn-msg" role="status" hidden></div></div></div>`
function paint(root,m,msg=''){
 const c=root.querySelector('canvas').getContext('2d'),game=m.board
 const at=(k,fn)=>fn(k%cols*30,Math.floor(k/cols)*30)
 const rect=(x,y,w,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,w,r);c.fill()}
 c.fillStyle='#10213d';c.fillRect(0,0,720,480)
 for(let k=0;k<384;k++)if((k+Math.floor(k/cols))%2)at(k,(x,y)=>rect(x,y,30,0,'#142847'))
 for(const k of game.snakes[0].walls)at(k,(x,y)=>{rect(x+1,y+1,28,5,'#897daf');rect(x+3,y+3,21,4,'#c2c3ed')})
 game.snakes.forEach((s,i)=>{
  s.body.forEach((k,j)=>at(k,(x,y)=>{
   rect(x+1,y+1,28,j?7:11,i?j?'#ff546c':'#ff9b8e':j?'#22b3f4':'#74f4ff')
   if(!j)for(const n of [-1,1])rect(x+11+(s.dir%2?0:n*7),y+11+(s.dir%2?n*7:0),7,3,'#121128')
   else rect(x+6,y+4,7,3,'#ffffff66')
  }))
  const node=root.querySelectorAll('.sn-versus>div')[i]
  node.querySelector('strong').textContent='♥'.repeat(m.lives[i])+'♡'.repeat(3-m.lives[i])
  node.querySelector('span').textContent=m.food[i]+' frutas'
 })
 for(const k of game.fruits)at(k,(x,y)=>{rect(x+4,y+7,22,10,'#ffba24');rect(x+15,y,8,3,'#55ff8d');rect(x+8,y+11,6,3,'#fff7c1')})
 const el=root.querySelector('#sn-msg');el.hidden=!msg;el.textContent=msg
}
function bind(root,direct,index=null){
 const ctrl=new AbortController()
 root.querySelectorAll('[data-player]').forEach(b=>{
  const turn=()=>direct(+b.dataset.player,(+b.dataset.dir+(index===null&&+b.dataset.player===1&&getComputedStyle(b.closest('.control-1')).transform!=='none'?2:0))%4)
  b.onpointerdown=e=>{e.preventDefault();turn()}
  b.onclick=e=>{if(!e.detail)turn()}
 })
 window.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return
  const k=['KeyW','KeyD','KeyS','KeyA','ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.code)
  if(k>=0){e.preventDefault();direct(index??(k>>2),k%4)}
 },{signal:ctrl.signal})
 return ctrl
}
function legacyDuelSnakeView(root,{back,exit,mode,difficulty,record}){
 const labels=['Azul','Rojo']
 let match=matchSnake(mode),timer,phase='new'
 root.innerHTML=`<section class="retro-screen sn-duel"><div class="twin duel13">
 <header><button id="sn-back" aria-label="Volver">‹</button><b>${snakeModes[mode]} · 3 vidas</b><button id="sn-out" aria-label="Salir">×</button></header>
 ${pad(1,'Rojo · Flechas')}${board(labels)}${pad(0,'Azul · WASD')}
 <div class="sn-vs-actions"><span id="sn-hint">Evita los muros</span><button id="sn-begin">Empezar</button></div></div></section>`
 const btn=root.querySelector('#sn-begin'),hint=root.querySelector('#sn-hint')
 function step(){
  const n=match.board.eaten
  movePair(match)
  if(match.hit.length)Audio.sfx('wrong')
  else if(match.board.eaten>n)Audio.sfx('bite')
  if(match.ended){
   const win=match.winner===null?'Empate':'Ganó '+labels[match.winner]
   phase='end';btn.textContent='Revancha';paint(root,match,win);Audio.sfx('win')
   record(0,match.steps,win+' · '+match.food.join(' – ')+' frutas','shared')
   return
  }
  if(match.hit.length){start('Choque');return}
  paint(root,match)
  timer=setTimeout(step,snakeDelay(match.board,difficulty))
 }
 function pause(){
  if(!['count','play'].includes(phase))return
  clearTimeout(timer);phase='pause';paint(root,match,'En pausa');btn.textContent='Seguir'
 }
 function start(label=''){
  phase='count';let n=3
  btn.textContent='Pausa';hint.textContent='Atrapa las frutas'
  function next(){
   if(n){paint(root,match,(label?label+' · ':'')+n--);Audio.sfx('count');timer=setTimeout(next,900)}
   else {paint(root,match);phase='play';Audio.sfx('go');timer=setTimeout(step,snakeDelay(match.board,difficulty))}
  }
  next()
 }
 const events=bind(root,(p,d)=>{if(['count','play'].includes(phase))turnSnake(match.board.snakes[p],d)})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()},{signal:events.signal})
 root.querySelector('#sn-back').onclick=back;root.querySelector('#sn-out').onclick=exit
 btn.onclick=()=>{if(['play','count'].includes(phase))return pause();if(phase==='end')match=matchSnake(mode);start()}
 paint(root,match,'Azul vs. Rojo')
 return {destroy(){clearTimeout(timer);events.abort()}}
}
export function duelSnakeView(root,options){return localSerpentView(root,options)}
export function netSnake(root,game,{id,send,now,reduced=false}){
 if(game.serpentRules===2)return netSerpentView(root,game,{id,send,now,reduced});
 const i=game.players.findIndex(p=>p.id===id)
 root.innerHTML=`<div class="twin net13">${board(game.players.map(p=>p.name))}${pad(i,i?'Eres rojo':'Eres azul')}</div>`
 const events=bind(root,(_,dir)=>send({kind:'turn',dir}),i)
 let seq=-1
 function update(g){
  if(g.seq===seq)return
  seq=g.seq
  paint(root,g.match,g.match.hit.length&&now()<g.next?'Choque · prepárate':'')
 }
 update(game)
 return {update,destroy(){events.abort()}}
}
