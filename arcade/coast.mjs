import {stage} from './world.mjs'
import {center,slope} from './motor.mjs'

// All meshes use the same world frame as the simulation. Vehicles point along -Z.
export function coast(canvas,c,people,me){
 const w=stage(canvas,c.sky),{box,disc,orb,shape,camera,group,fixed,scene}=w
 const parts=[],cars=new Map(),night=c.zone===2,desert=c.zone===1
 const random=i=>.5+.5*Math.sin(i*7.3408)
 const road=night?'#282253':'#434d69',white='#fff9e7',mint='#22eed6'
 const land=group()
 for(let z=-12;z<=c.length+92;z+=4){
   const x=center(c,z),m=slope(c,z),turn=Math.atan(m)
   const g=group(x,0,-z,fixed)
   g.rotation.y=-turn
   parts.push({g,z})
   const len=4*Math.sqrt(1+m*m),factor=Math.cos(turn)
   box(road,0,-.26,0,14.4*factor,.5,len+1.38,g)
   box(c.land,0,-1.58,0,190,1.1,8,g)
   for(const side of [-1,1]){
     const pos=side*factor
     if(z%8===0)box(night?'#a59afa':white,pos*2,.007,0,.1,.02,2.4,g)
     box(z%8===0?white:c.accent,pos*6.64,.014,0,.63,.04,len+.5,g)
     box(night?'#7346db':'#254173',pos*7.2,.18,0,.4,.66,len+.85,g)
     box(night?mint:white,pos*7.2,.54,0,.44,.09,len+.84,g)
     if(z%12===0){
       box('#2c3051',pos*7.15,.95,0,.15,.95,.22,g)
       box(night?'#ff52cf':'#ffe159',pos*7.15,1.38,0,.38,.45,.32,g)
     }
     if(z%16===0){
       const h=random(z+side*8),offset=side*(12+h*7)
       if(!night&&!desert){
         shape('rock','#e8c177',offset,-1,0,6,1.7,5.6,g)
         const palm=group(offset,0,0,g);palm.rotation.z=side*(.08+h*.24)
         const height=5+h*3
         disc('#ad613d',0,height/2,0,.32,height,.32,palm)
         for(let k=0;k<6;k++){
           const leaf=group(0,height,0,palm);leaf.rotation.y=k*Math.PI/3
           const blade=shape('rock',k%2?'#0db67a':'#90d547',1.44,.1,0,2.18,.34,.89,leaf)
           blade.rotation.z=.25*Math.cos(k*2)
         }
         for(let k=0;k<2;k++)orb('#9a4d30',k*.62-.31,height-.5,0,.36,.43,.36,palm)
       }else if(desert){
         const hill=group(offset+side*3,0,0,g)
         for(let j=0;j<4;j++)shape('rock',['#aa4935','#d1693b','#ed9247','#ffb858'][j],0,j*(1.4+h*3),0,6-j*.85,3.2,6-j*.4,hill)
         const cactus=group(side*9,0,0,g)
         disc('#24816b',0,1,0,.39,4,.39,cactus)
         box('#24816b',.61,1.34,0,1.25,.51,.52,cactus)
         disc('#24816b',1.16,1.86,0,.27,1.53,.27,cactus)
       }else{
         const h1=5+h*18
         box('#24235a',offset,h1*.5-1,0,5,h1,7,g)
         for(let i=1;i<h1-1;i+=2)box(i%3===0?'#f15cda':'#3ed9ff',offset-side*.6,i,3.52,2.6,.4,.12,g)
         box('#f950c9',offset,h1-1,0,5.2,.25,7.2,g)
       }
     }
     if(z%24===0){
       const h=4+random(z*2+side)*17
       if(night)box('#282351',side*32,h*.5,0,9,h,10,g)
       else shape('rock',desert?'#d66b42':'#37a6aa',side*34,-3,0,14,h,16,g)
     }
     if(!desert&&!night&&z%12===0)box('#70f4ec',side*(10+random(z)*14),-1,0,3,.08,.34,g)
   }
   if(z%36===0&&!night){
     const cloud=group(16*Math.sin(z),14+random(z)*6,0,g)
     for(let a=-1;a<=1;a++)orb('#fff9e9',a*4,-Math.abs(a),0,4,2.2,2,cloud)
   }
 }
 for(const {type,x,z} of c.items){
   const g=group(center(c,z)+x,0,-z,fixed)
   parts.push({g,z});g.rotation.y=-Math.atan(slope(c,z))
   if(type==='pad'){
     box('#00bc9f',0,.045,0,3,.08,5.1,g)
     for(const side of [-1,1])for(let k=-1;k<=1;k++){
       const arrow=box('#ccff57',side*.65,.1,k*1.5,1.61,.04,.46,g)
       arrow.rotation.y=-side*.55
     }
   }else{
     box('#f83546',0,.62,0,2.55,1.23,.92,g)
     for(let k=-1;k<=1;k++)box(white,k*.75,.65,.47,.34,1.06,.05,g).rotation.z=-.39
     for(const i of [-1,1])box('#ffcc32',i,1.37,0,.32,.3,.34,g)
   }
 }
 for(const z of [c.length/2,c.length]){
   const g=group(center(c,z),0,-z,fixed)
   parts.push({g,z});g.rotation.y=-Math.atan(slope(c,z))
   for(const i of [-1,1])box(c.accent,6.84*i,3.1,0,.65,6.2,.75,g)
   box('#281957',0,6.1,0,14,.96,.9,g)
   for(let i=0;i<20;i++)for(let j=0;j<2;j++){
     const color=(i+j)%2?'#242544':z===c.length?white:mint
     box(color,i*.7-6.65,.04,j*.7,.7,.05,.7,g)
     box(color,i*.7-6.65,5.86+j*.47,.48,.7,.47,.15,g)
   }
 }
 w.batch()
 const sun=disc(night?'#fff2c0':'#ffed94',0,10,-48,4.6,.4,4.6,land)
 sun.rotation.x=Math.PI/2
 function car(person){
   const local=person.id===me
   const body=local?'#fb2541':person.look?.color||'#ffc525'
   const g=group(),chassis=group(0,0,0,g),trim='#121831',fire=[]
   box('#292942',0,.042,0,2.06,.042,3.96,g)
   box(trim,0,.37,0,1.98,.39,3.92,chassis)
   box(body,0,.66,0,2.09,.51,3.93,chassis)
   box(body,0,.78,.23,1.98,.41,3.49,chassis)
   box('#253c5d',0,1,.21,1.71,.75,1.91,chassis)
   box('#4e82a1',0,1.14,-.81,1.63,.11,.78,chassis).rotation.x=-.64
   box('#253252',0,1.13,1.22,1.66,.08,.83,chassis).rotation.x=.64
   box(body,0,1.4,.22,1.76,.11,1.65,chassis)
   for(const sign of [-1,1]){
     for(const z of [-1.22,1.19]){
       const axle=group(1.01*sign,.424,z,chassis)
       axle.rotation.z=Math.PI/2
       disc('#16172c',0,0,0,.413,.29,.413,axle)
       disc('#9da3b8',0,-sign*.153,0,.25,.035,.25,axle)
     }
     box(white,sign*.2,1.46,.22,.23,.018,1.65,chassis)
     box(white,sign*.2,.93,-1.53,.23,.025,.81,chassis)
     box('#2b1c39',sign*.61,.75,1.985,.77,.26,.09,chassis)
     box('#ff6769',sign*.61,.77,2.04,.62,.115,.035,chassis)
     box(trim,sign*.76,1.09,1.73,.12,.39,.28,chassis)
     box(body,sign*1.01,1.32,1.77,.06,.28,.48,chassis)
     box('#b8c9dd',sign*.67,.31,1.99,.35,.24,.17,chassis)
     fire.push(orb('#25edff',sign*.67,.3,2.34,.14,.14,.56,chassis))
   }
   box(trim,0,1.26,1.76,2.02,.11,.42,chassis)
   box('#fff1bc',0,.56,2,.51,.21,.04,chassis)
   cars.set(person.id,{g,chassis,fire})
 }
 people.forEach(car)
 function draw(p,others,reduced){
   const x=center(c,p.z)+p.x
   if(!w.webgl)for(const part of parts)part.g.visible=part.z>p.z-17&&part.z<p.z+85
   for(const [id,{g,chassis,fire}] of cars){
     const mine=id===me,r=mine?p:others.get(id)
     g.visible=!!r&&(mine||r.z>p.z-4&&r.z<p.z+72&&!(Math.abs(r.x-p.x)<1.65&&Math.abs(r.z-p.z)<3.7))
     if(!g.visible)continue
     g.position.set(center(c,r.z)+r.x,0,-r.z)
     g.rotation.y=-Math.atan(slope(c,r.z))-(r.dx||0)*.54
     chassis.rotation.z=reduced?0:-(r.dx||0)*.18
     fire.forEach(f=>f.visible=!!r.boost)
   }
   const z=p.z,m=slope(c,z),zoom=p.boost&&!reduced ? .65 : 0
   const back=(camera.aspect<.74?8.2:9.25)+zoom
   camera.position.set(x-back*m-p.x*.24,4.4+zoom,-z+back)
   camera.lookAt(x+m*11-p.x*.52,.82,-z-11)
   sun.position.x=x+16+m*49;sun.position.z=-z-56
   w.draw()
 }
 return {draw,webgl:w.webgl,destroy:w.destroy}
}
