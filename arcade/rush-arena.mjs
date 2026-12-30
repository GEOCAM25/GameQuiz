// Deterministic, server-authoritative cartoon arena games. 100 ms steps;
// clients submit intent only, never positions, scores, timers or winners.
const STEP=100, MODES=['bomb','crown','floor'];
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const alive=g=>g.players.filter(p=>!p.eliminated&&!p.left);
const choose=(g,list)=>list[Math.floor(random(g)*list.length)];
const baseSpeed=mode=>mode==='floor'?4.0:mode==='crown'?3.2:3.5;
function random(g){let z=g.rng>>>0;z^=z<<13;z^=z>>>17;z^=z<<5;g.rng=z>>>0;return g.rng/4294967296}
function vector(dx,dy){const n=Math.max(1,Math.hypot(dx,dy));return [dx/n,dy/n]}
const boardIndex=(g,x,y)=>Math.floor(y)*g.size+Math.floor(x);
const inside=(g,x,y)=>x>=0&&y>=0&&x<g.size&&y<g.size;
function newEvent(g,kind,at,detail={}){g.event={kind,at,seq:(g.event?.seq??0)+1,...detail}}
function makeSeat(p,i,n,g,bot=false){
 const ang=i*2*Math.PI/n-.65;
 const r=Math.min(g.size*.36,3.8);
 return {id:p.id,name:p.name,look:p.look||{character:'c'+((i*7)%40)},bot,score:0,eliminated:false,eliminatedAt:null,
   x:g.size/2+Math.cos(ang)*r,y:g.size/2+Math.sin(ang)*r,dx:0,dy:0,vx:0,vy:0,inputUntil:0,touched:0,
   nextAI:0,goalX:0,goalY:0,jumpUntil:0,boostUntil:0,specialAt:-10000,carryMs:0,passes:0};
}
export function createArena(mode,players,seed,startAt,endAt,solo=false){
 if(!MODES.includes(mode))throw Error('Arena desconocida.');
 if(!Array.isArray(players)||players.length===0)throw Error('La arena necesita participantes.');
 const duration=mode==='crown'?90000:60000;
 const start=Number.isFinite(startAt)?startAt:0;
 const g={mode,startAt:start,endAt:Math.min(start+duration,Number.isFinite(endAt)?endAt:start+duration),seq:0,finished:false,winners:[],stepAt:start,
   rng:(Number(seed)>>>0)||0x6bc310d,size:mode==='floor'?(players.length>12?14:11):11,players:[],holder:null,transferAt:start+500,fuseAt:0,event:null};
 // Bots make solo games a real competitive match; a single-online-player
 // practice room has the same behavior until others join the lobby.
 let list=players.map(p=>({...p,bot:false}));
 if(solo||list.length===1){
   const want=mode==='floor'?6:mode==='bomb'?5:6;
   for(let k=0;list.length<want;k++){
     let id='arena-bot-'+k;if(list.some(p=>p.id===id))continue;
     list.push({id,name:['Kiwi','Nube','Chispa','Turbo','Lima','Nova'][k%6],look:{character:'c'+((3+k*9)%40),color:['#72dbb5','#a69afa','#ffac82','#76c7f2','#f0cf62','#f594bc'][k%6]},bot:true})
   }
 }
 g.players=list.map((p,i)=>makeSeat(p,i,list.length,g,p.bot));
 if(mode!=='floor'){
   g.holder=choose(g,g.players).id;
   // Four shared turbo stations give chasers and runners alternate routes.
   // Their cooldown is authoritative, independent of frame rates and RNG.
   const c=Math.floor(g.size/2)+.5;
   g.pads=[[2.5,c],[c,2.5],[g.size-2.5,c],[c,g.size-2.5]].map(([x,y])=>({x,y,readyAt:start}));
   if(mode==='bomb')g.fuseAt=start+9500;
 }else g.tiles=Array(g.size*g.size).fill(0); // 0 solid, >0 deadline, -1 hole; elapsed-independent timestamps
 return g;
}
function finish(g,at){
 if(g.finished)return;
 g.finished=true;g.finishedAt=at;
 const candidates=g.mode==='crown'?g.players.filter(p=>!p.eliminated&&!p.left):alive(g);
 let winners=[];
 if(candidates.length){const max=Math.max(...candidates.map(p=>p.score));winners=candidates.filter(p=>p.score===max)}
 else {const remaining=g.players.filter(p=>!p.left);const last=Math.max(...remaining.map(p=>p.eliminatedAt||0));winners=remaining.filter(p=>p.eliminatedAt===last);if(winners.length>1){const max=Math.max(...winners.map(p=>p.score));winners=winners.filter(p=>p.score===max)}}
 // Survival score in elimination games gets a fixed win bonus. Crown points
 // remain pure held time (10 units per second).
 g.winners=winners.map(p=>p.id);
 if(g.mode!=='crown'&&winners.length){const best=Math.max(...g.players.filter(p=>!p.left).map(p=>p.score));for(const p of winners)p.score=Math.max(p.score,best)+150;}
 for(const p of g.players){p.dx=p.dy=p.vx=p.vy=0;}
 g.seq++;newEvent(g,'finish',at,{ids:g.winners});
}
function eliminate(g,p,at,reason){
 if(p.eliminated)return;
 p.eliminated=true;p.eliminatedAt=at;p.dx=p.dy=p.vx=p.vy=0;
 newEvent(g,reason,at,{id:p.id});
}
function handoff(g,next,at,manual=false){
 if(!next||next.eliminated||next.id===g.holder)return false;
 const old=g.players.find(p=>p.id===g.holder);if(!old)return false;
 if(at<g.transferAt)return false;
 g.holder=next.id;g.transferAt=at+(g.mode==='crown'?1100:850);
 if(g.mode==='bomb'&&!old.eliminated){old.passes++;old.score+=20}
 newEvent(g,g.mode==='bomb'?'pass':'steal',at,{from:old.id,id:next.id,manual});
 return true;
}
function botFloor(g,p,at){
 // Prefer untouched tiles. Look ahead along each candidate direction to
 // avoid dead ends; jumping may bridge a one-tile gap.
 const options=[];
 for(let k=0;k<8;k++){
   const angle=k*Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle);
   const x=p.x+dx*1.2,y=p.y+dy*1.2;if(!inside(g,x,y))continue;
   const tile=g.tiles[boardIndex(g,x,y)];if(tile!==0&&tile<=at+400)continue;
   let score=(tile===0?4:1)+random(g)*1.8;
   const nx=x+dx,ny=y+dy;if(inside(g,nx,ny)&&g.tiles[boardIndex(g,nx,ny)]===0)score+=2;
   options.push({dx,dy,score});
 }
 options.sort((a,b)=>b.score-a.score);const next=options[0];
 if(next){p.dx=next.dx;p.dy=next.dy;}
 else{
   const candidates=[];
   for(let k=0;k<8;k++){
     const angle=k*Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle);
     const x=p.x+dx*1.7,y=p.y+dy*1.7;
     if(inside(g,x,y)&&g.tiles[boardIndex(g,x,y)]===0)candidates.push({dx,dy})
   }
   if(candidates.length&&at-p.specialAt>=1500){
     const v=choose(g,candidates);p.dx=v.dx;p.dy=v.dy;p.specialAt=at;p.jumpUntil=at+500;
   }else{p.dx=(g.size/2-p.x)*.4;p.dy=(g.size/2-p.y)*.4;[p.dx,p.dy]=vector(p.dx,p.dy);}
 }
}
function botTag(g,p,at){
 const h=g.players.find(x=>x.id===g.holder&&!x.eliminated);
 let dest=null,away=false;
 if(g.mode==='bomb'){
   if(h===p)dest=alive(g).filter(x=>x!==p).sort((a,b)=>distance(a,p)-distance(b,p))[0];
   else {dest=h;away=true}
 }else if(h===p){dest=alive(g).filter(x=>x!==p).sort((a,b)=>distance(a,p)-distance(b,p))[0];away=true}
 else dest=h;
 let dx=0,dy=0;
 if(dest){
   dx=dest.x-p.x;dy=dest.y-p.y;
   if(away){dx=-dx;dy=-dy;
     // Avoid getting pinned into corners. Slip along the wall instead.
     if(p.x<1.5&&dx<0||p.x>g.size-1.5&&dx>0)dx=(g.size/2-p.x)*.55;
     if(p.y<1.5&&dy<0||p.y>g.size-1.5&&dy>0)dy=(g.size/2-p.y)*.55;
     if(Math.hypot(dx,dy)<.3){dx=g.size/2-p.x;dy=g.size/2-p.y}
   }
 }
 const n=Math.hypot(dx,dy)||1;
 p.dx=dx/n;p.dy=dy/n;
 // Slight deterministic weaving makes collisions easier to dodge.
 const wiggle=(random(g)-.5)*.55;[p.dx,p.dy]=vector(p.dx-p.dy*wiggle,p.dy+p.dx*wiggle);
 if(dest&&distance(dest,p)<2&&at-p.specialAt>=2600&&random(g)<.28){p.specialAt=at;p.boostUntil=at+380}
}
function step(g,at){
 const dt=STEP/1000;
 let live=alive(g);
 for(const p of live){
   if(p.bot&&at>=p.nextAI){
     p.nextAI=at+(g.mode==='floor'?200+Math.floor(random(g)*200):250+Math.floor(random(g)*250));
     if(g.mode==='floor')botFloor(g,p,at);else botTag(g,p,at);
   }else if(!p.bot&&at>p.inputUntil){p.dx=p.dy=0;}
   const boost=at<p.boostUntil?1.52:1,air=at<p.jumpUntil;
   const speed=baseSpeed(g.mode)*(p.bot?(.73+((p.id.charCodeAt(p.id.length-1)||0)%4)*.034):1)*boost*(air?1.25:1);
   p.vx=p.dx*speed;p.vy=p.dy*speed;
   p.x=clamp(p.x+p.vx*dt,.35,g.size-.35);p.y=clamp(p.y+p.vy*dt,.35,g.size-.35);
   if(g.mode!=='crown')p.score+=1;
   // Pickups do not award points or change possession/fuses. Each station
   // can be claimed only once until its common recharge time has elapsed.
   if(g.mode!=='floor'&&Math.hypot(p.vx,p.vy)>.1)for(const pad of g.pads||[]){
     if(at>=pad.readyAt&&distance(p,pad)<.5){
       pad.readyAt=at+6000;p.boostUntil=Math.max(p.boostUntil,at+900);
       newEvent(g,'pad',at,{id:p.id,x:pad.x,y:pad.y});break;
     }
   }
 }
 if(g.mode==='floor'){
   // A tile visibly flashes before permanently becoming a hole.
   for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]>0&&g.tiles[i]<=at)g.tiles[i]=-1;
   for(const p of live){
     const i=boardIndex(g,p.x,p.y),tile=g.tiles[i];
     if(at<p.jumpUntil)continue;
     if(tile===-1)eliminate(g,p,at,'fall');
     else if(tile===0){
       g.tiles[i]=at+(at-g.startAt<14000?1800:at-g.startAt<35000?1200:850);p.touched++;p.score+=3;
     }
   }
 }else if(g.mode==='bomb'){
   let h=live.find(p=>p.id===g.holder);
   if(h&&at>=g.fuseAt){
     eliminate(g,h,at,'boom');live=alive(g);h=choose(g,live);
     g.holder=h?.id||null;g.transferAt=at+1000;
     g.fuseAt=Math.min(g.endAt,at+Math.max(5200,8600-(g.players.length-live.length)*510));
   }else if(h&&at>=g.transferAt){
     const near=live.filter(p=>p!==h&&distance(p,h)<1.05).sort((a,b)=>distance(a,h)-distance(b,h))[0];
     if(near)handoff(g,near,at);
   }
 }else{
   let h=live.find(p=>p.id===g.holder);
   if(!h){h=choose(g,live);g.holder=h?.id||null;g.transferAt=at+750}
   if(h){
     h.carryMs+=STEP;h.score=Math.floor(h.carryMs/100);
     if(at>=g.transferAt){
       const near=live.filter(p=>p!==h&&distance(p,h)<1.15).sort((a,b)=>distance(a,h)-distance(b,h))[0];
       if(near)handoff(g,near,at);
     }
   }
 }
 const count=alive(g).length;
 if(at>=g.endAt||(g.mode!=='crown'&&count<=1)||(g.mode==='crown'&&count===0))finish(g,at);
 g.seq++;
}
export function tickArena(g,now){
 if(!g||g.finished||!Number.isFinite(now)||now<g.startAt)return g;
 for(const p of g.players)if(p.left&&!p.eliminated){eliminate(g,p,now,'leave');g.seq++}
 if(g.mode!=='floor'&&!alive(g).some(p=>p.id===g.holder)){
   g.holder=choose(g,alive(g))?.id||null;g.transferAt=now+900;
   if(g.mode==='bomb')g.fuseAt=now+8000;
 }
 if(alive(g).length<=1){finish(g,now);return g}
 const end=Math.min(now,g.endAt);
 // Bounded by at most 900 fixed steps even after prolonged inactivity.
 while(g.stepAt+STEP<=end&&!g.finished){g.stepAt+=STEP;step(g,g.stepAt)}
 if(now>=g.endAt&&!g.finished)finish(g,g.endAt);
 return g;
}
export function actionArena(g,id,input,now){
 if(!g||!Number.isFinite(now))throw Error('Partida inválida.');
 tickArena(g,now);
 const p=g.players.find(x=>x.id===id);
 if(!p||p.bot||p.left)throw Error('Jugador no habilitado.');
 if(g.finished||p.eliminated||now<g.startAt)return false;
 if(input?.kind==='move'){
   let dx=input.dx,dy=input.dy??input.dz;
   if(typeof dx!=='number'||typeof dy!=='number'||!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dx)>1||Math.abs(dy)>1)throw Error('Movimiento inválido.');
   [p.dx,p.dy]=vector(dx,dy);p.inputUntil=now+670;
 }else if(input?.kind==='special'){
   if(g.mode==='floor'){
     if(now-p.specialAt<1500)return false;
     p.specialAt=now;p.jumpUntil=now+490;
     newEvent(g,'jump',now,{id});
   }else if(g.mode==='bomb'&&g.holder===id){
     const near=alive(g).filter(x=>x.id!==id&&distance(p,x)<1.65).sort((a,b)=>distance(a,p)-distance(b,p))[0];
     if(near&&handoff(g,near,now,true)){g.seq++;return true}
     if(now-p.specialAt<2600)return false;p.specialAt=now;p.boostUntil=now+420;
   }else if(g.mode==='crown'&&g.holder!==id){
     const h=g.players.find(x=>x.id===g.holder&&!x.eliminated);
     if(h&&distance(p,h)<1.55&&handoff(g,p,now,true)){g.seq++;return true}
     if(now-p.specialAt<2600)return false;p.specialAt=now;p.boostUntil=now+420;
   }else{
     if(now-p.specialAt<2600)return false;p.specialAt=now;p.boostUntil=now+420;
   }
 }else throw Error('Acción de arena inválida.');
 g.seq++;return true;
}
export function leaveArena(g,id,now){
 if(!g||g.finished)return;
 tickArena(g,now);const p=g.players.find(x=>x.id===id);if(!p||p.eliminated)return;
 eliminate(g,p,now,'leave');
 if(g.holder===id){
   const next=choose(g,alive(g));g.holder=next?.id||null;g.transferAt=now+900;
   if(g.mode==='bomb')g.fuseAt=now+8000;
 }
 if(alive(g).length<=1)finish(g,now);else g.seq++;
}
export function publicArena(g,id,now){
 if(!g)return null;
 return {mode:g.mode,startAt:g.startAt,endAt:g.endAt,seq:g.seq,finished:g.finished,winners:[...g.winners],stepAt:g.stepAt,size:g.size,
   holder:g.holder,transferAt:g.transferAt,fuseAt:g.fuseAt,event:g.event,tiles:g.tiles?[...g.tiles]:null,pads:g.pads?.map(p=>({...p}))||[],
   players:g.players.map(p=>({id:p.id,name:p.name,look:p.look,bot:p.bot,left:!!p.left,score:p.score,eliminated:p.eliminated,eliminatedAt:p.eliminatedAt,
     x:p.x,y:p.y,vx:p.vx,vy:p.vy,carryMs:p.carryMs,passes:p.passes,touched:p.touched,jumpUntil:p.jumpUntil,boostUntil:p.boostUntil,specialAt:p.specialAt}))};
}
