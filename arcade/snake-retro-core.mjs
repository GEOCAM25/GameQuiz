// Serpiente retro solo, rules v2. Shared online and legacy engines remain
// separate, so saved room snapshots and old controls keep their semantics.
import {cols,rows,snakeModes,snakeSpeeds,freshSnake} from './snake.mjs'
export const RETRO_SIZE=cols*rows
export const RETRO_FRUITS=Object.freeze({apple:{name:'Manzana',points:10},gold:{name:'Dorada',points:30},star:{name:'Estrella',points:20},ice:{name:'Hielo',points:15}})
export const RETRO_THEMES=Object.freeze({lcd:'LCD clásica',neon:'Neón',candy:'Caramelo'})
const directions=[[0,-1],[1,0],[0,1],[-1,0]]
const validDir=d=>Number.isInteger(d)&&d>=0&&d<4
export const retroMode=m=>Object.hasOwn(snakeModes,m)?m:'classic'
export const retroSpeed=d=>Object.hasOwn(snakeSpeeds,d)?d:'normal'
export const retroTheme=t=>Object.hasOwn(RETRO_THEMES,t)?t:'lcd'
export function retroDuelSettings(mode,difficulty){return{snakeMap:{classic:'neon',wrap:'oasis',maze:'ruins'}[retroMode(mode)],snakeSpeed:{easy:'relax',normal:'normal',turbo:'turbo'}[retroSpeed(difficulty)]}}
function random(s){let n=s.rng>>>0;n^=n<<13;n^=n>>>17;n^=n<<5;s.rng=n>>>0||1;return s.rng/4294967296}
function pick(s,list){return list[Math.min(list.length-1,Math.floor(random(s)*list.length))]}
export function retroNeighbor(cell,d,wrap=false){
 if(!Number.isInteger(cell)||cell<0||cell>=RETRO_SIZE||!validDir(d))return -1
 let x=cell%cols+directions[d][0],y=Math.floor(cell/cols)+directions[d][1]
 if(wrap){x=(x+cols)%cols;y=(y+rows)%rows}
 return x>=0&&x<cols&&y>=0&&y<rows?y*cols+x:-1
}
function connected(start,blocked,wrap=false){
 if(start<0||blocked.has(start))return new Set()
 const found=new Set([start]),todo=[start]
 for(let i=0;i<todo.length;i++)for(let d=0;d<4;d++){const p=retroNeighbor(todo[i],d,wrap);if(p>=0&&!blocked.has(p)&&!found.has(p)){found.add(p);todo.push(p)}}
 return found
}
export function retroConnectedWalls(walls,wrap=false){
 const set=new Set(walls),start=Array.from({length:RETRO_SIZE},(_,i)=>i).find(i=>!set.has(i))
 return start!=null&&connected(start,set,wrap).size===RETRO_SIZE-set.size
}
export function retroSafeWalls(walls,wrap=false){
 const blocked=new Set(walls);
 if(!retroConnectedWalls(walls,wrap))return false;
 for(let cell=0;cell<RETRO_SIZE;cell++){if(blocked.has(cell))continue;let exits=0;for(let d=0;d<4;d++){const n=retroNeighbor(cell,d,wrap);if(n>=0&&!blocked.has(n))exits++}if(exits<2)return false}
 return true
}
export function retroCreate(mode='classic',difficulty='normal',seed=1){
 mode=retroMode(mode);difficulty=retroSpeed(difficulty)
 const old=freshSnake(mode)
 return {rules:2,mode,difficulty,seed:(Number(seed)>>>0)||1,rng:(Number(seed)>>>0)||1,body:[...old.body],walls:[...old.walls],dir:1,queue:[],food:{cell:208,kind:'apple'},steps:0,turns:0,eaten:0,points:0,bonusPoints:0,gold:0,stars:0,ice:0,combo:0,bestCombo:0,lastEat:-100,lastGain:0,slow:0,warning:[],wallAt:null,nextWall:4,wallsAdded:0,nearMisses:0,over:false,won:false,reason:null,crashCell:null,seq:0,events:[]}
}
function event(s,kind,extra={}){s.events.push({seq:++s.seq,step:s.steps,kind,...extra});if(s.events.length>14)s.events.shift()}
export function retroTurn(s,d){
 if(!s||s.over||!validDir(d)||s.queue.length>=2)return false
 const last=s.queue.at(-1)??s.dir
 if((last+d)%2===0)return false
 s.queue.push(d);return true
}
export function retroDelay(s){
 const base=snakeSpeeds[s.difficulty]||220,min=s.difficulty==='easy'?112:s.difficulty==='turbo'?82:94
 return Math.max(min,base-Math.floor(s.eaten/4)*11)+(s.slow>0?55:0)
}
function nextFruitKind(s){
 if((s.eaten+1)%5===0)return'gold'
 if(s.mode!=='classic'){
  if((s.eaten+1)%9===0)return'ice'
  if((s.eaten+1)%7===0)return'star'
 }
 return'apple'
}
export function retroSpawn(s){
 const occupied=new Set([...s.body,...s.walls]),free=Array.from({length:RETRO_SIZE},(_,i)=>i).filter(i=>!occupied.has(i))
 if(!free.length){s.over=true;s.won=true;s.reason='full';s.food=null;event(s,'finish',{won:true});return null}
 // Prefer cells reachable without walking through the current body. The
 // tail is considered movable. If temporarily boxed by the body, fall
 // back to a free cell rather than incorrectly calling it a completed game.
 const blocked=new Set([...s.walls,...s.body.slice(1,-1)]),reachable=connected(s.body[0],blocked,s.mode==='wrap'),reachableFree=free.filter(x=>reachable.has(x)&&!s.warning.includes(x))
 const spacious=reachableFree.filter(c=>directions.filter((_,d)=>{const n=retroNeighbor(c,d,s.mode==='wrap');return n>=0&&!blocked.has(n)&&!s.warning.includes(n)}).length>=2);
 const available=spacious.length?spacious:reachableFree.length?reachableFree:free.filter(x=>!s.warning.includes(x))
 s.food={cell:pick(s,available.length?available:free),kind:nextFruitKind(s)};return s.food
}
function distance(a,b){return Math.abs(a%cols-b%cols)+Math.abs(Math.floor(a/cols)-Math.floor(b/cols))}
function planWall(s){
 if(s.mode!=='maze'||s.warning.length||s.wallsAdded>=16||s.eaten<s.nextWall)return
 s.nextWall+=4
 const occupied=new Set([...s.body,...s.walls,s.food?.cell]),head=s.body[0],candidates=[]
 for(let cell=0;cell<RETRO_SIZE;cell++){
  const mirror=RETRO_SIZE-1-cell
  if(cell>=mirror||occupied.has(cell)||occupied.has(mirror)||distance(cell,head)<5||distance(mirror,head)<5)continue
  candidates.push([cell,mirror])
 }
 // Inspect a bounded deterministic sample rather than flood-filling every
 // candidate, keeping obstacle warnings inexpensive on entry-level phones.
 const attempts=Math.min(32,candidates.length);for(let tries=0;tries<attempts;){
  const pair=candidates.splice(Math.floor(random(s)*candidates.length),1)[0],wall=[...s.walls,...pair];tries++;
  if(!pair||!retroSafeWalls(wall,false))continue
  const neighbors=[0,1,2,3].map(d=>retroNeighbor(head,d)).filter(p=>p>=0&&!wall.includes(p)&&!s.body.slice(0,-1).includes(p))
  if(!neighbors.length)continue
  s.warning=pair;s.wallAt=s.steps+6;event(s,'warning',{cells:[...s.warning]});return
 }
}
function applyWall(s){
 if(!s.warning.length||s.steps<s.wallAt)return
 const occupied=new Set([...s.body,s.food?.cell,...s.walls]),newWalls=[...s.walls,...s.warning]
 const safe=s.warning.every(c=>!occupied.has(c)&&distance(c,s.body[0])>1)&&retroSafeWalls(newWalls)
 if(safe){s.walls=newWalls;s.wallsAdded+=s.warning.length;event(s,'wall',{cells:[...s.warning]})}else event(s,'wall-cancel')
 s.warning=[];s.wallAt=null
}
export function retroStep(s){
 if(!s||s.over)return false
 if(s.queue.length){const d=s.queue.shift();if(validDir(d)&&(s.dir+d)%2!==0){s.dir=d;s.turns++}}
 const head=s.body[0],cell=retroNeighbor(head,s.dir,s.mode==='wrap'),ate=cell===s.food?.cell
 s.steps++;s.lastGain=0
 if(s.slow>0)s.slow--
 if(cell<0||s.walls.includes(cell)||s.body.slice(0,ate?undefined:-1).includes(cell)){
  s.over=true;s.won=false;s.reason=cell<0?'edge':s.walls.includes(cell)?'wall':'body';s.crashCell=cell<0?head:cell;event(s,'crash',{reason:s.reason,cell:s.crashCell});return true
 }
 if(!ate)s.body.pop()
 s.body.unshift(cell)
 if(s.mode==='wrap'&&distance(head,cell)>1){s.nearMisses++;event(s,'wrap')}
 if(ate){
  const kind=s.food.kind;s.eaten++;s.combo=s.steps-s.lastEat<=12?s.combo+1:1;s.bestCombo=Math.max(s.bestCombo,s.combo);s.lastEat=s.steps;
  const bonus=s.mode==='classic'?0:Math.min(15,Math.max(0,s.combo-2)*5);s.lastGain=RETRO_FRUITS[kind].points+bonus;s.bonusPoints+=bonus;s.points+=s.lastGain
  if(kind==='gold')s.gold++;if(kind==='star')s.stars++;if(kind==='ice'){s.ice++;s.slow=Math.max(s.slow,8)}
  event(s,'fruit',{fruit:kind,gain:s.lastGain,combo:s.combo});if(s.eaten%4===0)event(s,'level',{level:1+Math.floor(s.eaten/4)});if(s.combo===5)event(s,'combo',{combo:s.combo});retroSpawn(s)
  if(!s.over)planWall(s)
 }
 if(!s.over)applyWall(s)
 return true
}
export const retroParticipated=s=>s.turns>0&&s.steps>=3
export function retroStats(s){return {rules:2,mode:s.mode,difficulty:s.difficulty,points:s.points,bonusPoints:s.bonusPoints,eaten:s.eaten,gold:s.gold,stars:s.stars,ice:s.ice,bestCombo:s.bestCombo,steps:s.steps,turns:s.turns,wallsAdded:s.wallsAdded,length:s.body.length,wraps:s.nearMisses,won:s.won,reason:s.reason,participated:retroParticipated(s)}}

