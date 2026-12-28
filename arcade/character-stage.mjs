import {avatarPortrait,characterFor,sanitizeLook} from './characters.mjs'
import {createAvatarFactory} from './avatar-model.mjs'

// The real avatar meshes are shared with game scenes. In crowded lobbies the
// same species silhouettes use fewer polygons/static vertex-colour batching;
// character changes re-render without waiting for another player to join.
export function createCharacterStage(container,players,{reduced=false,me=null,now=Date.now}={}){
 const T=window.THREE;let renderer,frame,done=false,current=players,objects=new Map()
 container.classList.add('character-stage')
 container.setAttribute('aria-label','Escenario de avatares en 3D')
 if(!T)return fallback()
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}
 catch{return fallback()}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5))
 container.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.1,150)
 scene.add(new T.HemisphereLight(0xfff8e4,0x847dc4,2.35))
 const key=new T.DirectionalLight(0xffeed8,2.9);key.position.set(-4,7,6)
 const rim=new T.DirectionalLight(0xb3cdff,1.25);rim.position.set(5,4,-6);scene.add(key,rim)
 const labels=document.createElement('div');labels.className='character-labels';container.appendChild(labels)
 const factory=createAvatarFactory(T,{merge:true})
 const pedestal=new T.CylinderGeometry(.82,.87,.12,24)
 const plinth=new T.MeshStandardMaterial({color:'#9da9b6',roughness:.55})
 const heroPlinth=new T.MeshStandardMaterial({color:'#ffd45c',roughness:.42,metalness:.08})
 const trimGeometry=new T.CylinderGeometry(.87,.88,.036,24)
 const trimMaterial=new T.MeshStandardMaterial({color:'#695bc0',roughness:.55})
 let cols=1,rows=1
 const lookKey=p=>JSON.stringify(sanitizeLook(p.look))
 function add(p){
   const o=factory.build(p.look,{lod:current.length>10?'low':'high'})
   const platform=new T.Mesh(pedestal,p.id===me?heroPlinth:plinth);platform.position.y=-.085;o.root.add(platform)
   const trim=new T.Mesh(trimGeometry,trimMaterial);trim.position.y=-.15;o.root.add(trim)
   scene.add(o.root)
   const label=document.createElement('span');label.textContent=p.name;labels.appendChild(label)
   return {...o,label,key:lookKey(p)}
 }
 function clear(){
   for(const o of objects.values()){scene.remove(o.root);o.label.remove();o.dispose()}
   objects.clear()
 }
 function fit(){
   if(!container.clientWidth||!container.clientHeight)return
   renderer.setSize(container.clientWidth,container.clientHeight,false)
   camera.aspect=container.clientWidth/container.clientHeight
   const tangent=Math.tan(camera.fov*Math.PI/360)
   const width=2.04*(cols-1)+2.1,height=1.32*(rows-1)+2.65
   let dist=Math.max(4.55,width*.54/(tangent*camera.aspect),height*.62/tangent)
   const bounds=[...objects.values()].map(o=>new T.Box3().setFromObject(o.root)),point=new T.Vector3()
   // Perspective makes the front row larger. Fit actual projected meshes (and
   // their name margins), not a guessed planar grid width.
   for(let i=0;i<5;i++){
     camera.position.set(cols===1?.6:0,1.02+dist*(rows>1?.58:.22),dist*.92)
     camera.lookAt(0,rows>1?.58:1.04,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
     let edge=0
     for(const box of bounds)for(const x of [box.min.x,box.max.x])for(const y of [box.min.y-.10,box.max.y])for(const z of [box.min.z,box.max.z]){
       point.set(x,y,z).project(camera);edge=Math.max(edge,Math.abs(point.x),Math.abs(point.y))
     }
     if(edge<.91)break
     if(i<4)dist*=Math.min(1.4,Math.max(1.045,edge/.88))
   }
 }
 function layout(){
   clear()
   cols=Math.max(1,Math.min(6,Math.ceil(Math.sqrt(current.length*1.3))));rows=Math.max(1,Math.ceil(current.length/cols))
   current.forEach((p,i)=>{
     const o=add(p)
     o.root.position.set((i%cols-(cols-1)/2)*2.03,0,(Math.floor(i/cols)-(rows-1)/2)*2.18)
     objects.set(p.id,o)
   })
   fit()
 }
 const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(fit):null
 ro?.observe(container);if(!ro)window.addEventListener('resize',fit)
 layout()
 let last=0;const v=new T.Vector3()
 function draw(t){
   if(done)return
   frame=requestAnimationFrame(draw)
   if(document.hidden||t-last<(current.length>16?66:current.length>8?45:32))return
   last=t;const s=t/1000
   for(const [i,p] of current.entries()){
     const o=objects.get(p.id);if(!o)continue
     const age=now()-(p.emote?.at||0),emote=!reduced&&age<4500?p.emote.kind:null
     o.body.position.y=reduced?0:.035*Math.sin(s*2+i*.8)
     o.body.rotation.set(0,0,0)
     const sway=reduced||emote?0:Math.sin(s*1.7+i*2.1)
     o.head.rotation.y=.105*sway
     o.head.rotation.z=.035*sway
     o.body.rotation.y=.055*sway
     o.arms.forEach(a=>{a.rotation.x=0;a.rotation.z=0});o.legs.forEach(a=>{a.rotation.x=0;a.rotation.z=0})
     if(emote==='dance'){
       o.body.rotation.z=Math.sin(s*9)*.2
       o.arms.forEach((a,j)=>a.rotation.z=(j%2?1:-1)*(.8+Math.sin(s*9+j)*.45))
       o.body.position.y=Math.abs(Math.sin(s*9))*.18
       o.legs.forEach((a,j)=>a.rotation.x=Math.sin(s*9+j)*.15)
     }
     if(emote==='wave'&&o.arms.length)o.arms[Math.min(1,o.arms.length-1)].rotation.z=2+Math.sin(s*12)*.5
     if(emote==='jump'){
       const u=(age%820)/820,h=4*u*(1-u)
       o.body.position.y=.86*h
       o.arms.forEach((arm,j)=>arm.rotation.z=(j?1:-1)*1.6*h)
       o.legs.forEach((leg,j)=>leg.rotation.x=(j?1:-1)*.43*h)
     }
     if(emote==='spin')o.body.rotation.y=age*.006
     v.set(o.root.position.x,-.16,o.root.position.z+.42).project(camera)
     o.label.style.left=(v.x*.5+.5)*100+'%';o.label.style.top=(-v.y*.5+.5)*100+'%'
   }
   renderer.render(scene,camera)
 }
 frame=requestAnimationFrame(draw)
 return {
   update(ps){
     const changed=ps.length!==current.length||ps.some((v,i)=>v.id!==current[i]?.id||lookKey(v)!==objects.get(v.id)?.key)
     current=ps
     if(changed)layout()
     else for(const p of ps){const o=objects.get(p.id);if(o&&o.label.textContent!==p.name)o.label.textContent=p.name}
   },
   destroy(){
     done=true;cancelAnimationFrame(frame);ro?.disconnect();if(!ro)window.removeEventListener('resize',fit)
     clear();factory.dispose();pedestal.dispose();trimGeometry.dispose();plinth.dispose();heroPlinth.dispose();trimMaterial.dispose()
     renderer.dispose();renderer.domElement.remove();labels.remove()
   }
 }
 function fallback(){
   container.innerHTML='';const prev=container.style.overflowY;container.style.overflowY='auto'
   const list=document.createElement('div')
   Object.assign(list.style,{display:'flex',alignItems:'center',justifyContent:'center',flexWrap:'wrap',minHeight:'100%',padding:'10px',gap:'8px'})
   container.appendChild(list)
   let signature=''
   const draw=ps=>{
     const sig=JSON.stringify(ps.map(p=>[p.id,p.name,sanitizeLook(p.look)]))
     if(sig===signature)return;signature=sig;list.innerHTML=''
     for(const p of ps){
       const el=document.createElement('span');el.className='character-fallback'
       Object.assign(el.style,{display:'inline-grid',justifyItems:'center',alignItems:'center',margin:0,padding:'8px',gap:'5px',maxWidth:ps.length===1?'166px':'108px'})
       const pic=document.createElement('img');pic.src=avatarPortrait(p.look);pic.alt=characterFor(p.look).name
       Object.assign(pic.style,{width:ps.length===1?'130px':ps.length>12?'48px':'70px',height:ps.length===1?'130px':ps.length>12?'48px':'70px',borderRadius:'14px'})
       const caption=document.createElement('b');caption.textContent=p.name;caption.style.fontSize='12px';caption.style.overflowWrap='anywhere'
       el.append(pic,caption);list.appendChild(el)
     }
   };draw(players)
   return {update:draw,destroy(){container.innerHTML='';container.style.overflowY=prev}}
 }
}
