import {RACE_RULES,modernTrack,modernSpawn,modernStep,modernRaceStats} from './race-modern.mjs'
import {MOTOR_RULES,motorDecode,motorKeysValid} from './motor-modern.mjs'
import {driver,drive,circuits} from './motor.mjs'
// El cliente y la sala reproducen los mismos controles a 30 pasos por segundo.
// Distancias en metros. Los intervalos sin plataforma no admiten aterrizaje.
export const tracks=[
 {name:'Puerto Brisa',floor:'#46cafa',side:'#286dde',sky:'#6bd5ff',accent:'#ffb72d',length:142,
  obstacles:[['bar',14],['gate',25,-2.6],['pad',36,-2.4],['bar',46],['gate',58,2.4],['slide',70],['pad',80,0],['bar',90],['gate',114,-2.2],['slide',127]],gaps:[[101,104]]},
 {name:'Islas de menta',floor:'#52e4be',side:'#0088a7',sky:'#7decee',accent:'#ffe13d',length:164,
  gaps:[[20,24],[53,58],[97,102],[139,144]],obstacles:[['pad',12,0],['gate',35,2.6],['bar',44],['slide',69],['gate',81,-2.6],['pad',90,-2],['bar',114],['spin',126],['gate',153,2.6]]},
 {name:'Fábrica de dulces',floor:'#ff96ce',side:'#ad4fd6',sky:'#f8b7ea',accent:'#ffdc47',length:186,
  gaps:[[60,64],[112,117],[163,168]],obstacles:[['slide',13],['gate',24,-2.5],['slide',36],['bar',47],['slide',77],['pad',87,0],['spin',99],['gate',130,2.5],['bar',142],['slide',153],['bar',178]]},
 {name:'Molinos del sol',floor:'#ffc642',side:'#ed6948',sky:'#ffbe89',accent:'#35e8df',length:204,
  gaps:[[50,55],[101,106],[151,157],[183,188]],obstacles:[['spin',16],['pad',28,2.6],['bar',39],['spin',67],['gate',79,-2.4],['slide',90],['spin',118],['gate',130,2.5],['bar',141],['slide',171],['spin',196]]},
 {name:'Cumbre neón',floor:'#9981ff',side:'#533bc0',sky:'#7668de',accent:'#50ffe1',length:226,
  gaps:[[24,29],[73,79],[122,128],[170,176],[207,212]],obstacles:[['slide',12],['spin',41],['gate',53,2.5],['bar',64],['pad',87,2.3],['slide',100],['spin',111],['gate',140,-2.5],['bar',153],['slide',163],['spin',190],['bar',220]]}
]
export const hz=30
export const raceDuration=75000
export function runner(index=0){
 return {pace:index?[.99,.985,.97][(index-1)%3]:1,x:index?[-3,-1.6,3][(index-1)%3]:0,y:0,z:0,v:0,f:0,fall:0,boost:0,checkpoint:0,miss:0,finish:0,grace:0}
}
export function moving(kind,z,f){
 return kind==='spin'?f*.063+z:Math.sin(f*.058+z)*3.55
}
export function step(p,track,key){
 if(p.finish)return
 p.f++
 if(p.fall){
   if(--p.fall===0){p.x=0;p.y=p.v=0;p.z=p.checkpoint;p.grace=28}
   else p.y-=.1
   return
 }
 const old=p.z
 p.x+=(key%3-1)*.30
 if(key>=3&&p.y===0){p.v=.40}
 p.y+=p.v;p.v-=.024
 p.z+=(p.boost>0 ? .54 : .34)*(p.pace||1)
 p.boost=Math.max(0,p.boost-1)
 let lost=false
 if(p.y<=0){
   lost=Math.abs(p.x)>5.92||track.gaps.some(([a,b])=>p.z>=a&&p.z<b)
   p.y=p.v=0
 }
 if(Math.abs(p.x)>6.45)lost=true
 for(const [type,z,x] of track.obstacles){
   const dz=p.z-z
   if(Math.abs(dz)>5.8)continue
   if(type==='pad'&&old<z&&dz>=0&&Math.abs(p.x-x)<1.65&&p.y<.3)p.boost=29
   if(p.grace)continue
   if(type==='bar'&&Math.abs(dz)<.53&&p.y<.85)lost=true
   if(type==='gate'&&Math.abs(dz)<.78&&Math.abs(p.x-x)>1.48)lost=true
   if(type==='slide'&&Math.abs(dz)<1.02&&Math.abs(p.x-moving(type,z,p.f))<1.51)lost=true
   if(type==='spin'&&p.y<1.03){
     const a=moving(type,z,p.f)
     if(Math.abs(p.x*Math.sin(a)-dz*Math.cos(a))<.49&&Math.abs(p.x*Math.cos(a)+dz*Math.sin(a))<5.68)lost=true
   }
 }
 if(p.grace)p.grace--
 if(lost){p.fall=17;p.boost=0;p.miss++;return}
 // Los puntos de retorno quedan antes del reto fallido, en terreno firme.
 for(const [,z] of track.obstacles)if(old<z-7&&p.z>=z-7&&p.y===0&&track.gaps.every(([a,b])=>z-7<a-1||z-7>b+1))p.checkpoint=Math.max(p.checkpoint,z-7)
 for(const [a] of track.gaps)if(old<a-6&&p.z>=a-6&&p.y===0)p.checkpoint=Math.max(p.checkpoint,a-6)
 if(p.z>=track.length){p.z=track.length;p.finish=p.f}
}
export function verifyRun(room,player,data,now){
 const q=room.rounds[room.index],keys=data.keys
 if(!['motor','race'].includes(q?.kind)||room.phase!=='playing'||q.id!==data.roundId||now<room.startedAt||now>=room.deadline)throw Error('La pista está cerrada.')
 if(typeof keys!=='string'||keys.length>raceDuration*hz/1000||!(q.kind==='motor'?motorKeysValid(keys,q.motorRules):/^[0-5]+$/.test(keys))||keys.length>Math.floor((now-room.startedAt)*hz/1000)+4)throw Error('Espera la sincronización de la pista.')
 if(q.kind==='motor'){const car=driver(0,player.vehicle,q.motorRules||1,q.motorWeather);for(const key of keys)drive(car,circuits[q.track],motorDecode(key));return car}
 if(room.raceTourney&&(!room.raceTourney.active.includes(player.id)||room.raceTourney.closed||room.raceTourney.finished.some(x=>x.id===player.id)))throw Error('Ya no participas en esta pista.')
 if(q.raceRules===RACE_RULES){
  const level=modernTrack(q.track,q.raceDifficulty);if(!level)throw Error('Pista desconocida.')
  const p=modernSpawn(room.raceTourney?.active,player.id,room.code==='SOLO',q.raceDifficulty)
  for(const key of keys)modernStep(p,level,+key)
  return p
 }
 const p=raceSpawn(room.raceTourney?.active,player.id,room.code==='SOLO')
 for(const key of keys)step(p,tracks[q.track],+key)
 return p
}
export function racePoint(p,id){
 return {id,x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2),f:p.f,finish:p.finish,...(p.passes!==undefined?{boost:p.boost,vx:p.vx,fall:p.fall,grace:p.grace,land:p.land,miss:p.miss,checkpoint:p.checkpoint}:{}),...(p.vehicle?{boost:p.boost,air:p.air,effect:p.effect,left:p.left,burst:p.burst,dx:+p.dx.toFixed(2),yaw:+(p.yaw||0).toFixed(3),speed:+(p.speed||0).toFixed(3)}:{})}
}

