import {MOTOR_SHELLS,MOTOR_SHELLS_LOW} from './motor-shell-models.mjs'
import {MOTOR_DIFFICULTIES,MOTOR_WEATHER} from './motor-modern.mjs'
import {stage} from './world.mjs'
import {vehicles,model,powers,circuits} from './motor.mjs'
import {storage} from './ui.mjs'

export function buildVehicle(w,id,color,detail=true,modern=false){
 const {group,disc,box,orb}=w
 const g=group(),chassis=group(0,0,0,g),fire=[],wheels=[]
 const trim='#181c35',black='#0e1328',silver='#adbed9',white='#fffbe7',glass='#254469',cyan='#7cefff'
 const kart=id==='kart',formula=id==='formula',buggy=id==='buggy',truck=id==='truck'
 const radius=kart ? .51 : truck ? .662 : buggy ? .49 : formula ? .432 : .402
 const root=group(0,truck ? .44 : buggy ? .14 : formula ? -.1 : 0,0,chassis)
 let shellResource=null;
 if(modern){const data=(w.webgl&&detail?MOTOR_SHELLS:MOTOR_SHELLS_LOW)[id]||MOTOR_SHELLS_LOW.sport,T=w.T,geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(data.position,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(data.normal,3));geometry.setIndex(data.index);geometry.computeBoundingSphere();const material=new T.MeshStandardMaterial({color,roughness:.34,metalness:.09});const mesh=new T.Mesh(geometry,material);root.add(mesh);shellResource=[geometry,material];}
 const block=(c,x,y,z,a,b,d)=>box(c,x,y,z,a,b,d,root)
 const puff=(c,x,y,z,a,b,d)=>orb(c,x,y,z,a,b,d,root)
 // Soft, inflated body panels read like toy cars rather than rectangular blocks.
 const bumper=(z,y,width)=>{
   puff(trim,0,y,z,width,.18,.2)
   puff(silver,0,y+.035,z+Math.sign(z)*.105,width*.83,.085,.107)
 }
 const eye=(x,y,z,s=.25)=>{
   puff(white,x,y,z,s,s*.78,.105)
   puff(glass,x+.045,y,z-.09,s*.55,s*.54,.069)
   puff(white,x+.08,y+.055,z-.151,.047,.045,.022)
 }
 const badge=(x,y,z,col,r=.18)=>{
   const bg=tube(white,x,y,z,r,.055,r);bg.rotation.x=Math.PI/2
   const mark=tube(col,x,y,z+.036,r*.63,.035,r*.63);mark.rotation.x=Math.PI/2
 }
 const tube=(c,x,y,z,a,b,d)=>disc(c,x,y,z,a,b,d,root)
 const shade=disc('#292943',0,.048,0,1.38,.022,2.3,g)
 const wing=(h,z,width)=>{
   block(trim,0,h,z,width,.13,.48)
   for(const i of [-1,1]){
     block(trim,i*.5,h-.19,z,.1,.38,.2)
     block(color,i*width*.49,h,z,.08,.34,.57)
   }
 }
 for(const sign of [-1,1])for(const z of [-1.26,1.25]){
   const wheel=group(sign*(truck?1.095:kart||buggy||formula?1.02:.939),radius+.036,z,chassis)
   const width=kart ? .48 : truck ? .49 : formula ? .44 : .36
   const axle=group(0,0,0,wheel)
   axle.rotation.z=Math.PI/2
   disc(black,0,0,0,radius,width,radius,axle)
   if(detail){
     // The sidewall curls inward at both shoulders, leaving a thick rubber tire.
     disc('#303248',0,-sign*(width*.44),0,radius*.94,.10,radius*.94,axle)
     disc(black,0,sign*(width*.44),0,radius*.94,.10,radius*.94,axle)
   }
   disc(silver,0,-sign*(width/2+.009),0,radius*.65,.03,radius*.65,axle)
   if(detail){
     disc(trim,0,-sign*(width/2+.03),0,radius*.48,.04,radius*.48,axle)
     disc(color,0,-sign*(width/2+.069),0,radius*.25,.055,radius*.25,axle)
     for(let k=0;k<5;k++){
       const ang=k*Math.PI*.4
       box(silver,sign*(width/2+.06),Math.cos(ang)*radius*.42,Math.sin(ang)*radius*.42,.04,radius*.47,.067,wheel).rotation.x=ang
     }
     if(truck||buggy)for(let k=0;k<12;k++){
       const ang=Math.PI*k/6
       box('#24263a',0,radius*Math.cos(ang),radius*Math.sin(ang),width+.02,.065,radius*.32,wheel).rotation.x=ang
     }
   }
   wheels.push(wheel)
 }
 block(trim,0,.38,0,formula?1.1:1.72,.29,3.67)
 let head
 if(kart){
   // Zorro Jet: open cockpit with a scarf, goggles, gloves and a rear-mounted motor.
   const fur='#ff821e',cream='#fff2cc',aqua='#11efee'
   if(!modern){block(color,0,.55,0,1.30,.24,3.0);puff(color,0,.59,0,.86,.27,1.99);puff(color,0,.84,-1.34,.79,.25,.78)}
   bumper(-1.97,.5,1.13);bumper(1.94,.5,1.13)
   block(aqua,0,.49,-1.95,2.32,.14,.24)
   block(aqua,0,.49,1.93,2.32,.14,.24)
   block(color,0,.84,-1.43,1.29,.32,1.04)
   block(white,0,1.02,-1.43,.26,.04,1.07)
   block(trim,0,.89,1.29,1.39,.63,1.14)
   for(let j=0;j<4;j++)block(silver,0,1.22,1.03+j*.19,1.09,.08,.07)
   wing(1.43,1.81,2.08)
   block(color,0,1.5,1.82,1.87,.048,.4)
   orb('#5727b9',0,1.02,.04,.55,.58,.57,root)
   tube(aqua,0,1.36,0,.54,.2,.54)
   head=group(0,1.96,0,root)
   orb(fur,0,0,0,.79,.71,.71,head)
   orb(cream,0,-.19,-.45,.64,.38,.36,head)
   orb(black,0,-.13,-.81,.125,.09,.09,head)
   for(const i of [-1,1]){
     block(color,i*.92,.57,0,.47,.41,1.36)
     block(white,i*.92,.78,0,.45,.045,.25)
     block(aqua,i*.52,1.29,.65,.21,.13,.82).rotation.x=-.22
     block('#5727b9',i*.43,1.08,-.4,.2,.28,.78).rotation.x=.21
     orb(white,i*.42,1.15,-.75,.19,.21,.19,root)
     const ear=group(i*.52,.56,0,head)
     ear.rotation.z=-i*.32
     w.shape('cone',fur,0,.1,0,.318,.72,.248,ear)
     w.shape('cone','#4c2357',0,.31,0,.145,.32,.12,ear)
     orb(trim,i*.29,.07,-.58,.32,.26,.16,head)
     orb('#2461ae',i*.29,.07,-.63,.27,.206,.139,head)
     orb(white,i*.29-.056,.145,-.76,.051,.054,.032,head)
     disc(trim,i*.747,.04,.03,.19,.072,.19,head).rotation.z=Math.PI/2
     disc(aqua,i*.791,.04,.03,.115,.04,.115,head).rotation.z=Math.PI/2
   }
   disc(trim,0,.06,0,.787,.125,.717,head)
   disc('#f9ed49',0,.065,.72,.13,.057,.13,head).rotation.x=Math.PI/2
 }else if(formula){
   if(!modern){puff(color,0,.61,-.16,.52,.31,2.08);puff(color,0,.77,-1.28,.38,.20,.92)}
   block(trim,0,.46,-2.06,2.24,.12,.53)
   block(white,0,.822,-1.34,.2,.033,1.52)
   block(black,0,.723,0,.87,.28,1.12)
   orb('#fff04d',0,1.01,0,.45,.44,.43,root)
   puff(white,0,1.37,.02,.09,.08,.36)
   orb(glass,0,.98,-.19,.35,.18,.254,root)
   block(color,0,1.03,.8,.53,.65,.46)
   block(trim,0,1.15,.52,.25,.21,.22)
   for(const i of [-1,1]){
     block(color,i*.62,.6,.03,.48,.5,1.34)
     block(white,i*.65,.735,.09,.5,.08,1.32)
     block(color,i*1.06,.58,-2.08,.1,.31,.64)
     for(const z of [-1.26,1.25])block(trim,i*.58,.55,z,.89,.1,.15)
   }
   wing(1.15,1.82,1.83)
   block(color,0,1.21,1.82,1.73,.09,.14)
 }else if(truck){
   if(!modern){block(color,0,.70,0,1.85,.63,3.76);puff(color,0,.89,-1.25,1.02,.41,.88);puff(color,0,1.05,1.25,1.02,.29,.82)}
   bumper(-2.03,.49,1.14);bumper(2.12,.49,1.14)
   block(trim,0,1.13,1.25,1.67,.115,1.31)
   puff(glass,0,1.43,-.39,.95,.55,.98)
   if(detail)for(const i of [-1,1])eye(i*.4,1.51,-1.19,.29)
   block(color,0,1.915,-.34,1.97,.14,1.92)
   block(trim,0,2.035,-.99,1.66,.16,.22)
   for(let k=-2;k<=2;k++)block('#fff8c3',k*.32,2.05,-1.12,.22,.145,.12)
   block(trim,0,.79,-2.037,1.18,.48,.091)
   for(const i of [-1,1]){
     block(color,i*.90,1.47,.44,.12,.79,.18)
     block(color,i*.90,1.46,-1.20,.12,.76,.16)
     block(color,i*.935,1.16,1.25,.16,.25,1.54)
     for(const z of [-1.26,1.25]){
       puff(trim,i*1.055,.91,z,.43,.31,.83)
       puff(color,i*1.055,1.04,z,.37,.25,.72)
     }
     if(detail)puff('#ffd943',i*.95,1.11,.32,.072,.19,.41).rotation.x=i*.39
   }
   block(trim,0,.49,2.115,2.05,.21,.24)
   block(silver,0,.87,2.037,.48,.078,.073)
 }else if(buggy){
   if(!modern){puff(color,0,.68,0,.9,.3,1.87);puff(color,0,.81,-1.29,.86,.26,.6)}
   bumper(-1.8,.48,.98);bumper(1.88,.5,.98)
   block(trim,0,.91,.08,1.43,.2,1.78)
   block(trim,0,.7,1.83,1.46,.62,.45)
   for(const i of [-1,1]){
     block(color,i*.71,.98,.13,.104,.13,2.88)
     for(const z of [-1,1])block(trim,i*.61,1.28,z*.67,.12,1.25,.12).rotation.x=-z*.65
     block(trim,i*.61,1.71,.05,.1,.11,.84)
     block('#514585',i*.295,1.19,.29,.42,.55,.18)
     if(detail){
       puff(i===1?'#ffad32':'#47dafa',i*.295,1.47,.14,.27,.29,.29)
       puff(glass,i*.295,1.48,-.09,.255,.14,.12)
       for(const z of [-1.26,1.25])puff(color,i*.88,.91,z,.39,.23,.66)
     }
     block(silver,i*.61,.62,1.45,.074,.074,1.1).rotation.y=i*.29
     tube(white,i*.55,1.86,-.42,.15,.16,.15).rotation.x=Math.PI/2
   }
   block(color,0,1.76,0,1.46,.105,.93)
   block(color,0,1.41,1.87,1.77,.11,.33)
   for(const i of [-1,1])block(trim,i*.55,1.22,1.87,.104,.48,.12)
   tube(trim,0,1.01,1.05,.57,.29,.57)
   tube(silver,0,1.16,1.05,.34,.04,.34)
 }else{
   if(!modern){block(color,0,.57,0,1.76,.36,3.54);puff(color,0,.72,0,1.06,.37,2.02);puff(color,0,.79,-1.26,.99,.32,.85)}
   puff(glass,0,1.12,.16,.88,.58,1.13)
   if(detail)for(const i of [-1,1])eye(i*.32,1.19,-.91,.24)
   bumper(-2.03,.49,1.04);bumper(2.04,.49,1.04)
   puff('#5085aa',0,1.46,-.18,.65,.09,.70)
   block('#253252',0,1.13,1.22,1.66,.08,.83).rotation.x=.64
   puff(color,0,1.49,.22,.79,.23,.89)
   for(const i of [-1,1]){
     puff(white,i*.2,1.66,.22,.115,.034,.70)
     block(white,i*.2,.93,-1.53,.23,.025,.85)
     block(white,i*.2,1.01,1.72,.23,.03,.45)
     puff(color,i*.999,.91,-.63,.19,.12,.18)
     for(const z of [-1.26,1.25]){
       puff(color,i*.82,.85,z,.43,.45,.72)
       if(detail)puff(white,i*1.16,1.0,z,.07,.09,.36)
     }
   }
   wing(1.26,1.76,2.02)
 }
 for(const i of [-1,1]){
   const x=i*(formula ? .23 : buggy ? .54 : .65),z=truck||buggy?2.06:formula?1.976:2
   block(trim,x,.709,z,.62,.26,.082)
   puff('#ff4655',x,.745,z+.063,formula ? .17 : .255,.10,.071)
   if(detail)puff('#ffd3a0',x-.037,.777,z+.119,.076,.034,.028)
   block(silver,x,.375,z,.265,.182,.18)
   puff('#fff5b2',x,.783,buggy?-1.78:formula?-2.2:-2.04,formula ? .10 : .245,.11,.09)
   if(detail){
     const zFront=buggy?-1.85:formula?-2.22:-2.115
     puff(white,x-.04,.814,zFront,.077,.045,.031)
   }
   fire.push(orb(cyan,x,.375,z+.42,.145,.135,.53,root))
 }
 if(!formula){
   const z=truck?2.15:buggy?1.92:2.10
   puff('#fff5c8',0,.56,z,.27,.115,.071)
   if(detail)badge(0,.91,z,color,.16)
 }
 // Visible from the chase camera, each model has its own playful rear detail.
 let antenna=null
 if(detail&&(truck||buggy||sportHint())){
   const z=truck?.98:buggy?.78:1.13
   antenna=group(.66,truck?1.54:buggy?1.79:1.25,z,root)
   disc(silver,0,.37,0,.033,.74,.033,antenna)
   if(truck){
     puff('#ff405e',0,.86,0,.17,.15,.17)
   }else if(buggy){
     w.shape('cone','#ffcf31',.13,.7,0,.27,.38,.04,antenna).rotation.z=-Math.PI/2
   }else{
     puff('#ffdf43',0,.8,0,.14,.14,.14)
   }
 }
 function sportHint(){return id==='sport'}
 fire.forEach(o=>o.visible=false)
 return {g,chassis,fire,wheels,shade,radius,head,antenna,dispose(){shellResource?.forEach(r=>r.dispose())}}
}

