import {studioMaterial} from './studio.mjs'
// Shared low-poly stage. Static props use one instanced draw per mesh/material.
export function stage(canvas,sky,ortho=false,options={}){
 const T=window.THREE,scene=new T.Scene(),camera=ortho?new T.OrthographicCamera(-1,1,1,-1,.1,4000):new T.PerspectiveCamera(59,1,.1,125)
 let gl
 try{
  const ctx=canvas.getContext('webgl2',{antialias:true,alpha:true})||canvas.getContext('webgl',{antialias:true,alpha:true})
  if(ctx)gl=new T.WebGLRenderer({canvas,context:ctx,antialias:true,alpha:true})
 }catch{}
 const software=gl?null:canvas.getContext('2d')
 const materials=new Map()
 const forms={box:new T.BoxGeometry(),orb:new T.SphereGeometry(1,gl?20:9,gl?13:6),disc:new T.CylinderGeometry(1,1,1,gl?32:10),cone:new T.ConeGeometry(1,1,9),rock:new T.DodecahedronGeometry(1)}
 const light=new T.DirectionalLight(0xfff1d8,1.85)
 light.position.set(-4,8,3)
 const rim=new T.DirectionalLight(0x9fcdff,1.1)
 rim.position.set(4,3,-6)
 scene.add(new T.HemisphereLight(0xfffaff,0xa8a5ed,1.86),light,rim)
 if(!ortho)scene.fog=new T.Fog(sky,29,92)
 canvas.style.background='linear-gradient('+sky+', #f8faff 65%,#a4ebff)'
 function group(x=0,y=0,z=0,parent=scene){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
 }
 const fixed=group()
 function shape(type,color,x,y,z,w,h,d,parent=fixed){
  const key=type+':'+color
  if(!materials.has(key)){
   const roughness=type==='orb'?.34:type==='disc'||type==='cone'?.49:.78
   materials.set(key,studioMaterial(T,{color,roughness}))
  }
  const m=new T.Mesh(forms[type],materials.get(key))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
  return m
 }
 const box=(...args)=>shape('box',...args),orb=(...args)=>shape('orb',...args),disc=(...args)=>shape('disc',...args)
 const batches=[]
 // The 2D fallback reuses projection and lighting storage across meshes.
 const scratch=software?{
   model:new T.Matrix4(),view:new T.Matrix4(),normal:new T.Matrix3(),
   point:new T.Vector3(),axis:new T.Vector3(),eye:new T.Vector3(),sun:new T.Vector3(-.5,.86,.32).normalize(),
   bounds:new T.Frustum(),vertices:[],colors:new WeakMap()
 }:null
 function batch(){
   fixed.updateMatrixWorld(true)
   if(!gl){
     fixed.traverse(mesh=>{mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false})
     return
   }
   const sets=new Map()
   fixed.traverse(m=>{
     if(!m.isMesh)return
     const key=m.geometry.uuid+m.material.uuid
     if(!sets.has(key))sets.set(key,[])
     sets.get(key).push(m)
   })
   for(const list of sets.values()){
     const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
     list.forEach((source,index)=>m.setMatrixAt(index,source.matrixWorld))
     scene.add(m);batches.push(m)
   }
   fixed.clear()
 }
 let width,height,quality=1,slow=0,fast=0,lastCost=0,externalQuality=1
 // Opt-in per scene; defaults stay unchanged for all older games.
 function setQuality(value){
   const next=Number.isFinite(value)?Math.min(1,Math.max(.55,value)):1;
   if(Math.abs(next-externalQuality)>.015){externalQuality=next;width=undefined}
   return externalQuality;
 }
 function adapt(cost){
   lastCost=lastCost ? .86*lastCost+.14*cost : cost
   slow=lastCost>31?slow+1:0
   fast=lastCost<14?fast+1:0
   const next=slow>=12?Math.max(.65,quality-.15):fast>=70?Math.min(1,quality+.10):quality
   if(next!==quality){width=undefined;quality=next;slow=fast=0}
 }
 function draw(resize,active=camera){
   if(canvas.clientWidth!==width||canvas.clientHeight!==height){
     width=canvas.clientWidth;height=canvas.clientHeight
     if(!width||!height)return
     const maxPixels=ortho?1320000:790000
     const hardwareRatio=Math.min(devicePixelRatio||1,1.9);
     const ratio=gl?Math.max(.55,hardwareRatio*externalQuality):Math.min(devicePixelRatio||1,2,Math.sqrt(maxPixels/(width*height)))*quality;
     if(options.trackQuality)canvas.dataset.renderScale=ratio.toFixed(2);
     if(gl){gl.setPixelRatio(ratio);gl.setSize(width,height,false)}
     else{canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio))}
     camera.aspect=width/height
     if(!ortho)camera.fov=Math.max(52,Math.min(74,48/camera.aspect))
     resize?.(camera.aspect);camera.updateProjectionMatrix()
   }
   if(gl)gl.render(scene,active)
   else{const start=performance.now();paint(software,scene,active,scratch);adapt(performance.now()-start)}
 }
 function destroy(){
   for(const g of Object.values(forms))g.dispose()
   for(const m of materials.values())m.dispose()
   batches.forEach(m=>m.dispose());gl?.dispose()
 }
 return {scene,T,camera,group,box,disc,shape,orb,fixed,draw,batch,destroy,setQuality,webgl:!!gl}
}

