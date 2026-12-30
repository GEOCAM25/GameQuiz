// Original fixed-step air-hockey simulation. Board units: x ±50, y ±75.
export const HOCKEY_HZ=120,HOCKEY_DT=1/HOCKEY_HZ,PUCK_RADIUS=4,PADDLE_RADIUS=9,HOCKEY_GOAL=22;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),finite=(n,d=0)=>Number.isFinite(n)?n:d;
export const HOCKEY_ARENAS=Object.freeze({
 ice:{name:'Glaciar azul',icon:'❄️',desc:'Hielo luminoso, bandas azules y disco oscuro.',palette:['#d6f3ff','#9bd1ec','#18395d','#071f3d','#6bd5ff']},
 neon:{name:'Neón nocturno',icon:'🌃',desc:'Mesa violeta, carriles turquesa y luces de arcade.',palette:['#30356a','#151a42','#6647bb','#10142f','#b4a3ff']},
 wood:{name:'Club dorado',icon:'🏆',desc:'Madera, latón y pista crema estilo club deportivo.',palette:['#fff2cf','#dcbd81','#924e38','#382225','#f2b85d']}
});
export const HOCKEY_SKILLS=Object.freeze({
 easy:{name:'Fácil',reaction:.27,speed:62,error:14,attack:.58},
 normal:{name:'Normal',reaction:.16,speed:100,error:7.5,attack:.78},
 expert:{name:'Experta',reaction:.103,speed:137,error:5.5,attack:.95}
});
export const HOCKEY_MODES=Object.freeze({goals:{name:'Clásico · goles',seconds:0},quick:{name:'60 s · Relámpago',seconds:60},long:{name:'120 s · Resistencia',seconds:120}});
export const hockeyArena=v=>Object.hasOwn(HOCKEY_ARENAS,v)?v:'ice',hockeySkill=v=>Object.hasOwn(HOCKEY_SKILLS,v)?v:'normal',hockeyMode=v=>Object.hasOwn(HOCKEY_MODES,v)?v:'goals';
export function hockeyOptions(o={}){return {arena:hockeyArena(o.arena),skill:hockeySkill(o.skill),mode:hockeyMode(o.mode),goal:[3,5,7].includes(+o.goal)?+o.goal:5,solo:o.solo!==false,view:o.view==='angle'?'angle':'top'};}
function rand(g){g.rng=(Math.imul(g.rng,1664525)+1013904223)>>>0;return g.rng/4294967296}
function paddle(side){return{side,x:0,y:side*55,tx:0,ty:side*55,vx:0,vy:0,speed:178,humanTarget:false}}
function stats(){return {shots:0,saves:0,hits:0,wall:0,bankGoals:0,longestRally:0,maxSpeed:0,goals:0,conceded:0,clean:false,lastHitAt:-1e9}}
export function createHockey(config={},seed=1){
 const o=hockeyOptions(config),g={rules:2,options:o,rng:(Number(seed)>>>0)||1,score:[0,0],paddles:[paddle(-1),paddle(1)],puck:{x:0,y:0,vx:0,vy:0,spin:0},stats:[stats(),stats()],inputs:[0,0],travel:[0,0],phase:'faceoff',countdown:3,remaining:HOCKEY_MODES[o.mode].seconds,elapsed:0,activeTime:0,seq:0,event:null,events:[],winner:null,reason:null,rally:0,lastTouch:null,bankSince:0,stall:0,botClock:0,serveNo:0};
 faceoff(g,g.rng%2===0?1:-1,3);return g;
}
function emit(g,kind,data={}){const e={seq:++g.seq,kind,...data};g.event=e;g.events.push(e);if(g.events.length>16)g.events.shift();return e}
export function faceoff(g,side=1,seconds=1.4){g.paddles=[paddle(-1),paddle(1)];g.puck={x:0,y:0,vx:0,vy:0,spin:0};g.phase='faceoff';g.countdown=Math.max(0,seconds);g.serveSide=side<0?-1:1;g.serveNo++;g.rally=0;g.lastTouch=null;g.bankSince=0;g.stall=0;g.botClock=0;emit(g,'faceoff',{side:g.serveSide});return g}
function launch(g){const a=(rand(g)-.5)*.86,speed=70;g.puck.vx=Math.sin(a)*speed;g.puck.vy=g.serveSide*Math.cos(a)*speed;g.phase='play';emit(g,'serve',{side:g.serveSide})}
export function hockeyTarget(g,i,x,y,human=true){if(![0,1].includes(i)||!Number.isFinite(x)||!Number.isFinite(y)||g.phase==='done')return false;const m=g.paddles[i],tx=clamp(x,-40.5,40.5),ty=m.side*clamp(y*m.side,9.5,65.5);if(human&&Math.hypot(tx-m.tx,ty-m.ty)>.12){g.inputs[i]++;m.humanTarget=true;}else if(!human)m.humanTarget=false;m.tx=tx;m.ty=ty;return true}
function reflectX(x){const span=92,z=((x+46)% (2*span)+2*span)%(2*span);return z<=span?z-46:3*46-z}
export function hockeyIntercept(p,goalY){if(Math.abs(p.vy)<1)return clamp(p.x,-46,46);const t=clamp((goalY-p.y)/p.vy,0,1.35);return reflectX(p.x+p.vx*t)}
function bot(g,dt){
 g.botClock-=dt;if(g.botClock>0)return;const s=HOCKEY_SKILLS[g.options.skill],m=g.paddles[0],p=g.puck;
 g.botClock=s.reaction;m.speed=s.speed;const noise=(rand(g)-.5)*s.error*2;
 const incoming=p.vy< -5,own=p.y< -5,canStrike=own&&p.y>m.y-8&&Math.abs(p.x-m.x)<34&&rand(g)<s.attack;
 if(canStrike){
  const goalX=(rand(g)<.5?-1:1)*(12+rand(g)*5);
  const desired=clamp(p.x-(goalX-p.x)*.20,-39,39);hockeyTarget(g,0,desired+noise*.35,p.y-8,false);
 }else if(incoming){const reach=g.rally>22?44:52;hockeyTarget(g,0,hockeyIntercept(p,-reach)+noise,-reach,false);}
 else if(own){hockeyTarget(g,0,p.x+noise,-Math.max(30,Math.min(59,Math.abs(p.y)+9)),false);}
 else hockeyTarget(g,0,clamp(p.x*.27+noise,-18,18),-54,false);
}
function capPuck(p){const n=Math.hypot(p.vx,p.vy);if(n>240){p.vx*=240/n;p.vy*=240/n}p.spin=clamp(finite(p.spin),-9,9)}
function contact(p,x,y,r,vx=0,vy=0,bounce=.93){
 let dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy);if(d>=r)return 0;
 if(d<1e-8){const len=Math.hypot(p.vx-vx,p.vy-vy)||1;dx=-(p.vx-vx)/len;dy=-(p.vy-vy)/len;if(!dx&&!dy)dy=1;d=1}
 const nx=dx/d,ny=dy/d;
 p.x=x+nx*(r+.001);p.y=y+ny*(r+.001);
 const dot=(p.vx-vx)*nx+(p.vy-vy)*ny;if(dot>=0)return 0;
 p.vx-=(1+bounce)*dot*nx;p.vy-=(1+bounce)*dot*ny;
 p.spin=clamp(p.spin+((vx-p.vx)*ny-(vy-p.vy)*nx)*.012,-9,9);
 return -dot;
}
function wall(g,speed,wall){if(speed<1)return;g.bankSince++;if(g.lastTouch!=null)g.stats[g.lastTouch].wall++;emit(g,'wall',{speed,wall,x:g.puck.x,y:g.puck.y})}
function paddleHit(g,i,speed,oldVy){
 const p=g.puck,st=g.stats[i];if(speed<2)return;
 const switched=g.lastTouch!==i;if(switched){g.rally++;g.bankSince=0;g.lastTouch=i;for(const s of g.stats)s.longestRally=Math.max(s.longestRally,g.rally);}
 if(!switched&&g.activeTime-st.lastHitAt<.085)return;st.lastHitAt=g.activeTime;st.hits++;st.maxSpeed=Math.max(st.maxSpeed,Math.round(Math.hypot(p.vx,p.vy)));
 const away=i===0?p.vy>16:p.vy< -16;
 if(away)st.shots++;
 const toward=i===0?oldVy< -22:oldVy>22;
 if(toward&&away&&Math.abs(p.y)>37)st.saves++;
 emit(g,'hit',{i,speed,x:p.x,y:p.y});
}
function paddleContacts(g){
 const p=g.puck,[a,b]=g.paddles,R=PUCK_RADIUS+PADDLE_RADIUS;
 const overlap=m=>Math.hypot(p.x-m.x,p.y-m.y)<R,oa=overlap(a),ob=overlap(b);
 if(oa&&ob){
  // Simultaneous squeeze: resolve both constraints from the same initial
  // puck, not by assigning priority to the blue/red array order.
  const prev={...p},one={...p},two={...p},h0=contact(one,a.x,a.y,R,a.vx,a.vy,.90),h1=contact(two,b.x,b.y,R,b.vx,b.vy,.90);
  if(h0>=2&&h1>=2){
   p.vx=(one.vx+two.vx)/2;p.vy=(one.vy+two.vy)/2;p.spin=(one.spin+two.spin)/2;p.y=(one.y+two.y)/2;
   const center=(a.x+b.x)/2,sgn=Math.abs(prev.x-center)>.01?Math.sign(prev.x-center):Math.abs(prev.vx)>1?Math.sign(prev.vx):g.serveNo%2?1:-1;
   const boundary=m=>m.x+sgn*Math.sqrt(Math.max(0,R*R-(p.y-m.y)**2));
   p.x=clamp((sgn>0?Math.max(boundary(a),boundary(b)):Math.min(boundary(a),boundary(b)))+sgn*.002,-46,46);
   const speed=clamp((h0+h1)*.36,18,110);if(p.vx*sgn<speed)p.vx=sgn*speed;
   capPuck(p);g.lastTouch=null;g.bankSince=0;g.rally++;
   for(const st of g.stats){st.longestRally=Math.max(st.longestRally,g.rally);if(g.activeTime-st.lastHitAt>=.085){st.hits++;st.lastHitAt=g.activeTime;st.maxSpeed=Math.max(st.maxSpeed,Math.round(Math.hypot(p.vx,p.vy)))}}
   emit(g,'clash',{speed:Math.max(h0,h1),x:p.x,y:p.y});return;
  }
  // When only one moving contact supplies an impulse it remains that
  // player's strike. Other positional constraints are resolved next step.
  if(h0>=2){Object.assign(p,one);capPuck(p);paddleHit(g,0,h0,prev.vy);return}
  if(h1>=2){Object.assign(p,two);capPuck(p);paddleHit(g,1,h1,prev.vy);return}
  // No force: solve geometry equally and retain the puck's old velocity.
  p.x=(one.x+two.x)/2;p.y=(one.y+two.y)/2;return;
 }
 if(oa||ob){const i=oa?0:1,m=g.paddles[i],oldVy=p.vy,impact=contact(p,m.x,m.y,R,m.vx,m.vy,.90);if(impact){capPuck(p);paddleHit(g,i,impact,oldVy)}}
}
function physics(g,dt){
 const p=g.puck,steps=Math.max(1,Math.ceil((Math.hypot(p.vx,p.vy)+Math.max(...g.paddles.map(m=>m.speed)))*dt/2.5)),h=dt/steps;
 for(let k=0;k<steps;k++){
  for(const [i,m] of g.paddles.entries()){const dx=clamp(m.tx,-40.5,40.5)-m.x,dy=m.side*clamp(m.ty*m.side,9.5,65.5)-m.y,d=Math.hypot(dx,dy),f=d?Math.min(1,m.speed*h/d):0;m.vx=dx*f/h;m.vy=dy*f/h;m.x+=dx*f;m.y+=dy*f;if(m.humanTarget)g.travel[i]+=d*f;}
  const v=Math.hypot(p.vx,p.vy),rot=p.spin*.009*h;if(v>0&&Math.abs(rot)>1e-6){const a=p.vx,b=p.vy;p.vx=a*Math.cos(rot)-b*Math.sin(rot);p.vy=a*Math.sin(rot)+b*Math.cos(rot);}
  p.x+=p.vx*h;p.y+=p.vy*h;
  paddleContacts(g);
  for(const d of [-1,1]){
   if(p.x*d>50-PUCK_RADIUS){p.x=d*(50-PUCK_RADIUS);if(p.vx*d>0){p.vx=-p.vx*.95;wall(g,Math.abs(p.vx),'side')}}
   // Rounded goal posts at the edges of the opening; the disc has physical radius.
   for(const xx of [-HOCKEY_GOAL,HOCKEY_GOAL]){const hit=contact(p,xx,d*75,PUCK_RADIUS+1.9,0,0,.94);if(hit)wall(g,hit,'post')}
   if(p.y*d>75-PUCK_RADIUS&&Math.abs(p.x)>HOCKEY_GOAL-2.2){p.y=d*(75-PUCK_RADIUS);if(p.vy*d>0){p.vy=-p.vy*.94;wall(g,Math.abs(p.vy),'end')}}
   if(p.y*d>=75+PUCK_RADIUS&&Math.abs(p.x)<=HOCKEY_GOAL-2.2)return d===1?0:1;
  }
  const decay=Math.exp(-.25*h);p.vx*=decay;p.vy*=decay;p.spin*=Math.exp(-1.1*h);capPuck(p);
 }
 return -1;
}
function finishHockey(g,reason){if(reason==='time')g.remaining=0;g.phase='done';g.winner=g.score[0]===g.score[1]?null:g.score[0]>g.score[1]?0:1;g.reason=reason;for(let i=0;i<2;i++)g.stats[i].clean=g.winner===i&&g.score[1-i]===0;emit(g,'finish',{winner:g.winner,reason});}
function scoreGoal(g,i){
 g.score[i]++;const st=g.stats[i],speed=Math.round(Math.hypot(g.puck.vx,g.puck.vy)),bank=g.lastTouch===i&&g.bankSince>0;st.goals++;g.stats[1-i].conceded++;if(bank)st.bankGoals++;
 emit(g,'goal',{i,bank,speed,x:g.puck.x,y:g.puck.y});
 if(g.options.mode==='goals'&&g.score[i]>=g.options.goal){finishHockey(g,'goals');return}
 // Alternate possession to the conceding player; nobody receives multiple own-side serves.
 faceoff(g,i===0?1:-1,1.65);
}
export function stepHockey(g,dt=HOCKEY_DT){
 if(!g||g.phase==='done'||!Number.isFinite(dt)||dt<=0||dt>.05)return false;
 g.elapsed+=dt;
 if(g.phase==='faceoff'){const old=Math.ceil(g.countdown);g.countdown=Math.max(0,g.countdown-dt);const count=Math.ceil(g.countdown);if(count!==old&&count>0)emit(g,'count',{count});if(g.countdown<=1e-8)launch(g);return true}
 if(g.options.solo)bot(g,dt);
 g.activeTime+=dt;
 if(g.options.mode!=='goals')g.remaining=Math.max(0,g.remaining-dt);
 const i=physics(g,dt);
 if(i!==-1){scoreGoal(g,i);if(g.phase==='done')return true}
 if(g.options.mode!=='goals'&&g.remaining<=1e-8){finishHockey(g,'time');return true}
 if(i!==-1)return true;
 if(g.options.mode==='goals'&&g.activeTime>=180){finishHockey(g,'limit');return true}
 const p=g.puck,speed=Math.hypot(p.vx,p.vy),stuck=speed<12||Math.abs(p.y)>71&&Math.abs(p.x)>HOCKEY_GOAL-2.2;
 g.stall=stuck?g.stall+dt:0;
 if(g.stall>=2.4){emit(g,'stall');faceoff(g,g.serveNo%2?-1:1,1.25)}
 return true;
}
export function hockeyResult(g,i=1){const st=g.stats[i],won=g.winner===i,draw=g.winner==null;return {rules:2,participated:g.travel[i]>.5,arena:g.options.arena,skill:g.options.skill,mode:g.options.mode,solo:g.options.solo,goals:g.score[i],conceded:g.score[1-i],shots:st.shots,saves:st.saves,hits:st.hits,bankGoals:st.bankGoals,longestRally:st.longestRally,maxSpeed:st.maxSpeed,seconds:Math.round(g.activeTime),clean:st.clean,win:draw?null:won,score:g.score[i]*100+(won?150:0)}}

