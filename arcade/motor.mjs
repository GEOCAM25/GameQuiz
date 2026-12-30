import {normalizeMotorRace,motorPoints} from './motor-progress.mjs'
import {MOTOR_RULES,motorDecode,motorSector,motorDifficulty,motorWeather} from './motor-modern.mjs'
// Distance follows the centre line. A section is [metres, final heading in degrees].
// Repeating a heading creates a straight. Transitions connect tangentially.
export const vehicles=[
 {id:'sport',name:'Rayo GT',kind:'Deportivo',color:'#fc3151',perk:'Aceleración rápida',top:1.16,accel:.034,grip:1,steer:.074,damage:.42,nitro:1.73},
 {id:'kart',name:'Zorro Jet',kind:'Kart',color:'#ed3299',perk:'Dirección rápida',top:1.18,accel:.032,grip:.8,steer:.095,damage:.45,nitro:1.75},
 {id:'truck',name:'Titán 4×4',kind:'Monster truck',color:'#ff8215',perk:'Resiste mejor los choques',top:1.09,accel:.025,grip:.86,steer:.067,damage:.77,nitro:1.62},
 {id:'formula',name:'Fórmula X',kind:'Monoplaza',color:'#04adc6',perk:'Más velocidad en rectas',top:1.27,accel:.022,grip:1.12,steer:.072,damage:.34,nitro:1.87},
 {id:'buggy',name:'Duna RS',kind:'Buggy',color:'#99cf0b',perk:'Agarre extra en curvas',top:1.12,accel:.03,grip:.64,steer:.082,damage:.52,nitro:1.69}
]
export function model(id){return vehicles.find(v=>v.id===id)||vehicles[0]}
export const powers={
 comet:{name:'Cometa',color:'#ff832e',icon:'☄',tip:'Aceleración extrema',duration:64},
 shield:{name:'Escudo',color:'#13eaff',icon:'⬡',tip:'Resiste golpes y pulsos',duration:128},
 pulse:{name:'Pulso',color:'#ff48a7',icon:'◎',tip:'Ataca al rival de delante',duration:39},
 glide:{name:'Planeo',color:'#b2ff45',icon:'✦',tip:'Vuela sobre las barreras',duration:86}
}
const courses=[
 [[110,0],[56,46],[32,46],[64,-22],[48,13],[118,13],[60,-44],[50,-6],[40,28],[140,28],[62,-35],[39,-4],[48,42],[50,42],[64,-23],[48,8],[46,0],[116,0]],
 [[88,0],[44,-41],[57,25],[48,-24],[55,36],[120,36],[70,-45],[30,-45],[44,4],[39,41],[60,-27],[106,-27],[42,11],[35,-23],[44,28],[52,-31],[54,18],[142,18],[60,-44],[43,0],[105,0]],
 [[78,0],[48,48],[65,-38],[37,7],[39,-34],[80,-34],[52,28],[38,-14],[50,42],[61,-33],[148,-33],[45,15],[48,-41],[52,24],[34,-16],[42,34],[96,34],[64,-49],[42,-4],[39,41],[62,-38],[48,13],[40,0],[124,0]],
 [[105,0],[92,-52],[63,-52],[86,14],[62,35],[110,35],[68,-17],[66,-39],[135,-39],[72,12],[53,35],[92,-32],[70,0],[160,0]],
 [[205,0],[90,30],[82,30],[113,-24],[168,-24],[74,5],[67,28],[220,28],[96,-22],[127,-22],[105,0],[165,0]]
]
function route(sections,zone){
 let x=0,z=0,angle=0
 const points=[{x,z,angle,curve:0}],spans=[],items=[]
 for(const [metres,degrees] of sections){
   const a=angle,b=degrees*Math.PI/180,delta=b-a,at=points.length-1
   spans.push({at,end:at+metres,dir:Math.sign(delta),strong:Math.abs(delta)>.95})
   for(let n=1;n<=metres;n++){
     const t=n/metres,heading=n===metres?b:a+delta*(t-Math.sin(2*Math.PI*t)*.55/(2*Math.PI))
     const mid=(angle+heading)/2
     x+=Math.sin(mid);z-=Math.cos(mid)
     points.push({x,z,angle:heading,curve:heading-angle})
     angle=heading
   }
 }
 const length=points.length-1
 let straight=0,curve=0
 for(const s of spans){
   const len=s.end-s.at
   if(!s.dir){
     if(len<70)continue
     const lane=[0,0,4,-4,0][straight++%5]
     if(!s.at){
       items.push({type:'pad',z:30,x:0},{type:'block',z:56,x:zone===0?4:0})
     }else{
       items.push({type:'ramp',z:s.at+21,x:lane})
       items.push({type:'block',z:s.at+36,x:lane})
       items.push({type:'pad',z:s.at+len-16,x:-lane})
     }
   }else{
     const lane=[-4,4,0,4,-4,0][(curve+zone)%6]
     const at=s.at+Math.floor(len*.57)
     if(curve%3!==1)items.push({type:'pad',z:at,x:4*s.dir})
     if(curve%2||zone>0){
       const block=lane===s.dir*4?0:lane
       items.push({type:'block',z:at,x:block})
       if(zone===2&&curve%4===2)items.push({type:'block',z:at,x:block===0?-4*s.dir:0})
     }
     curve++
   }
 }
 // Gate spacing leaves time to react. The same lane awards the same crystal on replay.
 const colors=['shield','comet','pulse','glide']
 for(let row=0,z=44;z<length-62;row++,z+=144){
   while(items.some(it=>Math.abs(it.z-z)<10))z++
   if(z>length-45)break
   for(let lane=0;lane<3;lane++)items.push({type:'gem',x:4*(lane-1),z,power:colors[(row+zone+lane)%4]})
 }
 items.sort((a,b)=>a.z-b.z)
 return {points,spans,length,items}
}
export const circuits=[
 {name:'Costa Esmeralda',sky:'#00afff',land:'#00d6c3',accent:'#ff5063'},
 {name:'Cañón del Sol',sky:'#ff918c',land:'#e79056',accent:'#ff9637'},
 {name:'Bahía Neón',sky:'#6731c4',land:'#34276d',accent:'#f750bd'},
 {name:'Bosque Austral',sky:'#98c7d6',land:'#418a65',accent:'#ffcd4b'},
 {name:'Autopista del Pacífico',sky:'#6faadc',land:'#49755f',accent:'#16d5bb'}
].map((c,zone)=>({...c,zone,...route(courses[zone],zone)}))
export function pose(c,d,side=0){
 const i=Math.max(0,Math.min(c.length-1,Math.floor(d))),t=d-i,a=c.points[i],b=c.points[i+1]
 const angle=a.angle+(b.angle-a.angle)*t
 return {x:a.x+(b.x-a.x)*t+Math.cos(angle)*side,z:a.z+(b.z-a.z)*t+Math.sin(angle)*side,angle}
}
export function driver(i=0,vehicle='sport',rules=1,weather='clear'){
 return {vehicle:model(vehicle).id,...(rules===MOTOR_RULES?{rules:MOTOR_RULES,weather:motorWeather(weather),brakeFrames:0,manualDrift:0,manualSlides:0,nearMiss:0,splits:[],usedTypes:[],nitros:0,maxSpeed:0}:{}),f:0,x:[0,-4,4,-2,2][i]||0,y:0,z:0,dx:0,yaw:0,wall:0,speed:0,held:null,effect:null,left:0,used:0,saves:0,burst:0,cursor:0,shots:[],boost:0,charge:100,finish:0,hit:0,miss:0,pads:0,air:0,jumps:0,drift:0,slides:0,streak:0,best:0}
}
function reward(p,amount){
 p.streak++;p.best=Math.max(p.streak,p.best)
 p.charge=Math.min(100,p.charge+amount+Math.min(12,3*(p.streak-1)))
}
export function drive(p,c,k){
 if(p.finish)return
 p.f++
 k=motorDecode(k);const modern=p.rules===MOTOR_RULES;if(!Number.isInteger(k)||k<0||k>(modern?14:8))k=1;const car=model(p.vehicle),steer=k%3-1,wet=modern&&p.weather==='rain',braking=modern&&k>=9&&k<12,manual=modern&&k>=12&&k<15
 if(p.burst)p.burst--
 if(p.left&&!--p.left)p.effect=null
 if(k>=6&&(!modern||k<9)&&p.held&&!p.effect){
   p.effect=p.held;p.left=powers[p.held].duration;p.held=null;p.used++;if(modern&&!p.usedTypes.includes(p.effect))p.usedTypes.push(p.effect)
   p.hit=0
   if(p.effect==='pulse'){p.charge=100;p.burst=18;p.shots.push(p.f)}
   if(p.effect==='glide')p.air=0
 }
 const flying=p.effect==='glide',fast=p.effect==='comet',safe=p.effect==='shield'
 if(!fast&&k>=3&&k<6&&p.charge>=100&&!p.boost){
   p.charge=0;p.boost=57;if(modern)p.nitros++
 }
 if(p.hit)p.hit--
 if(p.boost)p.boost--
 if(p.wall){
   if(steer!==-p.wall){p.speed=0;p.dx=0;return}
   p.wall=0;p.yaw=steer*.16;p.speed=.32
 }
 if(braking){p.brakeFrames++;p.boost=0;p.speed*=wet?.94:.91}
 const top=(braking?.67:fast?2.91:Math.max(flying?2.08:0,p.boost?car.nitro*1.31:car.top*1.36))*(wet&&!fast?.96:1)
 p.speed+=Math.min(p.f<=8?.15:fast ? .19 : car.accel*1.88,(top-p.speed)*.12)
 const bend=c.points[Math.floor(p.z)].curve
 if(p.air>0)p.air--
 p.y=flying?Math.min(2.45,(87-p.left)*.29,p.left*.29):.012*p.air*(28-p.air)
 // Heading relative to the asphalt. At neutral the car follows its
 // tangent, so the moving road frame turns underneath it.
 const steering=steer*car.steer*(p.air?.38:.87)*Math.min(1,p.speed*1.8)*(braking?1.22:manual?1.17:1)*(wet?.93:1)
 const turn=pose(c,p.z+Math.min(p.speed,c.length-p.z)).angle-pose(c,p.z).angle
 const prevYaw=p.yaw
 p.yaw=Math.max(-.73,Math.min(.73,p.yaw+steering-turn))
 if(steer||Math.abs(bend)<.001)p.yaw*=steer?(wet?.91:.88):(wet?.84:.80)
 p.dx=Math.sin((prevYaw+p.yaw)/2)*p.speed
 p.x+=p.dx
 // Reward holding the inside line while countering the outward drift.
 if(!p.air&&!flying&&!p.hit&&Math.abs(bend)>.011&&steer*bend>0&&Math.abs(p.x)<5.7&&!manual){
   if(++p.drift===7){p.slides++;reward(p,24)}
 }else if(Math.abs(bend)<.007||p.hit||manual)p.drift=0
 if(manual&&!p.air&&!flying&&!p.hit&&steer&&p.speed>.74){
  p.speed*=.986;
  if(Math.abs(bend)>.009&&steer*bend>0&&Math.abs(p.x)<5.4){if(++p.manualDrift===10){p.manualSlides++;p.slides++;reward(p,25)}}else p.manualDrift=0;
 }else if(modern)p.manualDrift=0;
 if(Math.abs(p.x)>5.96){
   p.x=Math.sign(p.x)*5.96
   const side=Math.sign(p.x)
   if(!safe&&!flying){
     p.speed*=car.damage;p.hit=16;p.miss++;p.boost=p.streak=0
     if(steer!==-side){p.wall=side;p.speed=0}
   }
   p.yaw=-side*.15;p.dx=0
 }
 const prev=p.z
 p.z+=p.speed*Math.cos(p.yaw)
 if(modern){p.maxSpeed=Math.max(p.maxSpeed,p.speed);while(p.splits.length<3&&p.z>=motorSector(c.length,p.splits.length))p.splits.push(p.f)}
 p.charge=Math.min(100,p.charge+.26)
 while(p.cursor<c.items.length&&c.items[p.cursor].z<=p.z){
   const item=c.items[p.cursor++]
   if(item.z<=prev)continue
   if(item.type==='gem'){
     const lane=p.x< -2?-4:p.x>2?4:0
     if(!p.held&&lane===item.x)p.held=item.power
     continue
   }
   if(Math.abs(p.x-item.x)>1.95||p.y>.96||flying){if(modern&&item.type==='block'&&!p.air&&!flying&&p.y<.96&&Math.abs(p.x-item.x)<3.15){p.nearMiss++;reward(p,12)}continue}
   if(item.type==='pad'){
     p.pads++;reward(p,43);p.speed=Math.max(p.speed,1.98)
   }else if(item.type==='ramp'){
     p.air=28;p.jumps++;p.speed=Math.max(p.speed,1.78);reward(p,38)
   }else{
     if(safe||fast||p.effect==='pulse'){
       p.saves++;p.burst=13;reward(p,16);continue
     }
     p.hit=19;p.miss++;p.speed=Math.max(.39,p.speed*car.damage);p.boost=p.streak=0;p.yaw=p.x>=item.x ? .16 : -.16
   }
 }
 if(p.z>=c.length){p.z=c.length;p.finish=p.f}
}
// Keep the solo pack close without changing the player's physics or the last sprint.
export function stepRival(bot,c,i,player,difficulty='normal'){
 let k=autoDrive(bot,c,i)
 const gap=bot.z-player.z
 if(gap>14&&k>=3&&c.length-player.z>130)k%=3
 drive(bot,c,k)
 if(bot.rules===MOTOR_RULES&&!bot.finish){const d=motorDifficulty(difficulty);if(d==='easy')bot.speed*=.995;else if(d==='hard')bot.speed=Math.min(bot.speed*1.003,2.92)}
 if(!bot.finish&&c.length-player.z>130){
   const lead=bot.rules===MOTOR_RULES?(difficulty==='easy'?15:difficulty==='hard'?45:25)+i*6:25+i*6
   if(gap>lead)bot.speed=Math.min(bot.speed,Math.max(1.06,player.speed-.12-i*.09))
   else if(gap< -50)bot.speed=Math.max(bot.speed,1.67-i*.07)
 }
}
export function autoDrive(p,c,i){
 const bend=c.points[Math.floor(p.z)].curve
 let target=[-2,2,0][i]
 const near=c.items.find(a=>a.type!=='gem'&&a.z>p.z&&a.z<p.z+40)
 if(near&&i<2)target=near.type!=='block'?near.x:near.x===0?-4:0
 if(p.wall)return 1-p.wall
 const d=target-p.x-p.yaw*6.8+bend*p.speed*37
 const straight=c.spans.some(s=>!s.dir&&p.z>=s.at&&p.z+39<s.end)
 return (Math.abs(d)<.24?1:d>0?2:0)+(p.held&&!p.effect&&p.f%17===0?6:p.charge===100&&p.f>32+i*67&&i!==2&&(straight||i===1)?3:0)
}

