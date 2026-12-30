// Pure, presentation-only prediction. Never changes the server's authoritative state.
export function footballRenderTarget(seat,{phase='playing',own=false,input=null,age=0}={}){
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 if(phase!=='playing')return {x:seat.x,z:seat.z};
 const t=clamp(Number(age)||0,0,own?.42:.20),dx=Number(input?.dx)||0,dz=Number(input?.dz)||0;
 const magnitude=Math.min(1,Math.hypot(dx,dz)),speed=(input?.hasBall?(input?.rules===2?5.8:5.5):6.3)*(input?.sprint&&seat.stamina>.12?1.35:1);
 const lead=own&&magnitude>.05?t+.075:t;
 const vx=own&&input?dx*speed:seat.vx||0,vz=own&&input?dz*speed:seat.vz||0;
 return {x:clamp(seat.x+vx*lead,-15.3,15.3),z:clamp(seat.z+vz*lead,-23.3,23.3)};
}
