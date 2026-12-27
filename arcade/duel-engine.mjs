import { curatedDuelBank, duelCategories } from './duel-questions.mjs'

// Local deterministic generators shared by both offline and online duels.
function seeded(seed){let s=seed>>>0;return()=>{s+=0x6D2B79F5;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function shuffle(arr,rng){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function colorRounds(rng){
 const colors=[['Verde','#218759'],['Azul','#3864c0'],['Rojo','#c7364b'],['Morado','#8750a9']]
 let lastRule,streak=0
 return Array.from({length:30},()=>{
  const ink=Math.floor(rng()*4),word=(ink+1+Math.floor(rng()*3))%4,readWord=streak>=2?!lastRule:rng()<.5
  streak=readWord===lastRule?streak+1:1;lastRule=readWord
  return {kind:'stroop',readWord,prompt:readWord?'¿Qué palabra está escrita?':'¿De qué color es la tinta?',word:colors[word][0],ink:colors[ink][1],options:colors.map(c=>c[0]),answer:readWord?word:ink}
 })
}
export const duelThemes = {
  mix:'Surtido', numbers:'Cálculo', sequence:'Series', stroop:'Colores', trivia:'Trivia'
}
export const duelBanks = duelCategories
export const keys = ['QWAS','UIJK']
export const goals = [3,5,7]

export function shortQuestions(bank) {
  return bank.filter(q=>q.q?.length<=63 && q.o?.length===4 &&
    q.o.every(o=>o.length<=17) && new Set(q.o).size===4 && q.o[q.c])
}
export const signature=q=>[q.kind,q.prompt,q.word,q.ink].join('|')

// The reaction duel has its own easier deck, without altering the shared
// maths engine. Keep shuffled categories diverse and defer previous prompts.
function numberOptions(answer,rng){
  const nearby=shuffle(Array.from({length:11},(_,i)=>answer+i-5).filter(n=>n>=0&&n!==answer),rng).slice(0,3)
  return shuffle([answer,...nearby],rng).map(String)
}
function basicMath(rng){
  const out=[]
  const item=(kind,prompt,answer)=>{
    const options=numberOptions(answer,rng)
    return {kind,prompt,options,answer:options.indexOf(String(answer))}
  }
  for(let a=1;a<=10;a++)for(let b=1;b<=10;b++){
    if(a<=b)out.push(item('numbers',a+' + '+b,a+b))
    if(a>=b)out.push(item('numbers',a+' − '+b,a-b))
    if(a<=5&&b<=5&&a<=b)out.push(item('numbers',a+' × '+b,a*b))
  }
  return shuffle(out,rng)
}
function basicSequences(rng){
  const out=[]
  for(let start=1;start<=6;start++)for(const step of [1,2,5]){
    const seq=Array.from({length:4},(_,i)=>start+step*i)
    const value=start+step*4,options=numberOptions(value,rng)
    out.push({kind:'sequence',prompt:seq.join('  ·  ')+'  ·  ?',options,answer:options.indexOf(String(value))})
  }
  return shuffle(out,rng)
}
function triviaRounds(bank,rng){
  return shortQuestions(bank).map(q=>{
    const order=shuffle([0,1,2,3],rng)
    return {kind:'trivia',prompt:q.q,options:order.map(i=>q.o[i]),answer:order.indexOf(q.c),category:q.category||'trivia',easy:!!q.easy}
  })
}
function priority(queue,used){
  return queue.sort((a,b)=>Number(used.has(signature(a)))-Number(used.has(signature(b)))||Number(!!b.easy)-Number(!!a.easy))
}
function diverseTrivia(bank,rng,used){
  const byCategory=new Map()
  for(const q of triviaRounds(bank,rng)){
    if(!byCategory.has(q.category))byCategory.set(q.category,[])
    byCategory.get(q.category).push(q)
  }
  for(const [k,queue] of byCategory)byCategory.set(k,priority(shuffle(queue,rng),used))
  const result=[]
  for(const previously of [false,true]){
    while([...byCategory.values()].some(q=>q.length&&used.has(signature(q[0]))===previously)){
      const keys=shuffle([...byCategory.keys()],rng)
      if(result.at(-1)?.category===keys[0]&&keys.length>1)keys.push(keys.shift())
      for(const key of keys){
        const queue=byCategory.get(key)
        if(queue.length&&used.has(signature(queue[0]))===previously)result.push(queue.shift())
      }
    }
  }
  return result
}
export function deckFor(theme,bank,seed,previous=[]) {
  const rng=seeded(seed), used=new Set(previous.map(signature))
  const numbers=priority(basicMath(rng),used),sequence=priority(basicSequences(rng),used)
  const stroop=priority([...new Map(colorRounds(seeded(Math.floor(rng()*1e9))).map(q=>[signature(q),q])).values()],used)
  const trivia=()=>diverseTrivia(bank?.length?bank:curatedDuelBank(),rng,used)
  if(theme==='numbers')return numbers
  if(theme==='sequence')return sequence
  if(theme==='stroop')return stroop
  if(theme==='trivia')return trivia()
  // Four of every six questions are regular trivia, one is easy arithmetic,
  // and the last alternates color and sequence. Start every group with trivia.
  // In a short duel the four trivia prompts cover different categories.
  const regular=diverseTrivia(curatedDuelBank(),rng,used),deck=[]
  let alternate=0
  while(regular.length){
    const side=alternate++%2===0?stroop:sequence
    const other=side===stroop?sequence:stroop
    const first=regular.shift(),more=regular.splice(0,3)
    const n=numbers.shift(),s=side.shift()||other.shift()
    const block=[...more]
    if(n)block.push(n)
    if(s)block.push(s)
    // Put the two challenge slots apart; never open with a calculation.
    if(more.length===3&&n&&s){
      const order=rng()<.5?[n,s]:[s,n]
      deck.push(first,more[0],order[0],more[1],more[2],order[1])
    }else deck.push(first,...shuffle(block,rng))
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