// Local paused session recovery. Whitelist state and revalidate invariants
// before resuming; no coordinates are sent to a profile or leaderboard.
const snapshotInt=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max?value:null;
export function restoreRetro(raw){
 if(!raw||raw.rules!==2||raw.over!==false||retroMode(raw.mode)!==raw.mode||retroSpeed(raw.difficulty)!==raw.difficulty)return null
 const seed=snapshotInt(raw.seed,1,0xffffffff),rng=snapshotInt(raw.rng,1,0xffffffff),steps=snapshotInt(raw.steps,1,200000),turns=snapshotInt(raw.turns,0,200000),eaten=snapshotInt(raw.eaten,0,RETRO_SIZE-4),points=snapshotInt(raw.points,0,RETRO_SIZE*45),bonusPoints=snapshotInt(raw.bonusPoints,0,RETRO_SIZE*15),gold=snapshotInt(raw.gold,0,80),stars=snapshotInt(raw.stars,0,60),ice=snapshotInt(raw.ice,0,50),combo=snapshotInt(raw.combo,0,RETRO_SIZE),bestCombo=snapshotInt(raw.bestCombo,0,RETRO_SIZE),lastEat=snapshotInt(raw.lastEat,-100,200000),slow=snapshotInt(raw.slow,0,8),nextWall=snapshotInt(raw.nextWall,4,RETRO_SIZE+4),wallsAdded=snapshotInt(raw.wallsAdded,0,16),nearMisses=snapshotInt(raw.nearMisses,0,200000),seq=snapshotInt(raw.seq,0,1000000)
 if([seed,rng,steps,turns,eaten,points,bonusPoints,gold,stars,ice,combo,bestCombo,lastEat,slow,nextWall,wallsAdded,nearMisses,seq].includes(null)||turns>steps||nearMisses>steps||eaten>steps||lastEat>steps||combo>bestCombo||bestCombo>eaten||wallsAdded%2||nextWall%4||!validDir(raw.dir))return null
 if(eaten===0?(combo!==0||bestCombo!==0||lastEat!==-100):(combo<1||bestCombo<1||lastEat<1))return null;
 if(wallsAdded>Math.floor(eaten/4)*2||raw.mode!=='maze'&&nextWall!==4||raw.mode==='maze'&&nextWall>eaten+4)return null;
 if(raw.mode!=='wrap'&&nearMisses||raw.mode==='classic'&&(stars||ice||bonusPoints||slow)||raw.mode!=='maze'&&wallsAdded)return null
 const arrayOfCells=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(c=>Number.isInteger(c)&&c>=0&&c<RETRO_SIZE)&&new Set(a).size===a.length
 if(!arrayOfCells(raw.body,RETRO_SIZE)||raw.body.length!==eaten+4||!arrayOfCells(raw.walls,40)||!arrayOfCells(raw.warning,2)||raw.warning.length===1)return null
 const base=freshSnake(raw.mode).walls,additional=raw.walls.filter(c=>!base.includes(c));
 if(additional.some(c=>!additional.includes(RETRO_SIZE-1-c)))return null;
 if(raw.walls.length!==base.length+wallsAdded||base.some(c=>!raw.walls.includes(c))||raw.body.some(c=>raw.walls.includes(c))||!retroSafeWalls(raw.walls,raw.mode==='wrap'))return null
 if(retroNeighbor(raw.body[1],raw.dir,raw.mode==='wrap')!==raw.body[0])return null;
 for(let i=1;i<raw.body.length;i++)if(!directions.some((_,d)=>retroNeighbor(raw.body[i-1],d,raw.mode==='wrap')===raw.body[i]))return null
 const state=retroCreate(raw.mode,raw.difficulty,seed);
 if(!raw.food||!Number.isInteger(raw.food.cell)||raw.food.cell<0||raw.food.cell>=RETRO_SIZE||raw.body.includes(raw.food.cell)||raw.walls.includes(raw.food.cell))return null
 let eg=0,es=0,ei=0;for(let n=1;n<=eaten;n++){if(n%5===0)eg++;else if(raw.mode!=='classic'&&n%9===0)ei++;else if(raw.mode!=='classic'&&n%7===0)es++}
 if(gold!==eg||stars!==es||ice!==ei||points!==eaten*10+gold*20+stars*10+ice*5+bonusPoints||bonusPoints%5||bestCombo<3&&bonusPoints||bonusPoints>Math.max(0,eaten-2)*Math.min(15,Math.max(0,bestCombo-2)*5))return null
 if(!Array.isArray(raw.queue)||raw.queue.length>2||raw.queue.some(d=>!validDir(d)))return null;let dir=raw.dir;for(const d of raw.queue){if((dir+d)%2===0)return null;dir=d}
 let warning=[],wallAt=null
 if(raw.warning.length===2){
  if(raw.mode!=='maze'||raw.warning[0]+raw.warning[1]!==RETRO_SIZE-1||raw.warning.some(c=>raw.walls.includes(c))||!retroSafeWalls([...raw.walls,...raw.warning])||snapshotInt(raw.wallAt,steps+1,steps+6)==null)return null
  warning=[...raw.warning];wallAt=raw.wallAt
 }
 Object.assign(state,{rng,steps,turns,eaten,points,bonusPoints,gold,stars,ice,combo,bestCombo,lastEat,slow,nextWall,wallsAdded,nearMisses,seq,body:[...raw.body],walls:[...raw.walls],warning,wallAt,dir:raw.dir,queue:[...raw.queue],events:[]});
 if(raw.food.kind!==nextFruitKind(state))return null;state.food={cell:raw.food.cell,kind:raw.food.kind};return state
}
