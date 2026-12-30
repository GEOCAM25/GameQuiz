import {modernTriviaSettings} from './trivia-modern.mjs';
import {modernPartySettings} from './party-modern.mjs';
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
    time:source.settings.mode==='trivia'&&source.settings.triviaRules===2?Math.max(25,source.settings.time):source.settings.time,category:source.settings.category,...(source.settings.mode==='trivia'&&source.settings.triviaRules===2?modernTriviaSettings(source.settings):{}),...(source.settings.mode==='party'&&source.settings.partyRules===2?modernPartySettings(source.settings):{})
  }})
  addPlayer(room,{...profile,id:'local'},now)
  let previousStroop=null;
  room.rounds=shuffle(structuredClone(pending),rng).map((q,i)=>{
    if(q.stroopRules===2){q.switched=previousStroop!==null&&q.readWord!==previousStroop;previousStroop=q.readWord;}
    q.id='practice-'+seed+'-'+i
    if(q.partyRules===2){q.partyIndex=i;q.partyTotal=pending.length;q.partyRoundTime=Math.max(25,q.partyRoundTime);if(q.balanceRules===2)q.balanceTime=q.partyRoundTime;if(q.stroopRules===2)q.stroopTime=q.partyRoundTime;}
    if(q.options){
      const correct=q.options[q.answer]
      q.options=shuffle(q.options,rng)
      q.answer=q.options.indexOf(correct);if(q.balanceRules===2&&q.balanceChoices){const byLabel=new Map(q.balanceChoices.map(c=>[c.label,c]));q.balanceChoices=q.options.map(label=>byLabel.get(label));}
    }
    if(q.tokens)q.tokens=shuffle(q.tokens,rng)
    if(q.waitMs)q.waitMs=1800+Math.floor(rng()*2600)
    return q
  })
  nextRound(room,now)
  return room
}
