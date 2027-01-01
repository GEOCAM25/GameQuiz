// A short press is one bite. Hold repeats use elapsed foreground time, never catch up.
export function cakeHold({signal,paused,bite,buttons}){
 let finger=null,timer=0
 const opts={signal}
 const stop=()=>{finger=null;clearTimeout(timer)}
 function repeat(){
  if(finger===null||paused()||document.hidden||!bite())return stop()
  timer=setTimeout(repeat,165)
 }
 function begin(e){
  if(finger!==null||e.button!==0||e.isPrimary===false||e.currentTarget.disabled||paused()||document.hidden)return
  e.preventDefault()
  finger=e.pointerId
  try{e.currentTarget.setPointerCapture(finger)}catch{}
  if(!bite()||signal.aborted)return stop()
  timer=setTimeout(repeat,420)
 }
 for(const el of buttons){
  el.addEventListener('pointerdown',begin,opts)
  el.addEventListener('contextmenu',e=>e.preventDefault(),opts)
  el.addEventListener('lostpointercapture',e=>{if(e.pointerId===finger)stop()},opts)
 }
 for(const event of ['pointerup','pointercancel'])document.addEventListener(event,e=>{if(e.pointerId===finger)stop()},opts)
 window.addEventListener('blur',stop,opts)
 document.addEventListener('visibilitychange',stop,opts)
 signal.addEventListener('abort',stop,{once:true})
 for(const button of buttons)button.addEventListener('click',e=>{if(!e.detail&&!button.disabled&&!paused()&&!document.hidden)bite()},opts)
 return stop
}
