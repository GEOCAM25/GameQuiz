// Distance follows the centre line. A section is [metres, final heading in degrees].
// Repeating a heading creates a straight. Transitions connect tangentially.
export const vehicles=[
 {id:'sport',name:'Rayo GT',kind:'Deportivo',color:'#fc3151',perk:'Aceleración rápida',top:1.16,accel:.034,grip:1,steer:.074,damage:.42,nitro:1.73},
 {id:'truck',name:'Titán 4×4',kind:'Monster truck',color:'#ff8215',perk:'Resiste mejor los choques',top:1.09,accel:.025,grip:.86,steer:.067,damage:.77,nitro:1.62},
 {id:'formula',name:'Fórmula X',kind:'Monoplaza',color:'#04adc6',perk:'Más velocidad en rectas',top:1.27,accel:.022,grip:1.12,steer:.072,damage:.34,nitro:1.87},
 {id:'buggy',name:'Duna RS',kind:'Buggy',color:'#99cf0b',perk:'Agarre extra en curvas',top:1.12,accel:.03,grip:.64,steer:.082,damage:.52,nitro:1.69}
]
export function model(id){return vehicles.find(v=>v.id===id)||vehicles[0]}
const courses=[
 [[110,0],[56,46],[32,46],[64,-22],[48,13],[118,13],[60,-44],[50,-6],[40,28],[140,28],[62,-35],[39,-4],[48,42],[50,42],[64,-23],[48,8],[46,0],[116,0]],
 [[88,0],[44,-41],[57,25],[48,-24],[55,36],[120,36],[70,-45],[30,-45],[44,4],[39,41],[60,-27],[106,-27],[42,11],[35,-23],[44,28],[52,-31],[54,18],[142,18],[60,-44],[43,0],[105,0]],
 [[78,0],[48,48],[65,-38],[37,7],[39,-34],[80,-34],[52,28],[38,-14],[50,42],[61,-33],[148,-33],[45,15],[48,-41],[52,24],[34,-16],[42,34],[96,34],[64,-49],[42,-4],[39,41],[62,-38],[48,13],[40,0],[124,0]]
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
 return {points,spans,length,items}
}
export const circuits=[
 {name:'Costa Esmeralda',sky:'#50b8fb',land:'#18c6cb',accent:'#ff5063'},
 {name:'Cañón del Sol',sky:'#ffaf75',land:'#e79056',accent:'#ff9637'},
 {name:'Bahía Neón',sky:'#4941a1',land:'#34276d',accent:'#f750bd'}
].map((c,zone)=>({...c,zone,...route(courses[zone],zone)}))
export function pose(c,d,side=0){
 const i=Math.max(0,Math.min(c.length-1,Math.floor(d))),t=d-i,a=c.points[i],b=c.points[i+1]
 const angle=a.angle+(b.angle-a.angle)*t
 return {x:a.x+(b.x-a.x)*t+Math.cos(angle)*side,z:a.z+(b.z-a.z)*t+Math.sin(angle)*side,angle}
}
export function driver(i=0,vehicle='sport'){
 return {vehicle:model(vehicle).id,f:0,x:[0,-4,4,-2,2][i]||0,y:0,z:0,dx:0,speed:.32,boost:0,charge:100,finish:0,hit:0,miss:0,pads:0,air:0,jumps:0,drift:0,slides:0,streak:0,best:0}
}
function reward(p,amount){
 p.streak++;p.best=Math.max(p.streak,p.best)
 p.charge=Math.min(100,p.charge+amount+Math.min(12,3*(p.streak-1)))
}
export function drive(p,c,k){
 if(p.finish)return
 p.f++
 const car=model(p.vehicle),steer=k%3-1
 if(k>=3&&p.charge>=100&&!p.boost){
   p.charge=0;p.boost=57
 }
 if(p.hit)p.hit--
 if(p.boost)p.boost--
 const top=p.boost?car.nitro:car.top
 p.speed+=Math.min(car.accel,(top-p.speed)*.12)
 const bend=c.points[Math.floor(p.z)].curve
 if(p.air>0)p.air--
 p.y=.012*p.air*(28-p.air)
 p.dx=p.dx*.73+steer*car.steer*(p.air ? .6 : 1)-bend*p.speed*p.speed*car.grip*(p.air ? .24 : .98)
 p.x+=p.dx
 // Reward holding the inside line while countering the outward drift.
 if(!p.air&&!p.hit&&Math.abs(bend)>.011&&steer*bend>0&&Math.abs(p.x)<5.7){
   if(++p.drift===7){p.slides++;reward(p,24)}
 }else if(Math.abs(bend)<.007||p.hit)p.drift=0
 if(Math.abs(p.x)>5.96){
   p.x=Math.sign(p.x)*5.96
   if(!p.hit){p.speed*=car.damage;p.hit=15;p.miss++;p.boost=p.streak=0}
   p.dx=-Math.sign(p.x)*.19
 }
 const prev=p.z
 p.z+=p.speed
 p.charge=Math.min(100,p.charge+.26)
 for(const item of c.items){
   if(item.z<=prev||item.z>p.z||Math.abs(p.x-item.x)>1.95||p.y>.96)continue
   if(item.type==='pad'){
     p.pads++;reward(p,43);p.speed=Math.max(p.speed,1.47)
   }else if(item.type==='ramp'){
     p.air=28;p.jumps++;p.speed=Math.max(p.speed,1.3);reward(p,38)
   }else{
     p.hit=19;p.miss++;p.speed=Math.max(.39,p.speed*car.damage);p.boost=p.streak=0;p.dx=p.x>=item.x ? .22 : -.22
   }
 }
 if(p.z>=c.length){p.z=c.length;p.finish=p.f}
}
export function autoDrive(p,c,i){
 const bend=c.points[Math.floor(p.z)].curve
 let target=[-2,2,0][i]
 const near=c.items.find(a=>a.z>p.z&&a.z<p.z+32)
 if(near&&i<2)target=near.type!=='block'?near.x:near.x===0?-4:0
 const d=target-p.x-p.dx*2.2+bend*19
 const straight=c.spans.some(s=>!s.dir&&p.z>=s.at&&p.z+39<s.end)
 return (Math.abs(d)<.24?1:d>0?2:0)+(p.charge===100&&p.f>32+i*67&&i!==2&&(straight||i===1)?3:0)
}
