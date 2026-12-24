// World distances are metres, input is sampled at 30 Hz as in Salto Turbo.
export const circuits=[
 {name:'Costa Esmeralda',zone:0,sky:'#50b8fb',land:'#18c6cb',accent:'#ff5063',length:840,amp:14,period:43},
 {name:'Cañón del Sol',zone:1,sky:'#ffaf75',land:'#e79056',accent:'#ff9637',length:960,amp:18,period:39},
 {name:'Bahía Neón',zone:2,sky:'#4941a1',land:'#34276d',accent:'#f750bd',length:1080,amp:16,period:34}
].map((c,index)=>{
 const items=[]
 for(let i=0,z=54;z<c.length-28;z+=index===0?52:index===1?46:42,i++){
   const lane=((i*7+Math.floor(i/4)+index)%3-1)*4
   if(i%3!==1)items.push({type:'pad',z,x:lane})
   if(i%3!==0||index>0){
     items.push({type:'block',z,x:lane===0?4:0})
     if(index===2&&i%4===2)items.push({type:'block',z,x:lane===-4?4:-4})
   }
 }
 return {...c,items}
})
export function center(c,z){
 return c.amp*(Math.sin(z/c.period)+.18*Math.sin(2.1*z/c.period))
}
export function slope(c,z){return (center(c,z+1)-center(c,z-1))/2}
export function driver(i=0){
 return {f:0,x:[0,-4,4,-2,2][i]||0,y:0,z:0,dx:0,speed:.32,boost:0,charge:100,finish:0,hit:0,miss:0,pads:0}
}
export function drive(p,c,k){
 if(p.finish)return
 p.f++
 const steer=k%3-1
 if(k>=3&&p.charge>=100&&!p.boost){
   p.charge=0;p.boost=57
 }
 if(p.hit)p.hit--
 if(p.boost)p.boost--
 const top=p.boost?1.62:1.055
 p.speed+=Math.min(.022,(top-p.speed)*.095)
 const bend=slope(c,p.z+1)-slope(c,p.z)
 p.dx=p.dx*.74+steer*.073-bend*p.speed*p.speed*1.45
 p.x+=p.dx
 if(Math.abs(p.x)>5.96){
   p.x=Math.sign(p.x)*5.96
   if(!p.hit){p.speed*=.55;p.hit=16;p.miss++;p.boost=0}
   p.dx=-Math.sign(p.x)*.21
 }
 const prev=p.z
 p.z+=p.speed
 p.charge=Math.min(100,p.charge+.29)
 for(const item of c.items){
   if(item.z<=prev||item.z>p.z||Math.abs(p.x-item.x)>2.02)continue
   if(item.type==='pad'){
     p.pads++;p.charge=Math.min(100,p.charge+52);p.speed=1.45
   }else{
     p.hit=21;p.miss++;p.speed=.34;p.boost=0;p.dx=p.x>=item.x ? .22 : -.22
   }
 }
 if(p.z>=c.length){p.z=c.length;p.finish=p.f}
}
export function autoDrive(p,c,i){
 let target=[-3.6,3.6,0,-1.5][i]
 const near=c.items.find(a=>a.z>p.z&&a.z<p.z+31)
 if(near&&i<2)target=near.type==='pad'?near.x:near.x===0?-4:0
 const d=target-p.x-p.dx*2.2
 return (Math.abs(d)<.24?1:d>0?2:0)+(p.charge===100&&p.f>65+i*79&&i!==2?3:0)
}