// Draw the same geometry with interpolated vertex lighting and a depth buffer
// when the browser does not expose WebGL.
function paint(ctx,scene,camera,scratch){
 const W=ctx.canvas.width,H=ctx.canvas.height,w=W/2,h=H/2
 if(!ctx.frame||ctx.frame.width!==W||ctx.frame.height!==H){
   ctx.frame=ctx.createImageData(W,H)
   ctx.pixels=new Uint32Array(ctx.frame.data.buffer)
   ctx.depth=new Float32Array(W*H)
 }
 const {pixels,depth}=ctx
 pixels.fill(0);depth.fill(Infinity)
 camera.updateMatrixWorld();scene.updateMatrixWorld()
 const {view,model,normal,point,axis,eye,sun,bounds,vertices,colors}=scratch
 view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 bounds.setFromProjectionMatrix(view)
 camera.getWorldDirection(eye).negate()
 const keyEye=sun.dot(eye)
 scene.traverseVisible(mesh=>{
   if(!mesh.isMesh||!bounds.intersectsObject(mesh))return
   const geometry=mesh.geometry,pos=geometry.attributes.position,norm=geometry.attributes.normal,idx=geometry.index?.array
   const mat=mesh.material
   let color=colors.get(mat)
   if(!color){color=mat.color.clone().convertLinearToSRGB();colors.set(mat,color)}else if(mat.userData?.dynamicColor)color.copy(mat.color).convertLinearToSRGB();
   const gloss=1-(mat.roughness??.75)
   normal.getNormalMatrix(mesh.matrixWorld)
   model.multiplyMatrices(view,mesh.matrixWorld)
   for(let i=0;i<pos.count;i++){
     const v=vertices[i]??(vertices[i]=[0,0,0,0,0,0])
     point.fromBufferAttribute(pos,i).applyMatrix4(model)
     v[0]=(1+point.x)*w;v[1]=(1-point.y)*h;v[2]=point.z
     axis.fromBufferAttribute(norm,i).applyNormalMatrix(normal)
     const ndl=axis.dot(sun),face=Math.max(0,axis.dot(eye))
     const light=183+62*Math.max(0,ndl)+27*axis.y
     const edge=1-face
     let shine=Math.min(1,Math.max(0,2*ndl*face-keyEye))
     shine*=shine;shine*=shine;shine*=shine;shine*=shine
     const spec=gloss*(58*edge*edge*edge+122*shine)
     v[3]=Math.min(255,color.r*light+spec)
     v[4]=Math.min(255,color.g*light+spec)
     v[5]=Math.min(255,color.b*light+spec+10)
   }
   for(let i=0;i<(idx?.length??pos.count);i+=3){
     const a=vertices[idx?idx[i]:i],b=vertices[idx?idx[i+1]:i+1],c=vertices[idx?idx[i+2]:i+2]
     if(Math.max(a[2],b[2],c[2])>1||Math.max(a[1],b[1],c[1])<0||Math.min(a[1],b[1],c[1])>H||Math.max(a[0],b[0],c[0])<0||Math.min(a[0],b[0],c[0])>W)continue
     if((b[0]-a[0])*(c[1]-a[1])>=(c[0]-a[0])*(b[1]-a[1]))continue
     triangle(a,b,c,pixels,depth,W,H)
   }
 })
 ctx.putImageData(ctx.frame,0,0)
}

function triangle(a,b,c,out,depth,W,H){
 if(a[1]>b[1]){const t=a;a=b;b=t}
 if(b[1]>c[1]){const t=b;b=c;c=t}
 if(a[1]>b[1]){const t=a;a=b;b=t}
 const top=Math.max(0,Math.ceil(a[1])),bottom=Math.min(H,Math.ceil(c[1]))
 if(bottom<=top)return
 const dx1=b[0]-a[0],dx2=c[0]-a[0],dy1=b[1]-a[1],dy2=c[1]-a[1]
 const det=dx1*dy2-dx2*dy1
 if(Math.abs(det)<1e-7)return
 const dzdx=((b[2]-a[2])*dy2-(c[2]-a[2])*dy1)/det
 const dzdy=(dx1*(c[2]-a[2])-dx2*(b[2]-a[2]))/det
 const flat=a[3]===b[3]&&b[3]===c[3]&&a[4]===b[4]&&b[4]===c[4]&&a[5]===b[5]&&b[5]===c[5]
 const col=0xff000000|(a[5]<<16)|(a[4]<<8)|a[3]
 const dr1=b[3]-a[3],dr2=c[3]-a[3],dg1=b[4]-a[4],dg2=c[4]-a[4],db1=b[5]-a[5],db2=c[5]-a[5]
 const dr=(dr1*dy2-dr2*dy1)/det,dg=(dg1*dy2-dg2*dy1)/det,db=(db1*dy2-db2*dy1)/det
 for(let y=top;y<bottom;y++){
   const l=y<b[1]?a:b,r=y<b[1]?b:c
   const x1=a[0]+dx2*(y-a[1])/dy2
   const x2=l[0]+(r[0]-l[0])*(y-l[1])/(r[1]-l[1])
   const start=Math.max(0,Math.ceil(Math.min(x1,x2))),end=Math.min(W,Math.ceil(Math.max(x1,x2)))
   let z=a[2]+(y-a[1])*dzdy+(start-a[0])*dzdx
   const last=y*W+end
   if(flat){
     for(let i=y*W+start;i<last;i++,z+=dzdx)if(z<depth[i]){depth[i]=z;out[i]=col}
   }else{
     const u=((start-a[0])*dy2-(y-a[1])*dx2)/det,v=(dx1*(y-a[1])-dy1*(start-a[0]))/det
     let red=a[3]+u*dr1+v*dr2,green=a[4]+u*dg1+v*dg2,blue=a[5]+u*db1+v*db2
     for(let i=y*W+start;i<last;i++,z+=dzdx,red+=dr,green+=dg,blue+=db){
       if(z<depth[i]){depth[i]=z;out[i]=0xff000000|(blue<<16)|(green<<8)|red}
     }
   }
 }
}
