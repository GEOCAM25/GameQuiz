const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
// Pixels relative to the shorter side, per second. The final portion of a
// swipe counts most, so holding still before accelerating doesn't spoil it.
export function measureFlick(points,size){
 const a=points[0],b=points.at(-1),dx=b.x-a.x,dy=b.y-a.y
 const length=Math.hypot(dx,dy),scale=clamp(size,235,560)
 const last=points.find(p=>b.t-p.t<=105&&p.t<b.t-18)||a
 const velocity=(.65*Math.hypot(b.x-last.x,b.y-last.y)/Math.max(34,b.t-last.t)+.35*length/Math.max(42,b.t-a.t))*375/scale
 const power=clamp(.04+.73*velocity+.42*length/scale,.05,1)
 const mid=points.reduce((p,q)=>Math.abs(q.y-a.y-dy/2)<Math.abs(p.y-a.y-dy/2)?q:p,a)
 const spin=dy< -15?clamp((a.x+dx*(mid.y-a.y)/dy-mid.x)/scale*13,-1,1):0
 return {dx,dy,length,power,spin,shot:length>=Math.max(24,scale*.082)&&(velocity>.065||-dy>=scale*.16)}
}
export function flickPanel(text){
 return `<div class="flick-panel"><span aria-hidden="true">↗</span><div><b>${text}</b><small>Más rápido, más fuerza</small></div><div class="swipe-gauge" aria-hidden="true"><i></i></div></div>`
}
export function bindFlick(canvas,root,{ready,tap,move,release,cancel,signal}){
 const gauge=root.querySelector('.swipe-gauge'),line=document.createElement('i')
 line.className='flick-vector';line.hidden=true;canvas.parentElement.append(line)
 const on=(el,type,fn)=>el.addEventListener(type,fn,{signal})
 let path=null,id
 const point=e=>({x:e.clientX,y:e.clientY,t:e.timeStamp})
 function clear(){
  if(!path)return
  path=null;line.hidden=true;gauge.style.removeProperty('--power');cancel?.()
 }
 on(canvas,'pointerdown',e=>{
  if(path||!ready()||e.button!==0)return
  e.preventDefault();canvas.setPointerCapture(e.pointerId);id=e.pointerId;path=[point(e)]
 })
 function track(e,up){
  if(!path||id!==e.pointerId)return
  if(!ready())return clear()
  const a=path[0]
  path.push(point(e))
  const info=measureFlick(path,Math.min(canvas.clientWidth,canvas.clientHeight))
  const {length,dx,dy,power}=info
  if(up){
   path=null;line.hidden=true;gauge.style.removeProperty('--power')
   if(length<10)tap?.(e)
   else release(info,a)
   return
  }
  if(length<8)return
  line.hidden=false
  Object.assign(line.style,{left:a.x+'px',top:a.y+'px',width:length+'px',transform:'rotate('+Math.atan2(dy,dx)+'rad)'})
  gauge.style.setProperty('--power',power*100+'%')
  move?.(info,a)
 }
 on(canvas,'pointermove',e=>track(e,false));on(canvas,'pointerup',e=>track(e,true))
 for(const type of ['pointercancel','lostpointercapture'])on(canvas,type,e=>{if(id===e.pointerId)clear()})
 on(window,'blur',clear);on(document,'visibilitychange',clear)
 return clear
}
export function shotKeys(e,shoot,turn,power){
 if(/^(INPUT|BUTTON|TEXTAREA|SELECT)$/.test(e.target.tagName)||document.querySelector('dialog[open]'))return
 if(e.code==='Space'){if(!e.repeat)shoot()}
 else if(e.key==='ArrowLeft'||e.key==='ArrowRight')turn(e.key==='ArrowLeft'?-1:1)
 else if(e.key==='ArrowUp'||e.key==='ArrowDown')power(e.key==='ArrowUp'?.04:-.04)
 else return
 e.preventDefault()
}
