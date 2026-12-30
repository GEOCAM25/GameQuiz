// Bowling v2: deterministic 120 Hz bowling physics and independent lanes.
// No timestamps or random numbers enter shot simulation.
export const BOWLING_RULES=2
export const BOWL_PINS=Array.from({length:10},(_,i)=>{let row=0;while((row+1)*(row+2)/2<=i)row++;const col=i-row*(row+1)/2;return {id:i,x:(col-row/2)*28,z:900+row*24.25}})
const ALL=1023,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),count=mask=>BOWL_PINS.filter(p=>mask&(1<<p.id)).length
export const BOWL_OIL={house:{name:'Club clásico',front:260,hook:62,drag:14,grip:1},dry:{name:'Pista seca',front:130,hook:91,drag:22,grip:1.3},sport:{name:'Patrón deportivo',front:450,hook:48,drag:9,grip:.75}}
export const BOWL_BALLS={light:{name:'10 lb · ligera',weight:10,speed:1.07,impact:.90,hook:1.14,color:'#ed6988'},medium:{name:'13 lb · equilibrada',weight:13,speed:1,impact:1,hook:1,color:'#6e63e6'},heavy:{name:'16 lb · pesada',weight:16,speed:.94,impact:1.08,hook:.88,color:'#0ebbaf'}}
export const BOWL_FORMATS={quick:'Exprés · 3 cuadros',half:'Media partida · 5 cuadros',classic:'Reglamentaria · 10 cuadros'}
export const BOWL_CPU={easy:'Aprendiz',normal:'Club',hard:'Experto'}
export const BOWL_THEMES={club:'Club retro',ocean:'Ocean LED',neon:'Arena violeta'}
export function modernBowlSettings(s={}){
 return {bowlingRules:2,bowlingVariant:Object.hasOwn(BOWL_FORMATS,s.bowlingVariant)?s.bowlingVariant:'classic',bowlingOil:Object.hasOwn(BOWL_OIL,s.bowlingOil)?s.bowlingOil:'house',bowlingBall:Object.hasOwn(BOWL_BALLS,s.bowlingBall)?s.bowlingBall:'medium',bowlingTheme:Object.hasOwn(BOWL_THEMES,s.bowlingTheme)?s.bowlingTheme:'club',bowlingDifficulty:Object.hasOwn(BOWL_CPU,s.bowlingDifficulty)?s.bowlingDifficulty:'normal',bowlingCPU:[0,1,2,3].includes(+s.bowlingCPU)?+s.bowlingCPU:1,bowlingTime:[45,75,120].includes(+s.bowlingTime)?+s.bowlingTime:75,bowlingBumpers:s.bowlingBumpers===true}
}
export const bowlFrames=s=>s.bowlingVariant==='quick'?3:s.bowlingVariant==='half'?5:10
export function modernBowlScore(frames,total){
 let score=0,complete=0;
 const values=Array.from({length:total},(_,i)=>{const f=frames[i]||[],n=f[0]??0,m=f[1]??0,tail=frames.slice(i+1).flat();let v=null;
  if(i===total-1){if(f.length>=(n===10||n+m===10?3:2))v=f.reduce((a,b)=>a+b,0)}
  else if(n===10){if(tail.length>=2)v=10+tail[0]+tail[1]}
  else if(f.length===2&&n+m===10){if(tail.length)v=10+tail[0]}
  else if(f.length===2)v=n+m
  if(v!==null){score+=v;complete++;return score}return null
 });return {score,complete,values}
}
function checkControls(a){
 if(!Number.isFinite(a.x)||Math.abs(a.x)>42||!Number.isFinite(a.angle)||Math.abs(a.angle)>.15||!Number.isFinite(a.power)||a.power<.20||a.power>1||!Number.isFinite(a.spin)||Math.abs(a.spin)>1)throw Error('Ajusta posición, dirección, fuerza y efecto.')
 return {x:Math.round(a.x*100)/100,angle:Math.round(a.angle*100000)/100000,power:Math.round(a.power*1000)/1000,spin:Math.round(a.spin*1000)/1000}
}
function startBall(a,cfg){const mass=BOWL_BALLS[cfg.bowlingBall],speed=(320+a.power*400)*mass.speed;return {x:a.x,z:12,vx:Math.sin(a.angle)*speed,vz:Math.cos(a.angle)*speed,gutter:false,active:true,bounces:0,maxSpeed:speed}}
function moveBall(b,a,cfg,dt){
 if(!b.active)return
 if(b.gutter){b.z+=b.vz*dt;if(b.z>1010)b.active=false;return}
 const oil=BOWL_OIL[cfg.bowlingOil],mass=BOWL_BALLS[cfg.bowlingBall],progress=clamp((b.z-oil.front)/(900-oil.front),0,1)
 b.vx+=a.spin*oil.hook*mass.hook*progress*progress*dt
 const drag=oil.drag*(.33+.67*progress),v=Math.hypot(b.vx,b.vz),mul=Math.max(.70,1-drag*dt/(v||1));b.vx*=mul;b.vz*=mul
 b.x+=b.vx*dt;b.z+=b.vz*dt
 if(Math.abs(b.x)>49){
  if(cfg.bowlingBumpers){b.x=Math.sign(b.x)*48.8;b.vx=-b.vx*.68;b.bounces++}
  else {b.gutter=true;b.x=Math.sign(b.x||1)*61;b.vx=0}
 }
 if(b.z>1010)b.active=false
}
export function bowlPreview(controls,settings={}){
 const cfg=modernBowlSettings(settings),a=checkControls(controls),b=startBall(a,cfg),points=[]
 for(let k=0;k<900&&b.active;k++){if(k%6===0)points.push([b.x,b.z,b.gutter?0:1]);moveBall(b,a,cfg,1/120);if(b.z>=900)break}
 points.push([b.x,b.z,b.gutter?0:1])
 return {points,gutter:b.gutter,deck:b.gutter?null:b.x,bounces:b.bounces,speed:Math.round(b.maxSpeed*.066)}
}
export function simulateModernBowl(mask,controls,settings={},record=true,layout=null){
 if(!Number.isInteger(mask)||mask<0||mask>ALL)throw Error('Estado de pinos inválido.')
 const cfg=modernBowlSettings(settings),a=checkControls(controls),mass=BOWL_BALLS[cfg.bowlingBall],b=startBall(a,cfg)
 const pins=BOWL_PINS.map(p=>{const moved=layout?.find(v=>v.id===p.id);return {...p,...(moved&&Number.isFinite(moved.x)&&Math.abs(moved.x)<=80&&Number.isFinite(moved.z)&&moved.z>=860&&moved.z<=1050?{x:moved.x,z:moved.z}:{}),vx:0,vz:0,fallen:!(mask&(1<<p.id)),present:!!(mask&(1<<p.id)),fall:0,dir:0}}),frames=[];let hit=false,first=null,step=0
 const sample=()=>[Math.round(b.x*10)/10,Math.round(b.z*10)/10,b.active?1:0,...pins.flatMap(p=>[Math.round(p.x*10)/10,Math.round(p.z*10)/10,Math.round(p.fall*100)/100,Math.round(p.dir*100)/100])]
 const dt=1/120,br=10.5,pr=6.15
 if(record)frames.push(sample())
 for(;step<900;step++){
  moveBall(b,a,cfg,dt)
  if(b.active&&!b.gutter)for(const p of pins){
   if(!p.present)continue;const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz)
   if(d>=br+pr||d<.001)continue;const nx=dx/d,nz=dz/d,over=br+pr-d+.02,v=(b.vx-p.vx)*nx+(b.vz-p.vz)*nz
   p.x+=nx*over;p.z+=nz*over;if(v<=0)continue
   if(first===null)first={id:p.id,x:Math.round(b.x*10)/10,frame:step}
   const impulse=v*.94*mass.impact;p.vx+=nx*impulse;p.vz+=nz*impulse;b.vx-=nx*impulse*.11/mass.impact;b.vz-=nz*impulse*.11/mass.impact
   if(impulse>58){p.fallen=true;p.dir=Math.atan2(p.vx,p.vz);hit=true}
  }
  for(const p of pins)if(p.present){p.x+=p.vx*dt;p.z+=p.vz*dt;const speed=Math.hypot(p.vx,p.vz),mul=Math.max(0,1-(p.fallen?146:166)*dt/(speed||1));p.vx*=mul;p.vz*=mul;if(p.fallen)p.fall=Math.min(1,p.fall+dt*4.9);if(Math.abs(p.x)>80||p.z>1050||p.z<860){p.fallen=true;p.fall=1;p.x=clamp(p.x,-82,82);p.z=clamp(p.z,850,1050);p.vx=p.vz=0}}
  for(let i=0;i<10;i++)for(let j=i+1;j<10;j++){const u=pins[i],v=pins[j];if(!u.present||!v.present)continue;const dx=v.x-u.x,dz=v.z-u.z,d=Math.hypot(dx,dz),D=u.fallen||v.fallen?13.5:pr*2;if(d>=D||d<.001)continue;const nx=dx/d,nz=dz/d,over=(D-d+.02)*.5;u.x-=nx*over;u.z-=nz*over;v.x+=nx*over;v.z+=nz*over;const force=(u.vx-v.vx)*nx+(u.vz-v.vz)*nz;if(force<=0)continue;const impulse=force*.78;u.vx-=nx*impulse;u.vz-=nz*impulse;v.vx+=nx*impulse;v.vz+=nz*impulse;for(const p of [u,v])if(impulse>64){p.fallen=true;p.dir=Math.atan2(p.vx,p.vz)}}
  if(record&&step%8===7)frames.push(sample());if(!b.active&&pins.every(p=>!p.present||Math.hypot(p.vx,p.vz)<4&&(!p.fallen||p.fall>=1)))break
 }
 if(record)frames.push(sample())
 const standing=pins.reduce((m,p)=>p.present&&!p.fallen?m|(1<<p.id):m,0)
 const positions=pins.filter(p=>p.present&&!p.fallen).map(p=>({id:p.id,x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100}));return {rules:2,standing,positions,knocked:count(mask)-count(standing),gutter:b.gutter&&first===null,hit,frames,duration:Math.max(700,Math.round((step+1)*1000/120)),controls:a,first,speed:Math.round(b.maxSpeed*.066),bounces:b.bounces}
}
// Recognized named leave patterns; do not pretend every complex leave is a split.
const splitPairs=[[6,9],[1,6],[2,9],[1,9],[2,6],[3,5],[3,9],[5,6],[6,8],[7,9],[3,6],[5,9]]
export function bowlSplit(mask){if(mask&1||count(mask)<2)return false;return splitPairs.some(([a,b])=>mask===((1<<a)|(1<<b)))||[0b1001001000,0b1000000100,0b1001000000].includes(mask)}
// A 0 then 10 is a spare, never a strike. Bonus balls only count as
// strikes if they start a freshly racked set; the fill-ball slash is display-only.
export function bowlRollType(f,roll,before,n,last){
 const newRack=roll===0||last&&(roll===1&&f[0]===10||roll===2&&(f[0]===10&&f[1]===10||f[0]!==10&&f[0]+f[1]===10))
 return {strike:n===10&&before===ALL&&newRack,spare:roll===1&&f[0]!==10&&f[0]+n===10}
}
export function bowlingMark(f,j){const n=f[j];if(n==null)return '';if(j===1&&f[0]!==10&&f[0]+n===10||j===2&&f[0]===10&&f[1]!==10&&f[1]+n===10)return '/';return n===10?'X':n===0?'–':String(n)}
const freshStats=()=>({rolls:0,manual:0,knocked:0,strikes:0,spares:0,splits:0,splitMade:0,gutters:0,bumps:0,maxSpeed:0,timeouts:0,open:0})
export function modernBowlLane(now,total,settings){return {rules:2,total,frames:Array.from({length:total},()=>[]),index:0,standing:ALL,positions:null,seq:0,shot:null,done:false,deadline:now+settings.bowlingTime*1000,last:'Alinea el bolsillo, regula la fuerza y lanza.',stats:freshStats(),splitPending:false,records:[],lastReplay:null}}
export function settleModernBowlLane(l,shot,now,cfg){
 const f=l.frames[l.index],last=l.index===l.total-1,n=shot.knocked,before=l.standing,priorLayout=l.positions,idx=l.index,roll=f.length,split=l.splitPending,manual=!shot.timeout
 f.push(n);l.standing=shot.standing;l.positions=shot.positions??l.positions;l.shot=null;l.seq++;l.stats.rolls++;l.stats.manual+=Number(manual);l.stats.knocked+=n;l.stats.gutters+=Number(!!shot.gutter&&!shot.timeout);l.stats.timeouts+=Number(!!shot.timeout);l.stats.bumps+=shot.bounces||0;l.stats.maxSpeed=Math.max(l.stats.maxSpeed,shot.speed||0)
 const {strike,spare}=bowlRollType(f,roll,before,n,last)
 if(strike)l.stats.strikes++;if(spare){l.stats.spares++;if(split)l.stats.splitMade++}
 l.splitPending=roll===0&&!strike&&bowlSplit(l.standing);if(l.splitPending)l.stats.splits++
 l.records.push({frame:idx,roll,knocked:n,before,standing:shot.standing,strike,spare,split:l.splitPending,converted:split&&spare,gutter:!!shot.gutter&&!shot.timeout,timeout:!!shot.timeout,speed:shot.speed||0,bumps:shot.bounces||0})
 if(manual&&shot.frames?.length)l.lastReplay={controls:shot.controls,standing:before,positions:priorLayout,at:shot.at,readyAt:shot.readyAt};else l.lastReplay=null
 if(last){if(f.length===1&&strike){l.standing=ALL;l.positions=null;}if(f.length===2&&(f[0]===10||f[0]+f[1]===10)){if(f[0]!==10||f[1]===10){l.standing=ALL;l.positions=null}}else if(f.length>=2)l.done=true;if(f.length===3)l.done=true}
 else if(strike&&f.length===1||f.length===2){if(!strike&&!spare)l.stats.open++;l.index++;l.standing=ALL;l.positions=null;l.splitPending=false}
 if(last&&l.done&&f[0]!==10&&f[0]+f[1]<10)l.stats.open++
 l.last=shot.timeout?'Tiempo agotado · 0 pinos':shot.gutter?'Canaleta':strike?'¡STRIKE!':spare?(split?'¡SPARE · split convertido!':'¡SPARE!'):l.splitPending?'¡SPLIT! · '+count(l.standing)+' pinos en pie':n+' pino'+(n===1?'':'s')+' derribado'+(n===1?'':'s')
 l.deadline=l.done?0:now+cfg.bowlingTime*1000
}
function rng(seed){let x=seed>>>0;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}}
export function modernBotShot(l,cfg,seed,index=0){
 const random=rng(seed+index*771+l.seq*9817),diff=cfg.bowlingDifficulty
 const variance=diff==='easy'?16:diff==='hard'?2.7:8,power=clamp(.80+(random()-.5)*.17,.35,1),target=l.standing===ALL?(random()<.5?8:-8):(l.positions||BOWL_PINS).filter(p=>l.standing&(1<<p.id)).sort((a,b)=>a.z-b.z)[0]?.x||0
 return {x:clamp(target+(random()-.5)*variance,-42,42),angle:clamp((target-clamp(target,-42,42))/950+(random()-.5)*variance/1000,-.12,.12),power,spin:0}
}
export function startModernBowling(room,now){
 const cfg=modernBowlSettings(room.settings),total=bowlFrames(cfg);Object.assign(room.settings,cfg);const cpus=room.code==='SOLO'?Array.from({length:cfg.bowlingCPU},(_,i)=>({id:'bowlbot'+i,name:['Luna','Bruno','Nico'][i],cpu:true})):[],seats=[...room.players.map(p=>({id:p.id,name:p.name,cpu:false})),...cpus]
 room.pause=null;room.pauseUsed=[];room.bowling={rules:2,total,settings:cfg,seq:0,lanes:Object.fromEntries(seats.map(p=>[p.id,modernBowlLane(now,total,cfg)])),seats,botAt:Object.fromEntries(cpus.map((p,i)=>[p.id,now+2300+i*800])),outcome:null}
 room.phase='bowling';room.index=0;room.rounds=[{id:room.code+'-bowling-'+room.seed,kind:'bowling',prompt:'Bowling 3D'}];room.history=[];room.answers={};room.startedAt=now;room.deadline=0;for(const p of room.players){p.score=0;p.correct=0;p.streak=0;p.bestStreak=0}
}
export function tickModernBowling(room,now){
 if(room.phase!=='bowling'||room.pause)return
 const g=room.bowling,cfg=g.settings,active=g.seats.filter(s=>s.cpu||room.players.some(p=>p.id===s.id))
 for(const seat of active){
  const l=g.lanes[seat.id];if(l.done)continue;const player=room.players.find(p=>p.id===seat.id);if(!seat.cpu&&player&&!player.connected&&now-(player.lastSeen??now)>90000&&!l.shot){l.retired=true;l.done=true;l.deadline=0;l.last='Retirado por desconexión';l.seq++;g.seq++;continue}
  if(l.shot&&now>=l.shot.readyAt){settleModernBowlLane(l,l.shot,now,cfg);g.seq++;if(seat.cpu)g.botAt[seat.id]=now+1100}
  else if(!l.shot&&seat.cpu&&now>=g.botAt[seat.id]){const shot=simulateModernBowl(l.standing,modernBotShot(l,cfg,room.seed,g.seats.indexOf(seat)),cfg,false,l.positions);l.shot={...shot,at:now,readyAt:now+shot.duration};l.seq++;g.seq++}
  else if(!l.shot&&now>=l.deadline){settleModernBowlLane(l,{knocked:0,standing:l.standing,timeout:true,gutter:false},now,cfg);g.seq++}
  const p=room.players.find(p=>p.id===seat.id);if(p)p.score=modernBowlScore(l.frames,g.total).score
 }
 const humans=active.filter(s=>!s.cpu)
 if(!humans.length||active.every(s=>g.lanes[s.id].done)){
  const participants=active.filter(s=>g.lanes[s.id].stats.manual>0&&!g.lanes[s.id].retired),top=Math.max(-1,...participants.map(s=>modernBowlScore(g.lanes[s.id].frames,g.total).score)),winners=participants.filter(s=>modernBowlScore(g.lanes[s.id].frames,g.total).score===top)
  g.outcome={competitive:participants.length>=2,winners:winners.map(s=>s.id),names:winners.map(s=>s.name),tied:winners.length>1}
  room.phase='results';room.deadline=0;room.history=[{id:room.rounds[0].id,kind:'bowling',prompt:'Bowling 3D',answer:'Puntaje final',explanation:'Strike y spare se calculan con los siguientes lanzamientos.',answers:{}}];g.seq++
 }
}
export function modernBowlAction(room,p,a,now){if(room.pause)throw Error('La partida está pausada.');tickModernBowling(room,now);const g=room.bowling,l=g.lanes[p.id];if(room.phase!=='bowling'||!l||l.done||l.shot||a.seq!==l.seq)throw Error('Espera al siguiente lanzamiento.');const shot=simulateModernBowl(l.standing,a,g.settings,true,l.positions);l.shot={...shot,at:now,readyAt:now+shot.duration};l.seq++;g.seq++}
export function modernBowlPublic(room,me){const g=room.bowling;return {rules:2,total:g.total,settings:g.settings,lane:g.lanes[me],seq:g.seq,outcome:g.outcome,board:g.seats.map(s=>{const l=g.lanes[s.id],p=room.players.find(p=>p.id===s.id);return {id:s.id,name:s.name,cpu:s.cpu,connected:s.cpu||!!p?.connected,retired:!s.cpu&&(!p||!!l.retired),score:modernBowlScore(l.frames,g.total).score,done:l.done,index:l.index,rolls:l.stats.manual,strikes:l.stats.strikes,spares:l.stats.spares}})}}
