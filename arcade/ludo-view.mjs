import {moves,goal} from './ludo.mjs'
import {table,colors} from './table.mjs'
import {esc,toast} from './ui.mjs'
const labels=['Rojo','Verde','Amarillo','Azul']
function die(n){
 const face=(k,transform)=>`<span style="transform:${transform} translateZ(21px)">${Array.from({length:9},(_,i)=>`<i style="opacity:${['','4','26','246','0268','02468','023568'][k].includes(String(i))?1:0}"></i>`).join('')}</span>`
 const up=n===1||n===6?2:1,right=n===3||n===4?2:3
 return `<div class="dice8" role="img" aria-label="Dado ${n}"><div>${face(n,'rotateY(0deg)')}${face(7-n,'rotateY(180deg)')}${face(up,'rotateX(90deg)')}${face(7-up,'rotateX(-90deg)')}${face(right,'rotateY(90deg)')}${face(7-right,'rotateY(-90deg)')}</div></div>`
}
export function ludoView(root,first,{send,onExit,now,reduced}){
 let state=first,busy=false,key=0,lastRoll=first.ludo.rolls,disposed=false,until=0,unlock
 const $=q=>root.querySelector(q)
 root.innerHTML=`<section class="ludo-shell ludo8">
  <div class="ludo-title"><button class="sport-out" aria-label="Salir del Ludo">×</button><h1>Ludo <em>${first.ludo.quick?'Exprés':'Clásico'}</em></h1><button class="ludo-rules">Reglas</button></div>
  <div class="ludo-players"></div>
  <div class="table8"><div class="table-head"><small>★ <span>Meta · ${first.ludo.quick?'1 ficha':'4 fichas'}</span></small><button id="view8">Vista superior</button></div>
   <div class="board8"><canvas aria-label="Tablero de Ludo 3D"></canvas><div class="pieces"></div></div>
  </div>
  <div class="ludo-turn" aria-live="polite"></div>
  <dialog class="rules7"><h2>Cómo jugar</h2><p>${first.ludo.quick?'Partes con una ficha fuera. Gana quien llegue primero con una de las dos.':'Lleva tus cuatro fichas al centro para ganar.'}</p>
  <p>Saca un 6 para salir de casa. Avanza en sentido horario hasta tu pasillo de color. Para entrar al centro necesitas el número exacto.</p>
  <p>Si hay una sola jugada, la ficha avanza sola. Cuando tengas opciones, toca una ficha marcada o su botón.</p>
  <p>Si caes sobre un rival lo devuelves a casa. Las estrellas y los pasillos protegen tus fichas. Con un 6 o una captura vuelves a tirar.</p>
  ${first.code==='SOLO'?'':'<p>Tras 25 segundos de espera la mesa tira o mueve por ti.</p>'}
  <button class="btn btn-primary full">Entendido</button></dialog>
 </section>`
 const stage=table($('.board8 canvas'),$('.pieces'),reduced)
 $('#view8').onclick=e=>{
   const top=stage.toggle()
   e.currentTarget.textContent=top?'Vista 3D':'Vista superior'
   $('.board8').classList.toggle('overhead',top)
 }
 $('.sport-out').onclick=onExit;$('.ludo-rules').onclick=()=>$('.rules7').showModal()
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
   const legal=mine&&!g.winner?moves(g):[],c=colors[active.color]
   $('.ludo-players').innerHTML=g.seats.filter(p=>!p.left).map(p=>`<div class="${p===active?'active':''}" style="--seat:${colors[p.color]}"><i></i><b>${esc(p.name)}${p.id===s.me&&!s.settings.pass?' · tú':''}</b><strong>${p.pieces.filter(d=>d===goal).length}/${g.quick?1:4}</strong></div>`).join('')
   $('.pieces').innerHTML=legal.map(i=>`<button data-id="${active.color}-${i}" data-piece="${i}" aria-label="${labels[active.color]}, ficha ${i+1}" class="pick8">${i+1}</button>`).join('')
   stage.update(g,legal,rolled)
   const turn=$('.ludo-turn')
   turn.style.setProperty('--seat',c)
   const description=i=>active.pieces[i]<0?'Salir':active.pieces[i]+g.die===goal?'Meta':'+'+g.die
   if(g.winner){
     const winner=g.seats.find(p=>p.id===g.winner)
     turn.innerHTML=`<div class="dice-line">${die(g.die||g.last||6)}<b>🏆 ¡Ganó ${esc(winner.name)}!</b></div>`
     if(rolled&&!reduced)$('.dice8>div').classList.add('roll8')
     return
   }
   turn.innerHTML=`<div class="ludo-info"><b>${mine&&!s.settings.pass?'Tu turno':esc(active.name)} · ${labels[active.color]}</b><small class="ludo-clock"></small></div>
   <div class="dice-line">${die(g.die||g.last||6)}
   ${!mine?`<b>${active.cpu?'Pensando…':g.die?'Eligiendo ficha…':'Esperando tirada…'}</b>`:!g.die?' <button class="roll7" data-roll>Tirar dado</button>':legal.map(i=>`<button class="move7" data-piece="${i}">Ficha ${i+1}<small>${description(i)}</small></button>`).join('')}</div>
   <p>${g.die&&!mine?esc(active.name)+' sacó '+g.die:esc(g.note)}</p>`
   if(rolled&&!reduced)$('.dice8>div').classList.add('roll8')
   clearTimeout(unlock)
   const wait=!g.rolls||reduced?0:rolled?g.die?230:Math.max(390,210+g.last*86):280
   until=performance.now()+wait
   const button=$('[data-roll]')
   if(button&&wait){button.disabled=true;unlock=setTimeout(()=>button.disabled=false,wait)}
   clock()
 }
 $('.ludo-shell').onclick=async e=>{
   const b=e.target.closest('[data-piece],[data-roll]')
   if(!b||busy||disposed||performance.now()<until)return
   busy=true
   try{await send({type:'ludo',kind:b.hasAttribute('data-roll')?'roll':'move',piece:+b.dataset.piece,seq:key,roundId:state.ludo.roundId})}
   catch(err){toast(err.message)}finally{busy=false}
 }
 const timer=setInterval(clock,300)
 update(first)
 return {update,destroy(){disposed=true;clearTimeout(unlock);clearInterval(timer);stage.destroy()}}
}
