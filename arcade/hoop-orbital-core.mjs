// Pure deterministic arcade basketball simulation. World units are logical px;
// fixed 120 Hz physics makes results independent of the device render rate.
export const HOOP_W=420,HOOP_H=414,HOOP_G=800,HOOP_Y=145,BALL_Y=337,BALL_R=16,HOOP_STEP=1000/120;
export const HOOP_MODES=Object.freeze({orbital:{name:'Canasta orbital',icon:'🪐',moving:true},free:{name:'Tiros libres',icon:'🏀',moving:false},tour:{name:'Triples por zonas',icon:'🎯',moving:false},rush:{name:'Reto contrarreloj',icon:'⏱️',moving:true}});
export const HOOP_LEVELS=Object.freeze({easy:{name:'Novato',half:44,amplitude:48,speed:.60},normal:{name:'Jugador',half:34,amplitude:77,speed:.94},hard:{name:'Leyenda',half:27,amplitude:96,speed:1.25}});
export const HOOP_LENGTHS=Object.freeze({quick:{name:'Exprés',shots:10,seconds:30},normal:{name:'Normal',shots:15,seconds:45},long:{name:'Maratón',shots:20,seconds:60}});
export const HOOP_COURTS=Object.freeze({sunset:{name:'Barrio al atardecer',icon:'🌇'},neon:{name:'Noche neón',icon:'🌃'},arena:{name:'Coliseo',icon:'🏟️'}});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),choose=(v,o,d)=>Object.hasOwn(o,v)?v:d,integer=(n,a,b)=>Number.isFinite(+n)?clamp(Math.floor(+n),a,b):a;
export function hoopConfig(v={}){const mode=choose(v?.mode,HOOP_MODES,'orbital');return {mode,level:choose(v?.level,HOOP_LEVELS,'easy'),length:choose(v?.length,HOOP_LENGTHS,'quick'),court:choose(v?.court,HOOP_COURTS,'sunset'),school:mode!=='rush'&&v?.school===true}}
const stationXs=[82,210,338];
function station(g){return g.cfg.mode==='tour'?stationXs[g.attempts%3]:g.cfg.mode==='free'?155:140}
function startBall(g){g.ball={x:station(g),y:BALL_Y,vx:0,vy:0,rotation:0};g.angle=g.ball.x>HOOP_W/2?110:g.ball.x===HOOP_W/2?90:72;g.power=.62;g.shot=null}
export function createHoop(raw={},seed=Date.now()){const cfg=hoopConfig(raw),len=HOOP_LENGTHS[cfg.length],rush=cfg.mode==='rush',total=rush?Math.max(20,len.shots*2):len.shots,limit=rush?len.seconds*1000:null;
 const g={cfg,seed:Number(seed)>>>0,phase:'countdown',countdown:3000,elapsed:0,accum:0,total,goal:rush?Math.ceil(len.seconds/6):Math.ceil(total*.5),limit,time:limit,attempts:0,baskets:0,score:0,swishes:0,streak:0,bestStreak:0,shot:null,ball:null,angle:72,power:.62,serial:0,feedback:null,feedbackUntil:0,result:null};
 g.offset=(g.seed%8192)/8192*Math.PI*2;startBall(g);return g
}
export function hoopAt(g,ms=g.elapsed){const l=HOOP_LEVELS[g.cfg.level],m=HOOP_MODES[g.cfg.mode];const factor=g.cfg.school ? .55 : 1;return {x:m.moving?HOOP_W/2+l.amplitude*Math.sin(ms/1000*l.speed*factor+g.offset):HOOP_W/2,y:HOOP_Y,half:l.half}}
export function hoopAim(g,angle,power){if(!g||g.phase!=='aim'||!Number.isFinite(angle)||!Number.isFinite(power))return false;g.angle=clamp(angle,35,145);g.power=clamp(power,.05,1);return true}
export function hoopDrag(g,dx,dy){if(!g||g.phase!=='aim'||!Number.isFinite(dx)||!Number.isFinite(dy))return false;const dist=Math.hypot(dx,dy);if(dy<7||dist<10)return false;const angle=Math.atan2(dy,-dx)*180/Math.PI,power=clamp(dist/104,.05,1);return hoopAim(g,angle,power)}
export function hoopVelocity(angle,power){const rad=angle*Math.PI/180,speed=420+430*power;return {vx:Math.cos(rad)*speed,vy:-Math.sin(rad)*speed}}
export function hoopPreview(g){if(!g||g.phase!=='aim')return null;const {vx,vy}=hoopVelocity(g.angle,g.power),disc=vy*vy-2*HOOP_G*(g.ball.y-HOOP_Y),t=disc>=0?(-vy+Math.sqrt(disc))/HOOP_G:null;
 const impact=t!==null?{x:g.ball.x+vx*t,at:g.elapsed+t*1000}:null;const rim=impact?hoopAt(g,impact.at):null;
 const good=!!impact&&Math.abs(impact.x-rim.x)<=rim.half-BALL_R;
 return {vx,vy,impact,rim,good,path:Array.from({length:28},(_,i)=>{const q=(i+1)*.055;return{x:g.ball.x+vx*q,y:g.ball.y+vy*q+.5*HOOP_G*q*q}})}
}
export function hoopAssist(g){if(!g?.cfg.school||g.phase!=='aim')return false;let best=null;for(let i=0;i<=100;i++){const t=.82+i*.009,rim=hoopAt(g,g.elapsed+t*1000),vx=(rim.x-g.ball.x)/t,vy=(HOOP_Y-g.ball.y-.5*HOOP_G*t*t)/t;if(vy+HOOP_G*t<=10)continue;const speed=Math.hypot(vx,vy),angle=Math.atan2(-vy,vx)*180/Math.PI,power=(speed-420)/430;if(angle<35||angle>145||power<.05||power>1)continue;const cost=Math.abs(power-.62)+Math.abs(t-1.3)*.15;if(!best||cost<best.cost)best={angle,power,cost}}return !!best&&hoopAim(g,best.angle,best.power)}
export function hoopLaunch(g){if(!g||g.phase!=='aim'||g.attempts>=g.total||g.time===0)return false;const prediction=hoopPreview(g),{vx,vy}=hoopVelocity(g.angle,g.power);g.ball.vx=vx;g.ball.vy=vy;g.shot={at:g.elapsed,scored:false,scoreAt:0,bounces:0,reachable:!!prediction?.impact,offset:prediction?.impact&&prediction.rim?prediction.impact.x-prediction.rim.x:0};g.attempts++;g.feedback=null;g.phase='flight';g.serial++;return true}
function complete(g){if(g.phase==='done')return;g.phase='done';const accuracy=g.attempts?Math.round(g.baskets/g.attempts*100):0,won=g.baskets>=g.goal;g.result={score:g.score,baskets:g.baskets,attempts:g.attempts,goal:g.goal,accuracy,swishes:g.swishes,bestStreak:g.bestStreak,won,stars:won&&accuracy>=80?3:won?2:g.baskets>0?1:0};g.serial++}
function score(g,offset,half){const s=g.shot;if(s.scored)return;s.scored=true;s.scoreAt=g.elapsed;g.baskets++;g.streak++;g.bestStreak=Math.max(g.bestStreak,g.streak);const swish=s.bounces===0&&Math.abs(offset)<(half-BALL_R)*.45;g.swishes+=swish?1:0;const value=g.cfg.mode==='tour'?3:2;g.score+=value;g.feedback={ok:true,swish,points:value,text:swish?'¡Solo red!':s.bounces?'¡Canasta con rebote!':'¡Canasta!'};g.serial++}
function finishShot(g){if(!g.shot)return;if(!g.shot.scored){g.streak=0;const shot=g.shot,bounced=shot.bounces>0,text=bounced?'¡Casi! Rozaste el aro. Apunta al centro.':!shot.reachable?'Le faltó altura. Prueba subir la fuerza.':shot.offset<0?'Cayó a la izquierda. Apunta más a la derecha.':'Cayó a la derecha. Apunta más a la izquierda.';g.feedback={ok:false,swish:false,points:0,text};g.serial++}g.shot=null;if(g.attempts>=g.total||g.time===0){complete(g);return}g.phase='feedback';g.feedbackUntil=g.elapsed+(g.cfg.mode==='rush'?350:850);g.serial++}
function moveBall(g,dt,oldElapsed){const b=g.ball,s=g.shot;if(!s)return;const oldY=b.y,oldX=b.x,oldVy=b.vy;
 const nextY=oldY+oldVy*dt+.5*HOOP_G*dt*dt,nextVy=oldVy+HOOP_G*dt;
 b.x=oldX+b.vx*dt;b.y=nextY;b.vy=nextVy;b.rotation+=b.vx*dt/BALL_R;
 // Analytic intersection within a fixed step, only on downward traversal.
 if(!s.scored&&oldY<=HOOP_Y&&nextY>=HOOP_Y&&nextVy>0){const disc=oldVy*oldVy+2*HOOP_G*(HOOP_Y-oldY);if(disc>=0){const cross=clamp((-oldVy+Math.sqrt(disc))/HOOP_G,0,dt),crossX=oldX+b.vx*cross,rim=hoopAt(g,oldElapsed+cross*1000),offset=crossX-rim.x,abs=Math.abs(offset);
 if(abs<=rim.half-BALL_R){score(g,offset,rim.half)}
 else if(abs<=rim.half+BALL_R&&s.bounces<2){s.bounces++;b.x=crossX;b.y=HOOP_Y-.01;b.vx+=Math.sign(offset||1)*85;b.vy=-Math.max(130,Math.sqrt(disc)*.44);g.feedback={ok:false,text:'¡Rebote!',points:0};g.serial++}
 }}
 if((s.scored&&g.elapsed-s.scoreAt>=390)||b.y>HOOP_H+45||b.x<-70||b.x>HOOP_W+70||g.elapsed-s.at>4500)finishShot(g)
}
export function hoopTick(g,ms){if(!g||!Number.isFinite(ms)||ms<=0||g.phase==='done')return;let d=Math.min(ms,3600000);
 if(g.phase==='countdown'){const q=Math.min(d,g.countdown);g.countdown-=q;d-=q;if(g.countdown<=0){g.phase='aim';g.serial++}}
 if(d<=0||g.phase==='done')return;g.accum+=d;const steps=Math.floor((g.accum+1e-8)/HOOP_STEP);
 for(let i=0;i<steps&&g.phase!=='done';i++){
  // No ball is in motion while aiming; skip idle fixed steps exactly. This
  // avoids a burst of work after long foreground idle periods.
  if(g.phase==='aim'){let n=steps-i;if(g.limit!==null)n=Math.min(n,Math.max(1,Math.ceil((g.time-1e-6)/HOOP_STEP)));g.accum=Math.max(0,g.accum-n*HOOP_STEP);g.elapsed+=n*HOOP_STEP;if(g.limit!==null){g.time=Math.max(0,g.limit-g.elapsed<1e-6?0:g.limit-g.elapsed);if(g.time===0)complete(g)}break}
  g.accum-=HOOP_STEP;const old=g.elapsed;g.elapsed+=HOOP_STEP;if(g.limit!==null)g.time=Math.max(0,g.limit-g.elapsed<1e-6?0:g.limit-g.elapsed);
  if(g.phase==='flight')moveBall(g,HOOP_STEP/1000,old);
  else if(g.time===0)complete(g);
  else if(g.phase==='feedback'&&g.elapsed>=g.feedbackUntil){startBall(g);g.phase='aim';g.feedback=null;g.serial++}
 }
}
export function hoopScope(v){return typeof v==='string'&&/^[a-zA-Z0-9_:-]{1,120}$/.test(v)?v:'guest'}
export function hoopKey(cfg){const c=hoopConfig(cfg);return [c.mode,c.level,c.length,c.school?'school':'arcade'].join(':')}
export function hoopRecords(raw){const out={};if(raw&&typeof raw==='object')for(const mode of Object.keys(HOOP_MODES))for(const level of Object.keys(HOOP_LEVELS))for(const length of Object.keys(HOOP_LENGTHS))for(const school of [false,true]){const k=hoopKey({mode,level,length,school}),v=raw[k];if(v&&typeof v==='object')out[k]={score:integer(v.score,0,120),baskets:integer(v.baskets,0,40),stars:integer(v.stars,0,3),plays:integer(v.plays,0,99999)}}return out}
export function hoopSave(raw,g){const r=hoopRecords(raw);if(g?.phase!=='done'||!g.result)return r;const k=hoopKey(g.cfg),old=r[k]||{score:0,baskets:0,stars:0,plays:0};r[k]={score:Math.max(old.score,g.score),baskets:Math.max(old.baskets,g.baskets),stars:Math.max(old.stars,g.result.stars),plays:Math.min(99999,old.plays+1)};return r}