// A pulse targets the nearest car in front. A shield absorbs it for the pack.
export function pulseTarget(car,pack){
 let nearest=null,distance=65
 for(const rival of pack){
   const gap=rival.z-car.z
   if(!rival.finish&&gap>0&&gap<=distance){nearest=rival;distance=gap}
 }
 return nearest?.effect==='shield'?null:nearest
}

// Resolve at common simulation frames, independent of network delay and finish order.
// The raw controls never leave the server and are dropped before recording history.
export function resolvePulses(room,track){
 const q=room.rounds[room.index],rules=q?.motorRules===MOTOR_RULES?MOTOR_RULES:1;
 const entries=room.players.filter(p=>room.answers[p.id]?.controls).map(p=>({
   player:p,answer:room.answers[p.id],car:driver(0,p.vehicle,rules,q?.motorWeather),hits:0
 }))
 const frames=new Set(entries.flatMap(e=>e.answer.shots))
 if(entries.length>1)for(const frame of [...frames].sort((a,b)=>a-b)){
   const pack=entries.map(({car,answer})=>{
     while(!car.finish&&car.f<frame)drive(car,track,motorDecode(answer.controls[car.f]))
     return car
   })
   for(const e of entries)if(e.answer.shots.includes(frame)){
     const target=pulseTarget(e.car,pack)
     if(target)entries[pack.indexOf(target)].hits++
   }
 }
 for(const {player,answer,hits} of entries){
   delete answer.controls;delete answer.shots
   if(!hits)continue
   answer.penalty=Math.min(hits,3)
   answer.elapsed+=answer.penalty*1000
   const points=Math.max(100,3200-Math.round(answer.elapsed/20))
   player.score+=points-answer.points
   answer.points=answer.basePoints=points
   answer.value=(answer.elapsed/1000).toFixed(2)+' s (incluye +'+answer.penalty+' s por pulso)'
   if(answer.motorStats)answer.motorStats=normalizeMotorRace({...answer.motorStats,penalty:answer.penalty})
 }
}

