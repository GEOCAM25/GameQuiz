import {modernHazard,RACE_RULES} from './race-modern.mjs'
import {SALTO_MESHES} from './salto-obstacle-models.mjs'
import {studioMaterial} from './studio.mjs'
import {createAvatarFactory} from './avatar-model.mjs'
import {stage} from './world.mjs'
import {moving} from './race.mjs'

const clampRace=(x,a,b)=>Math.max(a,Math.min(b,x));
export function course(canvas,level,players,me){
 const w=stage(canvas,level.sky),{camera,scene,box,orb,disc,group,shape,fixed}=w
 const {length,floor,side,accent}=level,anim=[],modern=level.rules===RACE_RULES,customAssets=new Map(),customMaterials=new Map(),occluders=[];
 const low=!w.webgl||players.length>14||Number(globalThis.navigator?.deviceMemory||8)<=4;
 if(modern&&low)w.setQuality(.76);
 function sculpt(name,color,x,y,z,sx,sy,sz,parent=fixed){const lod=low?'low':'high',key=name+':'+lod;let g=customAssets.get(key);if(!g){const d=SALTO_MESHES[name][lod];g=new w.T.BufferGeometry();g.setAttribute('position',new w.T.Float32BufferAttribute(d.position,3));g.setAttribute('normal',new w.T.Float32BufferAttribute(d.normal,3));g.setIndex(d.index);g.computeBoundingSphere();customAssets.set(key,g)}let m=customMaterials.get(color);if(!m){m=studioMaterial(w.T,{color,roughness:.38});customMaterials.set(color,m)}const mesh=new w.T.Mesh(g,m);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh}
 const hazard=(kind,z,f,x=0)=>modern?modernHazard(kind,z,f,x,level):moving(kind,z,f)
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
 canvas.style.background=`radial-gradient(circle at 80% 10%, ${cream} 0 4%, transparent 6%),linear-gradient(${level.sky}40, ${skyGrad}b8 65%,${soft}),url(arcade/media/world-${themed===4?'cosmos':'islands'}.webp) center 30%/cover`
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
   const parent=modern?group():fixed;if(modern)occluders.push({z,object:parent,margin:1.6});
   const y=finish?6:5.7
   for(let i of [-1,1]){
     box(side,i*6.55,2.7,-z,.82,5.5,1.2,parent)
     box(col,i*6.55,2.7,-z+ .65,.47,5.1,.14,parent)
     box(cream,i*6.55,.45,-z,1.2,.8,1.6,parent)
     orb(hot,i*6.55,y,-z,.62,.62,.62,parent)
     for(let j=0;j<4;j++)box(j%2?cream:col,i*6.55,1.15+j*1.05,-z+.73,.83,.15,.16,parent)
   }
   box(base,0,y,-z,13.2,.55,1.1,parent)
   box(col,0,y+.33,-z,12.4,.23,.65,parent)
   for(let j=-5;j<=5;j++)box(j%2?cream:hot,j*1.03,y,-z+.57,.85,.2,.06,parent)
   orb(accent,0,y+.62,-z,.64,.44,.52,parent)
 }
 arch(3,contrast)
 // Checkpoint rails and markings are decorative: match the real respawn lines.
 for(const cp of (modern?level.checkpoints:level.obstacles.map(([,z])=>z-7))){
   if(cp>5&&dry(cp)){
     for(let i of [-1,1]){
       box(cream,i*5.3,.026,-cp,.52,.035,.7)
       box(contrast,i*5.3,.051,-cp,.34,.026,.45);if(modern){disc('#f6eee0',i*5.7,.63,-cp,.065,1.2,.065);box('#99ffd8',i*5.45,1.11,-cp,.48,.27,.1)}
     }
   }
 }
 for(const [type,z,x] of level.obstacles){
   if(type!=='pad'&&dry(z-2.6)){for(const i of [-1,1]){box('#302b55',i*4.9,.028,-z+2.6,1.1,.04,.55);box(accent,i*4.9,.054,-z+2.6,.6,.024,.37)}}
   if(type==='gate'){
     const parent=modern?group():fixed;if(modern)occluders.push({z,object:parent,margin:1.15});
     for(const i of [-1,1]){
       const half=modern?level.tuning.gate+.3:1.83,l=x+i*half,r=i*6,d=Math.abs(r-l),cx=(r+l)/2
       box('#ed465f',cx,1.35,-z,d,2.7,1,parent)
       box('#ff9884',cx,2.65,-z,d,.2,1.08,parent)
       box('white',cx,1.25,-z+.52,d,.45,.03,parent)
     }
     box('#36faac',x,.045,-z,modern?(level.tuning.gate+.3)*2:3.6,.08,1.1)
     guide(z-1.6,x,'#e8ffbb');guide(z-3.1,x,'#9effc5')
   }
   if(type==='pad'){
     box('#00c896',x,.06,-z,3.4,.12,3)
     for(let j=-1;j<=1;j++)for(let i of [-1,1])box('#fff553',x+i*.58,.15,-z+j,1.36,.06,.32).rotation.y=-i*.43
   }
   if(type==='bar'||type==='spin'){
     const pole=type==='spin'?group(0,.7,-z):group(0,.48,-z,modern?scene:fixed);if(modern)occluders.push({z,object:pole,margin:type==='spin'?6.4:1.2})
     if(type==='spin'){
       for(let j=0;j<12;j++){const a=j*Math.PI/6;const mx=Math.cos(a)*4.9,mz=Math.sin(a)*4.9;if(dry(z-mz))box(j%2?'#ffdb73':'#f5ede3',mx,.033,-z+mz,.44,.04,.13).rotation.y=-a}
       disc('#462873',0,.42,0,.47,.95,.47,pole)
       orb('#ffb62e',0,.95,0,.48,.28,.48,pole)
       anim.push(f=>pole.rotation.y=hazard('spin',z,f))
     }
     for(let j=-5;j<=5;j++)disc(j%2?'#ff3155':'#fff2e6',j,0,0,.36,1.01,.36,pole).rotation.z=Math.PI/2
     for(let i of [-1,1])orb('#e73860',i*5.55,0,0,.48,.48,.48,pole)
   }
   if(modern&&type==='gateMove'){
     const g=group(0,0,-z),walls=[-1,1].map(i=>({i,body:box('#ed4b76',0,1.4,0,1,2.8,1,g),lip:box('#ffca75',0,2.76,0,1,.2,1.1,g),stripe:box('#fff2e7',0,1.3,.52,1,.38,.05,g)})),lane=box('#91ffbb',0,.05,0,(level.tuning.gate+.3)*2,.08,1.15,g);occluders.push({z,object:g,margin:1.3})
     const update=f=>{const cx=hazard('gateMove',z,f,x),h=level.tuning.gate+.3;lane.position.x=cx;for(const wall of walls){const edge=wall.i*6,l=cx+wall.i*h,width=Math.max(.07,Math.abs(edge-l)),at=(edge+l)/2;for(const m of [wall.body,wall.lip,wall.stripe]){m.position.x=at;m.scale.x=width}}}
     update(0);anim.push(update)
     for(const i of [-1,1]){box('#573d79',i*6.27,1.6,-z,.44,3.1,.64);orb('#ffd066',i*6.27,3.35,-z,.28,.28,.28)}
     box('#fff1d2',0,3.45,0,12.5,.18,.48,g)
   }
   if(modern&&type==='double'){
     for(const d of [0,2.15]){const pole=group(0,.44,-z-d);occluders.push({z:z+d,object:pole,margin:1.2});for(let j=-5;j<=5;j++)disc(j%2?'#ff935b':'#fff1df',j,0,0,.32,1.01,.32,pole).rotation.z=Math.PI/2;for(const i of [-1,1]){orb('#e94a72',i*5.55,0,0,.46,.46,.46,pole);box('#87569b',i*5.85,.28,0,.54,.56,.75,pole)}}
     box('#ffd76c',0,.035,-z+1.6,11.8,.04,.33)
   }
   if(modern&&type==='spring'){
     sculpt('pad','#20c99a',x,.13,-z,3.45,.25,2.9);sculpt('pad','#ffe099',x,.265,-z,2.9,.13,2.35)
     for(let j=-1;j<=1;j++)for(const i of [-1,1])box('#168f7d',x+i*.5,.36,-z+j*.61,1.46,.035,.23).rotation.y=-i*.48
     const pulse=disc('#faffb1',x,.10,-z,1.78,.025,1.45,scene);anim.push(f=>{const a=1+.04*Math.sin(f*.14+z);pulse.scale.x=1.78*a;pulse.scale.z=1.45*a})
   }
   if(modern&&type==='pendulum'){
     const g=group(0,0,-z),pivot=3.65,bodyY=1.31;occluders.push({z,object:g,margin:1.6})
     for(const i of [-1,1]){box('#66498a',i*6.29,1.9,0,.5,3.8,.74,g);box('#e9c6f9',i*6.29,.22,0,1.2,.42,1.1,g)}
     box('#eec56b',0,pivot,0,12.9,.23,.52,g)
     const ball=group(0,bodyY,0,g);sculpt('bumper','#f24e78',0,0,0,.92,.92,.92,ball);sculpt('belt','#fff1de',0,0,0,.94,.94,.94,ball)
     orb('#ffc64f',0,.86,0,.17,.17,.17,ball)
     const arm=box('#f2dfc9',0,2.48,0,.13,pivot-bodyY,.14,g)
     anim.push(f=>{const cx=hazard('pendulum',z,f);ball.position.x=cx;ball.rotation.z=cx*.28;arm.position.x=cx/2;arm.scale.y=Math.hypot(cx,pivot-bodyY);arm.rotation.z=Math.atan2(cx,pivot-bodyY)})
     box('#a94d92',0,.045,-z,11.6,.04,1.5)
   }
   if(modern&&type==='wind'){
     box('#47c7db',0,.042,-z,11.7,.04,7.2)
     const fan=group((x>0?-1:1)*6.95,.93,-z),rotor=group(0,0,0,fan)
     disc('#42466d',0,0,0,.9,.28,.9,fan).rotation.x=Math.PI/2
     for(let j=0;j<4;j++){const vane=group(0,0,.22,rotor);vane.rotation.z=j*Math.PI/2;sculpt('blade','#bdf7ee',.48,0,0,.95,.46,.16,vane)}
     orb('#ffdb76',0,0,.35,.19,.19,.19,rotor)
     anim.push(f=>rotor.rotation.z=f*.14*x)
     for(let row=-2;row<=2;row++)for(let col=-1;col<=1;col++){const cx=col*3.3,zz=-z+row*1.28;for(const sign of [-1,1])box('#eafaf9',cx+x*.16,.068,zz+sign*.22,1.1,.035,.17).rotation.y=sign*x*.62}
   }
   if(type==='slide'){
     box('#794687',0,.04,-z,11,.08,1.6)
     const block=group(0,0,-z);if(modern)occluders.push({z,object:block,margin:1.6})
     box('#ff395e',0,1.48,0,2.45,2.92,1.6,block)
     for(const i of [-1,1])box('white',0,1.5,.84,1.75,.34,.05,block).rotation.z=i*.78
     box('#ffbe4f',0,3,0,2.6,.23,1.82,block)
     anim.push(f=>block.position.x=hazard('slide',z,f))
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
   const landmark=modern?group():fixed;if(modern)occluders.push({z,object:landmark,margin:1.45});
   if(themed===0){
     for(let i of [-1,1]){
       disc(cream,i*7.1,3,-z,.14,6.4,.14)
       orb(hot,i*7.1,6.25,-z,.39,.39,.39)
     }
     box(cream,0,6.16,-z,14.2,.12,.14,landmark)
     for(let i=-6;i<=6;i++)shape('cone',i%2?hot:accent,i*1.06,5.91,-z,.38,.56,.075,landmark).rotation.z=Math.PI
   }else if(themed===1){
     for(let j=0;j<=12;j++){
       const a=Math.PI*j/12
       orb(j%3===0?cream:j%3===1?contrast:hot,7.3*Math.cos(a),4.5+2.2*Math.sin(a),-z,.78,.7,.58,landmark)
     }
     for(let i of [-1,1])shape('rock',base,i*7.25,2,-z,1,3.2,1.2)
   }else if(themed===2){
     arch(z,hot)
     for(let j=-4;j<=4;j++){
       const sweet=group(j*1.22,6.35,-z,landmark)
       orb(j%2?cream:hot,0,0,0,.42,.36,.3,sweet)
       for(let i of [-1,1])shape('cone',i>0?accent:contrast,i*.51,0,0,.29,.5,.25,sweet).rotation.z=i*Math.PI/2
     }
   }else if(themed===3){
     for(let i of [-1,1])for(let j=0;j<3;j++)shape('rock',j%2?soft:side,i*(7.25-.18*j),1.1+j*1.75,-z,1.22,1.48,1.4)
     for(let j=-5;j<=5;j++)shape('rock',j%2?soft:side,j*1.22,6.1+Math.cos(j*.29)*.76,-z,.96,.86,1.37,landmark).rotation.z=j*.09
   }else{
     arch(z,contrast)
     for(let i of [-1,1]){
       box(hot,i*6.9,2.8,-z-.6,.24,5.4,.3)
       box(accent,i*6.2,5.42,-z,.75,.23,.9)
     }
     for(let j=-4;j<=4;j++){
       const m=box(j%2?hot:contrast,j*1.25,6.2,-z+.45,1,.16,.1,landmark);m.rotation.z=j%2?.25:-.25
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
 // Reuse the exact wardrobe avatar selected in the room or personal profile.
 const avatarFactory=createAvatarFactory(w.T,{lod:'low',merge:w.webgl});
 function robot(p,hero){
   const a=avatarFactory.build(p.look,{lod:hero?'high':'low'});scene.add(a.root);
   const shade=disc(side,0,.04,0,.48,.024,.39,a.root);
   const marker=hero?shape('cone','#fff040',0,2.48,0,.19,.34,.19,a.root):null;if(marker)marker.rotation.z=Math.PI;
   return {...a,shade,marker};
 }
 const actors=new Map(players.map(p=>[p.id,robot(p,p.id===me)]))
 let raised=false,lift=0,closeView=false,near=0
 function draw(run,others,reduce,starting=false,spectator=false,intro=0){
   for(const move of anim)move(run.f);for(const o of occluders)o.object.visible=run.z<=o.z+o.margin||run.z>o.z+14
   for(const [id,a] of actors){
     const p=id===me?(spectator?null:run):others.get(id)
     a.root.visible=!!p&&Math.abs(p.z-run.z)<48&&(starting||spectator||id===me||Math.abs(p.x-run.x)>.85||p.z-run.z>1.2||p.z-run.z< -3.5)
     if(!a.root.visible)continue
     const swing=p.y>0?.84:p.finish?0:Math.sin(p.f*.54)
     a.root.position.set(p.x,0,-p.z);if(a.marker)a.marker.position.y=2.48+Math.max(0,p.y)
     const air=Math.max(0,Math.min(1,p.y))
     a.body.position.y=p.y+(reduce?0:.10*Math.abs(swing)*(1-air)-(modern&&p.land?p.land*.018:0))
     a.body.rotation.x=p.finish||reduce?0:modern&&p.fall?-.45-p.fall*.018:-.16+air*.13+(modern&&p.land?p.land*.025:0)
     a.body.rotation.z=reduce?0:swing*.065*(1-air)+(modern?clampRace(p.vx||0,-.4,.4)*-.7+(p.fall ? .16 : 0):0)
     a.head.rotation.x=reduce?0:-.09*Math.abs(swing)+air*.14
     a.shade.scale.set(.48-air*.13,.024,.39-air*.1)
     a.body.rotation.y=p.finish?0:Math.PI
     a.shade.visible=p.y>=0;if(modern&&p.grace&&!reduce)a.shade.visible=p.y>=0&&p.f%6<4
     a.feet.forEach((leg,i)=>leg.rotation.x=(i?1:-1)*swing*.79);a.arms.forEach((arm,i)=>{arm.rotation.x=(i?-1:1)*swing*.56;arm.rotation.z=air*(i?1:-1)*1.06})
   }
   lift=reduce?Number(raised):lift+(Number(raised)-lift)*.18
   near=reduce?Number(closeView):near+(Number(closeView)-near)*.18;const portrait=modern?clampRace((.86-canvas.clientWidth/Math.max(1,canvas.clientHeight))/.36,0,1):0,glide=starting&&!reduce?intro:0,x=run.x*(.83-.38*portrait)+glide*4
   if(modern){const fov=59+17*portrait;if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}}
   camera.position.set(x,6.05+portrait*2.35+glide*3.5+lift*3.8-near*1.25+(reduce?0:Math.max(0,run.y*(modern ? .65 : .26))),(8.4+portrait*3.25+glide*7+lift*2.3-near*2.05)-run.z)
   camera.lookAt(x-glide*4,modern?1.15+Math.max(0,run.y*.48):.92,-run.z-(modern?5.5:6))
   w.draw()
 }
 return {draw,setElevated(value){raised=value;closeView=false},setRaceView(value){raised=value==='high';closeView=value==='close'},destroy(){avatarFactory.dispose();w.destroy();for(const g of customAssets.values())g.dispose();for(const m of customMaterials.values())m.dispose()},webgl:w.webgl}
}
