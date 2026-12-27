import {driver,drive,circuits} from './motor.mjs'
// El cliente y la sala reproducen los mismos controles a 30 pasos por segundo.
// Distancias en metros. Los intervalos sin plataforma no admiten aterrizaje.
export const tracks=[
 {name:'Puerto Brisa',floor:'#46cafa',side:'#286dde',sky:'#6bd5ff',accent:'#ffb72d',length:96,
  obstacles:[['bar',14],['gate',24,-2.6],['pad',35,-2.4],['bar',44],['gate',55,2.4],['pad',68,2.5],['bar',79]],gaps:[]},
 {name:'Islas de menta',floor:'#52e4be',side:'#0088a7',sky:'#7decee',accent:'#ffe13d',length:108,
  gaps:[[17,20],[45,49],[82,86]],obstacles:[['pad',11,0],['gate',30,2.6],['bar',57],['pad',69,-2],['gate',96,-2.3]]},
 {name:'Fábrica de dulces',floor:'#ff96ce',side:'#ad4fd6',sky:'#f8b7ea',accent:'#ffdc47',length:112,
  gaps:[[76,80]],obstacles:[['slide',13],['gate',24,-2.5],['slide',37],['bar',50],['slide',59],['pad',68,0],['slide',89],['bar',100]]},
 {name:'Molinos del sol',floor:'#ffc642',side:'#ed6948',sky:'#ffbe89',accent:'#35e8df',length:122,
  gaps:[[56,59],[105,109]],obstacles:[['spin',16],['pad',24,2.6],['spin',36],['gate',47,-2.4],['spin',71],['slide',87],['pad',98,1]]},
 {name:'Cumbre neón',floor:'#9981ff',side:'#533bc0',sky:'#7668de',accent:'#50ffe1',length:140,
  gaps:[[21,25],[70,74],[117,121]],obstacles:[['slide',12],['spin',36],['gate',47,2.5],['bar',58],['pad',65,2.3],['slide',84],['spin',99],['pad',110,0],['bar',130]]}
]
export const hz=30
export const raceDuration=75000
export function runner(index=0){
 return {x:((index+1)%3-1)*2,y:0,z:0,v:0,f:0,fall:0,boost:0,checkpoint:0,miss:0,finish:0,grace:0}
}
export function moving(kind,z,f){
 return kind==='spin'?f*.063+z:Math.sin(f*.058+z)*3.55
}
export function step(p,track,key){
 if(p.finish)return
 p.f++
 if(p.fall){
   if(--p.fall===0){p.x=0;p.y=p.v=0;p.z=p.checkpoint;p.grace=14}
   else p.y-=.1
   return
 }
 const old=p.z
 p.x+=(key%3-1)*.24
 if(key>=3&&p.y===0){p.v=.36}
 p.y+=p.v;p.v-=.028
 p.z+=p.boost>0 ? .39 : .235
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
 if(lost){p.fall=21;p.boost=0;p.miss++;return}
 // Los puntos de retorno quedan antes del reto fallido, en terreno firme.
 for(const [,z] of track.obstacles)if(p.z>=z-7&&p.z<z-6&&p.y===0&&track.gaps.every(([a,b])=>z-7<a-1||z-7>b+1))p.checkpoint=Math.max(p.checkpoint,z-7)
 for(const [a] of track.gaps)if(p.z>=a-6&&p.z<a-5&&p.y===0)p.checkpoint=Math.max(p.checkpoint,a-6)
 if(p.z>=track.length){p.z=track.length;p.finish=p.f}
}
export function verifyRun(room,player,data,now){
 const q=room.rounds[room.index],keys=data.keys
 if(!['motor','race'].includes(q?.kind)||room.phase!=='playing'||q.id!==data.roundId||now>=room.deadline)throw Error('La pista está cerrada.')
 if(typeof keys!=='string'||keys.length>raceDuration*hz/1000||!(q.kind==='motor'?/^[0-8]+$/:/^[0-5]+$/).test(keys)||keys.length>Math.floor((now-room.startedAt)*hz/1000)+4)throw Error('Espera la sincronización de la pista.')
 if(q.kind==='motor'){const car=driver(0,player.vehicle);for(const key of keys)drive(car,circuits[q.track],+key);return car}
 const p=runner()
 for(const key of keys)step(p,tracks[q.track],+key)
 return p
}
export function racePoint(p,id){
 return {id,x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2),f:p.f,finish:p.finish,...(p.vehicle?{boost:p.boost,air:p.air,effect:p.effect,left:p.left,burst:p.burst,dx:+p.dx.toFixed(2)}:{})}
}

// Sparring partners respond to the same distance and collision rules as the player.
export function pilot(p,level,i){
 let target=0,jump=false
 const speed=p.boost ? .39 : .235
 for(const [type,z,x] of level.obstacles){
   const d=z-p.z
   if(d< -1.25||d>11)continue
   if(type==='gate')target=x
   if(type==='slide')target=moving(type,z,p.f+d/speed)>0?-3:3
   if(type==='bar'&&d>1&&d<2.8)jump=true
   if(type==='spin'&&d>1&&d<3.25)jump=true
   break
 }
 for(const [a] of level.gaps)if(a-p.z>.1&&a-p.z<1.24)jump=true
 if(i&&p.f%143<2&&p.miss<2)target+=(i%2?2:-2)
 return (jump?3:0)+(Math.abs(target-p.x)<.16?1:p.x<target?2:0)
}
