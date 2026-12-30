import {district} from './roadside.mjs'
import {stage} from './world.mjs'
import {pose,model,powers} from './motor.mjs'
import {buildVehicle} from './garage.mjs'

// All meshes use the same world frame as the simulation. Vehicles point along -Z.
export function coast(canvas,c,people,me,options={}){
 const modern=options.rules===2,wet=modern&&options.weather==='rain',sunset=modern&&options.weather==='sunset'
 const sky=wet?'#738ba7':sunset?'#ef9d8b':c.sky
 const w=stage(canvas,sky,false,{trackQuality:modern}),{box,disc,orb,shape,camera,group,fixed,scene}=w
 const parts=[],cars=new Map(),night=c.zone===2,desert=c.zone===1
 const theme=['beach','desert','city','forest','highway'][c.zone]
 canvas.style.background=night?'linear-gradient(#15174750,#88389ac7),url(arcade/media/world-cosmos.webp) center 28%/cover':theme==='beach'?'linear-gradient(#159be15c,#fff9),url(arcade/media/world-islands.webp) center 25%/cover':`linear-gradient(${c.sky}, ${night?'#f89cbf':desert?'#ffc68e':'#e1fbff'} 48%, ${c.land} 64%)`
 if(wet){canvas.style.background='linear-gradient(#4f6889,#a5bbc8 58%,#5a788b)';scene.fog.near=22;scene.fog.far=75}
 if(sunset){canvas.style.background='linear-gradient(#6b559f,#f2a686 46%,#ffe3ad 65%,#72719e)';scene.fog.far=95}
 if(wet||sunset)scene.traverse(o=>{if(o.isDirectionalLight){o.color.set(wet?'#c4e1ff':'#ffba8c');o.intensity*=wet?.75:.95}})
 const random=i=>.5+.5*Math.sin(i*7.3408)
 const gems=[],sceneryMotion=[],palette=['#ff387f','#ff9430','#ffdd25','#34e59e','#03caff','#9a5dff']
 const road=wet?['#384d60','#4e4657','#1b253e','#344957','#344253'][c.zone]:['#485369','#715661','#252947','#475058','#364152'][c.zone],white='#fff9e7',mint='#22eed6'
 const land=group()
 // World-space animated details are separate from the batched static scenery.
 // The course simulation is untouched: everything outside the rails is decoration.
 function animated(z,x,y){
   const pt=pose(c,z,x),g=group(pt.x,y,pt.z)
   g.rotation.y=-pt.angle
   sceneryMotion.push({g,z,base:y})
   return g
 }
 function beachUmbrella(g,x,z,col){
   disc('#8e6854',x,.94,z,.075,2.8,.075,g)
   shape('cone',col,x,2.48,z,1.72,.78,1.72,g)
   disc(white,x,2.19,z,1.74,.14,1.74,g)
   orb('#f9c276',x,2.9,z,.15,.14,.15,g)
 }
 function surfboard(g,x,y,z,col){
   const b=group(x,y,z,g);b.rotation.z=.20
   orb(col,0,0,0,.42,1.44,.125,b)
   orb(white,0,0,-.09,.13,1.24,.07,b)
 }
 function lantern(g,x,y,z,col){
   box('#5b466a',x,y-.3,z,.12,.8,.12,g)
   orb(col,x,y+.14,z,.32,.34,.32,g)
 }
 function coastScene(z,side){
   const x=side*15,g=place(z,x)
   const variant=Math.floor(z/76)%3
   if(variant===0){
     // Picnic island with soft sand, colourful umbrellas and surfboards.
     shape('rock','#ffe29d',0,-.66,0,5.2,1.31,5.7,g)
     beachUmbrella(g,-1.6,-1.2,'#fa4b7a')
     beachUmbrella(g,1.8,1.4,'#3cafff')
     surfboard(g,-2.8,.9,2.5,'#f5a72f')
     surfboard(g,-1.6,.9,2.3,'#12c494')
     for(const k of [-1,1]){
       box('#fff9db',1.1*k,.11,-2.8,1.7,.12,.95,g)
       box(k<0?'#ef5799':'#7db8fd',1.1*k,.19,-3.05,1.58,.05,.25,g)
     }
     const crab=animated(z+3,side*11,.21)
     crab.rotation.y+=side*.7
     orb('#ff7356',0,0,0,.61,.29,.38,crab)
     for(const i of [-1,1]){
       orb('#ff5840',i*.85,.12,-.16,.31,.21,.26,crab)
       box('#e34a47',i*.48,0,0,.57,.12,.13,crab).rotation.y=i*.3
       orb(white,i*.24,.30,-.21,.135,.135,.135,crab)
       orb('#202845',i*.25,.31,-.31,.064,.071,.071,crab)
     }
     sceneryMotion.at(-1).type='bob'
   }else if(variant===1){
     // Striped lighthouse, dock and painted fishing boat far outside the barrier.
     disc('#ffe3a6',0,-.26,0,3.1,1.3,3.1,g)
     for(let j=0;j<5;j++)disc(j%2===0?'#f14f67':white,0,1.04+j*1.1,0,1.35-j*.12,1.08,1.35-j*.12,g)
     disc('#253f70',0,5.67,0,1.2,.24,1.2,g)
     disc('#ffd958',0,6.25,0,.78,.95,.78,g)
     shape('cone','#e63b66',0,7.07,0,1.27,.85,1.27,g)
     const boat=animated(z-5,side*25,-.31)
     boat.rotation.y+=side*.6
     orb('#ff6862',0,0,0,1.27,.51,2.65,boat)
     box(white,0,.36,.35,1.66,.24,3.18,boat)
     box('#255c82',0,1.12,.39,.12,2.3,.12,boat)
     const sail=shape('cone','#fff8d7',.7,1.43,.39,.15,2.12,1.48,boat);sail.rotation.z=.35
     sceneryMotion.at(-1).type='bob'
   }else{
     // Boardwalk candy-coloured beach huts and bunting.
     box('#ecc58e',0,-.10,0,8.2,.65,6,g)
     for(const k of [-1,1]){
       const col=k===1?'#3bcfd3':'#fa9dbb'
       box(col,k*2.24,1.37,0,3.6,2.65,3.28,g)
       shape('cone','#fff5d2',k*2.24,3.34,0,2.75,1.32,2.75,g)
       box('#69528b',k*2.24,.92,1.67,.75,1.65,.10,g)
       box('#7de2ff',k*2.24-.96,1.64,1.67,.73,.82,.1,g)
     }
     for(let k=-3;k<=3;k++)shape('cone',palette[(k+3)%6],k*1.1,4.44,2.92,.34,.6,.25,g).rotation.x=Math.PI
   }
 }
 function canyonScene(z,side){
   const x=side*16,g=place(z,x),variant=Math.floor(z/76)%3
   if(variant===0){
     // Sandstone formations with a giant arch against the sunset.
     for(const k of [-1,1])for(let j=0;j<3;j++)shape('rock',j===1?'#e98850':'#f3b365',k*2.75,.65+j*1.9,0,1.9,1.82,2.4,g)
     for(let j=-2;j<=2;j++)shape('rock',j%2?'#f9c179':'#df9053',j*1.2,5.2-Math.abs(j)*.20,0,1.8,1.25,2.12,g)
     for(const k of [-1,1]){
       disc('#397e67',k*4.2,1.25,2.2,.43,3.1,.40,g)
       disc('#488c66',k*4.2+.7,1.6,2.2,.23,1.7,.23,g)
       box('#488c66',k*4.2+.35,1.2,2.2,.93,.34,.35,g)
     }
   }else if(variant===1){
     // Old mine carts and the colourful ruby seam.
     box('#ae7252',0,-.13,0,3.25,.27,9,g)
     for(const k of [-1,1])box('#4b4151',k*1.1,.13,0,.16,.16,9,g)
     for(let j=-3;j<=3;j++)box('#7b493c',0,.045,j*1.23,2.7,.19,.29,g)
     box('#8049b5',0,.72,-1.5,2.3,1.17,2.7,g)
     box('#de6e43',0,1.38,-1.5,2.5,.16,2.9,g)
     for(const k of [-1,1])for(const j of [-1,1])disc('#30283e',k*1.18,.34,-1.5+j*.93,.32,.18,.32,g).rotation.z=Math.PI/2
     for(let j=-1;j<=1;j++)shape('rock',palette[(z+j+5)%6],j*.61,1.67,-1.5,.49,.61,.48,g)
     for(let j=0;j<3;j++)shape('rock','#f7b35a',4-j*.25,-.2+j*.6,2,2.2,1.8,1.65,g)
   }else{
     // Wind pump and desert station. The bright blades turn while racing.
     box('#e4a163',0,1.07,1.6,3.5,2.3,3.6,g)
     box('#ffdd9b',0,2.3,1.6,4.0,.30,3.9,g)
     box('#753a58',0,.85,3.42,1.1,1.65,.13,g)
     for(const k of [-1,1])box('#6e4672',k*.68,2.85,-1.05,.18,6,.18,g).rotation.z=-k*.19
     box('#786183',0,5.6,-1.05,1.7,.49,.69,g)
     const rotor=animated(z-1, x,5.7),hub=group(0,0,0,rotor)
     rotor.rotation.y+=Math.PI/3
     for(let j=0;j<6;j++){
       const arm=group(0,0,0,hub);arm.rotation.z=j*Math.PI/3
       box('#f8d29a',0,1.2,0,.25,1.7,.16,arm)
       box('#f8b16a',.18,1.6,0,.69,.81,.15,arm)
     }
     orb('#d75c44',0,0,.16,.27,.27,.25,hub)
     Object.assign(sceneryMotion.at(-1),{type:'spin',pivot:hub})
   }
 }
 function neonScene(z,side){
   const x=side*16,g=place(z,x),variant=Math.floor(z/76)%3
   if(variant===0){
     // Arcade plaza: oversized game cabinet with a neon screen and coloured controls.
     box('#201b4c',0,2.55,0,4.6,5.2,3.1,g)
     box('#ad4ef8',0,4.9,1.57,4.75,.60,.2,g)
     box('#2be1f1',0,3.22,1.62,3.8,2.45,.23,g)
     box('#212646',0,3.22,1.76,3.35,2.01,.15,g)
     for(let k=0;k<5;k++)box(palette[k],k*.55-1.1,3.22+Math.sin(k*.8)*.53,1.87,.37,.36,.095,g)
     box('#f457c8',0,1.56,1.73,4.26,.28,1.05,g)
     for(const k of [-1,1])disc(k===1?'#ffdd32':'#2cdeff',k*.85,1.87,2.0,.37,.26,.37,g)
   }else if(variant===1){
     // A holographic rocket, suspended over a futuristic launch pad.
     disc('#3a327e',0,.21,0,3.1,.46,3.1,g)
     disc('#1ae6d2',0,.47,0,2.8,.09,2.8,g)
     const rocket=animated(z,x,4.6)
     orb('#dbeaff',0,0,0,.69,2.15,.69,rocket)
     shape('cone','#f955c1',0,2.08,0,.69,1.29,.69,rocket)
     disc('#8c56ff',0,-1.32,0,.73,.39,.73,rocket)
     orb('#29dffe',0,.58, -.62,.37,.40,.23,rocket)
     for(const k of [-1,1])shape('cone','#ff70aa',k*.87,-1.45,0,.45,1.32,.23,rocket).rotation.z=k*.39
     shape('cone','#ffda49',0,-2.3,0,.43,1.47,.43,rocket).rotation.x=Math.PI
     sceneryMotion.at(-1).type='hover'
   }else{
     // Dance floor mosaic and equalizer towers on the city sidewalk.
     box('#19194c',0,-.18,0,7.5,.58,6.7,g)
     for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)box(palette[(i+j+12)%6],i*1.3,.14,j*1.3,1.17,.13,1.17,g)
     for(const k of [-1,1]){
       box('#22255e',k*3.6,2.16,0,.93,4.4,1.2,g)
       for(let j=0;j<5;j++)box(palette[j+1],k*3.6,.64+j*.67,.65,.57,.42,.14,g)
       lantern(g,k*3.6,4.9,0,'#ed46f8')
     }
   }
 }
 function place(z,x=0){
   const p=pose(c,z,x),g=group(p.x,0,p.z,fixed)
   g.rotation.y=-p.angle
   parts.push({g,z})
   return g
 }
 for(let z=-20;z<=c.length+92;z+=4){
   const g=place(z)
   const curve=c.points[z]?.curve||0
   box(road,0,-.26,0,14.45,.5,5.5,g)
   if(wet&&z%12===0){const x=(random(z+1)-.5)*8;box('#44627b',x,.002,0,1.25+random(z)*1.7,.008,3.1,g);box('#536e84',x+.31,.009,-.55,.53,.007,1.3,g)}
   const stripe=night?'#10e2ed':theme==='forest'?'#f75638':theme==='highway'?'#ffd33d':'#ff4d5a'
   box(c.land,0,-1.58,0,90,1.1,9,g)
   for(const side of [-1,1]){
     const pos=side,len=4*(1-side*curve*7)
     if(z%8===0)box(night?'#a59afa':white,pos*2,.007,0,.1,.02,2.4,g)
     // Lane-edge floor reflectors reinforce depth in narrow portrait screens.
     if(z%8===4)box(stripe,pos*5.8,.025,0,.21,.028,.72,g)
     box(z%8===0?white:stripe,pos*6.64,.014,0,.63,.04,len+.19,g)
     box(stripe,pos*7.2,.18,0,.4,.66,len+.25,g)
     box(white,pos*7.2,.54,0,.44,.09,len+.26,g)
     if(z%12===0){
       box('#2c3051',pos*7.15,.95,0,.15,.95,.22,g)
       box(night?'#ff52cf':'#ffe159',pos*7.15,1.38,0,.38,.45,.32,g)
     }
     if(z%16===0)district(w,theme,g,z/16,side)
     if(z%16===0&&c.zone<2){
       const h=random(z+side*8),offset=side*(12+h*6)
       if(theme==='beach'){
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
       }
     }
     if(z%24===0&&desert){
       const h=4+random(z*2+side)*17
       shape('rock','#d66b42',side*34,-3,0,14,h,16,g)
     }
     if(theme==='beach'&&z%12===0)box('#70f4ec',side*(10+random(z)*14),-1,0,3,.08,.34,g)
   }
   if(c.zone<3&&z>=0&&z%76===0){
     const side=(z/76)%2===0?1:-1
     if(desert)canyonScene(z,side)
     else if(night)neonScene(z,side)
     else coastScene(z,side)
   }
   if(c.zone<2&&(z+24)%84===0){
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
     for(let a=-1;a<=1;a++)orb(wet?'#a0acbf':'#fff9e9',a*4,-Math.abs(a),0,4,2.2,2,cloud)
   }
 }
 // Themed route landmarks along the long straights. Drivable width and item
 // positions are identical to the simulation; supports stand beyond the rails.
 let landmarkCount=0
 for(const span of c.spans){
   if(c.zone>=3||span.dir||span.end-span.at<84||span.at<50||landmarkCount>=3)continue
   const z=Math.floor((span.at+span.end)/2)
   if(c.items.some(it=>Math.abs(it.z-z)<9))continue
   landmarkCount++
   if(theme==='beach'){
     // A bright seaside boardwalk bridge, framed by tall pennant masts.
     for(let a=-16;a<=16;a+=8){
       const g=place(z+a)
       for(const k of [-1,1]){
         box('#ffe7a9',k*7.75,1.28,0,.27,2.56,.27,g)
         box('#41d8db',k*7.82,1.48,0,.22,.14,8.3,g)
         box('#f6b44d',k*7.82,2.28,0,.30,.19,8.3,g)
         orb('#ff694d',k*7.75,2.63,0,.22,.25,.22,g)
       }
     }
   }else if(desert){
     // A monumental canyon arch with a high, open central passage.
     const g=place(z)
     for(const k of [-1,1]){
       for(let j=0;j<4;j++)shape('rock',j%2?'#e48850':'#efb464',k*(9.7-j*.38),1.2+j*2.05,0,2.16,1.7,2.1,g)
     }
     for(let j=-5;j<=5;j++){
       const h=9.9-j*j*.068
       shape('rock',j%2?'#eca55d':'#e6b369',j*1.60,h,0,1.62,1.02,1.35,g)
     }
   }else{
     // Three glowing portal arches make this straight a recognizable neon district.
     for(let a=-8;a<=8;a+=8){
       const g=place(z+a)
       for(const k of [-1,1]){
         box('#22234c',k*8.1,3.8,0,.65,7.6,.66,g)
         box(a===0?'#f454e8':'#20e4df',k*7.77,3.8,0,.12,7.4,.73,g)
       }
       box('#283060',0,7.5,0,16.8,.62,.78,g)
       box(a===0?'#f454e8':'#20e4df',0,7.14,.1,15.54,.16,.52,g)
     }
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
 if(modern)for(const [i,at] of [Math.floor(c.length/3),Math.floor(c.length*2/3)].entries()){
  const g=place(at),color=i?'#fb397e':'#25c8df',shade='#24284a';
  for(const side of [-1,1]){box(shade,side*7.8,3.65,0,.6,7.3,.65,g);box(color,side*7.46,3.6,.08,.13,7.1,.17,g);orb(color,side*7.8,7.45,0,.39,.39,.39,g)}
  box(shade,0,7.28,0,16.1,.63,.73,g);box(color,0,7.12,.43,15.85,.14,.15,g)
  for(let j=-5;j<=5;j++)box(j%2?white:color,j*1.15,.021,0,1.18,.027,.56,g)
  for(let j=0;j<=i;j++)box(color,(j-i/2)*.7,7.31,.43,.42,.35,.19,g)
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
 // An unmistakable departure gate with confetti-like pennants.
 const slots=new Map()
 const racers=people.filter(r=>r.id!=='record')
 const ordered=[...racers].sort((a,b)=>Number(b.id===me)-Number(a.id===me))
 for(const [idx,r] of ordered.entries()){
   const slot={x:[0,-4,4][idx%3],z:Math.floor(idx/3)*5.6+(idx%3?1.3:0)}
   slots.set(r.id,slot)
   const pad=place(slot.z,slot.x)
   box(white,0,.04,-2.3,3,.025,.13,pad)
   for(const sign of [-1,1])box(white,sign*1.47,.04,-1.5,.1,.025,1.6,pad)
 }
 const start=place(8)
 for(const i of [-1,1]){
   box(c.accent,i*7.6,3.16,0,.78,6.3,.78,start)
   box(white,i*7.6,5.1,0,.87,.38,.85,start)
   orb(palette[i===-1?2:4],i*7.6,6.7,0,.67,.67,.67,start)
 }
 box('#312469',0,6.2,0,15.7,.74,.72,start)
 for(let j=-5;j<=5;j++){
   const b=box(palette[(j+6)%6],j*1.24,6.27,.4,1.18,.31,.18,start)
   b.rotation.z=Math.sin(j)*.15
 }
 w.batch()
 const sun=disc(night?'#fff2c0':'#ffed94',0,10,-48,4.6,.4,4.6,land)
 sun.rotation.x=Math.PI/2;sun.visible=!wet
 for(const person of people){
   const v=model(person.vehicle)
   const body=person.id==='record'?'#913dff':person.id===me?v.color:person.look?.color||v.color
   const vehicle=buildVehicle(w,v.id,body,person.id===me||people.length<=6,options.rules===2)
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
 const fins=group(0,.82,0,local),sparks=[],spray=[]
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6,cos=Math.cos(a),sin=Math.sin(a)
   const node=box(i%2?mint:'#62bfff',2.42*sin,0,2.42*cos,1.18,.18,.16,aura)
   node.rotation.y=a
   shape('rock',white,2.42*sin,.48,2.42*cos,.094,.23,.094,aura)
   box(i%2?'#ff2da1':'#ffda45',sin,0,cos,.53,.15,.13,blast).rotation.y=a
   sparks.push(box(i%2?'#ffe733':mint,0,0,0,.068,.08,.4,local));if(modern)spray.push(orb(wet?'#6f9cb7':'#aa9f93',0,0,0,.12,.13,.19,local))
 }
 for(const side of [-1,1]){
   for(let j=0;j<3;j++){
     const wing=box(j===1?'#26d1b1':'#bbff45',side*(1.98-j*.23),.32,.51+j*.36,2.7-j*.51,.13,.35,fins)
     wing.rotation.z=side*.27
   }
   orb('#ff5426',side*.53,.5,2.83,.3,.28,1.26,vapor)
   orb('#ffdf39',side*.53,.5,3.57,.22,.21,.99,vapor)
 }
 let bank=0,raised=false,lift=0,view='chase',hoodBlend=0,avg=0,quality=1,slow=0,fast=0
 function adapt(cost){if(!modern||!w.webgl)return;avg=avg?avg*.9+cost*.1:cost;slow=avg>25?slow+1:0;fast=avg<12?fast+1:0;if(slow>=15&&quality>.65){quality=Math.max(.65,quality-.15);w.setQuality(quality);slow=fast=0}else if(fast>=90&&quality<1){quality=Math.min(1,quality+.1);w.setQuality(quality);slow=fast=0}}
 function draw(p,others,reduced,intro=0){
   const startTime=performance.now(),t=reduced?0:p.f
   for(const actor of sceneryMotion){
     actor.g.visible=actor.z>p.z-18&&actor.z<p.z+83
     if(!actor.g.visible)continue
     const phase=actor.z*.037+t*.066
     if(actor.type==='spin')actor.pivot.rotation.z=phase
     else actor.g.position.y=actor.base+(actor.type==='hover'?.56:.18)*Math.sin(phase)
     if(actor.type==='hover')actor.g.rotation.y+=reduced?0:.022
   }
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
     m.visible=!reduced&&(p.wall||p.drift>=7||p.manualDrift>=5||p.boost>0||vapor.visible||p.burst>0)
     if(!m.visible)return
     const f=((t+i*5)%13)/13,side=i%2?1:-1
     m.position.set(side*(1+f*(1+random(i))),.29+f*random(i+1),1.4+f*3.7)
     m.scale.z=.22+f*.75
   })
   spray.forEach((m,i)=>{const active=p.speed>.7&&(wet||p.manualDrift>=4||p.drift>=6);m.visible=!!active&&!reduced;if(!m.visible)return;const f=((t+i*3)%17)/17,side=i%2?1:-1;m.position.set(side*(.91+f*.7),.12+f*.25,1.4+f*3.4);m.scale.set(.035+f*.07,.04+f*.06,.12+f*.15)})
   if(!w.webgl)for(const part of parts)part.g.visible=part.z>p.z-17&&part.z<p.z+85
   for(const [id,{g,chassis,fire,wheels,shade,radius,guard,head,antenna}] of cars){
     const mine=id===me,r=mine?p:others.get(id)
     g.visible=!!r&&(mine||r.z>p.z-3&&r.z<p.z+72&&(p.z<12||!(Math.abs(r.x-p.x)<1.85&&Math.abs(r.z-p.z)<3.85)))
     if(!g.visible)continue
     if(guard)guard.visible=r.effect==='shield'
     const slot=slots.get(id),align=slot?Math.max(0,1-p.z/Math.max(30,racers.length*3)):0
     const pt=pose(c,r.z+(slot?.z||0)*align,r.x+((slot?.x||0)-r.x)*align)
     g.position.set(pt.x,0,pt.z)
     if(head&&!reduced){
       head.rotation.y=-(r.dx||0)*.95
       head.rotation.z=-(r.dx||0)*.42
       head.position.y=1.96+.027*Math.cos(r.z*1.3)
     }
     if(antenna){
       antenna.rotation.x=reduced?0:Math.sin(r.z*.74)*.11+(r.boost?.24:0)
       antenna.rotation.z=reduced?0:-(r.dx||0)*.6
     }
     const drift=r.drift>=7
     g.rotation.y=-pt.angle-(r.yaw??(r.dx||0)*.5)
     chassis.position.y=r.y
     chassis.rotation.x=r.air&&r.y>0?(r.air-14)*.017:0
     chassis.rotation.z=reduced?0:-(r.dx||0)*.31; if(modern&&!reduced)chassis.position.y+=Math.min(.035,Math.max(0,r.speed)*.014)*(1+Math.sin(r.z*1.7))
     shade.scale.setScalar(1-r.y*.13)
     if(!reduced)for(const wheel of wheels){wheel.rotation.x=-r.z/radius;wheel.rotation.y=modern&&wheels.indexOf(wheel)%2===0?Math.max(-.3,Math.min(.3,-(r.dx||0)*.6)):0}
     for(const f of fire){
       f.visible=!!r.boost||r.effect==='comet'
       if(f.visible)f.scale.z=.58+.17*Math.cos(r.f)
     }
   }
   lift=reduced?Number(raised):lift+(Number(raised)-lift)*.18
   const hood=view==='hood'&&intro<=0;hoodBlend=reduced?Number(hood):hoodBlend+(Number(hood)-hoodBlend)*.24
   const zoom=(p.boost||vapor.visible)&&!reduced ? .79 : 0,back=(canvas.clientWidth<canvas.clientHeight?8.95:9.45)+zoom+lift*2.25
   const from=pose(c,p.z-back,p.x*.76),aim=pose(c,p.z+11,p.x*.52)
   const cockpit=pose(c,p.z+.65,p.x),hoodAim=pose(c,p.z+22,p.x*.64)
   const lerp=(a,b)=>a+(b-a)*hoodBlend
   camera.position.set(lerp(from.x,cockpit.x),lerp(4.67+zoom+p.y*.47+lift*3.35,1.75+p.y),lerp(from.z,cockpit.z))
   camera.lookAt(lerp(aim.x,hoodAim.x),lerp(.87+p.y*.34,1.85+p.y*.2),lerp(aim.z,hoodAim.z))
   local.visible=true
   if(intro>0&&!reduced){
     const a=intro*intro*(3-2*intro)
     camera.position.set(from.x+a*6.7,4.67+lift*3.35+a*6.2,from.z+a*10)
     camera.lookAt(0,1,-11-a*Math.min(9,racers.length/2))
   }
   // A gentle bank follows steering without changing the lane simulation.
   if(!reduced){
     bank+=(-Math.max(-1,Math.min(1,(p.dx||0)*4))*.042-bank)*.18
     camera.rotateZ(bank)
   }
   const sunPos=pose(c,p.z+56,15)
   sun.position.set(sunPos.x,10,sunPos.z);sun.lookAt(camera.position)
   sun.rotateX(Math.PI/2)
   if(!reduced){
     const target=Math.max(52,Math.min(74,48/camera.aspect))+zoom*8
     camera.fov+=(target-camera.fov)*.15
     camera.updateProjectionMatrix()
   }
   w.draw();adapt(performance.now()-startTime)
 }
 return {draw,setElevated(value){raised=value;view=value?'high':'chase'},setView(value){if(['chase','high','hood'].includes(value)){view=value;raised=value==='high'}},webgl:w.webgl,destroy(){for(const car of cars.values())car.dispose?.();w.destroy()}}
}
