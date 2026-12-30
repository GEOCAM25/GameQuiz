import {LUDO_RULES,LUDO_VARIANTS,ludoSettings,ludoTarget,ludoSeatStats,ludoParticipated,ludoUniform,ludoCPU} from './ludo-modern.mjs'
// Progress is relative to a player's start. Only cells 0..50 are shared.
export const goal=56
export const safeSquares=[0,8,13,21,26,34,39,47]
export function square(seat,d){return d>=0&&d<=50?(seat.color*13+d)%52:-1}
export function moves(g){
 const active=g.seats[g.turn]
 return active.pieces.flatMap((d,i)=>g.die&&(d<0?g.die===6:d+g.die<=goal)&&!blockedMove(g,d,g.die)?[i]:[])
}
// Blockades are an optional house rule: a rival pair on a non-star shared square cannot be passed or captured.
export function blockedMove(g,from,die){
 if(g.rules!==LUDO_RULES||!g.blockades||from<0)return false
 const seat=g.seats[g.turn];
 for(let d=from+1;d<=Math.min(50,from+die);d++){const dest=square(seat,d);if(safeSquares.includes(dest))continue
  if(g.seats.some((p,i)=>i!==g.turn&&!p.left&&p.pieces.filter(at=>square(p,at)===dest).length>=2))return true
 }
 return false
}
function noteEvent(g,event){
 if(g.rules!==LUDO_RULES)return
 g.eventId=(g.eventId||0)+1;g.events.push({id:g.eventId,...event});if(g.events.length>18)g.events.shift()
}
function schedule(room,now){
 const g=room.ludo
 g.seq++
 room.deadline=g.seats[g.turn].cpu?now+(g.die?630:1150):room.code==='SOLO'?0:now+(g.rules===LUDO_RULES?g.seconds*1000:25000)
}
export function startLudo(room,now){
 const modern=room.settings.ludoRules===LUDO_RULES,cfg=modern?ludoSettings(room.settings):null,format=modern?LUDO_VARIANTS[cfg.variant]:null,quick=modern?cfg.variant==='quick':room.settings.variant!=='classic'
 const seats=room.players.map((p,i)=>({id:p.id,name:p.name,color:room.players.length===2?i*2:i,
   cpu:room.code==='SOLO'&&i>0&&!room.settings.pass, pieces:modern?Array.from({length:format.pieces},(_,j)=>j<format.start?0:-1):quick?[0,-1]:[-1,-1,-1,-1],captures:0,...(modern?{stats:ludoSeatStats(),sixChain:0}: {})}))
 room.ludo={seats,turn:modern&&cfg.randomStart?ludoUniform(seats.length)-1:0,quick,die:0,last:0,rolls:0,seq:0,winner:null,note:quick?'Lleva una ficha al centro para ganar.':modern&&cfg.variant==='duo'?'Lleva dos fichas al centro para ganar.':'Saca tus fichas con un seis.',...(modern?{...cfg,events:[],eventId:0,target:format.target,reason:null,ended:false}: {})}
 room.phase='ludo';room.startedAt=now;schedule(room,now)
}
function finish(room,seat,reason,forfeit=false){
 const g=room.ludo
 const modern=g.rules===LUDO_RULES,validWinner=seat&&(!modern||(seat.cpu||ludoParticipated(seat))&&(!forfeit||seat.stats.humanRolls>=3&&g.seats.some(s=>s!==seat&&s.stats?.humanRolls>=2)));
 g.winner=validWinner?seat.id:null;room.phase='results';room.deadline=0;room.pause=null
 if(modern){g.ended=true;g.reason=validWinner?(forfeit?'forfeit':'goal'):'no-contest';noteEvent(g,{kind:'finish',winner:g.winner,reason:g.reason})}
 for(const p of room.players){
   const s=g.seats.find(x=>x.id===p.id)
   const won=validWinner&&s===seat,home=s.pieces.filter(x=>x===goal).length
   p.score=modern&&(!validWinner||!s.cpu&&!ludoParticipated(s))?0:(won?1500:0)+s.pieces.reduce((a,d)=>a+Math.max(0,d)*3,0)+Math.min(200,s.captures*40)
   p.correct=p.bestStreak=p.streak=Number(won)
   room.answers[p.id]={playerId:p.id,points:p.score,correct:won,value:home+' en meta · '+s.captures+' capturas'}
 }
 room.history=[{id:room.rounds[0].id,kind:'ludo',prompt:'Ludo · '+g.rolls+' tiradas',answer:validWinner?'Ganó '+seat.name:'Mesa terminada sin ganador',explanation:reason,answers:structuredClone(room.answers)}]
}
function advance(room,now,bonus=false){
 const g=room.ludo
 g.last=g.die;g.die=0
 if(!bonus&&g.rules===LUDO_RULES)g.seats[g.turn].sixChain=0;
 if(!bonus)do{g.turn=(g.turn+1)%g.seats.length}while(g.seats[g.turn].left)
 schedule(room,now)
}
function victims(g,d){
 const dest=square(g.seats[g.turn],d)
 if(dest<0||safeSquares.includes(dest))return []
 return g.seats.flatMap((other,i)=>i===g.turn||other.left?[]:other.pieces.flatMap((at,k)=>square(other,at)===dest?[[other,k]]:[]))
}
// Approximate capture probability from distinct dice values, with actual blockades and safe cells.
export function ludoCaptureRisk(g,piece,to){
 const seat=g.seats[g.turn],dest=square(seat,to);if(dest<0||safeSquares.includes(dest))return 0;
 const own=seat.pieces.slice();own[piece]=to;
 if(g.blockades&&own.filter(d=>square(seat,d)===dest).length>=2)return 0;
 const hypothetical=g.seats.map((s,i)=>i===g.turn?{...s,pieces:own}:{...s,pieces:s.pieces.map(d=>!s.left&&square(s,d)===dest?-1:d)})
 let safe=1
 for(const [i,s] of hypothetical.entries()){
  if(i===g.turn||s.left)continue;const dieFaces=new Set();
  for(const from of s.pieces){if(from<0||from>=50)continue;for(let die=1;die<=6&&from+die<=50;die++)if(square(s,from+die)===dest&&!blockedMove({...g,seats:hypothetical,turn:i},from,die))dieFaces.add(die)}
  safe*=1-dieFaces.size/6;
 }
 return 1-safe;
}
// Preview and CPU use the same legal destinations. Never mutate a snapshot.
export function rankMoves(g){
 const s=g.seats[g.turn]
 function threats(pos){
   if(pos<0||safeSquares.includes(pos))return 0
   let n=0
   for(const other of g.seats){
     if(other===s||other.left)continue
     for(const v of other.pieces){
       const gap=(pos-square(other,v)+52)%52
       if(v>=0&&gap>0&&gap<=6&&v+gap<=50)n++
     }
   }
   return n
 }
 return moves(g).map(piece=>{
   const from=s.pieces[piece],to=from<0?0:from+g.die
   const target=square(s,to),safe=target<0||safeSquares.includes(target)
   const caught=victims(g,to).length
   const danger=threats(target),escape=threats(square(s,from))-danger
   const risk=g.rules===LUDO_RULES?ludoCaptureRisk(g,piece,to):0;
   let score=to===goal?500:caught*110+escape*23+(to===0?g.quick?18:48:to)+(safeSquares.includes(target)?15:0)
   if(g.rules===LUDO_RULES&&g.difficulty==='hard'){const stack=g.blockades&&target>=0&&!safeSquares.includes(target)&&s.pieces.some((v,j)=>j!==piece&&square(s,v)===target);score+=caught*34-Math.round(risk*135)-danger*9+(stack?55:0)+(from<0?21:0)+(safe?12:0)}
   const label=to===goal?'Meta':caught?'Captura':from<0?'Salir':safe?'A salvo':'+'+g.die
   return {piece,from,to,score,label,caught,danger,safe,...(g.rules===LUDO_RULES?{risk:Math.round(risk*100)}:{})}
 }).sort((a,b)=>b.score-a.score||a.piece-b.piece)
}
function chooseCPU(g){const r=rankMoves(g);if(g.rules===LUDO_RULES&&g.difficulty==='easy'&&r.length>1)return r[ludoUniform(r.length)-1].piece;return r[0]?.piece}
function roll(room,now,source='human'){
 const g=room.ludo
 const modern=g.rules===LUDO_RULES;g.die=modern?ludoUniform():1+Math.floor(Math.random()*6);g.rolls++;
 const s=g.seats[g.turn]
 if(modern){s.stats[source==='human'?'humanRolls':source==='cpu'?'cpuRolls':'autoRolls']++;s.sixChain=g.die===6?s.sixChain+1:0;s.stats.sixes+=Number(g.die===6);noteEvent(g,{kind:'roll',playerId:s.id,color:s.color,die:g.die,source});if(g.threeSixes&&s.sixChain>=3){g.note=s.name+' sacó tres seises · pasa el turno.';noteEvent(g,{kind:'three-sixes',playerId:s.id,color:s.color});advance(room,now);return}}

 const legal=moves(g)
 // Pawns on the same square (including home) have the same outcome.
 if(legal.length&&legal.every(i=>s.pieces[i]===s.pieces[legal[0]])){
   move(room,legal[0],now,source)
 }else if(!legal.length){
   g.note=s.name+' sacó '+g.die+' y no puede mover.'+(modern&&g.die===6?' · Repite por el seis.':'')+(modern&&source==='timeout'?' · Tirada automática.':'')
   if(modern){if(g.blockades&&s.pieces.some(d=>d>=0&&d+g.die<=goal&&blockedMove(g,d,g.die)))s.stats.blocked++;noteEvent(g,{kind:'blocked',playerId:s.id,color:s.color,die:g.die,source})}
   advance(room,now,modern&&g.die===6)
 }else{
   g.note='Elige una ficha iluminada.'
   schedule(room,now)
 }
}
function move(room,i,now,source='human'){
 const g=room.ludo,s=g.seats[g.turn]
 if(!moves(g).includes(i))throw Error('Esa ficha no puede avanzar.')
 const from=s.pieces[i],leaving=from<0,die=g.die;
 const d=leaving?0:from+die
 const caught=victims(g,d)
 for(const [other,k] of caught){other.pieces[k]=-1;if(g.rules===LUDO_RULES)other.stats.captured++}
 s.captures+=caught.length;s.pieces[i]=d
 if(caught.length||leaving){
   // Monotonic within a match; clients can deduplicate feedback through
   // polling or a repeated snapshot and never replay it when joining.
   g.event={id:g.seq,kind:caught.length?'capture':'exit',playerId:s.id,color:s.color,victims:caught.map(([other])=>other.id)}
 }
 const bonus=g.die===6||caught.length>0
 if(g.rules===LUDO_RULES){const st=s.stats;st[source==='human'?'humanMoves':source==='cpu'?'cpuMoves':'autoMoves']++;st.exits+=Number(leaving);st.goals+=Number(d===goal);st.captures+=caught.length;st.distance+=leaving?0:die;st.bonuses+=Number(bonus);noteEvent(g,{kind:caught.length?'capture':d===goal?'goal':leaving?'exit':'move',playerId:s.id,color:s.color,piece:i,from,to:d,die,victims:caught.map(([p,k])=>({id:p.id,color:p.color,piece:k})),bonus,source})}
 g.note=s.name+(caught.length?' capturó a '+caught[0][0].name:d===goal?' llegó al centro':d===0?' salió de casa':' avanzó '+g.die)+(bonus?' · ¡Repite!':'.')+(g.rules===LUDO_RULES&&source==='timeout'?' · Movimiento automático.':'')
 if(d===goal&&(g.rules===LUDO_RULES?s.pieces.filter(x=>x===goal).length>=ludoTarget(g):g.quick||s.pieces.every(x=>x===goal))){
   finish(room,s,g.rules===LUDO_RULES?'Llegó a '+ludoTarget(g)+' meta'+(ludoTarget(g)===1?'':'s')+' con tiradas exactas.':g.quick?'La primera ficha llegó con la tirada exacta.':'Las cuatro fichas llegaron al centro.');return
 }
 advance(room,now,bonus)
}
export function ludoAction(room,p,a,now){
 if(room.phase!=='ludo'||room.settings.mode!=='ludo')throw Error('El tablero está cerrado.')
 const g=room.ludo,s=g.seats[g.turn]
 if(g.rules===LUDO_RULES&&room.pause)throw Error('La mesa está pausada.');
 if(s.cpu||s.id!==p.id||a.seq!==g.seq||a.roundId!==room.rounds[0].id)throw Error('Espera tu turno.')
 if(a.kind==='roll'&&!g.die)return roll(room,now)
 if(a.kind==='move'&&g.die)return move(room,a.piece,now)
 throw Error('Revisa tu tirada.')
}
export function tickLudo(room,now){
 if(!room.deadline||now<room.deadline)return
 const g=room.ludo,s=g.seats[g.turn]
 if(!g.die)roll(room,now,g.rules===LUDO_RULES?(s.cpu?'cpu':'timeout'):'human')
 else{
   const piece=g.rules===LUDO_RULES?(s.cpu?chooseCPU(g):rankMoves(g)[0]?.piece):rankMoves(g)[0]?.piece;if(piece==null){advance(room,now);return}
   move(room,piece,now,g.rules===LUDO_RULES?(s.cpu?'cpu':'timeout'):'human')
 }
}
export function leftLudo(room,now){
 const g=room.ludo
 for(const s of g.seats)s.left=!room.players.some(p=>p.id===s.id)
 if(room.players.length===1)return finish(room,g.seats.find(s=>!s.left),'El resto del grupo se retiró.',true)
 if(room.players.length&&g.seats[g.turn].left)advance(room,now)
}
