import { makeRounds, seeded, shuffle } from './engine.mjs'

export const duelThemes = {
  mix:'Surtido', numbers:'Cálculo', sequence:'Series', stroop:'Colores', trivia:'Trivia'
}
export const duelBanks = {
  trivia:'Cultura general', chile:'Chile', animales:'Animales', espacio:'Espacio',
  deportes:'Deportes', cine:'Cine', futbol:'Fútbol', tecnologia:'Tecnología', banderas:'Capitales'
}
export const keys = ['QWAS','UIJK']
export const goals = [3,5,7]

export function shortQuestions(bank) {
  return bank.filter(q=>q.q?.length<=63 && q.o?.length===4 &&
    q.o.every(o=>o.length<=17) && new Set(q.o).size===4 && q.o[q.c])
}
export const signature=q=>[q.kind,q.prompt,q.word,q.ink].join('|')

// Keep a common order on both sides and hold back the last match's questions
// until the other ones run out. Each cycle of mixed play has one of each kind.
export function deckFor(theme,bank,seed,previous=[]) {
  const rng=seeded(seed)
  const kinds=theme==='mix'?['numbers','sequence','stroop','trivia']:[theme]
  const used=new Set(previous.map(signature)),queues={}
  for(const mode of kinds){
    const rounds=makeRounds({mode,category:'trivia',seed:Math.floor(rng()*1e9),
      count:30,mixEasy:false,bank:mode==='trivia'?shortQuestions(bank):[]})
    const unique=[...new Map(rounds.map(q=>[signature(q),q])).values()]
    queues[mode]=unique.sort((a,b)=>Number(used.has(signature(a)))-Number(used.has(signature(b))))
  }
  const deck=[]
  while(kinds.some(k=>queues[k].length)){
    for(const mode of shuffle(kinds,rng))if(queues[mode].length)deck.push(queues[mode].shift())
  }
  return deck
}

export function newDuel(goal,deck) {
  if(!goals.includes(goal)||!deck.length)throw new Error('Faltan retos para el duelo.')
  return {goal,deck,ready:[false,false],phase:'ready',scores:[0,0],index:0,deadline:0,
    recaps:[],winner:null,missed:0,fastest:[null,null]}
}
export const questionOf=s=>s.deck[s.index%s.deck.length]
export function readyUp(s,seat,now){
  if(s.phase!=='ready'||![0,1].includes(seat))return
  s.ready[seat]=true
  if(s.ready.every(Boolean)){
    s.phase='countdown'
    s.deadline=now+2400
  }
}
function showQuestion(s,now){
  const q=questionOf(s)
  s.phase='play'
  s.started=now
  s.duration=q.kind==='trivia'?15000:10000
  s.deadline=now+s.duration
}
function resolve(s,seat,value,now){
  const q=questionOf(s),correct=value===q.answer
  const point=seat===null?null:correct?seat:1-seat
  const elapsed=now-s.started
  if(point!==null){
    s.scores[point]++
    if(correct)s.fastest[seat]=Math.min(s.fastest[seat]??Infinity,elapsed)
    if(s.scores[point]===s.goal)s.winner=point
  }
  s.missed=point===null?s.missed+1:0
  s.recaps.push({q,seat,value,point,correct,elapsed})
  s.phase='reveal'
  s.deadline=now+(q.kind==='trivia'?2200:1600)
}
export function choose(s,seat,value,now){
  if(s.phase!=='play'||![0,1].includes(seat)||![0,1,2,3].includes(value)||now<s.started)return false
  if(now>=s.deadline){resolve(s,null,null,s.deadline);return false}
  resolve(s,seat,value,now)
  return true
}
export function advanceDuel(s,now) {
  if(now<s.deadline)return
  if(s.phase==='countdown')showQuestion(s,now)
  else if(s.phase==='play')resolve(s,null,null,s.deadline)
  else if(s.phase==='reveal'){
    if(s.winner!==null)s.phase='finish'
    else{
      s.index++
      if(s.missed>=2){
        s.ready=[false,false];s.missed=0;s.phase='ready'
      }else showQuestion(s,now)
    }
  }
}
export function freeze(s,now){
  if(!['countdown','play','reveal'].includes(s.phase))return
  s.frozen={at:now,phase:s.phase}
  s.phase='pause'
}
export function resume(s,now){
  if(s.phase!=='pause')return
  const duration=now-s.frozen.at
  s.phase=s.frozen.phase
  s.deadline+=duration
  if(s.phase==='play')s.started+=duration
  delete s.frozen
}

