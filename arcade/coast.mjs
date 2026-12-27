import {stage} from './world.mjs'
import {pose,model,powers} from './motor.mjs'
import {buildVehicle} from './garage.mjs'

// All meshes use the same world frame as the simulation. Vehicles point along -Z.
export function coast(canvas,c,people,me){
 const w=stage(canvas,c.sky),{box,disc,orb,shape,camera,group,fixed,scene}=w
 const parts=[],cars=new Map(),night=c.zone===2,desert=c.zone===1
 const random=i=>.5+.5*Math.sin(i*7.3408)
 const gems=[],palette=['#ff387f','#ff9430','#ffdd25','#34e59e','#03caff','#9a5dff']
 const road=['#5552a3','#ad5070','#36206e'][c.zone],white='#fff9e7',mint='#22eed6'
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
   const stripe=palette[Math.abs(z/4)%6]
   box(c.land,0,-1.58,0,90,1.1,9,g)
   for(const side of [-1,1]){
     const pos=side,len=4*(1-side*curve*7)
     if(z%8===0)box(night?'#a59afa':white,pos*2,.007,0,.1,.02,2.4,g)
     box(z%8===0?white:stripe,pos*6.64,.014,0,.63,.04,len+.19,g)
     box(stripe,pos*7.2,.18,0,.4,.66,len+.25,g)
     box(white,pos*7.2,.54,0,.44,.09,len+.26,g)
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
   if((z+24)%84===0){
     // Sky festival: split-tone balloons with a suspended basket.
     const x=(z%8===0?-1:1)*(10+random(z)*5)
     const balloon=group(x,10+random(z)*4,0,g)
     orb(stripe,0,0,0,2.7,3.15,2.7,balloon)
     disc('#fff29c',0,0,0,2.74,.69,2.74,balloon)
     disc('#472e78',0,-3.04,0,.92,.54,.92,balloon)
     box('#ffaf2d',0,-4.38,0,1.33,.93,1.33,balloon)
     for(const k of [-1,1])box(white,k*.51,-3.56,0,.07,1.31,.08,balloon)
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
 for(const {type,x,z,power} of c.items){
   if(type==='gem'){
     const color=powers[power].color
     const base=place(z,x)
     disc('#362564',0,.035,0,1.14,.05,1.14,base)
     disc(color,0,.073,0,.92,.04,.92,base)
     const point=pose(c,z,x),gem=group(point.x,1.43,point.z)
     gems.push({gem,z,x})
     // Floating double crystal, its white belt and the smaller orbiting shard.
     for(const sign of [-1,1]){
       const cone=shape('cone',color,0,sign*.53,0,.92,.98,.92,gem)
       if(sign<0)cone.rotation.x=Math.PI
     }
     disc(white,0,0,0,.98,.17,.98,gem)
     shape('rock',white,.97,.52,0,.14,.26,.14,gem)
     shape('rock',white,-.97,-.4,0,.12,.2,.12,gem)
     if(x===0){
       const gate=place(z)
       for(const side of [-1,1]){
         box('#6421c2',side*7,3.55,0,.7,7.1,.67,gate)
         for(let j=0;j<3;j++)box(palette[j*2],side*7,3+j*1.21,0,.87,.43,.88,gate)
       }
       for(let j=-6;j<=6;j++){
         const y=8.7-j*j*.047
         const band=box(palette[(j+6)%6],j*1.11,y,0,1.24,.73,.8,gate)
         band.rotation.z=-j*.076
         shape('cone',j%2?white:'#ffdf26',j*1.11,y-.81,0,.45,.95,.36,gate).rotation.x=Math.PI
       }
     }
     continue
   }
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
   const vehicle=buildVehicle(w,v.id,body,person.id===me||people.length<=6)
   cars.set(person.id,vehicle)
   if(person.id!==me){
     const flag=group(0,0,0,vehicle.chassis)
     for(const side of [-1,1])box('#13eaff',side*1.35,.89,0,.09,.24,3,flag)
     box('#13eaff',0,.89,1.58,2.8,.24,.1,flag)
     vehicle.guard=flag
   }
 }
 // Moving effects are pooled and use local coordinates on the player's chassis.
 const local=cars.get(me).chassis
 const aura=group(0,1,0,local),vapor=group(0,0,0,local),blast=group(0,.65,0,local)
 const fins=group(0,.82,0,local),sparks=[]
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6,cos=Math.cos(a),sin=Math.sin(a)
   const node=box(i%2?mint:'#62bfff',2.42*sin,0,2.42*cos,1.18,.18,.16,aura)
   node.rotation.y=a
   shape('rock',white,2.42*sin,.48,2.42*cos,.094,.23,.094,aura)
   box(i%2?'#ff2da1':'#ffda45',sin,0,cos,.53,.15,.13,blast).rotation.y=a
   sparks.push(box(i%2?'#ffe733':mint,0,0,0,.068,.08,.4,local))
 }
 for(const side of [-1,1]){
   for(let j=0;j<3;j++){
     const wing=box(j===1?'#26d1b1':'#bbff45',side*(1.98-j*.23),.32,.51+j*.36,2.7-j*.51,.13,.35,fins)
     wing.rotation.z=side*.27
   }
   orb('#ff5426',side*.53,.5,2.83,.3,.28,1.26,vapor)
   orb('#ffdf39',side*.53,.5,3.57,.22,.21,.99,vapor)
 }
 function draw(p,others,reduced){
   const t=reduced?0:p.f
   for(const {gem,z,x} of gems){
     gem.visible=z>p.z&&z<p.z+76
     if(gem.visible){
       gem.rotation.y=t*.11+x
       gem.position.y=1.48+Math.sin(t*.16+x)*.19
     }
   }
   aura.visible=p.effect==='shield';aura.rotation.y=t*.09
   fins.visible=p.effect==='glide';fins.rotation.z=Math.sin(t*.25)*.07
   vapor.visible=p.effect==='comet';vapor.scale.z=1+Math.sin(t)*.12
   blast.visible=!!p.burst;blast.scale.setScalar(1.4+(18-p.burst)*.38)
   sparks.forEach((m,i)=>{
     m.visible=!reduced&&(p.drift>=7||p.boost>0||vapor.visible||p.burst>0)
     if(!m.visible)return
     const f=((t+i*5)%13)/13,side=i%2?1:-1
     m.position.set(side*(1+f*(1+random(i))),.29+f*random(i+1),1.4+f*3.7)
     m.scale.z=.22+f*.75
   })
   if(!w.webgl)for(const part of parts)part.g.visible=part.z>p.z-17&&part.z<p.z+85
   for(const [id,{g,chassis,fire,wheels,shade,radius,guard,head}] of cars){
     const mine=id===me,r=mine?p:others.get(id)
     g.visible=!!r&&(mine||r.z>p.z-3&&r.z<p.z+72&&!(Math.abs(r.x-p.x)<1.85&&Math.abs(r.z-p.z)<3.85))
     if(!g.visible)continue
     if(guard)guard.visible=r.effect==='shield'
     const pt=pose(c,r.z,r.x)
     g.position.set(pt.x,0,pt.z)
     if(head&&!reduced){
       head.rotation.y=-(r.dx||0)*.95
       head.rotation.z=-(r.dx||0)*.42
       head.position.y=1.96+.027*Math.cos(r.z*1.3)
     }
     const drift=r.drift>=7
     g.rotation.y=-pt.angle-(r.dx||0)*(drift?1.14:.59)
     chassis.position.y=r.y
     chassis.rotation.x=r.air&&r.y>0?(r.air-14)*.017:0
     chassis.rotation.z=reduced?0:-(r.dx||0)*.31
     shade.scale.setScalar(1-r.y*.13)
     if(!reduced)for(const wheel of wheels)wheel.rotation.x=-r.z/radius
     for(const f of fire){
       f.visible=!!r.boost||r.effect==='comet'
       if(f.visible)f.scale.z=.58+.17*Math.cos(r.f)
     }
   }
   const zoom=(p.boost||vapor.visible)&&!reduced ? .79 : 0,back=(canvas.clientWidth<canvas.clientHeight?8.95:9.45)+zoom
   const from=pose(c,p.z-back,p.x*.76),aim=pose(c,p.z+11,p.x*.52)
   camera.position.set(from.x,4.67+zoom+p.y*.47,from.z)
   camera.lookAt(aim.x,.87+p.y*.34,aim.z)
   const sunPos=pose(c,p.z+56,15)
   sun.position.set(sunPos.x,10,sunPos.z);sun.lookAt(camera.position)
   sun.rotateX(Math.PI/2)
   if(!reduced){
     const target=Math.max(52,Math.min(74,48/camera.aspect))+zoom*8
     camera.fov+=(target-camera.fov)*.15
     camera.updateProjectionMatrix()
   }
   w.draw()
 }
 return {draw,webgl:w.webgl,destroy:w.destroy}
}