export function hockeyProjection(w,h,land=w>h,angle=false){
 const a=angle?1.18:1,vertical=angle?.89:1,spanX=57*a,spanY=83*vertical;
 const s=Math.max(.1,Math.min((land?h:w)/(spanX*2+10),(land?w:h)/(spanY*2+13))),cx=w/2,cy=h/2;
 return {scale:s,land,angle,point(x,y){const px=x*(angle?1+.18*y/83:1),py=y*vertical;return land?[cx+py*s,cy-px*s]:[cx+px*s,cy+py*s]},world(X,Y){const px=(land?cy-Y:X-cx)/s,py=(land?X-cx:Y-cy)/s,y=py/vertical;return {x:px/(angle?1+.18*y/83:1),y}},vector(dx,dy){return land?{x:-dy,y:dx}:{x:dx,y:dy}}};
}

export function hockeyQualityCeiling({cores=4,memory=4,reduced=false}={}){return reduced||finite(cores,4)<=2||finite(memory,4)<3?1.25:2;}
// Non-authoritative visual training guide: approximate free-flight only;
// it deliberately stops at the first end wall/goal and ignores future mazo hits.
export function hockeyGuide(p,seconds=.7){
 if(!p||![p.x,p.y,p.vx,p.vy].every(Number.isFinite)||p.vy<=8)return [];
 const q={...p},out=[{x:q.x,y:q.y}],dt=1/60,limit=Math.min(1,Math.max(.1,finite(seconds,.7)));
 for(let i=1;i<=Math.ceil(limit/dt);i++){const rot=finite(q.spin)*.009*dt,a=q.vx,b=q.vy;q.vx=a*Math.cos(rot)-b*Math.sin(rot);q.vy=a*Math.sin(rot)+b*Math.cos(rot);q.x+=q.vx*dt;q.y+=q.vy*dt;
  if(Math.abs(q.x)>46){q.x=clamp(q.x,-46,46);q.vx=-q.vx*.95;}
  if(q.y>=71){out.push({x:clamp(q.x,-46,46),y:71});break;}
  const fade=Math.exp(-.25*dt);q.vx*=fade;q.vy*=fade;q.spin=finite(q.spin)*Math.exp(-1.1*dt);
  if(i%4===0)out.push({x:q.x,y:q.y});
 }
 return out;
}
