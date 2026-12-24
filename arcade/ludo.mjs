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
 room.deadline=g.seats[g.turn].cpu?now+(g.die?540:820):room.code==='SOLO'?0:now+25000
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
function roll(room,now){
 const g=room.ludo
 g.die=1+Math.floor(Math.random()*6);g.rolls++
 const s=g.seats[g.turn]
 if(!moves(g).length){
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
 const d=s.pieces[i]<0?0:s.pieces[i]+g.die
 const caught=victims(g,d)
 for(const [other,k] of caught)other.pieces[k]=-1
 s.captures+=caught.length;s.pieces[i]=d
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
   const rate=i=>{
     const d=s.pieces[i]===-1?0:s.pieces[i]+g.die
     return d===goal?500:victims(g,d).length*110+(d===0?45:d)+(safeSquares.includes(square(s,d))?15:0)
   }
   move(room,moves(g).sort((a,b)=>rate(b)-rate(a))[0],now)
 }
}
export function leftLudo(room,now){
 const g=room.ludo
 for(const s of g.seats)s.left=!room.players.some(p=>p.id===s.id)
 if(room.players.length===1)return finish(room,g.seats.find(s=>!s.left),'El resto del grupo se retiró.')
 if(room.players.length&&g.seats[g.turn].left)advance(room,now)
}
