import {MODES} from './catalog.mjs'
import {validSettings} from './engine.mjs'
import {esc,toast,modal} from './ui.mjs'
const timed=['motor','golf','race']
const seeded=['trivia','numbers','words','memory','stroop','sequence','balance','reaction','party']
const label=id=>id==='duel'?'Duelo en mesa':MODES.find(g=>g.id===id)?.name
export function challengeURL(url,id,match,points){
 const u=new URL(url)
 u.search='';u.hash=''
 u.searchParams.set('juego',id)
 if(match&&[...seeded,...timed].includes(id)){
   const p=u.searchParams
   p.set('marca',points)
   for(const k of ['count','time','difficulty','category'])p.set(k,match.settings[k])
   if(match.code==='SOLO'&&seeded.includes(id))p.set('serie',match.seed)
 }
 return u.href
}
export function parseChallenge(url){
 const p=new URL(url).searchParams,id=p.get('juego')
 if(!label(id))return null
 const config=validSettings({mode:id,count:p.get('count'),time:p.get('time'),difficulty:p.get('difficulty'),category:p.get('category')})
 const seed=p.get('serie')
 if(seeded.includes(id)&&/^\d{1,10}$/.test(seed)&&+seed<2147483648)config.challengeSeed=+seed
 const mark=p.get('marca')
 if([...timed,...seeded].includes(id)&&/^\d{1,5}$/.test(mark))config.target=+mark
 return {id,config}
}
export async function dare(id,match,points){
 const url=challengeURL(location.href,id,match,points)
 const text=(match&&[...timed,...seeded].includes(id)?'Hice '+points.toLocaleString('es-CL')+' puntos en '+label(id)+'. ¿Te atreves a superarme?':'¿Jugamos '+label(id)+'?')+' 🎮'
 try{
   if(navigator.share)await navigator.share({title:'GameQuiz',text,url})
   else{await navigator.clipboard.writeText(text+' '+url);toast('¡Enlace copiado! Pégalo en el chat de tu grupo.')}
 }catch(err){
   if(err.name!=='AbortError')modal('Comparte el reto',`<p>${esc(text)}</p><input aria-label="Enlace del juego" class="input" readonly value="${esc(url)}">`)
 }
}
export function resultTitle(s,player,sorted,personal){
 const id=s.settings.mode,target=s.settings.target
 let title='¡Partida completada!'
 if(id==='ludo')title=sorted[0].id===s.me&&!s.settings.pass?'¡Ganaste en Ludo!':'¡Ganó '+esc(sorted[0].name)+'!'
 else if(s.players.length>1)title=sorted[0].score===sorted[1].score?'¡Empate en la cima!':'¡Ganó '+esc(sorted[0].name)+'!'
 else if(target!=null)title=player.score>target?'¡Superaste el reto!':player.score===target?'¡Empate!':'¡A por la revancha!'
 else if(player.correct===s.total)title=timed.includes(id)?'¡Circuito completo!':'¡Perfecto!'
 const badge=target!=null?'Marca a superar · '+target+' pts':personal?'★ Nuevo récord personal':''
 let sub=id==='ludo'?esc(s.history[0]?.explanation):timed.includes(id)?'Completaste '+player.correct+' de '+s.total+(id==='golf'?' hoyos.':' pistas.'):'Acertaste '+player.correct+' de '+s.total+' retos.'
 if(id==='bachillerato'){
   if(s.players.length===1)title='¡Bachillerato completado!'
   sub=`Sumaste ${player.score} puntos en ${s.history.length} rondas.`
 }else if(id==='impostor'){
   sub=`Ganaste ${player.correct} de ${s.history.length} rondas.`
 }else if(id==='bingo'&&s.bingo){
   if(s.bingo.winner===s.me)title='¡Bingo! Completaste tu cartón'
   sub=`Marcaste ${s.bingo.marks.length} números. Salieron ${s.bingo.called.length} bolitas.`
 }
 return `${badge?`<span class="badge7">${badge}</span>`:''}<h1>${title}</h1><p>${sub}</p>`
}
export function scoreStats(s,p){
 const id=s.settings.mode
 if(id==='ludo'){
   if(s.settings.pass)p=s.players.find(x=>x.id===s.ludo.winner)
   const seat=s.ludo.seats.find(x=>x.id===p.id)
   return [[p.score,s.settings.pass?'Puntos del ganador':'Puntos'],[seat.captures,'Capturas'],[seat.pieces.filter(d=>d===56).length,'En meta'],[s.ludo.rolls,'Tiradas totales']]
 }
 if(id==='bingo'&&s.bingo){
   const b=s.bingo
   return [[p.score,'Puntos'],[b.called.length,'Bolitas'],[b.marks.length,'Marcados'],[b.lineWinner===p.id?'Sí':'No','Primera línea']]
 }
 if(id==='bachillerato'||id==='impostor'){
   const points=s.history.map(h=>h.mine?.points||0)
   return [[p.score,'Puntos'],[s.history.length,'Rondas'],[Math.max(0,...points),'Mejor ronda'],[id==='bachillerato'?points.filter(n=>n>0).length:p.correct,id==='bachillerato'?'Con puntos':'Ganadas']]
 }
 if(timed.includes(id)){
   const cleared=s.history.map(h=>h.mine).filter(a=>a?.correct)
   const time=cleared.reduce((t,a)=>t+a.elapsed,0)
   if(id==='golf')return [[p.score,'Puntos'],[p.correct+'/'+s.total,'Hoyos'],[cleared.reduce((n,a)=>n+a.value,0),'Golpes al embocar'],[cleared.filter(a=>a.value===1).length,'En un golpe']]
   return [[p.score,'Puntos'],[p.correct+'/'+s.total,id==='golf'?'Hoyos':'Pistas'],[cleared.length?(time/1000).toFixed(1)+'s':'—','Tiempo en metas'],[p.bestStreak,'Mejor racha']]
 }
 return [[p.score,'Puntos'],[Math.round(p.correct/s.total*100)+'%','Aciertos'],[p.bestStreak,'Mejor racha'],[s.total,'Retos completados']]
}
