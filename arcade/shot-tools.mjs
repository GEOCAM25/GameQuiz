import {POOL_CLOTH} from './pool-modern-physics.mjs'
import {PIN_LAYOUT} from './bowling.mjs'
import {POOL_R,POOL_W,POOL_H,POOL_POCKETS,targets} from './pool.mjs'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// Only rewind the local view. Scores, turn clocks and the live lane keep running.
export function bowlingReplay(lane){
 const {shot,standing}=lane
 if(!shot?.frames?.length)return null
 const i=shot.frames.findIndex(f=>f[1]>755)
 const at=shot.at+Math.max(0,i-1)*(shot.readyAt-shot.at)/Math.max(1,shot.frames.length-1)
 const duration=(shot.readyAt-at)*2
 return {lane:{shot,standing,done:false},at,duration}
}
export function standingPins(lane,t){
 const shot=lane.shot
 if(!shot)return lane.standing
 const idx=Math.floor(clamp((t-shot.at)/(shot.readyAt-shot.at),0,1)*(shot.frames.length-1))
 const frame=shot.frames[idx]
 return PIN_LAYOUT.reduce((mask,p)=>frame[5+4*p.id]>.15?mask&~(1<<p.id):mask,lane.standing)
}

// Trace up to the first collision. A direct line isn't a prediction of a bank shot.
function trace(balls,start,dx,dy,limit,ignore,pocket=25){
 let length=limit,kind='stop',target=null
 for(const v of [dx>0?(POOL_W-POOL_R-start.x)/dx:(POOL_R-start.x)/dx,
                  dy>0?(POOL_H-POOL_R-start.y)/dy:(POOL_R-start.y)/dy]){
   if(v>=0&&Number.isFinite(v)&&v<length){length=v;kind='rail'}
 }
 function contact(x,y,radius,ball){
   const ox=x-start.x,oy=y-start.y,p=ox*dx+oy*dy,q=ox*dy-oy*dx
   if(p<=0||Math.abs(q)>=radius)return
   const l=Math.max(0,p-Math.sqrt(radius*radius-q*q))
   if(l<length){length=l;target=ball;kind=ball?'ball':'pocket'}
 }
 for(const b of balls)if(!b.down&&b!==start&&b!==ignore)contact(b.x,b.y,2*POOL_R,b)
 for(const [x,y] of POOL_POCKETS)contact(x,y,pocket,null)
 return {length,target,kind}
}
export function poolGuide(g,angle,power){
 const b=g.balls[0],dx=Math.cos(angle),dy=Math.sin(angle)
 const cloth=g.rules===2?POOL_CLOTH[g.settings.poolCloth]:null,reach=(power*(g.rules===2&&g.frameShots===0?1220:1000))**2/(2*(cloth?.friction||92))
 const hit=trace(g.balls,b,dx,dy,reach,null,cloth?.pocket||25)
 const {target,length}=hit
 if(!target)return hit
 const x=target.x-b.x-dx*length,y=target.y-b.y-dy*length,n=Math.hypot(x,y)||1
 const travel=Math.min(190,(reach-length)*(.97*(x*dx+y*dy)/n)**2)
 const next=trace(g.balls,target,x/n,y/n,travel,b,cloth?.pocket||25)
 return {...hit,legal:targets(g,g.turn).includes(target),outgoing:{dx:x/n,dy:y/n,length:next.length}}
}
