// Pose-only stage choreography. No renderer or room-clock dependencies:
// a given emote age always produces the same pose on every client.
export const AVATAR_EMOTES=Object.freeze(['dance','wave','jump','spin','cheer','heart','salute','shrug','shuffle','moonwalk','dab','laugh','bow','flex'])
export const AVATAR_EMOTE_MS=4500
const tau=Math.PI*2, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const spinCycle=(t,duration)=>tau*2*smooth(t/duration)
const direction=(i,n)=>i<n/2?-1:1

// Components: body translation, body rotation, head rotation, body scale
// and per-limb Euler offsets over the original anatomical rest positions.
export function avatarPose(seconds,age,kind,{index=0,reduced=false,arms=2,legs=2}={}){
 const body=[0,0,0],rotate=[0,0,0],head=[0,0,0],scale=[1,1,1]
 const arm=Array.from({length:arms},()=>[0,0,0]),leg=Array.from({length:legs},()=>[0,0,0])
 const active=AVATAR_EMOTES.includes(kind)&&Number.isFinite(age)&&age>=0&&age<AVATAR_EMOTE_MS
 const t=active?age/1000:0
 const f=active?(reduced?1:smooth(t/.25)*smooth((4.5-t)/.35)):0
 const q=reduced?1.18:t, beat=tau*q/0.64
 const idle=seconds*(1.65+(index%4)*.12)+index*2.13
 if(!reduced){
   body[1]=.015+.013*Math.sin(idle)
   rotate[1]=.043*Math.sin(idle*.78);rotate[2]=.021*Math.cos(idle)
   head[0]=.035*Math.sin(idle*.66);head[1]=.115*Math.sin(idle*.7);head[2]=.042*Math.cos(idle*.7)
   for(let j=0;j<arms;j++){arm[j][0]=.027*Math.sin(idle+j);arm[j][2]=direction(j,arms)*(.045+.018*Math.cos(idle+j))}
 }
 if(!active)return {body,rotate,head,scale,arm,leg}
 // Clear idle offsets gradually as the emote enters and exits the stage.
 for(const a of [body,rotate,head,...arm,...leg])for(let j=0;j<3;j++)a[j]*=1-f
 const add=(v,x=0,y=0,z=0)=>{v[0]+=x*f;v[1]+=y*f;v[2]+=z*f}
 const each=(limbs,fn)=>limbs.forEach((v,j)=>fn(v,direction(j,limbs.length),j))
 const bounce=x=>reduced?0:x
 switch(kind){
 case 'dance':
   add(body,.15*Math.sin(beat/2),bounce(.14*Math.pow(Math.sin(beat),2)))
   add(rotate,.025*Math.cos(beat),.28*Math.sin(beat/2),.15*Math.sin(beat))
   add(head,-.07*Math.sin(beat),.12*Math.cos(beat),-.09*Math.sin(beat))
   each(arm,(a,d,j)=>add(a,.36*Math.sin(beat+j),.12*d,d*(.75+.43*Math.sin(beat+j*1.8))))
   each(leg,(l,d,j)=>add(l,.24*Math.sin(beat+j*Math.PI),0,d*.09))
   break
 case 'wave':
   add(rotate,0,-.11,.04);add(head,-.04,.13,-.12)
   each(arm,(a,d,j)=>add(a,j%2?-.22:.05,0,d*(j%2?(1.96+.34*Math.sin(beat*1.25)):.12)))
   break
 case 'jump': {
   const u=(q%1.05)/1.05,h=Math.max(0,Math.sin(Math.PI*clamp((u-.16)/.75)))
   add(body,0,bounce(h*.43))
   add(rotate,-.05*Math.sin(beat),0,0);add(head,-.11*h)
   each(arm,(a,d)=>add(a,-.16*h,0,d*(.35+1.35*h)))
   each(leg,(l,d)=>add(l,d*.48*h,0,d*.12*h))
   if(!reduced){scale[1]+=f*(h*.035-(u<.16?.075*(1-u/.16):0));scale[0]-=(scale[1]-1)*.45}
   break
 }
 case 'spin':
   add(body,0,bounce(.095+.095*Math.sin(tau*q/.9)))
   // Whole-turn eased yaw should not be multiplied by the blend envelope:
   // after the last turn it lands at exactly the original orientation.
   rotate[1]=reduced?.35:spinCycle(t,4.1)
   add(head,0,0,.11*Math.sin(beat))
   each(arm,(a,d)=>add(a,-.13,0,d*(.76+.15*Math.sin(beat))))
   each(leg,(l,d)=>add(l,.09*d*Math.sin(beat),0,d*.14))
   break
 case 'cheer':
   add(body,0,bounce(.21*Math.pow(Math.sin(beat),4)))
   add(rotate,-.10,0,.11*Math.sin(beat))
   add(head,-.09,0,.12*Math.sin(beat))
   each(arm,(a,d,j)=>add(a,-.28+.17*Math.cos(beat+j*Math.PI),0,d*(2.22+.25*Math.cos(beat+j*Math.PI))))
   each(leg,(l,d)=>add(l,.19*d*Math.cos(beat),0,d*.23))
   break
 case 'heart':
   // Both hands meet overhead to read as a heart/heart-hands silhouette.
   add(head,.10,0,.055*Math.sin(beat/2));add(rotate,-.06,0,0)
   each(arm,(a,d)=>add(a,-.12,0,d*(2.74+.07*Math.sin(beat/2))))
   add(body,0,bounce(.025*Math.pow(Math.sin(beat),2)))
   break
 case 'salute':
   add(head,-.14,.06,-.07);add(rotate,0,-.13,0)
   each(arm,(a,d,j)=>add(a,j%2?-.35:0,0,d*(j%2?(2.33+.07*Math.cos(beat/3)):.08)))
   break
 case 'shrug':
   add(head,-.01,-.22*Math.sin(beat/2),.2*Math.cos(beat/2))
   add(rotate,0,.09*Math.sin(beat/2),-.09)
   each(arm,(a,d)=>add(a,-.46,0,d*(1.22+.12*Math.sin(beat/2))))
   add(body,0,bounce(.055*Math.pow(Math.sin(beat/2),2)))
   break
 case 'shuffle':
   add(body,bounce(.28*Math.sin(beat/2)),bounce(.095*Math.abs(Math.sin(beat))))
   add(rotate,.07,.24*Math.cos(beat/2),.13*Math.sin(beat/2));add(head,-.1,.15*Math.sin(beat/2))
   each(arm,(a,d,j)=>add(a,.5*Math.sin(beat+j*Math.PI),0,d*.48))
   each(leg,(l,d,j)=>add(l,.43*Math.sin(beat+j*Math.PI),0,d*(.13+.2*Math.max(0,Math.sin(beat+j*Math.PI)))))
   break
 case 'dab':
   add(rotate,0,-.23,-.22-.035*Math.sin(beat/2));add(head,.19+.04*Math.sin(beat),-.27,.25)
   each(arm,(a,d,j)=>add(a,j%2?-.38:-.85,0,d*(j%2?1.32:2.06)))
   each(leg,(l,d)=>add(l,-.08,0,d*.10))
   break
 case 'laugh':
   add(body,0,bounce(.09*Math.pow(Math.sin(beat*1.3),2)))
   add(rotate,.18+.10*Math.sin(beat*1.5),0,.06*Math.sin(beat))
   add(head,-.20-.08*Math.sin(beat*1.5),0,.11*Math.sin(beat/2))
   each(arm,(a,d)=>add(a,-.85,0,d*.30))
   break
 case 'bow':
   add(rotate,.48*Math.pow(Math.sin(beat/4),2)+.13,0,0)
   add(head,.19,0,0);each(arm,(a,d)=>add(a,-.22,0,d*.11))
   break
 case 'flex':
   add(rotate,-.09,.20*Math.sin(beat/2),.04);add(head,-.08,.15*Math.sin(beat/2))
   each(arm,(a,d)=>add(a,-.22,0,d*(1.96+.19*Math.sin(beat/2))))
   break
 case 'moonwalk':
   add(body,bounce(-.35*Math.sin(beat/3)),bounce(.03*Math.abs(Math.sin(beat))))
   add(rotate,-.13,.76+.12*Math.cos(beat),.03)
   add(head,.13,-.45,.02)
   each(arm,(a,d,j)=>add(a,.65*Math.sin(beat+j*Math.PI),0,d*.22))
   each(leg,(l,d,j)=>add(l,.52*Math.sin(beat+j*Math.PI),0,.05*d))
 }
 // Reduced-motion mode uses the single expressive static key pose, without
 // oscillation, root displacement, spinning or squash/stretch.
 if(reduced){body.fill(0);scale.fill(1)}
 return {body,rotate,head,scale,arm,leg}
}

