import {stage} from './world.mjs'
import {simulateShot} from './golf.mjs'

export function green(canvas,s){
 const w=stage(canvas,'#72d9fd',true),{T,scene,camera,box,disc,orb,group,shape,fixed}=w
 const low=new T.PerspectiveCamera(54,1,1,5200)
 const c=s.question.course,X=y=>y-210,Z=x=>400-x
 box('#32c6dd',0,-63,0,4000,5,4000)
 box('#845639',0,-40,0,448,53,824)
 box('#6bae50',0,-18,0,458,19,834)
 box('#49984d',0,-7,0,388,11,768)
 for(let i=0;i<20;i++)box(i%2?'#66cd72':'#58c570',0,-1,-351.5+i*37,360,2,37)
 for(let i of [-1,1]){
   for(let j=0;j<10;j++){
     box('#9a593e',i*188,6,j*74-333,16,22,73.5)
     box('#ffcd85',i*188,17,j*74-333,16,4,73.5)
   }
   box('#9a593e',0,6,i*378,391,22,16)
   box('#ffcf84',0,17,i*378,391,4,16)
 }
 for(const [x,y,a,b] of c.walls){
   box('#248957',X(y+b/2)+4,1,Z(x+a/2)+6,b,1,a)
   box('#485188',X(y+b/2),16,Z(x+a/2),b,32,a)
   box('#ff7255',X(y+b/2),34,Z(x+a/2),b,8,a)
   for(const i of [-1,1])box('#ffdf93',X(y+b/2)+i*(b/2-7),39,Z(x+a/2),9,3,a)
 }
 // Small islands, conifers, boulders and reflections around the shoreline.
 for(let i=0;i<34;i++){
   const sign=i%2?1:-1,x=sign*(i%4<2?214:260+(i%5)*16),z=-416+(i*133)%854
   box('#9cf5ec',x,-59,z,25+i%5*14,1,5)
   if(Math.abs(x)>230)orb('#45ad70',x,-52,z,46,17,49)
   const y=Math.abs(x)>230?-38:-10
   if(i%4===0||i%3===0){
     disc('#96553e',x,y+17,z,5,36,5)
     for(let j=0;j<3;j++)shape('cone',['#147963','#25935e','#89d643'][j],x,y+37+j*14,z,25-j*4,41,25-j*4)
   }else shape('rock',i%2?'#97b0bb':'#bfd9cb',x,y+5,z,11+i%9,13,14)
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
 disc('#fffbea',hx,1,hz,16,2,16);disc('#153450',hx,2,hz,14,2,14)
 for(let i=0;i<7;i++)disc(i%2?'#ef373e':'white',hx,i*11+7,hz,1.9,11,1.9)
 const flag=group(hx,73,hz)
 box('#ff374e',18,-8,0,37,22,3,flag);box('white',17,-8,2,6,11,1,flag)
 disc('#96e48d',X(c.start[1]),.4,Z(c.start[0]),23,.7,23)
 const balls=s.players.map((p,i)=>{
   const me=p.id===s.me,g=group(),r=me?9:7
   disc('#26844f',1,1,3,r*1.1,1,r,g)
   orb(me?'white':p.look.color,0,r,0,r,r,r,g)
   if(me)orb('#edfaff',-3,15,3,3,2,3,g)
   return {g,p,me}
 })
 const dots=Array.from({length:17},(_,i)=>orb(i%4===0?'#ffe338':'#fffefa',0,4,0,3.3,3.3,3.3,scene))
 const putter=group()
 box('#243759',0,7,0,35,12,8,putter);box('#dce7f4',0,10,-4,35,6,3,putter)
 disc('#dce7f4',-20,26,0,2,45,2,putter).rotation.z=.36
 disc('#ff564b',-30,52,0,3,19,3,putter).rotation.z=.36
 w.batch()
 let zoom=true,last='',aspect=1,viewAngle=Math.atan2(c.hole[1]-c.start[1],c.hole[0]-c.start[0]),previous=0
 function frame(a){
   aspect=a;low.aspect=a;low.fov=a<.9?63:49;low.updateProjectionMatrix();const h=Math.max(775,487/a)
   camera.left=-a*h/2;camera.right=a*h/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix()
 }
 function aim(e,b){
   const r=canvas.getBoundingClientRect(),ray=new T.Raycaster(),v=new T.Vector3()
   ray.setFromCamera({x:(e.clientX-r.left)*2/r.width-1,y:1-(e.clientY-r.top)*2/r.height},zoom?low:camera)
   ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),v)
   return Math.atan2(v.x-X(b.y),Z(b.x)-v.z)
 }
 function draw(s,t,angle,power,ready,reduced){
   let bx=0,bz=0
   for(const {p,g,me} of balls){
     const b=s.golf[p.id];if(!b){g.visible=false;continue}
     let {x,y}=b
     if(b.path.length&&t<b.readyAt){
       const f=Math.max(0,(t-b.at)/(b.readyAt-b.at))*(b.path.length-1)
       const i=Math.floor(f),u=f-i,A=b.path[i],B=b.path[i+1]||A
       x=A[0]+u*(B[0]-A[0]);y=A[1]+u*(B[1]-A[1])
     }
     g.visible=(!b.sunk||t<b.readyAt)&&(me||b.strokes>0)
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
     last=key
   }
   putter.visible=ready;putter.rotation.y=-angle
   putter.position.set(bx-Math.sin(angle)*(20+21*power),0,bz+Math.cos(angle)*(20+21*power))
   if(!reduced){wind.rotation.z=t*.0007;flag.rotation.y=Math.sin(t*.003)*.42}
   if(ready&&previous!==b.strokes){
     previous=b.strokes
     viewAngle=Math.atan2(hx-bx,bz-hz)
   }
   const x=0,z=-55
   const dx=Math.sin(viewAngle),dz=-Math.cos(viewAngle)
   low.position.set(bx-165*dx,153,bz-165*dz)
   low.lookAt(bx+115*dx,0,bz+115*dz)
   camera.position.set(x+68,760,z+630);camera.lookAt(x,0,z);w.draw(frame,zoom?low:camera)
 }
 return {draw,aim,zoom(){zoom=!zoom;frame(aspect);return zoom},destroy:w.destroy,webgl:w.webgl}
}
