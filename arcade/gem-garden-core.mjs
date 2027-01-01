export const GEM_N=5,GEM_CELLS=25,GEM_POWER=10;
export const GEMS=Object.freeze([{id:'ruby',name:'Rubí',shape:'Corazón',icon:'♥',color:'#ed4164'},{id:'diamond',name:'Diamante',shape:'Rombo',icon:'◆',color:'#3d8ffc'},{id:'star',name:'Estrella',shape:'Estrella',icon:'★',color:'#f8c748'},{id:'emerald',name:'Esmeralda',shape:'Octágono',icon:'▣',color:'#44c771'},{id:'amethyst',name:'Amatista',shape:'Hexágono',icon:'⬣',color:'#a477ec'},{id:'moon',name:'Luna',shape:'Media luna',icon:'☾',color:'#48c7c9'}]);
export const GEM_MODES=Object.freeze({classic:{name:'Cosecha de gemas',icon:'💎'},missions:{name:'Misiones de colores',icon:'🌈'},ice:{name:'Rescate de hielo',icon:'🧊'},rush:{name:'Cosecha exprés',icon:'⏱️'}});
export const GEM_LEVELS=Object.freeze({easy:{name:'Semilla',colors:4,target:15,mission:2,ice:5,layers:1},normal:{name:'Explorador',colors:5,target:13,mission:3,ice:7,layers:1},hard:{name:'Guardián',colors:6,target:12,mission:3,ice:7,layers:2}});
export const GEM_LENGTHS=Object.freeze({quick:{name:'Exprés',moves:12,seconds:45,factor:1},normal:{name:'Normal',moves:18,seconds:65,factor:1.45},long:{name:'Gran jardín',moves:24,seconds:90,factor:1.75}});
export const GEM_WORLDS=Object.freeze({garden:{name:'Jardín luminoso',icon:'🌸'},forest:{name:'Bosque mágico',icon:'🌿'},cave:{name:'Cueva brillante',icon:'✨'}});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),choose=(v,o,d)=>Object.hasOwn(o,v)?v:d,int=(n,a,b)=>Number.isFinite(+n)?clamp(Math.floor(+n),a,b):a,valid=i=>Number.isInteger(i)&&i>=0&&i<GEM_CELLS;
export function gemConfig(v={}){const mode=choose(v?.mode,GEM_MODES,'classic');return {mode,level:choose(v?.level,GEM_LEVELS,'easy'),length:choose(v?.length,GEM_LENGTHS,'quick'),world:choose(v?.world,GEM_WORLDS,'garden'),school:mode!=='rush'&&v?.school===true}}
function random(g,n){g.rng=(Math.imul(g.rng,1664525)+1013904223)>>>0;return Math.floor(g.rng/4294967296*n)}
const neighbors=i=>[i>=GEM_N?i-GEM_N:-1,i<GEM_CELLS-GEM_N?i+GEM_N:-1,i%GEM_N>0?i-1:-1,i%GEM_N<GEM_N-1?i+1:-1].filter(valid);
export function gemCluster(board,i){if(!Array.isArray(board)||board.length!==GEM_CELLS||!valid(i)||!Number.isInteger(board[i]))return [];const type=board[i],seen=new Set([i]),q=[i];while(q.length){const a=q.shift();for(const n of neighbors(a))if(!seen.has(n)&&board[n]===type){seen.add(n);q.push(n)}}return [...seen].sort((a,b)=>a-b)}
export function gemGroups(board){if(!Array.isArray(board)||board.length!==GEM_CELLS)return [];const seen=new Set,groups=[];for(let i=0;i<GEM_CELLS;i++)if(!seen.has(i)){const group=gemCluster(board,i);for(const j of group)seen.add(j);if(group.length>=2)groups.push(group)}return groups}
function shuffle(g,a){for(let i=a.length-1;i>0;i--){const j=random(g,i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function ensureMoves(g){if(gemGroups(g.board).length)return false;for(let i=0;i<12;i++){shuffle(g,g.board);if(gemGroups(g.board).length){g.shuffles++;return true}}
 // A 25-cell board with at most six types necessarily contains a duplicate.
 // Swap a duplicate adjacent to its twin without changing the gem multiset.
 for(let i=0;i<GEM_CELLS;i++){const j=g.board.findIndex((v,k)=>k!==i&&v===g.board[i]);if(j>=0){const k=neighbors(i)[0];[g.board[j],g.board[k]]=[g.board[k],g.board[j]];g.shuffles++;return true}}return false
}
export function createGarden(raw={},seed=Date.now()){
 const cfg=gemConfig(raw),l=GEM_LEVELS[cfg.level],len=GEM_LENGTHS[cfg.length],g={cfg,rng:Number(seed)>>>0,phase:'countdown',countdown:2000,board:[],ice:Array(GEM_CELLS).fill(0),totalIce:0,targets:Array(GEMS.length).fill(0),collected:Array(GEMS.length).fill(0),score:0,targetScore:cfg.mode==='rush'?Math.ceil(len.seconds*(cfg.level==='easy'?5:cfg.level==='normal'?6.3:7.5)):Math.ceil(len.moves*l.target*(cfg.school&&cfg.mode==='classic'?1.35:1)),moves:cfg.school||cfg.mode==='rush'?null:len.moves,moveLimit:cfg.school||cfg.mode==='rush'?null:len.moves,movesUsed:0,time:cfg.mode==='rush'?len.seconds*1000:null,limit:cfg.mode==='rush'?len.seconds*1000:null,energy:0,largest:0,powers:0,shuffles:0,hints:0,undos:0,selected:null,animation:null,animRemaining:0,feedback:null,serial:0,history:null,result:null};
 g.board=Array.from({length:GEM_CELLS},()=>random(g,l.colors));ensureMoves(g);
 if(cfg.mode==='missions'){const chosen=shuffle(g,Array.from({length:l.colors},(_,i)=>i)).slice(0,l.mission);for(const k of chosen)g.targets[k]=Math.ceil((5+(cfg.level==='easy'?0:1))*len.factor)}
 if(cfg.mode==='ice'){const n=Math.min(17,Math.ceil(l.ice*len.factor)),chosen=shuffle(g,Array.from({length:GEM_CELLS},(_,i)=>i)).slice(0,n);for(const i of chosen)g.ice[i]=l.layers===2&&random(g,3)===0?2:1;g.totalIce=g.ice.reduce((a,b)=>a+b,0)}
 return g
}
export function gemSelected(g){if(!g||!valid(g.selected))return [];return gemCluster(g.board,g.selected)}
export function gemScore(group,power=false){const n=group.length;return power?n*8:n*n+(n>=6?n*3:0)}
export function gemExplain(g,power=false){if(!g||!valid(g.selected))return null;const ids=power?gemPowerCells(g.selected):gemSelected(g),n=ids.length,base=power?n*8:n*n,bonus=power?0:n>=6?n*3:0;
 const per=Array(GEMS.length).fill(0);for(const i of ids)per[g.board[i]]++;const goalGain=g.cfg.mode==='missions'?per.reduce((sum,v,i)=>sum+Math.min(v,Math.max(0,g.targets[i]-g.collected[i])),0):g.cfg.mode==='ice'?ids.filter(i=>g.ice[i]>0).length:null;
 return {count:n,points:gemScore(ids,power),goalGain,formula:power?`${n} × 8 = ${base}`:`${n} × ${n} = ${base}${bonus?' + '+bonus+' combo = '+(base+bonus):''}`,charge:power?-GEM_POWER:Math.max(1,n-1),ice:ids.filter(i=>g.ice[i]>0).length,type:power?null:GEMS[g.board[g.selected]].name}}
export function gemPowerCells(i){if(!valid(i))return [];const x=i%GEM_N,y=Math.floor(i/GEM_N),out=[];for(let yy=Math.max(0,y-1);yy<=Math.min(GEM_N-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(GEM_N-1,x+1);xx++)out.push(yy*GEM_N+xx);return out}
export function gemSelect(g,i){if(!g||g.phase!=='active'||!valid(i))return false;g.selected=i;g.feedback=null;g.serial++;return true}
function snapshot(g){return {board:g.board.slice(),ice:g.ice.slice(),collected:g.collected.slice(),score:g.score,energy:g.energy,largest:g.largest,powers:g.powers,shuffles:g.shuffles,moves:g.moves,movesUsed:g.movesUsed,rng:g.rng}}
export function gemUndo(g){if(!g?.cfg.school||g.phase!=='active'||!g.history)return false;const h=g.history;Object.assign(g,h);g.history=null;g.undos++;g.selected=null;g.animation=null;g.feedback={ok:true,text:'Volviste al turno anterior. Prueba otro grupo.'};g.serial++;return true}
export function gemGoal(g){if(g.cfg.mode==='missions')return {current:g.targets.reduce((n,v,i)=>n+Math.min(v,g.collected[i]),0),total:g.targets.reduce((a,b)=>a+b,0),label:'Recolectadas'};if(g.cfg.mode==='ice')return {current:g.totalIce-g.ice.reduce((a,b)=>a+b,0),total:g.totalIce,label:'Hielo roto'};return {current:g.score,total:g.targetScore,label:'Puntos'}}
export function gemGoalDone(g){const p=gemGoal(g);return p.current>=p.total}
function refill(g,removed){const old=g.board,removedSet=new Set(removed),board=Array(GEM_CELLS).fill(-1),drops=Array(GEM_CELLS).fill(0),l=GEM_LEVELS[g.cfg.level];
 for(let x=0;x<GEM_N;x++){let dest=GEM_N-1;for(let y=GEM_N-1;y>=0;y--){const i=y*GEM_N+x;if(!removedSet.has(i)){const j=dest*GEM_N+x;board[j]=old[i];drops[j]=dest-y;dest--}}
 const incoming=dest+1;while(dest>=0){const j=dest*GEM_N+x;board[j]=random(g,l.colors);drops[j]=incoming;dest--}}
 g.board=board;const shuffled=ensureMoves(g);return {drops,shuffled}
}
function apply(g,ids,power){if(!g||g.phase!=='active'||!ids.length||g.moves===0||g.time===0)return false;if(g.cfg.school)g.history=snapshot(g);
 const before=g.board.slice(),oldIce=g.ice.slice();let iceBroken=0;for(const i of ids){const c=before[i];g.collected[c]++;if(g.ice[i]>0){g.ice[i]--;iceBroken++}}
 const points=gemScore(ids,power);g.score+=points;g.largest=Math.max(g.largest,power?0:ids.length);g.movesUsed++;if(g.moves!==null)g.moves--;
 if(power){g.energy=Math.max(0,g.energy-GEM_POWER);g.powers++}else g.energy=Math.min(GEM_POWER*2,g.energy+Math.max(1,ids.length-1));
 const {drops,shuffled}=refill(g,ids);g.animation={before,oldIce,removed:ids.slice(),drops,shuffled,power};g.selected=null;g.phase='pop';g.animRemaining=170;g.feedback={ok:true,text:power?'¡Explosión solar!':ids.length>=6?'¡Supergrupo!':ids.length>=4?'¡Gran combo!':'¡Bien! '+ids.length+' gemas',points,ice:iceBroken};g.serial++;return true
}
export function gemCollect(g){const ids=gemSelected(g);if(ids.length<2)return false;return apply(g,ids,false)}
export function gemPower(g){if(!g||g.energy<GEM_POWER||!valid(g.selected))return false;return apply(g,gemPowerCells(g.selected),true)}
export function gemBestGroup(g){if(!g)return [];const groups=gemGroups(g.board);const utility=ids=>{if(g.cfg.mode==='ice')return ids.filter(i=>g.ice[i]>0).length*45+gemScore(ids)*.25+ids.length*2;if(g.cfg.mode==='missions'){const count=Array(GEMS.length).fill(0);for(const i of ids)count[g.board[i]]++;const gain=count.reduce((sum,v,i)=>sum+Math.min(v,Math.max(0,g.targets[i]-g.collected[i])),0);return gain*30+gemScore(ids)*.35+ids.length}return gemScore(ids)};groups.sort((a,b)=>utility(b)-utility(a)||a[0]-b[0]);return groups[0]||[]}
export function gemHint(g){if(!g||g.phase!=='active'||(!g.cfg.school&&g.hints>=3))return false;let group=gemBestGroup(g);if(!group.length){ensureMoves(g);group=gemBestGroup(g)}if(!group.length)return false;g.selected=group[0];g.hints++;const info=gemExplain(g);g.feedback={ok:true,text:'Pista: '+info.type+' · '+info.formula+' pts.'+(info.goalGain>0?' Avanza '+info.goalGain+' en la meta.':'')};g.serial++;return true}
function end(g){if(g.phase==='done')return;const p=gemGoal(g),won=p.current>=p.total,eff=g.movesUsed?g.score/g.movesUsed:0;g.phase='done';g.selected=null;g.animation=null;g.result={score:g.score,progress:p.current,goal:p.total,won,moves:g.movesUsed,largest:g.largest,powers:g.powers,shuffles:g.shuffles,hints:g.hints,undos:g.undos,stars:won&&(g.cfg.mode==='rush'?g.score>=g.targetScore*1.35:g.cfg.school||g.moves>=Math.floor((g.moveLimit||0)*.15))?3:won?2:p.current>0?1:0,average:Math.round(eff)};g.serial++}
export function gemTick(g,ms){if(!g||!Number.isFinite(ms)||ms<=0||g.phase==='done')return;let d=ms;
 if(g.phase==='countdown'){const q=Math.min(d,g.countdown);g.countdown-=q;d-=q;if(g.countdown<=0){g.phase='active';g.serial++}}
 while(d>0&&g.phase!=='done'){
  if(g.phase==='active'){if(g.time!==null){const q=Math.min(d,g.time);g.time-=q;d-=q;if(g.time<=0)end(g)}break}
  if(g.phase==='pop'||g.phase==='fall'){const q=Math.min(d,g.animRemaining);g.animRemaining-=q;d-=q;if(g.time!==null)g.time=Math.max(0,g.time-q);
   if(g.animRemaining<=0){if(g.phase==='pop'){g.phase='fall';g.animRemaining=230;g.serial++}else if((g.cfg.mode!=='rush'&&gemGoalDone(g))||g.moves===0||g.time===0)end(g);else{g.phase='active';if(g.animation?.shuffled)g.feedback={ok:true,text:'¡Jardín renovado! Nuevos grupos disponibles.',points:g.feedback?.points||0};g.serial++}}
  }else break
 }
}
export function gemScope(v){return typeof v==='string'&&/^[a-zA-Z0-9_:-]{1,120}$/.test(v)?v:'guest'}
export function gemKey(cfg){const c=gemConfig(cfg);return [c.mode,c.level,c.length,c.school?'school':'arcade'].join(':')}
export function gemRecords(raw){const out={};if(raw&&typeof raw==='object')for(const mode of Object.keys(GEM_MODES))for(const level of Object.keys(GEM_LEVELS))for(const length of Object.keys(GEM_LENGTHS))for(const school of [false,true]){const k=gemKey({mode,level,length,school}),v=raw[k];if(v&&typeof v==='object')out[k]={score:int(v.score,0,1000000),stars:int(v.stars,0,3),plays:int(v.plays,0,99999),largest:int(v.largest,0,GEM_CELLS)}}return out}
export function gemSave(raw,g){const r=gemRecords(raw);if(g?.phase!=='done'||!g.result||g.dailyKey)return r;const k=gemKey(g.cfg),o=r[k]||{score:0,stars:0,plays:0,largest:0};r[k]={score:Math.max(o.score,g.score),stars:Math.max(o.stars,g.result.stars),plays:Math.min(99999,o.plays+1),largest:Math.max(o.largest,g.largest)};return r}
// A daily board is deterministic for the local calendar date. It never needs a
// room, account, remote clock or leaderboard; its records are independent.
export function gemDailyKey(date=new Date()){const d=date instanceof Date&&Number.isFinite(date.getTime())?date:new Date();return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function validDaily(v){if(typeof v!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(v))return false;const y=+v.slice(0,4),m=+v.slice(5,7),d=+v.slice(8);if(y<2000||y>2100)return false;const date=new Date(Date.UTC(y,m-1,d));return date.getUTCFullYear()===y&&date.getUTCMonth()===m-1&&date.getUTCDate()===d}
export function gemDailySeed(key){if(!validDaily(key))return null;let h=2166136261;for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h}
export function createDailyGarden(key=gemDailyKey()){if(!validDaily(key))key=gemDailyKey();const g=createGarden({mode:'classic',level:'normal',length:'quick',world:'garden',school:false},gemDailySeed(key));g.dailyKey=key;g.targetScore=180;return g}
export function gemDailyRecords(raw){const out={};if(raw&&typeof raw==='object')for(const key of Object.keys(raw).filter(validDaily).sort().slice(-31)){const v=raw[key];if(v&&typeof v==='object')out[key]={score:int(v.score,0,1000000),stars:int(v.stars,0,3),plays:int(v.plays,0,99999),largest:int(v.largest,0,GEM_CELLS)}}return out}
export function gemDailySave(raw,g){const r=gemDailyRecords(raw);if(g?.phase!=='done'||!g.result||!validDaily(g.dailyKey))return r;const k=g.dailyKey,o=r[k]||{score:0,stars:0,plays:0,largest:0};r[k]={score:Math.max(o.score,g.score),stars:Math.max(o.stars,g.result.stars),plays:Math.min(99999,o.plays+1),largest:Math.max(o.largest,g.largest)};return gemDailyRecords(r)}
// Shared challenge links contain only the daily board date (no score, account
// token, room or identity). Invalid input cannot create an arbitrary seed.
export function gemSharedDay(search=''){try{const params=new URLSearchParams(search),values=params.getAll('retoGemas');return values.length===1&&validDaily(values[0])?values[0]:null}catch{return null}}
export function gemDailyLink(origin,pathname,key){const url=new URL(pathname,origin);if(validDaily(key))url.searchParams.set('retoGemas',key);url.hash='pulso/gems';return url.href}
