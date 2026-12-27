import {stage} from './world.mjs'
import {moving} from './race.mjs'

export function course(canvas,level,players,me){
 const w=stage(canvas,level.sky),{camera,scene,box,orb,disc,group,shape,fixed}=w
 const {length,floor,side,accent}=level,anim=[]
 // The five courses share gameplay, not scenery. The side worlds are
 // deliberately outside the collision corridor, so they never hide a safe lane.
 const themed=level.name.includes('Puerto')?0:level.name.includes('menta')?1:level.name.includes('dulce')?2:level.name.includes('Molino')?3:4
 const palettes=[
   ['#269fdf','#ffe4a8','#17b8b0','#ff6f62','#fff9e8'],
   ['#1ab7ab','#d7f9c4','#2c8d63','#ffbd5a','#e9fffd'],
   ['#d866ba','#ffe2f4','#9661d2','#ffc562','#fff1c9'],
   ['#f29e45','#ffe4b2','#b9594e','#61ddcf','#fff4d5'],
   ['#5142ac','#e0d2ff','#18d8d8','#f85eb9','#f4eaff']
 ]
 const [base,soft,contrast,hot,cream]=palettes[themed]
 const skyGrad=['#aee8ff','#b9ffee','#ffd6ed','#ffe3bb','#a9a2fa'][themed]
 canvas.style.background=`radial-gradient(circle at 80% 10%, ${cream} 0 4%, transparent 6%),linear-gradient(${level.sky}, ${skyGrad} 65%,${soft})`
 const dry=z=>z>=-6&&z<=length+8&&!level.gaps.some(([a,b])=>z>a-.7&&z<b+.7)
 const edge=(z,color=accent)=>{box(color,0,.027,-z,11.7,.055,.24);for(let j=-2;j<=2;j++)box((j+2)%2?'#20284b':cream,j*2.28,.061,-z,2.22,.026,.12)}
 // Alternating platform paving, visible supports, high-contrast landing lips.
 let start=-6
 for(const [a,b] of [...level.gaps,[length+9,0]]){
   for(let j=start;j<a;j+=3){
     const len=Math.min(3,a-j),z=j+len/2
     box(side,0,-.74,-z,12,1,len)
     box(floor,0,-.13,-z,12,.26,len)
     // Concealed transverse stripe gives speed feedback.
     box(base,0,-.006,-z+len*.44,11.5,.013,.075)
     if(themed===4){for(let i of [-1,1])box(contrast,i*4,.011,-z,1.25,.018,.07)}
   }
   for(const i of [-1,1]){
     for(let j=start;j<a;j+=3){
       const size=Math.min(a-j,3),z=j+size/2
       box(cream,i*5.69,.012,-z,.13,.025,size)
       box(Math.floor((j-start)/3)%2?cream:accent,i*5.91,.055,-z,.25,.11,size)
       box(base,i*5.8,-.66,-z,.17,.33,size*.9)
     }
     for(let j=start+3;j<a-2;j+=9){
       box(contrast,i*6.12,-2,-j,1.1,3.4,1.2)
       box(soft,i*6.12,-.56,-j,1.16,.45,1.4)
     }
   }
   for(let j=start+4;j<a-2;j+=5)for(let i of [-1,1])box(cream,i*2,.018,-j,.07,.028,1.1)
   edge(start);edge(a)
   start=b
 }
 function guide(z,x=0,col=accent){
   if(!dry(z))return
   for(let i of [-1,1])box(col,x+i*.42,.028,-z,1.1,.035,.16).rotation.y=-i*.5
 }
 function arch(z,col=contrast,finish=false){
   const y=finish?6:5.7
   for(let i of [-1,1]){
     box(side,i*6.55,2.7,-z,.82,5.5,1.2)
     box(col,i*6.55,2.7,-z+ .65,.47,5.1,.14)
     box(cream,i*6.55,.45,-z,1.2,.8,1.6)
     orb(hot,i*6.55,y,-z,.62,.62,.62)
     for(let j=0;j<4;j++)box(j%2?cream:col,i*6.55,1.15+j*1.05,-z+.73,.83,.15,.16)
   }
   box(base,0,y,-z,13.2,.55,1.1)
   box(col,0,y+.33,-z,12.4,.23,.65)
   for(let j=-5;j<=5;j++)box(j%2?cream:hot,j*1.03,y,-z+.57,.85,.2,.06)
   orb(accent,0,y+.62,-z,.64,.44,.52)
 }
 arch(3,contrast)
 // Checkpoint rails and markings are decorative: match the real respawn lines.
 for(const [,z] of level.obstacles){
   const cp=z-7
   if(cp>5&&dry(cp)){
     for(let i of [-1,1]){
       box(cream,i*5.3,.026,-cp,.52,.035,.7)
       box(contrast,i*5.3,.051,-cp,.34,.026,.45)
     }
   }
 }
 for(const [type,z,x] of level.obstacles){
   if(type!=='pad'&&dry(z-2.6)){for(const i of [-1,1]){box('#302b55',i*4.9,.028,-z+2.6,1.1,.04,.55);box(accent,i*4.9,.054,-z+2.6,.6,.024,.37)}}
   if(type==='gate'){
     for(const i of [-1,1]){
       const l=x+i*1.83,r=i*6,d=Math.abs(r-l),cx=(r+l)/2
       box('#ed465f',cx,1.35,-z,d,2.7,1)
       box('#ff9884',cx,2.65,-z,d,.2,1.08)
       box('white',cx,1.25,-z+.52,d,.45,.03)
     }
     box('#36faac',x,.045,-z,3.6,.08,1.1)
     guide(z-1.6,x,'#e8ffbb');guide(z-3.1,x,'#9effc5')
   }
   if(type==='pad'){
     box('#00c896',x,.06,-z,3.4,.12,3)
     for(let j=-1;j<=1;j++)for(let i of [-1,1])box('#fff553',x+i*.58,.15,-z+j,1.36,.06,.32).rotation.y=-i*.43
   }
   if(type==='bar'||type==='spin'){
     const pole=type==='spin'?group(0,.7,-z):group(0,.48,-z,fixed)
     if(type==='spin'){
       for(let j=0;j<12;j++){const a=j*Math.PI/6;const mx=Math.cos(a)*4.9,mz=Math.sin(a)*4.9;if(dry(z-mz))box(j%2?'#ffdb73':'#f5ede3',mx,.033,-z+mz,.44,.04,.13).rotation.y=-a}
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
 // Two unmistakable high-clearance landmarks along each route.
 // They mark different sections without ever changing a physics collider.
 const landmarks=[.34,.68].map(t=>{
   const goal=length*t
   for(let d=0;d<18;d++)for(const x of d?[goal+d,goal-d]:[goal]){
     if(x>12&&x<length-12&&dry(x)&&!level.obstacles.some(([,z])=>Math.abs(x-z)<2.6))return x
   }
   return -1
 }).filter(z=>z>0)
 for(const z of landmarks){
   if(themed===0){
     for(let i of [-1,1]){
       disc(cream,i*7.1,3,-z,.14,6.4,.14)
       orb(hot,i*7.1,6.25,-z,.39,.39,.39)
     }
     box(cream,0,6.16,-z,14.2,.12,.14)
     for(let i=-6;i<=6;i++)shape('cone',i%2?hot:accent,i*1.06,5.91,-z,.38,.56,.075).rotation.z=Math.PI
   }else if(themed===1){
     for(let j=0;j<=12;j++){
       const a=Math.PI*j/12
       orb(j%3===0?cream:j%3===1?contrast:hot,7.3*Math.cos(a),4.5+2.2*Math.sin(a),-z,.78,.7,.58)
     }
     for(let i of [-1,1])shape('rock',base,i*7.25,2,-z,1,3.2,1.2)
   }else if(themed===2){
     arch(z,hot)
     for(let j=-4;j<=4;j++){
       const sweet=group(j*1.22,6.35,-z,fixed)
       orb(j%2?cream:hot,0,0,0,.42,.36,.3,sweet)
       for(let i of [-1,1])shape('cone',i>0?accent:contrast,i*.51,0,0,.29,.5,.25,sweet).rotation.z=i*Math.PI/2
     }
   }else if(themed===3){
     for(let i of [-1,1])for(let j=0;j<3;j++)shape('rock',j%2?soft:side,i*(7.25-.18*j),1.1+j*1.75,-z,1.22,1.48,1.4)
     for(let j=-5;j<=5;j++)shape('rock',j%2?soft:side,j*1.22,6.1+Math.cos(j*.29)*.76,-z,.96,.86,1.37).rotation.z=j*.09
   }else{
     arch(z,contrast)
     for(let i of [-1,1]){
       box(hot,i*6.9,2.8,-z-.6,.24,5.4,.3)
       box(accent,i*6.2,5.42,-z,.75,.23,.9)
     }
     for(let j=-4;j<=4;j++){
       const m=box(j%2?hot:contrast,j*1.25,6.2,-z+.45,1,.16,.1);m.rotation.z=j%2?.25:-.25
     }
   }
   if(dry(z))for(let i of [-1,1])box(soft,i*4.85,.026,-z,1.05,.035,1.05).rotation.y=Math.PI/4
 }
 // Theme-specific miniature worlds. All props keep a 1.5 m buffer
 // outside the edge; static ones are instanced by world.stage.
 function flag(x,z,col=hot){
   disc(cream,x,1.45,-z,.065,3,.065)
   box(col,x+.54,2.5,-z,1.05,.58,.08)
   box(accent,x+.48,2.5,-z+.05,.25,.35,.03)
   orb(cream,x,2.98,-z,.14,.14,.14)
 }
 function palm(x,z,h=3.8){
   disc('#a66d47',x,h*.47,-z,.26,h,.24)
   for(let i=0;i<5;i++){
     const a=i*Math.PI*2/5
     const m=orb('#44bb80',x+Math.cos(a)*1.14,h+.12,-z+Math.sin(a)*1.14,1.45,.25,.47)
     m.rotation.y=-a
   }
   orb('#ffd056',x,h-.24,-z,.45,.42,.45)
 }
 function hut(x,z,col=base){
   box(soft,x,.05,-z,3.1,.25,3)
   box(cream,x,1.22,-z,2.7,2.3,2.5)
   box(col,x,2.62,-z,3.1,.31,3)
   for(let j=0;j<5;j++)box(j%2?hot:cream,x+(j-2)*.56,2.78,-z, .53,.13,2.94)
   box(contrast,x,1.13,-z+1.27,.85,1.15,.07)
   box(col,x- .85,1.46,-z+1.28,.55,.63,.08)
 }
 function candy(x,z,col=hot){
   disc(cream,x,1.65,-z,.17,3.4,.17)
   const g=group(x,3.5,-z,fixed);disc(col,0,0,0,1.22,.35,1.22,g).rotation.x=Math.PI/2
   for(let j=0;j<5;j++){
     const a=j*Math.PI*2/5
     const m=box(cream,Math.cos(a)*.68,Math.sin(a)*.68,.2,.92,.23,.045,g);m.rotation.z=a+.5
   }
   orb(accent,0,0,.23,.25,.25,.09,g)
 }
 function mill(x,z){
   disc('#b96942',x,1.7,-z,1.12,3.5,1.12)
   shape('cone',hot,x,4.02,-z,1.52,1.4,1.52)
   box(cream,x,1.3,-z+1.05,.64,1.26,.14)
   const rotor=group(x,3.2,-z+1.38)
   for(let j=0;j<4;j++){
     const a=j*Math.PI/2
     const blade=group(0,0,0,rotor);blade.rotation.z=a
     box(soft,0,1.35,0,.36,2.65,.14,blade)
     box(contrast,.18,2,0,.47,1.12,.18,blade)
   }
   orb(hot,0,0,.13,.43,.43,.33,rotor)
   anim.push(f=>rotor.rotation.z=f*.026+z*.09)
 }
 function tower(x,z,h){
   box(base,x,h/2,-z,2.2,h,2.3)
   box(contrast,x,h*.5,-z+1.18,.14,h*.9,.05)
   for(let j=1;j<h;j+=1.4)box(j%2?hot:accent,x+.35,j,-z+1.19,.45,.19,.06)
   box(cream,x,h+.08,-z,2.25,.16,2.35)
   orb(hot,x,h+.37,-z,.48,.3,.48)
 }
 // Lower world is visible through holes and beside suspended platforms;
 // tiles are kept short to render cleanly through the software camera.
 for(let z=-6;z<length+18;z+=8){
   box(themed===0?'#72d8ef':themed===1?'#8de5ca':themed===2?'#ecb9e8':themed===3?'#f2bd79':'#6e64be',0,-10.4,-z,28,.4,7.95)
   if(themed===0||themed===4)for(let i of [-1,1])box(soft,i*8.5,-10.15,-z,3.4,.08,.18).rotation.y=.19
 }
 for(const i of [-1,1]){
   // Deep floating islands under landmarks, and distant pastel silhouettes.
   for(let k=0,z=1;z<length+24;z+=13,k++){
     const x=i*(10.2+(k%3)*.8),far=i*(19+(k%3)*3)
     if(themed===0){
       box('#679ab9',x,-2.8,-z,5.2,1.4,6.5)
       if(k%4===0){
         disc(cream,x,2.1,-z,1.35,4.4,1.35)
         for(let j=0;j<3;j++)disc(hot,x,.9+j*1.45,-z,1.37,.52,1.37)
         disc(contrast,x,4.65,-z,1.2,.82,1.2)
         shape('cone',hot,x,5.4,-z,1.5,1,1.5)
         orb('#fff09c',x,4.73,-z+1.1,.44,.36,.2)
       }else if(k%4===1)hut(x,z,hot)
       else if(k%4===2){palm(x,z,4);disc(hot,x+1.5,.55,-z-1.5,1.2,.18,1.2);disc(cream,x+1.5,.69,-z-1.5,.73,.06,.73)}
       else{
         box(base,x,-.75,-z,2.15,.46,4)
         disc(cream,x,1.18,-z,.11,3.7,.11)
         shape('cone',cream,x,1.2,-z,1.1,2.8,.13).rotation.z=-.34
       }
       orb(soft,far,-5,-z,4,1.6,5)
     }else if(themed===1){
       orb('#329e8d',x,-2.5,-z,3.4,1.4,3.8)
       if(k%3===0){palm(x,z,4.5);palm(x+1.7*i,z+2,3.2)}
       if(k%3===1){shape('rock','#47d6b6',x,1,-z,1.45,2.3,1.4);shape('rock',accent,x+1.35*i,1.1,-z+.8,1.05,1.7,1.05)}
       if(k%3===2){box('#32c5d9',x,-.8,-z,2,.6,2);box('#81faff',x,-3.3,-z+.94,1.8,4.8,.32);orb(cream,x,-5.2,-z+1,.91,.45,.68)}
       orb(cream,far,3+(k%2)*3,-z,3,1.5,3.5)
     }else if(themed===2){
       box('#bd68c6',x,-1.8,-z,4.2,2.4,4.8)
       if(k%3===0)candy(x,z,k%2?hot:accent)
       else if(k%3===1){
         orb(hot,x,.8,-z,1.25,1.2,1.15)
         for(let j of [-1,1])shape('cone',cream,x+j*1.5,.8,-z,.8,1.5,.8).rotation.z=j*Math.PI/2
         disc(contrast,x,.84,-z,1.27,.27,1.16)
       }else{box(contrast,x,1.17,-z,2.3,2.25,2.7);for(let j=0;j<3;j++)box(cream,x,1.3,-z+(j-1)*.76,2.35,.22,.26).rotation.z=.33}
       orb(soft,far,3+(k%3),-z,3.6,2.1,3.3)
     }else if(themed===3){
       shape('rock','#d56e4e',x,-2.6,-z,3.4,2.5,4.2)
       if(k%3!==1)mill(x,z)
       else{
         disc('#439f77',x,1.7,-z,.46,3.5,.45)
         for(let j of [-1,1]){box('#439f77',x+j*.59,1.45,-z,1.15,.38,.44);disc('#439f77',x+j*1.02,2.03,-z,.32,1.4,.32)}
       }
       shape('rock',k%2?'#f7b76b':'#e28c5a',far,-1,-z,5,6+(k%3)*2,6)
     }else{
       box('#393182',x,-1.65,-z,4.5,2.9,5.4)
       tower(x,z,3.4+(k%3)*1.55)
       tower(far,z+2,4.5+(k%4)*1.4)
       if(k%3===1){orb(accent,x+1.3*i,5.5,-z,.68,.68,.68);disc(soft,x+1.3*i,5.5,-z,1.26,.13,1.26).rotation.z=.35}
     }
     if(k%2===0&&dry(z))flag(i*7.25,z,k%4?contrast:hot)
     if(k%3===1&&dry(z)){
       // Little cheering mascots: heads, team scarves and arms. Kept at rail.
       for(let j=0;j<2;j++){
         const px=i*7.9,pz=z+j*1.18
         box(base,px,-.28,-pz,.83,.6,.93)
         orb(k%2?hot:contrast,px,.36,-pz,.26,.36,.25)
         orb(cream,px,.87,-pz,.44,.4,.42)
         for(let sign of [-1,1]){orb(k%2?hot:accent,px+sign*.37,.56,-pz,.15,.27,.15);orb('#20294f',px+sign*.11,.89,-pz+.36,.045,.055,.032)}
       }
     }
   }
 }
 arch(length,hot,true)
 for(let i=0;i<16;i++)for(let j=0;j<3;j++){
   const c=(i+j)%2?'#282654':'white'
   box(c,(i-7.5)*.75,4.63+j*.33,-length,.75,.33,.2)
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
 function draw(run,others,reduce,starting=false,spectator=false){
   for(const move of anim)move(run.f)
   for(const [id,a] of actors){
     const p=id===me?(spectator?null:run):others.get(id)
     a.root.visible=!!p&&Math.abs(p.z-run.z)<48&&(starting||spectator||id===me||Math.abs(p.x-run.x)>.85||p.z-run.z>1.2||p.z-run.z< -3.5)
     if(!a.root.visible)continue
     const swing=p.y>0?.84:p.finish?0:Math.sin(p.f*.54)
     a.root.position.set(p.x,0,-p.z)
     a.body.position.y=p.y+.08*Math.abs(swing)
     a.body.rotation.x=p.finish?0:-.12
     a.body.rotation.y=p.finish?Math.PI:0
     a.shade.visible=p.y>=0
     a.feet.forEach((leg,i)=>leg.rotation.x=(i?1:-1)*swing*.79)
   }
   const x=starting?0:run.x*.83
   camera.position.set(x,starting?8.6:6.05+(reduce?0:Math.max(0,run.y*.26)),(starting?12:8.4)-run.z)
   camera.lookAt(x,.92,-run.z-(starting?3:6))
   w.draw()
 }
 return {draw,destroy:w.destroy,webgl:w.webgl}
}
