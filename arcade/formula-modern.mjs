// Fórmula GP remaster: race state and standings are independent of frame rate.
// Original four circuits/legacy simulation remain importable in formula.mjs.
import {tracks,grid,cupGrid,clamp,GP_DIFFICULTIES,gpDrivers} from './formula.mjs';
export const GP_STEP=1/90;
export const GP_RACE_MODES=Object.freeze({sprint:{name:'Sprint · 1 vuelta',laps:1,rivals:true},standard:{name:'Gran Premio · 3 vueltas',laps:3,rivals:true},endurance:{name:'Resistencia · 5 vueltas',laps:5,rivals:true},time:{name:'Contrarreloj · 1 vuelta',laps:1,rivals:false}});
export const GP_CUP_COUNT=4;
export const gpMode=k=>Object.hasOwn(GP_RACE_MODES,k)?k:'standard';
export const gpDifficulty=k=>Object.hasOwn(GP_DIFFICULTIES,k)?k:'normal';
const seedUnit=(seed,id)=>{let n=(Number(seed)>>>0)^Math.imul(id+1,0x9e3779b9);n=Math.imul(n^(n>>>16),0x7feb352d);return ((n^(n>>>15))>>>0)/4294967296};
const finite=(v,d=0)=>Number.isFinite(v)?v:d,move=(v,target,rate,dt)=>v+clamp(target-v,-rate*dt,rate*dt);
export function createGP(track,{difficulty='normal',mode='standard',cupStage=null,seed=1}={}){
 difficulty=gpDifficulty(difficulty);mode=cupStage!=null?'standard':gpMode(mode);
 const cfg=GP_RACE_MODES[mode],legacy=cupStage!=null?cupGrid(track,difficulty,clamp(cupStage,0,GP_CUP_COUNT-1)):grid(track,difficulty);
 return {...legacy,rules:2,mode,difficulty,trackIndex:Math.max(0,tracks.findIndex(t=>t.name===track.name)),cup:cupStage!=null,lapsTarget:cfg.laps,length:track.length,distanceTarget:track.length*cfg.laps,seed:(Number(seed)>>>0)||1,
  rivals:cfg.rivals?legacy.rivals.map((r,i)=>({...r,targetX:r.x,style:seedUnit(seed,i),yaw:0,finishAt:null,laps:[],lapStart:0,passCooldown:0,collisionCooldown:0})):[],
  finishAt:null,events:[],seq:0,wallCooldown:0,rivalCooldown:0,boostCooldown:0,boostLocked:false,stuck:0,offTime:0,peakSpeed:0,boostTime:0,contacts:0,overtakes:0,cleanLaps:0,currentLapContacts:0,currentLapOff:0,bestLap:null,travel:0,manualInputs:0,manualSeconds:0,finishedOrder:null,lastRank:cfg.rivals?6:1,contactRivals:[],sectorIndex:0,sectorStart:0,sectorHistory:[],sectorBest:[null,null,null],reason:null,lastInput:{gas:false,brake:false,boost:false,steer:0}};
}
function event(g,kind,data={}){const e={seq:++g.seq,kind,time:g.time,...data};g.events.push(e);if(g.events.length>20)g.events.shift();return e}
const rankKey=c=>c.finishAt==null?[1,-c.d,c.id??5]:[0,c.finishAt,c.id??5];
export function compareGP(a,b){const A=rankKey(a),B=rankKey(b);return A[0]-B[0]||A[1]-B[1]||A[2]-B[2]}
export function gpOrder(g){if(!g.rivals.length)return[5];if(g.finishedOrder)return [...g.finishedOrder];return [...g.rivals,{id:5,d:g.d,finishAt:g.finishAt}].sort(compareGP).map(r=>r.id)}
export function gpPosition(g){return gpOrder(g).indexOf(5)+1}
export function gpFinishResults(g){
 if(g.finishAt==null)return [];
 const cars=[...g.rivals,{id:5,d:g.d,finishAt:g.finishAt}].sort(compareGP);
 const first=cars[0]?.finishAt;
 return cars.map((r,i)=>({id:r.id,position:i+1,time:r.finishAt,delta:r.finishAt==null||first==null?null:Math.max(0,r.finishAt-first)}));
}
export const gpResultScore=(mode,laps,timeMs,pos)=>{const avg=timeMs/1000/Math.max(1,laps);return mode==='time'?Math.max(0,Math.round(1500-avg*22)):(7-pos)*250+Math.max(0,Math.round(800-avg*12))};
function crossing(oldD,newD,oldTime,dt,line){return oldTime+clamp((line-oldD)/Math.max(1e-9,newD-oldD),0,1)*dt}
function addLap(car,track,oldD,newD,oldTime,dt,target){
 while(car.laps.length<target&&newD>=track.length*(car.laps.length+1)){
  const at=crossing(oldD,newD,oldTime,dt,track.length*(car.laps.length+1));const lap=at-car.lapStart;car.laps.push(lap);car.lapStart=at;
  if(car.laps.length===target){car.finishAt=at;car.d=track.length*target;car.v=0;break;}
 }
}
// Physical proximity wraps around the circuit even when cars are on different laps.
export function gpTrackDelta(a,b,length){const raw=b-a;return ((raw+length*.5)%length+length)%length-length*.5}
function desiredLane(track,r){
 const bend=track.at(r.d+Math.max(12,r.v*.7)).curve;
 // Outside/inside line is subtle: no teleport and no lane beyond racing surface.
 return clamp([-2.2,2.2,-1.45,1.45,0][r.id]+clamp(-bend*52,-1.1,1.1)+Math.sin(r.id*2.11+r.d/95+r.style*2)*.55,-3.8,3.8);
}
function rivalTick(track,g,dt,oldTime,includePlayer=true){
 const cars=g.rivals,active=cars.filter(r=>r.finishAt==null);
 // All decisions observe the same prior snapshot, avoiding an array-order edge.
 const snapshots=active.map(r=>({...r}));if(includePlayer&&g.finishAt==null)snapshots.push({id:5,d:g.d,x:g.x,v:g.v});
 for(const r of active){
  r.passCooldown=Math.max(0,r.passCooldown-dt);r.collisionCooldown=Math.max(0,r.collisionCooldown-dt);
  const traffic=snapshots.filter(q=>q.id!==r.id).map(q=>({...q,gap:gpTrackDelta(r.d,q.d,track.length)}));
  const lead=traffic.filter(q=>q.gap>0&&q.gap<19&&Math.abs(q.x-r.x)<2.15).sort((a,b)=>a.gap-b.gap||a.id-b.id)[0];
  const road=track.at(r.d),base=clamp(road.brake*r.skill*(g.difficulty==='rookie'?.98:g.difficulty==='normal'?(g.mode==='endurance'?1.18:g.mode==='standard'?1.15:1.12):1.14),19,g.difficulty==='rookie'?94:g.difficulty==='normal'?(g.mode==='endurance'?97:95):99),lane=desiredLane(track,r);
  let target=base;
  if(lead){const free=[-3.3,0,3.3].filter(x=>Math.abs(x-r.x)>1.65&&!traffic.some(q=>Math.abs(q.gap)<9&&Math.abs(q.x-x)<2.25));
   if(free.length&&!r.passCooldown&&lead.v<base*.99){r.targetX=free.sort((a,b)=>Math.abs(a-lane)-Math.abs(b-lane)||a-b)[0];r.passCooldown=1.25;}
   else if(Math.abs(lead.x-r.targetX)<1.9)target=Math.min(base,Math.max(12,lead.v+(lead.gap-5)*.75));
  }else if(!r.passCooldown)r.targetX=lane;
  r.x=move(r.x,clamp(r.targetX,-4.2,4.2),2.65+Math.min(2,r.v*.025),dt);r.yaw=clamp((r.targetX-r.x)*.063,-.15,.15);
  const old=r.d;r.v=move(r.v,target,r.v>target?22:10+4*r.skill,dt);r.d+=r.v*dt;
  addLap(r,track,old,r.d,oldTime,dt,g.lapsTarget);
 }
}
function settleRivals(track,g){
 if(!g.rivals.length){g.finishedOrder=[5];return;}
 let t=g.time,remaining=0;
 // Run only the opponents after the driver's chequered flag; positions in
 // a championship use actual crossing times, not distance after finishing.
 while(g.rivals.some(r=>r.finishAt==null)&&remaining<240){rivalTick(track,g,GP_STEP,t,false);t+=GP_STEP;remaining+=GP_STEP;}
 g.finishedOrder=[...g.rivals,{id:5,d:g.d,finishAt:g.finishAt}].sort(compareGP).map(r=>r.id);
}
function inputSafe(i={}){return {gas:i.gas===true,brake:i.brake===true,boost:i.boost===true,assist:i.assist===true,manual:i.manual!==false,steer:clamp(finite(i.steer),-1,1)}}
export function driveGP(track,g,input,dt=GP_STEP){
 if(!g||g.finish||!Number.isFinite(dt)||dt<=0||dt>.06)return false;const i=inputSafe(input),oldTime=g.time,oldD=g.d,v=g.v;
 g.time+=dt;g.hit=Math.max(0,g.hit-dt);g.wallCooldown=Math.max(0,g.wallCooldown-dt);g.rivalCooldown=Math.max(0,g.rivalCooldown-dt);g.boostCooldown=Math.max(0,g.boostCooldown-dt);
 if(i.manual&&(Math.abs(i.steer)>.04||i.gas||i.brake||i.boost)){g.manualInputs++;g.manualSeconds+=dt}g.lastInput={...i};
 const road=track.at(g.d),energy=g.energy;
 if(!i.boost&&g.energy>=12&&g.boostCooldown<=0)g.boostLocked=false;
 if(energy<1){g.boostLocked=true;g.boostCooldown=.55;}
 g.boosting=i.boost&&!g.boostLocked&&i.gas&&!i.brake&&!g.off&&v>14&&energy>=1;
 g.energy=clamp(energy+(g.boosting?-25:i.brake?23:Math.abs(road.curve)<.006?8:3.5)*dt,0,100);if(g.boosting)g.boostTime+=dt;
 const top=g.boosting?103:91,accel=i.gas?17*(1-(v/top)**2)+(g.boosting?9:0):-(4.5+v*.032);
 const dirt=g.off?Math.max(0,v-15)*1.55+6:0;
 let braking=i.brake?25+Math.min(8,v*.10):0;
 const assist=i.assist?(g.difficulty==='rookie'?.86:g.difficulty==='normal'?.64:.40):0;
 // Limited safety brake only when the driver enabled assistance, never a
 // hidden full autopilot. Manual brakes remain stronger.
 if(assist&&i.gas&&v>road.brake+4)braking=Math.max(braking,(v-road.brake)*.65*assist);
 g.v=clamp(v+(accel-braking-dirt)*dt,0,g.boosting?103:Math.max(91,v-dt*13));
 const drift=road.curve*g.v*g.v;if(Math.abs(drift)>68)g.v=Math.max(0,g.v-dt*24);
 const ds=g.v*dt;
 // Road curvature feed-forward helps a novice keep roughly on line,
 // while a deliberate steering input still controls the monoplaza.
 const lock=Math.min(.075,143/(g.v*g.v+1))*(g.off?.72:1);
 const feed=clamp(road.curve/Math.max(.0005,lock),-1,1);
 const correction=clamp(-g.x*.095-g.yaw*1.15,-.72,.72);
 const applied=clamp(i.steer+assist*(1-Math.abs(i.steer)*.65)*(feed+correction),-1,1);
 g.steer=move(g.steer,applied,9,dt);
 const forward=Math.max(0,ds*Math.cos(g.yaw)),a=track.sample(g.d),b=track.sample(g.d+forward);
 const curve=Math.atan2(a.dx*b.dz-a.dz*b.dx,a.dx*b.dx+a.dz*b.dz);
 g.yaw=clamp(g.yaw+g.steer*lock*ds-curve,-.82,.82);
 if(assist)g.yaw*=Math.exp(-dt*(1.4+assist*3.1));else if(Math.abs(curve)<.0001&&Math.abs(g.yaw)<.12)g.yaw*=Math.exp(-dt*2.5);
 g.x+=ds*Math.sin(g.yaw);g.off=Math.abs(g.x)>5.55;
 if(g.off){g.offTime+=dt;g.currentLapOff+=dt;}
 // Contact with barriers rebounds instead of freezing the car indefinitely.
 if(Math.abs(g.x)>8.25){const side=Math.sign(g.x);g.x=side*8.18;g.yaw=-side*Math.max(.10,Math.abs(g.yaw)*.46);g.v*=.44;g.boosting=false;g.wall=side;g.hit=.42;if(g.wallCooldown<=0){g.collisions++;g.contacts++;g.currentLapContacts++;event(g,'wall',{side});g.wallCooldown=.6;}}
 if(g.wall&&Math.abs(g.x)<7.7)g.wall=0;
 g.stuck=g.v<2&&i.gas&&Math.abs(g.x)>7.65?g.stuck+dt:0;
 if(g.stuck>1.2&&assist){g.x=clamp(g.x,-6.8,6.8);g.yaw=-Math.sign(g.x)*.14;g.v=7;g.wall=0;g.stuck=0;event(g,'recover');}
 g.d=Math.max(oldD,oldD+forward);
 rivalTick(track,g,dt,oldTime);
 g.contactRivals=g.contactRivals.filter(id=>{const r=g.rivals.find(v=>v.id===id);return r&&r.finishAt==null&&Math.abs(gpTrackDelta(g.d,r.d,track.length))<6.5&&Math.abs(r.x-g.x)<2.65});
 for(const r of g.rivals){if(r.finishAt!=null)continue;
  const delta=gpTrackDelta(g.d,r.d,track.length),side=r.x-g.x;
  if(Math.abs(delta)<4.7&&Math.abs(side)<1.9){
   // Contact may slow either car, but distance never jumps backwards.
   if(g.rivalCooldown<=0&&!g.contactRivals.includes(r.id)){g.contactRivals.push(r.id);const gap=Math.max(.18,1.9-Math.abs(side));g.x=clamp(g.x-Math.sign(side||((r.id%2)?1:-1))*gap*.35,-8.18,8.18);g.yaw-=Math.sign(side||1)*.05;g.v=Math.min(g.v,Math.max(8,r.v*.91));g.hit=.28;g.contacts++;g.currentLapContacts++;g.rivalCooldown=.65;event(g,'contact',{rival:r.id});}
  }
 }
 g.travel+=g.d-oldD;g.peakSpeed=Math.max(g.peakSpeed,g.v);
 while(g.sectorIndex<g.lapsTarget*3&&g.d>=track.length*(g.sectorIndex+1)/3){const line=track.length*(g.sectorIndex+1)/3,at=crossing(oldD,g.d,oldTime,dt,line),seconds=at-g.sectorStart,sector=g.sectorIndex%3;g.sectorHistory.push({lap:Math.floor(g.sectorIndex/3)+1,sector:sector+1,seconds});const previous=g.sectorBest[sector],delta=previous==null?null:seconds-previous;
 g.sectorBest[sector]=previous==null?seconds:Math.min(previous,seconds);g.sectorStart=at;g.sectorIndex++;event(g,'sector',{sector:sector+1,seconds,delta,personalBest:previous==null||seconds<previous});}
 const before=g.laps.length;addLap(g,track,oldD,g.d,oldTime,dt,g.lapsTarget);
 if(g.laps.length>before){const lap=g.laps.at(-1);g.bestLap=g.bestLap==null?lap:Math.min(g.bestLap,lap);if(g.currentLapContacts===0&&g.currentLapOff<.6)g.cleanLaps++;event(g,'lap',{lap:g.laps.length,seconds:lap,clean:g.currentLapContacts===0&&g.currentLapOff<.6});g.currentLapContacts=0;g.currentLapOff=0;}
 const rank=gpPosition(g);if(rank<g.lastRank){g.overtakes+=g.lastRank-rank;event(g,'pass',{rank});}g.lastRank=rank;
 if(g.finishAt!=null){g.finish=true;g.reason='finish';g.time=g.finishAt;settleRivals(track,g);event(g,'finish',{rank:gpPosition(g)});}
 return true;
}
export function gpParticipated(g){return (g.manualSeconds??0)>=.22&&g.travel>1}
export function gpTelemetry(g){return{rules:2,mode:g.mode,difficulty:g.difficulty,track:g.trackIndex,cup:g.cup,laps:g.laps.length,timeMs:Math.round(g.time*1000),bestLapMs:g.bestLap==null?null:Math.round(g.bestLap*1000),position:gpPosition(g),cleanLaps:g.cleanLaps,collisions:g.contacts,offMs:Math.round(g.offTime*1000),peakKmh:Math.round(g.peakSpeed*3.6),boostMs:Math.round(g.boostTime*1000),overtakes:g.overtakes,opponents:g.rivals.length,sectors:g.sectorBest.map(s=>s==null?null:Math.round(s*1000)),participated:gpParticipated(g)};}
export function gpClockText(seconds){const ms=Math.max(0,Math.round(finite(seconds)*1000));return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');}
// Approximate live gap from current track distance and pace; final order uses
// crossing timestamps instead. Not a certified split against a rival.
export function gpLiveGap(g){
 if(!g.rivals.length)return {kind:'solo',seconds:null};
 if(g.finishAt!=null&&g.finishedOrder){
  const results=gpFinishResults(g),mine=results.find(r=>r.id===5);
  if(mine.position===1)return {kind:'finishLead',seconds:results[1]?.delta??null};
  return {kind:'finishBehind',seconds:mine.delta};
 }
 const ahead=g.rivals.filter(r=>r.finishAt!=null||r.d>g.d).sort((a,b)=>a.d-b.d);
 if(ahead.length){const nearest=ahead[0];return {kind:'ahead',seconds:Math.max(0,nearest.d-g.d)/Math.max(18,(nearest.v+g.v)*.5)};}
 const behind=g.rivals.filter(r=>r.finishAt==null).sort((a,b)=>b.d-a.d)[0];return {kind:'lead',seconds:behind?Math.max(0,g.d-behind.d)/Math.max(18,(behind.v+g.v)*.5):null};
}

// Hysteresis keeps the resolution from flickering. Long pauses are not
// interpreted as a slow renderer. Unit tests cover downgrade and recovery.
export function gpRenderBudget(state,delta){
 const q=Number.isFinite(state?.scale)?clamp(state.scale,.55,1):1;
 if(!Number.isFinite(delta)||delta<=0||delta>250)return {scale:q,average:0,slow:0,fast:0};
 const avg=state?.average?state.average*.9+delta*.1:delta;
 let slow=avg>32?(state?.slow||0)+1:0,fast=avg<19?(state?.fast||0)+1:0;
 let scale=q;
 if(slow>=30){scale=Math.max(.55,Math.round((q-.15)*100)/100);slow=fast=0}
 else if(fast>=180){scale=Math.min(1,Math.round((q+.1)*100)/100);slow=fast=0}
 return {scale,average:avg,slow,fast};
}

export function gpVisualMotion(car,player,reduced=false){
 const own=car===player,steer=own?clamp(finite(player.steer),-1,1):clamp(finite(car.yaw)*5,-1,1);
 const pitch=own?(player.lastInput?.brake ? .045 : player.boosting ? -.025 : player.lastInput?.gas ? -.009 : 0):0;
 return {frontYaw:-steer*.27,roll:reduced?0:-steer*.045,pitch:reduced?0:pitch,bump:reduced?0:own&&player.off?Math.sin(player.time*39)*Math.min(.035,player.v*.0018):0};
}
