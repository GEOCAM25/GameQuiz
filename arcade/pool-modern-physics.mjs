// Deterministic fixed-step Pool v2. Inputs are server-validated; old Pool
// tables continue using the legacy solver. All coordinates are in table units.
export const POOL_MODERN_W=1000,POOL_MODERN_H=500,POOL_MODERN_R=11.5;
export const POOL_MODERN_POCKETS=[[0,0],[500,0],[1000,0],[0,500],[500,500],[1000,500]];
export const POOL_CLOTH=Object.freeze({club:{name:'Club',friction:92,rail:.82,pocket:25},fast:{name:'Rápido',friction:72,rail:.86,pocket:24},practice:{name:'Práctica',friction:110,rail:.79,pocket:29}});
export const POOL_THEME=Object.freeze({walnut:'Nogal · verde',blue:'Azul torneo',neon:'Club neón'});
const W=POOL_MODERN_W,H=POOL_MODERN_H,R=POOL_MODERN_R,D=R*2,dt=1/144,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=Number.isFinite;
export const poolModernCloth=v=>Object.hasOwn(POOL_CLOTH,v)?v:'club';
export function poolModernInputs(input={}){
 const angle=input.angle,power=input.power,side=input.side??0,vertical=input.vertical??0;
 if(![angle,power,side,vertical].every(finite)||Math.abs(angle)>Math.PI*4||power<.04||power>1||Math.abs(side)>1||Math.abs(vertical)>1||Math.hypot(side,vertical)>1.001)throw Error('Ajusta dirección, potencia y efecto dentro del taco.');
 return {angle:Math.round(angle*1e5)/1e5,power:Math.round(power*1000)/1000,side:Math.trunc(side*100)/100,vertical:Math.trunc(vertical*100)/100};
}
export function rackPoolModern(variant='normal',seed=null){
 const ids=variant==='quick'?[1,2,3,4,5,6,7]:variant==='nine'?[1,2,3,4,9,5,6,7,8]:[1,10,4,14,8,5,12,2,11,7,6,13,3,15,9],rows=variant==='nine'?[1,2,3,2,1]:variant==='quick'?[1,2,3,1]:[1,2,3,4,5],out=[{id:0,x:250,y:250,down:false}];
 if(seed!==null){let n=seed>>>0;const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296),shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  if(variant==='normal'){const solids=shuffle([2,3,4,5,6,7]),stripes=shuffle([9,10,11,12,13,14,15]),cornerA=solids.pop(),cornerB=stripes.pop(),rest=shuffle([...solids,...stripes]);ids.forEach((_,i)=>{ids[i]=i===0?1:i===4?8:i===10?cornerA:i===14?cornerB:rest.pop()});if(rnd()>.5)[ids[10],ids[14]]=[ids[14],ids[10]]}
  else if(variant==='nine'){const rest=shuffle([2,3,4,5,6,7,8]);ids.forEach((_,i)=>{ids[i]=i===0?1:i===4?9:rest.pop()})}
  else{const rest=shuffle([2,3,4,5,6,7]);ids.forEach((_,i)=>ids[i]=i===0?1:rest.pop())}
 }

 let n=0;
 for(const [row,count] of rows.entries())for(let col=0;col<count;col++)out.push({id:ids[n++],x:690+row*20.65,y:250+(col-(count-1)/2)*23.9,down:false});
 return out.sort((a,b)=>a.id-b.id);
}
export function legalCueModern(balls,x,y,{breakArea=false,pocket=25}={}){
 return finite(x)&&finite(y)&&x>=R+2&&x<=W-R-2&&y>=R+2&&y<=H-R-2&&(!breakArea||x<=250)&&!POOL_MODERN_POCKETS.some(([px,py])=>Math.hypot(x-px,y-py)<pocket+R)&&!balls.some(b=>b.id!==0&&!b.down&&Math.hypot(x-b.x,y-b.y)<D+.5);
}
export function resetPoolBall(balls,id=0,breakArea=false){
 const b=balls.find(x=>x.id===id);if(!b)return false;const other=balls.filter(x=>x.id!==id);
 const xs=id===0?[250,220,190,160,130,100,70,40,300,350,400,450,500,550,600,650,700,750,800,850,900,950]:[690,665,640,615,590,715,740,765,790,815,840,865,890,915,940];
 for(const x of xs)for(const y of [250,210,290,170,330,130,370,90,410,50,450])if(legalCueModern(other,x,y,{breakArea})&&!other.some(o=>!o.down&&Math.hypot(x-o.x,y-o.y)<D+.5)){Object.assign(b,{x,y,down:false});return true}
 return false;
}
export function simulatePoolModern(balls,input,options={}){
 const q=poolModernInputs(input),cloth=POOL_CLOTH[poolModernCloth(options.cloth)],record=options.record!==false;
 const B=balls.map(b=>({...b,vx:0,vy:0,side:0,top:0})),cue=B.find(b=>b.id===0);if(!cue||cue.down)throw Error('Coloca la bola blanca.');
 const speed0=q.power*(options.breakShot?1220:1000);cue.vx=Math.cos(q.angle)*speed0;cue.vy=Math.sin(q.angle)*speed0;cue.side=q.side;cue.top=q.vertical;
 let first=null,rail=false,step=0;const potted=[],pockets=[],frames=[],events=[],railIds=new Set(),beforePocketRails=new Set();
 const frame=()=>B.map(b=>b.down?null:[Math.round(b.x*10)/10,Math.round(b.y*10)/10]);
 const emit=(kind,ball,extra={})=>{if(record&&events.length<180)events.push({kind,ball,ms:Math.round((step+1)*1000/144),...extra})};
 if(record)frames.push(frame());
 for(;step<2160;step++){
  for(const b of B){if(b.down)continue;b.x+=b.vx*dt;b.y+=b.vy*dt;
   const pocket=POOL_MODERN_POCKETS.findIndex(([x,y])=>Math.hypot(b.x-x,b.y-y)<cloth.pocket);
   if(pocket>=0){b.down=true;b.vx=b.vy=0;potted.push(b.id);pockets.push({id:b.id,pocket,rail:beforePocketRails.has(b.id)});emit('pocket',b.id,{pocket});continue;}
   let rebound=false;
   if(b.x<R||b.x>W-R){const sign=b.x<R?1:-1;b.x=clamp(b.x,R,W-R);const incoming=Math.abs(b.vx);b.vx=sign*incoming*cloth.rail;b.vy+=b.side*incoming*.22*sign;rebound=true;}
   if(b.y<R||b.y>H-R){const sign=b.y<R?1:-1;b.y=clamp(b.y,R,H-R);const incoming=Math.abs(b.vy);b.vy=sign*incoming*cloth.rail;b.vx-=b.side*incoming*.22*sign;rebound=true;}
   if(rebound){b.side*=.60;if(first!==null){rail=true;if(b.id!==0)railIds.add(b.id);beforePocketRails.add(b.id);}emit('rail',b.id);}
  }
  // Separate overlaps, then transfer equal-mass impulse. Cue follow/draw is
  // an impulse in the original incoming direction after its first collision.
  for(let pass=0;pass<2;pass++)for(let i=0;i<B.length;i++){const a=B[i];if(a.down)continue;for(let j=i+1;j<B.length;j++){const b=B[j];if(b.down)continue;
   let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=D)continue;if(d<1e-5){dx=1;dy=0;d=1}
   const nx=dx/d,ny=dy/d,over=(D-d+.001)/2;a.x-=nx*over;a.y-=ny*over;b.x+=nx*over;b.y+=ny*over;
   const v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(v<=0)continue;
   const initial=first===null&&(a.id===0||b.id===0),speed=Math.hypot(cue.vx,cue.vy)||1,ux=cue.vx/speed,uy=cue.vy/speed;
   const impulse=.965*v;a.vx-=impulse*nx;a.vy-=impulse*ny;b.vx+=impulse*nx;b.vy+=impulse*ny;
   if(initial){first=a.id||b.id;const follow=cue.top*.34*Math.min(speed,v);cue.vx+=ux*follow;cue.vy+=uy*follow;cue.top=0;const other=a.id===0?b:a;other.side=cue.side*.15;cue.side*=.72;emit('contact',first,{speed:Math.round(v)});}
   else if(v>40)emit('collision',a.id,{other:b.id,speed:Math.round(v)});
  }}
  let speed=0;for(const b of B){if(b.down)continue;const v=Math.hypot(b.vx,b.vy),scale=Math.max(0,1-cloth.friction*dt/(v||1));b.vx*=scale;b.vy*=scale;b.side*=.998;b.top*=.999;speed=Math.max(speed,v);}
  if(record&&step%12===11)frames.push(frame());
  if(speed<1.5)break;
 }
 if(record)frames.push(frame());
 return {input:q,balls:B.map(({vx,vy,side,top,...b})=>({...b,x:clamp(b.x,R,W-R),y:clamp(b.y,R,H-R)})),potted,pockets,first,rail,railIds:[...railIds],frames,events,duration:Math.max(220,Math.round((step+1)*1000/144))};
}