// Sparring partners respond to the same distance and collision rules as the player.
export function pilot(p,level,i=0){
 let target=0,jump=false
 const speed=(p.boost ? .54 : .34)*(p.pace||1)
 for(const [type,z,x] of level.obstacles){
   const d=z-p.z
   if(d<(type==='spin'?-6:-1.25)||d>11)continue
   if(type==='gate')target=x
   if(type==='pad')target=x
   if(type==='slide')target=moving(type,z,p.f+d/speed)>0?-4:4
   if(type==='bar'&&d>1&&d<3.8)jump=true
   if(type==='spin'){if(d>-5.5&&d<6.0)jump=true;target=d>0?0:(moving(type,z,p.f)>0?2:-2)}
   break
 }
 for(const [a,b] of level.gaps)if(a-p.z>.1&&a-p.z<2.3&&b-p.z<8.8)jump=true
 // NPCs vary steering and occasionally react late, but begin on the same clock.
 if(i&&p.f%143<2&&p.miss<2)target+=(i%2?2:-2)
 return (jump?3:0)+(Math.abs(target-p.x)<.16?1:p.x<target?2:0)
}
export const raceBots=['bot0','bot1','bot2']
export function raceSpawn(ids,id,solo=false){
 const bot=raceBots.indexOf(id);if(solo&&bot>=0)return runner(bot+1);
 const p=runner(),index=ids?.indexOf(id)??-1;
 if(!solo&&index>=0&&ids.length>1)p.x=(index/(ids.length-1)-.5)*9.6;
 return p;
}
export function botFinish(level,id){
 const i=raceBots.indexOf(id),p=runner(i+1)
 while(!p.finish&&p.f<raceDuration*hz/1000)step(p,level,pilot(p,level,i))
 return p.finish||0
}
export function raceQuota(count,index,total=5){
 if(index>=total-1)return Math.min(1,count)
 return Math.min(count,Math.max(2,Math.ceil(count*[.75,.60,.50,.50][Math.min(index,3)])))
}
