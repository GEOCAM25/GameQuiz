import {avatarBadge} from './characters.mjs'
import {esc,toast} from './ui.mjs'
import {Audio} from './audio.mjs'

export function createOnlineDuelView(root,initial,{send,onExit,now}){
 let state=initial,key='',busy=false,dead=false
 function clock(){
  if(dead)return
  const el=root.querySelector('[data-duel-clock]')
  if(el)el.textContent=Math.max(0,Math.ceil((state.deadline-now())/1000))+' s'
 }
 function paint(){
  if(dead)return
  const d=state.duel,q=d?.question,phase=state.phase,me=state.players.find(p=>p.id===state.me),rival=state.players.find(p=>p.id!==state.me)
  if(!d)return
  const newKey=JSON.stringify([phase,state.index,d.submitted,d.selection,d.outcome,state.players.map(p=>[p.id,p.score,p.connected]),state.hostId,busy])
  if(key===newKey){clock();return}
  const changed=key!=='';key=newKey
  const finish=phase==='results',count=phase==='duel-countdown',reveal=phase==='duel-reveal'
  const status=d.outcome?.reason==='tie'?'¡Empate de rapidez! Nadie suma puntos.':d.outcome?.reason==='timeout'?'Se acabó el tiempo.':d.outcome?.reason==='left'?'El rival salió de la sala.':d.outcome?.winner===state.me?'¡Punto para ti!':d.outcome?.winner?'Punto del rival.':''
  const score=p=>p?'<div class="online-duel-player"><span>'+avatarBadge(p.look)+'</span><strong>'+esc(p.name)+'</strong><small>'+(p.connected?'Conectado':'Reconectando…')+'</small><b>'+p.score+' / '+d.goal+'</b></div>':'<div class="online-duel-player"><span>＋</span><strong>Sin rival</strong></div>'
  root.innerHTML='<section class="online-duel"><div class="back-row"><h1>Duelo online</h1><button class="back" data-online-exit>Salir</button></div><div class="online-duel-score">'+score(me)+'<span class="online-duel-versus">VS</span>'+score(rival)+'</div><div class="panel online-duel-stage">'+
    (finish?'<h2>'+ (d.outcome?.reason==='left'?'Duelo terminado':d.winner===state.me?'¡Ganaste!':d.winner?'¡Ganó '+esc(rival?.name||'tu rival')+'!':'¡Empate!')+'</h2><p>'+esc(status)+'</p>'+(state.hostId===state.me?'<button class="btn btn-primary full" data-online-replay>Revancha</button>':'<p>Espera a que el anfitrión prepare la revancha.</p>')+'<button type="button" class="btn btn-outline full" data-dare="duel-online">Compartir juego</button><button class="btn btn-outline full" data-online-exit>Volver al inicio</button>':
    count?'<p class="daily">Reto '+(state.index+1)+'</p><h2>¡Prepárate!</h2><div class="online-duel-clock" data-duel-clock></div><p>La misma pregunta aparecerá para ambos.</p>':
    q?'<div class="online-duel-bar"><span>Reto '+(state.index+1)+'</span><b data-duel-clock></b></div>'+ (reveal?'<p class="online-duel-status" role="status">'+esc(status)+'</p>':d.submitted||busy?'<p class="online-duel-status" role="status">Respuesta enviada…</p>':'')+
    '<h2 class="online-duel-question">'+(q.kind==='stroop'?'<small>'+ (q.readWord?'Lee la palabra':'Color de la tinta')+'</small><strong style="color:'+(/^#[0-9a-f]{6}$/i.test(q.ink)?q.ink:'#334155')+'">'+esc(q.word)+'</strong>':esc(q.prompt))+'</h2><div class="online-duel-options">'+q.options.map((o,i)=>'<button type="button" class="'+(reveal&&i===q.answer?'good':reveal&&i===d.selection&&i!==q.answer?'bad':'')+'" data-online-answer="'+i+'" '+(reveal||d.submitted||busy?'disabled':'')+'><kbd>'+(i+1)+'</kbd><span>'+esc(o)+'</span></button>').join('')+'</div><p class="hint">'+(reveal?'Siguiente reto automático.':d.submitted?'Esperando confirmación del servidor.':'El toque más rápido decide. Si llegan casi juntos, no hay punto.')+'</p>':
    '<p>Sincronizando el duelo…</p>')+'</div></section>'
  if(changed&&reveal)Audio.sfx(d.outcome?.winner===state.me?'correct':d.outcome?.winner?'wrong':'finish')
  clock()
 }
 async function choose(i){
  if(dead||busy||state.phase!=='duel-play'||state.duel?.submitted||!state.duel?.question)return
  const q=state.duel.question
  busy=true;paint();Audio.unlock();Audio.sfx('tap')
  try{await send({type:'duelAnswer',roundId:q.id,value:i})}
  catch(e){toast(e.message)}
  finally{busy=false;paint()}
 }
 const click=e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  if(b.hasAttribute('data-online-exit'))onExit()
  else if(b.hasAttribute('data-online-replay')){b.disabled=true;send({type:'replay'}).catch(e=>{toast(e.message);b.disabled=false})}
  else if(b.hasAttribute('data-online-answer'))choose(+b.dataset.onlineAnswer)
 }
 const keyboard=e=>{if(e.repeat||document.querySelector('dialog[open]')||/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName)||!/^([1-4])$/.test(e.key))return;e.preventDefault();choose(+e.key-1)}
 root.addEventListener('click',click);document.addEventListener('keydown',keyboard)
 const timer=setInterval(clock,100)
 paint()
 return {update(s){state=s;paint()},destroy(){dead=true;clearInterval(timer);root.removeEventListener('click',click);document.removeEventListener('keydown',keyboard)}}
}
