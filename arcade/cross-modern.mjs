// Cross v3: fixed-step deterministic course, authoritative timed jumps.
// Rendering may predict the destination but only landing awards points.
export const CROSS_V3_WIDTH=9,CROSS_V3_FINISH=24,CROSS_V3_STEP=50,CROSS_V3_HOP=220;
const W=CROSS_V3_WIDTH,F=CROSS_V3_FINISH,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mod=(v,n)=>((v%n)+n)%n;
const R='road',L='river',P='park',G='finish';
export const CROSS_ROUTES=Object.freeze({
 boulevard:{name:'Bulevar del Sol',icon:'☀️',desc:'Tráfico urbano, plazas y canales cortos.',palette:['#70bd82','#efb55b','#345c70'],lanes:[P,R,R,P,L,L,P,R,R,P,L,R,P,R,R,L,P,L,L,R,P,R,L,R,G]},
 lagoon:{name:'Islas del Turquesa',icon:'🏝️',desc:'Más balsas y corrientes entre jardines tropicales.',palette:['#60d2b6','#ffbb73','#285e77'],lanes:[P,R,L,P,L,L,P,R,L,P,L,L,P,R,L,R,P,L,L,R,P,L,R,L,G]},
 festival:{name:'Distrito Prisma',icon:'🌆',desc:'Buses, taxis y pasarelas en una ciudad de colores.',palette:['#a99ce8','#f3a6c4','#3b3a6b'],lanes:[P,R,R,P,L,R,P,R,L,P,R,L,P,R,R,R,P,L,R,L,P,R,L,R,G]}
});
export const CROSS_ROUTE_IDS=Object.keys(CROSS_ROUTES);
export const CROSS_PACES=Object.freeze({relax:{name:'Tranquilo',factor:.84,botDelay:130},normal:{name:'Normal',factor:1,botDelay:0},turbo:{name:'Turbo',factor:1.16,botDelay:-70}});
export const crossPace=k=>Object.hasOwn(CROSS_PACES,k)?k:'normal';
export const crossRoute=k=>Object.hasOwn(CROSS_ROUTES,k)?k:'random';
// Large rooms use less passive network traffic; an input still receives its immediate authoritative response.
export function crossPollInterval(g,id){const active=g?.players?.filter(p=>!p.left)||[],own=active.find(p=>p.id===id);return own?.finishAt!=null?500:active.length>12?360:active.length>6?250:155;}
function rng(seed){let n=(Number(seed)||1)>>>0;return()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
export function chooseCrossRoute(seed,route){const k=crossRoute(route);if(k!=='random')return k;let n=(Number(seed)||1)^0x8aad12;n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return CROSS_ROUTE_IDS[((n^(n>>>16))>>>0)%CROSS_ROUTE_IDS.length]}
export const CROSS_ROAD_KINDS=['car','taxi','bus','truck','motorbike','van','tractor'];
export const CROSS_RIVER_KINDS=['log','raft','ferry','turtle','lily','pontoon'];
export function crossCourseV3(seed,route,pace='normal',fair=false){
 pace=crossPace(pace);const factor=CROSS_PACES[pace].factor,selected=chooseCrossRoute(seed,route),rand=rng((seed^0x3a3b4c)>>>0),colors=['#ef5967','#ffd36a','#72ddea','#a98df3','#5ee3b2','#fe945b'];
 let rIndex=0,wIndex=0; const roadOffset=(seed>>>0)%CROSS_ROAD_KINDS.length,waterOffset=((seed>>>0)+3)%CROSS_RIVER_KINDS.length;
 return CROSS_ROUTES[selected].lanes.map((type,y)=>{
  const district=Math.min(3,Math.floor(y/6)),variant=Math.floor(rand()*4);
  if(type===P||type===G)return {type,y,variant,district,route:selected,modern:true};
  const river=type===L,vehicle=fair?(river?CROSS_RIVER_KINDS[(wIndex++ + waterOffset)%CROSS_RIVER_KINDS.length]:CROSS_ROAD_KINDS[(rIndex++ + roadOffset)%CROSS_ROAD_KINDS.length]):river?['log','raft','ferry','raft'][variant]:['car','taxi',y>=7?'bus':'car','truck'][variant];
  const speed=((river?.62:1.02)+y*(river?.021:.025)+rand()*(river?.15:.18))*factor,dir=(y+Math.floor(rand()*2))%2?1:-1;
  let length=river?(vehicle==='ferry'?3.35:3.02)+rand()*.25:(vehicle==='bus'?2.18:vehicle==='truck'?2.02:1.48)+rand()*.22;
  if(fair){const jitter=(length%1)*.2;if(vehicle==='motorbike')length=1.04+jitter;if(vehicle==='van')length=1.75+jitter;if(vehicle==='tractor')length=1.62+jitter;if(vehicle==='turtle'||vehicle==='lily')length=2.95+jitter;if(vehicle==='pontoon')length=3.38+jitter;}
  const spacing=river?length+1.42+rand()*.26:length+3.25+rand()*.45;
  const offset=rand()*spacing,trafficWave=river||y<7?0:.12+district*.035;
  return {type,y,district,variant,vehicle,dir,speed:speed*(fair?(pace==='turbo'?.87:pace==='relax'?.67:.74):1),offset,spacing,length,color:colors[Math.floor(rand()*colors.length)],trafficWave,phase:offset*.8,route:selected,modern:true};
 });
}
export function crossObstaclesV3(lane,elapsed){
 if(!lane||![R,L].includes(lane.type))return [];
 const s=Math.max(0,elapsed)/1000,d=s*lane.speed+(lane.type===R?(lane.trafficWave||0)*(Math.sin(s*1.25+(lane.phase||0))-Math.sin(lane.phase||0)):0);
 const start=mod(lane.offset+d*lane.dir,lane.spacing),out=[];
 for(let x=start-lane.spacing;x<W+lane.spacing;x+=lane.spacing)if(x+lane.length>=0&&x<=W)out.push({x,len:lane.length});
 return out;
}
export function crossLandingSafe(g,y,x,at){
 if(!Number.isFinite(x)||x<.24||x>W-.24||!Number.isInteger(y)||y<0||y>F)return false;
 const lane=g.lanes[y],obs=crossObstaclesV3(lane,at-g.startAt);
 if(lane.type===R)return !obs.some(o=>x>=o.x-.18&&x<=o.x+o.len+.18);
 if(lane.type===L)return obs.some(o=>x>=o.x+.16&&x<=o.x+o.len-.16);
 return true;
}
function candidate(g,p,dir,at){
 const dx=dir==='left'?-1:dir==='right'?1:0,dy=dir==='up'?1:dir==='down'?-1:0;
 const x=clamp(p.x+dx,.5,W-.5),lane=clamp(p.lane+dy,0,F);
 if(x===p.x&&lane===p.lane)return null;
 return {x,lane,at:at+CROSS_V3_HOP,safe:crossLandingSafe(g,lane,x,at+CROSS_V3_HOP)};
}
export function crossPreview(g,p,dir,at){
 if(!p||p.hop||p.respawnAt||p.finishAt!=null)return null;
 const lane=g.lanes[p.lane],groundAt=p.groundAt??g.simAt??at,elapsed=Math.max(0,at-groundAt);
 // Project the current before forecasting the landing; the authority applies this same ground drift at receipt.
 const projected=lane.type===L?{...p,x:p.x+lane.dir*lane.speed*elapsed/1000}:p,c=candidate(g,projected,dir,at);
 return c&&!crossLandingSafe(g,p.lane,projected.x,at)?{...c,safe:false,sourceUnsafe:true}:c;
}
function seat(p,i,startAt){return {...p,id:String(p.id),name:String(p.name??'Jugador').slice(0,30),look:p.look??null,avatar:p.avatar??null,bot:!!p.bot,x:4.5,lane:0,best:0,bestAt:startAt,checkpoint:0,checkpointX:4.5,misses:0,score:0,finishAt:null,respawnAt:0,nextMoveAt:startAt,groundAt:startAt,hop:null,hopAt:0,hopFrom:null,moveSeq:0,eventSeq:0,lastEvent:null,hops:0,safeLandings:0,roadLandings:0,riverLandings:0,nearMisses:0,checkpointCount:0,cleanRun:0,bestClean:0};}
export function createCrossV3(mode,players,seed,startAt,endAt,solo=false,config='random'){
 const route=typeof config==='string'?config:config.route,pace=crossPace(config?.pace),fair=config?.fair===true;
 if(mode!=='cross'||!players?.length||players.length>30||new Set(players.map(p=>p.id)).size!==players.length)throw Error('Se necesitan de 1 a 30 corredores distintos.');
 const chosen=chooseCrossRoute(seed,route),seats=players.map((p,i)=>seat({id:p.id,name:p.name,look:p.look,avatar:p.avatar,bot:p.bot},i,startAt));
 if(solo&&seats.length===1&&!seats[0].bot){for(const [i,id,name,char] of [[0,'cross-bot-sprint','Nube','c3'],[1,'cross-bot-spark','Chispa','c1'],[2,'cross-bot-leaf','Menta','c9']]){const b=seat({id,name,look:{character:char,color:'#70c8a1'},bot:true},i+1,startAt);b.nextMoveAt=startAt+(fair?650+i*140:250+i*180);seats.push(b)}}
 return {mode,crossRules:3,...(fair?{crossFair:true}:{}),seed,route:chosen,pace,solo:!!solo,startAt,endAt,seq:0,finished:false,winners:[],players:seats,lanes:crossCourseV3(seed,chosen,pace,fair),simAt:startAt,forfeit:false};
}
export function crossScore(g,p){if(p.finishAt!=null)return 2500+Math.max(0,Math.floor((g.endAt-p.finishAt)/60)*3)+Math.max(0,75-p.misses*10);return p.best?Math.max(0,p.best*100+Math.max(0,75-p.misses*12)):0;}
const key=(p,startAt)=>p.finishAt!=null?[0,Math.floor((p.finishAt-startAt)/60),0]:[1,-p.best,p.misses];
export function compareCrossRank(a,b,startAt=0){const x=key(a,startAt),y=key(b,startAt);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2]}
export function crossRaceRank(players,id,startAt=0){const active=players.filter(p=>!p.left),p=active.find(p=>p.id===id);return p?1+active.filter(q=>compareCrossRank(q,p,startAt)<0).length:null}
function event(p,kind,at,extra={}){p.lastEvent={seq:++p.eventSeq,kind,at,...extra}}
function crash(g,p,at,cause){
 if(p.respawnAt||p.finishAt!=null)return;
 p.misses++;p.cleanRun=0;p.score=crossScore(g,p);p.hop=null;p.respawnAt=at+830;p.nextMoveAt=p.respawnAt+80;
 event(p,cause,at,{x:p.x,lane:p.lane});p.groundAt=at;
}
function land(g,p,at){
 const to=p.hop;p.hop=null;p.x=to.x;p.lane=to.lane;p.groundAt=at;
 if(!crossLandingSafe(g,p.lane,p.x,at)){crash(g,p,at,g.lanes[p.lane].type===L?'splash':'crash');return}
 p.safeLandings++;p.cleanRun++;p.bestClean=Math.max(p.bestClean,p.cleanRun);
 const lane=g.lanes[p.lane];
 if(lane.type===R){p.roadLandings++;const close=crossObstaclesV3(lane,at-g.startAt).some(o=>Math.min(Math.abs(p.x-o.x),Math.abs(p.x-(o.x+o.len)))<.48);if(close)p.nearMisses++;}
 if(lane.type===L)p.riverLandings++;
 let kind='land';
 if(p.lane>p.best){p.best=p.lane;p.bestAt=at;kind='advance'}
 if(lane.type===P&&p.lane>p.checkpoint){p.checkpoint=p.lane;p.checkpointX=p.x;p.checkpointCount++;kind='checkpoint'}
 if(p.lane===F){p.finishAt=at;kind='finish'}
 p.score=crossScore(g,p);event(p,kind,at,{x:p.x,lane:p.lane});
}
function move(g,p,dir,at){
 const c=candidate(g,p,dir,at);if(!c)return false;
 p.hopFrom={x:p.x,lane:p.lane};p.hop={x:c.x,lane:c.lane,from:{x:p.x,lane:p.lane},at,landAt:c.at};p.hopAt=at;p.nextMoveAt=c.at;p.hops++;p.moveSeq++;
 event(p,'hop',at,{dir});return true;
}
function advanceGround(g,p,at){
 if(p.finishAt!=null||p.left||p.hop||p.respawnAt||at<=p.groundAt)return;
 const lane=g.lanes[p.lane],elapsed=at-p.groundAt;
 if(lane.type===L)p.x+=lane.dir*lane.speed*elapsed/1000;
 p.groundAt=at;
 if(!crossLandingSafe(g,p.lane,p.x,at))crash(g,p,at,lane.type===L?'splash':'crash');
}
function due(g,p,at){
 if(p.finishAt!=null||p.left)return;
 if(p.respawnAt&&p.respawnAt<=at){const r=p.respawnAt;p.respawnAt=0;p.x=p.checkpointX;p.lane=p.checkpoint;p.hopAt=0;p.hopFrom=null;p.hop=null;p.groundAt=r;event(p,'return',r,{x:p.x,lane:p.lane});}
 if(p.hop&&p.hop.landAt<=at)land(g,p,p.hop.landAt);
}
function botMove(g,p,at){
 const offset=p.id==='cross-bot-sprint'?0:p.id==='cross-bot-spark'?1:2,delay=g.crossFair?Math.max(620,810+offset*140+CROSS_PACES[g.pace].botDelay):Math.max(90,220+offset*120+CROSS_PACES[g.pace].botDelay);
 if(p.hop||p.respawnAt||at<p.nextMoveAt||p.finishAt!=null)return;
 if(g.crossFair){
  // Deliberately human-like: fixed reactions, occasional hesitation, no multi-hop prediction.
  const roll=rng(((g.seed>>>0)^Math.imul(p.hops+1,2654435761)^Math.imul(Math.floor((at-g.startAt)/50)+offset*17,1597334677))>>>0)();
  if(roll<.14){p.nextMoveAt=at+450+offset*80;return;}
  const forward=candidate(g,p,'up',at),stay=g.lanes[p.lane],stayX=p.x+(stay.type===L?stay.dir*stay.speed*.25:0);
  const safeStay=crossLandingSafe(g,p.lane,stayX,at+250);
  if(forward&&(forward.safe||(!safeStay&&roll>.95))){move(g,p,'up',at);p.nextMoveAt=at+CROSS_V3_HOP+delay;return;}
  const dirs=roll>.57?['left','right']:['right','left'];
  if(roll>.35||!safeStay){for(const dir of dirs){const c=candidate(g,p,dir,at);if(c?.safe){move(g,p,dir,at);p.nextMoveAt=at+CROSS_V3_HOP+delay;return;}}}
  if(!safeStay&&p.lane>0&&candidate(g,p,'down',at)?.safe){move(g,p,'down',at);p.nextMoveAt=at+CROSS_V3_HOP+delay;return;}
  p.nextMoveAt=at+350+offset*90;return;
 }
 const up=candidate(g,p,'up',at),safeNext=(c,extra=0)=>c?.safe&&crossLandingSafe(g,c.lane,c.x+(g.lanes[c.lane].type===L?g.lanes[c.lane].dir*g.lanes[c.lane].speed*extra/1000:0),c.at+extra);
 if(up&&safeNext(up,Math.min(90,delay))){move(g,p,'up',at);p.nextMoveAt=Math.max(p.nextMoveAt,at+CROSS_V3_HOP+delay);return;}
 const order=(p.lane+offset+Math.floor((at-g.startAt)/1600))%2?['left','right']:['right','left'];
 let best=null,bestVal=-Infinity;
 for(const dir of order){
  const c=candidate(g,p,dir,at);if(!safeNext(c,delay))continue;
  const nextLane=p.lane+1,after=c.at+CROSS_V3_HOP+delay;
  const futureX=c.x+(g.lanes[c.lane].type===L?g.lanes[c.lane].dir*g.lanes[c.lane].speed*delay/1000:0);
  let score=crossLandingSafe(g,nextLane,futureX,after)?10:0;
  for(let k=1;k<=3;k++)if(crossLandingSafe(g,nextLane,futureX,after+k*120))score+=2;
  score-=Math.abs(c.x-4.5)*.13;if(score>bestVal){bestVal=score;best=dir}
 }
 const lane=g.lanes[p.lane],stayX=p.x+(lane.type===L?lane.dir*lane.speed*.18:0),safeStay=crossLandingSafe(g,p.lane,stayX,at+180);
 if(best&&(bestVal>1||!safeStay)){move(g,p,best,at);p.nextMoveAt=Math.max(p.nextMoveAt,at+CROSS_V3_HOP+delay);return}
 if(!safeStay&&p.lane>0){const back=candidate(g,p,'down',at);if(back?.safe){move(g,p,'down',at);p.nextMoveAt=Math.max(p.nextMoveAt,at+CROSS_V3_HOP+delay);return}}
 p.nextMoveAt=at+100+offset*20;
}
function finish(g,at,forfeit=false){if(g.finished)return;g.finished=true;g.endedAt=Math.max(g.startAt,Math.min(g.endAt,at));g.forfeit=forfeit;const active=g.players.filter(p=>!p.left).sort((a,b)=>compareCrossRank(a,b,g.startAt));g.winners=forfeit||!active.length||active[0].best===0?[]:active.filter(p=>compareCrossRank(p,active[0],g.startAt)===0).map(p=>p.id);g.seq++}
export function finishCrossV3Early(g,now){finish(g,now,true)}
function settle(g,now){if(g.simAt>=g.endAt||now>=g.endAt){finish(g,g.endAt);return true}if(g.players.every(p=>p.left||p.finishAt!=null)){finish(g,Math.max(g.startAt,...g.players.filter(p=>!p.left).map(p=>p.finishAt??g.startAt)));return true}return false}
export function tickCrossV3(g,now){
 if(!g||g.finished||!Number.isFinite(now)||now<g.startAt)return false;
 const limit=Math.min(now,g.endAt);let changed=false;
 for(let at=g.simAt+CROSS_V3_STEP;at<=limit;at+=CROSS_V3_STEP){g.simAt=at;changed=true;
  for(const p of g.players){due(g,p,at);advanceGround(g,p,at);if(p.bot&&!p.left)botMove(g,p,at)}
  if(g.players.every(p=>p.left||p.finishAt!=null))break;
 }
 // Resolve precise landing/respawn events that fall between fixed ticks.
 for(const p of g.players){const before=p.eventSeq;due(g,p,limit);if(before!==p.eventSeq)changed=true}
 if(now>=g.endAt)g.simAt=g.endAt;
 if(changed)g.seq++;
 return settle(g,now)||changed;
}
export function actionCrossV3(g,id,input,now){
 if(!input||input.kind!=='move'||!['up','down','left','right'].includes(input.dir))throw Error('Movimiento inválido.');
 if(!Number.isSafeInteger(input.seq))throw Error('Actualiza GameQuiz para jugar este desafío.');
 if(!g||g.finished||!Number.isFinite(now)||now<g.startAt||now>=g.endAt)throw Error('La carrera no está activa.');
 tickCrossV3(g,now);const p=g.players.find(p=>p.id===id&&!p.bot&&!p.left);
 if(!p||g.finished||p.finishAt!=null)return false;
 if(input.seq!==p.moveSeq)throw Error('Salto antiguo. Vuelve a intentar.');
 if(p.respawnAt||p.hop||now<p.nextMoveAt)return false;
 if(now<g.simAt||now<p.groundAt)throw Error('El tablero avanzó. Vuelve a saltar.');
 advanceGround(g,p,now);
 if(p.respawnAt){g.seq++;return false;}
 if(move(g,p,input.dir,now)){g.seq++;return true}return false;
}
export function publicCrossV3(g,id){
 return {mode:g.mode,crossRules:3,...(g.crossFair?{crossFair:true}:{}),route:g.route,pace:g.pace,startAt:g.startAt,endAt:g.endAt,endedAt:g.endedAt??null,forfeit:g.forfeit,simAt:g.simAt,seq:g.seq,finished:g.finished,winners:[...g.winners],width:W,finish:F,lanes:g.lanes.map(l=>({...l})),players:g.players.map(p=>({id:p.id,name:p.name,look:p.look,avatar:p.avatar,bot:p.bot,left:!!p.left,score:p.score,x:p.x,lane:p.lane,best:p.best,bestAt:p.bestAt,misses:p.misses,checkpoint:p.checkpoint,finishAt:p.finishAt,respawnAt:p.respawnAt,hopAt:p.hopAt,hopFrom:p.hopFrom?{...p.hopFrom}:null,hop:p.hop?{...p.hop,from:{...p.hop.from}}:null,lastEvent:p.lastEvent?{...p.lastEvent}:null,safeLandings:p.safeLandings,roadLandings:p.roadLandings,riverLandings:p.riverLandings,nearMisses:p.nearMisses,checkpointCount:p.checkpointCount,bestClean:p.bestClean,...(p.id===id?{moveSeq:p.moveSeq,nextMoveAt:p.nextMoveAt,groundAt:p.groundAt}:{} )}))};
}