// Finish-order and points for the solo pack are reproduced from exactly the same controls.
export function motorSoloRank(keys,q,vehicle,difficulty){
 const c=circuits[q.track],car=driver(0,vehicle,MOTOR_RULES,q.motorWeather),rivals=vehicles.filter(v=>v.id!==car.vehicle).sort((a,b)=>b.top-a.top).slice(0,3),pack=rivals.map((v,i)=>driver(i+1,v.id,MOTOR_RULES,q.motorWeather)),delays=[0,6,14],penalties=[0,0,0];
 for(const k of keys){if(car.finish)break;const used=car.used;drive(car,c,k);for(let i=0;i<pack.length;i++)if(!pack[i].finish&&pack[i].f<car.f-delays[i]-penalties[i]*30)stepRival(pack[i],c,i,car,difficulty);if(car.used!==used&&car.effect==='pulse'){const target=pulseTarget(car,pack),i=pack.indexOf(target);if(i>=0)penalties[i]=Math.min(3,penalties[i]+1)}}
 if(!car.finish)return [];
 for(let f=car.f+1;f<=2250&&pack.some(b=>!b.finish);f++)for(let i=0;i<pack.length;i++)if(!pack[i].finish&&pack[i].f<f-delays[i]-penalties[i]*30)stepRival(pack[i],c,i,car,difficulty);
 return pack.map((b,i)=>{const frame=b.finish?b.finish+delays[i]:0,penalty=penalties[i];return {id:'bot'+i,name:['Lima','Chispa','Chicle'][i],finished:!!frame,elapsed:frame?Math.round(frame*1000/30)+1000*penalty:null,penalty,points:frame?motorPoints(frame,penalty):0}});
}
