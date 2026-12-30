// Salto Turbo v2: deterministic 30 Hz physics shared by UI, replay and server.
// The original race.mjs remains available for legacy rooms.
export const RACE_RULES=2
export const RACE_FORMATS=Object.freeze({classic:'Copa clásica',mixed:'Copa sorpresa',alternate:'Rutas alternativas'})
export const RACE_DIFFICULTY=Object.freeze({
 easy:{name:'Paseo',speed:.31,lateral:.29,hazard:.84,gate:1.82,jump:.49},
 normal:{name:'Competición',speed:.36,lateral:.31,hazard:1,gate:1.60,jump:.45},
 hard:{name:'Experto',speed:.41,lateral:.34,hazard:1.15,gate:1.44,jump:.43}
})
export function raceSettings(s={}){
 return {raceRules:RACE_RULES,raceSeries:[3,5].includes(+s.raceSeries)?+s.raceSeries:5,raceVariant:Object.hasOwn(RACE_FORMATS,s.raceVariant)?s.raceVariant:'classic',raceDifficulty:Object.hasOwn(RACE_DIFFICULTY,s.raceDifficulty)?s.raceDifficulty:'normal'}
}
const themes=[
 ['#46cafa','#286dde','#6bd5ff','#ffb72d'],
 ['#52e4be','#0088a7','#7decee','#ffe13d'],
 ['#ff96ce','#ad4fd6','#f8b7ea','#ffdc47'],
 ['#ffc642','#ed6948','#ffbe89','#35e8df'],
 ['#9981ff','#533bc0','#7668de','#50ffe1']
]
const track=(name,theme,length,obstacles,gaps=[])=>{
 const [floor,side,sky,accent]=themes[theme]
 const safe=z=>z>6&&z<length-6&&!gaps.some(([a,b])=>z>a-2&&z<b+2)&&!obstacles.some(([kind,d])=>!['pad','spring','wind'].includes(kind)&&Math.abs(z-d)<3)
 const cp=[...new Set([...obstacles.map(([,z])=>z-7),...gaps.flatMap(([a])=>[a-6,a-4,a-3]),...Array.from({length:Math.floor(length/24)},(_,i)=>(i+1)*24)].filter(safe))].sort((a,b)=>a-b)
 return {rules:2,name,theme,length,floor,side,sky,accent,obstacles,gaps,checkpoints:cp}
}
// Deliberately separate jumps and moving obstacles by safe landing distance.
// Each course has a unique layout; repeated practice does not require guessing.
function routeTrack(name,theme,pattern){
 let z=16,previous='',gapEnd=0;const obstacles=[],gaps=[]
 for(let i=0;i<pattern.length;i++){
  const entry=Array.isArray(pattern[i])?pattern[i]:[pattern[i]],kind=entry[0],x=entry[1]??0
  if(i){const separation=previous==='spring'?28:previous==='spin'?23:previous==='gap'?20:previous==='double'?20:previous==='bar'?18:previous==='pendulum'?18:16;z+=separation+(i%3===2?2:0)}
  if(kind==='gap'){const width=entry[1]||4;gaps.push([z,z+width]);gapEnd=z+width}
  else obstacles.push([kind,z,x])
  previous=kind
 }
 return track(name,theme,Math.ceil(Math.max(z,gapEnd)+15),obstacles,gaps)
}
export const modernTracks=[
 routeTrack('Puerto Brisa · Muelle veloz',0,['bar',['gate',-2.3],['spring',-2.3],'wind','slide',['gap',4],'double','gateMove',['pad',0]]),
 routeTrack('Islas de menta · Saltos del arrecife',1,[['gap',4],['gate',2.3],'bar',['gap',5],['pad',-2.3],'pendulum',['gap',5],'gateMove','double']),
 routeTrack('Fábrica de dulces · Carrera de caramelo',2,['slide','gateMove','pendulum','double',['gap',4],['spring',0],'spin',['gate',2.3],'bar',['pad',-2],'double']),
 routeTrack('Molinos del sol · Viento dorado',3,['spin',['wind',1],'bar','gateMove',['spring',0],'pendulum',['wind',-1],'spin',['gap',5],['gate',-2.4],'double']),
 routeTrack('Cumbre neón · Final supersónica',4,['slide','gateMove','spin','double',['gap',5],['spring',0],'pendulum',['wind',1],['gate',-2.4],'spin',['gap',6],'double']),
 routeTrack('Puerto Brisa · Ruta de la boya',0,['gateMove',['pad',2],'pendulum','double',['gap',4],['gate',-2.2],'slide',['spring',0],'spin']),
 routeTrack('Islas de menta · Puentes del volcán',1,['bar',['gap',4],['spring',0],['gate',-2.4],'spin',['wind',1],['gap',5],'gateMove','pendulum','double']),
 routeTrack('Fábrica de dulces · Túnel de chicle',2,['pendulum','double',['gate',2.2],['wind',-1],'gateMove',['spring',0],['gap',5],'spin','slide',['pad',-2],'double']),
 routeTrack('Molinos del sol · Valle de la tormenta',3,[['wind',-1],'gateMove','spin',['gap',5],'double','pendulum',['spring',0],['wind',1],['gate',2.4],'slide','spin','gateMove']),
 routeTrack('Cumbre neón · Portal Prisma',4,[['gate',-2.2],'slide',['spring',0],'spin','pendulum','double',['gap',6],'gateMove',['wind',-1],'slide','gateMove','spin','double'])
]

