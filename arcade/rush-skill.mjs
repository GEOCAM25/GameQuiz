// Deterministic, server-clock-driven mini games. Every participant sees the
// same orchard and the same tower motion, but owns an independent lane.
// The server alone awards points, validates target lifetimes and places blocks.
export const SKILL_MODES=Object.freeze({fruit:30000,tower:45000});
export const FRUIT_KINDS=['watermelon','orange','apple','berry','lemon','pineapple'];
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
// These cues use existing scoring/rules, so result links made before the
// visual update still describe the very same challenge and orchard.
export function fruitKeySlot(item){return Number(item.id.slice(1))%9+1;}
export function fruitStage(elapsed){
 return elapsed<9000?{index:1,name:'Calentamiento',nextAt:9000}:elapsed<20000?{index:2,name:'¡Acelera!',nextAt:20000}:{index:3,name:'¡Frenesí!',nextAt:30000};
}
export function fruitComboRemaining(lane,now){
 return lane?.lastFruit>=0?clamp(1-(now-lane.lastFruit)/1300,0,1):0;
}
export function towerStage(level){
 const floor=Math.max(0,level-1);
 return floor<5?{index:1,name:'Cimientos'}:floor<10?{index:2,name:'Ciudad'}:floor<20?{index:3,name:'Entre nubes'}:{index:4,name:'Cima del cielo'};
}
function random(seed){
 let s=2166136261;for(const c of String(seed))s=Math.imul(s^c.charCodeAt(0),16777619);
 return ()=>{s+=0x6d2b79f5;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};
}
export function orchard(seed,startAt,endAt){
 const rng=random(seed),items=[];let t=startAt+250,wave=0;
 while(t<endAt-850){
  const elapsed=t-startAt,n=elapsed<9000?2:elapsed<20000?3:4;
  const lanes=[.16,.38,.62,.84];for(let j=lanes.length-1;j>0;j--){const k=Math.floor(rng()*(j+1));[lanes[j],lanes[k]]=[lanes[k],lanes[j]];}
  const hasBomb=wave>2&&(wave%3===2||rng()<.18),bombIndex=hasBomb?Math.floor(rng()*n):-1;
  for(let j=0;j<n;j++){
   const x=clamp(lanes[j]+(rng()-.5)*.09,.11,.89);
   const kind=j===bombIndex?'bomb':FRUIT_KINDS[Math.floor(rng()*FRUIT_KINDS.length)];
   const at=t+j*100,duration=elapsed<9000?2100:elapsed<20000?1900:1680;
   if(at>=endAt-600)break;
   items.push({id:'f'+items.length,kind,at,duration,x0:x,x1:clamp(x+(rng()-.5)*.26,.10,.90),peak:.18+rng()*.28,spin:(rng()>.5?1:-1)*(.55+rng()*.8)});
  }
  t+=elapsed<9000?1450:elapsed<20000?1250:1070;wave++;
 }
 return items;
}
// Normalized orchard coordinates; fruit follows a parabolic toss.
export function fruitPosition(item,now){
 const u=clamp((now-item.at)/item.duration,0,1);
 return {x:item.x0+(item.x1-item.x0)*u,y:1.12-4*(1.12-item.peak)*u*(1-u),rotation:item.spin*(u-.5)};
}
export function towerPosition(lane,now){
 const width=lane.width,level=lane.floor;
 const speed=Math.min(.00055,.000235+Math.max(0,level-1)*.000017);
 const direction=level%2===0?-1:1;
 const a=.14,b=.86,span=b-a,phase=Math.max(0,now-lane.moveAt)*speed;
 const triangle=span-Math.abs((phase%(span*2))-span);
 return {x:direction===1?a+triangle:b-triangle,width,speed};
}
// Used by the renderer and server together: the timing cue exactly matches
// the authoritative perfect-placement window, not a second visual heuristic.
export function towerAlignment(lane,now){
 const {x,width}=towerPosition(lane,now),distance=Math.abs(x-lane.center);
 const overlap=Math.max(0,width-distance);
 return {x,width,distance,overlap,ratio:width>0?overlap/width:0,perfect:distance<=.032,miss:overlap<.045};
}
function laneFor(mode,startAt){
 return mode==='fruit'?{cuts:[],combo:0,bestCombo:0,lastFruit:-1,fruit:0,bombs:0,feedback:null}:
 {floor:1,width:.56,center:.5,moveAt:startAt,blocks:[{x:.5,width:.56,perfect:true}],perfect:0,streak:0,bestCombo:0,done:false,feedback:null};
}
export function createSkill(mode,players,seed,startAt,endAt,solo=false){
 if(!Object.hasOwn(SKILL_MODES,mode))throw Error('Modo exprés desconocido.');
 if(!Number.isFinite(startAt)||!Number.isFinite(endAt)||endAt<=startAt)throw Error('Tiempo inválido.');
 const ends=Math.min(endAt,startAt+SKILL_MODES[mode]);
 const seats=players.map(p=>({id:p.id,name:p.name,look:p.look??null,score:0,correct:0,bestStreak:0,connected:p.connected!==false}));
 return {mode,startAt,endAt:ends,seq:1,finished:false,solo:!!solo,players:seats,lanes:Object.fromEntries(seats.map(p=>[p.id,laneFor(mode,startAt)])),items:mode==='fruit'?orchard(seed,startAt,ends):[],winners:[]};
}
function finish(g,at){
 if(g.finished)return;
 g.finished=true;g.endedAt=at;
 const active=g.players.filter(p=>!p.left);const high=Math.max(0,...active.map(p=>p.score));
 g.winners=active.filter(p=>p.score===high).map(p=>p.id);g.seq++;
}
export function tickSkill(g,now){
 if(!g||g.finished||now<g.startAt)return;
 if(now>=g.endAt){finish(g,g.endAt);return;}
 if(g.players.every(p=>p.left)||(g.mode==='tower'&&g.players.length&&g.players.every(p=>p.left||g.lanes[p.id].done)))finish(g,now);
}
const validateActor=(g,id,now)=>{
 tickSkill(g,now);
 if(g.finished||now<g.startAt||now>=g.endAt)throw Error('La partida no está activa.');
 const player=g.players.find(p=>p.id===id),lane=g.lanes[id];
 if(!player||player.left||!lane)throw Error('No participas en esta partida.');
 return {player,lane};
};
export function actionSkill(g,id,input,now){
 if(!input||typeof input!=='object'||!Number.isFinite(now))throw Error('Jugada inválida.');
 const {player,lane}=validateActor(g,id,now);
 if(g.mode==='fruit'){
  if(input.op!=='slice')throw Error('Desliza para cortar las frutas.');
  const ids=Array.isArray(input.targets)?input.targets:[input.target];
  if(!ids.length||ids.length>6||ids.some(t=>typeof t!=='string'||!/^f[0-9]{1,3}$/.test(t)))throw Error('Corte inválido.');
  // A bounded network grace interval is applied only to targets which were
  // genuinely in flight. It does not authorize future targets or repeat cuts.
  let awarded=0,bombs=0,cut=0;
  for(const target of new Set(ids)){
   const item=g.items.find(f=>f.id===target);
   if(!item||lane.cuts.includes(target)||now<item.at||now>item.at+item.duration+450)continue;
   lane.cuts.push(target);cut++;
   if(item.kind==='bomb'){
    const penalty=Math.min(75,player.score);player.score-=penalty;awarded-=penalty;
    lane.bombs++;bombs++;lane.combo=0;lane.lastFruit=-1;
   }else {
    lane.combo=lane.lastFruit>=0&&now-lane.lastFruit<=1300?lane.combo+1:1;
    lane.bestCombo=Math.max(lane.bestCombo,lane.combo);player.bestStreak=lane.bestCombo;
    lane.lastFruit=now;lane.fruit++;player.correct=lane.fruit;
    const pts=50+Math.min(100,Math.max(0,lane.combo-1)*10);
    player.score+=pts;awarded+=pts;
   }
  }
  if(!cut)return false; // retransmissions and expired gestures are harmless
  lane.feedback={at:now,kind:bombs?'bomb':'fruit',points:awarded,cut,bombs,seq:g.seq+1};
 }else{
  if(input.op!=='drop'||input.floor!==lane.floor||lane.done)throw Error('Ese piso ya se colocó.');
  if(now-lane.moveAt<80)throw Error('Espera que aparezca el bloque.');
  const {x,width,overlap,perfect}=towerAlignment(lane,now);
  // The server calculates the block's actual overlap; never trust a
  // user-provided x coordinate, score, width, timestamp or completion event.
  if(overlap<.045){
   lane.done=true;lane.feedback={at:now,kind:'fall',points:0,x,width,seq:g.seq+1};
  }else{
   const left=Math.max(x-width/2,lane.center-width/2),right=Math.min(x+width/2,lane.center+width/2);
   const nextWidth=perfect?width:right-left,center=perfect?lane.center:(left+right)/2;
   const removed=perfect?null:x<lane.center?{x:(x-width/2+left)/2,width:left-(x-width/2)}:{x:(right+x+width/2)/2,width:x+width/2-right};
   lane.streak=perfect?lane.streak+1:0;lane.bestCombo=Math.max(lane.bestCombo,lane.streak);player.bestStreak=lane.bestCombo;if(perfect)lane.perfect++;
   const pts=perfect?150+Math.min(100,Math.max(0,lane.streak-1)*20):100;
   player.score+=pts;lane.blocks.push({x:center,width:nextWidth,perfect});
   lane.center=center;lane.width=nextWidth;lane.floor++;player.correct=lane.floor-1;lane.moveAt=now;
   lane.feedback={at:now,kind:perfect?'perfect':'stack',points:pts,removed,seq:g.seq+1};
  }
 }
 g.seq++;tickSkill(g,now);return true;
}
export function publicSkill(g,id,now){
 if(!g)return null;
 const lane=g.lanes[id]??null;
 return {mode:g.mode,startAt:g.startAt,endAt:g.endAt,seq:g.seq,finished:g.finished,endedAt:g.endedAt??null,winners:[...g.winners],solo:g.solo,
  players:g.players.map(p=>({...p,done:!!g.lanes[p.id]?.done,detail:g.mode==='fruit'?g.lanes[p.id]?.fruit??0:Math.max(0,(g.lanes[p.id]?.floor??1)-1)})),
  lane:lane?{...lane,...(g.mode==='fruit'?{cuts:[...lane.cuts]}:{blocks:lane.blocks.map(b=>({...b}))}),feedback:lane.feedback?{...lane.feedback}:null}:null,
  items:g.mode==='fruit'?g.items.map(i=>({...i})):[]};
}
