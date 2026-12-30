// Plane in table coordinates. Positive y belongs to red. Fixed 120 Hz steps.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function serve(sign=1,angle=.15){
 const paddles=[-1,1].map(side=>({side,x:0,y:side*54,tx:0,ty:side*54}))
 return {paddles,puck:{x:0,y:0,vx:angle*68,vy:sign*68},impact:0}
}
function bounce(p,x,y,r,vx=0,vy=0){
 const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)
 if(d>=r)return 0
 const nx=d?dx/d:0,ny=d?dy/d:-Math.sign(y)||1
 p.x=x+nx*r;p.y=y+ny*r
 const dot=(p.vx-vx)*nx+(p.vy-vy)*ny
 if(dot>=0)return 0
 p.vx-=1.91*dot*nx;p.vy-=1.91*dot*ny
 return -dot
}
export function stepRink(g,dt=1/120){
 const p=g.puck
 p.x+=p.vx*dt;p.y+=p.vy*dt
 g.impact=0
 for(const m of g.paddles){
  const dx=clamp(m.tx,-41,41)-m.x,dy=m.side*clamp(m.ty*m.side,9,66)-m.y
  const speed=Math.min(1,(m.speed||255)*dt/(Math.hypot(dx,dy)||1))
  m.x+=dx*speed;m.y+=dy*speed
  g.impact=Math.max(g.impact,bounce(p,m.x,m.y,13,dx*speed/dt,dy*speed/dt))
 }
 for(const side of [-1,1]){
  if(p.x*side>46){p.x=side*46;p.vx=-side*Math.abs(p.vx);g.impact=Math.abs(p.vx)}
  for(const end of [-1,1])g.impact=Math.max(g.impact,bounce(p,21*side,75*end,4))
  if(p.y*side>71&&Math.abs(p.x)>=21){p.y=side*71;p.vy=-side*Math.abs(p.vy);g.impact=Math.abs(p.vy)}
  if(p.y*side>=79)return side===1?0:1
 }
 // Disc keeps gliding even after a glancing hit.
 let speed=Math.hypot(p.vx,p.vy)
 if(!speed){p.vy=50;speed=50}
 g.age=(g.age||0)+dt
 const f=clamp(speed*.9998,Math.min(135,62+g.age*3),215)/speed
 p.vx*=f;p.vy*=f
 if(Math.abs(p.vy)<14)p.vy=(Math.sign(p.vy)||1)*18
 if(g.impact&&Math.abs(p.vx)<3)p.vx=(p.x<0?1:-1)*14
 return -1
}

// Legacy physics exports remain importable for older tests and saved workflows.
// A stale pre-13.13 entrypoint may still import the old named view while
// the service worker updates. Keep the export and load the new view lazily.
export function hockeyView(root,options={}){
 let disposed=false,view=null;
 if(typeof document!=='undefined'&&!document.querySelector('link[href*="arcade/hockey-remaster.css"]')){
  const style=document.createElement('link');style.rel='stylesheet';style.href='arcade/hockey-remaster.css';document.head.append(style);
 }
 root.innerHTML='<p role="status">Preparando Hockey de mesa…</p>';
 import('./hockey-view-modern.mjs').then(m=>{if(!disposed)view=m.hockeyModernView(root,options)}).catch(()=>{if(disposed)return;root.innerHTML='<p>No se pudo cargar Hockey. Actualiza GameQuiz e inténtalo otra vez.</p><button type="button">Volver a juegos</button>';root.querySelector('button').onclick=options.exit});
 return {destroy(){disposed=true;view?.destroy()}};
}