export function modernRoute(settings,seedRand=Math.random){
 const s=raceSettings(settings),base=s.raceVariant==='alternate'?[5,6,7,8,9]:s.raceVariant==='mixed'?[0,1,2,3,4].map(i=>i+(seedRand()<.5?0:5)):[0,1,2,3,4]
 return s.raceSeries===3?[base[0],base[2],base[4]]:base
}
export function modernTrack(id,difficulty='normal'){
 const level=modernTracks[id];if(!level)return null
 const name=Object.hasOwn(RACE_DIFFICULTY,difficulty)?difficulty:'normal'
 return {...level,difficulty:name,tuning:RACE_DIFFICULTY[name]}
}
export function modernRunner(index=0,difficulty='normal'){
 return {pace:index?[.985,1.0,1.014][(index-1)%3]*(difficulty==='easy'?.90:difficulty==='hard'?1.025:.965):1,x:index?[-3,-1.6,3][(index-1)%3]:0,y:0,z:0,v:0,vx:0,f:0,fall:0,boost:0,checkpoint:0,miss:0,finish:0,grace:0,jumpBuffer:0,held:false,grounded:true,coyote:0,land:0,jumps:0,landings:0,pads:0,passes:0,cleared:[],saves:0,inputs:0,hit:null}
}
export function modernSpawn(ids,id,solo=false,difficulty='normal'){
 const bot=['bot0','bot1','bot2'].indexOf(id);if(solo&&bot>=0)return modernRunner(bot+1,difficulty)
 const p=modernRunner(),i=ids?.indexOf(id)??-1
 if(!solo&&i>=0&&ids.length>1)p.x=(i/(ids.length-1)-.5)*8.4
 return p
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const approach=(v,target,delta)=>v<target?Math.min(target,v+delta):Math.max(target,v-delta)
export function modernHazard(kind,z,frame,x=0,level){
 const factor=level?.tuning?.hazard||1
 if(kind==='gateMove')return Math.sin(frame*.035*factor+z*.43)*2.85
 if(kind==='pendulum')return Math.sin(frame*.048*factor+z*.61)*3.6
 if(kind==='spin')return frame*.057*factor+z
 if(kind==='slide')return Math.sin(frame*.052*factor+z)*3.62
 return x
}
function passed(p,i){if(!p.cleared.includes(i)){p.cleared.push(i);p.passes++}}
export function modernStep(p,level,key){
 if(p.finish)return
 const spec=level.tuning||RACE_DIFFICULTY.normal,k=Number(key);p.f++;if(k!==1)p.inputs++;p.land=Math.max(0,p.land-1)
 if(p.fall){
  p.held=k>=3;p.jumpBuffer=0
  if(--p.fall===0){p.x=0;p.y=p.v=p.vx=0;p.z=p.checkpoint;p.grace=30;p.grounded=true;p.coyote=0;p.saves++}
  else {p.y-=.105;p.vx*=.82;p.x+=p.vx*.3}
  return
 }
 const prev=p.z,jump=k>=3,dir=k%3-1,wasAir=!p.grounded
 if(jump&&!p.held)p.jumpBuffer=5
 else if(p.jumpBuffer)p.jumpBuffer--
 p.held=jump
 if(p.grounded)p.coyote=3;else p.coyote=Math.max(0,p.coyote-1)
 if(p.jumpBuffer&&(p.grounded||p.coyote>0)){p.v=spec.jump;p.grounded=false;p.coyote=0;p.jumpBuffer=0;p.jumps++}
 const boosted=p.boost>0,speed=(boosted?spec.speed*.1+.49:spec.speed)*p.pace
 p.vx=approach(p.vx,dir*spec.lateral,dir?.085:.095)
 // Wind is visible on the floor and only affects the marked strip.
 for(const [kind,z,x] of level.obstacles)if(kind==='wind'&&Math.abs(p.z-z)<3.6)p.vx+=x*.032*spec.hazard
 p.vx=clamp(p.vx,-.42,.42);p.x+=p.vx
 if(!p.grounded){p.y+=p.v;p.v-=.024}
 p.z+=speed;p.boost=Math.max(0,p.boost-1)
 let hit=null
 if(p.y<=0){
  const gap=level.gaps.some(([a,b])=>p.z>=a&&p.z<b)
  if(Math.abs(p.x)>5.95)hit='edge';else if(gap){if(p.coyote>0){p.grounded=false;p.y=Math.min(p.y,-.025);p.v=Math.min(p.v,-.025)}else hit='gap'}
  if(!hit&&!gap){p.v=p.y=0;p.grounded=true;if(wasAir){p.land=5;p.landings++}}
 }
 if(Math.abs(p.x)>6.48)hit='edge'
 for(let i=0;i<level.obstacles.length;i++){
  const [type,z,x=0]=level.obstacles[i],dz=p.z-z
  if(Math.abs(dz)>6.5)continue
  if((type==='pad'||type==='spring')&&prev<z&&dz>=0&&Math.abs(p.x-x)<1.72&&p.y<.35){
   p.boost=type==='spring'?28:36;p.pads++
   if(type==='spring'){p.y=.04;p.v=spec.jump+.07;p.grounded=false;p.jumps++}
  }
  if(p.grace)continue
  const center=modernHazard(type,z,p.f,x,level)
  if(type==='bar'&&Math.abs(dz)<.50&&p.y<.84)hit='bar'
  if(type==='double'&&(Math.abs(dz)<.5||Math.abs(dz-2.15)<.49)&&p.y<.88)hit='double'
  if((type==='gate'||type==='gateMove')&&Math.abs(dz)<.72&&Math.abs(p.x-center)>spec.gate)hit=type
  if(type==='slide'&&Math.abs(dz)<.95&&Math.abs(p.x-center)<1.45)hit='slide'
  if(type==='pendulum'&&Math.abs(dz)<1.02&&Math.abs(p.x-center)<1.30&&p.y<1.42)hit='pendulum'
  if(type==='spin'&&p.y<1.02&&Math.abs(p.x*Math.sin(center)-dz*Math.cos(center))<.46&&Math.abs(p.x*Math.cos(center)+dz*Math.sin(center))<5.55)hit='spin'
  const end=type==='double'?z+3:z+(type==='spin'?5.9:type==='wind'?4:1.4)
  if(!hit&&prev<end&&p.z>=end)passed(p,i)
 }
 if(p.grace)p.grace--
 if(hit){p.hit=hit;p.fall=20;p.boost=0;p.miss++;p.grounded=false;p.jumpBuffer=0;return}
 if(p.grounded)for(const cp of level.checkpoints)if(prev<=cp&&p.z>=cp)p.checkpoint=Math.max(p.checkpoint,cp)
 if(p.z>=level.length){p.z=level.length;p.finish=p.f}
}
export function modernPilot(p,level,index=0){
 let target=0,requestJump=false
 const spec=level.tuning||RACE_DIFFICULTY.normal,speed=(p.boost?spec.speed*.1+.49:spec.speed)*p.pace
 for(const [type,z,x=0] of level.obstacles){
  const d=z-p.z;if(d< (type==='spin'?-5.8:type==='double'?-2.5:-1.25)||d>12)continue
  const future=p.f+Math.max(0,d/speed)
  if(type==='gate'||type==='gateMove')target=modernHazard(type,z,future,x,level)
  if(type==='pad'||type==='spring')target=x
  if(type==='slide'||type==='pendulum'){const pos=modernHazard(type,z,future,x,level);target=pos>0?-3.5:3.5}
  if(type==='bar'||type==='double'){if(d>.65&&d<1.75+(index===1?.15:0))requestJump=true}
  if(type==='pendulum'&&d>.7&&d<1.9)requestJump=true
  if(type==='spin'){target=0;if(d<5.65&&d>-5.15)requestJump=true}
  if(type==='wind')target=-x*1.1
  break
 }
 for(const [a,b] of level.gaps)if(a-p.z>.1&&a-p.z<1.9+(index===1?.1:0)&&b-p.z<10)requestJump=true
 if(index===2&&p.f%213<2&&p.miss<2)target+=.9
 const predicted=p.x+p.vx*1.8,dir=Math.abs(predicted-target)<.14?1:predicted<target?2:0
 return (requestJump&&!p.held?3:0)+dir
}
export function modernBotFinish(level,id){
 const i=['bot0','bot1','bot2'].indexOf(id),p=modernRunner(i+1,level.difficulty)
 while(!p.finish&&p.f<2250)modernStep(p,level,modernPilot(p,level,i))
 return p.finish||0
}
export function modernRaceStats(p){
 return {rules:2,frames:p.f,finish:p.finish||0,distance:Math.round(p.z*10)/10,miss:p.miss,jumps:p.jumps,landings:p.landings,pads:p.pads,passes:p.passes,checkpoint:p.checkpoint,saves:p.saves,inputs:p.inputs}
}

export function modernRaceOrder(run,live,history,active,me,at){
 const rivals=active.filter(id=>id!==me),current=rivals.map(id=>live.get(id)).filter(p=>p&&at-(p.receivedAt??-Infinity)<2200&&Number.isFinite(p.f)&&p.f<=run.f+6)
 let position=1
 for(const p of current){const localAt=history[Math.min(p.f,history.length-1)]??run.z;if(p.finish&&(!run.finish||p.finish<run.finish)||!p.finish&&!run.finish&&p.z>localAt+.1)position++}
 return {place:position,known:current.length===rivals.length,fresh:current.length,total:rivals.length+1}
}
