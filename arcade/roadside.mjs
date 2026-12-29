// All landmarks are built in the local road frame. Local +Z faces arriving cars.
export function district(w,theme,g,i,side){
 const {box,disc,orb,shape,group}=w
 const noise=n=>.5+.5*Math.sin((i+18)*73.31+n*11.56+side*54.3)
 const h=noise(0),s=side,night=theme==='city',sand='#ffdb90'
 function lamp(x,z){
   box('#344b66',x,3.5,z,.14,7,.14,g)
   box('#344b66',x-s*.84,7,z,1.82,.14,.22,g)
   box(night?'#68f3ff':'#fff4bb',x-s*1.5,6.88,z,1,.15,.42,g)
   box('#617787',x,.44,z,.38,.91,.38,g)
 }
 function pine(x,z,t){
   box('#664436',x,t*.23,z,.46,t*.57,.48,g)
   for(let j=0;j<3;j++)shape('cone',['#144638','#197359','#33986a'][j],x,t*(.4+j*.24),z,t*(.33-j*.054),t*.57,t*(.33-j*.054),g)
 }
 if(night||theme==='boulevard'){
   const x=side*17,y=8+Math.floor(h*8)*3
   box('#8896b2',s*10,-.17,0,6,.35,16.2,g)
   if(i%5===3){
     box('#303855',s*19,-.06,0,24,.26,14,g)
     for(let t=-4;t<=4;t++)box('#eee8c6',s*10,.085,t*1.4,2.9,.025,.67,g)
     box('#f8d847',s*21,.09,0,17,.035,.14,g)
     box('#344468',s*9,1.85,6,.15,4,.15,g)
     box('#17172f',s*9,4,6,.75,1.85,.48,g)
     for(let j=0;j<3;j++)orb(['#fe4654','#ffb122','#3df6ad'][j],s*9,4.6-j*.56,6.26,.19,.19,.07,g)
     return
   }
   const tone=['#384367','#172540','#363354'][Math.abs(i)%3]
   box(tone,x,y/2,0,9,y,13,g)
   box('#18263d',x,y+.5,0,6,1,9,g)
   box('#2a3654',x,y+1.3,0,2.8,.82,3,g)
   const stripe=h<.4?'#43eff4':'#ff729c'
   for(let k=0;k<3;k++){
     box('#587091',x+s*4*(k-1),y/2,6.53,.22,y,.18,g)
     box('#1a2a41',x-s*4.55,2,(k-1)*4,.16,4,3.7,g)
   }
   for(let j=5;j<y;j+=3){
     const lit=noise(j)>.35?'#ffe697':'#7192d7'
     box(lit,x,j,6.55,7.4,.76,.13,g)
     for(let k=0;k<3;k++)box(noise(j+k)>.56?lit:'#51648e',x-s*4.54,j,(k-1)*4,.1,.76,3.15,g)
   }
   for(const k of [3.8,y])box(stripe,x,k,0,9.5,.24,13.6,g)
   box('#25375a',s*33,10+h*19,0,14,24+h*38,15,g)
   if(i%2===0)lamp(s*8.75,-4)
   else {
     box('#414264',s*10,.25,1,1.8,.55,1.8,g)
     box('#654535',s*10,1.7,1,.32,3,.32,g)
     shape('rock','#27b99e',s*10,3.64,1,1.45,2.05,1.45,g)
   }
 }else if(theme==='forest'||theme==='mountain'){
   box('#44774c',s*16,-.69,0,19,1.2,21,g)
   for(let n=0;n<4;n++){
     const t=5+noise(n+1)*8
     pine(s*(12+(n%2)*5+h*2),n*4-7,t)
   }
   shape('rock','#548676',s*31,-2,0,11,7+h*14,15,g)
   shape('rock','#768480',s*10,.15,3,1+h,h+.5,1.7,g)
   if(i%4===0){
     box('#a86534',s*10,1.15,0,.22,2.45,.2,g)
     box('#ffb623',s*10,2.1,0,1.35,1.35,.17,g).rotation.z=Math.PI/4
     shape('cone','#1a4d40',s*10,2.2,.12,.43,.96,.12,g)
   }
 }else if(theme==='highway'){
   lamp(s*8.3,0)
   box('#39445c',s*15,-.46,0,13,.67,20,g)
   for(let k=0;k<2;k++)box('#ffffed',s*15,-.11,8*k-4,.13,.04,3.9,g)
   box('#8596a2',s*21,.12,0,.36,1.2,20,g)
   if(i%3===0){
     const x=s*(h<.5?12:18),truck=i%2===0
     box(truck?'#e9edef':'#ff533c',x,.82,0,2.15,1.1,4,g)
     box('#254161',x,1.52,0,1.9,.59,2.32,g)
     if(truck)box('#fd943a',x,1.73,-2,2.4,2.4,3.8,g)
     for(const d of [-1,1])box('#fff4a0',x+d*.75,.81,2.03,.48,.28,.1,g)
   }
   if(i%8===1){
     box('#bcc5ce',s*11,4,0,1.7,8,3.2,g)
     box('#727f9a',s*11,7.24,0,8,1,3.4,g)
     if(s===1){
       box('#c2cacf',0,8,0,60,.97,8,g)
       for(const d of [-1,1])box('#405671',0,8.88,d*3.88,60,.8,.29,g)
     }
   }else if(i%8===5){
     box('#c7dce1',s*8,3.35,0,.28,6.7,.28,g)
     box('#295e6a',s*4,6.3,0,8.1,2.05,.29,g)
     for(let j=0;j<3;j++)box('#d0f8f6',s*4,6.95-j*.34,.16,4-j,.12,.05,g)
     for(const d of [-1,1])box('#fff',s*4+d*.26,5.69,.17,.72,.14,.05,g).rotation.z=.64*d
   }
   shape('rock','#759683',s*38,-5,0,12,9+h*10,16,g)
 }else if(theme==='beach'){
   box(s<0?sand:'#ffd48a',s*12,-.53,0,9,1,19,g)
   box('#25c0ce',s*27,-.88,0,23,1.05,21,g)
   for(let j=0;j<3;j++)box(j?'#83f9ef':'#f0ffff',s*(16+j*4),-.31,noise(j)*9-4,.35,.12,4+noise(j)*8,g)
   if(i%3===1){
     const pole=group(s*10.8,0,0,g)
     disc('#9e6847',0,1,0,.08,3,.08,pole)
     shape('cone',i%2?'#ff5a57':'#ffc738',0,2.53,0,1.9,.89,1.9,pole)
     disc('#fffae0',0,2.12,0,1.9,.1,1.9,pole)
     box('#fff4cc',0,.04,1,1.35,.08,2.4,pole)
   }
 }
}
