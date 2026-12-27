import {deckFor,goals,duelThemes} from './duel-engine.mjs'

export const DUEL_TIE_MS=180
const duration=q=>q.kind==='trivia'?15000:10000
const running=room=>room.phase.startsWith('duel-')
export function startOnlineDuel(room,now){
 if(room.players.length!==2||room.players.some(p=>!p.connected))throw Error('El duelo online necesita dos jugadores conectados.')
 const goal=goals.includes(room.settings.duelGoal)?room.settings.duelGoal:5
 const theme=Object.hasOwn(duelThemes,room.settings.duelTheme)?room.settings.duelTheme:'mix'
 const deck=deckFor(theme,[],room.seed,room.duelPrevious||[])
 if(!deck.length)throw Error('No hay preguntas para este duelo.')
 room.duel={goal,pending:{},settleAt:0,winner:null,outcome:null}
 room.rounds=deck.map((q,i)=>({...q,id:room.code+'-'+room.seed+'-'+i}))
 room.history=[];room.index=-1;room.answers={}
 for(const p of room.players){p.score=0;p.correct=0;p.streak=0;p.bestStreak=0}
 nextOnlineDuel(room,now)
}
function nextOnlineDuel(room,now){
 room.index++
 const d=room.duel
 d.pending={};d.settleAt=0;d.outcome=null;room.answers={}
 if(room.index>=room.rounds.length){
  const [a,b]=room.players
  d.winner=a?.score!==b?.score?(a?.score>b?.score?a?.id:b?.id):null
  room.phase='results';room.deadline=0;return
 }
 room.phase='duel-countdown'
 room.startedAt=now+2600
 room.deadline=room.startedAt
}
function resolve(room,now){
 const d=room.duel,q=room.rounds[room.index]
 const responses=Object.entries(d.pending).sort((a,b)=>a[1].at-b[1].at)
 const [first,second]=responses
 let winner=null,reason='timeout'
 if(first){
  if(second&&second[1].at-first[1].at<=DUEL_TIE_MS)reason='tie'
  else{
   const correct=first[1].value===q.answer
   winner=correct?first[0]:room.players.find(p=>p.id!==first[0])?.id
   reason=correct?'correct':'wrong'
   const p=room.players.find(x=>x.id===winner)
   if(p){p.score++;if(correct)p.correct++}
  }
 }
 d.outcome={winner,reason,answer:q.answer,first:first?.[0]||null}
 if(winner&&room.players.find(p=>p.id===winner)?.score>=d.goal)d.winner=winner
 const summary={id:q.id,prompt:q.prompt,kind:q.kind,answer:q.options[q.answer],reason,winner,answers:{}}
 room.history.push(summary)
 // Preserve the played question signatures for a fresh rematch.
 room.duelPrevious=(room.duelPrevious||[]).concat([q]).slice(-32)
 room.phase='duel-reveal';room.deadline=now+2200
}
export function tickOnlineDuel(room,now){
 if(!running(room))return
 const d=room.duel
 if(!d)return
 if(room.players.length<2){leaveOnlineDuel(room);return}
 if(room.phase==='duel-countdown'&&now>=room.startedAt){
  room.phase='duel-play';room.deadline=room.startedAt+duration(room.rounds[room.index])
 }
 if(room.phase==='duel-play'&&(now>=room.deadline||d.settleAt&&now>=d.settleAt))resolve(room,now)
 if(room.phase==='duel-reveal'&&now>=room.deadline){
  if(d.winner){room.phase='results';room.deadline=0}
  else nextOnlineDuel(room,now)
 }
}
export function answerOnlineDuel(room,p,a,now){
 if(room.settings.mode!=='duel-online'||!room.duel)throw Error('No hay un duelo online activo.')
 tickOnlineDuel(room,now)
 const d=room.duel,q=room.rounds[room.index]
 if(room.phase!=='duel-play'||!q||a.roundId!==q.id||now<room.startedAt||now>=room.deadline)throw Error('La ronda ya cambió.')
 if(!Number.isInteger(a.value)||a.value<0||a.value>3)throw Error('Respuesta no válida.')
 if(d.pending[p.id])return
 if(d.settleAt&&now>d.settleAt)return
 d.pending[p.id]={value:a.value,at:now}
 if(!d.settleAt)d.settleAt=Math.min(room.deadline,now+DUEL_TIE_MS)
 if(Object.keys(d.pending).length===2)resolve(room,now)
}
export function onlineDuelPublic(room,me){
 if(!room.duel)return null
 const d=room.duel,q=room.rounds[room.index],reveal=room.phase==='duel-reveal'||room.phase==='results'
 return {goal:d.goal,winner:d.winner,outcome:reveal?d.outcome:null,submitted:!!d.pending[me],selection:d.pending[me]?.value,
  question:q&&['duel-play','duel-reveal'].includes(room.phase)?{id:q.id,kind:q.kind,prompt:q.prompt,options:q.options,word:q.word,ink:q.ink,readWord:q.readWord,category:q.category,...(reveal?{answer:q.answer}:{})}:null}
}
export function leaveOnlineDuel(room){
 if(room.settings.mode!=='duel-online'||!running(room))return
 room.duel.winner=null;room.duel.outcome={reason:'left',winner:null}
 room.phase='results';room.deadline=0
}
