import {snakeDuel,advanceDuel,turnSnake,snakeDelay,cols,snakeModes} from './snake.mjs'
import {Audio} from './audio.mjs'

export function duelSnakeView(root,{back,exit,mode,difficulty,record}){
 const $=q=>root.querySelector(q),colors=['#075067','#942633'],labels=['Azul','Rojo']
 const events=new AbortController(),on=(el,key,f)=>el.addEventListener(key,f,{signal:events.signal})
 let game=snakeDuel(mode),timer,phase='new',series=[0,0],done=false
 root.innerHTML=`<section class="retro-screen sn-duel"><div class="twin">
   <header><button id="sn-back" aria-label="Volver a Serpiente">‹</button><b>Duelo · ${snakeModes[mode]}</b><button id="sn-out" aria-label="Salir del duelo">×</button></header>
   <div class="sn-versus">${labels.map((name,i)=>`<div><b>${name}</b><strong>0</strong><span>0 / 5</span></div>`).join('')}</div>
   <div class="sn-lcd"><div class="sn-field"><canvas width="720" height="480" aria-label="Tablero del duelo"></canvas><div id="sn-msg" role="status"></div></div></div>
   <div class="sn-vs-actions"><span id="sn-hint">Gana 2 rondas</span><button id="sn-begin">Empezar</button></div>
   ${labels.map((name,p)=>`<div class="sn-pad-wrap control-${p}"><b>${name} · ${p?'Flechas':'WASD'}</b><div class="sn-dpad">${['▲','▶','▼','◀'].map((arrow,d)=>`<button aria-label="${name} ${['arriba','derecha','abajo','izquierda'][d]}" data-player="${p}" data-dir="${d}">${arrow}</button>`).join('')}</div></div>`).join('')}
   <p>Gana si comes 5 manzanas o si tu rival choca. Si los dos chocan a la vez, repiten la ronda.</p>
 </div></section>`
 const ctx=$('canvas').getContext('2d'),message=$('#sn-msg'),play=$('#sn-begin')
 const cell=(k,fn)=>fn(k%cols*30,Math.floor(k/cols)*30)
 function paint(){
   ctx.clearRect(0,0,720,480)
   ctx.fillStyle='#7a805f'
   for(const k of game.snakes[0].walls)cell(k,(x,y)=>ctx.fillRect(x+1,y+1,28,28))
   game.snakes.forEach((s,i)=>{
     ctx.fillStyle=colors[i]
     s.body.forEach((k,j)=>cell(k,(x,y)=>{
       ctx.fillRect(x+1,y+1,28,28)
       if(!j)for(const offset of [-1,1])ctx.clearRect(x+11+(s.dir%2?0:offset*7),y+11+(s.dir%2?offset*7:0),7,7)
       else if(i===1)ctx.clearRect(x+9,y+9,12,12)
     }))
     const node=$('.sn-versus>div:nth-child('+(i+1)+')')
     node.querySelector('strong').textContent=series[i]
     node.querySelector('span').textContent=s.eaten+' / 5 🍎'
   })
   ctx.fillStyle='#20301c'
   for(const k of game.fruits)cell(k,(x,y)=>{ctx.fillRect(x+4,y+8,22,19);ctx.fillRect(x+15,y,6,6)})
 }
 function tick(){
   const before=game.eaten
   advanceDuel(game)
   if(game.over){
     phase='end'
     if(game.winner!==null)series[game.winner]++
     done=series.includes(2)
     message.hidden=false
     message.textContent=game.winner===null?'¡Empate!':(done?'🏆 Ganó ':'Ronda para ')+labels[game.winner]
     $('#sn-hint').textContent=game.reason
     play.textContent=done?'Revancha':game.winner===null?'Repetir ronda':'Siguiente ronda'
     if(done)record(0,series[0]+series[1],'Duelo · Azul '+series[0]+' – '+series[1]+' Rojo','shared')
     Audio.sfx(done?'win':'finish')
   }else{
     if(before!==game.eaten)Audio.sfx('tap')
     timer=setTimeout(tick,snakeDelay(game,difficulty))
   }
   paint()
 }
 function pause(){
   if(!['count','play'].includes(phase))return
   clearTimeout(timer);phase='pause';message.hidden=false;message.textContent='En pausa';play.textContent='Seguir'
 }
 function start(){
   if(phase==='play'||phase==='count'){pause();return}
   if(phase==='end'){
     if(done){series=[0,0];done=false}
     game=snakeDuel(mode);paint()
   }
   phase='count';let count=3
   $('#sn-hint').textContent='Gana 2 rondas'
   play.textContent='Pausa'
   const next=()=>{
     if(count){message.textContent=count--;timer=setTimeout(next,600)}
     else{message.hidden=true;phase='play';Audio.sfx('go');timer=setTimeout(tick,snakeDelay(game,difficulty))}
   }
   next()
 }
 function direct(p,d){if(['count','play'].includes(phase))turnSnake(game.snakes[p],d)}
 root.querySelectorAll('[data-player]').forEach(b=>{
   b.onpointerdown=e=>{e.preventDefault();direct(+b.dataset.player,+b.dataset.dir)}
   b.onclick=e=>{if(!e.detail)direct(+b.dataset.player,+b.dataset.dir)}
 })
 on(window,'keydown',e=>{
   if(e.repeat||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return
   const k=['KeyW','KeyD','KeyS','KeyA','ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.code)
   if(k>=0){e.preventDefault();direct(k>>2,k%4)}
   if(e.code==='Space'){e.preventDefault();start()}
   if(e.code==='Escape')pause()
 })
 on(window,'blur',pause)
 on(document,'visibilitychange',()=>{if(document.hidden)pause()})
 $('#sn-back').onclick=back;$('#sn-out').onclick=exit;play.onclick=start
 message.textContent='Azul vs. Rojo';paint()
 return {destroy(){clearTimeout(timer);events.abort()}}
}
