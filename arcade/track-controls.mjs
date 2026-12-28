// Steering is continuous. Last pressed wins, releasing it restores any other
// finger or key that is still down. A captured pointer can cross both arrows.
export function steeringInput(changed){
 const held=new Map()
 let active=0
 function publish(){
   const direction=Array.from(held.values()).at(-1)??0
   if(direction!==active){active=direction;changed(direction)}
 }
 return {
   press(id,dir){if(held.get(id)===dir)return;held.delete(id);held.set(id,dir);publish()},
   release(id){if(held.delete(id))publish()},
   clear(){held.clear();publish()}
 }
}
export function bindSteering(buttons,on,allowed,changed){
 const arrows=Array.from(buttons)
 const input=steeringInput(dir=>{
   for(const button of arrows)button.classList.toggle('steering',+button.dataset.steer===dir)
   changed(dir)
 })
 const pointers=new Map()
 function release(e){
   if(pointers.delete(e.pointerId))input.release(e.pointerId)
 }
 for(const b of arrows){
   on(b,'pointerdown',e=>{
     if(!allowed()||e.button!==0)return
     e.preventDefault()
     b.setPointerCapture(e.pointerId)
     const [left,right]=arrows.map(el=>el.getBoundingClientRect())
     pointers.set(e.pointerId,(left.right+right.left)/2)
     input.press(e.pointerId,+b.dataset.steer)
   })
   on(b,'pointermove',e=>{
     if(!pointers.has(e.pointerId)||!allowed())return
     const x=e.clientX-pointers.get(e.pointerId)
     if(Math.abs(x)>3)input.press(e.pointerId,x<0?-1:1)
   })
   for(const event of ['lostpointercapture','pointercancel','pointerup'])on(b,event,release)
 }
 const keys=new Map([['ArrowLeft',-1],['KeyA',-1],['ArrowRight',1],['KeyD',1]])
 on(window,'keydown',e=>{
   if(!allowed()||!keys.has(e.code)||e.target.matches('input,textarea,select')||document.querySelector('dialog[open]'))return
   e.preventDefault()
   if(!e.repeat)input.press(e.code,keys.get(e.code))
 })
 on(window,'keyup',e=>input.release(e.code))
 const reset=()=>{pointers.clear();input.clear()}
 on(window,'blur',reset)
 on(document,'visibilitychange',reset)
 return reset
}

export function progressPercent(distance,length){
 return Math.max(0,Math.min(100,distance/length*100))
}
export function placeInRace(run,others,delay=()=>0){
 let place=1,i=0
 for(const [id,p] of others){
   if(id==='record')continue
   if(run.finish?p.finish&&p.finish+delay(i)<run.finish:p.finish||p.z>run.z)place++
   i++
 }
 return place
}

export function raceRibbon(el,length){
 const markers=new Map(),fill=el.querySelector('i')
 let previous=-Infinity
 const pct=z=>progressPercent(z,length).toFixed(2)+'%'
 return function update(ms,run,others){
   fill.style.width=pct(run.z)
   if(ms-previous<80&&!run.finish)return
   previous=ms
   for(const [id,player] of others){
     if(id==='record')continue
     let marker=markers.get(id)
     if(!marker){
       marker=document.createElement('span')
       marker.className='pursuit-marker'
       marker.setAttribute('aria-hidden','true')
       el.append(marker);markers.set(id,marker)
     }
     marker.style.left=pct(player.z)
   }
   for(const [id,marker] of markers)if(!others.has(id)){marker.remove();markers.delete(id)}
 }
}
