import {LUDO_RULES,LUDO_VARIANTS,LUDO_CPU,LUDO_THEMES,ludoTarget,ludoVariant,ludoCPU,ludoTheme,ludoInitialColor} from './ludo-modern.mjs'
import {avatarBadge} from './characters.mjs'
import {rankMoves,goal} from './ludo.mjs'
import {table,colors} from './table.mjs'
import {esc,toast,storage} from './ui.mjs'
import {Audio} from './audio.mjs'
const labels=['Rojo','Verde','Amarillo','Azul'],symbols=['●','━','◆','✚']
function die(n,unrolled=false){
 const face=(k,transform)=>`<span style="transform:${transform} translateZ(21px)">${Array.from({length:9},(_,i)=>`<i style="opacity:${['','4','26','246','0268','02468','023568'][k].includes(String(i))?1:0}"></i>`).join('')}</span>`
 const up=n===1||n===6?2:1,right=n===3||n===4?2:3
 return `<div class="dice8 ${unrolled?'unrolled':''}" role="img" aria-label="${unrolled?'Dado sin tirar':'Dado '+n}"><div>${face(n,'rotateY(0deg)')}${face(7-n,'rotateY(180deg)')}${face(up,'rotateX(90deg)')}${face(7-up,'rotateX(-90deg)')}${face(right,'rotateY(90deg)')}${face(7-right,'rotateY(-90deg)')}</div></div>`
}
export function ludoView(root,first,{send,onExit,now,reduced}){
 const modern=first.ludo.rules===LUDO_RULES,target=ludoTarget(first.ludo),variant=modern?ludoVariant(first.ludo.variant):first.ludo.quick?'quick':'classic';
 let state=first,busy=false,key=0,lastRoll=first.ludo.rolls,disposed=false,until=0,unlock,eventTimer,lastEvent=modern?first.ludo.events?.at(-1)?.id??0:first.ludo.event?.id??null
 const controller=new AbortController(),on=(el,type,fn)=>el.addEventListener(type,fn,{signal:controller.signal})
 const $=q=>root.querySelector(q)
 root.innerHTML=`<section class="ludo-shell ludo8 ${modern?'ludo-v2 ludo-theme-'+ludoTheme(first.ludo.theme):''}">
  <div class="ludo-title"><button type="button" class="sport-out" aria-label="Salir del Ludo">×</button><h1>Ludo <em>${LUDO_VARIANTS[variant].name}</em></h1><div class="ludo-title-actions">${modern&&first.code!=='SOLO'?'<button class="ludo-pause" aria-label="Pausar partida">Ⅱ</button>':''}<button class="ludo-rules">Reglas</button></div></div>
  <div class="ludo-players"></div>
  <div class="table8"><div class="table-head"><small>★ <span>Meta · ${target+' ficha'+(target===1?'':'s')}</span></small><div class="ludo-camera" role="group" aria-label="Cámara del tablero"><button id="view8-3d" aria-pressed="true">Vista 3D</button><button id="view8-top" aria-pressed="false">Superior</button>${modern?'<button id="view8-detail" aria-pressed="false">Mesa</button>':''}<button id="spin-board" aria-label="Girar tablero 90 grados" title="Girar tablero">↻</button></div></div>
   <div class="board8"><canvas aria-label="Tablero de Ludo 3D"></canvas><div class="pieces"></div><div class="ludo-effect" role="status" aria-live="polite"></div></div>
  </div>
  <div class="ludo-turn" aria-live="polite"></div>${modern?'<details class="ludo-history"><summary>Últimas jugadas</summary><ol></ol></details>':''}<div class="ludo-foot"><button type="button" class="ludo-exit-link">Salir de la partida</button></div>
  <dialog class="rules7"><h2>Cómo jugar</h2><p>${variant==='quick'?'Partes con una ficha fuera. Gana quien llegue primero con una de las dos.':variant==='duo'?'Partes con una ficha fuera. Lleva dos de tus tres fichas a la meta.':'Lleva tus cuatro fichas al centro para ganar.'}</p>
  <p>Saca un 6 para salir de casa. Avanza en sentido horario hasta tu pasillo de color. Para entrar al centro necesitas el número exacto.</p>
  <p>Si hay una sola jugada, la ficha avanza sola. Cuando tengas opciones, toca una ficha marcada o su botón. El camino dorado sugiere una jugada. Puedes elegir otra.</p>
  <p>Si caes sobre un rival lo devuelves a casa. Las estrellas y los pasillos protegen tus fichas. Con un 6 o una captura vuelves a tirar.</p>
  ${modern&&first.ludo.blockades?'<p>Dos fichas del mismo color juntas fuera de una estrella forman una barrera: los rivales no pueden pasar ni capturarlas.</p>':''}${modern&&first.ludo.threeSixes?'<p>Tres seises consecutivos: la tercera tirada se pierde y pasa el turno. Las dos jugadas anteriores se mantienen.</p>':''}${first.code==='SOLO'?'':'<p>Tras '+(modern?first.ludo.seconds:25)+' segundos de espera la mesa tira o mueve por ti.</p>'}
  ${modern?'<p>En PC: espacio para tirar, 1 a 4 para elegir ficha. Tres cámaras y el giro de tablero no alteran las reglas.</p>':''}${modern&&first.settings.pass?'<label class="ludo-setting check-row"><input id="ludo-auto-seat" type="checkbox"><span>Girar la mesa al siguiente jugador</span></label>':''}<button class="btn btn-primary full">Entendido</button></dialog>
 </section>`
 let overhead=false,viewMode='3d',showHints=storage.get('gq-ludo-hints-v2',true)!==false,autoSeat=storage.get('gq-ludo-seat-orient',true)!==false,previousSeat=first.ludo.turn
 const stage=table($('.board8 canvas'),$('.pieces'),reduced,{rules:first.ludo.rules,theme:first.ludo.theme,startColor:ludoInitialColor(first,autoSeat)})
 function chooseView(mode){if(!modern){view(mode==='top');return}viewMode=stage.setView(mode);$('.board8').classList.toggle('overhead',viewMode==='top');storage.set('gq-ludo-view-v2',viewMode);for(const [id,v] of [['#view8-3d','3d'],['#view8-top','top'],['#view8-detail','detail']])$(id)?.setAttribute('aria-pressed',String(viewMode===v))}
 function view(top){
   if(top===overhead)return
   overhead=stage.toggle()
   storage.set('gq-ludo-overhead',overhead)
   $('.board8').classList.toggle('overhead',overhead)
   $('#view8-top').setAttribute('aria-pressed',String(overhead))
   $('#view8-3d').setAttribute('aria-pressed',String(!overhead))
 }
 if(modern)chooseView(storage.get('gq-ludo-view-v2',storage.get('gq-ludo-overhead',false)?'top':'3d'));else view(storage.get('gq-ludo-overhead',false)===true)
 $('#spin-board').onclick=()=>stage.rotate()
 $('#view8-top').onclick=()=>chooseView('top')
 if($('#view8-turn'))$('#view8-turn').onclick=()=>{Audio.sfx('tap');stage.turn()}
 $('#view8-3d').onclick=()=>chooseView('3d');if($('#view8-detail'))$('#view8-detail').onclick=()=>chooseView('detail')
 function feedback(event,s){
   if(!event||lastEvent!==null&&event.id<=lastEvent)return
   lastEvent=event.id
   const caught=event.kind==='capture',mine=s.code==='SOLO'?s.ludo.seats.some(p=>p.id===event.playerId&&!p.cpu):event.playerId===s.me
   const victim=event.victims?.includes(s.me)
   Audio.sfx(caught?'ludoCapture':'ludoExit')
   // Web vibration is available on some Android/desktop devices, not iOS
   // Safari/PWA. The same visual and audible cue works on every device.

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
 function modernFeedback(g,s){
  const events=(g.events||[]).filter(e=>e.id>lastEvent);if(!events.length)return;lastEvent=events.at(-1).id
  const event=events.findLast(e=>['capture','goal','exit','blocked','three-sixes','finish'].includes(e.kind))||events.at(-1)
  const cues={roll:'ludo-roll',move:'ludo-step',capture:'ludoCapture',exit:'ludoExit',goal:'ludo-goal',blocked:'ludo-block','three-sixes':'ludo-block',finish:'ludo-finish'};
  if(cues[event.kind])Audio.sfx(cues[event.kind])
  if(!['capture','goal','exit','blocked','three-sixes'].includes(event.kind))return
  const mine=event.playerId===s.me,victim=event.victims?.some(v=>v.id===s.me),effect=$('.ludo-effect');clearTimeout(eventTimer);
  effect.className='ludo-effect';effect.style.setProperty('--event-color',colors[event.color]||'#ffce42');
  effect.textContent=event.kind==='capture'?(mine?'💥 ¡Capturaste una ficha!':victim?'💥 ¡Te capturaron!':'💥 ¡Captura!'):event.kind==='goal'?'🏁 ¡Ficha en meta!':event.kind==='exit'?'✨ ¡Ficha en juego!':event.kind==='three-sixes'?'Tres seises · turno perdido':'Sin movimiento';
  void effect.offsetWidth;effect.classList.add('show',event.kind==='capture'?'capture':'exit');eventTimer=setTimeout(()=>{effect.classList.remove('show');effect.textContent=''},1100)
 }
 function history(g){
  const el=$('.ludo-history ol');if(!el)return;
  const names=Object.fromEntries(g.seats.map(s=>[s.id,s.name]));el.innerHTML=(g.events||[]).slice(-8).reverse().map(e=>'<li>'+esc(names[e.playerId]||'Mesa')+' · '+esc(e.kind==='roll'?'sacó '+e.die:e.kind==='move'?'Ficha '+(e.piece+1)+' avanzó '+e.die:e.kind==='capture'?'capturó '+e.victims.length:e.kind==='exit'?'sacó ficha':e.kind==='goal'?'llegó a meta':e.kind==='blocked'?'sin movimiento':e.kind==='three-sixes'?'tres seises':'partida terminada')+(e.source==='timeout'?' · automático':'')+'</li>').join('')||'<li>Aún no hay tiradas.</li>'
 }
 $('.sport-out').onclick=e=>{e.preventDefault();onExit()};$('.ludo-exit-link').onclick=e=>{e.preventDefault();onExit()};$('.ludo-rules').onclick=()=>$('.rules7').showModal()
 $('.rules7 button').onclick=()=>$('.rules7').close();if($('#ludo-auto-seat')){$('#ludo-auto-seat').checked=autoSeat;$('#ludo-auto-seat').onchange=e=>{autoSeat=e.target.checked;storage.set('gq-ludo-seat-orient',autoSeat);if(autoSeat)stage.orient(ludoInitialColor(state,true))}}
 function clock(){const el=$('.ludo-clock');if(el){const left=Math.max(0,Math.min(state.ludo.seconds||25,Math.ceil((state.deadline-(state.pause?.at??now()))/1000)));el.textContent=state.code!=='SOLO'?left+' s':'Tirada '+state.ludo.rolls;const meter=$('.ludo-timebar i');if(meter){meter.style.width=Math.min(100,100*left/(state.ludo.seconds||25))+'%';meter.parentElement.classList.toggle('urgent',left<=5)}}
 }
 let shown=''
 function update(s){
   state=s
   const g=s.ludo,active=g.seats[g.turn],mine=active.id===s.me||s.code==='SOLO'&&!active.cpu
   const signature=g.seq+'-'+s.players.length+'-'+s.phase+'-'+(s.pause?.at||0)+'-'+(s.pause?.resumeAt||0)+'-'+s.hostId
   if(shown===signature)return
   const rolled=lastRoll!==g.rolls
   lastRoll=g.rolls;key=g.seq;shown=signature
   const ranked=mine&&!g.winner&&!g.ended&&!s.pause?rankMoves(g):[]
   const choices=ranked.filter((m,j)=>ranked.findIndex(other=>other.from===m.from)===j)
   const legal=choices.map(m=>m.piece).sort((a,b)=>a-b),c=colors[active.color]
   const best=showHints||!modern?choices[0]?.piece:undefined
   $('.ludo-players').innerHTML=g.seats.filter(p=>!p.left).map(p=>`<div class="${p===active?'active':''}" style="--seat:${colors[p.color]}"><i aria-hidden="true">${modern?symbols[p.color]:''}</i>${avatarBadge(s.players.find(a=>a.id===p.id)?.look||{character:p.cpu?"c9":"c0"})}<b>${esc(p.name)}${p.id===s.me&&!s.settings.pass?' · tú':p.cpu?' · CPU':''}${modern?'<small>'+p.pieces.filter(d=>d<0).length+' casa · '+p.pieces.filter(d=>d>=0&&d<goal).length+' pista</small>':''}</b><strong>${p.pieces.filter(d=>d===goal).length}/${target}</strong></div>`).join('')
   $('.pieces').innerHTML=legal.map(i=>`<button data-id="${active.color}-${i}" data-piece="${i}" aria-label="${labels[active.color]}, ficha ${i+1}" class="pick8${i===best?' advised':''}" >${i+1}</button>`).join('')
   stage.update(g,legal,rolled,showHints||!modern?choices[0]:null);if(modern&&s.settings.pass&&autoSeat&&g.turn!==previousSeat){stage.orient(active.color)}previousSeat=g.turn
   if(modern){modernFeedback(g,s);history(g)}else feedback(g.event,s)
   const turn=$('.ludo-turn')
   turn.style.setProperty('--seat',c)
   const description=i=>choices.find(m=>m.piece===i).label
   if(g.winner||g.ended){
     const winner=g.seats.find(p=>p.id===g.winner)
     turn.innerHTML=`<div class="dice-line">${die(g.die||g.last||6,modern&&g.rolls===0)}<b>${winner?'🏆 ¡Ganó '+esc(winner.name)+'!':'Mesa terminada sin ganador'}</b></div><button type="button" class="btn btn-outline full" data-dare="ludo">Compartir juego</button>`
     if(rolled&&!reduced)$('.dice8>div').classList.add('roll8')
     return
   }
   turn.innerHTML=`<div class="ludo-info"><b>${mine&&!s.settings.pass?'Tu turno':esc(active.name)} · ${labels[active.color]}</b><div class="ludo-turn-tools">${modern?'<button class="ludo-hints" type="button" aria-pressed="'+String(showHints)+'">Ruta</button>':''}<small class="ludo-clock"></small></div></div>${modern&&s.code!=='SOLO'?'<div class="ludo-timebar"><i></i></div>':''}
   <div class="dice-line">${die(g.die||g.last||6,modern&&g.rolls===0)}
   ${s.pause?'<b>Mesa pausada</b>':!mine?`<b>${active.cpu?'Pensando…':g.die?'Eligiendo ficha…':'Esperando tirada…'}</b>`:!g.die?' <button class="roll7" data-roll>Tirar dado</button>':legal.map(i=>`<button class="move7${i===best?' advised':''}" data-piece="${i}">Ficha ${i+1}<small>${description(i)}</small></button>`).join('')}</div>
   <p>${choices.length&&best!==undefined?`Ruta dorada · Ficha ${best+1} · ${choices[0].caught?'Captura '+choices[0].caught:choices[0].label}${modern&&choices[0].risk?' · Riesgo hasta '+choices[0].risk+'%':''}`:choices.length?'Elige una ficha iluminada.':g.die&&!mine?esc(active.name)+' sacó '+g.die:esc(g.note)}</p>`
   if(rolled&&!reduced)$('.dice8>div').classList.add('roll8')
   if(choices.length){
     for(const el of root.querySelectorAll('[data-piece]')){
       const hint=choices.find(m=>m.piece===+el.dataset.piece)
       el.setAttribute('aria-label',labels[active.color]+', ficha '+(hint.piece+1)+', '+hint.label+(hint.piece===best?', recomendada':''))
       el.onfocus=el.onpointerenter=()=>{if(el.isConnected)stage.preview(hint)}
       el.onblur=el.onpointerleave=()=>{if(el.isConnected)stage.preview(showHints||!modern?choices[0]:null)}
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
   if(modern){const hintButton=$('.ludo-hints');if(hintButton)hintButton.onclick=()=>{showHints=!showHints;storage.set('gq-ludo-hints-v2',showHints);shown='';update(state)};const btn=$('.ludo-pause');if(btn)btn.disabled=!s.canPause||!!s.pause}
   clock()
 }
 if($('.ludo-pause'))$('.ludo-pause').onclick=()=>send({type:'pause'}).catch(e=>toast(e.message))
 if(modern)on(window,'keydown',e=>{if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches?.('input,textarea,select,button,summary,a,[role=button],[contenteditable]')||state.pause||document.querySelector('dialog[open]'))return;const b=e.code==='Space'?root.querySelector('[data-roll]'):e.code.match(/^Digit[1-4]$/)?root.querySelector('.dice-line [data-piece="'+(+e.code.slice(-1)-1)+'"]'):null;if(b&&!b.disabled){e.preventDefault();b.click()}})
 $('.ludo-shell').onclick=async e=>{
   const b=e.target.closest('[data-piece],[data-roll]')
   if(!b||busy||disposed||state.pause||performance.now()<until)return
   busy=true
   Audio.unlock()
   try{await send({type:'ludo',kind:b.hasAttribute('data-roll')?'roll':'move',piece:+b.dataset.piece,seq:key,roundId:state.ludo.roundId})}
   catch(err){toast(err.message)}finally{busy=false}
 }
 const timer=setInterval(clock,300)
 update(first)
 return {update,destroy(){disposed=true;controller.abort();clearTimeout(unlock);clearTimeout(eventTimer);clearInterval(timer);stage.destroy()}}
}
