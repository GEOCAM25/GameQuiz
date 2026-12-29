import {stage} from './world.mjs'
import {buildVehicle} from './garage.mjs'
import {district} from './roadside.mjs'

// A common, metre-sampled centre line drives physics, painted strips, cameras and map.
export function grandPrixScene(canvas,track){
 const w=stage(canvas,track.sky[1]),{T,group,box,disc,shape,orb,scene,camera,fixed}=w
 const N=track.length,theme=track.theme||'beach',city=theme==='city'
 const colors=['#19e3bd','#ffbb12','#4a3de9','#edfaff','#ff389a','#fa1e37']
 const chunks=[],strips=[],cars=[],guides=[]
 const wrap=d=>((d%N)+N)%N
 const cream='#faf6df',ink='#162137',red='#ed3148'
 canvas.style.background='linear-gradient('+track.sky[0]+','+track.sky[1]+' 32%,'+track.sky[2]+' 49%,'+track.turf[0]+' 52%)'
 camera.far=190;camera.near=.16
 scene.fog=new T.Fog(track.sky[1],46,151)
 function pose(d,x=0){
  const p=track.sample(d)
  return {x:p.x-p.dz*x,z:p.z+p.dx*x,angle:Math.atan2(-p.dx,-p.dz)}
 }
 function anchor(d,x=0){
  const p=pose(d,x),g=group(p.x,0,p.z,fixed)
  g.rotation.y=p.angle;chunks.push({d,g});return g
 }
 // Build strips from the exact normals at both ends, avoiding open seams on tight turns.
 function strip(left,right,y,color,skip=()=>false){
  const points=[],ids=[]
  for(let i=0;i<=N;i++){
   for(const x of [left,right]){
    const p=pose(i,x);points.push(p.x,y,p.z)
   }
   if(i&& !skip(i-1)){const j=2*i;ids.push(j-2,j-1,j,j,j-1,j+1)}
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(ids);geo.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({color,side:T.DoubleSide})
  const m=new T.Mesh(geo,mat);scene.add(m);strips.push(m)
 }
 if(w.webgl){
  strip(-5.6,5.6,0,city?'#313449':'#444856')
  for(const s of [-1,1]){
   const band=(a,b,y,c,skip)=>strip(s<0?-b:a,s<0?-a:b,y,c,skip)
   band(5.4,5.59,.012,cream)
   band(5.61,6.35,.014,red,i=>i%6<3)
   band(5.61,6.35,.014,cream,i=>i%6>=3)
   band(6.35,9.4,-.014,theme==='beach'?'#eec58d':city?'#95695b':'#b58454')
   band(1.8,2.06,.006,'#393d4a',i=>Math.abs(track.at(i).curve)<.016)
  }
 }
 function grandstand(g,s,i){
   for(let j=0;j<5;j++){
    box('#3f566d',s*(11+j*1.4),.54+j*.57,0,1.48,1,15.96,g)
    for(let k=0;k<8;k++){
     const x=s*(11+j*1.4),z=k*1.94-6.8
     box(colors[(i+k+2*j)%6],x,1.42+j*.57,z,.64,.92,.86,g)
     box('#ffbc83',x,1.97+j*.57,z,.41,.37,.41,g)
    }
   }
   for(const z of [-7,7])box(ink,s*17,4.2,z,.28,8.4,.29,g)
   box(cream,s*13.6,8,0,10,.24,16.04,g).rotation.z=-s*.08
   box(red,s*8.6,8.4,0,.18,.55,16,g)
 }
 function pit(g){
   box('#e6e8e3',-15,3,0,8,6,15.98,g)
   for(const k of [-5,0,5]){
    box(ink,-10.94,1.85,k,.18,3.6,4.58,g)
    box('#ffd331',-10.8,3.39,k,.23,.28,4.34,g)
   }
   box('#477699',-10.95,5.2,0,.25,1.4,15.9,g)
   box('#eceeff',-14,6.44,0,10,.4,16,g)
 }
 for(let d=0;d<N;d+=4){
  const g=anchor(d),i=Math.floor(d/16),curve=track.at(d).curve
  box(track.turf[i%2],0,-.57,0,theme==='beach'?28:54,.86,10,g)
  if(!w.webgl){
   box('#3c4351',0,-.12,0,11.2,.24,5.65,g)
   for(const s of [-1,1]){
    box('#c3915d',s*7.54,-.14,0,4,.22,6,g)
    box(cream,s*5.46,.01,0,.22,.03,4.88,g)
    box(d%8?cream:red,s*5.98,.02,0,.76,.045,4.2-24*curve*s,g)
   }
  }
  for(const s of [-1,1]){
   const len=4.13-s*curve*37,x=s*9.2
   box(i%3===1?ink:i%3===0?red:cream,x,.43,0,.54,1,len,g)
   box('#bac5ce',x,1.02,0,.61,.17,len,g)
   if(d%8===0){
    box('#475263',x,1.98,0,.1,1.9,.11,g)
    box('#7b8e9a',x,2.78,0,.05,.046,len*2,g)
   }
   if(d%16)continue
   if(d<65||d>N-42){
    if(s>0)grandstand(g,s,i)
    else pit(g)
   }else if(theme==='desert'){
    shape('rock','#c27248',s*18,0,0,6,4+Math.sin(i)*3,6,g)
    shape('rock','#e29d5c',s*27,1,0,8,9+Math.cos(i)*6,9,g)
    for(const j of [-1,1])disc('#35725a',s*12,1,j*3,.32,3.1,.32,g)
   }else{
    district(w,theme,g,i,s)
    if(theme==='beach'){
     const palm=group(s*13.6,0,3,g)
     disc('#9c602d',0,3.1,0,.25,6.6,.25,palm)
     for(let k=0;k<6;k++){
      const crown=group(0,6.3,0,palm);crown.rotation.y=k*1.047
      shape('rock',k%2?'#199269':'#82bd3e',1.5,.2,0,2.4,.32,.82,crown).rotation.z=k%2?.26:-.13
     }
    }
   }
  }
  if(d%16===0&&d>72&&Math.abs(curve)>.014){
   const side=-Math.sign(curve),sign=group(side*9,2,0,g)
   sign.rotation.y=-side*.43
   box(ink,0,0,0,2.1,1.7,.18,sign)
   for(const k of [-1,1])box('#ffdb27',0,k*.27,.13,1,.28,.08,sign).rotation.z=side*k*.67
  }
 }
 for(let i=0;i<6;i++){
  const g=anchor(i?1+7*i:0,i?[0,-2.4,2.4,-2.1,2.1,-2.7][i]:0)
  box(cream,0,.024,-2.7,3,.022,.15,g)
  for(const s of [-1,1])box(cream,1.46*s,.024,-2,.12,.022,1.42,g)
 }
 const gate=anchor(46),finish=anchor(0)
 for(const s of [-1,1])box(ink,8.5*s,3.16,0,.56,6.3,.64,gate)
 box(ink,0,6.45,0,17.6,1.52,1,gate)
 for(let j=0;j<2;j++)for(let k=-8;k<=8;k++){
   box((k+j)%2?cream:ink,k*.64,.032,j*.64,.64,.025,.64,finish)
   box((k+j)%2?cream:ink,k*.76,6.08+j*.72,.52,.76,.72,.09,gate)
 }
 const lamps=Array.from({length:5},(_,i)=>{
   const p=pose(46,(i-2)*.9)
   return orb(red,p.x,5.27,p.z,.34,.34,.34,scene)
 })
 w.batch()
 for(let i=0;i<6;i++){
  const v=buildVehicle(w,'formula',colors[i],true)
  v.g.scale.set(.89,.84,1.07)
  cars.push(v)
 }
 for(let i=0;i<19;i++){
  const marker=box('#66ff9c',0,.038,0,.27,.035,1.85,scene)
  marker.material=marker.material.clone();guides.push(marker)
 }
 const guideColors=[new T.Color('#70ffbe'),new T.Color('#ffcf4a'),new T.Color('#ff4953')]
 const sun=orb(city?'#f5f4ff':'#ffefb3',0,22,0,4.5,4.5,4.5,scene)
 if(w.webgl)sun.material=new T.MeshBasicMaterial({color:city?'#f5f4ff':'#fff2b2',fog:false})
 const dust=Array.from({length:14},()=>shape('rock','#e6bc89',0,0,0,.18,.13,.13,scene))
 function draw(g,reduced,{guide=false,camera:view='cockpit',intro=0,lights=0}={}){
  const t=reduced?0:intro*intro*(3-2*intro),chase=view==='hood'
  for(const car of [...g.rivals,g]){
   const mine=car===g,v=cars[mine?5:car.id],p=pose(car.d,car.x)
   v.g.visible=mine?chase||t>.16:wrap(car.d-g.d+22)<165
   if(!v.g.visible)continue
   v.g.position.set(p.x,.025,p.z);v.g.rotation.y=p.angle-(car.yaw||0)
   v.chassis.rotation.z=reduced?0:mine?-.054*g.steer:-track.at(car.d).curve*1.2
   for(const tire of v.wheels)tire.rotation.x=-car.d/v.radius
   v.fire.forEach(m=>m.visible=!!car.boosting)
  }
  if(!w.webgl)for(const c of chunks)c.g.visible=wrap(c.d-g.d+30)<147
  guides.forEach((m,i)=>{
   m.visible=guide&&!t
   if(!m.visible)return
   const d=Math.floor(g.d/4)*4+4*i+4,p=pose(d),v=track.at(d).brake
   m.position.set(p.x,.044,p.z);m.rotation.y=p.angle
   m.material.color.copy(guideColors[g.v>v+2?2:g.v>v-8?1:0])
  })
  lamps.forEach((m,i)=>{m.visible=lights>0&&i<Math.ceil((4-lights)*5/3)})
  const p=pose(g.d,g.x),angle=p.angle-g.yaw,back=(chase?7.5:0)+t*16
  const x=p.x+Math.sin(angle)*back+Math.cos(angle)*t*4.4,z=p.z+Math.cos(angle)*back-Math.sin(angle)*t*4.4
  const shake=reduced?0:(g.hit*.19+(g.off?g.v*.001:0))*Math.sin(g.time*100)
  camera.position.set(x,(chase?3.85:1.35)+t*8.6+shake,z)
  camera.lookAt(p.x-Math.sin(angle)*15,(chase?.62:-.54)+t*1.1,p.z-Math.cos(angle)*15)
  if(!reduced)camera.rotateZ(-.025*g.steer)
  const sky=pose(g.d+80,24)
  sun.position.set(sky.x,24,sky.z)
  dust.forEach((m,i)=>{
   m.visible=!reduced&&g.off&&g.v>3
   if(!m.visible)return
   const f=(g.time*2+i*.157)%1,x=g.x+(i%2?1:-1)*(1+f*.8),pt=pose(g.d+(chase?-2:2)-f*2,x)
   m.position.set(pt.x,.3+f*(i%4)*.42,pt.z);m.scale.setScalar(.08+.15*f)
  })
  const fov=()=>{camera.fov=(canvas.clientHeight>canvas.clientWidth?78:61)+(reduced?0:g.v*.072);camera.updateProjectionMatrix()}
  fov();w.draw(fov)
 }
 draw.destroy=()=>{if(w.webgl)sun.material.dispose();guides.forEach(m=>m.material.dispose());strips.forEach(s=>{s.geometry.dispose();s.material.dispose()});w.destroy()}
 return draw
}
