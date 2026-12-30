import {footballParticipated} from './football-progress.mjs'
import {FOOTBALL_RULES,FOOTBALL_CPU,footballArena,footballDifficulty,footballTeamPreference,footballPassTarget} from './football-modern.mjs'
// Shared authoritative arcade football simulation. Coordinates: X across
// pitch, Z along the touchlines; blue attacks -Z and coral attacks +Z.
export const FOOTBALL_W=32;
export const FOOTBALL_L=48;
export const GOAL_W=8;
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
 const playing=eligible.slice(0,size*2),assigned=[[],[]],pending=[];
 // Respect chosen teams before filling the remaining slots automatically.
 for(const p of playing){const preferred=footballTeamPreference(p.footballTeam);if(preferred!==null&&assigned[preferred].length<size)assigned[preferred].push(p);else pending.push(p);}
 for(const p of pending){let team=assigned[0].length<=assigned[1].length?0:1;if(assigned[team].length>=size)team=1-team;assigned[team].push(p);}
 // Keep stable player order within each team for predictable spawn positions.
 for(const list of assigned)list.sort((a,b)=>playing.indexOf(a)-playing.indexOf(b));
 const seats=Array.from({length:size*2},(_,i)=>{
  const team=i%2,slot=Math.floor(i/2),p=assigned[team][slot],position=spawn(team,slot,size);
  return {id:p?.id||'fbot-'+i,name:p?.name||botNames[i],look:p?.look||{character:botLooks[i]},team,slot,bot:!p,...position,vx:0,vz:0,fx:0,fz:direction(team),cooldown:0,stamina:1}
 });
 return {size,seats,reserves:eligible.slice(size*2).map((p,i)=>({id:p.id,team:footballTeamPreference(p.footballTeam)??i%2})),observers:players.filter(p=>p.footballRole==='watch'||p.connected===false).map(p=>p.id)};
}
const stat=(team)=>({team,goals:0,assists:0,passes:0,tackles:0,shots:0,passesCompleted:0,saves:0,possessionMs:0,playMs:0,sprintMs:0,distance:0,played:true});
const ballState=()=>({x:0,y:.62,z:0,vx:0,vy:0,vz:0,owner:null,last:null,assist:null,assistAt:0,passFrom:null,shotBy:null,shotAt:0,tackleLockUntil:0,freeUntil:0});
export function startFootball(room,now){
 const teams=footballTeams(room.players,+room.settings.footballSize||0);
 if(!teams.seats.some(s=>!s.bot))throw Error('Al menos una persona debe elegir jugar.');
 const duration=[90,180,300].includes(+room.settings.footballTime)?+room.settings.footballTime:180;
 const stats={};teams.seats.forEach(s=>{if(!s.bot)stats[s.id]=stat(s.team)});
 room.players.forEach(p=>{p.score=0;p.correct=0;p.streak=0;p.bestStreak=0});
 room.pause=null;room.history=[];room.answers={};room.rounds=[{id:room.code+'-football-'+now,kind:'football',prompt:'Fútbol 3D'}];room.index=0;room.startedAt=now+3000;room.deadline=0;
 room.settings.footballPitch=footballArena(room.settings.footballPitch);room.settings.footballDifficulty=footballDifficulty(room.settings.footballDifficulty);
 room.football={...teams,rules:FOOTBALL_RULES,pitch:room.settings.footballPitch,difficulty:room.settings.footballDifficulty,duration,stats,score:[0,0],ball:ballState(),inputs:{},seq:0,simAt:now,playMs:0,half:1,kickoffTeam:0,phase:'kickoff',until:now+3000,event:{kind:'kickoff',seq:1,at:now},winner:null};
 room.phase='football';
}
function setEvent(g,kind,at,extra={}){g.event={kind,seq:(g.event?.seq||0)+1,at,...extra}}
function seatBy(g,id){return g.seats.find(p=>p.id===id)}
function person(room,id){return room.players.find(p=>p.id===id)}
function resetBall(g,now){g.ball={...ballState(),freeUntil:now+200};for(const s of g.seats){Object.assign(s,spawn(s.team,s.slot,g.size),{vx:0,vz:0,fx:0,fz:direction(s.team),botInput:null,nextBotAt:0});}for(const i of Object.values(g.inputs)){i.dx=i.dz=0;i.sprint=false;i.kick=null;}}
function giveKickoff(g,at){
 const team=g.kickoffTeam??0, taker=g.seats.filter(s=>s.team===team).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)||Number(a.bot)-Number(b.bot))[0];
 if(!taker)return;
 taker.x=0;taker.z=-direction(team)*1.15;taker.fx=0;taker.fz=direction(team);taker.vx=taker.vz=0;
 g.ball.owner=taker.id;g.ball.last=taker.id;g.ball.assist=null;g.ball.y=.62;g.ball.vy=0;g.ball.x=0;g.ball.z=-direction(team)*.17;g.ball.freeUntil=at+300;if(g.rules===FOOTBALL_RULES)g.ball.tackleLockUntil=at+(taker.bot?650:1100);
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
   Object.assign(s,{id:next.id,name:next.name,look:next.look,bot:false,cooldown:now+300,botInput:null,nextBotAt:0});g.stats[next.id]??=stat(s.team);g.stats[next.id].team=s.team;
   if(g.phase==='playing')setEvent(g,'sub',now,{in:next.name,out:previous?.name||'Bot',team:s.team});
  }else if(!s.bot){
   if(previous&&previous.footballRole!=='watch'&&!g.reserves.some(x=>x.id===old))g.reserves.push({id:old,team:s.team});
   Object.assign(s,{id:'fbot-'+(s.slot*2+s.team),name:botNames[s.slot*2+s.team],look:{character:botLooks[s.slot*2+s.team]},bot:true,cooldown:now+300,botInput:null,nextBotAt:0});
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
export function footballTeamAction(room,p,a){
 if(room.phase!=='lobby'||room.settings.mode!=='football')throw Error('Elige el equipo antes de comenzar.');
 const target=a.targetId?person(room,a.targetId):p;
 if(!target||target!==p&&room.hostId!==p.id)throw Error('Solo el anfitrión puede elegir el equipo de otra persona.');
 if(![0,1,null].includes(a.team))throw Error('Equipo inválido.');
 target.footballTeam=footballTeamPreference(a.team);if(target.id!==room.hostId)target.ready=false;
}
function finish(room,now){
 const g=room.football;g.phase='finished';g.winner=g.score[0]===g.score[1]?null:g.score[0]>g.score[1]?0:1;g.seq++;
 for(const p of room.players){const s=g.stats[p.id];if(!s)continue;if(g.rules===FOOTBALL_RULES&&!footballParticipated(s)){p.score=0;p.correct=0;continue;}p.score=s.goals*200+s.assists*100+(g.winner===null?100:g.winner===s.team?300:0);p.correct=s.goals;}
 room.phase='results';room.deadline=0;room.history=[{id:room.rounds[0].id,kind:'football',prompt:'Fútbol 3D',answer:g.score.join(' - '),explanation:'Resultado final',answers:{}}];setEvent(g,'end',now);
}
function kick(room,s,kind,now,charge=.45){
 const g=room.football,b=g.ball;
 if(now<s.cooldown)return;
 if(kind==='tackle'){
  if(b.owner===s.id)return;
  const opponent=seatBy(g,b.owner);
  if(opponent&&opponent.team!==s.team&&distance(s,opponent)<2.1&&(g.rules!==FOOTBALL_RULES||now>=(b.tackleLockUntil||0))){
   b.owner=s.id;b.last=s.id;b.assist=null;b.passFrom=null;b.shotBy=null;b.y=.62;b.vy=0;b.tackleLockUntil=now+(g.rules===FOOTBALL_RULES?(s.bot?650:950):360);s.cooldown=now+(g.rules===FOOTBALL_RULES?850:550);
   if(g.stats[s.id])g.stats[s.id].tackles++;setEvent(g,'tackle',now,{player:s.name,team:s.team});
  }else if(g.rules===FOOTBALL_RULES)s.cooldown=now+300;
  return;
 }
 if(g.rules===FOOTBALL_RULES&&b.owner&&b.owner!==s.id)return;
 if(b.owner!==s.id&&(distance(s,b)>1.85||g.rules===FOOTBALL_RULES&&(b.y||.62)>1.45))return;
 if(now<b.freeUntil&&b.owner!==s.id)return;
 let dx=s.fx,dz=s.fz,power=kind==='shoot'?(g.rules===FOOTBALL_RULES?19+clamp(num(charge),0,1)*9:22):kind==='lob'?16:13;
 if(kind==='pass'){
  const allies=g.seats.filter(q=>q.team===s.team&&q.id!==s.id).sort((a,c)=>{
   const ca=(a.x-s.x)*s.fx+(a.z-s.z)*s.fz,cc=(c.x-s.x)*s.fx+(c.z-s.z)*s.fz;
   return (distance(s,a)-ca*.4)-(distance(s,c)-cc*.4);
  });
  const target=g.rules===FOOTBALL_RULES?footballPassTarget(g.seats,s):allies[0];if(target){[dx,dz]=vector(target.x-s.x,target.z-s.z);power=clamp(distance(s,target)*1.45,10,19);}
 }else {
  // A modest goal assist favors a shot facing the rival net. Moving side
  // to side can still create angled passes or bank shots.
  const botAim=g.rules===FOOTBALL_RULES&&s.bot?Math.sin(g.playMs*.0021+s.slot*1.7+s.team)*((FOOTBALL_CPU[g.difficulty]||FOOTBALL_CPU.normal).aimSpread):null;const [gx,gz]=vector(botAim===null?-s.x*.6:botAim-s.x,direction(s.team)*HALF_L-s.z);
  if(dz*direction(s.team)>-.25)[dx,dz]=vector(dx*.28+gx*.72,dz*.28+gz*.72);
 }
 if(Math.hypot(dx,dz)<.1){dx=0;dz=direction(s.team);}
 b.assist=kind==='pass'?s.id:b.assist;b.owner=null;b.last=s.id;b.x=s.x+dx*1.3;b.z=s.z+dz*1.3;b.vx=dx*power;b.vz=dz*power;b.freeUntil=now+300;s.cooldown=now+550;
 if(g.rules===FOOTBALL_RULES){b.y=.62;b.vy=kind==='lob'?7.7:0;b.shotBy=kind==='shoot'||kind==='lob'?s.id:null;b.shotAt=now;if(kind==='pass'){b.passFrom=s.id;b.assistAt=now;}else b.passFrom=null;if(g.stats[s.id]&&kind!=='pass')g.stats[s.id].shots++}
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

function modernBotInput(g,s,at){
 const d=FOOTBALL_CPU[g.difficulty]||FOOTBALL_CPU.normal,b=g.ball,own=seatBy(g,b.owner),home=spawn(s.team,s.slot,g.size),goal=direction(s.team)*HALF_L;
 const available=g.seats.filter(p=>p.team===s.team&&p.id!==s.id),opponents=g.seats.filter(p=>p.team!==s.team);
 const mark=p=>Math.min(...opponents.map(o=>distance(p,o)),100),goalie=g.size>=3&&s.slot===g.size-1;
 const target=own||b,forward=direction(s.team),ownThird=b.z*forward<-8;
 if(own?.id===s.id){
  const distGoal=Math.abs(goal-s.z),pressure=mark(s);
  const candidate=available.filter(p=>(p.z-s.z)*forward>2&&distance(p,s)<20&&mark(p)>pressure+1.4).sort((a,c)=>mark(c)-mark(a)+(c.z-a.z)*forward*.13)[0];
  if(candidate&&pressure<d.passPressure&&s.cooldown<=at&&distGoal>7){const [dx,dz]=vector(candidate.x-s.x,candidate.z-s.z);return{dx,dz,kick:'pass'}}
  if(distGoal<d.shootRange&&Math.abs(s.x)<10&&s.cooldown<=at){const [dx,dz]=vector(-s.x,goal-s.z);return{dx,dz,kick:'shoot',charge:g.difficulty==='hard'?.92:.5}}
  let x=clamp(-s.x*.35,-6,6),z=goal-s.z;const nearest=opponents.slice().sort((a,c)=>distance(s,a)-distance(s,c))[0];if(nearest&&pressure<3.5)x+=(nearest.x>s.x?-1:1)*4;const [dx,dz]=vector(x,z);return{dx,dz,sprint:g.difficulty!=='easy'};
 }
 if(goalie&&((own?.team===s.team)||(!own||own.team!==s.team)&&(!ownThird||distance(s,target)>5))){
  const defensive={x:clamp(b.x*.52,-4,4),z:-forward*(HALF_L-2.8)};const [dx,dz]=vector(defensive.x-s.x,defensive.z-s.z);return distance(s,defensive)<.45?{dx:0,dz:0}:{dx,dz}
 }
 if(own&&own.team!==s.team&&distance(s,own)<d.tackle&&s.cooldown<=at&&at>=(b.tackleLockUntil||0)){const [dx,dz]=vector(own.x-s.x,own.z-s.z);return{dx,dz,kick:'tackle'}}
 const mates=g.seats.filter(q=>q.team===s.team&&(g.size<3||q.slot!==g.size-1)&&(q.bot||Math.hypot(q.vx,q.vz)>.4||g.ball.owner===q.id||Math.hypot(g.inputs[q.id]?.dx||0,g.inputs[q.id]?.dz||0)>.18)),nearest=mates.slice().sort((a,c)=>distance(a,target)-distance(c,target)||a.slot-c.slot)[0];
 if(nearest===s){const lead=own?{x:own.x+own.vx*.2,z:own.z+own.vz*.2}:{x:b.x+b.vx*.22,z:b.z+b.vz*.22};const [dx,dz]=vector(lead.x-s.x,lead.z-s.z);return{dx,dz,sprint:g.difficulty!=='easy'}}
 if(own?.team===s.team){const spread=s.slot%2?1:-1,x=clamp(own.x+spread*(5+s.slot),-HALF_W+2,HALF_W-2),z=clamp(own.z+forward*(s.slot%2?5:9),-HALF_L+4,HALF_L-4);const [dx,dz]=vector(x-s.x,z-s.z);return distance(s,{x,z})<.8?{dx:0,dz:0}:{dx,dz}}
 const pos={x:clamp(home.x+target.x*.24,-13,13),z:clamp(home.z+target.z*.38,-21,21)},[dx,dz]=vector(pos.x-s.x,pos.z-s.z);return distance(s,pos)<.55?{dx:0,dz:0}:{dx,dz}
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
 const b=g.ball,modern=g.rules===FOOTBALL_RULES,pending=[];
 for(const s of g.seats){
  let inp;
  if(s.bot&&modern){const policy=FOOTBALL_CPU[g.difficulty]||FOOTBALL_CPU.normal;if(!s.botInput||at>=(s.nextBotAt||0)){s.botInput=modernBotInput(g,s,at);s.nextBotAt=at+policy.reaction}inp=s.botInput;}
  else inp=s.bot?botInput(g,s,at):g.inputs[s.id];
  if(!s.bot&&(!inp||at-inp.at>(modern?900:1700)))inp={dx:0,dz:0};
  const [dx,dz]=vector(num(inp.dx),num(inp.dz)),mag=clamp(Math.hypot(num(inp.dx),num(inp.dz)),0,1);
  const sprint=!!inp.sprint&&s.stamina>.12&&mag>.1,speed=(b.owner===s.id?(modern?5.8:5.5):6.3)*(sprint?1.35:1)*(modern&&s.bot?(FOOTBALL_CPU[g.difficulty]||FOOTBALL_CPU.normal).speed:1);
  s.stamina=clamp(s.stamina+(sprint?-.23:.17)*dt,0,1);
  s.vx+=(dx*mag*speed-s.vx)*.42;s.vz+=(dz*mag*speed-s.vz)*.42;
  if(mag>.12){s.fx=dx;s.fz=dz}
  const ox=s.x,oz=s.z;s.x=clamp(s.x+s.vx*dt,-HALF_W+.7,HALF_W-.7);s.z=clamp(s.z+s.vz*dt,-HALF_L+.7,HALF_L-.7);
  if(modern&&g.stats[s.id]){const q=g.stats[s.id];q.playMs+=STEP;q.distance+=Math.hypot(s.x-ox,s.z-oz);if(sprint)q.sprintMs+=STEP;if(b.owner===s.id)q.possessionMs+=STEP}
  if(inp.kick){if(modern)pending.push({s,kind:inp.kick,charge:inp.charge,d:distance(s,b)});else kick(room,s,inp.kick,at);if(!s.bot&&g.inputs[s.id])g.inputs[s.id].kick=null;else if(modern&&s.botInput)s.botInput.kick=null}
 }
 if(modern){const turn=Math.floor(g.playMs/STEP)%g.seats.length;pending.sort((a,c)=>a.d-c.d||((g.seats.indexOf(a.s)-turn+g.seats.length)%g.seats.length)-((g.seats.indexOf(c.s)-turn+g.seats.length)%g.seats.length));for(const a of pending)kick(room,a.s,a.kind,at,a.charge)}

 // Soft body contact keeps each player readable and prevents stacking.
 for(let i=0;i<g.seats.length;i++)for(let j=i+1;j<g.seats.length;j++){
  const a=g.seats[i],c=g.seats[j],d=distance(a,c);
  if(d<1.35){const [x,z]=d>.001?vector(a.x-c.x,a.z-c.z):[1,0],k=(1.35-d)/2;a.x=clamp(a.x+x*k,-HALF_W+.6,HALF_W-.6);a.z=clamp(a.z+z*k,-HALF_L+.6,HALF_L-.6);c.x=clamp(c.x-x*k,-HALF_W+.6,HALF_W-.6);c.z=clamp(c.z-z*k,-HALF_L+.6,HALF_L-.6);}
 }
 const owner=seatBy(g,b.owner);
 if(owner){b.x=owner.x+owner.fx*.98;b.z=owner.z+owner.fz*.98;b.vx=owner.vx;b.vz=owner.vz;if(modern){b.x=clamp(b.x,-HALF_W+.35,HALF_W-.35);b.y=.62;b.vy=0;}}
 else{
  b.x+=b.vx*dt;b.z+=b.vz*dt;
  if(modern){b.y=Math.max(.62,(b.y||.62)+(b.vy||0)*dt);if(b.y>.62){b.vy=(b.vy||0)-17*dt;b.vx*=.995;b.vz*=.995}else{b.vy=0;b.vx*=.982;b.vz*=.982}}else{b.vx*=.982;b.vz*=.982}
  if(Math.abs(b.x)>HALF_W-.35){b.x=clamp(b.x,-HALF_W+.35,HALF_W-.35);b.vx*=-.72}
  if(at>=b.freeUntil&&(!modern||(b.y||.62)<1.45)){const close=g.seats.filter(s=>distance(s,b)<1.25).sort((a,c)=>distance(a,b)-distance(c,b))[0];if(close){const prior=seatBy(g,b.last);if(b.last&&prior?.team!==close.team)b.assist=null;
   if(modern){const passer=seatBy(g,b.passFrom),shooter=seatBy(g,b.shotBy);if(passer&&passer.id!==close.id&&passer.team===close.team&&g.stats[passer.id])g.stats[passer.id].passesCompleted++;
    if(shooter&&shooter.team!==close.team&&close.z*direction(close.team)<-HALF_L+8&&at-b.shotAt<2200&&g.stats[close.id]){g.stats[close.id].saves++;setEvent(g,'save',at,{player:close.name,team:close.team});}
    b.passFrom=null;b.shotBy=null;b.y=.62;b.vy=0;}
   b.owner=close.id;b.last=close.id;}}
 }
 if(Math.abs(b.z)>=HALF_L){
  if(Math.abs(b.x)<=GOAL_W/2&&(!modern||(b.y||.62)<2.55)){
   const team=b.z<0?0:1,last=seatBy(g,b.last),assist=seatBy(g,b.assist);
   g.score[team]++;
   if(last?.team===team&&g.stats[last.id])g.stats[last.id].goals++;
   if(assist?.team===team&&assist.id!==last?.id&&g.stats[assist.id]&&(!modern||at-(b.assistAt||0)<=12000))g.stats[assist.id].assists++;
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
 if(!['pass','shoot','tackle',...(g.rules===FOOTBALL_RULES?['lob']:[]),null,undefined].includes(a.kick))throw Error('Acción inválida.');
 if(g.rules===FOOTBALL_RULES&&g.phase!=='playing')throw Error('Espera el saque.');
 const dx=clamp(num(a.dx),-1,1),dz=clamp(num(a.dz),-1,1);
 g.inputs[p.id]={dx,dz,sprint:!!a.sprint,kick:a.kick||(old&&now-old.at<=1700?old.kick:null)||null,charge:a.kick?clamp(num(a.charge??.45),0,1):old?.charge??.45,seq:a.inputSeq,at:now};g.seq++;
}
export function footballLeft(room,now){if(room.football&&room.phase==='football'){replaceRoomSeats(room,now);room.football.seq++}}
export function footballPublic(room,id){
 const g=room.football;if(!g)return null;
 const seat=seatBy(g,id),reserve=g.reserves.find(q=>q.id===id);
 return {rules:g.rules??1,pitch:g.pitch||'copa',difficulty:g.difficulty||'normal',size:g.size,seats:g.seats.map(({cooldown,botInput,nextBotAt,...s})=>s),reserves:g.reserves.map(q=>({...q,name:person(room,q.id)?.name||'Suplente'})),observers:room.players.filter(p=>!seatBy(g,p.id)&&!g.reserves.some(r=>r.id===p.id)).map(p=>({id:p.id,name:p.name})),duration:g.duration,playMs:g.playMs,phase:g.phase,until:g.until,half:g.half,seq:g.seq,score:g.score,ball:g.ball,event:g.event,winner:g.winner,role:seat?'player':reserve?'reserve':'watch',team:seat?.team??reserve?.team??null,stats:g.stats[id]||null,matchId:room.rounds[0]?.id,inputSeq:g.inputs[id]?.seq??-1};
}