// Capture every rig's own rest rotations (notably octopus tentacle yaw) so
// ending one animation never erases species-specific modeling transforms.
export function createAvatarAnimator(model,opts={}){
 const b=model.body,h=model.head,arms=model.arms||[],legs=model.legs||[]
 const restRot=o=>[o.rotation.x,o.rotation.y,o.rotation.z]
 const restPos=[b.position.x,b.position.y,b.position.z],restScale=[b.scale.x,b.scale.y,b.scale.z]
 const rb=restRot(b),rh=restRot(h),ra=arms.map(restRot),rl=legs.map(restRot)
 const eyes=(model.eyes||[]).map(j=>({joint:j,sy:j.scale.y})),extra=(model.extra||[]).map(p=>({...p,rest:p.joint.rotation[p.axis]}))
 const rot=(o,base,delta)=>o.rotation.set(base[0]+delta[0],base[1]+delta[1],base[2]+delta[2])
 return (seconds,age,kind,index=0)=>{
   const p=avatarPose(seconds,age,kind,{...opts,index,arms:arms.length,legs:legs.length})
   b.position.set(...p.body.map((v,i)=>v+restPos[i]))
   b.scale.set(...p.scale.map((v,i)=>v*restScale[i]))
   rot(b,rb,p.rotate);rot(h,rh,p.head)
   arms.forEach((o,i)=>rot(o,ra[i],p.arm[i]));legs.forEach((o,i)=>rot(o,rl[i],p.leg[i]))
   const clock=seconds+index*.87, blinkPhase=((clock%3.85)+3.85)%3.85;
   const blink=opts.reduced?1:Math.max(.075,1-.925*Math.max(0,1-Math.abs(blinkPhase-.15)/.115))
   const squint=kind==='laugh'&&age>=0&&age<AVATAR_EMOTE_MS?.62:1
   eyes.forEach(({joint,sy})=>joint.scale.y=sy*blink*squint)
   for(const part of extra)part.joint.rotation[part.axis]=part.rest+(opts.reduced?0:part.amplitude*Math.sin(clock*part.rate)*(kind==='cheer'?1.2:1))
   return p
 }
}
