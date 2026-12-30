import {retroCreate,retroTurn,retroStep,retroNeighbor,retroConnectedWalls,retroSafeWalls,retroParticipated,retroStats,RETRO_SIZE} from '../arcade/snake-retro-core.mjs'
import {normalizeRetroStats} from '../arcade/snake-retro-progress.mjs'
function choose(s){
 const wrap=s.mode==='wrap',blocked=new Set([...s.walls,...s.warning,...s.body.slice(1,-1)]),head=s.body[0],goal=s.food?.cell;
 const open=d=>{const c=retroNeighbor(head,d,wrap);return c>=0&&!blocked.has(c)&&(s.dir+d)%2!==0||c>=0&&!blocked.has(c)&&d===s.dir};
 const choices=[s.dir,(s.dir+1)%4,(s.dir+3)%4].filter(open)
 if(!choices.length)return s.dir;
 const seen=new Set([head]),queue=[]
 for(const d of choices){const cell=retroNeighbor(head,d,wrap);seen.add(cell);queue.push({cell,d});}
 for(let i=0;i<queue.length;i++){const a=queue[i];if(a.cell===goal)return a.d;
  for(let d=0;d<4;d++){const cell=retroNeighbor(a.cell,d,wrap);if(cell>=0&&!blocked.has(cell)&&!seen.has(cell)){seen.add(cell);queue.push({cell,d:a.d})}}
 }
 const size=d=>{const start=retroNeighbor(head,d,wrap),visited=new Set([head,start]),todo=[start];for(let i=0;i<todo.length;i++)for(let k=0;k<4;k++){const v=retroNeighbor(todo[i],k,wrap);if(v>=0&&!blocked.has(v)&&!visited.has(v)){visited.add(v);todo.push(v)}}return visited.size};
 return choices.sort((a,b)=>size(b)-size(a)||a-b)[0]
}
let allSteps=0,allRuns=0,totalWarnings=0,totalWalls=0
for(const mode of ['classic','wrap','maze'])for(const difficulty of ['easy','normal','turbo'])for(const policy of ['guided','random']){
 const results=[]
 for(let i=1;i<=20;i++){
  const s=retroCreate(mode,difficulty,i*97),limit=600;let rng=i*109,lastWalls=s.walls.length;
  while(!s.over&&s.steps<limit){
   rng=(Math.imul(rng,1664525)+1013904223)>>>0;
   const d=policy==='guided'?choose(s):[s.dir,(s.dir+1)%4,(s.dir+3)%4][rng%3];if(d!==s.dir)retroTurn(s,d);retroStep(s);
   if(new Set(s.body).size!==s.body.length||s.body.some(c=>c<0||c>=RETRO_SIZE||s.walls.includes(c))||s.food&&(!s.over&&(s.body.includes(s.food.cell)||s.walls.includes(s.food.cell)))||s.points<0||s.queue.length>2)throw Error(JSON.stringify({mode,difficulty,policy,i,step:s.steps,state:s}))
   if(s.walls.length!==lastWalls){if(!retroSafeWalls(s.walls))throw Error('unsafe or disconnected maze');lastWalls=s.walls.length}
   for(const e of s.events.filter(e=>e.step===s.steps)){totalWarnings+=Number(e.kind==='warning');totalWalls+=Number(e.kind==='wall')}
  }
  if(s.over&&retroParticipated(s)&&!normalizeRetroStats(retroStats(s)))throw Error('invalid result '+JSON.stringify(retroStats(s)))
  allSteps+=s.steps;allRuns++;results.push(s)
 }
 const fruits=results.map(x=>x.eaten).sort((a,b)=>a-b),scores=results.map(x=>x.points);
 console.log(JSON.stringify({mode,difficulty,policy,runs:results.length,finished:results.filter(s=>s.over).length,medianFruit:fruits[Math.floor(fruits.length/2)],maxFruit:Math.max(...fruits),maxScore:Math.max(...scores),gold:results.reduce((a,s)=>a+s.gold,0),walls:results.reduce((a,s)=>a+s.wallsAdded,0)}))
}
console.log(JSON.stringify({allRuns,allSteps,totalWarnings,totalWalls,verified:'no overlapping segments/food/walls; connected layouts; valid terminal stats'}))
