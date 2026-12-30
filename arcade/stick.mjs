// Capture just the steering finger. Actions remain available to the other thumb.
export function stick(el,signal,change,cardinal=false){
 el.innerHTML='<i></i>';el.classList.add('stick13');el.style.touchAction='none'
 let pointer=null,origin,axis=null
 const on=(target,event,fn)=>target.addEventListener(event,fn,{signal})
 function move(e){
  if(pointer!==e.pointerId)return
  if(e.cancelable)e.preventDefault()
  const b=el.getBoundingClientRect()
  let x=e.clientX-(origin?.x??b.left+b.width/2),y=e.clientY-(origin?.y??b.top+b.height/2)
  if(cardinal){
   axis=snapAxis(x,y,b.width,axis)
   if(axis!=='x')x=0
   if(axis!=='y')y=0
  }
  const d=Math.hypot(x,y),r=b.width*.31,m=Math.max(r,d)
  el.firstChild.style.transform='translate('+x*r/m+'px,'+y*r/m+'px)'
  if(cardinal?!axis:d<b.width*.085)change(0,0)
  else change(x/m,y/m)
 }
 function release(e){
  if(pointer==null||e.pointerId!=null&&pointer!==e.pointerId)return
  pointer=null;axis=origin=null;el.classList.remove('grip');el.firstChild.style.transform='';change(0,0,e.type!=='pointerup')
 }
 on(el,'pointerdown',e=>{if(pointer!==null||e.button!==0)return;e.preventDefault();pointer=e.pointerId
  // A thumb landing slightly off centre should not launch an unintended hop.
  const b=el.getBoundingClientRect()
  if(cardinal&&Math.hypot(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)<b.width*.23)origin={x:e.clientX,y:e.clientY}
  try{el.setPointerCapture(pointer)}catch{}
  el.classList.add('grip');move(e)})
 on(document,'pointermove',move)
 for(const key of ['pointerup','pointercancel','lostpointercapture'])on(key==='lostpointercapture'?el:document,key,release)
 on(window,'blur',release);on(document,'visibilitychange',release)
}

// Hysteresis at the centre and near diagonal boundaries keeps a drag stable.
export function snapAxis(x,y,width,prev=null){
 const horizontal=Math.abs(x),vertical=Math.abs(y)
 if(Math.max(horizontal,vertical)<width*(prev ? .08 : .145))return null
 if(prev==='x'&&horizontal*1.35>=vertical)return 'x'
 if(prev==='y'&&vertical*1.35>=horizontal)return 'y'
 return horizontal>vertical?'x':'y'
}
