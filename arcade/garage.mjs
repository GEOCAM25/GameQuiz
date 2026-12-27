import {stage} from './world.mjs'
import {vehicles,model,powers} from './motor.mjs'
import {storage} from './ui.mjs'

export function buildVehicle(w,id,color,detail=true){
 const {group,disc,box,orb}=w
 const g=group(),chassis=group(0,0,0,g),fire=[],wheels=[]
 const trim='#181c35',black='#0e1328',silver='#adbed9',white='#fffbe7',glass='#254469',cyan='#7cefff'
 const kart=id==='kart',formula=id==='formula',buggy=id==='buggy',truck=id==='truck'
 const radius=kart ? .51 : truck ? .662 : buggy ? .49 : formula ? .432 : .402
 const root=group(0,truck ? .44 : buggy ? .14 : formula ? -.1 : 0,0,chassis)
 const block=(c,x,y,z,a,b,d)=>box(c,x,y,z,a,b,d,root)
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
   block(color,0,.57,0,1.52,.38,3.92)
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
   block(color,0,.58,-.12,.76,.45,4.12)
   block(trim,0,.46,-2.06,2.24,.12,.53)
   block(white,0,.822,-1.34,.2,.033,1.52)
   block(black,0,.723,0,.87,.28,1.12)
   orb('#fff04d',0,.975,0,.36,.36,.37,root)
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
   block(color,0,.74,0,2.03,.72,4.05)
   block(trim,0,1.13,1.25,1.67,.115,1.31)
   block(glass,0,1.46,-.37,1.86,.8,1.79)
   block(color,0,1.915,-.34,1.97,.14,1.92)
   block(trim,0,2.035,-.99,1.66,.16,.22)
   for(let k=-2;k<=2;k++)block('#fff8c3',k*.32,2.05,-1.12,.22,.145,.12)
   block(trim,0,.79,-2.037,1.18,.48,.091)
   for(const i of [-1,1]){
     block(color,i*.90,1.47,.44,.12,.79,.18)
     block(color,i*.90,1.46,-1.20,.12,.76,.16)
     block(color,i*.935,1.16,1.25,.16,.25,1.54)
     for(const z of [-1.26,1.25])block(trim,i*1.083,1.01,z,.49,.17,1.57)
   }
   block(trim,0,.49,2.115,2.05,.21,.24)
   block(silver,0,.87,2.037,.48,.078,.073)
 }else if(buggy){
   block(color,0,.67,0,1.53,.45,3.5)
   block(trim,0,.91,.08,1.43,.2,1.78)
   block(trim,0,.7,1.83,1.46,.62,.45)
   for(const i of [-1,1]){
     block(color,i*.71,.98,.13,.104,.13,2.88)
     for(const z of [-1,1])block(trim,i*.61,1.28,z*.67,.12,1.25,.12).rotation.x=-z*.65
     block(trim,i*.61,1.71,.05,.1,.11,.84)
     block('#514585',i*.295,1.19,.29,.42,.55,.18)
     block(silver,i*.61,.62,1.45,.074,.074,1.1).rotation.y=i*.29
     tube(white,i*.55,1.86,-.42,.15,.16,.15).rotation.x=Math.PI/2
   }
   block(color,0,1.76,0,1.46,.105,.93)
   block(color,0,1.41,1.87,1.77,.11,.33)
   for(const i of [-1,1])block(trim,i*.55,1.22,1.87,.104,.48,.12)
   tube(trim,0,1.01,1.05,.57,.29,.57)
   tube(silver,0,1.16,1.05,.34,.04,.34)
 }else{
   block(color,0,.66,0,2,.51,3.99)
   block(color,0,.79,.25,1.92,.41,3.48)
   block(glass,0,1.04,.21,1.72,.75,1.91)
   block('#5085aa',0,1.14,-.81,1.63,.11,.78).rotation.x=-.64
   block('#253252',0,1.13,1.22,1.66,.08,.83).rotation.x=.64
   block(color,0,1.4,.22,1.76,.11,1.65)
   for(const i of [-1,1]){
     block(white,i*.2,1.46,.22,.23,.018,1.65)
     block(white,i*.2,.93,-1.53,.23,.025,.85)
     block(white,i*.2,1.01,1.72,.23,.03,.45)
     block(color,i*.999,.91,-.63,.24,.128,.21)
   }
   wing(1.26,1.76,2.02)
 }
 for(const i of [-1,1]){
   const x=i*(formula ? .23 : buggy ? .54 : .65),z=truck||buggy?2.06:formula?1.976:2
   block(trim,x,.709,z,.62,.26,.082)
   block('#ff4655',x,.736,z+.05,formula ? .33 : .49,.139,.052)
   block('#ffd3a0',x,.759,z+.08,.15,.043,.035)
   block(silver,x,.375,z,.265,.182,.18)
   block(white,x,.783,buggy?-1.78:formula?-2.2:-2.04,formula ? .14 : .47,.157,.07)
   fire.push(orb(cyan,x,.375,z+.42,.145,.135,.53,root))
 }
 if(!formula)block('#fff5c8',0,.58,2.057,.43,.187,.043)
 fire.forEach(o=>o.visible=false)
 return {g,chassis,fire,wheels,shade,radius,head}
}

export function preference(){return model(storage.get('gq8-vehicle','kart')).id}
export function garageUI(){
 return `<div class="garage8" hidden>
   <div class="garage-stage"><canvas aria-label="Vista previa del vehículo en 3D"></canvas><button type="button" data-dir="-1" aria-label="Vehículo anterior">‹</button><button type="button" data-dir="1" aria-label="Vehículo siguiente">›</button></div>
   <div class="vehicle-title" aria-live="polite"></div>
   <div class="garage-list">${vehicles.map(v=>`<button type="button" data-car="${v.id}">${v.kind}</button>`).join('')}</div>
   <details class="guide9"><summary>Guía de cristales</summary>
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
 const models=vehicles.map(car=>buildVehicle(w,car.id,car.color))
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
   el.querySelector('.vehicle-title').innerHTML=`<b>${v.name}</b><span>${v.perk}</span>`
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
 return ()=>{watch.disconnect();el.onclick=null;cancelAnimationFrame(frame);w.destroy()}
}
