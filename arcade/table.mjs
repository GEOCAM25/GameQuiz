import {stage} from './world.mjs'
import {safeSquares,square,goal} from './ludo.mjs'
export const colors=['#fb385e','#00ba89','#ffae14','#267bff']
const dark=['#af1b4d','#028468','#df6b0c','#2346b9']
const quarter=[[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0]]
function rotate(x,y,n){while(n--)[x,y]=[14-y,x];return [x-7,y-7]}
const path=Array.from({length:52},(_,i)=>rotate(...quarter[i%13],Math.floor(i/13)))
function point(color,d,i){
 if(d<0)return rotate(1.42+i%2*2.16,1.42+Math.floor(i/2)*2.16,color)
 if(d===goal)return rotate(6,7,color)
 if(d>50)return rotate(d-50,7,color)
 return path[square({color},d)]
}
export function table(canvas,layer,reduced){
 const w=stage(canvas,'#cdd3ff',true)
 const {camera,group,disc,box,orb,shape,T,fixed}=w
 canvas.style.background='transparent'
 const white='#fffef7',ink='#25245a',gold='#ffcd34'
 function slab(c,x,y,z,width,h,depth,r,parent=fixed){
   box(c,x,y,z,width-2*r,h,depth,parent)
   for(const i of [-1,1]){
     const side=x+i*(width/2-r)
     box(c,side+i*r/2,y,z,r,h,depth-2*r,parent)
     for(const k of [-1,1])disc(c,side,y,z+k*(depth/2-r),r,h,r,parent)
   }
 }
 slab('#211957',0,-.49,0,16.18,.55,16.18,.62)
 slab('#6c55ed',0,-.25,0,16.2,.34,16.2,.6)
 slab('#dfdcff',0,-.08,0,15.88,.24,15.88,.49)
 slab('#b1b5db',0,.05,0,15.2,.1,15.2,.32)
 const flags=[]
 for(let k=0;k<4;k++){
   const [x,z]=rotate(2.5,2.5,k),c=colors[k]
   slab(dark[k],x,.16,z,5.96,.23,5.96,.36)
   slab(c,x,.29,z,5.91,.14,5.91,.32)
   slab(white,x,.37,z,4.62,.13,4.62,.58)
   for(let i=0;i<4;i++){
     const [px,pz]=point(k,-1,i)
     disc(c,px,.45,pz,.86,.06,.86)
     disc('#e6e4fa',px,.49,pz,.72,.036,.72)
     disc('#d3d2ef',px,.51,pz,.58,.025,.58)
   }
   for(let i=1;i<=6;i++){
     const [px,pz]=rotate(i,7,k)
     box(dark[k],px,.17,pz,.95,.19,.95)
     box(c,px,.26,pz,.93,.11,.93)
     const mark=group(px,.33,pz,fixed);mark.rotation.y=-Math.PI*k/2
     for(const j of [-1,1])box(white,0,.01,j*.105,.32,.02,.074,mark).rotation.y=j*.73
   }
   const [u,v]=rotate(.35,.35,k)
   const lamp=group(u,.43,v)
   disc(ink,0,0,0,.28,.1,.28,lamp)
   orb(gold,0,.08,0,.227,.135,.227,lamp)
   flags.push(lamp)
 }
 box('#6550d3',0,.145,0,2.96,.12,2.96)
 for(const [i,[x,z]] of path.entries()){
   box(i%13===0?colors[i/13]:white,x,.19,z,.94,.19,.94)
   if(safeSquares.includes(i)){
     const color=i%13===0?white:'#7665db'
     disc(color,x,.3,z,.21,.037,.21)
     for(let k=0;k<5;k++){
       const a=k*Math.PI*2/5
       const tip=shape('cone',color,x+.215*Math.sin(a),.305,z-.215*Math.cos(a),.14,.3,.035)
       tip.rotation.order='YXZ';tip.rotation.y=-a;tip.rotation.x=-Math.PI/2
     }
   }
 }
 disc('#bc6417',0,.35,0,.62,.24,.62)
 disc(gold,0,.51,0,.59,.14,.59)
 for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5
   shape('cone',gold,.36*Math.cos(a),.76,.36*Math.sin(a),.23,.55,.21)
   orb('#fff193',.36*Math.cos(a),1.03,.36*Math.sin(a),.084,.084,.084)
 }
 w.batch()
 function pawn(k){
   const g=group(),base=group(0,0,0,g),shade=group(),c=colors[k]
   disc('#9998bc',.052,0,.057,.464,.014,.416,shade)
   disc(dark[k],0,.087,0,.416,.175,.416,base)
   disc(c,0,.18,0,.4,.102,.4,base)
   disc(white,0,.226,0,.357,.055,.357,base)
   shape('cone',c,0,.54,0,.372,.77,.372,base)
   disc(c,0,.53,0,.22,.43,.22,base)
   orb(c,0,.88,0,.397,.398,.402,base)
   orb('#fff6dd',-.16,1.18,-.1,.099,.074,.069,base)
   for(const side of [-1,1])orb('#201b49',side*.136,1.025,.348,.049,.088,.048,base)
   const beacon=shape('cone',gold,0,1.8,0,.21,.37,.21,base)
   beacon.rotation.x=Math.PI
   return {g,base,shade,beacon}
 }
 const models=new Map(),v=new T.Vector3()
 let raf=0,previous=new Map(),start=0,top=false,closed=false,last=-100,active=-1
 function resize(aspect){
   const half=8.32
   Object.assign(camera,{left:-half,right:half,top:half/aspect,bottom:-half/aspect})
 }
 function draw(t){
   if(closed)return
   if(t-last<30){raf=requestAnimationFrame(draw);return}
   last=t
   let moving=false
   camera.position.set(0,top?43:24,top?5:16)
   camera.lookAt(0,.19,0)
   for(const [i,lamp] of flags.entries())lamp.scale.setScalar(i===active?1.23:.001)
   for(const [id,m] of models){
     const p=previous.get(id)
     m.g.visible=m.shade.visible=!!p
     if(!p)continue
     const elapsed=t-start
     const f=reduced?1:Math.max(0,Math.min(1,(elapsed-p.wait)/p.duration))
     const index=f*(p.steps.length-1),a=p.steps[Math.floor(index)],b=p.steps[Math.ceil(index)],k=index%1
     const [x,y,z]=a.map((n,i)=>n+(b[i]-n)*k)
     const hop=Math.sin(k*Math.PI)*(p.long?1.5:.42)
     m.g.position.set(x,y+hop,z)
     m.shade.position.set(x,y+.011,z)
     m.shade.scale.setScalar(p.scale*(1-hop*.36))
     m.g.scale.setScalar(p.scale)
     m.base.rotation.z=-(b[0]-a[0])*.06*Math.sin(k*Math.PI)
     m.beacon.visible=p.lit
     m.beacon.position.y=1.7+(reduced?0:Math.sin(elapsed*.013)*.12)
     if(f<1||p.lit&&!reduced&&elapsed<1500)moving=true
   }
   w.draw(resize)
   for(const el of layer.children){
     const m=models.get(el.dataset.id)
     v.copy(m.g.position);v.y+=.94*m.g.scale.x;v.project(camera)
     el.style.left=(50+v.x*50)+'%';el.style.top=(50-v.y*50)+'%'
   }
   if(moving)raf=requestAnimationFrame(draw)
 }
 function render(){cancelAnimationFrame(raf);last=-100;draw(performance.now())}
 function update(g,legal,rolled){
   const next=new Map(),cells=new Map()
   active=g.seats[g.turn].color
   for(const seat of g.seats){
     if(seat.left)continue
     seat.pieces.forEach((d,i)=>{
       const id=seat.color+'-'+i
       if(!models.has(id))models.set(id,pawn(seat.color))
       const [x,z]=point(seat.color,d,i),key=x+','+z
       if(!cells.has(key))cells.set(key,[])
       cells.get(key).push({x,z,id,d,i,color:seat.color,lit:seat.color===active&&legal.includes(i)})
     })
   }
   for(const list of cells.values())list.forEach((p,j)=>{
     const {x,z,id,d,i,color}=p,n=list.length,old=previous.get(id)
     const cols=Math.ceil(Math.sqrt(n)),rows=Math.ceil(n/cols)
     p.at=[x+(j%cols-(cols-1)/2)*.98/cols,d<0?.53:d>50?.35:.29,z+(Math.floor(j/cols)-(rows-1)/2)*.98/cols]
     p.scale=n>1?1.08/cols:d<0?1.38:1
     p.steps=[];p.wait=0;p.duration=1
     if(old&&old.d!==d){
       p.steps.push(old.at)
       p.long=d<0||old.d<0
       if(!p.long)for(let q=old.d+1;q<d;q++){const [u,v]=point(color,q,i);p.steps.push([u,.32,v])}
       p.wait=(rolled?235:0)+(d<0?200:0)
       p.duration=p.long?355:Math.max(200,p.steps.length*98)
     }
     p.steps.push(p.at)
     next.set(id,p)
   })
   previous=next;start=performance.now();render()
 }
 const resizeWatch=new ResizeObserver(render)
 resizeWatch.observe(canvas)
 return {update,toggle(){top=!top;render();return top},destroy(){closed=true;resizeWatch.disconnect();cancelAnimationFrame(raf);w.destroy()}}
}
