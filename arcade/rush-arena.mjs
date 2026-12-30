// Deterministic, server-authoritative cartoon arena games. 100 ms steps;
// clients submit intent only, never positions, scores, timers or winners.
// The room endpoint allows 420 rush actions per minute. The bomb client's
// movement heartbeat + fastest possible pass input must stay below that.
export const BOMB_THEMES=Object.freeze({
 neon:Object.freeze({name:'Azotea Neón',pads:[[-3,0],[0,-3],[3,0],[0,3]],tiles:['#6d57ae','#7d6bbd'],sides:['#33265e','#514186'],trim:'#ffbd79',emblem:'#d9bdff',base:'#241b47',sky:['#11102e','#362666','#34235c','#121033']}),
 solar:Object.freeze({name:'Circuito Solar',pads:[[-3,-3],[3,-3],[3,3],[-3,3]],tiles:['#874d3f','#a0694b'],sides:['#513040','#70434b'],trim:'#ffda83',emblem:'#c7f6f5',base:'#17334e',sky:['#402650','#953e61','#d77955','#663860']}),
 aurora:Object.freeze({name:'Isla Aurora',pads:[[-2,-3],[3,-2],[2,3],[-3,2]],tiles:['#246b83','#3a829d'],sides:['#153449','#244e68'],trim:'#a9f5e3',emblem:'#c4eeff',base:'#19394e',sky:['#0c2042','#173c67','#355b78','#112e4f']})
});
const bombThemeIds=Object.keys(BOMB_THEMES);
export const bombTheme=id=>Object.hasOwn(BOMB_THEMES,id)?BOMB_THEMES[id]:BOMB_THEMES.neon;
export const CROWN_THEMES=Object.freeze({
 palace:Object.freeze({name:'Palacio de Nubes',pads:[[-3,0],[0,-3],[3,0],[0,3]],tiles:['#b9a0e6','#f2dfed'],sides:['#7962ad','#9785c5'],trim:'#f8cd62',emblem:'#fff2bf',base:'#7464a3',sky:['#59458f','#ca83ac','#ffbb9c','#6c4d8f']}),
 garden:Object.freeze({name:'Jardín Real',pads:[[-3,-3],[3,-3],[3,3],[-3,3]],tiles:['#5fa58c','#9acf9f'],sides:['#366f63','#51877b'],trim:'#ffe5a3',emblem:'#f4f6ce',base:'#3a7566',sky:['#23555b','#6aaf91','#d8dba1','#5d9076']}),
 moon:Object.freeze({name:'Fortaleza Lunar',pads:[[-2,-3],[3,-2],[2,3],[-3,2]],tiles:['#45658e','#648ab3'],sides:['#2b416a','#365985'],trim:'#f3d586',emblem:'#e7e4ff',base:'#273962',sky:['#161b43','#30386b','#525b97','#272f59']})
});
export const FLOOR_THEMES=Object.freeze({
 glacier:Object.freeze({name:'Glaciar de Cristal',tiles:['#57d3db','#8ce7e9'],sides:['#176c9b','#2c92b0'],trim:'#e4fbff',base:'#225d88',sky:['#162c64','#439cc4','#bce8f1','#447f9d'],pattern:'cross'}),
 lava:Object.freeze({name:'Templo de Lava',tiles:['#98664d','#b58256'],sides:['#633737','#874a3a'],trim:'#ffdf80',base:'#493047',sky:['#351630','#7e3145','#f78b58','#513248'],pattern:'corners'}),
 galaxy:Object.freeze({name:'Estación Galáctica',tiles:['#667bb9','#91a2d7'],sides:['#333b75','#4d5689'],trim:'#c6f9fb',base:'#252c5d',sky:['#111635','#29355e','#6550a0','#212a52'],pattern:'ring'})
});
const floorThemeIds=Object.keys(FLOOR_THEMES);
export const floorTheme=id=>Object.hasOwn(FLOOR_THEMES,id)?FLOOR_THEMES[id]:FLOOR_THEMES.glacier;
export function floorReinforced(theme,size,x,y){
 const c=(size-1)/2,dx=Math.abs(x-c),dy=Math.abs(y-c),pattern=floorTheme(theme).pattern;
 if(pattern==='cross')return (dx===0&&dy%2===0||dy===0&&dx%2===0)&&dx+dy>0;
 if(pattern==='corners')return dx===Math.floor(size/3)&&dy>=Math.floor(size/3)-1&&dy<=Math.floor(size/3)+1||dy===Math.floor(size/3)&&dx>=Math.floor(size/3)-1&&dx<=Math.floor(size/3)+1;
 const r=Math.floor(size/4);return Math.max(dx,dy)===r&&(dx+dy)%2===0;
}
const crownThemeIds=Object.keys(CROWN_THEMES);
export const crownTheme=id=>Object.hasOwn(CROWN_THEMES,id)?CROWN_THEMES[id]:CROWN_THEMES.palace;
export function crownForfeit(g){return g?.mode==='crown'&&g.finished&&g.players?.length>1&&g.players.filter(p=>!p.left).length<2&&g.players.some(p=>p.left)}
export const CROWN_SHIELD_MS=2200,CROWN_RECAPTURE_MS=3400,CROWN_ESCAPE_MS=1000,CROWN_CARRIER_SPEED=1.12;
export function crownCanSteal(g,p,at){
 return g.mode==='crown'&&!!p&&!p.left&&!p.eliminated&&p.id!==g.holder&&at>=g.transferAt&&at>=(p.crownLockUntil||0)
}
// A crown still being carried at the whistle is not necessarily the winning
// crown. Presentation uses the authoritative winner list, never the holder.
export function crownCeremony(g){
 if(g?.mode!=='crown'||!g.finished||crownForfeit(g))return null;
 const winners=g.players.filter(p=>!p.left&&!p.eliminated&&g.winners.includes(p.id));
 if(!winners.length)return null;
 return {winners:winners.map(p=>p.id),names:winners.map(p=>p.name),sole:winners.length===1?winners[0].id:null,tie:winners.length>1,score:Math.max(...winners.map(p=>p.score))};
}
export function crownRank(players,id){const self=players.find(p=>p.id===id);return self?1+players.filter(p=>!p.left&&p.score>self.score).length:0}
// A display-only timer cannot visibly regain time because a late network
// response adjusted the client clock. A new authoritative fuse/deadline may.
export function bombDisplayFuse(state,now,previous){
 const key=(state.bombRound??1)+':'+state.fuseAt,raw=Math.max(0,state.fuseAt-Math.max(state.startAt,now));
 return {key,ms:state.finished?0:previous?.key===key?Math.min(previous.ms,raw):raw}
}
// Crown's global clock must not count backwards during network clock correction.
export function crownDisplaySeconds(g,now,previous=-1){
 const raw=g.finished?0:Math.max(0,Math.ceil((g.endAt-Math.max(now,g.startAt))/1000));
 return previous<0?raw:Math.min(previous,raw);
}
export const FLOOR_MOVE_CHANGE_INTERVAL=135,FLOOR_MOVE_HEARTBEAT=220,FLOOR_MOVE_BUDGET=340,FLOOR_STOP_BUDGET=360;
export function floorMoveDue(now,last,previous,current,history){
 while(history.length&&now-history[0]>=60000)history.shift();
 const stop=current==='0.000:0.000';
 if(stop)return previous!==current&&previous!==''&&history.length<FLOOR_STOP_BUDGET;
 if(history.length>=FLOOR_MOVE_BUDGET)return false;
 return now-last>=(previous===current?FLOOR_MOVE_HEARTBEAT:FLOOR_MOVE_CHANGE_INTERVAL);
}
export const BOMB_MOVE_INTERVAL=180,BOMB_SPECIAL_INTERVAL=850;
export function bombMoveDue(now,last,previous,current){
 return now-last>=BOMB_MOVE_INTERVAL&&(previous!==current||current!=='0.000:0.000')
}
export function floorTileState(g,x,y,at){
 const size=g.size;if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=size||y>=size)return 'hole';
 const value=g.tiles?.[Math.floor(y)*size+Math.floor(x)]??0;
 return value<0||value>0&&value<=at?'hole':value===0?'solid':value-at<=650?'danger':'crack';
}
// Display-only jump preview. The server still validates movement and landing.
export function floorLanding(g,p,at,dx,dy){
 if(g?.mode!=='floor'||!p||p.eliminated||p.left)return null;
 const rules=floorRules(g),remaining=Math.max(0,Math.min(rules.jumpMs,(p.jumpUntil||0)-at))||rules.jumpMs;
 // The physics checks landing after a whole 100-ms step. Include the final
 // walking step, rather than predicting a shorter continuous arc.
 const phase=((at-g.startAt)%100+100)%100,first=100-phase;
 let delay=first,distance=0;while(delay<remaining){distance+=rules.speed*1.25*.1;delay+=100}
 distance+=rules.speed*.1;
 const mag=Math.max(1,Math.hypot(dx,dy)),x=Math.max(.35,Math.min(g.size-.35,p.x+dx/mag*distance)),y=Math.max(.35,Math.min(g.size-.35,p.y+dy/mag*distance));
 return {x,y,tile:floorTileState(g,x,y,at+delay),ms:delay};
}
const STEP=100, MODES=['bomb','crown','floor'];
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const alive=g=>g.players.filter(p=>!p.eliminated&&!p.left);
const choose=(g,list)=>list[Math.floor(random(g)*list.length)];
// Rank by survival before score. Equal live scores are legitimately tied;
// eliminated players are ordered by time survived before their score.
export function compareBombRanks(a,b){
 return Number(!!a.eliminated)-Number(!!b.eliminated)||((a.eliminated&&b.eliminated)?(b.eliminatedAt||0)-(a.eliminatedAt||0):0)||(Number(b.score)||0)-(Number(a.score)||0)
}
// Both elimination modes rank staying alive ahead of collecting points.
export const compareFloorRanks=compareBombRanks;
export function floorRank(players,id){
 const self=players.find(p=>p.id===id);return self?1+players.filter(p=>!p.left&&compareFloorRanks(p,self)<0).length:0;
}
export function floorForfeit(g){
 return g?.mode==='floor'&&g.finished&&g.players?.length>1&&g.players.filter(p=>!p.left).length<2&&g.players.some(p=>p.left);
}
export function bombForfeit(g){
 return g?.mode==='bomb'&&g.finished&&g.players?.length>1&&g.players.filter(p=>!p.left).length<2&&g.players.some(p=>p.left)
}
export function bombRank(players,id){const self=players.find(p=>p.id===id);return self?1+players.filter(p=>!p.left&&compareBombRanks(p,self)<0).length:0}
export const FLOOR_SPEED=3.5,FLOOR_JUMP_MS=560,FLOOR_JUMP_COOLDOWN=1450;
const floorLegacyRules=Object.freeze({speed:4,jumpMs:490,cooldown:1500,legacy:true}),floorCurrentRules=Object.freeze({speed:FLOOR_SPEED,jumpMs:FLOOR_JUMP_MS,cooldown:FLOOR_JUMP_COOLDOWN,legacy:false});
export const floorRules=g=>g?.floorRulesVersion===1||g?.floorRulesVersion===undefined&&g?.mode==='floor'?floorLegacyRules:floorCurrentRules;
export function floorCrackDuration(elapsed,reinforced=false){return (elapsed<=200?6500:elapsed<18000?4000:elapsed<38000?2800:1750)+(reinforced?650:0)}
const baseSpeed=mode=>mode==='floor'?FLOOR_SPEED:mode==='crown'?3.2:3.5;
// Avalanche consecutive seeds before the first bomb selection. A raw
// xorshift's first fraction is tiny for all small seeds and favors seat 0.
function arenaSeed(seed){let z=Number(seed)>>>0;z=Math.imul(z^(z>>>16),0x7feb352d);z=Math.imul(z^(z>>>15),0x846ca68b);return ((z^(z>>>16))>>>0)||0x6bc310d}
function random(g){let z=g.rng>>>0;z^=z<<13;z^=z>>>17;z^=z<<5;g.rng=z>>>0;return g.rng/4294967296}
function vector(dx,dy){const n=Math.max(1,Math.hypot(dx,dy));return [dx/n,dy/n]}
const boardIndex=(g,x,y)=>Math.floor(y)*g.size+Math.floor(x);
const inside=(g,x,y)=>x>=0&&y>=0&&x<g.size&&y<g.size;
function newEvent(g,kind,at,detail={}){
 g.event={kind,at,seq:(g.event?.seq??0)+1,...detail};
 if(g.mode==='bomb'||g.mode==='crown'||g.mode==='floor'){const recent=g.recentEvents??(g.recentEvents=[]);recent.push(g.event);if(recent.length>8)recent.shift()}
}
function makeSeat(p,i,n,g,bot=false){
 const ang=i*2*Math.PI/n-.65;
 const r=g.mode==='floor'?g.size*.30:Math.min(g.size*.36,3.8);
 return {id:p.id,name:p.name,look:p.look||{character:'c'+((i*7)%40)},bot,score:0,eliminated:false,eliminatedAt:null,
   x:g.size/2+Math.cos(ang)*r,y:g.size/2+Math.sin(ang)*r,dx:0,dy:0,vx:0,vy:0,inputUntil:0,touched:0,
   nextAI:0,goalX:0,goalY:0,jumpUntil:0,boostUntil:0,specialAt:-10000,jumps:0,safeLandings:0,jumpActive:false,carryMs:0,passes:0,bonusPasses:0,padsUsed:0,steals:0,losses:0,holdStreakMs:0,longestHoldMs:0,crownLockUntil:0};
}
export function createArena(mode,players,seed,startAt,endAt,solo=false,options={}){
 if(!MODES.includes(mode))throw Error('Arena desconocida.');
 if(!Array.isArray(players)||players.length===0)throw Error('La arena necesita participantes.');
 const duration=mode==='crown'?90000:60000;
 const start=Number.isFinite(startAt)?startAt:0;
 const g={mode,startAt:start,endAt:Math.min(start+duration,Number.isFinite(endAt)?endAt:start+duration),seq:0,finished:false,winners:[],stepAt:start,
   rng:mode!=='floor'?arenaSeed(seed):(Number(seed)>>>0)||0x6bc310d,size:mode==='floor'?(players.length>6?19:17):11,players:[],holder:null,transferAt:start+(mode==='crown'?1200:500),fuseAt:0,event:null};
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
   if(mode==='bomb')g.arenaTheme=bombThemeIds[arenaSeed(seed)%bombThemeIds.length];
   else {g.arenaTheme=Object.hasOwn(CROWN_THEMES,options?.theme)?options.theme:crownThemeIds[arenaSeed(seed)%crownThemeIds.length];g.holderSince=start;g.crownClockAt=start;g.crownChanges=0}
   const pads=(mode==='bomb'?bombTheme(g.arenaTheme):crownTheme(g.arenaTheme)).pads.map(([dx,dy])=>[c+dx,c+dy]);
   g.pads=pads.map(([x,y])=>({x,y,readyAt:start}));
   if(mode==='bomb'){g.bombRound=1;g.fuseStartedAt=start;g.bombPassPairs=[];g.fuseAt=Math.min(g.endAt,start+9500);}
 }else{g.arenaTheme=Object.hasOwn(FLOOR_THEMES,options?.theme)?options.theme:floorThemeIds[arenaSeed(seed)%floorThemeIds.length];g.tiles=Array(g.size*g.size).fill(0);g.floorCollapseStage=0;g.floorRulesVersion=2;} // 0 solid, >0 deadline, -1 hole
 return g;
}
// Integrate possession in milliseconds instead of assigning a whole physics
// step to whoever happens to hold the crown at the end. A manual steal can
// occur between steps; a bot action happens exactly on a step boundary.
function settleCrown(g,at){
 if(g.mode!=='crown'||g.finished)return;
 const from=g.crownClockAt??g.stepAt??g.startAt,to=Math.min(g.endAt,Math.max(g.startAt,at));
 if(to<=from)return;
 g.crownClockAt=to;
 const h=g.players.find(p=>p.id===g.holder&&!p.left&&!p.eliminated);
 if(!h)return;
 const delta=to-from;h.carryMs=(h.carryMs||0)+delta;h.score=Math.floor(h.carryMs/100);
 h.holdStreakMs=(h.holdStreakMs||0)+delta;h.longestHoldMs=Math.max(h.longestHoldMs||0,h.holdStreakMs);
}
function finish(g,at){
 if(g.finished)return;
 settleCrown(g,at);g.finished=true;g.finishedAt=at;
 const candidates=g.mode==='crown'?g.players.filter(p=>!p.eliminated&&!p.left):alive(g);
 let winners=[];
 if(candidates.length){const max=Math.max(...candidates.map(p=>p.score));winners=candidates.filter(p=>p.score===max)}
 else {const remaining=g.players.filter(p=>!p.left);const last=Math.max(...remaining.map(p=>p.eliminatedAt||0));winners=remaining.filter(p=>p.eliminatedAt===last);if(winners.length>1){const max=Math.max(...winners.map(p=>p.score));winners=winners.filter(p=>p.score===max)}}
 // Survival score in elimination games gets a fixed win bonus. Crown points
 // remain pure held time (10 units per second).
 g.winners=winners.map(p=>p.id);
 if(g.mode!=='crown'&&winners.length&&!bombForfeit(g)&&!floorForfeit(g)){const best=Math.max(...g.players.filter(p=>!p.left).map(p=>p.score));for(const p of winners)p.score=Math.max(p.score,best)+150;}
 for(const p of g.players){p.dx=p.dy=p.vx=p.vy=0;}
 g.seq++;newEvent(g,'finish',at,{ids:g.winners});
}
function eliminate(g,p,at,reason){
 if(p.eliminated)return;
 p.eliminated=true;p.eliminatedAt=at;p.dx=p.dy=p.vx=p.vy=0;
 newEvent(g,reason,at,{id:p.id,x:p.x,y:p.y});
}
function handoff(g,next,at,manual=false){
 if(!next||next.eliminated||next.left||next.id===g.holder)return false;
 const old=g.players.find(p=>p.id===g.holder);if(!old)return false;
 if(at<g.transferAt||g.mode==='crown'&&!crownCanSteal(g,next,at))return false;
 if(g.mode==='crown')settleCrown(g,at);
 g.holder=next.id;g.transferAt=at+(g.mode==='crown'?CROWN_SHIELD_MS:850);
 let bonus=0;
 if(g.mode==='bomb'&&!old.eliminated){
   old.passes++;
   const pair=JSON.stringify([old.id,next.id]),seen=g.bombPassPairs??(g.bombPassPairs=[]);
   if(!seen.includes(pair)){seen.push(pair);bonus=20;old.score+=bonus;old.bonusPasses=(old.bonusPasses||0)+1}
 }
 if(g.mode==='crown'){
   old.holdStreakMs=0;old.crownLockUntil=at+CROWN_RECAPTURE_MS;old.losses=(old.losses||0)+1;next.steals=(next.steals||0)+1;next.holdStreakMs=0;next.boostUntil=Math.max(next.boostUntil||0,at+CROWN_ESCAPE_MS);g.holderSince=at;g.crownChanges=(g.crownChanges||0)+1;
 }
 newEvent(g,g.mode==='bomb'?'pass':'steal',at,{from:old.id,id:next.id,manual,...(g.mode==='bomb'?{bonus}:{})});
 return true;
}
function floorBotSpeed(p){return FLOOR_SPEED*(.79+((p.id.charCodeAt(p.id.length-1)||0)%4)*.026)}
function floorTileAt(g,x,y){
 if(x<.35||y<.35||x>g.size-.35||y>g.size-.35)return -1;
 return g.tiles[boardIndex(g,x,y)];
}
function floorPath(g,p,at,dx,dy,jump=false){
 const speed=floorBotSpeed(p)*(jump?1.25:1),horizon=jump?FLOOR_JUMP_MS/1000:.76;
 let quality=0,unsafe=0,land=-1;
 for(let t=.10;t<=horizon+.06;t+=.10){
   const x=p.x+dx*speed*t,y=p.y+dy*speed*t,tile=floorTileAt(g,x,y),arrival=at+t*1000;
   const safe=tile===0||tile>arrival+190;
   if(!safe){unsafe++;if(!jump)return null;}
   if(tile===0)quality+=1.6;else if(safe)quality+=.75;
   land=tile;
 }
 const x=p.x+dx*speed*horizon,y=p.y+dy*speed*horizon,tile=floorTileAt(g,x,y),arrival=at+horizon*1000;
 if(tile!==0&&tile<=arrival+250)return null;
 // Look at adjacent future routes, rather than charging into a dead end.
 let exits=0;
 for(let k=0;k<8;k++){const a=k*Math.PI/4,v=floorTileAt(g,x+Math.cos(a),y+Math.sin(a));if(v===0||v>arrival+450)exits++}
 const wall=Math.min(x,y,g.size-x,g.size-y);
 quality+=exits*.7+Math.min(2.5,wall)*.25;
 return {quality,unsafe};
}
function botFloor(g,p,at){
 // Prefer a legal multi-step route and give a jump a predictable landing.
 if(p.jumpUntil>at)return;
 const choices=[];
 for(let k=0;k<12;k++){
   const angle=k*Math.PI/6,dx=Math.cos(angle),dy=Math.sin(angle),route=floorPath(g,p,at,dx,dy);
   if(route)choices.push({dx,dy,score:route.quality+(p.dx*dx+p.dy*dy)*.9+random(g)*1.4,jump:false});
   if(at-p.specialAt>=FLOOR_JUMP_COOLDOWN){
     const leap=floorPath(g,p,at,dx,dy,true);
     if(leap&&leap.unsafe)choices.push({dx,dy,score:leap.quality+leap.unsafe*.35-1.5+random(g)*.45,jump:true});
   }
 }
 choices.sort((a,b)=>b.score-a.score);const best=choices[0];
 if(best){p.dx=best.dx;p.dy=best.dy;if(best.jump){p.specialAt=at;p.jumpUntil=at+FLOOR_JUMP_MS;p.jumps=(p.jumps||0)+1;p.jumpActive=true;newEvent(g,'jump',at,{id:p.id})}}
 else{
   // If trapped, take the safest immediately reachable tile rather than
   // walking straight into a hole. This doesn't teleport or grant lives.
   let best=-Infinity,dir=[0,0];
   for(let k=0;k<16;k++){const a=k*Math.PI/8,dx=Math.cos(a),dy=Math.sin(a),tile=floorTileAt(g,p.x+dx*.45,p.y+dy*.45),score=tile===0?3000:tile>at?tile-at:-1000;
     if(score>best){best=score;dir=[dx,dy]}}
   [p.dx,p.dy]=dir;
 }
}
// Solo bomb players use short-range prediction and lane choice. They remain
// slower than a human and submit only the same legal movement intent.
function botBomb(g,p,at){
 const live=alive(g),holder=live.find(x=>x.id===g.holder);
 if(!holder){p.dx=p.dy=0;return}
 const carrying=holder===p,others=live.filter(x=>x!==p);
 if(!others.length){p.dx=p.dy=0;return}
 const target=carrying?[...others].sort((a,b)=>distance(p,a)-distance(p,b))[0]:holder;
 const anticipation=.27,tx=clamp(target.x+target.vx*anticipation,.35,g.size-.35),ty=clamp(target.y+target.vy*anticipation,.35,g.size-.35);
 const aim=Math.atan2(ty-p.y,tx-p.x)+(carrying?0:Math.PI),direct=Math.hypot(tx-p.x,ty-p.y);
 let best=-Infinity,choice=[0,0];
 for(let k=0;k<10;k++){
   const angle=k===0?aim:(k-1)*Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle),x=clamp(p.x+dx*1.15,.35,g.size-.35),y=clamp(p.y+dy*1.15,.35,g.size-.35);
   const delta=Math.hypot(x-tx,y-ty)-direct,progress=carrying?-delta:delta;
   const wall=Math.min(x,y,g.size-x,g.size-y),motion=Math.hypot(x-p.x,y-p.y);
   let score=progress*(carrying?4.8:4.2)+motion*.8-(wall<.9?( .9-wall)*2.8:0);
   if(!carrying){
     // A clamped direction is not an escape. Avoid camping against a wall
     // even when it momentarily maximizes distance from the chaser.
     if(motion<.2)score-=12;
     const currentWall=Math.min(p.x,p.y,g.size-p.x,g.size-p.y);
     if(currentWall<.9)score+=(wall-currentWall)*2.8;
     for(const q of others)if(q!==holder){const gap=Math.hypot(q.x-x,q.y-y);if(gap<1.6)score-=(1.6-gap)*.8}
   }
   // Nearby active turbo stations are useful, but bots do not abandon a
   // handoff or walk into the holder just to reach one.
   if(!carrying||direct>2.7)for(const pad of g.pads||[])if(at>=pad.readyAt){
     const a=distance(p,pad),b=Math.hypot(x-pad.x,y-pad.y);
     if(a<2.8&&b<a)score+=(a-b)*.65;
   }
   score+=random(g)*.18;
   if(score>best){best=score;choice=[dx,dy]}
 }
 [p.dx,p.dy]=choice;
 if((carrying?direct<2.5:direct<2.2)&&at-p.specialAt>=2600&&random(g)<.42){p.specialAt=at;p.boostUntil=at+380}
}
function botTag(g,p,at){
 if(g.mode==='bomb'){botBomb(g,p,at);return}
 const live=alive(g),h=live.find(x=>x.id===g.holder),others=live.filter(x=>x!==p);if(!h||!others.length){p.dx=p.dy=0;return}
 const carrying=h===p,nearest=[...others].sort((a,b)=>distance(a,p)-distance(b,p))[0],target=carrying?nearest:h;
 const lead=.25+(p.id.charCodeAt(p.id.length-1)%3)*.08,tx=clamp(target.x+target.vx*lead,.35,g.size-.35),ty=clamp(target.y+target.vy*lead,.35,g.size-.35);
 const direct=Math.atan2(ty-p.y,tx-p.x)+(carrying?Math.PI:0),gap=distance(p,target),wall0=Math.min(p.x,p.y,g.size-p.x,g.size-p.y);
 // Bots may attempt the same manual steal as a player; the deterministic
 // probability and slower reaction prevent perfect automatic snatching.
 if(!carrying&&gap<1.55&&crownCanSteal(g,p,at)&&random(g)<.32){handoff(g,p,at,true);[p.dx,p.dy]=vector(p.x-h.x,p.y-h.y);return}
 let best=-Infinity,choice=[0,0];
 for(let k=0;k<13;k++){
   const a=k===0?direct:(k-1)*Math.PI/6,dx=Math.cos(a),dy=Math.sin(a),x=clamp(p.x+dx*1.25,.35,g.size-.35),y=clamp(p.y+dy*1.25,.35,g.size-.35);
   const wall=Math.min(x,y,g.size-x,g.size-y),motion=Math.hypot(x-p.x,y-p.y);
   let value;
   if(carrying){
      const nearestNow=Math.min(...others.map(q=>distance(p,q))),nearestNext=Math.min(...others.map(q=>Math.hypot(x-q.x-q.vx*.16,y-q.y-q.vy*.16)));
      value=(nearestNext-nearestNow)*5+motion*1.1;
      if(motion<.2)value-=12;if(wall0<1.2)value+=(wall-wall0)*2.5;
   }else{
      value=(gap-Math.hypot(x-tx,y-ty))*4.3+motion*.75;
      // Flanking: encourage chasers not to stack directly behind each other.
      for(const q of others)if(q!==h){const d=Math.hypot(x-q.x,y-q.y);if(d<1.45)value-=(1.45-d)*1.25}
   }
   if(wall<.8)value-=(.8-wall)*1.5;
   for(const pad of g.pads||[])if(at>=pad.readyAt&&distance(p,pad)<3.2&&(carrying||gap>2.3)){
     const improvement=distance(p,pad)-Math.hypot(x-pad.x,y-pad.y);if(improvement>0)value+=improvement*.55;
   }
   value+=random(g)*.25;if(value>best){best=value;choice=[dx,dy]}
 }
 [p.dx,p.dy]=choice;
 if(gap<(carrying?2.45:2.8)&&at-p.specialAt>=2600&&random(g)<.38&&p.boostUntil<=at+380){p.specialAt=at;p.boostUntil=at+380}
}
// Keep crowns readable in six- and ten-player piles without preventing legal
// proximity steals. Soft, symmetric, bounded separation is deterministic.
function separateCrown(g,players){
 const min=.9;
 for(let pass=0;pass<3;pass++)for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++){
   const a=players[i],b=players[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
   if(d>=min)continue;
   if(d<.0001){const angle=(i*13+j*7)*2.399963;dx=Math.cos(angle);dy=Math.sin(angle);d=1}
   const push=(min-Math.min(min,Math.hypot(b.x-a.x,b.y-a.y)))*.5;
   a.x=clamp(a.x-dx/d*push,.35,g.size-.35);a.y=clamp(a.y-dy/d*push,.35,g.size-.35);
   b.x=clamp(b.x+dx/d*push,.35,g.size-.35);b.y=clamp(b.y+dy/d*push,.35,g.size-.35);
 }
}
function step(g,at){
 settleCrown(g,at);
 const dt=STEP/1000;
 let live=alive(g);
 for(const p of live){
   if(p.bot&&at>=p.nextAI){
     p.nextAI=at+(g.mode==='floor'?200+Math.floor(random(g)*200):250+Math.floor(random(g)*250));
     if(g.mode==='floor')botFloor(g,p,at);else botTag(g,p,at);
   }else if(!p.bot&&at>p.inputUntil){p.dx=p.dy=0;}
   const boost=at<p.boostUntil?1.52:1,air=at<p.jumpUntil;
   const speed=(g.mode==='floor'?floorRules(g).speed:baseSpeed(g.mode))*(p.bot?(g.mode==='floor'?floorBotSpeed(p)/FLOOR_SPEED:g.mode==='crown'?(.81+((p.id.charCodeAt(p.id.length-1)||0)%4)*.023):(.73+((p.id.charCodeAt(p.id.length-1)||0)%4)*.034)):1)*boost*(air?1.25:1)*(g.mode==='crown'&&g.holder===p.id?CROWN_CARRIER_SPEED:1);
   p.vx=p.dx*speed;p.vy=p.dy*speed;
   p.x=clamp(p.x+p.vx*dt,.35,g.size-.35);p.y=clamp(p.y+p.vy*dt,.35,g.size-.35);
   if(g.mode!=='crown')p.score+=1;
   // Pickups do not award points or change possession/fuses. Each station
   // can be claimed only once until its common recharge time has elapsed.
   if(g.mode!=='floor'&&Math.hypot(p.vx,p.vy)>.1)for(const pad of g.pads||[]){
     if(at>=pad.readyAt&&distance(p,pad)<.5){
       pad.readyAt=at+6000;p.boostUntil=Math.max(p.boostUntil,at+900);if(g.mode==='bomb'||g.mode==='crown')p.padsUsed=(p.padsUsed||0)+1;
       newEvent(g,'pad',at,{id:p.id,x:pad.x,y:pad.y});break;
     }
   }
 }
 if(g.mode==='crown')separateCrown(g,live);
 if(g.mode==='floor'){
   // A tile visibly flashes before permanently becoming a hole.
   for(let i=0;i<g.tiles.length;i++)if(g.tiles[i]>0&&g.tiles[i]<=at)g.tiles[i]=-1;
   // At the end of a unusually long match, the outside contracts in
   // three telegraphed rings. Never silently remove a safe platform.
   const elapsed=at-g.startAt,stage=elapsed>=55000?3:elapsed>=50000?2:elapsed>=45000?1:0;
   if(!floorRules(g).legacy&&stage>(g.floorCollapseStage||0)){
     g.floorCollapseStage=stage;let affected=0;
     for(let i=0;i<g.tiles.length;i++){const x=i%g.size,y=Math.floor(i/g.size);if(Math.min(x,y,g.size-1-x,g.size-1-y)<stage&&g.tiles[i]===0){g.tiles[i]=at+2400;affected++}}
     newEvent(g,'collapse',at,{stage,affected});
   }
   for(const p of live){
     const i=boardIndex(g,p.x,p.y),tile=g.tiles[i];
     if(at<p.jumpUntil)continue;
     if(tile===-1){p.jumpActive=false;eliminate(g,p,at,'fall');}
     else {if(p.jumpActive){p.jumpActive=false;p.safeLandings=(p.safeLandings||0)+1;newEvent(g,'land',at,{id:p.id,x:p.x,y:p.y});}
     if(tile===0){
       g.tiles[i]=at+(floorRules(g).legacy?(at-g.startAt<14000?1800:at-g.startAt<35000?1200:850):floorCrackDuration(at-g.startAt,floorReinforced(g.arenaTheme,g.size,i%g.size,Math.floor(i/g.size))));p.touched++;p.score+=3;
     }}
   }
 }else if(g.mode==='bomb'){
   let h=live.find(p=>p.id===g.holder);if(h)h.carryMs=(h.carryMs||0)+STEP;
   if(h&&at>=g.fuseAt){
     eliminate(g,h,at,'boom');live=alive(g);h=choose(g,live);
     g.holder=h?.id||null;g.transferAt=at+1000;
     g.bombRound=(g.bombRound||1)+1;g.fuseStartedAt=at;g.bombPassPairs=[];
     g.fuseAt=Math.min(g.endAt,at+Math.max(5200,8600-(g.players.length-live.length)*510));
   }else if(h&&at>=g.transferAt){
     const near=live.filter(p=>p!==h&&distance(p,h)<1.05).sort((a,b)=>distance(a,h)-distance(b,h))[0];
     if(near)handoff(g,near,at);
   }
 }else{
   let h=live.find(p=>p.id===g.holder);
   if(!h){h=choose(g,live);g.holder=h?.id||null;g.transferAt=at+CROWN_SHIELD_MS;g.holderSince=at;if(h){h.holdStreakMs=0;h.boostUntil=Math.max(h.boostUntil||0,at+CROWN_ESCAPE_MS);newEvent(g,'crown-claim',at,{id:h.id})}}
   if(h){
     if(at>=g.transferAt){
       const near=live.filter(p=>crownCanSteal(g,p,at)&&distance(p,h)<1.15).sort((a,b)=>distance(a,h)-distance(b,h))[0];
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
 now=Math.min(now,g.endAt);
 for(const p of g.players)if(p.left&&!p.eliminated){eliminate(g,p,now,'leave');g.seq++}
 if(g.mode!=='floor'&&!alive(g).some(p=>p.id===g.holder)){
   const old=g.holder;if(g.mode==='crown')settleCrown(g,now);g.holder=choose(g,alive(g))?.id||null;g.transferAt=now+900;
   if(g.mode==='crown'){g.transferAt=now+CROWN_SHIELD_MS;g.holderSince=now;const next=g.players.find(p=>p.id===g.holder);if(next){next.holdStreakMs=0;next.boostUntil=Math.max(next.boostUntil||0,now+CROWN_ESCAPE_MS);newEvent(g,'crown-claim',now,{id:next.id,from:old})}}
   if(g.mode==='bomb')g.fuseAt=Math.min(g.endAt,Math.max(g.fuseAt,now+1500));
 }
 if(alive(g).length<=1){finish(g,now);return g}
 const end=Math.min(now,g.endAt);
 // Bounded by at most 900 fixed steps even after prolonged inactivity.
 while(g.stepAt+STEP<=end&&!g.finished){g.stepAt+=STEP;step(g,g.stepAt)}
 if(!g.finished){settleCrown(g,now);if(now>=g.endAt)finish(g,g.endAt);}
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
     const rules=floorRules(g);if(now-p.specialAt<rules.cooldown)return false;
     p.specialAt=now;p.jumpUntil=now+rules.jumpMs;p.jumps=(p.jumps||0)+1;p.jumpActive=true;
     newEvent(g,'jump',now,{id});
   }else if(g.mode==='bomb'&&g.holder===id){
     const near=alive(g).filter(x=>x.id!==id&&distance(p,x)<1.65).sort((a,b)=>distance(a,p)-distance(b,p))[0];
     if(near&&handoff(g,near,now,true)){g.seq++;return true}
     if(now-p.specialAt<2600)return false;p.specialAt=now;p.boostUntil=now+420;
   }else if(g.mode==='crown'&&g.holder!==id){
     const h=g.players.find(x=>x.id===g.holder&&!x.eliminated);
     if(h&&crownCanSteal(g,p,now)&&distance(p,h)<1.55&&handoff(g,p,now,true)){g.seq++;return true}
     if(now-p.specialAt<2600||p.boostUntil>now+420)return false;p.specialAt=now;p.boostUntil=Math.max(p.boostUntil||0,now+420);
   }else{
     if(now-p.specialAt<2600||g.mode==='crown'&&p.boostUntil>now+420)return false;p.specialAt=now;p.boostUntil=g.mode==='crown'?Math.max(p.boostUntil||0,now+420):now+420;
   }
 }else throw Error('Acción de arena inválida.');
 g.seq++;return true;
}
export function leaveArena(g,id,now){
 if(!g||g.finished)return;
 tickArena(g,now);if(g.finished)return;const p=g.players.find(x=>x.id===id);if(!p||p.left)return;
 p.left=true;if(!p.eliminated)eliminate(g,p,now,'leave');
 if(g.holder===id){
   const next=choose(g,alive(g));g.holder=next?.id||null;g.transferAt=now+900;
   if(g.mode==='crown'){g.transferAt=now+CROWN_SHIELD_MS;g.holderSince=now;if(next){next.holdStreakMs=0;next.boostUntil=Math.max(next.boostUntil||0,now+CROWN_ESCAPE_MS);newEvent(g,'crown-claim',now,{id:next.id,from:id})}}
   if(g.mode==='bomb')g.fuseAt=Math.min(g.endAt,Math.max(g.fuseAt,now+1500));
 }
 if(alive(g).length<=1)finish(g,now);else g.seq++;
}
export function publicArena(g,id,now){
 if(!g)return null;
 const copyEvent=e=>e?{...e,...(Array.isArray(e.ids)?{ids:[...e.ids]}:{})}:null;
 return {mode:g.mode,startAt:g.startAt,endAt:g.endAt,seq:g.seq,finished:g.finished,finishedAt:g.finishedAt??null,winners:[...g.winners],stepAt:g.stepAt,size:g.size,
   holder:g.holder,transferAt:g.transferAt,fuseAt:g.fuseAt,...(g.mode==='bomb'?{arenaTheme:g.arenaTheme??'neon',bombRound:g.bombRound??1,fuseStartedAt:g.fuseStartedAt??g.startAt,recentEvents:(g.recentEvents||[]).map(copyEvent)}:g.mode==='crown'?{arenaTheme:g.arenaTheme??'palace',holderSince:g.holderSince??g.startAt,crownChanges:g.crownChanges??0,recentEvents:(g.recentEvents||[]).map(copyEvent)}:g.mode==='floor'?{arenaTheme:g.arenaTheme??'glacier',floorRulesVersion:g.floorRulesVersion??1,collapseStage:g.floorCollapseStage??0,recentEvents:(g.recentEvents||[]).map(copyEvent)}:{}),event:copyEvent(g.event),tiles:g.tiles?[...g.tiles]:null,pads:g.pads?.map(p=>({...p}))||[],
   players:g.players.map(p=>({id:p.id,name:p.name,look:p.look?{...p.look}:p.look,bot:p.bot,left:!!p.left,score:p.score,eliminated:p.eliminated,eliminatedAt:p.eliminatedAt,
     x:p.x,y:p.y,vx:p.vx,vy:p.vy,carryMs:p.carryMs,passes:p.passes,...(g.mode==='bomb'?{bonusPasses:p.bonusPasses??0,padsUsed:p.padsUsed??0}:g.mode==='crown'?{steals:p.steals??0,losses:p.losses??0,padsUsed:p.padsUsed??0,holdStreakMs:p.holdStreakMs??0,longestHoldMs:p.longestHoldMs??0,crownLockUntil:p.crownLockUntil??0}:g.mode==='floor'?{jumps:p.jumps??0,safeLandings:p.safeLandings??0}:{}),touched:p.touched,jumpUntil:p.jumpUntil,boostUntil:p.boostUntil,specialAt:p.specialAt}))};
}
