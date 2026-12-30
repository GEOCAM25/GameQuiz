import {LUDO_PAWNS,LUDO_PAWNS_LOW} from './ludo-pawns.mjs'
import {stage} from './world.mjs'
import {safeSquares,square,goal} from './ludo.mjs'
export const colors=['#fb385e','#00ba89','#ffae14','#267bff']
const dark=['#af1b4d','#028468','#df6b0c','#2346b9']
const quarter=[[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0]]
function rotate(x,y,n){while(n--)[x,y]=[14-y,x];return [x-7,y-7]}
const path=Array.from({length:52},(_,i)=>rotate(...quarter[i%13],Math.floor(i/13)))
export function ludoBoardPoint(color,d,i){
 if(d<0)return rotate(1.42+i%2*2.16,1.42+Math.floor(i/2)*2.16,color)
 if(d===goal)return rotate(6,7,color)
 if(d>50)return rotate(d-50,7,color)
 return path[square({color},d)]
}
export function table(canvas,layer,reduced,options={}){
 const modern=options.rules===2,theme=modern?options.theme||'club':'club';
 const w=stage(canvas,'#cdd3ff',true)
 const {camera,group,disc,box,orb,shape,T,fixed}=w
 const perspective=new T.PerspectiveCamera(42,1,.1,180)
 const corners=[];for(const x of [-8.16,8.16])for(const y of [-1.1,2.1])for(const z of [-8.16,8.16])corners.push(new T.Vector3(x,y,z))
 const direction=new T.Vector3(.29,.60,1).normalize(),target=new T.Vector3(0,.3,0)
 canvas.style.background='transparent'
 const white=theme==='wood'?'#fff1d7':theme==='neon'?'#e4eaff':'#fffef7',ink='#25245a',gold=theme==='neon'?'#5ff0e5':'#ffcd34'
 const frame=theme==='wood'?['#39231d','#6c4129','#533326','#af764a','#ead2aa','#b28b65']:theme==='neon'?['#10162c','#23354e','#181d40','#39558c','#90bdf8','#384d75']:['#130d3b','#302064','#211957','#6c55ed','#dfdcff','#b1b5db'];
 function slab(c,x,y,z,width,h,depth,r,parent=fixed){
   box(c,x,y,z,width-2*r,h,depth,parent)
   for(const i of [-1,1]){
     const side=x+i*(width/2-r)
     box(c,side+i*r/2,y,z,r,h,depth-2*r,parent)
     for(const k of [-1,1])disc(c,side,y,z+k*(depth/2-r),r,h,r,parent)
   }
 }
 slab(frame[0],0,-.81,0,15.88,.34,15.88,.62)
 slab(frame[1],0,-.65,0,16.18,.16,16.18,.62)
 slab(frame[2],0,-.49,0,16.18,.35,16.18,.62)
 slab(frame[3],0,-.25,0,16.2,.34,16.2,.6)
 slab(frame[4],0,-.08,0,15.88,.24,15.88,.49)
 slab(frame[5],0,.05,0,15.2,.1,15.2,.32)
 // Inlaid accents around the cabinet, safely outside playable cells.
 for(const side of [-1,1]){
   box(gold,0,.045,side*7.78,13.05,.035,.045)
   box(gold,side*7.78,.045,0,.045,.035,13.05)
   for(const other of [-1,1]){
     const x=side*7.63,z=other*7.63
     disc('#301e77',x,.055,z,.16,.06,.16)
     disc('#ffe28b',x,.09,z,.105,.035,.105)
   }
 }
 if(modern)for(const side of [-1,1]){
  for(let j=-5;j<=5;j++){const pos=j*1.2;if(Math.abs(pos)<1.6)continue;box(theme==='wood'?'#cd9f67':theme==='neon'?'#6defff':'#9185ff',pos,.087,side*7.62,.42,.051,.09);box(theme==='wood'?'#cd9f67':theme==='neon'?'#6defff':'#9185ff',side*7.62,.087,pos,.09,.051,.42)}
 }
 const flags=[]
 for(let k=0;k<4;k++){
   const [x,z]=rotate(2.5,2.5,k),c=colors[k]
   slab(dark[k],x,.16,z,5.96,.23,5.96,.36)
   slab(c,x,.29,z,5.91,.14,5.91,.32)
   slab(white,x,.37,z,4.62,.13,4.62,.58)
   for(let i=0;i<4;i++){
     const [px,pz]=ludoBoardPoint(k,-1,i)
     disc(c,px,.45,pz,.86,.06,.86)
     disc('#e6e4fa',px,.49,pz,.72,.036,.72)
     disc('#d3d2ef',px,.51,pz,.58,.025,.58)
     disc('#f9f7ff',px,.527,pz,.38,.014,.38)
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
 const pawnAssets=modern?(w.webgl?LUDO_PAWNS:LUDO_PAWNS_LOW).map((m,k)=>{const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(m.position,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(m.normal,3));geometry.setIndex(m.index);geometry.computeBoundingSphere();return {geometry,material:new T.MeshStandardMaterial({color:colors[k],roughness:.30,metalness:.07})}}):[];
 function pawn(k){
   const g=group(),base=group(0,0,0,g),shade=group(),c=colors[k]
   disc('#9998bc',.052,0,.057,.464,.014,.416,shade)
   disc(dark[k],0,.087,0,.416,.175,.416,base)
   disc(c,0,.18,0,.4,.102,.4,base)
   disc(white,0,.226,0,.357,.055,.357,base)
   if(modern){const {geometry,material}=pawnAssets[k];base.add(new T.Mesh(geometry,material))}
   else{shape('cone',c,0,.54,0,.372,.77,.372,base);disc(c,0,.53,0,.22,.43,.22,base);orb(c,0,.88,0,.397,.398,.402,base)}
   orb('#fff6dd',-.16,1.18,-.1,.099,.074,.069,base)
   for(const side of [-1,1]){orb('#201b49',side*.136,1.025,.348,.052,.086,.048,base);orb('#fff8e4',side*.136-.012,1.056,.389,.018,.023,.014,base)}
   box('#201b49',0,.935,.39,.089,.024,.028,base)
   if(modern){const marker=group(0,.255,-.375,base);if(k===0)disc(gold,0,0,0,.09,.035,.09,marker).rotation.x=Math.PI/2;else if(k===1)box(white,0,0,0,.16,.055,.035,marker);else if(k===2)box(white,0,0,0,.08,.08,.035,marker).rotation.z=Math.PI/4;else{box(white,0,0,0,.145,.045,.035,marker);box(white,0,0,0,.045,.145,.035,marker)}}
   const beacon=shape('cone',gold,0,1.8,0,.21,.37,.21,base)
   beacon.rotation.x=Math.PI
   return {g,base,shade,beacon}
 }
 // The route sits on the actual cells, so it follows either camera.
 const route=Array.from({length:6},()=>{
   const node=group()
   disc('#643211',0,0,0,.215,.046,.215,node)
   disc(gold,0,.04,0,.18,.051,.18,node)
   disc('#fff8b0',0,.074,0,.099,.03,.099,node)
   node.visible=false
   return node
 })
 const halo=group()
 for(let i=0;i<12;i++){
   const a=Math.PI*i/6
   box(i%2?'#fffce3':gold,Math.cos(a)*.49,0,Math.sin(a)*.49,.105,.09,.235,halo).rotation.y=-a
 }
 halo.visible=false
 let hint=null
 function preview(move){
   if(move===hint)return
   hint=move
   const n=move?move.to-move.from:0
   route.forEach((node,i)=>{
     node.visible=i<n
     if(!node.visible)return
     const d=move.from+i+1,[x,z]=ludoBoardPoint(active,d,move.piece)
     node.position.set(x,d>50?.4:.36,z)
     if(i===n-1)halo.position.set(x,.56,z)
   })
   halo.visible=!!n
   render()
 }
 // Pooled barrier rings remain attached to the actual shared squares.
 const barriers=modern?Array.from({length:16},()=>{const ring=group();ring.visible=false;for(let i=0;i<8;i++){const a=i*Math.PI/4;const bar=box(theme==='neon'?'#66ffff':'#ffdd72',Math.cos(a)*.43,0,Math.sin(a)*.43,.15,.12,.23,ring);bar.rotation.y=-a}return ring}):[];
 const models=new Map(),v=new T.Vector3()
 let raf=0,previous=new Map(),start=0,top=false,closed=false,last=-100,active=-1
 const initialAngle=modern&&Number.isInteger(options.startColor)?Math.PI-options.startColor*Math.PI/2:0;
 let fittedAspect=0,angle=initialAngle,fromAngle=initialAngle,toAngle=initialAngle,turnedAt=0,viewMode='3d'
 function resize(aspect){
   if(!aspect||Math.abs(aspect-fittedAspect)<.0001)return
   fittedAspect=aspect
   // A true overhead camera, locked to the board axes. In all dimensions
   // use the shorter viewport edge to frame the complete square.
   const half=8.55*Math.max(1,1/aspect)
   Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half})
   direction.set(viewMode==='detail'?.20:.29,viewMode==='detail'?.35:.60,1).normalize().applyAxisAngle(new T.Vector3(0,1,0),angle)
   camera.up.set(-Math.sin(angle),0,-Math.cos(angle));camera.position.set(0,34,0)
   camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
   perspective.aspect=aspect;perspective.updateProjectionMatrix()
   // Fit the raised board and every pawn into a genuinely tilted view.
   // Project all bounds while solving the distance, so no mobile clipping
   // and overlay buttons stay aligned with the same projection.
   let lo=15,hi=85
   const point=new T.Vector3()
   function projectedBounds(d){
     perspective.position.copy(direction).multiplyScalar(d).add(target)
     perspective.lookAt(target);perspective.updateMatrixWorld()
     const rect=[Infinity,Infinity,-Infinity,-Infinity]
     for(const c of corners){point.copy(c).project(perspective);rect[0]=Math.min(rect[0],point.x);rect[1]=Math.min(rect[1],point.y);rect[2]=Math.max(rect[2],point.x);rect[3]=Math.max(rect[3],point.y)}
     return rect
   }
   for(let i=0;i<24;i++){
     const d=(lo+hi)/2,b=projectedBounds(d)
     if(b[2]-b[0]<=1.9&&b[3]-b[1]<=1.9)hi=d;else lo=d
   }
   // Off-axis lens centering keeps the fit tight on shorter screens as
   // well as on square desktops. The camera used for picks is identical.
   const b=projectedBounds(hi)
   perspective.projectionMatrix.elements[8]+=(b[0]+b[2])/2
   perspective.projectionMatrix.elements[9]+=(b[1]+b[3])/2
   perspective.projectionMatrixInverse.copy(perspective.projectionMatrix).invert()
 }
 function draw(t){
   if(closed)return
   if(t-last<30){raf=requestAnimationFrame(draw);return}
   last=t
   let moving=false
   if(!canvas.clientWidth||!canvas.clientHeight){raf=requestAnimationFrame(draw);return}
   if(angle!==toAngle){
     const u=reduced?1:Math.min(1,Math.max(0,(t-turnedAt)/420))
     angle=u===1?toAngle:fromAngle+(toAngle-fromAngle)*u*u*(3-2*u)
     moving=u<1;fittedAspect=0
   }
   if(hint){
     const elapsed=t-start
     for(const [i,node] of route.entries())if(node.visible){
       const pulse=reduced||elapsed>2200?0:Math.max(0,Math.sin(elapsed*.009-i*.85))
       node.scale.setScalar(1+pulse*.48)
     }
     halo.rotation.y=reduced?0:Math.min(2200,elapsed)*.002
     if(!reduced&&elapsed<2200)moving=true
   }
   resize(canvas.clientWidth/canvas.clientHeight)
   const activeCamera=top?camera:perspective
   for(const [i,lamp] of flags.entries())lamp.scale.setScalar(i===active?1.23:.001)
   for(const [id,m] of models){
     const p=previous.get(id)
     m.g.visible=m.shade.visible=!!p
     if(!p)continue
     const elapsed=t-start
     const f=reduced?1:Math.max(0,Math.min(1,(elapsed-p.wait)/p.duration))
     const index=f*(p.steps.length-1),a=p.steps[Math.floor(index)],b=p.steps[Math.ceil(index)],k=index%1
     const [x,y,z]=a.map((n,i)=>n+(b[i]-n)*k)
     const arc=4*k*(1-k),hop=arc*(p.long?1.5:.46)
     const bounce=reduced||p.steps.length<2?0:Math.sin(Math.PI*2*k)*.068
     m.base.scale.set(1-bounce*.5,1+bounce,1-bounce*.5)
     m.base.rotation.x=(b[2]-a[2])*.055*arc
     m.g.position.set(x,y+hop,z)
     m.g.rotation.y=angle+.26
     m.shade.position.set(x,y+.011,z)
     m.shade.scale.setScalar(p.scale*(1-hop*.36))
     m.g.scale.setScalar(p.scale)
     m.base.rotation.z=-(b[0]-a[0])*.06*Math.sin(k*Math.PI)
     m.beacon.visible=p.lit
     if(p.lit&&!reduced)m.beacon.rotation.y=elapsed*.004
     m.beacon.position.y=1.7+(reduced?0:Math.sin(elapsed*.013)*.12)
     if(f<1||p.lit&&!reduced&&elapsed<1500)moving=true
   }
   w.draw(resize,activeCamera)
   for(const el of layer.children){
     const m=models.get(el.dataset.id)
     v.copy(m.g.position);v.y+=.94*m.g.scale.x;v.project(activeCamera)
     el.style.left=(50+v.x*50)+'%';el.style.top=(50-v.y*50)+'%'
   }
   if(moving)raf=requestAnimationFrame(draw)
 }
 function render(){cancelAnimationFrame(raf);last=-100;draw(performance.now())}
 function update(g,legal,rolled,recommended){
   const next=new Map(),cells=new Map()
   active=g.seats[g.turn].color
   for(const seat of g.seats){
     if(seat.left)continue
     seat.pieces.forEach((d,i)=>{
       const id=seat.color+'-'+i
       if(!models.has(id))models.set(id,pawn(seat.color))
       const [x,z]=ludoBoardPoint(seat.color,d,i),key=x+','+z
       if(!cells.has(key))cells.set(key,[])
       cells.get(key).push({x,z,id,d,i,color:seat.color,lit:seat.color===active&&legal.includes(i)})
     })
   }
   if(modern){let n=0;for(const list of cells.values()){if(!g.blockades)break;const shared=list.find(p=>p.d>=0&&p.d<=50&&!safeSquares.includes(square({color:p.color},p.d))&&list.filter(x=>x.color===p.color).length>=2);if(shared&&barriers[n]){const ring=barriers[n++];ring.visible=true;ring.position.set(shared.x,.39,shared.z)}}for(let i=n;i<barriers.length;i++)barriers[i].visible=false}
   for(const list of cells.values())list.forEach((p,j)=>{
     const {x,z,id,d,i,color}=p,n=list.length,old=previous.get(id)
     const cols=Math.ceil(Math.sqrt(n)),rows=Math.ceil(n/cols)
     p.at=[x+(j%cols-(cols-1)/2)*.98/cols,d<0?.53:d>50?.35:.29,z+(Math.floor(j/cols)-(rows-1)/2)*.98/cols]
     p.scale=n>1?1.08/cols:d<0?1.38:1
     p.steps=[];p.wait=0;p.duration=1
     if(old&&old.d!==d){
       const model=models.get(id);const partial=model?.g.visible?[model.g.position.x,model.g.position.y,model.g.position.z]:old.at;
       const interrupted=Math.max(0,Math.min(1,(performance.now()-start-old.wait)/old.duration))<1;
       p.steps.push(interrupted?partial:old.at);
       if(interrupted&&Math.hypot(partial[0]-old.at[0],partial[2]-old.at[2])>.1)p.steps.push(old.at);
       p.long=d<0||old.d<0
       if(!p.long)for(let q=old.d+1;q<d;q++){const [u,v]=ludoBoardPoint(color,q,i);p.steps.push([u,.32,v])}
       p.wait=(rolled?235:0)+(d<0?200:0)
       p.duration=p.long?355:Math.max(200,p.steps.length*98)
     }
     if(old&&old.d===d&&performance.now()-start<old.wait+old.duration){
       const model=models.get(id),partial=model?.g.visible?[model.g.position.x,model.g.position.y,model.g.position.z]:old.at;
       if(Math.hypot(partial[0]-p.at[0],partial[2]-p.at[2])>.06){p.steps.push(partial);p.duration=Math.max(105,old.wait+old.duration-(performance.now()-start));}
     }
     p.steps.push(p.at)
     next.set(id,p)
   })
   previous=next;start=performance.now()
   if(hint===recommended)render();else preview(recommended)
 }
 const resizeWatch=new ResizeObserver(render)
 resizeWatch.observe(canvas)
 return {update,preview,rotate(){
   fromAngle=angle;toAngle+=Math.PI/2;turnedAt=performance.now();render()
 },orient(color){if(!Number.isInteger(color)||color<0||color>3)return;let target=Math.PI-color*Math.PI/2;while(target-angle>Math.PI)target-=Math.PI*2;while(target-angle< -Math.PI)target+=Math.PI*2;fromAngle=angle;toAngle=target;turnedAt=performance.now();render()},setView(mode){if(!['3d','top','detail'].includes(mode))return viewMode;viewMode=mode;top=mode==='top';fittedAspect=0;render();return viewMode},toggle(){viewMode=top?'3d':'top';top=!top;fittedAspect=0;render();return top},destroy(){closed=true;resizeWatch.disconnect();cancelAnimationFrame(raf);for(const a of pawnAssets){a.geometry.dispose();a.material.dispose()}w.destroy()}}
}
