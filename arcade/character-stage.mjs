import {stage as makeSoftwareStage} from './world.mjs'
import {avatarPortrait,avatarThumbnail,characterFor,sanitizeLook} from './characters.mjs'
import {createAvatarFactory} from './avatar-model.mjs'
import {AVATAR_EMOTES,AVATAR_EMOTE_MS,createAvatarAnimator} from './avatar-animation.mjs'

// The real avatar meshes are shared with game scenes. In crowded lobbies the
// same species silhouettes use fewer polygons/static vertex-colour batching;
// character changes re-render without waiting for another player to join.
export function createCharacterStage(container,players,{reduced=false,me=null,now=Date.now}={}){
 const T=window.THREE;let renderer,frame,done=false,current=players,objects=new Map()
 const profile=container.classList.contains('profile-stage')
 reduced=reduced||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const localEmotes=new Map()
 function getEmote(p){const local=localEmotes.get(p.id);return local&&local.at>=(p.emote?.at||0)?local:p.emote}
 function rememberEmote(id,kind){if(!AVATAR_EMOTES.includes(kind)||!current.some(p=>p.id===id))return false;localEmotes.set(id,{kind,at:now()});return true}
 container.classList.add('character-stage')
 container.setAttribute('aria-label','Escenario de avatares en 3D')
 if(!T)return fallback()
 let software=null
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:profile?'high-performance':'low-power'})}
 catch{
   // A single avatar is light enough to animate the real mesh even when
   // the browser lacks WebGL. Large rooms retain the inexpensive thumbnail fallback.
   if(!profile||players.length!==1)return fallback()
   try{
     const canvas=document.createElement('canvas');
     if(!canvas.getContext?.('2d'))return fallback();
     Object.assign(canvas.style,{width:'100%',height:'100%',display:'block',background:'transparent'});
     software=makeSoftwareStage(canvas,'#e3ccff',true);
     canvas.style.background='transparent';
     renderer={domElement:canvas,setPixelRatio(){},setSize(){},render(scene,camera){software.draw(null,camera)},dispose(){software.destroy()}};
   }catch{return fallback()}
 }
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,profile?2:1.5))
 container.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-hidden','true')
 const scene=software?.scene||new T.Scene(),camera=new T.PerspectiveCamera(profile?21:38,1,.1,150)
 scene.add(new T.HemisphereLight(0xfff8e4,0x847dc4,2.35))
 const key=new T.DirectionalLight(0xffeed8,2.9);key.position.set(-4,7,6)
 const rim=new T.DirectionalLight(0xb3cdff,1.25);rim.position.set(5,4,-6);scene.add(key,rim)
 const labels=document.createElement('div');labels.className='character-labels';container.appendChild(labels)
 const factory=createAvatarFactory(T,{merge:!software})
 const pedestal=new T.CylinderGeometry(.82,.87,.12,24)
 const plinth=new T.MeshStandardMaterial({color:'#9da9b6',roughness:.55})
 const heroPlinth=new T.MeshStandardMaterial({color:'#ffd45c',roughness:.42,metalness:.08})
 const trimGeometry=new T.CylinderGeometry(.87,.88,.036,24)
 const trimMaterial=new T.MeshStandardMaterial({color:'#695bc0',roughness:.55})
 let cols=1,rows=1,viewYaw=0
 const lookKey=p=>JSON.stringify(sanitizeLook(p.look))
 function add(p){
   const o=factory.build(p.look,{lod:current.length>10?'low':'high'})
   const platform=new T.Mesh(pedestal,p.id===me?heroPlinth:plinth);platform.position.y=-.085;o.root.add(platform)
   const trim=new T.Mesh(trimGeometry,trimMaterial);trim.position.y=-.15;o.root.add(trim)
   scene.add(o.root)
   const label=document.createElement('span');label.textContent=p.name;labels.appendChild(label)
   return {...o,label,key:lookKey(p),neutralBounds:new T.Box3().setFromObject(o.root),animate:createAvatarAnimator(o,{reduced})}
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
   if(profile&&objects.size===1){
     const o=objects.values().next().value
     o.root.updateMatrixWorld(true)
     // Frame the neutral pose itself rather than the lobby grid, including
     // an emote's jump clearance and a little label room beneath the platform.
     const box=o.neutralBounds
     const yMid=(box.min.y+box.max.y+.38)/2
     const width=box.max.x-box.min.x+.36,height=box.max.y-box.min.y+.4
     let dist=Math.max(2.5,width*.52/(tangent*camera.aspect),height*.51/tangent)
     const point=new T.Vector3()
     for(let i=0;i<8;i++){
       camera.position.set(.16,yMid+dist*.08,dist)
       camera.lookAt(0,yMid,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
       let edge=0
       for(const x of [box.min.x-.16,box.max.x+.16])for(const y of [box.min.y-.13,box.max.y+.38])for(const z of [box.min.z,box.max.z]){
         point.set(x,y,z).project(camera);edge=Math.max(edge,Math.abs(point.x),Math.abs(point.y))
       }
       if(edge<.94)break
       dist*=Math.min(1.35,Math.max(1.04,edge/.92))
     }
     return
   }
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
   cols=Math.max(1,Math.min(6,current.length,Math.ceil(Math.sqrt(current.length*1.3))));rows=Math.max(1,Math.ceil(current.length/cols))
   current.forEach((p,i)=>{
     const o=add(p)
     o.root.position.set((i%cols-(cols-1)/2)*2.03,0,(Math.floor(i/cols)-(rows-1)/2)*2.18)
     if(profile)o.root.rotation.y=viewYaw;objects.set(p.id,o)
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
   if(document.hidden||t-last<(reduced?100:profile?(software?48:16):current.length>16?66:current.length>8?45:32))return
   last=t;const s=t/1000
   for(const [i,p] of current.entries()){
     const o=objects.get(p.id);if(!o)continue
     const emote=getEmote(p),age=now()-(emote?.at||0)
     o.animate(s,age,emote?.kind,i)
     v.set(o.root.position.x,-.16,o.root.position.z+.42).project(camera)
     o.label.style.left=(v.x*.5+.5)*100+'%';o.label.style.top=(profile?Math.min(89,(-v.y*.5+.5)*100):(-v.y*.5+.5)*100)+'%'
   }
   renderer.render(scene,camera)
 }
 frame=requestAnimationFrame(draw)
 return {
   playEmote:rememberEmote,
   rotateView(delta){if(!profile||!Number.isFinite(delta))return false;viewYaw+=delta;for(const o of objects.values())o.root.rotation.y=viewYaw;return true},
   update(ps){
     const changed=ps.length!==current.length||ps.some((v,i)=>v.id!==current[i]?.id||lookKey(v)!==objects.get(v.id)?.key)
     current=ps;for(const id of localEmotes.keys())if(!ps.some(p=>p.id===id))localEmotes.delete(id)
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
   const displayed=new Map(),seen=new Map()
   function animateFallback(p){
     const pic=displayed.get(p.id),emote=getEmote(p),age=now()-(emote?.at||0)
     if(!pic||!emote||!AVATAR_EMOTES.includes(emote.kind)||age<0||age>=AVATAR_EMOTE_MS||seen.get(p.id)===emote.at)return
     seen.set(p.id,emote.at);pic.getAnimations?.().forEach(a=>a.cancel())
     const frames={
       dance:['rotate(-13deg) translate(-8px,-7px)','rotate(13deg) translate(8px,-7px)'],
       wave:['rotate(-11deg) translateY(-2px)','rotate(18deg) translateY(-8px)'],
       jump:['translateY(0) scale(1.08,.92)','translateY(-24px) scale(.95,1.07)'],
       spin:['rotateY(0deg)','rotateY(360deg)'],
       cheer:['translateY(-6px) scale(1.05)','translateY(-17px) scale(1.13)'],
       heart:['scale(.98)','scale(1.12)'],salute:['rotate(0deg)','rotate(-10deg) translateY(-4px)'],
       shrug:['translateY(2px) scale(1.02,.98)','rotate(12deg) translateY(-5px)'],
       shuffle:['translateX(-16px) rotate(-9deg)','translateX(16px) rotate(9deg)'],
       moonwalk:['translateX(-20px) rotate(-5deg)','translateX(20px) rotate(-5deg)'],dab:['rotate(-24deg)','rotate(12deg)'],laugh:['scale(1.05,.92)','scale(.95,1.08)'],bow:['rotateX(0deg)','rotateX(38deg)'],flex:['scale(1)','scale(1.15)']
     }[emote.kind]
     if(reduced){pic.style.outline='3px solid #ffd45c';setTimeout(()=>{pic.style.outline=''},Math.max(0,AVATAR_EMOTE_MS-age));return}
     pic.animate?.([{transform:frames[0]},{transform:frames[1]},{transform:frames[0]}],{duration:emote.kind==='spin'?1200:760,iterations:Math.max(1,Math.ceil((AVATAR_EMOTE_MS-age)/760)),easing:'ease-in-out'})
   }
   const draw=ps=>{
     current=ps
     const sig=JSON.stringify(ps.map(p=>[p.id,p.name,sanitizeLook(p.look)]))
     if(sig===signature){ps.forEach(animateFallback);return};signature=sig;list.innerHTML='';displayed.clear();seen.clear()
     for(const p of ps){
       const el=document.createElement('span');el.className='character-fallback'
       Object.assign(el.style,{display:'inline-grid',justifyItems:'center',alignItems:'center',margin:0,padding:'8px',gap:'5px',maxWidth:profile?'230px':ps.length===1?'166px':'108px'})
       const pic=document.createElement('img');pic.src=avatarThumbnail(p.look);pic.onerror=()=>{pic.onerror=null;pic.src=avatarPortrait(p.look)};pic.alt=characterFor(p.look).name
       Object.assign(pic.style,{width:profile?'min(180px,45vw)':ps.length===1?'130px':ps.length>12?'48px':'70px',height:profile?'min(180px,45vw)':ps.length===1?'130px':ps.length>12?'48px':'70px',borderRadius:'14px'})
       const caption=document.createElement('b');caption.textContent=p.name;caption.style.fontSize='12px';caption.style.overflowWrap='anywhere'
       el.append(pic,caption);list.appendChild(el);displayed.set(p.id,pic);animateFallback(p)
     }
   };draw(players)
   return {playEmote(id,kind){if(!rememberEmote(id,kind))return false;seen.delete(id);const p=current.find(x=>x.id===id);if(p)animateFallback(p);return true},rotateView(){return false},update:draw,destroy(){container.innerHTML='';container.style.overflowY=prev}}
 }
}
