// Capture just the steering finger. Actions remain available to the other thumb.
export function stick(el,signal,change){
 el.innerHTML='<i></i>';el.classList.add('stick13')
 let pointer=null
 const on=(target,event,fn)=>target.addEventListener(event,fn,{signal})
 function move(e){
  if(pointer!==e.pointerId)return
  const b=el.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
  const d=Math.hypot(x,y),r=b.width*.31,m=Math.max(r,d)
  el.firstChild.style.transform='translate('+x*r/m+'px,'+y*r/m+'px)'
  if(d<b.width*.085)change(0,0)
  else change(x/m,y/m)
 }
 function release(e){
  if(pointer==null||e.pointerId!=null&&pointer!==e.pointerId)return
  pointer=null;el.classList.remove('grip');el.firstChild.style.transform='';change(0,0)
 }
 on(el,'pointerdown',e=>{if(pointer!==null||e.button!==0)return;e.preventDefault();pointer=e.pointerId;el.setPointerCapture(pointer);el.classList.add('grip');move(e)})
 on(el,'pointermove',move)
 for(const key of ['pointerup','pointercancel','lostpointercapture'])on(el,key,release)
 on(window,'blur',release);on(document,'visibilitychange',release)
}
