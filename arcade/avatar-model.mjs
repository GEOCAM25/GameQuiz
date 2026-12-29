import {studioMaterial} from './studio.mjs'
import {characterFor,sanitizeLook} from './characters.mjs'

// Original toy-like avatar geometry. One factory per scene, shared geometry/
// materials, two details levels and optional static vertex-colour batching for
// crowded WebGL lobbies. Body front is +Z and feet pivot from the hip.
export function createAvatarFactory(T,{lod='high',merge=false}={}){
 const forms=new Map(),materials=new Map(),owned=new Set()
 const geo=(name,detail)=>{
   const key=name+detail
   if(!forms.has(key)){
     const hi=detail==='high',micro=detail==='micro',steps=hi?20:micro?12:9
     if(name==='dragon-wing'){
       // Rounded but genuinely bat-shaped membrane: a high shoulder, swept
       // tip and three scalloped lower lobes, unlike butterfly oval wings.
       const shape=new T.Shape()
       shape.moveTo(0,0);shape.quadraticCurveTo(.25,.75,.93,.79)
       shape.quadraticCurveTo(.81,.54,1,.14)
       shape.quadraticCurveTo(.73,.32,.66,-.18)
       shape.quadraticCurveTo(.45,.03,.31,-.32)
       shape.quadraticCurveTo(.12,-.15,0,0)
       forms.set(key,new T.ExtrudeGeometry(shape,{depth:.09,steps:1,curveSegments:hi?10:5,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:hi?3:1}))
       return forms.get(key)
     }
     forms.set(key,name==='orb'?new T.SphereGeometry(1,steps,hi?11:micro?7:5):
       name==='box'?new T.BoxGeometry(1,1,1):name==='cone'?new T.ConeGeometry(1,1,steps):
       name==='disc'?new T.CylinderGeometry(1,1,1,steps):name==='rock'?new T.DodecahedronGeometry(1,0):
       name==='smile'?new T.TorusGeometry(1,.125,hi?6:4,hi?14:8,Math.PI*.75):
       new T.TorusGeometry(1,.2,hi?8:5,steps))
   }
   return forms.get(key)
 }
 const mat=color=>{
   if(!materials.has(color))materials.set(color,studioMaterial(T,{color,roughness:.47,metalness:.045}))
   return materials.get(color)
 }
 let batchMaterial
 function compact(group){
   const source=group.children.filter(o=>o.isMesh)
   if(source.length<2)return
   const positions=[],normals=[],colors=[],v=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3()
   for(const mesh of source){
     mesh.updateMatrix()
     const g=mesh.geometry,p=g.attributes.position,no=g.attributes.normal
     const idx=g.index?.array,count=idx?.length||p.count,c=mesh.material.color
     nm.getNormalMatrix(mesh.matrix)
     for(let i=0;i<count;i++){
       const j=idx?idx[i]:i
       v.fromBufferAttribute(p,j).applyMatrix4(mesh.matrix)
       n.fromBufferAttribute(no,j).applyMatrix3(nm).normalize()
       positions.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);colors.push(c.r,c.g,c.b)
     }
     group.remove(mesh)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.computeBoundingSphere();owned.add(g)
   if(!batchMaterial)batchMaterial=studioMaterial(T,{vertexColors:true,color:0xffffff,roughness:.47,metalness:.04})
   group.add(new T.Mesh(g,batchMaterial))
 }
 function build(input,options={}){
   const look=sanitizeLook(input),c=characterFor(look),t=c.species
   const hi=(options.lod||lod)==='high',detail=hi?'high':'low'
   const b=c.base,a=c.cream,m=c.mark,cloth=look.color,dark='#25283e',white='#fffaf5',gold='#f8cc63'
   const iris=['#8a513b','#486e80','#bd7e37','#4f823b','#547fa2','#a87337','#9d527c','#8760b4'][Number(c.id.slice(1))%8]
   const root=new T.Group(),body=new T.Group(),arms=[],legs=[],extra=[],eyes=[]
   root.add(body)
   const group=(x,y,z,parent=body)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
   const mesh=(kind,color,x,y,z,sx,sy,sz,parent=body,rx=0,ry=0,rz=0)=>{
     const o=new T.Mesh(geo(kind,hi&&kind==='orb'&&Math.max(sx,sy,sz)<.19?'micro':detail),mat(color));o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);parent.add(o);return o
   }
   const orb=(color,x,y,z,sx,sy,sz,parent=body,rx=0,ry=0,rz=0)=>mesh('orb',color,x,y,z,sx,sy,sz,parent,rx,ry,rz)
   const box=(color,x,y,z,sx,sy,sz,parent=body,rx=0,ry=0,rz=0)=>mesh('box',color,x,y,z,sx,sy,sz,parent,rx,ry,rz)
   const cone=(color,x,y,z,sx,sy,sz,parent=body,rx=0,ry=0,rz=0)=>mesh('cone',color,x,y,z,sx,sy,sz,parent,rx,ry,rz)
   const disc=(color,x,y,z,sx,sy,sz,parent=body,rx=0,ry=0,rz=0)=>mesh('disc',color,x,y,z,sx,sy,sz,parent,rx,ry,rz)
   const rock=(color,x,y,z,sx,sy,sz,parent=body,rx=0,ry=0,rz=0)=>mesh('rock',color,x,y,z,sx,sy,sz,parent,rx,ry,rz)
   const link=(color,from,to,r,parent=body,kind='disc')=>{
     const d=new T.Vector3(...to).sub(new T.Vector3(...from)),mid=new T.Vector3(...from).addScaledVector(d,.5)
     const mesh0=mesh(kind,color,mid.x,mid.y,mid.z,r,d.length(),r,parent);mesh0.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());return mesh0
   }
   const special=['octopus','ghost','cactus','mushroom','flamingo','golem','robot','bee','butterfly','dolphin','penguin','humboldt'].includes(t)
   const larger=['panda','bear','yeti','capybara','turtle','raccoon','hedgehog','golem'].includes(t)
   const slender=['cat','wolf','pudu','huemul','alien','otter','quokka','unicorn','chameleon'].includes(t)
   const bodyW=t==='bear'?.53:t==='capybara'?.49:t==='quokka'?.31:t==='otter'?.30:t==='turtle'?.39:larger?.47:slender?.33:.4,bodyY=t==='turtle'?.64:t==='otter'?.80:.75
   const outfit=look.outfit,colorCloth=outfit==='Astronauta'?'#e7edf2':outfit==='Gala'?'#34405c':cloth
   if(t==='ghost'){
     orb(b,0,.8,0,.43,.61,.32)
     for(let j=0;j<5;j++){const deg=j*Math.PI*2/5;orb(b,Math.sin(deg)*.35,.3,Math.cos(deg)*.25,.15,.18,.15)}
     if(hi)orb(cloth,0,.87,.32,.24,.085,.05)
   }else if(t==='flamingo'){
     orb(b,0,.9,0,.37,.29,.45)
     orb(a,0,.95,.31,.25,.14,.16)
     link(b,[0,1.02,.12],[.12,1.45,.08],.12)
     link(b,[.12,1.45,.08],[0,1.68,.2],.105)
   }else if(t==='octopus'){
     orb(b,0,.71,0,.47,.47,.4)
     if(hi)orb(a,0,.67,.34,.26,.2,.1)
   }else if(t==='cactus'){
     orb(b,0,.84,0,.35,.68,.3)
     for(const side of [-1,1]){
       link(b,[side*.2,.68,0],[side*.48,.79,0],.12)
       link(b,[side*.48,.77,0],[side*.48,1.11,0],.12)
       orb(b,side*.48,1.11,0,.12,.13,.12)
     }
     disc(cloth,0,.27,0,.36,.14,.32)
   }else if(t==='mushroom'){
     orb(a,0,.65,0,.29,.43,.27)
     disc(cloth,0,.79,0,.32,.095,.29)
   }else if(t==='golem'||t==='robot'){
     box(t==='golem'?b:colorCloth,0,bodyY,0,t==='golem'?.69:.63,.69,.48)
     if(t==='robot'){
       box(dark,0,.78,.26,.37,.29,.04)
       box(cloth,0,.79,.29,.23,.13,.05)
     }else if(hi){rock(a,.23,.92,.22,.16,.21,.1);rock(m,-.23,.52,.18,.14,.16,.1)}
   }else if(t==='penguin'||t==='humboldt'||t==='dolphin'||t==='bee'||t==='butterfly'){
     orb(b,0,bodyY,0,bodyW,t==='penguin'||t==='humboldt'?.55:.48,.31)
     if(t==='bee'){
       for(const y of [.55,.82])disc(m,0,y,0,.35,.10,.28)
       if(hi)cone(m,0,.65,-.38,.12,.27,.12,body,-Math.PI/2)
     }else{orb(a,0,.74,.23,.27,.36,.13);if(hi)orb(cloth,0,1.00,.27,.24,.09,.065)}
   }else{
     orb(colorCloth,0,bodyY,0,bodyW,t==='otter'?.53:t==='turtle'?.34:t==='bear'?.47:larger?.50:.45,t==='capybara'?.39:t==='turtle'?.38:.31)
     orb(a,0,.72,.27,bodyW*.61,.26,.08)
     // A shaped collar frames the head and garment instead of a bare cylinder.
     if(hi)orb(colorCloth,0,1.03,.04,bodyW*.73,.13,.25)
     if(outfit==='Sudadera'){
       orb(colorCloth,0,1.09,-.08,.33,.16,.3)
       if(hi){
         for(const side of [-1,1])link(white,[side*.065,1.04,.26],[side*.11,.82,.32],.014)
         orb(colorCloth,0,.54,.30,.19,.11,.07)
         for(const side of [-1,1])orb(white,side*.11,.81,.33,.021,.027,.022)
         orb(colorCloth,0,.39,.10,bodyW*.83,.068,.245)
       }
     }else if(outfit==='Impermeable'){
       orb(colorCloth,0,1.04,-.055,.36,.22,.29)
       // Waterproof shell has contrasting piping, a centre zipper and pockets.
       orb(gold,0,1.075,.257,.24,.043,.07)
       link(white,[0,1.04,.304],[0,.43,.309],.015)
       if(hi){orb(gold,0,.88,.335,.021,.046,.019);for(const side of [-1,1]){orb(colorCloth,side*.15,.58,.31,.095,.075,.041);link(white,[side*.1,.625,.344],[side*.20,.625,.344],.012)}}
     }else if(outfit==='Explorador'){
       box('#81614e',0,.62,.29,bodyW*1.6,.085,.09)
       box(gold,0,.62,.35,.105,.105,.025)
       if(hi){for(const side of [-1,1]){orb('#c7aa75',side*.16,.84,.30,.105,.10,.048);orb(gold,side*.16,.87,.349,.024,.021,.012)}}
     }else if(outfit==='Deportista'){
       for(const side of [-1,1])box(white,side*.19,.88,.26,.07,.29,.037,body,0,0,side*.5)
       if(hi){orb(gold,0,.79,.34,.075,.083,.021);orb(white,0,.79,.359,.033,.044,.01)}
     }else if(outfit==='Astronauta'){
       box('#6d839f',0,.83,-.33,.42,.54,.18)
       box(dark,0,.85,.33,.27,.22,.06)
       box(cloth,0,.85,.375,.14,.07,.014)
     }else if(outfit==='Gala'){
       box(white,0,.86,.31,.23,.32,.05)
       for(const side of [-1,1])orb(cloth,side*.075,.93,.36,.09,.047,.031,body,0,0,side*.3)
       if(hi){orb(gold,0,.93,.39,.033,.036,.024);orb(gold,0,.76,.357,.018,.018,.012)}
     }
   }
   // Poseable limbs. Species-specific flippers and tentacles retain different
   // silhouettes even when all wear the same outfit.
   if(t==='octopus'){
     for(let i=0;i<8;i++){
       const deg=i*Math.PI/4,x=.33*Math.sin(deg),z=.27*Math.cos(deg)
       const limb=group(x,.5,z);limb.rotation.y=deg
       orb(b,0,-.13,.14,.115,.23,.13,limb,-.65)
       if(hi)orb(a,0,-.28,.25,.075,.06,.075,limb)
       if(i%4===0)legs.push(limb);else if(i%4===2)legs.push(limb);else arms.push(limb)
     }
   }else if(t!=='ghost'){
     for(const side of [-1,1]){
       const leg=group(side*(t==='flamingo'?.14:.19),t==='flamingo'?.83:.44,0)
       if(t==='flamingo'){
         link(m,[0,0,0],[0,-.40,-.06],.047,leg)
         link(b,[0,-.4,-.06],[0,-.71,.04],.041,leg)
         orb(m,0,-.77,.1,.08,.07,.17,leg)
       }else if(t==='cactus'||t==='mushroom'){
         orb(t==='cactus'?b:a,0,-.2,.05,.13,.23,.14,leg)
         orb(cloth,0,-.34,.10,.18,.105,.22,leg)
       }else if(t==='golem'||t==='robot'){
         box(t==='robot'?m:b,0,-.17,0,.22,.34,.23,leg)
         box(t==='robot'?cloth:m,0,-.35,.08,.29,.15,.35,leg)
       }else{
         orb(['penguin','humboldt'].includes(t)?'#f8ad4b':b,0,-.11,0,.115,.19,.125,leg)
         orb(['penguin','humboldt'].includes(t)?'#f8ad4b':m,0,-.33,.08,larger?.2:.16,.12,.24,leg)
         if(!['penguin','humboldt','turtle','dino','dragon'].includes(t)){
           orb(white,0,-.377,.10,larger?.19:.156,.045,.215,leg)
           if(hi){orb(colorCloth,0,-.32,.18,.126,.065,.139,leg);for(const z of [.15,.205])orb(white,0,-.266,z,.075,.012,.022,leg)}
         }
       }
       legs.push(leg)
       if(t==='cactus')continue
       const arm=group(side*(bodyW-.01),.94,0)
       if(['penguin','humboldt','condor','owl','dolphin','flamingo'].includes(t)){
         const wing=orb(['condor','owl'].includes(t)?m:b,side*.12,-.15,-.03,.16,.33,.12,arm,0,0,side*.47)
         if(t==='condor'&&hi)for(let i=0;i<3;i++)orb(m,side*(.22+i*.06),-.25-i*.035,-.02,.09,.23,.07,arm,0,0,side*.65)
       }else if(t==='robot'||t==='golem'){
         box(t==='robot'?b:m,side*.13,-.13,0,.24,.34,.25,arm,0,0,side*.2)
         box(t==='robot'?cloth:b,side*.16,-.33,.01,.25,.19,.27,arm)
       }else{
         orb(special?b:colorCloth,side*.09,-.13,0,.13,.25,.14,arm,0,0,side*.32)
         orb(b,side*.15,-.31,.015,.125,.135,.13,arm)
         if(hi&&!special){orb(colorCloth,side*.135,-.235,.012,.136,.057,.132,arm);orb(b,side*.09,-.30,.088,.058,.073,.065,arm)}
       }
       arms.push(arm)
     }
   }else{
     for(const side of [-1,1]){const arm=group(side*.32,.84,0);orb(b,side*.16,-.06,0,.25,.13,.13,arm);arms.push(arm)}
   }
   // Head base, with distinctive species-specific silhouette and markings.
   let hy=t==='flamingo'?1.71:1.43,hx=t==='flamingo'?.26:larger?.45:slender?.39:.43,
       hh=t==='frog'||t==='axolotl'? .33:t==='capybara'?.34:.43,
       hz=t==='unicorn'||t==='dolphin'||t==='dino'? .37:.36
   if(t==='monster'){hx=.48;hh=.45}
   if(t==='alien'){hx=.46;hh=.47;hy=1.44}
   if(t==='ghost'){hx=.43;hy=1.27;hh=.43}
   if(t==='cactus'){hx=.35;hy=1.42;hh=.40}
   if(t==='mushroom'){hx=.29;hy=1.22;hh=.37}
   const head=group(0,t==='turtle'?1.25:t==='otter'?1.51:t==='quokka'?1.33:hy,t==='flamingo'?.22:0)
   // Softer chibi proportions without scaling limbs or altering animation pivots.
   if(!['flamingo','rabbit','huemul','unicorn','butterfly','mushroom','monster','robot'].includes(t))head.scale.set(1.055,1.035,1.045)
   const e=(color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>orb(color,x,y,z,w,h,d,head,rx,ry,rz)
   const cp=(color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>cone(color,x,y,z,w,h,d,head,rx,ry,rz)
   const bx=(color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>box(color,x,y,z,w,h,d,head,rx,ry,rz)
   if(t==='robot')bx(b,0,0,0,.84,.66,.65)
   else if(t==='golem')rock(b,0,0,0,.48,.44,.39,head)
   else if(t==='capybara')e(b,0,-.04,.04,hx,hh,hz*1.1)
   else if(t!=='cactus')e(t==='mushroom'?a:b,0,0,0,hx,hh,hz)
   else e(b,0,0,0,hx,hh,hz)
   const roundEars=(color=b,s=.14,inset=true)=>{
     for(const side of [-1,1]){
       e(color,side*(hx*.79),hh*.67,-.045,s,s*1.1,s*.62)
       if(hi&&inset)e(a,side*hx*.83,hh*.68,.035,s*.60,s*.65,s*.24)
     }
   }
   const points=(height=.35,color=b)=>{
     for(const side of [-1,1]){
       cp(color,side*hx*.72,hh*.69+height*.19,-.02,.17,height,.13,0,0,-side*.23)
       if(hi)cp(a,side*hx*.73,hh*.73+height*.17,.075,.085,height*.57,.038,0,0,-side*.23)
     }
   }
   const smile=(x=0,y=-.16,z=.365,w=.105,h=.045,colour=m)=>{
     mesh('smile',colour,x,y,z,w,h,.048,head,0,0,Math.PI*1.125)
   }
   const eye=(x,y,z,w=.09,h=.111,rotation=0,colour=iris)=>{
     if(!hi&&merge){
       // In large rooms, eyes are batched into the head to maintain the original
       // mobile draw-call budget. Single-avatar and small-room rigs blink.
       e(white,x,y,z,w,h,.046,0,0,rotation)
       e(colour,x,y+.002,z+.036,w*.71,h*.73,.028,0,0,rotation)
       e(dark,x+.002,y+.004,z+.057,w*.49,h*.55,.021,0,0,rotation)
       e(white,x-w*.25,y+h*.31,z+.074,w*.24,h*.20,.009);return
     }
     const lid=group(x,y,z,head);lid.rotation.z=rotation;eyes.push(lid)
     // All iris layers share a blink pivot; no eyeball slides through the face.
     orb(white,0,0,0,w,h,.046,lid)
     orb(colour,0,.002,.036,w*.71,h*.73,.028,lid)
     orb(dark,.002,.004,.057,w*.49,h*.55,.021,lid)
     orb(white,-w*.25,h*.31,.074,w*.24,h*.20,.009,lid)
     if(hi)orb('#dce5ff',w*.23,-h*.19,.074,w*.115,h*.12,.007,lid)
   }
   const muzzle=(w=.22,h=.12,dep=.12,sz=.29)=>{
     e(a,0,-.14,sz,w,h,dep)
     if(hi)for(const side of [-1,1])e(a,side*w*.45,-.13,sz+dep*.5,w*.58,h*.76,dep*.59)
     e(m,0,-.075,sz+dep*.91,.061,.046,.033)
     if(hi)e('#fff7e9',-.018,-.063,sz+dep*.91+.028,.018,.009,.006)
     smile(0,-.158,sz+dep*.97,w*.45,.038,m)
   }
   const blunt=(size=.22)=>{
     e(b,0,-.11,.31,size,.14,.18)
     for(const side of [-1,1])e(m,side*.07,-.075,.47,.022,.018,.015)
   }
   const beak=(color='#f8bc56')=>cp(color,0,-.13,.40,.115,.25,.105,Math.PI/2)
   const whiskers=()=>{
     if(!hi)return
     for(const side of [-1,1])for(let j=0;j<2;j++)link(m,[side*.12,-.12-j*.07,.4],[side*.38,-.10-j*.09,.37],.009,head)
   }
   let normalEyes=true
   switch(t){
    case 'fox':
     points(.49)
     for(const side of [-1,1])e(a,side*.23,-.13,.24,.18,.14,.125,0,0,-side*.32)
     muzzle(.18,.105,.155,.29)
     const tail=group(0,.55,-.24);extra.push({joint:tail,axis:'y',amplitude:.31,rate:3.4})
     orb(b,.20,.08,-.21,.22,.26,.45,tail,-.54,.50,-.28)
     orb(a,.41,.27,-.49,.18,.20,.22,tail,-.54,.50,-.28)
     break
    case 'panda':
     roundEars(m,.18,false)
     for(const side of [-1,1])e(m,side*.17,.015,.29,.143,.18,.081,0,0,side*.22)
     muzzle(.18,.105,.12)
     break
    case 'tiger':
     roundEars(m,.14)
     for(const side of [-1,1]){
       e(a,side*.15,-.14,.31,.13,.10,.075)
       for(let i=0;i<(hi?3:2);i++)e(m,side*(.30-i*.01),.18-i*.11,.23,.105,.027,.05,0,side*.2,side*.25)
     }
     for(const x of [-.095,.095])e(m,x,.31,.22,.026,.105,.06,-.17,0,x*2)
     muzzle(.18,.1,.095)
     link(b,[0,.5,-.24],[.34,.48,-.57],.077)
     orb(m,.39,.48,-.61,.09,.1,.14)
     break
    case 'frog':
     for(const side of [-1,1]){
       e(b,side*.25,.25,.02,.18,.19,.16)
       eye(side*.25,.27,.158,.106,.123,0,'#5e9b42')
     }
     e(a,0,-.18,.25,.28,.13,.135)
     smile(0,-.12,.382,.16,.064)
     normalEyes=false;break
    case 'koala':
     roundEars(b,.22)
     e(m,0,-.07,.35,.097,.145,.095)
     e(a,0,-.20,.28,.16,.08,.09);break
    case 'lion':
     for(let j=0;j<(hi?14:9);j++){const rad=j*Math.PI*2/(hi?14:9);e(m,Math.cos(rad)*.43,Math.sin(rad)*.40,-.15,.20,.19,.23,0,0,rad)}
     roundEars(b,.13);muzzle(.21,.12,.13)
     link(b,[0,.5,-.25],[.15,.43,-.6],.056)
     orb(m,.15,.45,-.67,.12,.14,.13);break
    case 'octopus':
     e(a,-.24,-.12,.27,.08,.04,.045);e(a,.24,-.12,.27,.08,.04,.045);break
    case 'owl':
     points(.23,m)
     for(const side of [-1,1])e(a,side*.18,.025,.30,.155,.19,.095)
     beak(gold)
     if(hi)for(const side of [-1,1])for(let j=0;j<2;j++)orb(m,side*.11,.57+j*.13,.285,.065,.045,.035)
     break
    case 'unicorn':
     points(.33)
     e(a,0,-.16,.30,.19,.14,.20)
     for(const side of [-1,1])e(m,side*.065,-.12,.476,.022,.018,.013)
     cp(gold,0,.43,.15,.085,.43,.085,-.2)
     for(let j=0;j<(hi?4:2);j++)e(m,.13-j*.055,.30-j*.09,-.23,.135,.18,.13)
     orb(m,.03,.52,-.52,.14,.15,.35,body,-.35);break
    case 'robot':
     bx(m,0,.025,.342,.66,.33,.045)
     for(const side of [-1,1]){if(!hi&&merge){e('#fff5ad',side*.14,.025,.378,.072,.103,.019);continue}const lid=group(side*.14,.025,.378,head);eyes.push(lid);orb('#fff5ad',0,0,0,.072,.103,.019,lid);if(hi)orb(white,-.019,.037,.016,.020,.028,.008,lid)}
     for(const side of [-1,1])e(a,side*.45,0,0,.115,.16,.13)
     link(m,[0,.32,0],[0,.52,0],.035,head);e(gold,0,.56,0,.075,.075,.075)
     bx(cloth,0,-.22,.346,.18,.06,.03)
     normalEyes=false;break
    case 'rabbit':
     for(const side of [-1,1]){
       e(b,side*.19,.56,-.07,.12,.37,.105,0,0,-side*.20)
       if(hi)e(m,side*.21,.57,.01,.065,.26,.044,0,0,-side*.20)
     }
     muzzle(.16,.105,.13);bx(white,0,-.245,.32,.085,.085,.06)
     orb(a,0,.51,-.34,.135,.13,.13);break
    case 'penguin':case 'humboldt':
     e(a,0,-.08,.25,.31,.23,.13)
     beak('#f8a53f')
     if(t==='humboldt'){
       for(const side of [-1,1])e('#f58b9f',side*.22,.00,.32,.08,.045,.045)
       orb(m,0,.51,.31,.27,.075,.06)
       e(m,0,.29,.13,.26,.08,.12)
     }
     break
    case 'turtle':
     const shell=orb(m,0,.69,-.31,.56,.43,.30)
     if(hi){for(let i=0;i<5;i++){const rad=2*Math.PI*i/5;rock(a,Math.cos(rad)*.22,.69+Math.sin(rad)*.25,-.56,.115,.13,.048)}rock(a,0,.69,-.60,.14,.145,.055)}
     else orb(a,0,.69,-.56,.22,.23,.04)
     e(a,0,-.16,.29,.21,.11,.13);muzzle(.18,.085,.095);break
    case 'butterfly':
     for(const side of [-1,1]){
       const wing=group(side*.19,.77,-.24);extra.push({joint:wing,axis:'y',amplitude:side*.54,rate:6.5})
       orb(m,side*.30,.14,0,.24,.41,.07,wing,0,side*.17,-side*.58)
       orb(b,side*.27,-.21,0,.22,.25,.07,wing,0,side*.17,side*.45)
       if(hi){orb(a,side*.36,.19,.08,.115,.20,.03,wing,0,side*.17,-side*.58);orb(gold,side*.29,-.23,.075,.065,.075,.025,wing)}
       link(m,[side*.11,.31,0],[side*.27,.58,0],.026,head);e(gold,side*.27,.58,0,.06,.06,.06)
     }
     break
    case 'dolphin':
     e(b,0,-.10,.34,.20,.115,.28)
     if(hi)e(a,0,-.195,.42,.13,.04,.16)
     cone(m,0,1.02,-.34,.20,.34,.15,body,-.8)
     for(const side of [-1,1])orb(m,side*.18,.49,-.58,.21,.08,.12,body,0,side*.28,side*.4)
     break
    case 'dino':
     blunt(.25)
     for(let i=0;i<(hi?5:3);i++)cone(m,0,.5+i*.19,-.34-i*.035,.14,.21,.12,body,-.2)
     cone(b,.26,.60,-.53,.23,.85,.23,body,-1.27,.5,-.43)
     for(let j=0;j<(hi?3:2);j++)cone(m,.27+j*.08,.85-j*.045,-.50-j*.12,.095,.16,.095,body,-.38,0,-.3)
     e(m,0,.34,-.17,.16,.16,.14);break
    case 'bee':
     for(const side of [-1,1]){
       orb(a,side*.37,.95,-.28,.2,.32,.06,body,0,side*.3,-side*.45)
       link(m,[side*.13,.30,0],[side*.23,.5,0],.03,head);e(m,side*.24,.52,0,.065,.065,.065)
     }
     e(m,0,.23,.09,.31,.065,.21)
     break
    case 'wolf':
     points(.44)
     for(const side of [-1,1])cp(a,side*.30,-.14,.05,.19,.33,.13,.1,0,side*1.5)
     muzzle(.20,.105,.21,.27)
     orb(m,.20,.60,-.50,.19,.18,.40,body,-.3,.46)
     orb(a,.40,.67,-.73,.134,.12,.17);break
    case 'cat':
     points(.31);muzzle(.17,.1,.13);whiskers()
     link(b,[0,.49,-.29],[.12,.68,-.6],.068)
     link(b,[.12,.68,-.6],[.17,.95,-.62],.057);orb(m,.17,.95,-.62,.064,.075,.061)
     break
    case 'bear':
     roundEars(m,.17)
     muzzle(.23,.14,.14)
     orb(m,0,.55,-.34,.13,.13,.11);break
    case 'axolotl':
     for(const side of [-1,1])for(let j=0;j<3;j++){
       const y=.19-j*.16,x=side*(.60+(j===1?.04:0))
       link(m,[side*.35,y,-.04],[x,y+.14-j*.095,-.04],.061,head)
       if(hi)e(m,x,y+.15-j*.095,-.04,.085,.105,.075)
     }
     e(a,-.24,-.12,.29,.075,.039,.04);e(a,.24,-.12,.29,.075,.039,.04)
     orb(m,0,.60,-.55,.12,.17,.34,body,-.35);break
    case 'capybara':
     roundEars(m,.11,false)
     e(b,0,-.07,.30,.30,.19,.26)
     e(a,0,-.12,.425,.26,.13,.145)
     bx(m,0,-.06,.553,.24,.072,.035);break
    case 'quokka':
     roundEars(b,.17)
     e(a,0,-.14,.29,.23,.12,.12)
     e(m,0,-.085,.4,.057,.037,.027)
     for(const side of [-1,1])e(a,side*.19,-.12,.28,.085,.078,.08)
     if(hi)link(m,[-.11,-.17,.37],[.11,-.17,.37],.013,head)
     break
    case 'raccoon':
     points(.28,m)
     for(const side of [-1,1])e(m,side*.185,.025,.295,.17,.105,.087,0,0,side*.23)
     muzzle(.19,.105,.13)
     for(let i=0;i<(hi?5:3);i++)orb(i%2?m:b,0,.55+i*.035,-.30-i*.10,.18,.15,.12)
     break
    case 'dragon':
     for(const side of [-1,1]){
       cp(a,side*.23,.41,-.08,.11,.36,.11,-.15,0,-side*.25)
       const wing=group(side*.22,1.0,-.28);wing.rotation.y=side*.3;extra.push({joint:wing,axis:'y',amplitude:side*.40,rate:4.5})
       mesh('dragon-wing',m,0,-.02,-.045,.77,.72,.75,wing,0,side<0?Math.PI:0,side*.10)
       if(hi){
         for(const [x,y] of [[.67,.54],[.64,.12],[.37,-.12]])link(b,[0,0,.025],[side*x,y,.025],.021,wing);
         orb(a,side*.02,.025,.05,.07,.065,.055,wing)
       }
     }
     blunt();
     if(hi){for(const x of [-.11,0,.11])e(a,x,.29,.265,.026,.040,.018,0,0,x*.8);for(const side of [-1,1])e(m,side*.27,-.13,.325,.033,.025,.019)}
     cone(b,0,.54,-.61,.15,.70,.15,body,-Math.PI/2)
     if(hi)for(let j=0;j<3;j++)cone(m,0,.66,-.36-j*.15,.08,.16,.08,body,-.3)
     break
    case 'yeti':
     for(let i=0;i<(hi?11:7);i++){const rad=i*6.283/(hi?11:7);rock(b,Math.sin(rad)*.39,Math.cos(rad)*.36,-.10,.16,.20,.18,head,0,0,rad)}
     e(a,0,-.035,.22,.29,.27,.16)
     e(m,0,-.16,.34,.14,.083,.075);break
    case 'monster':
     for(const side of [-1,1])cp(m,side*.31,.39,-.07,.15,.44,.14,.22,0,-side*.4)
     eye(0,.02,.38,.178,.181,0,'#83a34e')
     e(m,0,-.23,.35,.18,.07,.065)
     if(hi)orb('#ef9abd',0,-.25,.408,.08,.035,.012,head)
     if(hi)for(const side of [-1,1])cp(white,side*.085,-.22,.36,.035,.095,.035,Math.PI)
     normalEyes=false;break
    case 'ghost':
     e(m,0,-.16,.331,.055,.082,.027)
     e(cloth,0,-.36,.33,.10,.06,.04)
     break
    case 'golem':
     if(hi)for(const side of [-1,1])rock(a,side*.27,.19,.20,.14,.13,.08,head,0,0,side*.20)
     bx(m,0,-.14,.322,.22,.052,.033)
     bx(a,0,.28,.17,.18,.08,.13)
     break
    case 'cactus':
     for(let i=0;i<(hi?6:4);i++){
       const rad=i*2*Math.PI/(hi?6:4)
       e('#f598b8',Math.sin(rad)*.11,.42,Math.cos(rad)*.09,.09,.13,.08)
     }
     e(gold,0,.47,.02,.071,.065,.071)
     if(hi)for(const side of [-1,1])for(let j=0;j<3;j++)cp(a,side*(.24+j*.018),.25-j*.14,.18,.03,.065,.03,Math.PI/2,0,side*.15)
     break
    case 'mushroom':
     e(b,0,.27,0,.49,.28,.42)
     for(let i=0;i<(hi?7:4);i++){
       const rad=i*6.283/(hi?7:4);e(a,Math.sin(rad)*.30,.37,Math.cos(rad)*.27,.09,.055,.085)
     }
     if(hi)e(a,0,.49,0,.11,.035,.10)
     break
    case 'alien':
     for(const side of [-1,1])eye(side*.19,.027,.325,.12,.105,-side*.25,'#6464b0')
     smile(0,-.21,.315,.088,.035);normalEyes=false;break
    case 'otter':
     roundEars(b,.11)
     e(a,0,-.13,.30,.25,.13,.12);e(m,0,-.077,.40,.065,.04,.032);whiskers()
     orb(m,.18,.43,-.50,.135,.12,.37,body,.16,.36);break
    case 'flamingo':
     e(a,0,-.04,.255,.15,.095,.16)
     cp(m,0,-.14,.39,.10,.24,.10,Math.PI*.72)
     break
    case 'hedgehog':
     for(let i=0;i<(hi?13:9);i++){
       const rad=i*6.283/(hi?13:9),x=Math.cos(rad)*.39,y=Math.sin(rad)*.35
       const spike=cp(m,x,y,-.11,.135,.34,.11)
       spike.rotation.z=rad-Math.PI/2
     }
     for(let i=0;i<(hi?7:4);i++){
       const rad=i*6.283/(hi?7:4)
       cone(m,Math.sin(rad)*.30,.75+Math.cos(rad)*.31,-.26,.13,.27,.13,body,-Math.PI/2,0,rad)
     }
     e(a,0,-.10,.27,.31,.20,.15);muzzle(.145,.105,.105,.34);break
    case 'chameleon':
     for(const side of [-1,1]){e(m,side*.26,.03,.24,.17,.16,.13);eye(side*.28,.045,.34,.105,.11,0,'#83a743')}
     for(let i=0;i<3;i++)cp(m,0,.31+i*.045,-.08-i*.09,.10,.17,.09)
     for(let j=0;j<6;j++){const rad=j*.8;orb(j%2?m:b,.22+Math.cos(rad)*.23,.55+Math.sin(rad)*.22,-.37-j*.022,.10-j*.007,.1-j*.008,.092)}
     smile(0,-.145,.35,.11,.04);normalEyes=false;break
    case 'pudu':case 'huemul':
     for(const side of [-1,1]){
       e(b,side*.35,.25,-.04,.18,.09,.105,0,0,side*.45)
       if(hi)e(a,side*.36,.25,.035,.105,.049,.04,0,0,side*.45)
       const h=t==='huemul'?.43:.22,x=side*.17
       link(m,[x,.31,-.06],[x+side*.08,.31+h,-.08],t==='huemul'?.047:.035,head)
       if(t==='huemul'){
         link(m,[x+side*.045,.31+h*.50,-.07],[x+side*.18,.31+h*.79,-.1],.035,head)
         if(hi)link(m,[x+side*.07,.31+h*.68,-.08],[x+side*.03,.31+h*1.07,-.1],.028,head)
       }
     }
     muzzle(.15,.10,.18,.27)
     if(t==='pudu'&&hi)for(const side of [-1,1])e(a,side*.145,.25,.28,.045,.065,.035)
     orb(a,0,.58,-.33,.11,.12,.15);break
    case 'condor':
     e(a,0,-.02,.22,.26,.27,.17)
     beak(m)
     for(let i=0;i<(hi?8:5);i++){const rad=i*6.283/(hi?8:5);orb(a,Math.sin(rad)*.27,1.13,Math.cos(rad)*.20,.13,.14,.11)}
     break
   }
   if(normalEyes){
     const ey=t==='flamingo'?.07:t==='panda'? .045: .07,ex=t==='flamingo'?.10:t==='owl'?.18:t==='ghost'?.13:.175
     const z=t==='yeti'?.385:t==='condor'?.39:t==='hedgehog'?.39:t==='mushroom'?.265:t==='cactus'?.35:t==='flamingo'?.235:
       ['panda','owl','raccoon','penguin','humboldt'].includes(t)?.383:.349
     for(const side of [-1,1]){
       const small=t==='flamingo'||t==='mushroom'||t==='cactus'
       eye(side*ex,ey,z,small?.072:.092,small?.089:.115,side*.045)
       // The small warm cheeks read as vinyl blush rather than flat dots.
       if(hi&&!['capybara','dino','dragon','dolphin','koala','flamingo','condor','golem','penguin','humboldt','owl','raccoon','panda','hedgehog','yeti','wolf','tiger','unicorn'].includes(t))
         e('#edb0a1',side*(ex+.055),ey-.145,z-.029,.075,.038,.02,0,side*.16,0)
     }
     if(['octopus','butterfly','bee','cactus','mushroom'].includes(t))smile(0,-.145,t==='mushroom'?.282:t==='cactus'?.38:.357,.097,.04)
   }
   if(hi&&!special){
     // Seams and stitched cuffs accent the silhouette without altering its rig.
     const seam=outfit==='Gala'?'#8592aa':outfit==='Astronauta'?'#9aaabb':white
     for(const side of [-1,1]){orb(seam,side*bodyW*.62,.66,.275,.028,.073,.018,body,0,side*.45,-side*.3)}
   }
   if(look.accessory==='glasses'){
     for(const side of [-1,1])mesh('ring',dark,side*.16,.025,.42,.10,.115,.07,head)
     link(dark,[-.08,.045,.43],[.08,.045,.43],.02,head)
   }else if(look.accessory==='crown'){
     disc(gold,0,hh+.04,.02,.18,.07,.18,head)
     for(let j=0;j<5;j++){const angle=6.283*j/5;cp(gold,Math.sin(angle)*.14,hh+.13,Math.cos(angle)*.14,.063,.20,.063)}
   }else if(look.accessory==='headphones'){
     mesh('ring',dark,0,.05,-.04,.47,.47,.16,head)
     for(const side of [-1,1])e(cloth,side*.43,.01,.01,.075,.16,.15)
   }
   if(look.accessory==='bow'){
     e(cloth,.14,hh*.73,.20,.14,.075,.055,0,0,-.25);e(cloth,-.07,hh*.73,.20,.14,.075,.055,0,0,.25);e(gold,.035,hh*.73,.26,.053,.055,.045)
   }else if(look.accessory==='visor'){
     e(dark,0,hh*.62,.18,hx*.91,.095,.25)
     e(cloth,0,hh*.63,.35,hx*.86,.04,.19)
   }else if(look.accessory==='scarf'){
     orb(cloth,0,1.09,.07,bodyW*.92,.095,.29)
     orb(cloth,.22,.87,.30,.09,.25,.045,body,0,0,-.22)
     if(hi)for(let j=0;j<3;j++)orb(white,.16+j*.055,.69,.34,.017,.036,.014)
   }
   if(outfit==='Explorador'&&!special&&hi&&!['rabbit','huemul','unicorn','dragon','fox','wolf'].includes(t)){
     disc(cloth,0,hh*.75,-.07,.43,.06,.36,head);e(cloth,0,hh*.90,-.075,.29,.12,.29)
   }
   if(outfit==='Astronauta'&&!special&&hi){
     // Ring and small helmet fittings instead of translucent shell: readable on
     // phone/CPU fallback and never conceals the species face.
     mesh('ring','#bfcfdf',0,-.26,0,.35,.29,.09,head,Math.PI/2)
     for(const side of [-1,1])e('#b7c7d9',side*.39,-.18,0,.08,.10,.09)
   }
   if(merge){
     compact(head);compact(body);for(const lid of eyes)compact(lid);for(const part of extra)compact(part.joint);for(const limb of [...arms,...legs])compact(limb)
   }
   return {root,body,head,arms,feet:legs,legs,extra,eyes,character:c,
     dispose(){if(merge)root.traverse(n=>{if(owned.delete(n.geometry))n.geometry.dispose()})}}
 }
 return {build,dispose(){for(const g of owned)g.dispose();owned.clear();for(const g of forms.values())g.dispose();for(const m of materials.values())m.dispose();batchMaterial?.dispose();forms.clear();materials.clear()}}
}
