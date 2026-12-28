import {esc} from './ui.mjs'

// Shared fine adjustments for sports. The range remains the source of truth,
// with accessible touch targets and the same input callback as dragging it.
export function stepValue(value,min,max,step,direction,wrap=false){
 const lo=Number(min),hi=Number(max),size=Math.abs(Number(step)||1),v=Number(value);
 if(!Number.isFinite(v)||!Number.isFinite(lo)||!Number.isFinite(hi)||lo>hi)return lo||0;
 let n=Math.round((v-lo)/size)*size+lo+size*Math.sign(direction);
 if(wrap&&n>hi+1e-8)n=lo;else if(wrap&&n<lo-1e-8)n=hi;
 return +Math.max(lo,Math.min(hi,n)).toFixed(6);
}
export function precisionField({name,id,output,min,max,step=1,value,text=value,wrap=false}){
 return `<div class="precision-field"><label for="${esc(id)}">${esc(name)} <output id="${esc(output)}" for="${esc(id)}">${esc(text)}</output></label><div class="precision-range"><button type="button" data-step="-1" aria-label="Reducir ${esc(name)}" data-for="${esc(id)}">−</button><input type="range" id="${esc(id)}" min="${min}" max="${max}" step="${step}" value="${value}" data-wrap="${wrap?1:0}"><button type="button" data-step="1" aria-label="Aumentar ${esc(name)}" data-for="${esc(id)}">+</button></div></div>`;
}
export function bindPrecision(root,canAct){
 const buttons=[...root.querySelectorAll('[data-step][data-for]')],ranges=buttons.map(b=>root.querySelector('#'+b.dataset.for));
 let active=null,holdTimer=null,repeatTimer=null;
 const release=()=>{active=null;clearTimeout(holdTimer);clearInterval(repeatTimer);holdTimer=repeatTimer=null};
 function adjust(button){
  const range=root.querySelector('#'+button.dataset.for);
  if(!canAct()||button.disabled||!range||range.disabled)return;
  range.value=stepValue(range.value,range.min,range.max,range.step,+button.dataset.step,range.dataset.wrap==='1');
  range.dispatchEvent(new Event('input',{bubbles:true}));
 }
 for(const button of buttons){
  button.onclick=e=>{if(e.detail===0)adjust(button)};
  button.onpointerdown=e=>{if(e.button!==0||!canAct()||button.disabled)return;e.preventDefault();release();button.setPointerCapture?.(e.pointerId);active=e.pointerId;adjust(button);holdTimer=setTimeout(()=>{repeatTimer=setInterval(()=>adjust(button),95)},420)};
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{if(active===e.pointerId)release()};
 }
 function update(enabled){buttons.forEach(b=>{b.disabled=!enabled});ranges.forEach(r=>{if(!r)return;r.style.setProperty('--meter',((+r.value-+r.min)/(+r.max-+r.min)*100)+'%')});if(!enabled)release()}
 return {update,destroy:release}
}
// Feedback only after the actual simulated ball/pin motion has completed.
export function shotNotice(message,{tone='good',count=0}={}){
 return {message:String(message),tone,count:Math.max(0,Math.floor(Number(count)||0))}
}
export function cueStrike(frames,time,at){
 if(!frames?.[0]?.[0]||!frames[1]?.[0])return null;
 const elapsed=time-at;if(elapsed<0||elapsed>270)return null;
 const [x,z]=frames[0][0],next=frames[1][0],dx=next[0]-x,dz=next[1]-z;
 if(Math.hypot(dx,dz)<.002)return null;
 const a=Math.atan2(dz,dx),p=elapsed/270;
 return {x,z,angle:a,travel:Math.sin(p*Math.PI)*15,alpha:1-p};
}
