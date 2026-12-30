import {POOL_MODERN_W,POOL_MODERN_H,POOL_MODERN_R,POOL_MODERN_POCKETS,POOL_CLOTH,POOL_THEME,poolModernCloth,rackPoolModern,legalCueModern,resetPoolBall,simulatePoolModern,poolModernInputs} from './pool-modern-physics.mjs';
const W=POOL_MODERN_W,H=POOL_MODERN_H,R=POOL_MODERN_R,POCKETS=POOL_MODERN_POCKETS;
export const POOL_RULES=2;
export const POOL_VARIANTS={normal:'Bola 8 · clásica',quick:'Exprés · primera a 4',nine:'Bola 9'};
export const POOL_CPU={easy:'Aprendiz',normal:'Club',hard:'Experto'};
export const POOL_FORMATS={1:'Una mesa',3:'Mejor de 3',5:'Mejor de 5'};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),group=n=>n===8?'black':n<8?'solids':'stripes';
export function modernPoolSettings(s={}){
 return {poolRules:2,poolVariant:Object.hasOwn(POOL_VARIANTS,s.poolVariant)?s.poolVariant:'normal',poolSeries:[1,3,5].includes(+s.poolSeries)?+s.poolSeries:1,poolClock:[30,60,90].includes(+s.poolClock)?+s.poolClock:60,poolCPU:Object.hasOwn(POOL_CPU,s.poolCPU)?s.poolCPU:'normal',poolCloth:poolModernCloth(s.poolCloth),poolTheme:Object.hasOwn(POOL_THEME,s.poolTheme)?s.poolTheme:'walnut',poolStrictBreak:s.poolStrictBreak===true,poolCall:!['quick','nine'].includes(s.poolVariant)&&s.poolCall===true,poolGuide:['full','short','off'].includes(s.poolGuide)?s.poolGuide:'full'};
}
const blankStats=()=>({manual:0,shots:0,potted:0,scratches:0,fouls:0,banks:0,breakPotted:0,maxRun:0,run:0,legal:0,placements:0,called:0,timeouts:0,frames:0,wins:0});
const playerSeat=(g,id)=>g.ids.indexOf(id),add=(g,seat,key,n=1)=>{g.stats[seat][key]+=n;g.frameStats[seat][key]+=n};
export function modernPoolTargets(g,seat){
 const remain=g.balls.filter(b=>b.id!==0&&!b.down);
 if(g.variant==='nine'){const min=Math.min(...remain.map(b=>b.id));return remain.filter(b=>b.id===min)}
 if(g.variant==='quick')return remain;
 const own=g.groups[seat];if(!own)return remain.filter(b=>b.id!==8);
 const available=remain.filter(b=>group(b.id)===own);return available.length?available:remain.filter(b=>b.id===8);
}
function turnClock(room,now){const g=room.pool;g.readyAt=now;g.botAt=now+(g.settings.poolCPU==='easy'?1100:g.settings.poolCPU==='hard'?700:900);g.reconnect=null;room.deadline=now+g.settings.poolClock*1000}
function startFrame(room,now){
 const g=room.pool;g.frame++;g.frameShots=0;g.balls=rackPoolModern(g.variant,(room.seed+g.frame*719)>>>0);g.groups=[null,null];g.points=[0,0];g.turn=(g.frame-1)%2;g.ballInHand=false;g.breakArea=false;g.shot=null;g.pendingWinner=null;g.next=g.turn;g.reason='Rompe el triángulo.';g.stage='playing';g.frameResult=null;g.frameStats=[blankStats(),blankStats()];g.frameStats.forEach(s=>s.frames=1);g.stats.forEach(s=>{s.frames++;s.run=0});g.seq++;turnClock(room,now);
}
export function startModernPool(room,now){
 const solo=room.code==='SOLO';if(solo&&room.players.length!==1||!solo&&(room.players.length!==2||room.players.some(p=>!p.connected)))throw Error('Pool necesita uno o dos jugadores conectados.');
 const s=modernPoolSettings(room.settings);Object.assign(room.settings,s);
 room.pool={rules:2,settings:s,variant:s.poolVariant,ids:[room.players[0].id,solo?'pool-bot':room.players[1].id],series:s.poolSeries,needed:(s.poolSeries+1)/2,seq:0,shots:0,frame:0,frameWins:[0,0],frameTies:0,totalPotted:[0,0],stats:[blankStats(),blankStats()],records:[],winner:null,competitive:false,finished:false,stage:'playing',reason:'',outcome:null};
 room.phase='pool';room.pause=null;room.pauseUsed=[];room.history=[];room.answers={};room.index=0;room.rounds=[{id:room.code+'-pool-'+room.seed,kind:'pool',prompt:'Pool 3D'}];room.startedAt=now;
 room.players.forEach(p=>{p.score=0;p.correct=0;p.streak=0;p.bestStreak=0});startFrame(room,now);
}
function syncScore(room){const g=room.pool;for(const p of room.players){const i=playerSeat(g,p.id);if(i>=0){p.score=g.frameWins[i]*1000+g.totalPotted[i]*100;p.correct=g.frameWins[i];}}}
function endPoolMatch(room,reason='completed'){
 const g=room.pool;if(g.finished)return;
 const participated=g.ids.map((id,i)=>id==='pool-bot'||g.stats[i].manual>0||g.stats[i].shots===0&&g.stats[i].timeouts===0&&g.frameWins[1-i]>0&&g.stats[1-i].manual>0),competitive=reason==='completed'&&participated.every(Boolean),winner=competitive?(g.frameWins[0]===g.frameWins[1]?-1:g.frameWins[0]>g.frameWins[1]?0:1):null;
 g.winner=winner;g.finished=true;g.stage='finished';g.competitive=competitive;g.reason=reason==='completed'?(winner===-1?'Serie empatada.':winner===null?'Serie finalizada sin participación competitiva.':'Serie finalizada.'): 'Partida interrumpida por retirada.';g.outcome={competitive,reason,winner};g.shot=null;g.reconnect=null;g.seq++;room.deadline=0;room.phase='results';syncScore(room);
 room.history=[{id:room.rounds[0].id,kind:'pool',prompt:'Pool 3D',answer:reason,explanation:g.reason,answers:{}}];
}
function endFrame(room,winner,now,reason){
 const g=room.pool;if(winner===-1)g.frameTies++;else{g.frameWins[winner]++;add(g,winner,'wins')}
 const record={frame:g.frame,winner,reason,points:[...g.points],stats:g.frameStats.map(s=>({...s})),groups:[...g.groups]};g.records.push(record);g.frameResult=record;g.stage='frame-result';g.shot=null;g.reconnect=null;g.seq++;room.deadline=now+6500;syncScore(room);
 if(g.frameWins.some(x=>x>=g.needed)||g.frame>=g.series)endPoolMatch(room);
}
function validPocket(g,own,a){return g.settings.poolCall&&g.variant==='normal'&&own.length===1&&own[0]===8?Number.isInteger(a.pocket)&&a.pocket>=0&&a.pocket<6:true}
export function evaluatePoolModern(g,shot,calledPocket=null){
 const seat=g.turn,own=modernPoolTargets(g,seat).map(b=>b.id),breaking=g.frameShots===0,potted=shot.potted.filter(n=>n!==0),scratch=shot.potted.includes(0),firstOK=own.includes(shot.first),noRail=!shot.rail&&!potted.length,weakBreak=breaking&&g.settings.poolStrictBreak&&!potted.length&&shot.railIds.length<4;
 const foul=scratch||!firstOK||noRail||weakBreak;
 let winner=null,retain=false,groups=[...g.groups],points=[...g.points],respot=[];
 if(g.variant==='quick'){
   if(!foul){points[seat]+=potted.length;retain=potted.length>0}
   if(points[seat]>=4)winner=seat;else if(shot.balls.every(b=>b.id===0||b.down))winner=points[0]===points[1]?-1:points[0]>points[1]?0:1;
 }else if(g.variant==='nine'){
   if(potted.includes(9)){if(foul)respot.push(9);else winner=seat}
   if(!foul){points[seat]+=potted.length;retain=potted.length>0}
 }else{
   if(!foul&&!breaking&&!groups[seat]){const n=potted.find(n=>n!==8);if(n){groups[seat]=group(n);groups[1-seat]=group(n)==='solids'?'stripes':'solids'}}
   for(let i=0;i<2;i++)points[i]=groups[i]?shot.balls.filter(b=>b.id!==0&&b.id!==8&&b.down&&group(b.id)===groups[i]).length:0;
   if(potted.includes(8)){if(breaking)respot.push(8);else{const pocket=shot.pockets.find(p=>p.id===8)?.pocket,calledOK=!g.settings.poolCall||pocket===calledPocket;winner=!foul&&own.length===1&&own[0]===8&&calledOK?seat:1-seat}}
   retain=!foul&&potted.some(n=>n!==8&&(!groups[seat]||group(n)===groups[seat]));
 }
 const fouled=scratch?'Falta: cayó la blanca.':!firstOK?'Falta: contacto incorrecto.':weakBreak?'Rompimiento inválido: faltaron cuatro bolas a banda.':noRail?'Falta: ninguna bola a banda ni tronera.':'';
 const reason=winner!==null?(winner===-1?'Mesa empatada.':g.variant==='normal'?(winner===seat?'¡Bola 8 embocada!':'La bola 8 entró antes de tiempo, con falta o en otra tronera.'):g.variant==='nine'?'¡Bola 9 embocada!':'Se completó la mesa.'):foul?fouled+' Bola en mano.':respot.length?(g.variant==='nine'?'La bola 9 vuelve a su punto.':'La negra vuelve a su punto.'):potted.length?'Embocaste '+potted.length+' bola'+(potted.length===1?'':'s')+(retain?' · sigues jugando.':' · cambia el turno.'):'Sin embocar · cambia el turno.';
 return {seat,breaking,groups,points,foul,scratch,respot,winner,retain:retain&&!foul,next:retain&&!foul?seat:1-seat,reason,potted};
}
function playModern(room,a,now,manual){
 const g=room.pool,seat=g.turn,input=poolModernInputs(a),own=modernPoolTargets(g,seat).map(b=>b.id);if(!validPocket(g,own,a))throw Error('Selecciona la tronera para la bola 8.');
 const shot=simulatePoolModern(g.balls,input,{cloth:g.settings.poolCloth,breakShot:g.frameShots===0}),out=evaluatePoolModern(g,shot,a.pocket??null);
 g.balls=shot.balls;g.points=out.points;g.groups=out.groups;g.shots++;g.frameShots++;
 add(g,seat,'shots');if(manual)add(g,seat,'manual');if(!out.foul)add(g,seat,'legal');else add(g,seat,'fouls');if(out.scratch)add(g,seat,'scratches');
 const awarded=out.foul?0:out.potted.filter(id=>!out.respot.includes(id)&&(g.variant!=='normal'||id===8&&out.winner===seat||id!==8&&(!out.groups[seat]||group(id)===out.groups[seat]))).length;add(g,seat,'potted',awarded);g.totalPotted[seat]+=awarded;
 if(!out.foul&&out.breaking)add(g,seat,'breakPotted',awarded);if(!out.foul)add(g,seat,'banks',shot.pockets.filter(p=>p.id!==0&&p.rail&&!out.respot.includes(p.id)&&(g.variant!=='normal'||p.id===8&&out.winner===seat||p.id!==8&&(!out.groups[seat]||group(p.id)===out.groups[seat]))).length);
 if(g.settings.poolCall&&own.length===1&&own[0]===8&&out.winner===seat)add(g,seat,'called');
 if(awarded){g.stats[seat].run+=awarded;g.frameStats[seat].run+=awarded;g.stats[seat].maxRun=Math.max(g.stats[seat].maxRun,g.stats[seat].run);g.frameStats[seat].maxRun=Math.max(g.frameStats[seat].maxRun,g.frameStats[seat].run)}if(!out.retain){g.stats[seat].run=0;g.frameStats[seat].run=0}
 for(const id of out.respot)resetPoolBall(g.balls,id);
 g.ballInHand=out.foul;g.breakArea=out.foul&&out.breaking&&g.settings.poolStrictBreak;if(out.foul)resetPoolBall(g.balls,0,g.breakArea);
 g.shot={at:now,readyAt:now+shot.duration,frames:shot.frames,events:shot.events,potted:shot.potted,seat,input:shot.input};g.readyAt=g.shot.readyAt;g.pendingWinner=out.winner;g.next=out.next;g.reason=out.reason;g.seq++;room.deadline=g.readyAt+g.settings.poolClock*1000;syncScore(room);
}
const seeded=(seed)=>{let x=seed>>>0;return()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)};
function lineClear(balls,ax,ay,bx,by,ignore){const dx=bx-ax,dy=by-ay,d2=dx*dx+dy*dy,d=Math.sqrt(d2)||1;return !balls.some(o=>!o.down&&!ignore.includes(o.id)&&((o.x-ax)*dx+(o.y-ay)*dy)/d2>0&&((o.x-ax)*dx+(o.y-ay)*dy)/d2<1&&Math.abs((o.x-ax)*dy-(o.y-ay)*dx)/d<R*2-.25)}
export function modernPoolBot(g,seed=1){
 const r=seeded(seed+g.shots*1737+g.frame*619),eligible=modernPoolTargets(g,g.turn),cue=g.balls.find(b=>b.id===0),cloth=g.settings.poolCloth,level=g.settings.poolCPU;
 if(g.frameShots===0)return {angle:Math.atan2(250-cue.y,690-cue.x)+(r()-.5)*(level==='easy'?.055:.022),power:level==='easy'?.86+r()*.10:level==='normal'?.96:1,side:0,vertical:0,pocket:0};
 const choices=[];
 for(const ball of eligible)for(const [pocket,[px,py]] of POCKETS.entries()){
   const dx=px-ball.x,dy=py-ball.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,x=ball.x-ux*R*2,y=ball.y-uy*R*2;
   if(x<R||x>W-R||y<R||y>H-R||!lineClear(g.balls,ball.x,ball.y,px,py,[0,ball.id]))continue;
   let origin={x:cue.x,y:cue.y};
   if(g.ballInHand&&level!=='easy'){const place={x:ball.x-ux*95,y:ball.y-uy*95};if(legalCueModern(g.balls,place.x,place.y,{breakArea:g.breakArea,pocket:POOL_CLOTH[cloth].pocket}))origin=place}
   const vx=x-origin.x,vy=y-origin.y,dist=Math.hypot(vx,vy);if(dist<1||(vx*ux+vy*uy)/dist<.18||!lineClear(g.balls,origin.x,origin.y,x,y,[0,ball.id]))continue;
   const angle=Math.atan2(vy,vx),cost=dist+d*1.4,power=clamp(Math.sqrt(2*POOL_CLOTH[cloth].friction*(dist+d*1.45))/1000+.12,.21,.96);
   choices.push({angle,power,pocket,cost,origin});
 }
 const sorted=choices.sort((a,b)=>a.cost-b.cost),allowed=new Set(eligible.map(b=>b.id));let best=null;
 if(level==='easy'&&sorted.length){const a=sorted[Math.min(sorted.length-1,Math.floor(r()*Math.min(4,sorted.length)))];return {angle:a.angle+(r()-.5)*.09,power:clamp(a.power*(.85+r()*.3),.12,.98),side:0,vertical:0,pocket:a.pocket}}
 for(const a of sorted.slice(0,level==='hard'?4:2))for(const factor of level==='hard'?[1,1.15]:[1]){
  const b=g.balls.map(b=>b.id===0?{...b,...a.origin}:b),cmd={angle:a.angle,power:clamp(a.power*factor,.12,.99),side:0,vertical:factor>1?.25:0,pocket:a.pocket},shot=simulatePoolModern(b,cmd,{cloth,record:false});
  if(shot.potted.includes(0)||!allowed.has(shot.first)||!shot.rail&&!shot.potted.length)continue;
  if(g.variant==='normal'&&shot.potted.includes(8)&&(!allowed.has(8)||g.settings.poolCall&&shot.pockets.find(p=>p.id===8)?.pocket!==a.pocket))continue;
  const out=evaluatePoolModern(g,shot,a.pocket);if(out.foul||out.winner!==null&&out.winner!==g.turn)continue;
  const count=shot.potted.filter(id=>allowed.has(id)||g.variant==='nine'&&id===9).length;
  let positional=0;if(level==='hard'){const future={...g,balls:shot.balls,groups:out.groups,turn:out.next},cueAfter=future.balls.find(b=>b.id===0),legalTargets=modernPoolTargets(future,out.next);let nextChance=0;
   for(const target of legalTargets)for(const [px,py] of POCKETS){const td=Math.hypot(px-target.x,py-target.y)||1,dx=(px-target.x)/td,dy=(py-target.y)/td,x=target.x-dx*R*2,y=target.y-dy*R*2,dist=Math.hypot(x-cueAfter.x,y-cueAfter.y);if(dist>2&&(x-cueAfter.x)*dx+(y-cueAfter.y)*dy>dist*.25&&lineClear(future.balls,cueAfter.x,cueAfter.y,x,y,[0,target.id])&&lineClear(future.balls,target.x,target.y,px,py,[0,target.id]))nextChance=Math.max(nextChance,1/(1+(dist+td)/450));}
   positional=out.retain?nextChance*24:-nextChance*20;
  }
  const score=(out.winner===g.turn?1000:0)+count*100+(shot.rail?8:0)-a.cost/1000+positional+r()*.1;
  if(!best||score>best.score)best={...cmd,score,place:a.origin.x!==cue.x||a.origin.y!==cue.y?a.origin:null};
 }
 if(best&&best.score>0)return best;
 const target=eligible.sort((a,b)=>Math.hypot(a.x-cue.x,a.y-cue.y)-Math.hypot(b.x-cue.x,b.y-cue.y))[0];return {angle:target?Math.atan2(target.y-cue.y,target.x-cue.x)+(level==='easy'?(r()-.5)*.07:0):0,power:.8,side:0,vertical:0,pocket:target?POCKETS.map(([x,y],i)=>({i,d:Math.hypot(x-target.x,y-target.y)})).sort((a,b)=>a.d-b.d)[0].i:0};
}
export function tickModernPool(room,now){
 if(room.phase!=='pool'||room.pause)return;let g=room.pool;
 if(g.stage==='frame-result'){if(now>=room.deadline)startFrame(room,now);return}
 if(g.shot&&now>=g.readyAt){g.shot=null;if(g.pendingWinner!==null){endFrame(room,g.pendingWinner,now,g.reason);return}g.turn=g.next;g.botAt=now+(g.settings.poolCPU==='easy'?1100:g.settings.poolCPU==='hard'?700:900);g.seq++}
 if(g.shot)return;
 if(room.code!=='SOLO'){
  const p=room.players.find(x=>x.id===g.ids[g.turn]);if(g.reconnect){const wait=g.reconnect;if(p?.connected&&now<=wait.until){g.reconnect=null;room.deadline=now+Math.max(5000,wait.remaining);g.reason='El rival volvió a la mesa.';g.seq++;return}if(now<wait.until)return;endPoolMatch(room,'retired');return}
  if(p&&!p.connected){g.reconnect={id:p.id,until:now+90000,remaining:Math.max(0,room.deadline-now)};room.deadline=g.reconnect.until;g.reason='Esperando reconexión del jugador.';g.seq++;return}
 }
 if(now>=room.deadline){add(g,g.turn,'timeouts');add(g,g.turn,'fouls');g.turn=1-g.turn;g.ballInHand=true;g.breakArea=g.frameShots===0&&g.settings.poolStrictBreak;resetPoolBall(g.balls,0,g.breakArea);g.reason='Tiempo agotado · bola en mano.';turnClock(room,now);g.seq++}
 if(g.ids[g.turn]==='pool-bot'&&now>=g.botAt){const a=modernPoolBot(g,room.seed);if(a.place&&g.ballInHand&&legalCueModern(g.balls,a.place.x,a.place.y,{breakArea:g.breakArea,pocket:POOL_CLOTH[g.settings.poolCloth].pocket})){Object.assign(g.balls.find(b=>b.id===0),a.place);add(g,g.turn,'placements')}playModern(room,a,now,false)}
}
export function modernPoolAction(room,p,a,now){
 const g=room.pool;if(room.phase!=='pool'||room.pause||g.finished)throw Error('No hay una mesa activa.');
 if(a.kind==='next'&&g.stage==='frame-result'){if(p.id!==room.hostId||a.seq!==g.seq)throw Error('Espera al anfitrión.');startFrame(room,now);return}
 tickModernPool(room,now);
 if(room.phase!=='pool'||g.stage!=='playing'||g.ids[g.turn]!==p.id||a.seq!==g.seq||g.shot||g.reconnect)throw Error('Espera a tu turno.');
 if(a.kind==='place'){if(!g.ballInHand||!legalCueModern(g.balls,a.x,a.y,{breakArea:g.breakArea,pocket:POOL_CLOTH[g.settings.poolCloth].pocket}))throw Error('Coloca la blanca en un espacio libre permitido.');Object.assign(g.balls.find(b=>b.id===0),{x:a.x,y:a.y,down:false});add(g,g.turn,'placements');g.seq++;return}
 if(a.kind!=='shoot')throw Error('Acción de pool inválida.');playModern(room,a,now,true);
}
export function leaveModernPool(room){if(room.phase==='pool'&&room.code!=='SOLO')endPoolMatch(room,'retired')}
