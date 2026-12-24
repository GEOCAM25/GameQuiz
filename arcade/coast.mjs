import {stage} from './world.mjs'
import {pose,model} from './motor.mjs'
import {buildVehicle} from './garage.mjs'

// All meshes use the same world frame as the simulation. Vehicles point along -Z.
export function coast(canvas,c,people,me){
 const w=stage(canvas,c.sky),{box,disc,orb,shape,camera,group,fixed,scene}=w
 const parts=[],cars=new Map(),night=c.zone===2,desert=c.zone===1
 const random=i=>.5+.5*Math.sin(i*7.3408)
 const road=night?'#282253':'#434d69',white='#fff9e7',mint='#22eed6'
 const land=group()
 function place(z,x=0){
   const p=pose(c,z,x),g=group(p.x,0,p.z,fixed)
   g.rotation.y=-p.angle
   parts.push({g,z})
   return g
 }
 for(let z=-12;z<=c.length+92;z+=4){
   const g=place(z)
   const curve=c.points[z]?.curve||0
   box(road,0,-.26,0,14.45,.5,5.5,g)
   box(c.land,0,-1.58,0,90,1.1,9,g)
   for(const side of [-1,1]){
     const pos=side,len=4*(1-side*curve*7)
     if(z%8===0)box(night?'#a59afa':white,pos*2,.007,0,.1,.02,2.4,g)
     box(z%8===0?white:c.accent,pos*6.64,.014,0,.63,.04,len+.19,g)
     box(night?'#7346db':'#254173',pos*7.2,.18,0,.4,.66,len+.25,g)
     box(night?mint:white,pos*7.2,.54,0,.44,.09,len+.26,g)
     if(z%12===0){
       box('#2c3051',pos*7.15,.95,0,.15,.95,.22,g)
       box(night?'#ff52cf':'#ffe159',pos*7.15,1.38,0,.38,.45,.32,g)
     }
     if(z%16===0){
       const h=random(z+side*8),offset=side*(12+h*6)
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
 for(const span of c.spans){
   if(!span.dir)continue
   const sign=-span.dir
   for(const delta of [5,15,25]){
     const g=place(span.at+delta,sign*7.38)
     box('#273464',0,1.59,0,.16,2.1,.16,g)
     g.rotation.y+=sign*-.46
     box('#202145',0,2.4,0,1.84,1.48,.15,g)
     for(const k of [-1,1]){
       const stripe=box(span.strong?'#ff9c36':'#fff344',0,2.4+k*.27,.12,.91,.29,.1,g)
       stripe.rotation.z=k*sign*.72
     }
   }
 }
 for(const {type,x,z} of c.items){
   const g=place(z,x)
   if(type==='ramp'){
     const deck=group(0,.54,2.6,g)
     deck.rotation.x=.2
     box('#7236ce',0,-.11,0,3.65,.26,5.55,deck)
     for(const i of [-1,1]){
       box('#ffdd4b',i*1.72,.047,0,.12,.08,5.5,deck)
       for(let k=-1;k<=1;k++)box('#fff7ff',i*.61,.068,k*1.31,1.49,.05,.41,deck).rotation.y=-i*.58
     }
   }else if(type==='pad'){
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
   const g=place(z)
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
 for(const person of people){
   const v=model(person.vehicle)
   const body=person.id==='record'?'#913dff':person.id===me?v.color:person.look?.color||v.color
   cars.set(person.id,buildVehicle(w,v.id,body,person.id===me||people.length<=6))
 }
 function draw(p,others,reduced){
   if(!w.webgl)for(const part of parts)part.g.visible=part.z>p.z-17&&part.z<p.z+85
   for(const [id,{g,chassis,fire,wheels,shade,radius}] of cars){
     const mine=id===me,r=mine?p:others.get(id)
     g.visible=!!r&&(mine||r.z>p.z-3&&r.z<p.z+72&&!(Math.abs(r.x-p.x)<1.85&&Math.abs(r.z-p.z)<3.85))
     if(!g.visible)continue
     const pt=pose(c,r.z,r.x)
     g.position.set(pt.x,0,pt.z)
     const drift=r.drift>=7
     g.rotation.y=-pt.angle-(r.dx||0)*(drift?1.14:.59)
     chassis.position.y=r.y
     chassis.rotation.x=r.air&&r.y>0?(r.air-14)*.017:0
     chassis.rotation.z=reduced?0:-(r.dx||0)*.21
     shade.scale.setScalar(1-r.y*.13)
     if(!reduced)for(const wheel of wheels)wheel.rotation.x=-r.z/radius
     for(const f of fire){
       f.visible=!!r.boost
       if(f.visible)f.scale.z=.58+.17*Math.cos(r.f)
     }
   }
   const zoom=p.boost&&!reduced ? .62 : 0,back=(canvas.clientWidth<canvas.clientHeight?8.95:9.45)+zoom
   const from=pose(c,p.z-back,p.x*.76),aim=pose(c,p.z+11,p.x*.52)
   camera.position.set(from.x,4.67+zoom+p.y*.47,from.z)
   camera.lookAt(aim.x,.87+p.y*.34,aim.z)
   const sunPos=pose(c,p.z+56,15)
   sun.position.set(sunPos.x,10,sunPos.z);sun.lookAt(camera.position)
   sun.rotateX(Math.PI/2)
   w.draw()
 }
 return {draw,webgl:w.webgl,destroy:w.destroy}
}
