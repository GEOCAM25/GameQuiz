// Progress is relative to a player's start. Only cells 0..50 are shared.
export const goal=56
export const safeSquares=[0,8,13,21,26,34,39,47]
export function square(seat,d){return d>=0&&d<=50?(seat.color*13+d)%52:-1}
export function moves(g){
 const active=g.seats[g.turn]
 return active.pieces.flatMap((d,i)=>g.die&&(d<0?g.die===6:d+g.die<=goal)?[i]:[])
}
function schedule(room,now){
 const g=room.ludo
 g.seq++
 room.deadline=g.seats[g.turn].cpu?now+(g.die?630:1150):room.code==='SOLO'?0:now+25000
}
export function startLudo(room,now){
 const quick=room.settings.variant!=='classic'
 const seats=room.players.map((p,i)=>({id:p.id,name:p.name,color:room.players.length===2?i*2:i,
   cpu:room.code==='SOLO'&&i>0&&!room.settings.pass, pieces:quick?[0,-1]:[-1,-1,-1,-1],captures:0}))
 room.ludo={seats,turn:0,quick,die:0,last:0,rolls:0,seq:0,winner:null,note:quick?'Lleva una ficha al centro para ganar.':'Saca tus fichas con un seis.'}
 room.phase='ludo';room.startedAt=now;schedule(room,now)
}
function finish(room,seat,reason){
 const g=room.ludo
 g.winner=seat.id;room.phase='results';room.deadline=0
 for(const p of room.players){
   const s=g.seats.find(x=>x.id===p.id)
   const won=s===seat,home=s.pieces.filter(x=>x===goal).length
   p.score=(won?1500:0)+s.pieces.reduce((a,d)=>a+Math.max(0,d)*3,0)+Math.min(200,s.captures*40)
   p.correct=p.bestStreak=p.streak=Number(won)
   room.answers[p.id]={playerId:p.id,points:p.score,correct:won,value:home+' en meta · '+s.captures+' capturas'}
 }
 room.history=[{id:room.rounds[0].id,kind:'ludo',prompt:'Ludo · '+g.rolls+' tiradas',answer:'Ganó '+seat.name,explanation:reason,answers:structuredClone(room.answers)}]
}
function advance(room,now,bonus=false){
 const g=room.ludo
 g.last=g.die;g.die=0
 if(!bonus)do{g.turn=(g.turn+1)%g.seats.length}while(g.seats[g.turn].left)
 schedule(room,now)
}
function victims(g,d){
 const dest=square(g.seats[g.turn],d)
 if(dest<0||safeSquares.includes(dest))return []
 return g.seats.flatMap((other,i)=>i===g.turn||other.left?[]:other.pieces.flatMap((at,k)=>square(other,at)===dest?[[other,k]]:[]))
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
   const score=to===goal?500:caught*110+escape*23+(to===0?g.quick?18:48:to)+(safeSquares.includes(target)?15:0)
   const label=to===goal?'Meta':caught?'Captura':from<0?'Salir':safe?'A salvo':'+'+g.die
   return {piece,from,to,score,label,caught,danger,safe}
 }).sort((a,b)=>b.score-a.score||a.piece-b.piece)
}
function roll(room,now){
 const g=room.ludo
 g.die=1+Math.floor(Math.random()*6);g.rolls++
 const s=g.seats[g.turn]
 const legal=moves(g)
 // Pawns on the same square (including home) have the same outcome.
 if(legal.length&&legal.every(i=>s.pieces[i]===s.pieces[legal[0]])){
   move(room,legal[0],now)
 }else if(!legal.length){
   g.note=s.name+' sacó '+g.die+' y no puede mover.'
   advance(room,now)
 }else{
   g.note='Elige una ficha iluminada.'
   schedule(room,now)
 }
}
function move(room,i,now){
 const g=room.ludo,s=g.seats[g.turn]
 if(!moves(g).includes(i))throw Error('Esa ficha no puede avanzar.')
 const leaving=s.pieces[i]<0
 const d=leaving?0:s.pieces[i]+g.die
 const caught=victims(g,d)
 for(const [other,k] of caught)other.pieces[k]=-1
 s.captures+=caught.length;s.pieces[i]=d
 if(caught.length||leaving){
   // Monotonic within a match; clients can deduplicate feedback through
   // polling or a repeated snapshot and never replay it when joining.
   g.event={id:g.seq,kind:caught.length?'capture':'exit',playerId:s.id,color:s.color,victims:caught.map(([other])=>other.id)}
 }
 const bonus=g.die===6||caught.length>0
 g.note=s.name+(caught.length?' capturó a '+caught[0][0].name:d===goal?' llegó al centro':d===0?' salió de casa':' avanzó '+g.die)+(bonus?' · ¡Repite!':'.')
 if(d===goal&&(g.quick||s.pieces.every(x=>x===goal))){
   finish(room,s,g.quick?'La primera ficha llegó con la tirada exacta.':'Las cuatro fichas llegaron al centro.');return
 }
 advance(room,now,bonus)
}
export function ludoAction(room,p,a,now){
 if(room.phase!=='ludo'||room.settings.mode!=='ludo')throw Error('El tablero está cerrado.')
 const g=room.ludo,s=g.seats[g.turn]
 if(s.cpu||s.id!==p.id||a.seq!==g.seq||a.roundId!==room.rounds[0].id)throw Error('Espera tu turno.')
 if(a.kind==='roll'&&!g.die)return roll(room,now)
 if(a.kind==='move'&&g.die)return move(room,a.piece,now)
 throw Error('Revisa tu tirada.')
}
export function tickLudo(room,now){
 if(!room.deadline||now<room.deadline)return
 const g=room.ludo,s=g.seats[g.turn]
 if(!g.die)roll(room,now)
 else{
   move(room,rankMoves(g)[0].piece,now)
 }
}
export function leftLudo(room,now){
 const g=room.ludo
 for(const s of g.seats)s.left=!room.players.some(p=>p.id===s.id)
 if(room.players.length===1)return finish(room,g.seats.find(s=>!s.left),'El resto del grupo se retiró.')
 if(room.players.length&&g.seats[g.turn].left)advance(room,now)
}
