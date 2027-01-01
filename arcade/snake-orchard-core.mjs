// Pulso-only Snake orchard. Fixed discrete ticks; replay-derived score.
export const orchardSize=10
export const orchardMaps=[
 {name:'Huerto soleado',icon:'🍎',color:'#bfe9a3',accent:'#527b36',obstacle:'stone',walls:[22,27,72,77]},
 {name:'Bosque de menta',icon:'🌿',color:'#a6ded0',accent:'#31776b',obstacle:'log',walls:[13,16,33,36,73,76]},
 {name:'Jardín neón',icon:'🌌',color:'#b8c7f4',accent:'#5b49a9',obstacle:'crystal',walls:[21,28,31,38,61,68,71,78]}
]
export const orchardSkins=[
 {name:'Menta',asset:'snake-mint',color:'#55b959',stripe:'#bbee78'},
 {name:'Coral',asset:'snake-coral',color:'#dc6c74',stripe:'#ffd1a3'},
 {name:'Nova',asset:'snake-nova',color:'#6964d8',stripe:'#a6e9ff'}
]
export const orchardFruits=[
 {name:'Manzana',icon:'🍎',asset:'apple',points:100},
 {name:'Plátano',icon:'🍌',asset:'banana',points:110},
 {name:'Arándano',icon:'🫐',asset:'berry',points:120},
 {name:'Sandía',icon:'🍉',asset:'melon',points:130},
 {name:'Fruta dorada',icon:'⭐',asset:'gold',points:250}
]
export const orchardSpeeds={tranquilo:400,normal:300,rapido:220}
const initialBody=[54,53,52],protectedCells=new Set([54,53,52,55,56,44,64])
const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
const modes=new Set(['expres','recetas','diario','escuela'])
const dailyValid=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d
export const orchardOpposite=d=>(d+2)%4
export function orchardNeighbor(cell,dir){
 if(!int(cell,99)||!int(dir,3))return -1
 const x=cell%10,y=Math.floor(cell/10),[dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][dir],nx=x+dx,ny=y+dy
 return nx<0||nx>=10||ny<0||ny>=10?-1:ny*10+nx
}
export function orchardDailySeed(day){let h=2166136261;for(const c of 'huerto-turbo-v1:'+day)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h}
export const orchardDailyMap=d=>orchardDailySeed(d)%3
function nextRandom(s,n){let y,limit=Math.floor(0x100000000/n)*n;do{s.rng=(s.rng+0x9e3779b9)>>>0;y=Math.imul(s.rng^(s.rng>>>16),0x21f0aaad);y=Math.imul(y^(y>>>15),0x735a2d97);y=(y^(y>>>15))>>>0}while(y>=limit);return y%n}
function shuffle(s,arr){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=nextRandom(s,i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
export function orchardLimit(mode,difficulty){if(!modes.has(mode)||!Object.hasOwn(orchardSpeeds,difficulty))return 0;return mode==='escuela'?4096:Math.floor((mode==='expres'?45000:60000)/orchardSpeeds[difficulty])}
function validSettings(settings){return settings&&modes.has(settings.mode)&&int(settings.seed,0xffffffff)&&int(settings.map,2)&&int(settings.skin,2)&&Object.hasOwn(orchardSpeeds,settings.difficulty)&&(settings.mode!=='diario'||(dailyValid(settings.day)&&settings.seed===orchardDailySeed(settings.day)&&settings.map===orchardDailyMap(settings.day)&&settings.difficulty==='normal'))&&(settings.mode!=='escuela'||settings.difficulty==='tranquilo')}
export function orchardReachable(start,blocked){
 const set=new Set(),seen=new Set(blocked),q=[start];if(!int(start,99)||seen.has(start))return set;seen.add(start);set.add(start)
 for(let at=0;at<q.length;at++){const a=q[at];for(let d=0;d<4;d++){const n=orchardNeighbor(a,d);if(n>=0&&!seen.has(n)){seen.add(n);set.add(n);q.push(n)}}}return set
}
export function orchardTarget(s){return s.mode==='expres'||s.recipeIndex>=s.recipes.length?null:s.recipes[s.recipeIndex][s.ingredientIndex]}
function reachableCells(s){const blocked=new Set([...s.walls,...s.body.slice(1,-1)]);const reach=orchardReachable(s.body[0],blocked);return [...reach].filter(p=>!s.body.includes(p))}
function foodSpace(s){const used=new Set(s.food.map(f=>f.cell));return reachableCells(s).filter(p=>!used.has(p))}
function putFood(s,type){const cells=foodSpace(s);if(!cells.length)return false;const cell=cells[nextRandom(s,cells.length)];s.food.push({cell,type});return true}
function maintainFoods(s){
 const target=orchardTarget(s)
 if(target!==null&&!s.food.some(f=>f.type===target)){
  if(s.food.length>=3)s.food.pop();putFood(s,target)
 }
 while(s.food.length<3){
  const types=[0,1,2,3].filter(t=>!s.food.some(f=>f.type===t))
  let type=types.length?types[nextRandom(s,types.length)]:nextRandom(s,4)
  if(s.fruits>0&&s.fruits%4===0&&!s.food.some(f=>f.type===4)&&s.goldSpawnAt!==s.fruits){
   if(nextRandom(s,3)===0){type=4;s.goldSpawnAt=s.fruits}
  }
  if(!putFood(s,type))break
 }
}
function respawn(s){s.body=initialBody.slice();s.dir=1;s.food=[];maintainFoods(s)}
export function orchardCreate(settings){
 if(!validSettings(settings))return null
 const {mode,map,skin,difficulty,seed,day}=settings,s={rules:1,mode,map,skin,difficulty,seed,...(mode==='diario'?{day}:{}),rng:(seed^0xa511e9b3)>>>0,tick:0,limit:orchardLimit(mode,difficulty),body:initialBody.slice(),dir:1,food:[],points:0,fruits:0,targetFruits:0,wrongFruits:0,gold:0,crashes:0,lives:mode==='escuela'?Infinity:3,maxLength:3,combo:0,bestCombo:0,recipeIndex:0,ingredientIndex:0,recipes:[],walls:[],extraWalls:0,goldSpawnAt:-1,finished:false,reason:null,event:'start'}
 const base=orchardMaps[map].walls;s.walls=base.slice(0,difficulty==='tranquilo'?Math.ceil(base.length/2):base.length)
 s.recipes=Array.from({length:3},()=>shuffle(s,[0,1,2,3]).slice(0,3));maintainFoods(s);return s
}
export function orchardEnqueue(queue,current,dir){if(!Array.isArray(queue)||queue.length>=2||!int(current,3)||!int(dir,3))return false;const prior=queue.length?queue.at(-1):current;if(dir===prior||dir===orchardOpposite(prior))return false;queue.push(dir);return true}
function addObstacle(s){
 if(s.extraWalls>=3||s.difficulty==='tranquilo'||s.mode==='escuela')return
 const head=s.body[0],foodSet=new Set(s.food.map(f=>f.cell)),blocked=new Set([...s.walls,...s.body,...protectedCells,...foodSet])
 const candidates=shuffle(s,Array.from({length:100},(_,i)=>i).filter(i=>!blocked.has(i)&&Math.abs(i%10-head%10)+Math.abs(Math.floor(i/10)-Math.floor(head/10))>=3))
 for(const cell of candidates){const walls=[...s.walls,cell],reach=orchardReachable(head,[...walls,...s.body.slice(1,-1)]);if(s.food.every(f=>reach.has(f.cell))&&reach.size>=8){s.walls.push(cell);s.extraWalls++;return}}
}
function finish(s,why){s.finished=true;s.reason=why;s.event='finished';return s}
export function orchardStep(s,dir=s.dir){
 if(!s||s.finished||!int(dir,3)||dir===orchardOpposite(s.dir))return false
 s.tick++;s.dir=dir;s.event='move'
 const next=orchardNeighbor(s.body[0],dir),f=s.food.find(x=>x.cell===next),grow=!!f,occupied=s.body.slice(0,grow?s.body.length:-1)
 if(next<0||s.walls.includes(next)||occupied.includes(next)){
  s.crashes++;if(Number.isFinite(s.lives))s.lives--;s.combo=0;s.event='crash'
  if(s.lives<=0){finish(s,'lives');return true}
  respawn(s)
 }else{
  s.body.unshift(next)
  if(f){
   s.food=s.food.filter(x=>x.cell!==next);s.fruits++;s.event='eat';s.points+=orchardFruits[f.type].points;s.maxLength=Math.max(s.maxLength,s.body.length)
   if(f.type===4){s.gold++;s.event='gold'}
   const target=orchardTarget(s)
   if(target!==null){
    if(f.type===target){s.targetFruits++;s.combo++;s.bestCombo=Math.max(s.bestCombo,s.combo);s.points+=80;s.ingredientIndex++;s.event='target'
     if(s.ingredientIndex===3){s.recipeIndex++;s.ingredientIndex=0;s.points+=250;s.event='recipe'}
    }else if(f.type!==4){s.wrongFruits++;s.combo=0;s.event='wrong'}
   }else{s.combo++;s.bestCombo=Math.max(s.bestCombo,s.combo)}
   if(s.recipeIndex>=3&&s.mode!=='expres'){finish(s,'recipes');return true}
   if(s.body.length+s.walls.length>=100){finish(s,'filled');return true}
   if(s.fruits%4===0)addObstacle(s)
   maintainFoods(s)
  }else{s.body.pop();if(s.food.length<3)maintainFoods(s)}
 }
 if(s.tick>=s.limit){finish(s,'time');return true}
 return true
}
export function orchardReplay(v){
 if(!v||v.rules!==1||!['expres','recetas','diario'].includes(v.mode)||!validSettings(v)||typeof v.steps!=='string'||!(/^[0-3]+$/).test(v.steps)||v.steps.length>orchardLimit(v.mode,v.difficulty))return null
 const s=orchardCreate(v);for(let i=0;i<v.steps.length;i++){if(s.finished||!orchardStep(s,+v.steps[i]))return null}if(!s.finished)return null
 const win=v.mode==='expres'?['time','filled'].includes(s.reason):s.reason==='recipes'||s.reason==='filled'
 return {rules:1,mode:s.mode,map:s.map,skin:s.skin,difficulty:s.difficulty,seed:s.seed,...(s.mode==='diario'?{day:s.day}:{}),steps:v.steps,points:s.points,fruits:s.fruits,targetFruits:s.targetFruits,wrongFruits:s.wrongFruits,gold:s.gold,crashes:s.crashes,lives:s.lives,maxLength:s.maxLength,bestCombo:s.bestCombo,recipes:s.recipeIndex,reason:s.reason,ticks:s.tick,win,medals:s.mode==='expres'?(s.points>=1800?3:s.points>=850?2:s.points>=200?1:0):s.recipeIndex}
}
export function orchardProgressFields(v){const s=orchardReplay(v);return s?{kind:'solo',score:s.points,total:orchardLimit(s.mode,s.difficulty),correct:s.fruits,streak:s.bestCombo,completed:true,final:true,win:s.win,accuracy:false,snakeOrchardStats:s}:null}
export function orchardProgressRow(v,id,date){const f=orchardProgressFields(v);if(!f||!/^orchard:[\w-]{8,96}$/.test(id)||!Number.isFinite(date)||f.snakeOrchardStats.mode!=='diario'&&id.startsWith('orchard:daily-'))return null;return {mode:'snake-mini',id:f.snakeOrchardStats.mode==='diario'?'orchard:daily-'+f.snakeOrchardStats.day:id,date,...f}}
export function orchardDetail(v){const s=orchardReplay(v);return s?orchardMaps[s.map].name+' · '+s.fruits+' frutas · '+(s.mode==='expres'?s.maxLength+' de largo':s.recipes+'/3 recetas')+' · '+s.crashes+(s.crashes===1?' choque':' choques'):''}
export function accumulateOrchardStats(g,row){const s=orchardReplay(row.snakeOrchardStats);if(!s)return g;g.soFruits=(g.soFruits||0)+s.fruits;g.soRecipes=(g.soRecipes||0)+s.recipes;g.soGold=(g.soGold||0)+s.gold;g.soPerfect=(g.soPerfect||0)+Number(s.win&&!s.crashes);g.soDaily=(g.soDaily||0)+Number(s.mode==='diario'&&s.win);g.soLength=Math.max(g.soLength||0,s.maxLength);g.soBest=Math.max(g.soBest||0,s.points);g.soMapMask=(g.soMapMask||0)|(s.win?1<<s.map:0);return g}
export function orchardAchievementMedals(g,pending=false){if(g?.mode!=='snake-mini')return [];return [['🍎','Primera cosecha',g.soFruits>=1],['⭐','Fruta dorada',g.soGold>=1],['🥗','Primera receta',g.soRecipes>=1],['🐍','Serpiente larga',g.soLength>=10],['🗓️','Huerto del día',g.soDaily>=1],['🏅','Tres huertos',g.soMapMask===7]].map(([mark,name,earned])=>({mark,name,earned:!!earned})).filter(m=>pending||m.earned)}
