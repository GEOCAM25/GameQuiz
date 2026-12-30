import {startModernPool,tickModernPool,modernPoolAction,leaveModernPool,modernPoolTargets} from './pool-modern.mjs'
// Shared fixed-step table simulation. The server accepts only aim/power and cue placement.
export const POOL_W=1000,POOL_H=500,POOL_R=11.5;
export const POOL_POCKETS=[[0,0],[500,0],[1000,0],[0,500],[500,500],[1000,500]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pocketed=b=>b.down;
const groupFor=n=>n===8?'black':n<8?'solids':'stripes';
export function rackPool(variant='normal'){
 const balls=[{id:0,x:250,y:250,down:false}];
 const ids=variant==='quick'?[1,2,3,4,5,6,7]:[1,10,4,14,8,5,12,2,11,7,6,13,3,15,9];
 for(let row=0,i=0;i<ids.length;row++)for(let col=0;col<=row&&i<ids.length;col++,i++){
   balls.push({id:ids[i],x:690+row*20.6,y:250+(col-row/2)*23.8,down:false})
 }
 return balls.sort((a,b)=>a.id-b.id)
}
export function legalCue(balls,x,y){
 return Number.isFinite(x)&&Number.isFinite(y)&&x>=POOL_R+2&&x<=POOL_W-POOL_R-2&&y>=POOL_R+2&&y<=POOL_H-POOL_R-2&&
 !POOL_POCKETS.some(([px,py])=>Math.hypot(x-px,y-py)<36)&&!balls.some(b=>b.id!==0&&!b.down&&Math.hypot(x-b.x,y-b.y)<POOL_R*2+.5)
}
function resetCue(balls){
 const cue=balls.find(b=>b.id===0);
 for(let x=250;x<960;x+=35)for(const y of [250,150,350,80,420])if(legalCue(balls,x,y)){Object.assign(cue,{x,y,down:false});return}
}
function resetBlack(balls){
 const b=balls.find(b=>b.id===8)
 for(let x=690;x<960;x+=25)if(balls.every(o=>o.id===8||o.down||Math.hypot(o.x-x,o.y-250)>POOL_R*2+1)){Object.assign(b,{x,y:250,down:false});return}
}
export function simulatePool(balls,angle,power,record=true){
 if(!Number.isFinite(angle)||Math.abs(angle)>Math.PI*4||!Number.isFinite(power)||power<.04||power>1)throw Error('Ajusta la dirección y potencia.')
 const B=balls.map(b=>({...b,vx:0,vy:0})),cue=B.find(b=>b.id===0),potted=[],frames=[];
 let first=null,rail=false;
 if(!cue||cue.down)throw Error('Coloca la bola blanca.')
 cue.vx=Math.cos(angle)*power*1000;cue.vy=Math.sin(angle)*power*1000;
 const frame=()=>B.map(b=>b.down?null:[Math.round(b.x*10)/10,Math.round(b.y*10)/10])
 if(record)frames.push(frame());
 let step=0;
 const dt=1/120,D=POOL_R*2;
 for(;step<1800;step++){
   for(const b of B){
     if(b.down)continue;
     b.x+=b.vx*dt;b.y+=b.vy*dt;
     if(POOL_POCKETS.some(([x,y])=>Math.hypot(b.x-x,b.y-y)<25)){
       b.down=true;b.vx=b.vy=0;potted.push(b.id);continue;
     }
     if(b.x<POOL_R||b.x>POOL_W-POOL_R){b.x=clamp(b.x,POOL_R,POOL_W-POOL_R);b.vx*=-.80;if(first!==null)rail=true}
     if(b.y<POOL_R||b.y>POOL_H-POOL_R){b.y=clamp(b.y,POOL_R,POOL_H-POOL_R);b.vy*=-.80;if(first!==null)rail=true}
   }
   // Two passes separate overlaps before equal-mass collision impulses.
   for(let pass=0;pass<2;pass++)for(let i=0;i<B.length;i++){
     const a=B[i];if(a.down)continue;
     for(let j=i+1;j<B.length;j++){
       const b=B[j];if(b.down)continue;
       let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
       if(d>=D)continue;
       if(d<1e-5){dx=1;dy=0;d=1}
       const nx=dx/d,ny=dy/d,over=(D-d+.01)*.5;
       a.x-=nx*over;a.y-=ny*over;b.x+=nx*over;b.y+=ny*over;
       const v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
       if(v<=0)continue;
       if(first===null&&(a.id===0||b.id===0))first=a.id||b.id;
       const impulse=.97*v;a.vx-=impulse*nx;a.vy-=impulse*ny;b.vx+=impulse*nx;b.vy+=impulse*ny;
     }
   }
   let speed=0;
   for(const b of B){
     if(b.down)continue;
     const v=Math.hypot(b.vx,b.vy),scale=Math.max(0,1-92*dt/(v||1));
     b.vx*=scale;b.vy*=scale;speed=Math.max(speed,v);
   }
   if(record&&step%10===9)frames.push(frame());
   if(speed<2)break;
 }
 if(record)frames.push(frame());
 return {balls:B.map(({vx,vy,...b})=>({...b,x:clamp(b.x,POOL_R,POOL_W-POOL_R),y:clamp(b.y,POOL_R,POOL_H-POOL_R)})),potted,first,rail,frames,duration:Math.max(220,Math.round((step+1)*1000/120))}
}
export function targets(g,seat){
 if(g?.rules===2)return modernPoolTargets(g,seat);
 const grp=g.groups[seat],remaining=g.balls.filter(b=>b.id!==0&&!b.down);
 if(g.variant==='quick')return remaining;
 if(!grp)return remaining.filter(b=>b.id!==8);
 const own=remaining.filter(b=>groupFor(b.id)===grp);
 return own.length?own:remaining.filter(b=>b.id===8)
}
const nextSeat=g=>1-g.turn;
export function startPool(room,now){
 if(room.settings.poolRules===2)return startModernPool(room,now);
 const solo=room.code==='SOLO';
 if(!solo&&(room.players.length!==2||room.players.some(p=>!p.connected)))throw Error('Pool online necesita dos jugadores conectados.')
 const variant=room.settings.poolVariant==='quick'?'quick':'normal',ids=[room.players[0].id,solo?'pool-bot':room.players[1].id]
 room.pool={variant,ids,balls:rackPool(variant),groups:[null,null],points:[0,0],turn:0,seq:0,shots:0,ballInHand:false,winner:null,reason:'Tu primer tiro: rompe el triángulo.',shot:null,readyAt:now,botAt:0};
 room.phase='pool';room.history=[];room.answers={};room.index=0;room.rounds=[{id:room.code+'-pool-'+room.seed,kind:'pool',prompt:'Pool 3D'}];room.startedAt=now;room.deadline=now+60000;
 room.players.forEach(p=>{p.score=0;p.correct=0;p.streak=0;p.bestStreak=0})
}
function finishPool(room,winner,reason){
 const g=room.pool;g.winner=winner;g.reason=reason;g.seq++;room.deadline=0;room.phase='results';
 for(const p of room.players){const i=g.ids.indexOf(p.id);p.score=winner===i?1000+g.points[i]*100:g.points[i]*100;p.correct=winner===i?1:0}
 room.history=[{id:room.rounds[0].id,kind:'pool',prompt:'Pool 3D',answer:reason,explanation:reason,answers:{}}]
}
function playPool(room,angle,power,now){
 const g=room.pool,seat=g.turn,own=targets(g,seat).map(b=>b.id),breaking=g.shots===0;
 const shot=simulatePool(g.balls,angle,power);
 const potted=shot.potted.filter(n=>n!==0),scratch=shot.potted.includes(0),foul=scratch||!own.includes(shot.first)||(!shot.rail&&!potted.length);
 g.balls=shot.balls;g.shots++;g.ballInHand=false;
 let retain=false,winner=null,reason='';
 if(g.variant==='quick'){
   if(!foul){g.points[seat]+=potted.length;retain=potted.length>0;}
   // A scratch still removes pocketed object balls: no points awarded.
   if(g.points[seat]>=4)winner=seat;
   else if(g.balls.every(b=>b.id===0||b.down))winner=g.points[0]===g.points[1]?-1:g.points[0]>g.points[1]?0:1;
 }else{
   if(!foul&&!breaking&&!g.groups[seat]){
     const n=potted.find(n=>n!==8);
     if(n){g.groups[seat]=groupFor(n);g.groups[1-seat]=g.groups[seat]==='solids'?'stripes':'solids'}
   }
   for(let i=0;i<2;i++)g.points[i]=g.groups[i]?g.balls.filter(b=>b.id!==0&&b.id!==8&&b.down&&groupFor(b.id)===g.groups[i]).length:0;
   if(potted.includes(8)){
     if(breaking)resetBlack(g.balls);
     else winner=!foul&&own.length===1&&own[0]===8?seat:1-seat;
   }
   retain=!foul&&potted.some(n=>n!==8&&(!g.groups[seat]||groupFor(n)===g.groups[seat]));
 }
 if(scratch||foul){resetCue(g.balls);g.ballInHand=true;}
 reason=winner!==null?(winner===-1?'Empate en pool.':g.variant==='normal'?(winner===seat?'¡Bola 8 embocada!':'La negra entró antes de tiempo o con falta.'):'Se completaron las bolas.'):foul?(scratch?'Falta: cayó la blanca. Bola en mano.':'Falta: contacto o banda inválida. Bola en mano.') :potted.length?'Embocaste '+potted.length+' bola'+(potted.length===1?'':'s')+(retain?' · sigues jugando.':' · cambia el turno.'):'Sin embocar · cambia el turno.';
 g.shot={at:now,readyAt:now+shot.duration,frames:shot.frames,potted,seat};
 g.readyAt=g.shot.readyAt;g.next=retain&&!foul?seat:nextSeat(g);g.pendingWinner=winner;g.reason=reason;g.seq++;
 room.deadline=g.readyAt+60000;
}
function botShot(g){
 const cue=g.balls.find(b=>b.id===0),eligible=targets(g,1);
 let best=null;const candidates=[];
 for(const b of eligible)for(const [px,py] of POOL_POCKETS){
   const d=Math.hypot(px-b.x,py-b.y)||1,dx=(px-b.x)/d,dy=(py-b.y)/d,x=b.x-dx*POOL_R*2,y=b.y-dy*POOL_R*2;
   if(x<POOL_R||x>POOL_W-POOL_R||y<POOL_R||y>POOL_H-POOL_R)continue;
   const vx=x-cue.x,vy=y-cue.y,dist=Math.hypot(vx,vy),angle=Math.atan2(vy,vx);
   if(dist<2||(vx*dx+vy*dy)/dist<.15)continue;
   const obstructed=g.balls.some(o=>o.id!==0&&o.id!==b.id&&!o.down&&((o.x-cue.x)*vx+(o.y-cue.y)*vy)/(dist*dist)>0&&((o.x-cue.x)*vx+(o.y-cue.y)*vy)/(dist*dist)<1&&Math.abs((o.x-cue.x)*vy-(o.y-cue.y)*vx)/dist<POOL_R*2);
   if(obstructed)continue;
   const cost=dist+d*1.4;candidates.push({angle,power:clamp(Math.sqrt(184*(dist+d*1.5))/1000+.08,.25,.92),cost})
 }
 // The computer tests its best geometrical options against the same physics
 // as the player, preferring legal pocketing over a nearest-ball guess.
 const allowed=new Set(eligible.map(b=>b.id));
 for(const c of candidates.sort((a,b)=>a.cost-b.cost).slice(0,8))for(const factor of [1,1.22]){
   const power=clamp(c.power*factor,.2,.98),r=simulatePool(g.balls,c.angle,power,false);
   if(r.potted.includes(0)||!allowed.has(r.first))continue;
   const count=r.potted.filter(n=>allowed.has(n)).length;
   if(g.variant==='normal'&&r.potted.includes(8)&&!allowed.has(8))continue;
   const score=count*100+(r.rail?8:0)-c.cost/1000;
   if(!best||score>best.score)best={angle:c.angle,power,score};
 }
 if(best&&best.score>0)return best;
 const b=eligible.sort((a,b)=>distance(a,cue)-distance(b,cue))[0];
 return {angle:b?Math.atan2(b.y-cue.y,b.x-cue.x):0,power:.87}
}
export function tickPool(room,now){
 if(room.pool?.rules===2)return tickModernPool(room,now);
 if(room.phase!=='pool')return;
 const g=room.pool;
 if(g.shot&&now>=g.readyAt){
   g.shot=null;
   if(g.pendingWinner!==null){finishPool(room,g.pendingWinner,g.reason);return}
   g.turn=g.next;g.botAt=now+850;g.seq++;
 }
 if(!g.shot&&now>=room.deadline){g.turn=1-g.turn;g.ballInHand=true;resetCue(g.balls);g.reason='Tiempo agotado · bola en mano.';room.deadline=now+60000;g.botAt=now+850;g.seq++}
 if(!g.shot&&g.ids[g.turn]==='pool-bot'&&now>=g.botAt){const a=botShot(g);playPool(room,a.angle,a.power,now)}
}
export function poolAction(room,p,a,now){
 if(room.pool?.rules===2)return modernPoolAction(room,p,a,now);
 if(room.settings.mode!=='pool'||room.phase!=='pool')throw Error('No hay una mesa activa.')
 tickPool(room,now);
 const g=room.pool;
 if(room.phase!=='pool'||g.ids[g.turn]!==p.id||a.seq!==g.seq||g.shot)throw Error('Espera a tu turno.')
 if(a.kind==='place'){
   if(!g.ballInHand||!legalCue(g.balls,a.x,a.y))throw Error('Coloca la blanca en un espacio libre.')
   Object.assign(g.balls.find(b=>b.id===0),{x:a.x,y:a.y,down:false});g.seq++;return
 }
 if(a.kind!=='shoot')throw Error('Acción de pool inválida.')
 playPool(room,a.angle,a.power,now)
}
export function leavePool(room){
 if(room.pool?.rules===2)return leaveModernPool(room);
 if(room.phase==='pool'&&room.code!=='SOLO')finishPool(room,room.pool.ids.indexOf(room.players[0]?.id),'El rival salió de la mesa.')
}
