// Shared authoritative arcade football simulation. Coordinates: X across
// pitch, Z along the touchlines; blue attacks -Z and coral attacks +Z.
export const FOOTBALL_W=32, FOOTBALL_L=48, GOAL_W=8;
const HALF_W=FOOTBALL_W/2, HALF_L=FOOTBALL_L/2, STEP=50;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=v=>Number.isFinite(+v)?+v:0;
const vector=(x,z)=>{const n=Math.hypot(x,z);return n>1e-6?[x/n,z/n]:[0,0]};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const direction=t=>t===0?-1:1;
const botNames=['Zorro','Panda','Rana','Robot','Pudú','Tigre','Gato','Cóndor','Huemul','Dragón'];
const botLooks=['c0','c1','c3','c9','c36','c2','c18','c38','c37','c24'];
const formations={1:[[0,6]],2:[[-5,7],[5,16]],3:[[-7,7],[7,8],[0,18]],4:[[0,6],[-8,13],[8,13],[0,19]],5:[[-5,6],[5,6],[-8,13],[8,13],[0,20]]};
function spawn(team,slot,size){const [x,z]=formations[size][slot];return {x:team===0?x:-x,z:-direction(team)*z}}
export function footballTeams(players,requested=0){
 const eligible=players.filter(p=>p.connected!==false&&p.footballRole!=='watch');
 const size=clamp(requested>=1&&requested<=5?Math.floor(requested):Math.ceil(eligible.length/2),1,5);
 const playing=eligible.slice(0,size*2),seats=Array.from({length:size*2},(_,i)=>{
  const p=playing[i],team=i%2,slot=Math.floor(i/2),position=spawn(team,slot,size);
  return {id:p?.id||'fbot-'+i,name:p?.name||botNames[i],look:p?.look||{character:botLooks[i]},team,slot,bot:!p,...position,vx:0,vz:0,fx:0,fz:direction(team),cooldown:0,stamina:1}
 });
 return {size,seats,reserves:eligible.slice(size*2).map((p,i)=>({id:p.id,team:i%2})),observers:players.filter(p=>p.footballRole==='watch'||p.connected===false).map(p=>p.id)};
}
const stat=(team)=>({team,goals:0,assists:0,passes:0,tackles:0,played:true});
export function startFootball(room,now){
 const teams=footballTeams(room.players,+room.settings.footballSize||0);
 if(!teams.seats.some(s=>!s.bot))throw Error('Al menos una persona debe elegir jugar.');
 const duration=[90,180,300].includes(+room.settings.footballTime)?+room.settings.footballTime:180;
 const stats={};teams.seats.forEach(s=>{if(!s.bot)stats[s.id]=stat(s.team)});
 room.players.forEach(p=>{p.score=0;p.correct=0;p.streak=0;p.bestStreak=0});
 room.pause=null;room.history=[];room.answers={};room.rounds=[{id:room.code+'-football-'+now,kind:'football',prompt:'Fútbol 3D'}];room.index=0;room.startedAt=now+3000;room.deadline=0;
 room.football={...teams,duration,stats,score:[0,0],ball:{x:0,z:0,vx:0,vz:0,owner:null,last:null,assist:null,freeUntil:0},inputs:{},seq:0,simAt:now,playMs:0,half:1,kickoffTeam:0,phase:'kickoff',until:now+3000,event:{kind:'kickoff',seq:1,at:now},winner:null};
 room.phase='football';
}
function setEvent(g,kind,at,extra={}){g.event={kind,seq:(g.event?.seq||0)+1,at,...extra}}
function seatBy(g,id){return g.seats.find(p=>p.id===id)}
function person(room,id){return room.players.find(p=>p.id===id)}
function resetBall(g,now){g.ball={x:0,z:0,vx:0,vz:0,owner:null,last:null,assist:null,freeUntil:now+200};for(const s of g.seats){Object.assign(s,spawn(s.team,s.slot,g.size),{vx:0,vz:0,fx:0,fz:direction(s.team)});}for(const i of Object.values(g.inputs)){i.dx=i.dz=0;i.sprint=false;i.kick=null;}}
function giveKickoff(g,at){
 const team=g.kickoffTeam??0, taker=g.seats.filter(s=>s.team===team).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)||Number(a.bot)-Number(b.bot))[0];
 if(!taker)return;
 taker.x=0;taker.z=-direction(team)*1.15;taker.fx=0;taker.fz=direction(team);taker.vx=taker.vz=0;
 g.ball.owner=taker.id;g.ball.last=taker.id;g.ball.assist=null;g.ball.x=0;g.ball.z=-direction(team)*.17;g.ball.freeUntil=at+300;
}
function replaceRoomSeats(room,now,rotate=false){
 const g=room.football;if(!g)return;
 const startingReserves=new Set(g.reserves.map(r=>r.id)),rotated=new Set();
 for(const s of g.seats){
  const p=s.bot?null:person(room,s.id);
  const available=q=>startingReserves.has(q.id)&&person(room,q.id)?.connected!==false&&person(room,q.id)&&person(room,q.id).footballRole!=='watch';
  const replacement=g.reserves.find(q=>q.team===s.team&&available(q))||g.reserves.find(q=>!g.stats[q.id]&&available(q));
  if(p&&p.connected!==false&&!rotate)continue;
  if(p&&p.connected!==false&&(!replacement||rotated.has(s.team)||s.slot>=Math.ceil(g.size/2)))continue;
  if(s.bot&&!replacement)continue;
  const old=s.id,previous=person(room,old);
  if(replacement){
   const next=person(room,replacement.id);g.reserves=g.reserves.filter(x=>x.id!==next.id);if(rotate)rotated.add(s.team);
   if(previous&&previous.footballRole!=='watch'&&!g.reserves.some(x=>x.id===old))g.reserves.push({id:old,team:s.team});
   Object.assign(s,{id:next.id,name:next.name,look:next.look,bot:false,cooldown:now+300});g.stats[next.id]??=stat(s.team);g.stats[next.id].team=s.team;
   if(g.phase==='playing')setEvent(g,'sub',now,{in:next.name,out:previous?.name||'Bot',team:s.team});
  }else if(!s.bot){
   if(previous&&previous.footballRole!=='watch'&&!g.reserves.some(x=>x.id===old))g.reserves.push({id:old,team:s.team});
   Object.assign(s,{id:'fbot-'+(s.slot*2+s.team),name:botNames[s.slot*2+s.team],look:{character:botLooks[s.slot*2+s.team]},bot:true,cooldown:now+300});
  }
  delete g.inputs[old];if(g.ball.owner===old){g.ball.owner=null;g.ball.freeUntil=now+250;}
 }
 g.reserves=g.reserves.filter(r=>person(room,r.id)&&!seatBy(g,r.id));
}
export function footballRole(room,p,a){
 if(room.phase!=='lobby'||room.settings.mode!=='football')throw Error('Elige tu rol antes de comenzar.');
 if(!['play','watch'].includes(a.role))throw Error('Rol inválido.');
 p.footballRole=a.role;
}
function finish(room,now){
 const g=room.football;g.phase='finished';g.winner=g.score[0]===g.score[1]?null:g.score[0]>g.score[1]?0:1;g.seq++;
 for(const p of room.players){const s=g.stats[p.id];if(!s)continue;p.score=s.goals*200+s.assists*100+(g.winner===null?100:g.winner===s.team?300:0);p.correct=s.goals;}
 room.phase='results';room.deadline=0;room.history=[{id:room.rounds[0].id,kind:'football',prompt:'Fútbol 3D',answer:g.score.join(' - '),explanation:'Resultado final',answers:{}}];setEvent(g,'end',now);
}
function kick(room,s,kind,now){
 const g=room.football,b=g.ball;
 if(now<s.cooldown)return;
 if(kind==='tackle'){
  if(b.owner===s.id)return;
  const opponent=seatBy(g,b.owner);
  if(opponent&&opponent.team!==s.team&&distance(s,opponent)<2.1){
   b.owner=s.id;b.last=s.id;b.assist=null;s.cooldown=now+550;
   if(g.stats[s.id])g.stats[s.id].tackles++;setEvent(g,'tackle',now,{player:s.name,team:s.team});
  }
  return;
 }
 if(b.owner!==s.id&&distance(s,b)>1.85)return;
 if(now<b.freeUntil&&b.owner!==s.id)return;
 let dx=s.fx,dz=s.fz,power=kind==='shoot'?22:13;
 if(kind==='pass'){
  const allies=g.seats.filter(q=>q.team===s.team&&q.id!==s.id).sort((a,c)=>{
   const ca=(a.x-s.x)*s.fx+(a.z-s.z)*s.fz,cc=(c.x-s.x)*s.fx+(c.z-s.z)*s.fz;
   return (distance(s,a)-ca*.4)-(distance(s,c)-cc*.4);
  });
  const target=allies[0];if(target){[dx,dz]=vector(target.x-s.x,target.z-s.z);power=clamp(distance(s,target)*1.45,10,19);}
 }else {
  // A modest goal assist favors a shot facing the rival net. Moving side
  // to side can still create angled passes or bank shots.
  const [gx,gz]=vector(-s.x*.6,direction(s.team)*HALF_L-s.z);
  if(dz*direction(s.team)>-.25)[dx,dz]=vector(dx*.28+gx*.72,dz*.28+gz*.72);
 }
 if(Math.hypot(dx,dz)<.1){dx=0;dz=direction(s.team);}
 b.assist=kind==='pass'?s.id:b.assist;b.owner=null;b.last=s.id;b.x=s.x+dx*1.3;b.z=s.z+dz*1.3;b.vx=dx*power;b.vz=dz*power;b.freeUntil=now+300;s.cooldown=now+550;
 if(kind==='pass'&&g.stats[s.id])g.stats[s.id].passes++;
 setEvent(g,kind,now,{player:s.name,team:s.team});
}
function botInput(g,s,at){
 const b=g.ball,own=seatBy(g,b.owner),home=spawn(s.team,s.slot,g.size),goal=direction(s.team)*HALF_L;
 if(own?.id===s.id){
  if(Math.abs(goal-s.z)<12&&Math.abs(s.x)<9&&s.cooldown<=at){const [dx,dz]=vector(-s.x,goal-s.z);return {dx,dz,kick:'shoot'};}
  let x=clamp(-s.x*.32,-6,6),z=goal-s.z;const nearest=g.seats.filter(o=>o.team!==s.team).sort((a,b)=>distance(s,a)-distance(s,b))[0];
  if(nearest&&distance(s,nearest)<3)x+=(nearest.x>s.x?-1:1)*4;
  const [dx,dz]=vector(x,z);return {dx,dz,sprint:true};
 }
 const target=own||b,nearest=g.seats.filter(q=>q.team===s.team&&q.id!==own?.id).sort((a,c)=>distance(a,target)-distance(c,target))[0];
 let x=home.x,z=home.z+clamp(b.z*.38,-8,8);
 if(nearest===s){x=target.x;z=target.z;if(own&&own.team!==s.team&&distance(s,own)<1.8&&s.cooldown<=at)return {dx:0,dz:0,kick:'tackle'};}
 else if(own?.team===s.team){x=clamp(home.x+own.x*.2,-12,12);z=clamp(own.z+direction(s.team)*(s.slot%2?4:-4),-21,21)}
 const [dx,dz]=vector(x-s.x,z-s.z);return distance(s,{x,z})<.6?{dx:0,dz:0}:{dx,dz,sprint:nearest===s};
}
function frame(room,at){
 const g=room.football,dt=STEP/1000;
 if(g.phase!=='playing'){
  if(at<g.until)return;
  if(g.phase==='halftime'){g.half=2;g.kickoffTeam=1;replaceRoomSeats(room,at,true);}
  if(g.phase==='finished')return;
  giveKickoff(g,at);g.phase='playing';setEvent(g,'play',at,{team:g.kickoffTeam??0});
 }
 if(g.playMs>=g.duration*1000){finish(room,at);return}
 if(g.half===1&&g.playMs>=g.duration*500){g.phase='halftime';g.until=at+4000;resetBall(g,at);setEvent(g,'half',at);return}
 g.playMs+=STEP;
 const b=g.ball;
 for(const s of g.seats){
  let inp=s.bot?botInput(g,s,at):g.inputs[s.id];
  if(!s.bot&&(!inp||at-inp.at>1700))inp={dx:0,dz:0};
  const [dx,dz]=vector(num(inp.dx),num(inp.dz)),mag=clamp(Math.hypot(num(inp.dx),num(inp.dz)),0,1);
  const sprint=!!inp.sprint&&s.stamina>.12&&mag>.1,speed=(b.owner===s.id?5.5:6.3)*(sprint?1.35:1);
  s.stamina=clamp(s.stamina+(sprint?-.23:.17)*dt,0,1);
  s.vx+=(dx*mag*speed-s.vx)*.42;s.vz+=(dz*mag*speed-s.vz)*.42;
  if(mag>.12){s.fx=dx;s.fz=dz}
  s.x=clamp(s.x+s.vx*dt,-HALF_W+.7,HALF_W-.7);s.z=clamp(s.z+s.vz*dt,-HALF_L+.7,HALF_L-.7);
  if(inp.kick){kick(room,s,inp.kick,at);if(!s.bot&&g.inputs[s.id])g.inputs[s.id].kick=null}
 }
 // Soft body contact keeps each player readable and prevents stacking.
 for(let i=0;i<g.seats.length;i++)for(let j=i+1;j<g.seats.length;j++){
  const a=g.seats[i],c=g.seats[j],d=distance(a,c);
  if(d<1.35){const [x,z]=d>.001?vector(a.x-c.x,a.z-c.z):[1,0],k=(1.35-d)/2;a.x=clamp(a.x+x*k,-HALF_W+.6,HALF_W-.6);a.z=clamp(a.z+z*k,-HALF_L+.6,HALF_L-.6);c.x=clamp(c.x-x*k,-HALF_W+.6,HALF_W-.6);c.z=clamp(c.z-z*k,-HALF_L+.6,HALF_L-.6);}
 }
 const owner=seatBy(g,b.owner);
 if(owner){b.x=owner.x+owner.fx*.98;b.z=owner.z+owner.fz*.98;b.vx=owner.vx;b.vz=owner.vz;}
 else{
  b.x+=b.vx*dt;b.z+=b.vz*dt;b.vx*=.982;b.vz*=.982;
  if(Math.abs(b.x)>HALF_W-.35){b.x=clamp(b.x,-HALF_W+.35,HALF_W-.35);b.vx*=-.72}
  if(at>=b.freeUntil){const close=g.seats.filter(s=>distance(s,b)<1.25).sort((a,c)=>distance(a,b)-distance(c,b))[0];if(close){if(b.last&&seatBy(g,b.last)?.team!==close.team)b.assist=null;b.owner=close.id;b.last=close.id;}}
 }
 if(Math.abs(b.z)>=HALF_L){
  if(Math.abs(b.x)<=GOAL_W/2){
   const team=b.z<0?0:1,last=seatBy(g,b.last),assist=seatBy(g,b.assist);
   g.score[team]++;
   if(last?.team===team&&g.stats[last.id])g.stats[last.id].goals++;
   if(assist?.team===team&&assist.id!==last?.id&&g.stats[assist.id])g.stats[assist.id].assists++;
   setEvent(g,'goal',at,{team,scorer:last?.team===team?last.name:null});
   g.kickoffTeam=1-team;g.phase='goal';g.until=at+2600;resetBall(g,at);return;
  }
  b.z=clamp(b.z,-HALF_L+.35,HALF_L-.35);b.vz*=-.72;b.owner=null;b.freeUntil=at+180;
 }
}
export function tickFootball(room,now){
 const g=room.football;if(!g||room.phase!=='football'||now-g.simAt<(room.code==='SOLO'?100:150))return;
 const target=Math.min(now,g.simAt+120000);
 // Advance neutral physics in fixed steps regardless of request frequency.
 replaceRoomSeats(room,now);let steps=0;
 while(g.simAt+STEP<=target&&room.phase==='football'&&steps++<2400){g.simAt+=STEP;frame(room,g.simAt)}
 g.seq++;
}
export function footballAction(room,p,a,now){
 const g=room.football;if(room.phase!=='football'||!g||a.matchId!==room.rounds[0]?.id)throw Error('La partida ya terminó.');
 if(!seatBy(g,p.id)||g.observers.includes(p.id))throw Error('Estás mirando la partida.');
 if(!Number.isSafeInteger(a.inputSeq)||a.inputSeq<0||a.inputSeq>1e9)throw Error('Control inválido.');
 const old=g.inputs[p.id];if(old&&a.inputSeq<=old.seq)return;
 if(!['pass','shoot','tackle',null,undefined].includes(a.kick))throw Error('Acción inválida.');
 const dx=clamp(num(a.dx),-1,1),dz=clamp(num(a.dz),-1,1);
 g.inputs[p.id]={dx,dz,sprint:!!a.sprint,kick:a.kick||(old&&now-old.at<=1700?old.kick:null)||null,seq:a.inputSeq,at:now};g.seq++;
}
export function footballLeft(room,now){if(room.football&&room.phase==='football'){replaceRoomSeats(room,now);room.football.seq++}}
export function footballPublic(room,id){
 const g=room.football;if(!g)return null;
 const seat=seatBy(g,id),reserve=g.reserves.find(q=>q.id===id);
 return {size:g.size,seats:g.seats.map(({cooldown,...s})=>s),reserves:g.reserves.map(q=>({...q,name:person(room,q.id)?.name||'Suplente'})),observers:room.players.filter(p=>!seatBy(g,p.id)&&!g.reserves.some(r=>r.id===p.id)).map(p=>({id:p.id,name:p.name})),duration:g.duration,playMs:g.playMs,phase:g.phase,until:g.until,half:g.half,seq:g.seq,score:g.score,ball:g.ball,event:g.event,winner:g.winner,role:seat?'player':reserve?'reserve':'watch',team:seat?.team??reserve?.team??null,stats:g.stats[id]||null,matchId:room.rounds[0]?.id,inputSeq:g.inputs[id]?.seq??-1};
}
