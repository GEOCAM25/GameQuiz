// Authoritative simultaneous 1-vs-1 snake. No client clock, score, RNG or
// coordinate is trusted; the original v1 constructor remains in serpent.mjs.
import {cols,rows} from './snake.mjs';
export const SERPENT_RULES=2,SERPENT_COLS=cols,SERPENT_ROWS=rows;
const cells=cols*rows,vectors=[[0,-1],[1,0],[0,1],[-1,0]];
export const SERPENT_MAPS=Object.freeze({
 neon:{name:'Arena neón',icon:'⚡',desc:'Bordes sólidos y obstáculos anunciados.',wrap:false,palette:['#101c36','#172c4a','#24d6f1','#ff847a'],walls:[]},
 oasis:{name:'Oasis sin bordes',icon:'🌴',desc:'Cruza un borde y aparece al otro lado.',wrap:true,palette:['#143b43','#1d4b51','#79f1c3','#ffc574'],walls:[51,52,53,66,67,68,315,316,317,330,331,332]},
 ruins:{name:'Ruinas del laberinto',icon:'🏛️',desc:'Muros simétricos con corredores anchos.',wrap:false,palette:['#362843','#433653','#a7d8ff','#ffb092'],walls:[75,76,77,78,89,90,91,92,291,292,293,294,305,306,307,308,124,139,244,259]}
});
export const mirroredSerpentDirection=(dir,seat,portrait)=>(dir+(seat===1&&portrait?2:0))%4;
export const SERPENT_SPEEDS=Object.freeze({relax:{name:'Tranquila',delay:355,min:260},normal:{name:'Normal',delay:300,min:185},turbo:{name:'Turbo',delay:250,min:150}});
export const serpentMap=k=>Object.hasOwn(SERPENT_MAPS,k)?k:'neon';
export const serpentSpeed=k=>Object.hasOwn(SERPENT_SPEEDS,k)?k:'normal';
export function serpentSeed(value){let n=2166136261;for(const c of String(value))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0||1}
function rand(m){m.rng=(Math.imul(m.rng,1664525)+1013904223)>>>0;return m.rng/4294967296}
const pick=(m,list)=>list.length?list[Math.floor(rand(m)*list.length)]:null;
const mirror=k=>cells-1-k;
const xy=k=>[k%cols,Math.floor(k/cols)];
const bodyStart=[[149,148,147,146],[234,235,236,237]];
const reserved=new Set([6,9].flatMap((y,i)=>Array.from({length:10},(_,j)=>y*cols+(i?12+j:2+j))));
const startSix=[155,228,57,326,182,201];
const getWalls=m=>m.board.snakes[0].walls;
function cellDistance(a,b,wrap=false){let dx=Math.abs(a%cols-b%cols),dy=Math.abs(Math.floor(a/cols)-Math.floor(b/cols));if(wrap){dx=Math.min(dx,cols-dx);dy=Math.min(dy,rows-dy)}return dx+dy}
function moveCell(k,dir,wrap){let [x,y]=xy(k),[dx,dy]=vectors[dir];x+=dx;y+=dy;if(wrap){x=(x+cols)%cols;y=(y+rows)%rows}return x<0||x>=cols||y<0||y>=rows?-1:y*cols+x}
function fairGold(m,free){const heads=m.board.snakes.map(s=>s.body[0]),wrap=SERPENT_MAPS[m.theme].wrap;let min=Infinity;for(const k of free)min=Math.min(min,Math.abs(cellDistance(k,heads[0],wrap)-cellDistance(k,heads[1],wrap)));return pick(m,free.filter(k=>Math.abs(cellDistance(k,heads[0],wrap)-cellDistance(k,heads[1],wrap))<=min+2));}
function opaqueBoard(m,walls,preserveGold=false){
 const wrap=SERPENT_MAPS[m.theme].wrap,mode=wrap?'wrap':'classic';
 const board={snakes:bodyStart.map((body,i)=>({body:[...body],dir:i?3:1,queue:[],walls:[...walls],mode})),fruits:[],fruitKinds:{},eaten:0,over:false};
 m.board=board;
 for(const f of startSix)if(!walls.includes(f)&&!bodyStart.flat().includes(f)){board.fruits.push(f);board.fruitKinds[f]='normal'}
 const used=new Set([...walls,...board.fruits,...bodyStart.flat()]);while(board.fruits.length<6){const available=[];for(let k=0;k<cells/2;k++)if(!used.has(k)&&!used.has(mirror(k)))available.push(k);const k=pick(m,available);if(k===null)break;for(const cell of [k,mirror(k)]){board.fruits.push(cell);board.fruitKinds[cell]='normal';used.add(cell)}}
 const threshold=Math.floor(m.totalFruits/5)*5;if(board.fruits.length&&(preserveGold||threshold>m.goldSpawnedAt)){const k=fairGold(m,board.fruits);board.fruitKinds[k]='gold';m.goldSpawnedAt=Math.max(m.goldSpawnedAt,threshold)}
 return board;
}
function fillFruits(m,allowGold=true){
 const b=m.board,used=new Set([...getWalls(m),...b.fruits,...b.snakes.flatMap(s=>s.body)]);
 while(b.fruits.length<6){
  const free=[];for(let k=0;k<cells;k++)if(!used.has(k))free.push(k);
  const threshold=Math.floor(m.totalFruits/5)*5,gold=allowGold&&threshold>m.goldSpawnedAt&&!b.fruits.some(x=>b.fruitKinds[x]==='gold');
  const cell=gold?fairGold(m,free):pick(m,free);if(cell===null)break;
  if(gold)m.goldSpawnedAt=threshold;
  b.fruits.push(cell);b.fruitKinds[cell]=gold?'gold':'normal';used.add(cell);
 }
}
export function createSerpentMatch(seed,theme='neon',speed='normal'){
 theme=serpentMap(theme);speed=serpentSpeed(speed);
 const m={rules:2,theme,speed,rng:serpentSeed(seed),board:null,lives:[3,3],food:[0,0],gold:[0,0],fruitPoints:[0,0],longest:[4,4],stepsAlive:[0,0],steps:0,totalFruits:0,goldSpawnedAt:0,hit:[],impactCells:[],ended:false,winner:null,reason:null,epoch:0,turnSeq:[0,0],warning:null,landedObstacles:0,events:[],nextEvent:0};
 opaqueBoard(m,[...SERPENT_MAPS[theme].walls]);return m;
}
function event(m,type,extra={}){m.events.push({seq:++m.nextEvent,type,step:m.steps,...extra});if(m.events.length>10)m.events.shift()}
export function serpentScore(m,i){return Math.max(0,m.fruitPoints[i]+100*(3-m.lives[1-i]));}
export function serpentDelay(m){const {delay,min}=SERPENT_SPEEDS[m.speed];return Math.max(min,delay-Math.floor(m.totalFruits/2)*9-Math.floor(m.steps/45)*6)}
// Keep both spawn lanes and every unblocked tile in one connected area.
function connected(walls,wrap){
 const blocked=new Set(walls),start=bodyStart[0][0],end=bodyStart[1][0];if(blocked.has(start)||blocked.has(end))return false;
 const seen=new Set([start]),queue=[start];for(let pos=0;pos<queue.length;pos++){for(let dir=0;dir<4;dir++){const k=moveCell(queue[pos],dir,wrap);if(k>=0&&!blocked.has(k)&&!seen.has(k)){seen.add(k);queue.push(k)}}}
 return seen.has(end)&&seen.size===cells-blocked.size;
}
function warningSafe(m,spots,checkConnectivity=true){
 const walls=getWalls(m),wrap=SERPENT_MAPS[m.theme].wrap,b=m.board,used=new Set([...walls,...reserved,...b.fruits,...b.snakes.flatMap(s=>s.body)]);
 if(spots.length!==2||new Set(spots).size!==2||spots.some(k=>!Number.isInteger(k)||k<0||k>=cells||used.has(k)||b.snakes.some(s=>cellDistance(s.body[0],k,wrap)<3)))return false;
 return walls.length+2<=48&&(!checkConnectivity||connected([...walls,...spots],wrap));
}
function hazard(m){
 if(m.warning&&m.steps>=m.warning.atStep){
  const proposed=m.warning.cells;m.warning=null;
  if(warningSafe(m,proposed)){for(const s of m.board.snakes)s.walls.push(...proposed);m.landedObstacles+=proposed.length;event(m,'walls',{cells:[...proposed]})}
  else event(m,'wall-cancel',{cells:[...proposed]});
 }
 if(m.steps%18===0&&!m.warning&&getWalls(m).length<48){
  const options=[];for(let k=cols+1;k<cells/2;k++){const pair=[k,mirror(k)];if(warningSafe(m,pair,false))options.push(pair)}
  let chosen=null;while(options.length){const index=Math.floor(rand(m)*options.length),tryPair=options.splice(index,1)[0];if(warningSafe(m,tryPair)){chosen=tryPair;break}}if(chosen){m.warning={cells:[...chosen],atStep:m.steps+3};event(m,'warning',{cells:[...chosen]})}
 }
}
export function queueSerpent(m,i,dir,seq=m.turnSeq[i],epoch=m.epoch){
 if(m.ended||!Number.isInteger(i)||i<0||i>1)throw Error('No participas en este duelo.');
 if(!Number.isInteger(dir)||dir<0||dir>3)throw Error('Dirección inválida.');
 if(epoch!==m.epoch||seq!==m.turnSeq[i])throw Error('Movimiento antiguo. Vuelve a intentar.');
 const s=m.board.snakes[i],last=s.queue.at(-1)??s.dir;
 if(dir===last||(last+dir)%2===0)return false;
 if(s.queue.length>=2)return false;
 s.queue.push(dir);m.turnSeq[i]++;return true;
}
function finish(m,reason){
 if(m.ended)return;
 m.ended=true;m.reason=reason;
 if(reason==='abandono'||reason==='sin-jugadores'){m.winner=null;return}
 if(reason==='vidas'){m.winner=m.lives[0]===m.lives[1]?null:m.lives[0]>m.lives[1]?0:1;return}
 const scores=[serpentScore(m,0),serpentScore(m,1)];m.winner=scores[0]===scores[1]?null:scores[0]>scores[1]?0:1;
}
export function advanceSerpent(m){
 if(m.ended)return m;
 const b=m.board,snakes=b.snakes,wrap=SERPENT_MAPS[m.theme].wrap;
 m.steps++;m.hit=[];m.impactCells=[];
 const next=snakes.map(s=>{s.dir=s.queue.shift()??s.dir;return moveCell(s.body[0],s.dir,wrap)});
 const eats=next.map(k=>b.fruits.includes(k)),occupied=new Set([...getWalls(m),...snakes.flatMap((s,i)=>eats[i]?s.body:s.body.slice(0,-1))]);
 const hit=next.map((k,i)=>k<0||occupied.has(k)||k===next[1-i]);
 for(let i=0;i<2;i++){
  if(hit[i]){m.hit.push(i);m.impactCells.push(next[i]<0?snakes[i].body[0]:next[i]);m.lives[i]=Math.max(0,m.lives[i]-1);continue}
  const s=snakes[i],k=next[i];s.body.unshift(k);m.stepsAlive[i]++;
  if(eats[i]){
   const golden=b.fruitKinds[k]==='gold';m.food[i]++;m.totalFruits++;m.fruitPoints[i]+=golden?30:10;if(golden)m.gold[i]++;b.eaten++;
   b.fruits.splice(b.fruits.indexOf(k),1);delete b.fruitKinds[k];
   m.longest[i]=Math.max(m.longest[i],s.body.length);event(m,golden?'gold':'fruit',{seat:i,cell:k});
  }else s.body.pop();
 }
 if(m.hit.length){
  event(m,m.hit.length===2?'double-hit':'hit',{seats:[...m.hit],cells:[...m.impactCells]});
  if(m.lives.some(x=>x===0)){finish(m,'vidas');b.over=true;return m}
  const walls=[...getWalls(m)],preserveGold=b.fruits.some(k=>b.fruitKinds[k]==='gold');m.epoch++;m.turnSeq=[0,0];m.warning=null;
  opaqueBoard(m,walls,preserveGold);return m;
 }
 fillFruits(m);hazard(m);return m;
}
export function createSerpentOnline(mode,players,seed,startAt,endAt,config){
 if(players.length!==2||new Set(players.map(p=>p.id)).size!==2)throw Error('Se necesita un rival.');
 return {mode,players:players.map(p=>({...p,score:0,correct:0})),serpentRules:2,seq:0,startAt,endAt,next:startAt+serpentDelay({speed:serpentSpeed(config.speed),totalFruits:0,steps:0}),match:createSerpentMatch(seed,config.theme,config.speed),finished:false,winners:[],lastStepAt:startAt,endReason:null};
}
function sync(g){
 const m=g.match;g.players.forEach((p,i)=>{p.score=serpentScore(m,i);p.correct=m.food[i]});
 if(m.ended){g.finished=true;g.endReason=m.reason;
  g.winners=m.reason==='abandono'||m.reason==='sin-jugadores'?[]:m.winner===null?g.players.filter(p=>!p.left).map(p=>p.id):[g.players[m.winner].id];
 }
}
export function tickSerpentOnline(g,now){
 if(g.finished||!Number.isFinite(now)||now<g.startAt)return;
 const until=Math.min(now,g.endAt);
 while(!g.finished&&g.next<=until){
  const stepAt=g.next;advanceSerpent(g.match);g.lastStepAt=stepAt;g.seq++;sync(g);
  g.next=stepAt+(g.match.hit.length?2600:serpentDelay(g.match));if(g.finished)g.endedAt=stepAt;
 }
 if(now>=g.endAt&&!g.finished){finish(g.match,'tiempo');g.endedAt=g.endAt;g.seq++;sync(g)}
}
export function inputSerpentOnline(g,id,a,now){
 if(g.finished||!Number.isFinite(now)||now<g.startAt||now>=g.endAt)throw Error('El duelo no está activo.');
 const i=g.players.findIndex(p=>p.id===id&&!p.left);if(i<0)throw Error('No participas en este duelo.');
 if(a.kind!=='turn'||!Number.isSafeInteger(a.seq)||!Number.isSafeInteger(a.epoch)||!Number.isSafeInteger(a.step))throw Error('Actualiza GameQuiz para jugar este duelo.');
 if(a.step<0||a.step>g.match.steps||g.match.steps-a.step>2||now<g.lastStepAt&&a.step<g.match.steps)throw Error('Tu tablero ya avanzó. Vuelve a girar.');
 if(queueSerpent(g.match,i,a.dir,a.seq,a.epoch)){g.seq++;return true}return false;
}
export function forfeitSerpent(g,now){if(!g?.serpentRules||g.finished)return;finish(g.match,'abandono');g.endedAt=Math.max(g.startAt,Math.min(g.endAt,now));g.seq++;sync(g)}
export function publicSerpent(g,id){
 const m=g.match,i=g.players.findIndex(p=>p.id===id),{rng,turnSeq,events,...safe}=m;
 return {serpentRules:2,players:g.players.map(p=>({...p})),match:{...safe,board:{...m.board,snakes:m.board.snakes.map(({queue,...s})=>({...s,body:[...s.body],walls:[...s.walls]})),fruits:[...m.board.fruits],fruitKinds:{...m.board.fruitKinds}},events:events.map(e=>({...e}))},next:g.next,lastStepAt:g.lastStepAt,endReason:g.endReason,endedAt:g.endedAt??null,my:i>=0?{epoch:m.epoch,seq:turnSeq[i],dir:m.board.snakes[i].queue.at(-1)??m.board.snakes[i].dir,queued:m.board.snakes[i].queue.length}:null};
}
