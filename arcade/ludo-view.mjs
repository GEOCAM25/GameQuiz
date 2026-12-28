import {avatarBadge} from './characters.mjs'
import {rankMoves,goal} from './ludo.mjs'
import {table,colors} from './table.mjs'
import {esc,toast,storage} from './ui.mjs'
import {Audio} from './audio.mjs'
const labels=['Rojo','Verde','Amarillo','Azul']
function die(n){
 const face=(k,transform)=>`<span style="transform:${transform} translateZ(21px)">${Array.from({length:9},(_,i)=>`<i style="opacity:${['','4','26','246','0268','02468','023568'][k].includes(String(i))?1:0}"></i>`).join('')}</span>`
 const up=n===1||n===6?2:1,right=n===3||n===4?2:3
 return `<div class="dice8" role="img" aria-label="Dado ${n}"><div>${face(n,'rotateY(0deg)')}${face(7-n,'rotateY(180deg)')}${face(up,'rotateX(90deg)')}${face(7-up,'rotateX(-90deg)')}${face(right,'rotateY(90deg)')}${face(7-right,'rotateY(-90deg)')}</div></div>`
}
export function ludoView(root,first,{send,onExit,now,reduced}){
 let state=first,busy=false,key=0,lastRoll=first.ludo.rolls,disposed=false,until=0,unlock,eventTimer,lastEvent=first.ludo.event?.id??null
 const $=q=>root.querySelector(q)
 root.innerHTML=`<section class="ludo-shell ludo8">
  <div class="ludo-title"><button type="button" class="sport-out" aria-label="Salir del Ludo">×</button><h1>Ludo <em>${first.ludo.quick?'Exprés':'Clásico'}</em></h1><button class="ludo-rules">Reglas</button></div>
  <div class="ludo-players"></div>
  <div class="table8"><div class="table-head"><small>★ <span>Meta · ${first.ludo.quick?'1 ficha':'4 fichas'}</span></small><div class="ludo-camera" role="group" aria-label="Cámara del tablero"><button id="view8-3d" aria-pressed="true">Vista 3D</button><button id="view8-top" aria-pressed="false">Superior</button><button id="spin-board" aria-label="Girar tablero 90 grados" title="Girar tablero">↻</button></div></div>
   <div class="board8"><canvas aria-label="Tablero de Ludo 3D"></canvas><div class="pieces"></div><div class="ludo-effect" role="status" aria-live="polite"></div></div>
  </div>
  <div class="ludo-turn" aria-live="polite"></div><div class="ludo-foot"><button type="button" class="ludo-exit-link">Salir de la partida</button></div>
  <dialog class="rules7"><h2>Cómo jugar</h2><p>${first.ludo.quick?'Partes con una ficha fuera. Gana quien llegue primero con una de las dos.':'Lleva tus cuatro fichas al centro para ganar.'}</p>
  <p>Saca un 6 para salir de casa. Avanza en sentido horario hasta tu pasillo de color. Para entrar al centro necesitas el número exacto.</p>
  <p>Si hay una sola jugada, la ficha avanza sola. Cuando tengas opciones, toca una ficha marcada o su botón. El camino dorado sugiere una jugada. Puedes elegir otra.</p>
  <p>Si caes sobre un rival lo devuelves a casa. Las estrellas y los pasillos protegen tus fichas. Con un 6 o una captura vuelves a tirar.</p>
  ${first.code==='SOLO'?'':'<p>Tras 25 segundos de espera la mesa tira o mueve por ti.</p>'}
  <button class="btn btn-primary full">Entendido</button></dialog>
 </section>`
 const stage=table($('.board8 canvas'),$('.pieces'),reduced)
 let overhead=false
 function view(top){
   if(top===overhead)return
   overhead=stage.toggle()
   storage.set('gq-ludo-overhead',overhead)
   $('.board8').classList.toggle('overhead',overhead)
   $('#view8-top').setAttribute('aria-pressed',String(overhead))
   $('#view8-3d').setAttribute('aria-pressed',String(!overhead))
 }
 view(storage.get('gq-ludo-overhead',false)===true)
 $('#spin-board').onclick=()=>stage.rotate()
 $('#view8-top').onclick=()=>view(true)
 if($('#view8-turn'))$('#view8-turn').onclick=()=>{Audio.sfx('tap');stage.turn()}
 $('#view8-3d').onclick=()=>view(false)
 function feedback(event,s){
   if(!event||lastEvent!==null&&event.id<=lastEvent)return
   lastEvent=event.id
   const caught=event.kind==='capture',mine=s.code==='SOLO'?s.ludo.seats.some(p=>p.id===event.playerId&&!p.cpu):event.playerId===s.me
   const victim=event.victims?.includes(s.me)
   Audio.sfx(caught?'ludoCapture':'ludoExit')
   // Web vibration is available on some Android/desktop devices, not iOS
   // Safari/PWA. The same visual and audible cue works on every device.
   if((mine||victim)&&typeof navigator.vibrate==='function')try{navigator.vibrate(caught?[55,40,85]:[35,30,35])}catch{}
   const effect=$('.ludo-effect')
   clearTimeout(eventTimer)
   effect.className='ludo-effect'
   effect.textContent=caught?(mine?'💥 ¡Capturaste una ficha!':victim?'💥 ¡Te capturaron!':'💥 ¡Captura!'):'✨ ¡Ficha en juego!'
   effect.style.setProperty('--event-color',colors[event.color])
   // Restart the animation even for consecutive captures.
   void effect.offsetWidth
   effect.classList.add('show',caught?'capture':'exit')
   eventTimer=setTimeout(()=>{effect.classList.remove('show');effect.textContent=''},1250)
 }
 $('.sport-out').onclick=e=>{e.preventDefault();onExit()};$('.ludo-exit-link').onclick=e=>{e.preventDefault();onExit()};$('.ludo-rules').onclick=()=>$('.rules7').showModal()
 $('.rules7 button').onclick=()=>$('.rules7').close()
 function clock(){const el=$('.ludo-clock');if(el)el.textContent=state.code!=='SOLO'?Math.max(0,Math.ceil((state.deadline-now())/1000))+' s':'Tirada '+state.ludo.rolls}
 let shown=''
 function update(s){
   state=s
   const g=s.ludo,active=g.seats[g.turn],mine=active.id===s.me||s.code==='SOLO'&&!active.cpu
   const signature=g.seq+'-'+s.players.length+'-'+s.phase
   if(shown===signature)return
   const rolled=lastRoll!==g.rolls
   lastRoll=g.rolls;key=g.seq;shown=signature
   const ranked=mine&&!g.winner?rankMoves(g):[]
   const choices=ranked.filter((m,j)=>ranked.findIndex(other=>other.from===m.from)===j)
   const legal=choices.map(m=>m.piece).sort((a,b)=>a-b),c=colors[active.color]
   const best=choices[0]?.piece
   $('.ludo-players').innerHTML=g.seats.filter(p=>!p.left).map(p=>`<div class="${p===active?'active':''}" style="--seat:${colors[p.color]}"><i></i>${avatarBadge(s.players.find(a=>a.id===p.id)?.look||{character:p.cpu?"c9":"c0"})}<b>${esc(p.name)}${p.id===s.me&&!s.settings.pass?' · tú':''}</b><strong>${p.pieces.filter(d=>d===goal).length}/${g.quick?1:4}</strong></div>`).join('')
   $('.pieces').innerHTML=legal.map(i=>`<button data-id="${active.color}-${i}" data-piece="${i}" aria-label="${labels[active.color]}, ficha ${i+1}" class="pick8${i===best?' advised':''}" >${i+1}</button>`).join('')
   stage.update(g,legal,rolled,choices[0])
   feedback(g.event,s)
   const turn=$('.ludo-turn')
   turn.style.setProperty('--seat',c)
   const description=i=>choices.find(m=>m.piece===i).label
   if(g.winner){
     const winner=g.seats.find(p=>p.id===g.winner)
     turn.innerHTML=`<div class="dice-line">${die(g.die||g.last||6)}<b>🏆 ¡Ganó ${esc(winner.name)}!</b></div><button type="button" class="btn btn-outline full" data-dare="ludo">Compartir juego</button>`
     if(rolled&&!reduced)$('.dice8>div').classList.add('roll8')
     return
   }
   turn.innerHTML=`<div class="ludo-info"><b>${mine&&!s.settings.pass?'Tu turno':esc(active.name)} · ${labels[active.color]}</b><small class="ludo-clock"></small></div>
   <div class="dice-line">${die(g.die||g.last||6)}
   ${!mine?`<b>${active.cpu?'Pensando…':g.die?'Eligiendo ficha…':'Esperando tirada…'}</b>`:!g.die?' <button class="roll7" data-roll>Tirar dado</button>':legal.map(i=>`<button class="move7${i===best?' advised':''}" data-piece="${i}">Ficha ${i+1}<small>${description(i)}</small></button>`).join('')}</div>
   <p>${choices.length?`Ruta dorada · Ficha ${best+1} recomendada`:g.die&&!mine?esc(active.name)+' sacó '+g.die:esc(g.note)}</p>`
   if(rolled&&!reduced)$('.dice8>div').classList.add('roll8')
   if(choices.length){
     for(const el of root.querySelectorAll('[data-piece]')){
       const hint=choices.find(m=>m.piece===+el.dataset.piece)
       el.setAttribute('aria-label',labels[active.color]+', ficha '+(hint.piece+1)+', '+hint.label+(hint.piece===best?', recomendada':''))
       el.onfocus=el.onpointerenter=()=>{if(el.isConnected)stage.preview(hint)}
       el.onblur=el.onpointerleave=()=>{if(el.isConnected)stage.preview(choices[0])}
     }
   }
   clearTimeout(unlock)
   const wait=!g.rolls||reduced?0:rolled?g.die?230:Math.max(390,210+g.last*86):280
   until=performance.now()+wait
   const buttons=root.querySelectorAll('[data-roll],[data-piece]')
   if(wait){
     for(const el of buttons)el.disabled=true
     unlock=setTimeout(()=>{for(const el of buttons)el.disabled=false},wait)
   }
   clock()
 }
 $('.ludo-shell').onclick=async e=>{
   const b=e.target.closest('[data-piece],[data-roll]')
   if(!b||busy||disposed||performance.now()<until)return
   busy=true
   Audio.unlock()
   try{await send({type:'ludo',kind:b.hasAttribute('data-roll')?'roll':'move',piece:+b.dataset.piece,seq:key,roundId:state.ludo.roundId})}
   catch(err){toast(err.message)}finally{busy=false}
 }
 const timer=setInterval(clock,300)
 update(first)
 return {update,destroy(){disposed=true;clearTimeout(unlock);clearTimeout(eventTimer);clearInterval(timer);stage.destroy()}}
}
