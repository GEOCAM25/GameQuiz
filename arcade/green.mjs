import {guideLight} from './studio.mjs'
import {stage} from './world.mjs'
import {simulateShot} from './golf.mjs'
import {golfView,configureGolfCamera,pickGolfAngle,orbitGolf,zoomGolf,selectGolfView,recenterGolf} from './golf-camera.mjs'

export function green(canvas,s){
 const w=stage(canvas,'#72d9fd',true),{T,scene,camera,box,disc,orb,group,shape,fixed}=w
 canvas.style.background='linear-gradient(#74d3ff1c,#e6ffff99),url(arcade/media/world-islands.webp) center 20%/cover'
 const low=new T.PerspectiveCamera(54,1,1,5200)
 const c=s.question.course,X=y=>y-210,Z=x=>400-x
 const palette=[
   ['#61b95d','#6dbd63','#32b6cc','#e6ce97'],
   ['#76b956','#82c361','#43b3bd','#ddc291'],
   ['#4f9b69','#60ac73','#4bafbf','#b2c2a5'],
   ['#62b572','#71c37a','#42becd','#eee0af'],
   ['#62967c','#71a68a','#477f9c','#b6c2c8'],
   ['#71be69','#82c875','#2ea9bf','#e9d39c'],
   ['#619b53','#70ad60','#4db5b2','#c9c294'],
   ['#53ab60','#65b96a','#278fa9','#e0c78d']
 ][s.index%8]
 // Small overlapping water tiles avoid a near-plane cut on the software renderer.
 for(let x=-1;x<=1;x++)for(let z=-2;z<=2;z++)box(palette[2],x*650,-63,z*500,651,5,501)
 box('#845639',0,-40,0,448,53,824)
 box('#6bae50',0,-18,0,458,19,834)
 box('#387849',0,-7,0,388,11,768)
 // Fine alternating mowing lines and a darker fringe; all decorative, no collider changes.
 for(let i=0;i<24;i++)box(palette[i%2],0,-1,-354.58+i*30.83,360,2,30.83)
 for(const side of [-1,1]){
   box('#448e4b',side*175,.15,0,8,.3,738)
   box('#448e4b',0,.15,side*365,350,.3,8)
 }
 const seed=(i)=>((Math.sin(i*67.219+13.12)*18273.532)%1+1)%1
 for(let i=0;i<(w.webgl?310:100);i++){
   const x=seed(i+1)*340-170,z=seed(i+401)*716-358
   box(i%2?'#7bc76b':'#56aa56',x,.1,z,1.5,.2,3+seed(i+801)*5)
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
     orb(palette[3],x,-55,z,51,13,54)
     orb('#52a56a',x,-48,z,45,13,48)
   }
   const y=Math.abs(x)>230?-38:-10
   if(i%4===0||i%3===0){
     disc('#96553e',x,y+17,z,5,36,5)
     for(let j=0;j<3;j++)shape('cone',['#1c684a','#348b50','#76bb4f'][j],x,y+37+j*14,z,25-j*4,41,25-j*4)
     disc('#337d51',x,y+.2,z,21,.6,18)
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
 disc('#5da967',-126,-45,-480,85,40,85)
 disc('#fff1da',-126,30,-480,32,117,32)
 shape('cone','#ec505b',-126,106,-480,47,52,47)
 for(let k=0;k<4;k++){
   const blade=group(0,0,0,wind);blade.rotation.z=k*Math.PI/2
   box('#994c3d',0,32,0,5,66,3,blade)
   box('#fff5da',5,45,1,14,42,4,blade)
 }
 orb('#ffb52a',0,0,3,10,10,10,wind)
 // Marker on the ground keeps obstacles legible against the moving camera.
 const hx=X(c.hole[1]),hz=Z(c.hole[0])
 disc('#82cb6b',hx,.3,hz,34,.5,34);disc('#a5df87',hx,.7,hz,26,.5,26)
 disc('#fffbea',hx,1,hz,16,2,16);disc('#153450',hx,2,hz,14,2,14)
 disc('#071d31',hx,3.1,hz,11,.3,11)
 for(let i=0;i<7;i++)disc(i%2?'#ef373e':'white',hx,i*11+7,hz,1.9,11,1.9)
 const flag=group(hx,73,hz)
 box('#ff374e',18,-8,0,37,22,3,flag);box('white',17,-8,2,6,11,1,flag)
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
 const putter=group()
 box('#243759',0,7,0,35,12,8,putter);box('#dce7f4',0,10,-4,35,6,3,putter)
 disc('#dce7f4',-20,26,0,2,45,2,putter).rotation.z=.36
 disc('#ff564b',-30,52,0,3,19,3,putter).rotation.z=.36
 w.batch()
 const view=golfView(c)
 let last='',active=low,aspect=1,contact=null
 function aim(e,b){return pickGolfAngle(T,active,canvas.getBoundingClientRect(),e.clientX,e.clientY,b)}
 function draw(s,t,angle,power,ready,reduced){
   let bx=0,bz=0
   for(const {p,g,me,spin} of balls){
     const b=s.golf[p.id];if(!b){g.visible=false;continue}
     let {x,y}=b
     if(b.path.length&&t<b.readyAt){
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
   const b=s.golf[s.me],key=[angle,power,b.x,b.y,ready].join()
   if(last!==key){
     const path=ready?simulateShot(c,b,angle,power).path:[]
     let index=1,d=0
     for(const [i,dot] of dots.entries()){
       while(index<path.length&&d<(i+2)*13){const [x,y]=path[index],a=path[index-1];d+=Math.hypot(x-a[0],y-a[1]);index++}
       dot.visible=index<path.length
       if(dot.visible){const [x,y]=path[index-1];dot.position.set(X(y),4,Z(x))}
     }
     endpoint.visible=path.length>1
     if(endpoint.visible){const [ex,ey]=path.at(-1);endpoint.position.set(X(ey),1,Z(ex))}
     last=key
   }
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
   if(!reduced){wind.rotation.z=t*.0007;flag.rotation.y=Math.sin(t*.003)*.42}
   // Update projection before render, including the first frame after orientation change.
   const setup=a=>{aspect=a;active=configureGolfCamera(T,view,low,camera,aspect,{x:bx,z:bz})}
   setup(canvas.clientWidth/Math.max(1,canvas.clientHeight))
   w.draw(null,active)
 }
 return {draw,aim,view,select(mode){return selectGolfView(view,mode)},orbit(dx,dy){orbitGolf(view,dx,dy)},zoom(factor){zoomGolf(view,factor)},recenter(b){recenterGolf(view,c,b)},destroy(){ballGeometry.dispose();w.destroy()},webgl:w.webgl}
}