export function preference(){return model(storage.get('gq8-vehicle','kart')).id}
export function garageUI(){
 return `<div class="garage8" hidden>
   <div class="garage-stage"><canvas aria-label="Vista previa del vehículo en 3D"></canvas><button type="button" data-dir="-1" aria-label="Vehículo anterior">‹</button><button type="button" data-dir="1" aria-label="Vehículo siguiente">›</button></div>
   <div class="vehicle-title" aria-live="polite"></div><div class="motor-vehicle-stats"></div>
   <div class="garage-list">${vehicles.map(v=>`<button type="button" data-car="${v.id}">${v.kind}</button>`).join('')}</div>
   <label class="field">Primera pista<select name="motorStart">${circuits.map((c,i)=>`<option value="${i}">${c.name}</option>`).join('')}</select></label>
   <label class="field">Campeonato<select name="motorSeries"><option value="1">Exprés · 1 circuito</option><option value="3">Copa · 3 circuitos</option><option value="5" selected>Gran tour · 5 circuitos</option></select></label>
   <label class="field">Nivel de rivales CPU<select name="motorDifficulty">${Object.entries(MOTOR_DIFFICULTIES).map(([k,v])=>'<option value="'+k+'" '+(k==='normal'?'selected':'')+'>'+v+'</option>').join('')}</select></label>
   <label class="field">Ambientación<select name="motorWeather">${Object.entries(MOTOR_WEATHER).map(([k,v])=>'<option value="'+k+'">'+v.icon+' '+v.name+'</option>').join('')}</select></label>
   <details class="guide9"><summary>Guía de conducción y cristales</summary><small>Freno (S/↓) en curvas cerradas. Derrape (F) mientras giras para recargar. En lluvia hay menos agarre y el freno necesita más distancia.</small>
     ${Object.values(powers).map(f=>`<div><b style="color:${f.color}">${f.icon} ${f.name}</b> ${f.tip}</div>`).join('')}
     <small>Pulso recarga el nitro y suma 1 s al rival de delante si está a 65 m o menos y sin escudo. En sala se aplica al final de la pista. Máximo 3 s por piloto.</small>
   </details>
 </div>`
}
export function garagePicker(el,id,reduced,onChange){
 const canvas=el.querySelector('canvas')
 const w=stage(canvas,'#e1e3ff',true),{camera,disc,group}=w
 canvas.style.background='transparent'
 camera.position.set(5.2,3.52,-7.15);camera.lookAt(0,.89,0)
 const pivot=group()
 disc('#7865cd',0,-.18,0,3.14,.32,3.14,pivot)
 disc('#efeaff',0,-.02,0,3.14,.09,3.14,pivot)
 const models=vehicles.map(car=>buildVehicle(w,car.id,car.color,true,true))
 let frame,last=0,current=0,spin=0
 function render(t){
   if(!reduced)frame=requestAnimationFrame(render)
   if(t-last<(w.webgl?22:72))return
   last=t
   if(!reduced)spin+=w.webgl ? .012 : .03
   models[current].g.rotation.y=spin
   w.draw(aspect=>{
     const h=Math.max(2.31,3.82/aspect)
     Object.assign(camera,{top:h,bottom:-h,left:-h*aspect,right:h*aspect})
   })
 }
 function choose(v){
   current=vehicles.indexOf(v);spin=0
   models.forEach((m,i)=>m.g.visible=i===current)
   el.querySelector('.vehicle-title').innerHTML=`<b>${v.name}</b><span>${v.perk}</span>`;
   const stats=[['Velocidad',v.top/1.27],['Aceleración',v.accel/.034],['Agarre',(1.25-v.grip)/.68],['Resistencia',v.damage/.77]];
   el.querySelector('.motor-vehicle-stats').innerHTML=stats.map(([name,value])=>`<span><b>${name}</b><i><i style="width:${Math.max(10,Math.min(100,value*100))}%"></i></i></span>`).join('')
   el.querySelectorAll('[data-car]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.car===v.id))
   cancelAnimationFrame(frame);last=-1000;render(performance.now())
 }
 el.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   const v=b.dataset.car?model(b.dataset.car):vehicles[(current+vehicles.length+Number(b.dataset.dir))%vehicles.length]
   choose(v);storage.set('gq8-vehicle',v.id);onChange?.(v.id)
 }
 choose(model(id))
 const watch=new ResizeObserver(()=>{if(reduced){last=-1000;render(performance.now())}})
 watch.observe(canvas)
 return ()=>{watch.disconnect();el.onclick=null;cancelAnimationFrame(frame);models.forEach(m=>m.dispose());w.destroy()}
}
