import {stage} from './world.mjs'
import {moving} from './race.mjs'

export function course(canvas,level,players,me){
 const w=stage(canvas,level.sky),{camera,scene,box,orb,disc,group,shape,fixed}=w
 const {length,floor,side,accent}=level,anim=[]
 // Platforms, foam bumpers and striped landing edges.
 let start=-6
 for(const [a,b] of [...level.gaps,[length+9,0]]){
   const z=-(a+start)/2,d=a-start
   for(let i=start;i<a;i+=3){
     const len=Math.min(3,a-i)
     box(side,0,-.74,-i-len/2,12,1,len)
     box(floor,0,-.13,-i-len/2,12,.26,len)
   }
   for(const i of [-1,1]){

     for(let j=start;j<a;j+=2){
       const size=Math.min(a-j,2)
       box('white',i*5.67,.012,-j-size/2,.1,.02,size)
       box(Math.floor((j-start)/2)%2?'white':accent,i*5.9,.035,-j-size/2,.24,.09,size)
     }
   }
   for(let j=start+3;j<a-2;j+=4)for(let i of [-1,1])box('white',i*2,.017,-j,.075,.03,1.25)
   for(let j of [start,a])box(accent,0,.02,-j,12,.14,.28)
   start=b
 }
 for(const [type,z,x] of level.obstacles){
   if(type==='gate'){
     for(const i of [-1,1]){
       const l=x+i*1.83,r=i*6,d=Math.abs(r-l),cx=(r+l)/2
       box('#ed465f',cx,1.35,-z,d,2.7,1)
       box('#ff9884',cx,2.65,-z,d,.2,1.08)
       box('white',cx,1.25,-z+.52,d,.45,.03)
     }
     box('#36faac',x,.045,-z,3.6,.08,1.1)
   }
   if(type==='pad'){
     box('#00c896',x,.06,-z,3.4,.12,3)
     for(let j=-1;j<=1;j++)for(let i of [-1,1])box('#fff553',x+i*.58,.15,-z+j,1.36,.06,.32).rotation.y=-i*.43
   }
   if(type==='bar'||type==='spin'){
     const pole=type==='spin'?group(0,.7,-z):group(0,.48,-z,fixed)
     if(type==='spin'){
       disc('#462873',0,.42,0,.47,.95,.47,pole)
       orb('#ffb62e',0,.95,0,.48,.28,.48,pole)
       anim.push(f=>pole.rotation.y=moving('spin',z,f))
     }
     for(let j=-5;j<=5;j++)disc(j%2?'#ff3155':'#fff2e6',j,0,0,.36,1.01,.36,pole).rotation.z=Math.PI/2
     for(let i of [-1,1])orb('#e73860',i*5.55,0,0,.48,.48,.48,pole)
   }
   if(type==='slide'){
     box('#794687',0,.04,-z,11,.08,1.6)
     const block=group(0,0,-z)
     box('#ff395e',0,1.48,0,2.45,2.92,1.6,block)
     for(const i of [-1,1])box('white',0,1.5,.84,1.75,.34,.05,block).rotation.z=i*.78
     box('#ffbe4f',0,3,0,2.6,.23,1.82,block)
     anim.push(f=>block.position.x=moving('slide',z,f))
   }
 }
 for(let i of [-1,1]){
   disc(side,i*5.6,3,-length,.23,6,.23)
   orb(accent,i*5.6,6,-length,.5,.5,.5)
   for(let k=0;k<22;k++){
     const z=k*7-5,x=i*(11+k%5*2.3)
     for(let j=0;j<3;j++)orb(k%3?'#ffffff':'#e7efff',x+j*2,1+(k%4)*3-j%2,z*-1,2.5+j*.3,2+j%2,3)
     shape('cone',k%3?side:floor,x,-11,-z,5,15+k%6,5)
     if(k%4===1){
       const y=6+k%7
       orb(k%2?accent:side,x,y,-z,2.1,2.6,2.1)
       disc('#fff4c9',x,y,-z,2.14,.53,2.14)
       box('#ad6440',x,y-3,-z,1,1,1)
     }
   }
 }
 for(let i=0;i<16;i++)for(let j=0;j<3;j++){
   const c=(i+j)%2?'#282654':'white'
   box(c,(i-7.5)*.75,4.6+j*.55,-length,.75,.55,.2)
   box(c,(i-7.5)*.75,.027,-length+j*.55,.75,.05,.55)
 }
 w.batch()
 function robot(p,hero){
   const root=group(),body=group(0,0,0,root),color=hero?'#00d3d0':p.look.color
   const shade=disc(side,0,.06,0,.49,.025,.43,root)
   const feet=[]
   if(hero||players.length<=10){
     orb(color,0,.85,0,.38,.47,.3,body)
     box('#ffffff',0,.87,.29,.44,.49,.18,body)
     box('#5447be',0,.87,.39,.23,.19,.03,body)
     for(const i of [-1,1]){
       const leg=group(.2*i,.62,0,body);feet.push(leg)
       orb('#242b61',0,-.21,0,.115,.24,.11,leg)
       orb('#ff7338',0,-.43,-.08,.19,.16,.29,leg)
       orb('white',0,-.49,-.1,.195,.095,.29,leg)
       orb('white',i*.45,.74,0,.15,.21,.16,body)
       shape('cone','#c1a1ff',i*.34,1.81,0,.23,.48,.22,body).rotation.z=-i*.33
     }
     orb(color,0,1.43,0,.56,.49,.47,body)
     orb('#13204c',0,1.46,-.22,.53,.36,.32,body)
     for(const i of [-1,1])orb('#fffed9',i*.18,1.46,-.53,.055,.125,.055,body)
     box('#ffe24d',0,1.5,.46,.28,.065,.05,body)
   }else{
     orb(color,0,.86,0,.41,.57,.4,body);orb(color,0,1.47,0,.56,.48,.5,body)
     box('white',0,.86,.36,.47,.37,.16,body)
   }
   if(hero)shape('cone','#fff040',0,2.4,0,.19,.34,.19,body).rotation.z=Math.PI
   return {root,body,shade,feet}
 }
 const actors=new Map(players.map(p=>[p.id,robot(p,p.id===me)]))
 function draw(run,others,reduce){
   for(const move of anim)move(run.f)
   for(const [id,a] of actors){
     const p=id===me?run:others.get(id)
     a.root.visible=!!p&&Math.abs(p.z-run.z)<48&&(id===me||Math.abs(p.x-run.x)>.85||p.z-run.z>1.2||p.z-run.z< -3.5)
     if(!a.root.visible)continue
     const swing=p.y>0?.84:p.finish?0:Math.sin(p.f*.54)
     a.root.position.set(p.x,0,-p.z)
     a.body.position.y=p.y+.08*Math.abs(swing)
     a.body.rotation.x=p.finish?0:-.12
     a.body.rotation.y=p.finish?Math.PI:0
     a.shade.visible=p.y>=0
     a.feet.forEach((leg,i)=>leg.rotation.x=(i?1:-1)*swing*.79)
   }
   const x=run.x*.83
   camera.position.set(x,5.1+(reduce?0:Math.max(0,run.y*.3)),7-run.z)
   camera.lookAt(x,.8,-run.z-4.8)
   w.draw()
 }
 return {draw,destroy:w.destroy,webgl:w.webgl}
}
