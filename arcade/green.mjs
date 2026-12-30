import {golfMotionPoint,GOLF_TERRAINS,golfMovingBumpers} from './golf-modern.mjs'
import {GOLF_MODELS} from './golf-models.mjs'
import {studioMaterial} from './studio.mjs'
import {guideLight} from './studio.mjs'
import {stage} from './world.mjs'
import {simulateShot} from './golf.mjs'
import {golfView,configureGolfCamera,pickGolfAngle,orbitGolf,zoomGolf,selectGolfView,recenterGolf} from './golf-camera.mjs'

export function green(canvas,s){
 const w=stage(canvas,'#72d9fd',true),{T,scene,camera,box,disc,orb,group,shape,fixed}=w
 canvas.style.background='linear-gradient(#74d3ff1c,#e6ffff99),url(arcade/media/world-islands.webp) center 20%/cover'
 const low=new T.PerspectiveCamera(54,1,1,5200)
 const c=s.question.course,modern=c.rules===2,lowMemory=modern&&Number(globalThis.navigator?.deviceMemory||8)<=4,X=y=>y-210,Z=x=>400-x,geometries=[],materials=[];
 if(lowMemory)w.setQuality(.82);
 if(modern)canvas.style.background=c.world==='neon'?'radial-gradient(ellipse at top,#6056a0,#152742 70%)':c.world==='canyon'?'linear-gradient(#ffcf88,#ba7859)':'linear-gradient(#8de3f6,#bff6e0)';
 function model(name,x,y,z,scale=1,parent=scene){const g=group(x,y,z,parent);for(const part of GOLF_MODELS[name]||[]){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(part.position,3));geo.setAttribute('normal',new T.Float32BufferAttribute(part.normal,3));geo.setIndex(part.index);geo.computeBoundingSphere();const mat=studioMaterial(T,{color:part.color,roughness:.55});const mesh=new T.Mesh(geo,mat);g.add(mesh);geometries.push(geo);materials.push(mat)}g.scale.setScalar(scale);return g;}
 const oldPalette=[
   ['#61b95d','#6dbd63','#32b6cc','#e6ce97'],
   ['#76b956','#82c361','#43b3bd','#ddc291'],
   ['#4f9b69','#60ac73','#4bafbf','#b2c2a5'],
   ['#62b572','#71c37a','#42becd','#eee0af'],
   ['#62967c','#71a68a','#477f9c','#b6c2c8'],
   ['#71be69','#82c875','#2ea9bf','#e9d39c'],
   ['#619b53','#70ad60','#4db5b2','#c9c294'],
   ['#53ab60','#65b96a','#278fa9','#e0c78d']
 ][s.index%8]
 const palette=modern?({coast:['#67bb6b','#76c574','#37b8d3','#ecdbab'],canyon:['#9fa64f','#a9b65d','#c78a4b','#ebc78f'],neon:['#3a6d73','#40817d','#252b64','#7374b0']}[c.world]||oldPalette):oldPalette;
 // Small overlapping water tiles avoid a near-plane cut on the software renderer.
 for(let x=-1;x<=1;x++)for(let z=-2;z<=2;z++)box(palette[2],x*650,-63,z*500,651,5,501)
 box(modern&&c.world==='neon'?'#23334c':modern&&c.world==='canyon'?'#b86c43':'#845639',0,-40,0,448,53,824)
 box(modern&&c.world==='neon'?'#2c5361':modern&&c.world==='canyon'?'#b58c50':'#6bae50',0,-18,0,458,19,834)
 box(modern&&c.world==='neon'?'#265964':modern&&c.world==='canyon'?'#887b43':'#387849',0,-7,0,388,11,768)
 // Fine alternating mowing lines and a darker fringe; all decorative, no collider changes.
 for(let i=0;i<24;i++)box(palette[i%2],0,-1,-354.58+i*30.83,360,2,30.83)
 for(const side of [-1,1]){
   box('#448e4b',side*175,.15,0,8,.3,738)
   box('#448e4b',0,.15,side*365,350,.3,8)
 }
 if(modern)for(const [kind,x,y,a,b,dx=0,dy=0] of c.zones){
   const px=X(y+b/2),pz=Z(x+a/2),colors={rough:['#326841','#5a9b50'],sand:['#e2c28a','#f2d99b'],water:['#176c9d','#32cce4'],boost:['#6946ac','#ad8aff'],slope:['#835e3e','#cf9b54']}[kind];
   box(colors[0],px,.52,pz,b,.7,a);box(colors[1],px,.96,pz,b-6,.12,a-6);
   if(kind==='water')for(let j=0;j<Math.max(2,Math.floor(a/18));j++)box('#b0f1ee',px+((j%3)-1)*b*.22,1.1,pz-a/2+12+j*18,b*.35,.12,1.3);
   if(kind==='sand'||kind==='rough')for(let j=0;j<14;j++){const fx=(Math.sin(j*7.1)*.45),fz=(Math.cos(j*11.7)*.45);box(colors[0],px+b*fx,1.3,pz+a*fz,kind==='rough'?3:2,kind==='rough'?2.3:.5,kind==='rough'?5:2);}
   if(kind==='boost'||kind==='slope')for(let j=0;j<3;j++){const g=group(px+dy*(j-1)*15,1.35,pz-dx*(j-1)*15,fixed);g.rotation.y=-Math.atan2(dy,dx);box('#fff3a6',-4,0,0,4,.7,20,g).rotation.y=Math.PI/4;box('#fff3a6',4,0,0,4,.7,20,g).rotation.y=-Math.PI/4;}
 }
 if(modern)for(const [x,y,r] of c.bumpers){const px=X(y),pz=Z(x);disc('#222d45',px,1,pz,r+2,2,r+2);disc('#be5068',px,10,pz,r,18,r);disc('#f6d782',px,20,pz,r-3,3,r-3);disc('#9b2f58',px,23,pz,r*.46,4,r*.46);for(let k=0;k<8;k++)orb('#fff7d2',px+Math.cos(k*Math.PI/4)*r*.68,23,pz+Math.sin(k*Math.PI/4)*r*.68,3,2,3);}
 const moving=[];
 if(modern)for(const [x,y,r,tx,ty] of c.movers||[]){const px=X(y),pz=Z(x),track=group(px,.3,pz,fixed);box('#f7c979',0,.5,0,Math.abs(ty)*2+8,.5,Math.abs(tx)*2+8,track);const g=group(px,0,pz);disc('#f1b44b',0,6,0,r+2,12,r+2,g);disc('#b83458',0,16,0,r,15,r,g);orb('#fff5c9',0,24,0,r*.5,4,r*.5,g);moving.push(g);}
 const portals=[];
 if(modern)for(const pair of c.portals)for(const [i,[x,y]] of pair.entries()){const px=X(y),pz=Z(x),g=group(px,2,pz);disc('#171b55',0,0,0,19,2,19,g);disc(i?'#ed79d7':'#6ee8ff',0,2,0,17,2,17,g);disc('#222654',0,4,0,11,2,11,g);const ring=group(0,5,0,g);for(let k=0;k<8;k++)orb(i?'#ffb4ee':'#c8ffff',Math.cos(k*Math.PI/4)*15,0,Math.sin(k*Math.PI/4)*15,2.3,2.3,2.3,ring);portals.push(ring);}
 if(modern)for(let k=0;k<2;k++){const side=k?-1:1,px=side*270,pz=k?-405:406,key=c.world==='coast'?'lighthouse':c.world==='canyon'?'cactus':'crystal';
  if(w.webgl&&!lowMemory)model(key,px,-51,pz,37);
  else if(key==='lighthouse'){disc('#f5e5b9',px,20,pz,23,135,23);disc('#d54a59',px,59,pz,24,26,24);shape('cone','#d33e56',px,94,pz,34,38,34)}
  else if(key==='cactus'){disc('#4b9c53',px,12,pz,13,118,13);disc('#76b86b',px+24,13,pz,10,65,10);orb('#76b86b',px+24,46,pz,10,10,10)}
  else{shape('cone','#8ceef5',px,4,pz,30,110,30);shape('cone','#ce83e8',px-30,-6,pz+12,18,70,18)}
 }
 const seed=(i)=>((Math.sin(i*67.219+13.12)*18273.532)%1+1)%1
 for(let i=0;i<(w.webgl&&!lowMemory?310:100);i++){
   const x=seed(i+1)*340-170,z=seed(i+401)*716-358
   if(!modern||!c.zones.some(a=>400-z>=a[1]&&400-z<=a[1]+a[3]&&x+210>=a[2]&&x+210<=a[2]+a[4]))box(i%2?'#7bc76b':'#56aa56',x,.1,z,1.5,.2,3+seed(i+801)*5)
 }
 for(let i of [-1,1]){
   for(let j=0;j<10;j++){
     box('#9a593e',i*188,6,j*74-333,16,22,73.5)
     box('#ffcd85',i*188,17,j*74-333,16,4,73.5)
     box('#b8794e',i*188,4,j*74-296,17,18,2)
   }
   box('#9a593e',0,6,i*378,391,22,16)
   box('#ffcf84',0,17,i*378,391,4,16)
 }
 for(const [x,y,a,b] of c.walls){
   box('#248957',X(y+b/2)+4,1,Z(x+a/2)+6,b,1,a)
   box('#485188',X(y+b/2),16,Z(x+a/2),b,32,a)
   box('#d26943',X(y+b/2),34,Z(x+a/2),b,8,a)
   box('#ffb067',X(y+b/2),38,Z(x+a/2),b,2,a)
   for(let j=12;j<a;j+=24)box('#363f6c',X(y+b/2),15,Z(x+j),b+.4,.65,1)
   for(const i of [-1,1])box('#ffdf93',X(y+b/2)+i*(b/2-7),39,Z(x+a/2),9,3,a)
 }
 // Small islands, conifers, boulders and reflections around the shoreline.
 for(let i=0;i<34;i++){
   const sign=i%2?1:-1,x=sign*(i%4<2?214:260+(i%5)*16),z=-416+(i*133)%854
   box('#9cf5ec',x,-59,z,25+i%5*14,1,5)
   if(Math.abs(x)>230){
     if(modern&&c.world==='canyon'){shape('rock','#c67c4b',x,-45,z,53,27,56);shape('rock','#d39b68',x,-29,z,45,23,45)}
     else if(modern&&c.world==='neon'){orb('#464b8c',x,-55,z,50,13,54);orb('#364d72',x,-48,z,43,13,47)}
     else{orb(palette[3],x,-55,z,51,13,54);orb('#52a56a',x,-48,z,45,13,48)}
   }
   const y=Math.abs(x)>230?-38:-10
   if(i%4===0||i%3===0){
     if(modern&&c.world==='coast'){
      const palm=group(x,y,z,fixed);disc('#996545',0,24,0,4.2,50,4.2,palm);disc('#c7955e',0,45,0,5,5,5,palm);
      for(let j=0;j<7;j++){const leaf=group(0,50,0,palm);leaf.rotation.y=j*Math.PI*2/7;const a=orb(j%2?'#41964e':'#66ad59',0,0,13,5,2.5,21,leaf);a.rotation.x=.35;orb('#71bd61',0,-4,28,3.2,1.8,12,leaf)}
      for(let k=0;k<3;k++)orb('#b77d47',Math.sin(k*2.1)*4,45,Math.cos(k*2.1)*4,3,3,3,palm);
     }else if(modern&&c.world==='canyon'){
      const height=34+i%4*5;disc('#3c884e',x,y+height/2,z,6,height,6);orb('#4f9b57',x,y+height,z,6,7,6);
      for(const sign of [-1,1]){orb('#569954',x+sign*7,y+height*.52,z,10,4,4);disc('#569954',x+sign*14,y+height*.64,z,3.5,17,3.5);orb('#78b35b',x+sign*14,y+height*.8,z,3.5,4,3.5)}
     }else if(modern&&c.world==='neon'){
      const height=24+i%5*7;shape('cone',i%2?'#81d5ee':'#c386ed',x,y+height/2,z,11,height,11);shape('rock','#a5adf7',x+9,y+8,z+7,8,16,8);
     }else{disc('#96553e',x,y+17,z,5,36,5);for(let j=0;j<3;j++)shape('cone',['#1c684a','#348b50','#76bb4f'][j],x,y+37+j*14,z,25-j*4,41,25-j*4);disc('#337d51',x,y+.2,z,21,.6,18)}
   }else shape('rock',i%2?'#97b0bb':'#bfd9cb',x,y+5,z,11+i%9,13,14)
 }
 // Flower beds, lamps and water ripples are entirely outside the playable rails.
 for(let i=0;i<16;i++){
   const side=i%2?1:-1,z=-346+Math.floor(i/2)*96
   const x=side*216
   disc('#85673e',x,-7,z,9,4,13)
   for(let j=0;j<3;j++){
     const dx=(j-1)*4,dz=(j%2)*5-2
     disc('#377d49',x+dx,0,z+dz,1.1,9,1.1)
     orb(['#f1d05a','#f39883','#f0e6c6'][(i+j+s.index)%3],x+dx,5,z+dz,3,2,3)
   }
   if(i%4===0){
     disc('#49655b',x,-3,z+22,4,27,4)
     box('#ffe1a2',x,12,z+22,8,10,8)
     shape('cone','#53655d',x,20,z+22,7,7,7)
   }
 }
 for(let i=0;i<(w.webgl?54:22);i++){
   const side=i%2?1:-1,x=side*(300+seed(i+901)*170),z=seed(i+1201)*960-480
   box(i%2?'#8fdce0':'#66c7cf',x,-60,z,12+seed(i+1001)*24,.3,1.1)
 }
 const wind=group(-126,93,-453)
 if(!modern){
 disc('#5da967',-126,-45,-480,85,40,85);disc('#fff1da',-126,30,-480,32,117,32);shape('cone','#ec505b',-126,106,-480,47,52,47);
 for(let k=0;k<4;k++){const blade=group(0,0,0,wind);blade.rotation.z=k*Math.PI/2;box('#994c3d',0,32,0,5,66,3,blade);box('#fff5da',5,45,1,14,42,4,blade)}
 orb('#ffb52a',0,0,3,10,10,10,wind);
 }else if(c.world==='canyon'){
 for(let k=0;k<11;k++){const x=-780+k*155,z=-710-(k%3)*80,h=100+(k%4)*42;shape('rock',['#9b573c','#bc754b','#d28c55'][k%3],x,h/2-55,z,145,h,112);box('#e4be86',x,h*.64-44,z,95,4,65)}
 }else if(c.world==='neon'){
 for(let k=0;k<18;k++){const x=(k%2?1:-1)*(260+(k%5)*65),z=-540+k*68,h=25+k%4*20;shape('cone',['#70d8ea','#cb85f4','#7794ee'][k%3],x,h/2-35,z,15,h,15);orb('#d1f4ff',x,h-32,z,2.8,2.8,2.8)}
 }else{
 for(let k=0;k<7;k++){const x=-690+k*230,z=-850-(k%2)*90;orb('#75b6a5',x,-44,z,100,55,75);orb('#82c7ad',x,-10,z,60,42,49)}
 }
 // Marker on the ground keeps obstacles legible against the moving camera.
 const hx=X(c.hole[1]),hz=Z(c.hole[0])
 disc('#82cb6b',hx,.3,hz,34,.5,34);disc('#a5df87',hx,.7,hz,26,.5,26)
 disc('#fffbea',hx,1,hz,16,2,16);disc('#153450',hx,2,hz,14,2,14)
 disc('#071d31',hx,3.1,hz,11,.3,11)
 for(let i=0;i<7;i++)disc(i%2?'#ef373e':'white',hx,i*11+7,hz,1.9,11,1.9)
 const flag=group(hx,73,hz)
 box(modern&&c.world==='neon'?'#ff91da':modern&&c.world==='canyon'?'#f27f36':'#ff374e',18,-8,0,37,22,3,flag);box('white',17,-8,2,6,11,1,flag)
 disc('#96e48d',X(c.start[1]),.4,Z(c.start[0]),23,.7,23)
 const ballGeometry=new T.SphereGeometry(1,w.webgl?32:16,w.webgl?20:12)
 const balls=s.players.map((p,i)=>{
   const me=p.id===s.me,g=group(),r=me?9:7
   disc('#26844f',1,1,3,r*1.1,1,r,g)
   const ball=orb(me?'white':p.look.color,0,r,0,r,r,r,g);ball.geometry=ballGeometry
   const spin=group(0,r,0,g)
   if(me){
     // An inset alignment stripe makes rolling readable from either camera.
     disc('#305dd7',0,0,0,r+.07,1.48,r+.07,spin)
     orb('#e9f6ff',-2,6.5,4.5,1.65,1.1,1.55,spin)
   }
   return {g,p,me,spin}
 })
 const dots=Array.from({length:48},(_,i)=>orb(i%4===0?'#ffe338':'#fffefa',0,4,0,3.3,3.3,3.3,scene))
 const endpoint=disc('#ffda66',0,1,0,10,1,10,scene);endpoint.visible=false
 const fx=modern?group(0,0,0):null,fxBits=fx?Array.from({length:9},(_,i)=>orb(i%2?'#d1ffff':'#7ed5f3',0,0,0,3,3,3,fx)):[];if(fx)fx.visible=false;
 const predictionLabel=modern?canvas.parentElement.querySelector('#golf-prediction'):null;

 const putter=group()
 if(modern&&w.webgl&&!lowMemory)model('putter',0,0,0,21,putter);else{box('#243759',0,7,0,35,12,8,putter);box('#dce7f4',0,10,-4,35,6,3,putter);disc('#dce7f4',-20,26,0,2,45,2,putter).rotation.z=.36;disc('#ff564b',-30,52,0,3,19,3,putter).rotation.z=.36;}
 w.batch()
 const labelRoot=modern?canvas.parentElement.querySelector('.golf-zone-labels'):null,zoneLabels=[],rivalLabels=[];
 if(labelRoot){
  const add=(x,y,text,kind)=>{const el=document.createElement('span');el.textContent=text;el.className='golf-zone-label zone-'+kind;labelRoot.append(el);zoneLabels.push({x,y,el});};
  for(const [k,x,y,a,b] of c.zones)add(x+a/2,y+b/2,GOLF_TERRAINS[k].name,k);
  for(const pair of c.portals)for(const [i,p] of pair.entries())add(...p,'Portal '+(i?'B':'A'),'portal');
  for(const [x,y] of c.bumpers)add(x,y,'Rebote','bumper');for(const [i,[x,y]] of (c.movers||[]).entries()){add(x,y,'Rebote móvil','bumper');zoneLabels.at(-1).moving=i;}
  for(const p of s.players.filter(p=>p.id!==s.me)){const el=document.createElement('span');el.className='golf-player-label';el.textContent=p.name;el.hidden=true;labelRoot.append(el);rivalLabels.push({p,el});}
 }
 const view=golfView(c)
 let last='',active=low,aspect=1,contact=null
 function aim(e,b){return pickGolfAngle(T,active,canvas.getBoundingClientRect(),e.clientX,e.clientY,b)}
 function draw(s,t,angle,power,ready,reduced){
   let bx=0,bz=0
   for(const {p,g,me,spin} of balls){
     const b=s.golf[p.id];if(!b){g.visible=false;continue}
     let {x,y}=modern?golfMotionPoint(b,t):b
     if(!modern&&b.path.length&&t<b.readyAt){
       const f=Math.max(0,(t-b.at)/(b.readyAt-b.at))*(b.path.length-1)
       const i=Math.floor(f),u=f-i,A=b.path[i],B=b.path[i+1]||A
       x=A[0]+u*(B[0]-A[0]);y=A[1]+u*(B[1]-A[1])
     }
     g.visible=(!b.sunk||t<b.readyAt)&&(me||b.strokes>0)
     if(!reduced&&me&&b.path.length&&g.userData.at===b.at){
       const dx=X(y)-g.position.x,dz=Z(x)-g.position.z
       const distance=Math.hypot(dx,dz)
       if(distance>.00001)spin.rotateOnWorldAxis(new T.Vector3(dz/distance,0,-dx/distance),distance/9)
     }
     g.userData.at=b.at
     g.position.set(X(y),0,Z(x))
     if(me){bx=X(y);bz=Z(x)}
   }
   const b=s.golf[s.me];if(modern)for(const [i,m] of golfMovingBumpers(c,t<b.readyAt?Math.max(0,t-b.at):0).entries()){moving[i].position.set(X(m.y),0,Z(m.x));}
   const key=[angle,power,b.x,b.y,ready].join()
   if(last!==key){
     const prediction=ready&&(!modern||c.guide!=='off')?simulateShot(c,b,angle,power):null,path=prediction?.path||[]
     let index=1,d=0
     for(const [i,dot] of dots.entries()){
       while(index<path.length&&d<(i+2)*13){const [x,y]=path[index],a=path[index-1];d+=prediction?.jumps?.includes(index-1)?0:Math.hypot(x-a[0],y-a[1]);index++}
       dot.visible=index<path.length&&(!modern||c.guide!=='short'||i<8)
       if(dot.visible){const [x,y]=path[index-1];dot.position.set(X(y),4,Z(x))}
     }
     if(predictionLabel){predictionLabel.textContent=!ready?'':c.guide!=='full'?'':prediction?.penalty?'⚠ Agua al final':prediction?.sunk?'✓ Hoyo previsto':prediction?.portal?'Portal previsto':prediction?.banks?'Rebote previsto':'Trayectoria prevista';predictionLabel.classList.toggle('risk',!!prediction?.penalty);predictionLabel.hidden=!predictionLabel.textContent;}
     endpoint.visible=path.length>1&&(!modern||c.guide==='full')
     if(endpoint.visible){const [ex,ey]=path.at(-1);endpoint.position.set(X(ey),1,Z(ex))}
     last=key
   }
   if(fx){const event=b.events?.findLast(e=>['water-reset','portal'].includes(e.type)&&t-b.at-e.at>=0&&t-b.at-e.at<(reduced?140:390));fx.visible=!!event;if(event){const f=Math.max(0,(t-b.at-event.at)/390),portal=event.type==='portal';fx.position.set(X(event.y),0,Z(event.x));for(const [i,bit] of fxBits.entries()){const a=i*2*Math.PI/fxBits.length,rad=portal?16+18*f:4+31*f;bit.position.set(Math.cos(a)*rad,portal?6+8*f:4+30*Math.sin(Math.PI*f),Math.sin(a)*rad);bit.scale.setScalar(Math.max(.15,3*(1-f)));}}}
   guideLight(dots,t,3.3,reduced)
   if(ready)contact={bx,bz,angle,power}
   const finish=contact&&!ready&&!reduced&&b.strokes>0&&t>=b.at&&t-b.at<180
   putter.visible=!!(ready||finish)
   if(putter.visible){
     const a=contact.angle,k=finish?(t-b.at)/180:0
     const reach=finish?12-(18+22*contact.power)*k:20+21*contact.power
     putter.rotation.y=-a
     putter.position.set(contact.bx-Math.sin(a)*reach,k*k*12,contact.bz+Math.cos(a)*reach)
   }
   if(!reduced){wind.rotation.z=t*.0007;flag.rotation.y=Math.sin(t*.003)*.42;if(modern)for(const p of portals)p.rotation.y=t*.0013}
   // Update projection before render, including the first frame after orientation change.
   const setup=a=>{aspect=a;active=configureGolfCamera(T,view,low,camera,aspect,{x:bx,z:bz})}
   setup(canvas.clientWidth/Math.max(1,canvas.clientHeight))
   if(labelRoot){for(const l of zoneLabels){const {el}=l,m=l.moving!=null?moving[l.moving]:null;const p=new T.Vector3(m?m.position.x:X(l.y),m?27:8,m?m.position.z:Z(l.x)).project(active);el.hidden=p.z<-1||p.z>1||Math.abs(p.x)>.92||Math.abs(p.y)>.92;el.style.left=(p.x+1)*50+'%';el.style.top=(1-p.y)*50+'%';}const nearby=rivalLabels.filter(l=>s.golf[l.p.id]?.strokes>0&&!s.golf[l.p.id]?.sunk).map(l=>({...l,pos:golfMotionPoint(s.golf[l.p.id],t)})).sort((a,b)=>Math.hypot(X(a.pos.y)-bx,Z(a.pos.x)-bz)-Math.hypot(X(b.pos.y)-bx,Z(b.pos.x)-bz)).slice(0,5);for(const l of rivalLabels)l.el.hidden=true;for(const {el,pos} of nearby){const p=new T.Vector3(X(pos.y),24,Z(pos.x)).project(active);el.hidden=p.z<-1||p.z>1||Math.abs(p.x)>.90||Math.abs(p.y)>.90;el.style.left=(p.x+1)*50+'%';el.style.top=(1-p.y)*50+'%';}}
   w.draw(null,active)
 }
 return {draw,aim,view,select(mode){return selectGolfView(view,mode)},orbit(dx,dy){orbitGolf(view,dx,dy)},zoom(factor){zoomGolf(view,factor)},recenter(b){recenterGolf(view,c,b)},destroy(){ballGeometry.dispose();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());w.destroy()},webgl:w.webgl}
}
