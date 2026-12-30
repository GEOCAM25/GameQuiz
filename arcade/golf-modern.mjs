// Modern miniature golf: deterministic terrain, obstacles and scoring.
export const GOLF_RULES=2;
export const GOLF_FORMATS={3:'Exprés · 3 hoyos',6:'Tour · 6 hoyos',9:'Copa · 9 hoyos',12:'Campeonato · 12 hoyos'};
export const GOLF_WORLDS={tour:'Gran tour',coast:'Costa tropical',canyon:'Cañón dorado',neon:'Jardín nocturno'};
export const GOLF_SKILLS={easy:'Paseo',normal:'Club',hard:'Experto'};
export const GOLF_GUIDES={full:'Trayectoria completa',short:'Trayectoria corta',off:'Sin guía'};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function modernGolfSettings(s={}){
 return {golfRules:2,golfHoles:[3,6,9,12].includes(+s.golfHoles)?+s.golfHoles:6,golfWorld:Object.hasOwn(GOLF_WORLDS,s.golfWorld)?s.golfWorld:'tour',golfDifficulty:Object.hasOwn(GOLF_SKILLS,s.golfDifficulty)?s.golfDifficulty:'normal',golfClock:[60,90,120].includes(+s.golfClock)?+s.golfClock:90,golfGuide:Object.hasOwn(GOLF_GUIDES,s.golfGuide)?s.golfGuide:'full'};
}
const C=(id,world,name,par,start,hole,walls=[],zones=[],bumpers=[],portals=[],movers=[])=>({id,world,name,par,start,hole,walls,zones,bumpers,portals,movers});
export const GOLF_COURSES=[
 C('coast-1','coast','Palmeras del puerto',2,[100,320],[700,90],[],[['rough',315,90,145,130],['sand',420,265,130,85]]),
 C('coast-2','coast','Puente del arrecife',3,[100,200],[710,205],[[380,30,32,98],[380,284,32,106]],[['water',355,128,70,45],['water',355,241,70,43],['rough',485,130,100,150]]),
 C('coast-3','coast','Isla de las tortugas',3,[90,320],[710,95],[[290,100,30,210]],[['sand',350,245,150,95],['boost',445,105,115,65,.8,-.3]],[[560,260,25]]),
 C('coast-4','coast','Faro de la bahía',4,[90,95],[710,325],[[260,30,28,215],[485,175,28,215]],[['rough',320,210,100,100],['water',530,45,145,65]],[[420,90,22],[630,230,24]]),
 C('canyon-1','canyon','Dunas de cobre',2,[90,210],[710,210],[],[['sand',270,145,190,135],['slope',510,140,130,140,.85,0]]),
 C('canyon-2','canyon','Paso de las piedras',3,[100,95],[700,310],[[380,30,30,155],[380,250,30,140]],[['rough',440,185,125,105]],[[250,195,30],[570,110,30]]),
 C('canyon-3','canyon','Oasis escondido',4,[95,325],[700,85],[[260,88,30,210],[540,135,30,210]],[['water',335,160,155,105],['sand',325,295,180,65],['slope',590,225,110,105,0,-.7]],[[455,80,25]]),
 C('canyon-4','canyon','Cascada dorada',4,[80,200],[710,200],[[255,30,28,100],[255,282,28,108],[512,145,30,110]],[['boost',320,145,100,110,.9,0],['sand',555,280,110,80]],[[420,90,26],[420,330,26]],[],[[470,200,19,0,58,1850]]),
 C('neon-1','neon','Luciérnagas',2,[100,315],[700,100],[],[['boost',340,200,100,90,.7,-.4],['rough',480,65,120,90]],[[490,305,25]]),
 C('neon-2','neon','Portal de cristal',3,[100,200],[700,105],[[380,30,32,360]],[['rough',555,225,115,85]],[],[[[300,200],[520,290]]]),
 C('neon-3','neon','Sendero de estrellas',3,[100,92],[700,315],[[240,30,28,240],[480,152,28,238]],[['slope',300,280,115,75,.5,.2],['water',545,45,110,65]],[[385,100,27],[635,220,25]]),
 C('neon-4','neon','Gran final lunar',4,[90,320],[710,82],[[245,30,28,180],[490,198,28,192]],[['water',310,100,100,78],['boost',355,245,105,60,1,0],['sand',555,265,115,80]],[[405,195,23]],[[[315,330],[600,175]]],[[655,252,18,46,0,1600]])
 ];
