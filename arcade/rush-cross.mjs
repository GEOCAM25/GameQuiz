import {crossCourseV3,crossObstaclesV3,createCrossV3,tickCrossV3,actionCrossV3,publicCrossV3} from './cross-modern.mjs';
// Cruz(a) el caos: fixed-step, server-owned hop physics. Coordinates are in
// tiles; moving obstacles share the same seeded course on all devices.
export const CROSS_WIDTH=9;
export const CROSS_FINISH=24;
export const CROSS_STEP=60;
export const CROSS_HOP_MS=220;
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const mod=(n,m)=>((n%m)+m)%m;
const baseColors=['#ef5967','#ffd36a','#72ddea','#a98df3','#5ee3b2','#fe945b'];
// Four progressively livelier districts; course geometry still has 24 fair steps.
export const CROSS_DISTRICTS=Object.freeze([
 {name:'Barrio del sol',icon:'☀️',label:'Mira el tráfico'},
 {name:'Canales turquesa',icon:'🌊',label:'Salta sobre las balsas'},
 {name:'Avenida neón',icon:'🌆',label:'Tráfico acelerado'},
 {name:'Puente arcoíris',icon:'🌈',label:'Último desafío'}
]);
export const crossDistrict=lane=>Math.min(3,Math.max(0,Math.floor(lane/6)));
function random(seed){let n=(Number(seed)||1)>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
export function crossCourse(seed,version=2,route='random',pace='normal'){
 if(version===3)return crossCourseV3(seed,route,pace);
 const rand=random(seed);
 const types=['park','road','road','park','river','river','park','road','road','park','river','river','park','road','road','road','park','river','river','river','park','road','road','river','finish'];
 return types.map((type,y)=>{
  const district=crossDistrict(y),variant=(Math.imul((Number(seed)||1)^y,2654435761)>>>29)%3;
  if(type==='park'||type==='finish')return {type,y,variant:version===1?y%3:variant,district};
  const river=type==='river',speed=(river?.66:1.02)+y*.027+rand()*.24;
  const dir=(y+Math.floor(rand()*2))%2?1:-1,offset=rand()*8,spacing=river?4.6:5.8+rand()*.6;
  const length=river?2.85+rand()*.30:(y>12?1.8:1.5)+rand()*.35,color=baseColors[Math.floor(rand()*baseColors.length)];
  // The preview and physics both use these very same seeded values. Trucks
  // have a longer collider; cars accelerate gently in later districts.
  const vehicle=river?(variant===1?'raft':'log'):variant===1&&y>6?'truck':variant===2?'taxi':'car';
  return {type,y,district,variant,vehicle,dir,speed,offset,spacing,length:length+(version!==1&&vehicle==='truck'?.42:0),color,trafficWave:version===1||river||y<7?0:.16+district*.045,phase:offset*.8};
 });
}
export function crossObstacles(lane,elapsed){
 if(lane?.modern)return crossObstaclesV3(lane,elapsed);
 if(!['road','river'].includes(lane?.type))return [];
 const seconds=Math.max(0,elapsed)/1000,phase=lane.phase||0,amp=lane.trafficWave||0;
 // Integrate a smooth periodic velocity wave analytically. Deterministic
 // across polling rates, with continuous positions (never teleporting).
 const distance=seconds*lane.speed+(lane.type==='road'?amp*(Math.sin(seconds*1.25+phase)-Math.sin(phase)):0);
 const start=mod(lane.offset+distance*lane.dir,lane.spacing);
 const arr=[];
 for(let x=start-lane.spacing;x<CROSS_WIDTH+lane.spacing;x+=lane.spacing){
  if(x+lane.length<0||x>CROSS_WIDTH)continue;
  arr.push({x,len:lane.length});
 }
 return arr;
}
function overlaps(lane,x,elapsed,margin=.16){
 return crossObstacles(lane,elapsed).some(o=>x>=o.x+margin&&x<=o.x+o.len-margin);
}
function legalLanding(g,y,x,at){
 if(x<.24||x>CROSS_WIDTH-.24)return false;
 const lane=g.lanes[y],elapsed=at-g.startAt;
 if(lane.type==='road')return !overlaps(lane,x,elapsed,-.18);
 if(lane.type==='river')return overlaps(lane,x,elapsed,.17);
 return true;
}
function participant(p,i,at){
 const startX=([4.5,3.5,5.5,2.5,6.5,1.5,7.5,.5,8.5])[i%9];
 return {...p,id:String(p.id),name:String(p.name??'Jugador').slice(0,30),bot:!!p.bot,score:0,x:startX,lane:0,best:0,checkpoint:0,checkpointX:startX,misses:0,finishAt:null,respawnAt:0,nextMoveAt:at,hopAt:0,hopFrom:null,lastEvent:null};
}
export function createCross(mode,players,seed,startAt,endAt,solo=false,version=2){
 if(version===3||version?.version===3)return createCrossV3(mode,players,seed,startAt,endAt,solo,version===3?'random':version);
 if(mode!=='cross')throw Error('Juego desconocido.');
 if(!Array.isArray(players)||!players.length)throw Error('Se necesita un jugador.');
 const seats=players.map((p,i)=>participant({id:p.id,name:p.name,look:p.look,avatar:p.avatar,bot:p.bot},i,startAt));
 if(solo&&!seats.some(p=>p.bot)&&seats.length===1){
  const bots=[['cross-bot-sprint','Nube','c3'],['cross-bot-spark','Chispa','c1'],['cross-bot-leaf','Menta','c9']];
  bots.forEach(([id,name,character],i)=>seats.push(participant({id,name,look:{character,color:'#70c8a1',outfit:'Sudadera',accessory:'none'},bot:true},i+1,startAt+180+i*230)));
 }
 return {mode,seed,startAt,endAt,seq:0,finished:false,winners:[],players:seats,lanes:crossCourse(seed,version),simAt:startAt};
}
const isFinished=p=>p.finishAt!==null;
function points(g,p){
 if(isFinished(p))return 2400+100+Math.max(0,Math.floor((g.endAt-p.finishAt)/100))*5;
 return Math.max(0,p.best*100-p.misses*12);
}
function crash(g,p,at,cause){
 if(p.respawnAt||isFinished(p))return;
 p.misses++;p.score=points(g,p);p.respawnAt=at+780;
 p.nextMoveAt=p.respawnAt+180;p.lastEvent={kind:cause,at};
}
function move(g,p,dir,at){
 const dx=dir==='left'?-1:dir==='right'?1:0,dy=dir==='up'?1:dir==='down'?-1:0;
 const y=clamp(p.lane+dy,0,CROSS_FINISH),x=clamp(p.x+dx,.5,CROSS_WIDTH-.5);
 if(y===p.lane&&x===p.x)return false;
 p.hopFrom={x:p.x,lane:p.lane};p.hopAt=at;p.nextMoveAt=at+CROSS_HOP_MS;
 p.x=x;p.lane=y;
 if(!legalLanding(g,y,x,at)){
  crash(g,p,at,g.lanes[y].type==='river'?'splash':'crash');return true;
 }
 if(y>p.best){p.best=y;p.lastEvent={kind:'advance',at};p.score=points(g,p)}
 if(g.lanes[y].type==='park'&&y>p.checkpoint){p.checkpoint=y;p.checkpointX=x;p.lastEvent={kind:'checkpoint',at}}
 if(y===CROSS_FINISH){p.finishAt=at;p.score=points(g,p);p.lastEvent={kind:'finish',at}}
 return true;
}
function botMove(g,p,at){
 // Bots take safe gaps instead of moving blindly. A tiny deterministic delay
 // creates different personalities without changing the human course.
 const future=at+130;
 let dir=null;
 if(p.lane<CROSS_FINISH&&legalLanding(g,p.lane+1,p.x,future)&&legalLanding(g,p.lane+1,p.x,at))dir='up';
 else{
  const sidePref=(p.id.charCodeAt(p.id.length-1)+Math.floor(at/1900)+p.lane)%2?'left':'right';
  for(const d of [sidePref,sidePref==='left'?'right':'left']){
   const x=clamp(p.x+(d==='left'?-1:1),.5,CROSS_WIDTH-.5);
   if(x!==p.x&&legalLanding(g,p.lane,x,at)&&legalLanding(g,p.lane+1,x,future)){dir=d;break}
  }
  if(!dir&&g.lanes[p.lane].type==='river'&&p.lane>0&&legalLanding(g,p.lane-1,p.x,at))dir='down';
 }
 if(dir)move(g,p,dir,at);
 p.nextMoveAt=at+320+(p.id.charCodeAt(p.id.length-1)%4)*45;
}
function settle(g){
 if(g.finished)return false;
 if(g.simAt<g.endAt&&!g.players.every(p=>isFinished(p)||p.left))return false;
 g.finished=true;
 const active=g.players.filter(p=>!p.left);
 const best=Math.max(...active.map(p=>p.score),0);
 g.winners=active.filter(p=>p.score===best).map(p=>p.id);
 g.seq++;
 return true;
}
export function tickCross(g,now){
 if(g?.crossRules===3)return tickCrossV3(g,now);
 if(!g||g.finished||!Number.isFinite(now)||now<g.startAt)return false;
 const limit=Math.min(now,g.endAt);let changed=false;
 for(let at=g.simAt+CROSS_STEP;at<=limit;at+=CROSS_STEP){
  g.simAt=at;changed=true;
  for(const p of g.players){
   if(p.left||isFinished(p))continue;
   if(p.respawnAt){
    if(at>=p.respawnAt){p.respawnAt=0;p.x=p.checkpointX;p.lane=p.checkpoint;p.hopAt=0;p.hopFrom=null;p.lastEvent={kind:'return',at}}
    continue;
   }
   const lane=g.lanes[p.lane];
   // Logs drift underneath the player, making prolonged waiting risky.
   if(lane.type==='river')p.x+=lane.dir*lane.speed*CROSS_STEP/1000;
   if(!legalLanding(g,p.lane,p.x,at)){crash(g,p,at,lane.type==='river'?'splash':'crash');continue}
   if(p.bot&&at>=p.nextMoveAt)botMove(g,p,at);
  }
  if(g.players.every(p=>isFinished(p)||p.left))break;
 }
 if(now>=g.endAt)g.simAt=g.endAt;
 if(changed)g.seq++;
 return settle(g)||changed;
}
export function actionCross(g,id,input,now){
 if(g?.crossRules===3)return actionCrossV3(g,id,input,now);
 if(!input||input.kind!=='move'||!['up','down','left','right'].includes(input.dir))throw Error('Movimiento inválido.');
 if(!g||g.finished||!Number.isFinite(now)||now<g.startAt||now>=g.endAt)throw Error('La carrera no está activa.');
 tickCross(g,now);
 const p=g.players.find(p=>p.id===id&&!p.bot&&!p.left);
 if(!p||g.finished||isFinished(p)||p.respawnAt||now<p.nextMoveAt)return false;
 const changed=move(g,p,input.dir,Math.max(g.simAt,now));
 if(changed)g.seq++;
 settle(g);
 return changed;
}
export function publicCross(g,id,now){
 if(g?.crossRules===3)return publicCrossV3(g,id);
 if(!g)return null;
 tickCross(g,now);
 return {mode:g.mode,startAt:g.startAt,endAt:g.endAt,simAt:g.simAt,seq:g.seq,finished:g.finished,winners:[...g.winners],width:CROSS_WIDTH,finish:CROSS_FINISH,
  lanes:g.lanes.map(l=>({...l})),players:g.players.map(p=>({id:p.id,name:p.name,look:p.look,avatar:p.avatar,bot:p.bot,left:!!p.left,score:p.score,x:p.x,lane:p.lane,best:p.best,misses:p.misses,checkpoint:p.checkpoint,finishAt:p.finishAt,respawnAt:p.respawnAt,hopAt:p.hopAt,hopFrom:p.hopFrom,lastEvent:p.lastEvent}))};
}
