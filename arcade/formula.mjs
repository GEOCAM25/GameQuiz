// Closed, arc-length sampled racing lines. The map and driver's view use the same points.
export const tracks=[
 {name:'Bahía del Sol',place:'Costa · 3 vueltas',sky:['#368edc','#b7edff','#fff4c9'],turf:['#61af57','#71ba5e'],path:[[50,85],[20,85],[8,70],[10,34],[24,13],[51,12],[59,25],[46,48],[75,47],[89,29],[100,46],[90,79],[70,85]]},
 {name:'Cumbre Violeta',pace:1.08,theme:'mountain',place:'Montaña · 3 vueltas',sky:['#5639ac','#fa96ab','#ffcf89'],turf:['#597449','#658554'],path:[[48,90],[16,90],[4,70],[22,50],[6,25],[20,6],[46,7],[57,29],[75,30],[85,16],[101,26],[94,58],[66,61],[75,84]]},
 {name:'Ciudad Neón',theme:'city',place:'Urbano nocturno · 3 vueltas',sky:['#111234','#3e397e','#f193ad'],turf:['#3c465b','#4b536b'],path:[[46,88],[16,88],[8,73],[8,35],[22,15],[45,15],[45,44],[68,44],[74,13],[98,22],[99,64],[85,80],[65,80]]},
 {name:'Desierto Ámbar',theme:'desert',place:'Desierto · 3 vueltas',sky:['#3c91d0','#f8d1a0','#ffedc0'],turf:['#c49761','#d3aa6f'],path:[[49,90],[19,90],[6,70],[16,46],[37,37],[23,15],[57,10],[80,18],[99,49],[89,71],[71,65],[63,86]]}
]
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function circuit(spec){
 const path=spec.path,N=path.length,dense=[]
 let distance=0,prev
 for(let i=0;i<=N*40;i++){
   const k=Math.floor(i/40),t=i/40-k
   const p=[0,1].map(j=>{
     const [a,b,c,d]=[-1,0,1,2].map(n=>path[(k+n+N)%N][j])
     return 2.1*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)
   })
   if(prev)distance+=Math.hypot(p[0]-prev[0],p[1]-prev[1])
   dense.push({x:p[0],z:p[1],s:distance});prev=p
 }
 const length=Math.round(distance),points=[]
 let j=0
 for(let i=0;i<length;i++){
   const s=i*distance/length
   while(dense[j+1].s<s)j++
   const a=dense[j],b=dense[j+1],u=(s-a.s)/(b.s-a.s)
   points.push({x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u})
 }
 function at(d){return points[((Math.floor(d)%length)+length)%length]}
 for(let i=0;i<length;i++){
   const a=at(i-3),b=at(i+3),l=Math.hypot(b.x-a.x,b.z-a.z)
   Object.assign(points[i],{dx:(b.x-a.x)/l,dz:(b.z-a.z)/l})
 }
 for(let i=0;i<length;i++){
   const p=points[i],b=at(i+7)
   p.curve=(p.dx*b.dz-p.dz*b.dx)/7
   p.limit=clamp(Math.sqrt(53/Math.max(.0001,Math.abs(p.curve))),23,89)
 }
 for(let i=0;i<length;i++){
   let limit=89
   for(let x=0;x<=125;x+=5)limit=Math.min(limit,Math.sqrt(at(i+x).limit**2+32*x))
   points[i].brake=limit
 }
 function sample(d){
   const a=at(d),b=at(d+1),u=d-Math.floor(d)
   return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,dx:a.dx+(b.dx-a.dx)*u,dz:a.dz+(b.dz-a.dz)*u}
 }
 return {...spec,points,at,length,sample}
}
export const GP_DIFFICULTIES={rookie:.88,normal:1,pro:1.12}
export function grid(track,difficulty='normal'){
 return {d:0,x:0,v:0,yaw:0,wall:0,collisions:0,steer:0,time:0,laps:[],lapStart:0,hit:0,off:false,finish:false,energy:100,boosting:false,
 rivals:[0,1,2,3,4].map(i=>({d:8+7*i,x:[-2.4,2.4,-2.1,2.1,-2.7][i],v:0,skill:(.85+i*.046)*(track.pace||1)*(GP_DIFFICULTIES[difficulty]||1),id:i}))}
}
export const position=g=>1+g.rivals.filter(r=>r.d>g.d).length
export const clockText=t=>Math.floor(t/60)+':'+(t%60).toFixed(3).padStart(6,'0')
export function drive(track,g,input,dt){
 if(g.finish)return
 const road=track.at(g.d),v=g.v
 g.time+=dt;g.hit=Math.max(0,g.hit-dt)
 const energy=g.energy??100
 if(!input.boost)g.boostLocked=false
 if(energy<1)g.boostLocked=true
 g.boosting=!!input.boost&&!g.boostLocked&&!!input.gas&&!input.brake&&!g.off&&v>12&&energy>=1
 g.energy=clamp(energy+(g.boosting?-28:input.brake?25:Math.abs(road.curve)<.007?8:4)*dt,0,100)
 const top=g.boosting?103:91,gas=input.gas?16*(1-(v/top)**2)+(g.boosting?9:0):-(4+v*.04)
 const steer=clamp(input.steer||0,-1,1)
 g.steer+=(steer-g.steer)*Math.min(1,dt*12)
 if(g.wall&&steer*g.wall<-.08){
   g.yaw=-g.wall*.20;g.wall=0
 }
 const dirt=g.off?Math.max(0,v-15)*2.25+7:0
 g.v=g.wall?0:clamp(v+(input.brake?-31:gas-dirt)*dt,0,g.boosting?102:Math.max(90,v-dt*12))
 const drift=road.curve*g.v*g.v
 if(Math.abs(drift)>66)g.v=Math.max(0,g.v-dt*26)
 // Integrate the car's heading independently of the road tangent.
 const ds=g.v*dt,forward=ds*Math.cos(g.yaw)
 const a=track.sample(g.d),b=track.sample(g.d+forward)
 const curve=Math.atan2(a.dx*b.dz-a.dz*b.dx,a.dx*b.dx+a.dz*b.dz)
 const lock=Math.min(.075,143/(g.v*g.v+1))*(g.off?.74:1)
 g.yaw=clamp(g.yaw+g.steer*lock*ds-curve,-.84,.84)
 if(Math.abs(steer)>.015&&input.assist)g.yaw*=Math.exp(-dt*5)
 else if(Math.abs(curve)<.0001&&Math.abs(g.yaw)<.12)g.yaw*=Math.exp(-dt*3)
 g.x+=ds*Math.sin(g.yaw)
 g.off=Math.abs(g.x)>5.55
 if(Math.abs(g.x)>8.25){
   g.wall=Math.sign(g.x);g.x=g.wall*8.24;g.hit=.52;g.collisions++
   g.v=0;g.steer=0;g.boosting=false
 }
 g.d+=forward
 for(const r of g.rivals){
   const target=track.at(r.d).brake*r.skill
   r.v+=clamp(target-r.v,-19*dt,(9+4*r.skill)*dt)
   r.d+=r.v*dt
   const delta=r.d-g.d
   if(delta>0&&delta<5&&Math.abs(r.x-g.x)<1.72&&g.v>r.v){
     g.d=r.d-5;g.v=r.v*.92;g.hit=.27
   }
 }
 if(g.d>=track.length*(g.laps.length+1)){
   const line=g.time-(g.d-track.length*(g.laps.length+1))/Math.max(.01,g.v)
   g.laps.push(line-g.lapStart);g.lapStart=line
   if(g.laps.length===3){g.finish=true;g.time=line;g.d=track.length*3}
 }
}

