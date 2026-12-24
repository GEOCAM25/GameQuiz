import {createMatch,addPlayer,nextRound,shuffle,seeded} from './engine.mjs'

const supported=['numbers','trivia','memory','words','stroop','sequence','reaction','balance']
export function missed(room){
  if(room?.code!=='SOLO'||room.phase!=='results')return []
  return room.rounds.filter((q,i)=>supported.includes(q.kind)&&!room.history[i]?.answers?.local?.correct)
}

// Create a new, independent practice match. Keep the original result intact
// and vary option positions so the player can't just repeat a button sequence.
export function practiceRoom(source,profile,seed,now){
  const rng=seeded(seed)
  const pending=missed(source)
  if(!pending.length)throw new Error('No hay retos pendientes.')
  const room=createMatch({code:'SOLO',seed,settings:{
    practice:true,mode:source.settings.mode,count:pending.length,study:true,
    time:source.settings.time,category:source.settings.category
  }})
  addPlayer(room,{...profile,id:'local'},now)
  room.rounds=shuffle(structuredClone(pending),rng).map((q,i)=>{
    q.id='practice-'+seed+'-'+i
    if(q.options){
      const correct=q.options[q.answer]
      q.options=shuffle(q.options,rng)
      q.answer=q.options.indexOf(correct)
    }
    if(q.tokens)q.tokens=shuffle(q.tokens,rng)
    if(q.waitMs)q.waitMs=1800+Math.floor(rng()*2600)
    return q
  })
  nextRound(room,now)
  return room
}
