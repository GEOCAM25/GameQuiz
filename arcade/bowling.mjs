import {startModernBowling,tickModernBowling,modernBowlAction,modernBowlPublic} from './bowling-modern.mjs'
// Fixed-step rolling ball and mutually colliding pins. Only shot controls enter the server.
export const PIN_LAYOUT=Array.from({length:10},(_,i)=>{
 let row=0;while((row+1)*(row+2)/2<=i)row++;
 const col=i-row*(row+1)/2;return {id:i,x:(col-row/2)*28,z:900+row*24.25}
});
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export const ALL_PINS=1023;
export const countPins=mask=>PIN_LAYOUT.filter(p=>mask&(1<<p.id)).length;
export function bowlingScore(frames,total=10){
 let score=0,complete=0;
 const values=Array.from({length:total},(_,i)=>{
   const f=frames[i]||[],n=f[0]??0,m=f[1]??0,isLast=i===total-1,tail=frames.slice(i+1).flat();
   let value=null;
   if(isLast){
     const need=n===10||n+m===10?3:2;
     if(f.length>=need)value=f.reduce((s,x)=>s+x,0);
   }else if(n===10){if(tail.length>=2)value=10+tail[0]+tail[1]}
   else if(f.length>=2&&n+m===10){if(tail.length)value=10+tail[0]}
   else if(f.length>=2)value=n+m;
   if(value!==null){score+=value;complete++;return score}
   return null
 });
 return {score,complete,values}
}
export function simulateBowl(mask,{x,angle,power,spin},record=true){
 if(!Number.isFinite(x)||Math.abs(x)>42||!Number.isFinite(angle)||Math.abs(angle)>.15||
    !Number.isFinite(power)||power<.20||power>1||!Number.isFinite(spin)||Math.abs(spin)>1)throw Error('Ajusta posición, dirección, fuerza y efecto.');
 const pins=PIN_LAYOUT.map(p=>({...p,vx:0,vz:0,fallen:!(mask&(1<<p.id)),present:!!(mask&(1<<p.id)),fall:0,dir:0}));
 const ball={x,z:12,vx:Math.sin(angle)*(320+power*400),vz:Math.cos(angle)*(320+power*400),gutter:false,active:true};
 const frames=[];let step=0,gutter=false,hit=false;const dt=1/120,br=10.5,pr=6.15;
 const sample=()=>[Math.round(ball.x*10)/10,Math.round(ball.z*10)/10,ball.active?1:0,...pins.flatMap(p=>[Math.round(p.x*10)/10,Math.round(p.z*10)/10,Math.round(p.fall*10)/10,Math.round(p.dir*100)/100])];
 if(record)frames.push(sample())
 for(;step<900;step++){
   if(ball.active){
     if(!ball.gutter){
       // Oil keeps the front straight; hook develops gradually near the pin deck.
       const progress=clamp((ball.z-260)/620,0,1);
       ball.vx+=spin*65*progress*progress*dt;
       ball.x+=ball.vx*dt;ball.z+=ball.vz*dt;
       if(Math.abs(ball.x)>49){ball.gutter=true;gutter=true;ball.x=Math.sign(ball.x||1)*61;ball.vx=0}
     }else ball.z+=ball.vz*dt;
     if(ball.z>1010)ball.active=false;
     // Collisions only while the bowling ball remains on the lane.
     if(ball.active&&!ball.gutter)for(const p of pins){
       if(!p.present)continue;
       let dx=p.x-ball.x,dz=p.z-ball.z,d=Math.hypot(dx,dz);
       if(d>=br+pr||d<.001)continue;
       const nx=dx/d,nz=dz/d,over=br+pr-d+.02;
       p.x+=nx*over;p.z+=nz*over;
       const v=(ball.vx-p.vx)*nx+(ball.vz-p.vz)*nz;
       if(v<0)continue;
       const impulse=v*.95;
       p.vx+=nx*impulse;p.vz+=nz*impulse;
       ball.vx-=nx*impulse*.10;ball.vz-=nz*impulse*.10;
       if(impulse>58){p.fallen=true;p.dir=Math.atan2(p.vx,p.vz);hit=true}
     }
   }
   for(const p of pins)if(p.present){
     p.x+=p.vx*dt;p.z+=p.vz*dt;
     const speed=Math.hypot(p.vx,p.vz),mul=Math.max(0,1-(p.fallen?150:170)*dt/(speed||1));
     p.vx*=mul;p.vz*=mul;
     if(p.fallen)p.fall=Math.min(1,p.fall+dt*4.8);
     if(Math.abs(p.x)>80||p.z>1050||p.z<860){p.fallen=true;p.fall=1;p.x=clamp(p.x,-82,82);p.z=clamp(p.z,850,1050);p.vx=p.vz=0}
   }
   for(let i=0;i<pins.length;i++)for(let j=i+1;j<pins.length;j++){
     const a=pins[i],b=pins[j];if(!a.present||!b.present)continue;
     let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),D=(a.fallen||b.fallen)?13.6:pr*2;
     if(d>=D||d<.001)continue;
     const nx=dx/d,nz=dz/d,over=(D-d+.02)*.5;
     a.x-=nx*over;a.z-=nz*over;b.x+=nx*over;b.z+=nz*over;
     const force=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;
     if(force<=0)continue;
     const impulse=force*.79;a.vx-=nx*impulse;a.vz-=nz*impulse;b.vx+=nx*impulse;b.vz+=nz*impulse;
     for(const p of [a,b])if(impulse>64){p.fallen=true;p.dir=Math.atan2(p.vx,p.vz)}
   }
   if(record&&step%8===7)frames.push(sample());
   if(!ball.active&&pins.every(p=>!p.present||Math.hypot(p.vx,p.vz)<4&&(!p.fallen||p.fall>=1)))break;
 }
 if(record)frames.push(sample());
 const standing=pins.reduce((m,p)=>p.present&&!p.fallen?m|(1<<p.id):m,0);
 return {standing,knocked:countPins(mask)-countPins(standing),gutter,hit,frames,duration:Math.max(700,Math.round((step+1)*1000/120))}
}
export function newBowlingLane(now,total){
 return {total,frames:Array.from({length:total},()=>[]),index:0,standing:ALL_PINS,seq:0,shot:null,done:false,deadline:now+75000,last:'Apunta al centro o usa efecto para buscar el bolsillo.'}
}
export function settleBowlLane(lane,shot,now){
 const f=lane.frames[lane.index],last=lane.index===lane.total-1,n=shot.knocked;
 f.push(n);lane.standing=shot.standing;lane.shot=null;lane.seq++;
 if(last){
   if(f.length===1&&n===10)lane.standing=ALL_PINS;
   if(f.length===2&&(f[0]===10||f[0]+f[1]===10)){
     if(f[0]!==10||f[1]===10)lane.standing=ALL_PINS;
   }else if(f.length>=2){lane.done=true}
   if(f.length===3)lane.done=true;
 }else if(n===10&&f.length===1||f.length===2){lane.index++;lane.standing=ALL_PINS}
 lane.last=shot.gutter?'Canaleta':n===10?'¡STRIKE!':f.length===2&&f[0]+f[1]===10&&f[0]!==10?'¡SPARE!':n+' pino'+(n===1?'':'s')+' derribado'+(n===1?'':'s');
 lane.deadline=lane.done?0:now+75000;
}
export function startBowling(room,now){
 if(room.settings.bowlingRules===2)return startModernBowling(room,now);
 const total=room.settings.bowlingVariant==='quick'?3:10;
 room.bowling={total,seq:0,lanes:Object.fromEntries(room.players.map(p=>[p.id,newBowlingLane(now,total)]))};
 room.phase='bowling';room.index=0;room.rounds=[{id:room.code+'-bowling-'+room.seed,kind:'bowling',prompt:'Bowling 3D'}];room.history=[];room.answers={};room.startedAt=now;room.deadline=0;
 for(const p of room.players){p.score=0;p.correct=0;p.streak=0;p.bestStreak=0}
}
export function tickBowling(room,now){
 if(room.bowling?.rules===2)return tickModernBowling(room,now);
 if(room.phase!=='bowling')return;
 const g=room.bowling;
 for(const p of room.players){
   const lane=g.lanes[p.id];if(!lane||lane.done)continue;
   if(lane.shot&&now>=lane.shot.readyAt){settleBowlLane(lane,lane.shot,now);g.seq++}
   else if(!lane.shot&&now>=lane.deadline){settleBowlLane(lane,{knocked:0,standing:lane.standing,gutter:true},now);lane.last='Tiempo agotado · 0 pinos';g.seq++}
   p.score=bowlingScore(lane.frames,g.total).score;
 }
 if(room.players.filter(p=>p.connected).every(p=>g.lanes[p.id]?.done)){
   room.phase='results';room.deadline=0;room.history=[{id:room.rounds[0].id,kind:'bowling',prompt:'Bowling 3D',answer:'Puntaje final',explanation:'Strike y spare se calculan con los siguientes lanzamientos.',answers:{}}];g.seq++;
 }
}
export function bowlAction(room,p,a,now){
 if(room.bowling?.rules===2)return modernBowlAction(room,p,a,now);
 if(room.settings.mode!=='bowling'||room.phase!=='bowling')throw Error('No hay una partida de bowling activa.');
 tickBowling(room,now);const g=room.bowling,lane=g.lanes[p.id];
 if(room.phase!=='bowling'||!lane||lane.done||lane.shot||a.seq!==lane.seq)throw Error('Espera al siguiente lanzamiento.');
 const shot=simulateBowl(lane.standing,a);lane.shot={...shot,at:now,readyAt:now+shot.duration};lane.seq++;g.seq++;
}
export function bowlingPublic(room,me){
 if(room.bowling?.rules===2)return modernBowlPublic(room,me);
 const g=room.bowling;if(!g)return null;
 return {total:g.total,lane:g.lanes[me],seq:g.seq,board:room.players.map(p=>({id:p.id,name:p.name,connected:p.connected,score:bowlingScore(g.lanes[p.id]?.frames||[],g.total).score,done:!!g.lanes[p.id]?.done,index:g.lanes[p.id]?.index??0}))};
}