// Car IDs stay with their paint and driver throughout the championship.
export const gpDrivers=['Menta','Sol','Índigo','Nieve','Fucsia','Tú']
export const gpPoints=[25,18,15,12,10,8]
export function cupGrid(track,difficulty,stage){
 const g=grid(track,difficulty)
 // Different drivers have an advantage on different circuits.
 const form=[[2,3,1,4,0],[0,4,2,1,3],[4,0,3,2,1],[1,2,4,0,3]][stage]
 const skills=g.rivals.map(r=>r.skill)
 for(const r of g.rivals)r.skill=skills[form[r.id]]
 return g
}
export function raceOrder(g){
 return [...g.rivals,{id:5,d:g.d}].sort((a,b)=>b.d-a.d||b.id-a.id).map(x=>x.id)
}
export function validStages(stages){
 return Array.isArray(stages)&&stages.length<=tracks.length&&stages.every(row=>
    Array.isArray(row)&&row.length===6&&new Set(row).size===6&&row.every(n=>Number.isInteger(n)&&n>=0&&n<6))
}
export function cupStanding(stages){
 const drivers=gpDrivers.map((name,id)=>{
   const places=stages.map(order=>order.indexOf(id))
   const points=places.reduce((total,p)=>total+gpPoints[p],0)
   const finishes=gpDrivers.map((_,i)=>places.filter(p=>p===i).length)
   return {id,name,points,finishes,last:places.at(-1)}
 })
 return drivers.sort((a,b)=>{
   if(a.points!==b.points)return b.points-a.points
   for(let i=0;i<6;i++)if(a.finishes[i]!==b.finishes[i])return b.finishes[i]-a.finishes[i]
   return (a.last??0)-(b.last??0)
 })
}