export function modernGolfRoute(s={}){
 const g=modernGolfSettings(s),all=GOLF_COURSES;
 // Interleave worlds on tour so a quick circuit has three genuinely different environments.
 const order=g.golfWorld==='tour'?Array.from({length:12},(_,i)=>all[(i%3)*4+Math.floor(i/3)]):[...all.filter(c=>c.world===g.golfWorld),...all.filter(c=>c.world!==g.golfWorld)];
 return Array.from({length:g.golfHoles},(_,i)=>({...structuredClone(order[i%order.length]),rules:2,number:i+1,difficulty:g.golfDifficulty,guide:g.golfGuide,clock:g.golfClock,maxStrokes:g.golfDifficulty==='easy'?10:g.golfDifficulty==='hard'?7:8}));
}
export const GOLF_TERRAINS={rough:{name:'Pasto alto',friction:155},sand:{name:'Arena',friction:240},water:{name:'Agua',friction:95},boost:{name:'Impulso',friction:52},slope:{name:'Pendiente',friction:80}};
const finite=Number.isFinite;
export function modernGolfInput(angle,power){if(!finite(angle)||!finite(power)||power<.04||power>1||Math.abs(angle)>Math.PI*4)throw Error('Golpe inválido. Ajusta dirección y potencia.');return{angle:Math.atan2(Math.sin(angle),Math.cos(angle)),power:clamp(power,.04,1)}}
export function modernGolfTerrain(course,x,y){return course.zones.find(z=>x>=z[1]&&x<=z[1]+z[3]&&y>=z[2]&&y<=z[2]+z[4])||null}
// Moving bumpers follow the same shot-relative phase in preview and authority.
export function golfMovingBumpers(course,ms=0){return(course.movers||[]).map(([x,y,r,tx,ty,period])=>{const phase=ms*2*Math.PI/period,sin=Math.sin(phase),omega=2*Math.PI*1000/period;return{x:x+tx*sin,y:y+ty*sin,r,vx:tx*omega*Math.cos(phase),vy:ty*omega*Math.cos(phase)}})}
export function simulateModernGolf(course,ball,angle,power){
 const inp=modernGolfInput(angle,power),r=9,dt=1/144,skill=course.difficulty,friction=skill==='easy'?91:skill==='hard'?110:100,holeRadius=skill==='easy'?21:skill==='hard'?13:17,captureSpeed=skill==='easy'?310:skill==='hard'?175:235;
 let x=ball.x,y=ball.y,vx=Math.cos(inp.angle)*inp.power*690,vy=Math.sin(inp.angle)*inp.power*690,step=0,bank=0,portal=false,penalty=0,sunk=false,terrain='green';
 const path=[[x,y]],events=[],jumps=[],zoneSeen=new Set();let duration=0;
 const emit=(type,extra={})=>{if(events.length<80)events.push({type,at:Math.round((step+1)*1000/144),...extra})};
 for(;step<1584;step++){
  x+=vx*dt;y+=vy*dt;let bounced=false;
  if(x<30+r||x>770-r){x=clamp(x,30+r,770-r);vx=-vx*.76;bounced=true}
  if(y<30+r||y>390-r){y=clamp(y,30+r,390-r);vy=-vy*.76;bounced=true}
  for(const [wx,wy,w,h] of course.walls){const cx=clamp(x,wx,wx+w),cy=clamp(y,wy,wy+h);let dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy);if(d>=r)continue;if(d<1e-6){const edges=[x-wx,wx+w-x,y-wy,wy+h-y],k=edges.indexOf(Math.min(...edges));dx=k===0?-1:k===1?1:0;dy=k===2?-1:k===3?1:0;d=1}const nx=dx/d,ny=dy/d;x+=nx*(r-d+.22);y+=ny*(r-d+.22);const dot=vx*nx+vy*ny;if(dot<0){vx-=1.78*dot*nx;vy-=1.78*dot*ny;bounced=true}}
  for(const [cx,cy,rr] of course.bumpers){let dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy);if(d>=rr+r)continue;if(d<1e-6){dx=1;dy=0;d=1}const nx=dx/d,ny=dy/d;x=cx+nx*(rr+r+.2);y=cy+ny*(rr+r+.2);const dot=vx*nx+vy*ny;if(dot<0){vx-=1.88*dot*nx;vy-=1.88*dot*ny;bounced=true;emit('bumper')}}
  if(Math.hypot(vx,vy)>4)for(const m of golfMovingBumpers(course,(step+1)*dt*1000)){let dx=x-m.x,dy=y-m.y,d=Math.hypot(dx,dy);if(d>=m.r+r)continue;if(d<1e-6){dx=1;dy=0;d=1}const nx=dx/d,ny=dy/d;x=m.x+nx*(m.r+r+.2);y=m.y+ny*(m.r+r+.2);const dot=(vx-m.vx)*nx+(vy-m.vy)*ny;if(dot<0){vx-=1.72*dot*nx;vy-=1.72*dot*ny;const speed=Math.hypot(vx,vy);if(speed>690){vx*=690/speed;vy*=690/speed}bounced=true;emit('moving-bumper')}}
  if(bounced){bank++;emit('bank')}
  const zone=modernGolfTerrain(course,x,y);terrain=zone?.[0]||'green';
  if(zone&&!zoneSeen.has(terrain)){zoneSeen.add(terrain);emit(terrain)}
  if(terrain==='water'){penalty=1;emit('water-reset',{x,y});path.push([x,y]);break}
  if(!portal){for(const [a,b] of course.portals){if(Math.hypot(x-a[0],y-a[1])<18||Math.hypot(x-b[0],y-b[1])<18){const dst=Math.hypot(x-a[0],y-a[1])<18?b:a;path.push([x,y]);jumps.push(path.length-1);x=dst[0];y=dst[1];path.push([x,y]);portal=true;emit('portal',{x,y});break}}}
  const speed=Math.hypot(vx,vy);if(Math.hypot(x-course.hole[0],y-course.hole[1])<holeRadius&&speed<captureSpeed){x=course.hole[0];y=course.hole[1];sunk=true;emit('hole');break}
  const dec=zone?GOLF_TERRAINS[terrain].friction:friction,k=Math.max(0,1-dec*dt/(speed||1));vx*=k;vy*=k;
  if(zone&&['boost','slope'].includes(terrain)&&speed>8){const a=terrain==='boost'?84:52;vx+=zone[5]*a*dt;vy+=zone[6]*a*dt}
  if(step%6===5)path.push([+x.toFixed(2),+y.toFixed(2)]);
  if(speed<3)break;
 }
 path.push([x,y]);duration=Math.max(100,Math.round((step+1)*dt*1000));if(penalty){x=ball.x;y=ball.y;terrain=modernGolfTerrain(course,x,y)?.[0]||'green'}
 return {x,y,sunk,path,duration,strokes:Math.min(course.maxStrokes,ball.strokes+1+penalty),penalty,banks:bank,portal,terrain,events,jumps,input:inp};
}
export function modernGolfPoints(course,ball){if(!ball.sunk)return 0;return Math.max(200,1000+(course.par-ball.strokes)*180+(ball.strokes===1?220:0))}

// The renderer and HUD share the same position during the shot animation.
export function golfMotionPoint(b,t){if(!b.path?.length||t>=b.readyAt||!b.at)return{x:b.x,y:b.y};const f=clamp((t-b.at)/Math.max(1,b.readyAt-b.at),0,1)*(b.path.length-1),i=Math.floor(f),u=f-i,A=b.path[i],B=b.path[i+1]||A;if(b.jumps?.includes(i))return{x:(u<.5?A:B)[0],y:(u<.5?A:B)[1]};return{x:A[0]+u*(B[0]-A[0]),y:A[1]+u*(B[1]-A[1])}}
export function golfHoleLabel(c,strokes,sunk){if(!sunk)return 'Hoyo sin embocar';if(strokes===1)return '¡Hoyo en uno!';const diff=strokes-c.par;return diff<=-2?'¡Águila!':diff===-1?'¡Birdie!':diff===0?'¡Par!':diff===1?'Bogey · +1':'+'+diff+' sobre el par'}
