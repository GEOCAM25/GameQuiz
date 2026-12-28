import {studioMaterial} from './studio.mjs'
// Shared low-poly stage. Static props use one instanced draw per mesh/material.
export function stage(canvas,sky,ortho=false){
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
 function batch(){
   if(!gl)return
   fixed.updateMatrixWorld(true)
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
 let width,height
 function draw(resize,active=camera){
   if(canvas.clientWidth!==width||canvas.clientHeight!==height){
     width=canvas.clientWidth;height=canvas.clientHeight
     if(!width||!height)return
     const ratio=Math.min(devicePixelRatio||1,gl?1.8:Math.min(1.4,940/Math.max(width,height)))
     if(gl){gl.setPixelRatio(ratio);gl.setSize(width,height,false)}
     else{canvas.width=width*ratio;canvas.height=height*ratio}
     camera.aspect=width/height
     if(!ortho)camera.fov=Math.max(52,Math.min(74,48/camera.aspect))
     resize?.(camera.aspect);camera.updateProjectionMatrix()
   }
   if(gl)gl.render(scene,active)
   else paint(software,scene,active,T,active.isOrthographicCamera)
 }
 function destroy(){
   for(const g of Object.values(forms))g.dispose()
   for(const m of materials.values())m.dispose()
   batches.forEach(m=>m.dispose());gl?.dispose()
 }
 return {scene,T,camera,group,box,disc,shape,orb,fixed,draw,batch,destroy,webgl:!!gl}
}

// Project the same 3D vertices and depth-sort triangles on devices without WebGL.
function paint(ctx,scene,camera,T,ortho){
 const w=ctx.canvas.width/2,h=ctx.canvas.height/2
 if(!ctx.frame||ctx.frame.width!==w*2||ctx.frame.height!==h*2){
   ctx.frame=ctx.createImageData(w*2,h*2)
   ctx.pixels=new Uint32Array(ctx.frame.data.buffer)
   ctx.depth=new Float32Array(w*h*4)
 }
 const {pixels,depth}=ctx
 pixels.fill(0);depth.fill(Infinity)
 camera.updateMatrixWorld();scene.updateMatrixWorld()
 const M=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 const v=new T.Vector3(),normal=new T.Vector3(),eye=camera.getWorldDirection(new T.Vector3()).negate(),L=new T.Vector3(-.5,.86,.32).normalize()
 const keyEye=L.dot(eye)
 scene.traverseVisible(m=>{
   if(!m.isMesh)return
   const mat=new T.Matrix4().multiplyMatrices(M,m.matrixWorld),G=m.geometry
   const pts=[],pos=G.attributes.position,idx=G.index?.array
   const center=v.setFromMatrixPosition(m.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
   if(camera.far<200&&!ortho&&(center.z>10||center.z< -camera.far*.7))return
   for(let i=0;i<pos.count;i++){
     v.fromBufferAttribute(pos,i).applyMatrix4(mat)
     pts.push([(1+v.x)*w,(1-v.y)*h,v.z])
   }
   const color=m.material.color.clone().convertLinearToSRGB()
   const normalMatrix=new T.Matrix3().getNormalMatrix(m.matrixWorld)
   const gloss=1-(m.material.roughness??.75)
   for(let i=0;i<(idx?.length||pts.length);i+=3){
     const j=idx?idx[i]:i,a=pts[j],b=pts[idx?idx[i+1]:i+1],c=pts[idx?idx[i+2]:i+2]
     if(Math.max(a[2],b[2],c[2])>1||Math.max(a[1],b[1],c[1])<0||Math.min(a[1],b[1],c[1])>2*h||Math.max(a[0],b[0],c[0])<0||Math.min(a[0],b[0],c[0])>2*w)continue
     if((b[0]-a[0])*(c[1]-a[1])>=(c[0]-a[0])*(b[1]-a[1]))continue
     normal.fromBufferAttribute(G.attributes.normal,j).applyNormalMatrix(normalMatrix)
     const ndl=normal.dot(L),face=Math.max(0,normal.dot(eye))
     const s=198+58*Math.max(0,ndl)+26*normal.y
     const shine=gloss*(44*(1-face)**3+90*Math.max(0,2*ndl*face-keyEye)**14)
     const rgb=0xff000000|(Math.min(255,color.b*s+shine+8)<<16)|(Math.min(255,color.g*s+shine)<<8)|Math.min(255,color.r*s+shine)
     triangle(a,b,c,rgb,pixels,depth,2*w,2*h)
   }
 })
 ctx.putImageData(ctx.frame,0,0)
}

// Scanline depth buffer. Interpolate NDC depth in screen space. Large surfaces
// must not obscure the player or the obstacles even on CPU-only browsers.
function triangle(a,b,c,col,out,depth,W,H){
 const dx1=b[0]-a[0],dx2=c[0]-a[0],dy1=b[1]-a[1],dy2=c[1]-a[1]
 const det=dx1*dy2-dx2*dy1
 if(det>=-1e-7)return
 const dzdx=((b[2]-a[2])*dy2-(c[2]-a[2])*dy1)/det
 const dzdy=(dx1*(c[2]-a[2])-dx2*(b[2]-a[2]))/det
 if(a[1]>b[1]){const t=a;a=b;b=t}
 if(b[1]>c[1]){const t=b;b=c;c=t}
 if(a[1]>b[1]){const t=a;a=b;b=t}
 const top=Math.max(0,Math.ceil(a[1])),bottom=Math.min(H,Math.ceil(c[1]))
 for(let y=top;y<bottom;y++){
   const l=y<b[1]?a:b,r=y<b[1]?b:c
   const x1=a[0]+(c[0]-a[0])*(y-a[1])/(c[1]-a[1])
   const x2=l[0]+(r[0]-l[0])*(y-l[1])/(r[1]-l[1])
   const start=Math.max(0,Math.ceil(Math.min(x1,x2))),end=Math.min(W,Math.ceil(Math.max(x1,x2)))
   let z=a[2]+(y-a[1])*dzdy+(start-a[0])*dzdx
   for(let i=y*W+start,last=y*W+end;i<last;i++,z+=dzdx)if(z<depth[i]){depth[i]=z;out[i]=col}
 }
}
