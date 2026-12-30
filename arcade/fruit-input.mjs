// Pure shared geometry for pointer and responsive hit-testing.
import {fruitPosition,fruitWindow} from './rush-skill.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function fruitInputRadius(kind,w,h){
 const base=clamp(Math.min(w,h)*.072,29,43);
 return kind==='bomb'?base*.86:kind==='pineapple'?base*.97:base;
}
export function fruitSegmentHit(a,b,x,y,r){
 const dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy,closest=den?clamp(((x-a.x)*dx+(y-a.y)*dy)/den,0,1):0;
 const distance=Math.hypot(x-(a.x+closest*dx),y-(a.y+closest*dy)),hit=distance<=r;
 // First contact, rather than just closest approach, defines order when a
 // single diagonal crosses several moving fruit and a hazard.
 let k=closest;
 if(hit&&den){const ox=a.x-x,oy=a.y-y,c=ox*ox+oy*oy-r*r,q=ox*dx+oy*dy;
  k=c<=0?0:clamp((-q-Math.sqrt(Math.max(0,q*q-den*c)))/den,0,1);
 }
 return {hit,k,distance};
}
export function fruitSegmentTargets(a,b,fruits,w,h){
 // Stable near-to-far order along the blade, not spawn/id order. In a
 // perfectly coincident tie the bomb is first, so it cannot be hidden.
 return fruits.map(f=>({f,...fruitSegmentHit(a,b,f.x*w,f.y*h,fruitInputRadius(f.item.kind,w,h)+4)}))
  .filter(v=>v.hit).sort((a,b)=>a.k-b.k||a.distance-b.distance||Number(b.f.item.kind==='bomb')-Number(a.f.item.kind==='bomb')||a.f.item.id.localeCompare(b.f.item.id)).map(v=>v.f);
}
export function fruitCanvasLayout(width,height,dpr=1,low=false){
 const w=720,h=clamp(w*height/Math.max(1,width),160,1800);
 const ratio=clamp(Number(dpr)||1,1,low?1.3:2),px=Math.max(1,Math.min(1760,Math.round(width*ratio))),py=Math.max(1,Math.min(2200,Math.round(height*ratio)));
 return {w,h,px,py};
}

// Test a moving blade against a moving fruit in the same time interval.
// Subtract target motion before calculating the segment's closest point.
// Short bounded interpolation avoids tunnelling on fast swipes and coalesced
// touch events without turning a long stationary hold into a time machine.
export function fruitSweptTargets(a,b,items,w,h,from,to){
 if(!Number.isFinite(from)||!Number.isFinite(to)||to<from)return [];
 from=Math.max(from,to-100);const dt=to-from,point=t=>{const q=dt?clamp((t-from)/dt,0,1):1;return {x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q}};
 const result=[];
 for(const item of items){
  const window=fruitWindow(item),lo=Math.max(from,window.start),hi=Math.min(to,window.end);
  if(hi<lo)continue;
  const steps=Math.max(1,Math.ceil((hi-lo)/25)),r=fruitInputRadius(item.kind,w,h)+4;
  for(let i=0;i<steps;i++){
   const begin=lo+(hi-lo)*i/steps,finish=lo+(hi-lo)*(i+1)/steps,pa=point(begin),pb=point(finish),fa=fruitPosition(item,begin),fb=fruitPosition(item,finish);
   const hit=fruitSegmentHit({x:pa.x-fa.x*w,y:pa.y-fa.y*h},{x:pb.x-fb.x*w,y:pb.y-fb.y*h},0,0,r);
   if(!hit.hit)continue;
   const at=begin+(finish-begin)*hit.k,f=fruitPosition(item,at);
   result.push({item,...f,at,distance:hit.distance,k:dt?(at-from)/dt:0});break;
  }
 }
 return result.sort((a,b)=>a.at-b.at||a.distance-b.distance||Number(b.item.kind==='bomb')-Number(a.item.kind==='bomb')||a.item.id.localeCompare(b.item.id));
}
