// Deterministic, server-clock-driven mini games. Every participant sees the
// same orchard and the same tower motion, but owns an independent lane.
// The server alone awards points, validates target lifetimes and places blocks.
export const SKILL_MODES=Object.freeze({fruit:30000,tower:45000});
export const TOWER_DROP_GRACE=650,TOWER_SETTLE_MS=120,TOWER_MIN_HOLD=80,TOWER_BASE_WIDTH=.56;
export const TOWER_STYLES=Object.freeze({
 urban:{name:'Metrópolis de cristal',accent:'#4fd4df',roof:'#d8f6ed'},
 sunset:{name:'Ciudad del cobre',accent:'#ffbf7a',roof:'#ffe3ac'},
 orbital:{name:'Torre orbital',accent:'#bba5ff',roof:'#e4ddff'}
});
export const towerStyle=id=>Object.hasOwn(TOWER_STYLES,id)?TOWER_STYLES[id]:TOWER_STYLES.urban;
export function towerCanDrop(lane,now){return !!lane&&!lane.done&&now>=lane.moveAt+TOWER_MIN_HOLD;}
export function towerWidthPercent(lane){return Math.round(clamp((lane?.width||0)/TOWER_BASE_WIDTH,0,1)*100)}
export function towerPrecision(lane){return lane?.floor>1&&Number.isFinite(lane.precisionSum)?Math.round(lane.precisionSum/(lane.floor-1)/10):null;}

export const FRUIT_KINDS=['watermelon','orange','apple','berry','lemon','pineapple'];
export const FRUIT_MODERN_KINDS=[...FRUIT_KINDS,'kiwi','peach','starfruit'];
export const FRUIT_NAMES={watermelon:'Sandía',orange:'Naranja',apple:'Manzana',berry:'Frutilla',lemon:'Limón',pineapple:'Piña',kiwi:'Kiwi',peach:'Durazno',starfruit:'Carambola',bomb:'Bomba'};
export const FRUIT_HIT_GRACE=650,FRUIT_MAX_CUTS=6,FRUIT_VISIBLE_Y=1.03;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
// These cues use existing scoring/rules, so result links made before the
// visual update still describe the very same challenge and orchard.
export function fruitKeySlot(item){return item.slot??Number(item.id.slice(1))%9+1;}
export function fruitWindow(item){
 const half=Math.sqrt(Math.max(0,1-(1.12-FRUIT_VISIBLE_Y)/(1.12-item.peak)))/2;
 return {start:item.at+item.duration*(.5-half),end:item.at+item.duration*(.5+half)};
}
export function fruitVisible(item,now,modern=false){
 if(now<item.at||now>item.at+item.duration)return false;
 return fruitPosition(item,now).y<=(modern?FRUIT_VISIBLE_Y:1.08);
}
export function skillRank(players,id){const row=players.find(p=>p.id===id&&!p.left);return row?1+players.filter(p=>!p.left&&p.score>row.score).length:0;}
export const fruitRank=skillRank;
export function fruitCoverage(g,lane){
 const available=g.items.filter(x=>x.kind!=='bomb');
 const total=available.length;return {total,cut:lane?.fruit??0,missed:g.finished?Math.max(0,total-(lane?.fruit??0)):0};
}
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
export function orchard(seed,startAt,endAt,version=1){
 if(version>=2)return orchardModern(seed,startAt,endAt);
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
// Modern waves alternate lanes, height and drift, and allocate a key for
// an entire flight (including hidden launch/landing). Old challenge seeds
// still use orchard() version 1 for identical timing and points.
function orchardModern(seed,startAt,endAt){
 const rng=random(seed),items=[],until=Array(9).fill(-Infinity);
 let t=startAt+180,wave=0,bag=[];
 const species=()=>{if(!bag.length){bag=[...FRUIT_MODERN_KINDS];for(let i=bag.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}}return bag.pop()};
 while(t<endAt-850){
  const elapsed=t-startAt,phase=fruitStage(elapsed).index,n=phase===1?2:phase===2?3:4;
  const lanes=phase===1?(wave%2?[.22,.67]:[.33,.78]):phase===2?(wave%2?[.16,.46,.76]:[.24,.54,.84]):(wave%2?[.11,.35,.60,.84]:[.16,.40,.65,.89]);
  // One optional hazard per wave, never the only target or the first three waves.
  const hasBomb=wave>=3&&(wave%3===2||rng()<.14),bombIndex=hasBomb?Math.floor(rng()*n):-1;
  const mirrored=rng()<.5,order=lanes.map((_,i)=>mirrored?n-1-i:i);
  for(let j=0;j<n;j++){
   const at=t+j*(phase===3?90:115),duration=phase===1?2180:phase===2?1930:1690;
   if(at>=endAt-650)break;
   const slot=until.findIndex(end=>end<at);if(slot<0)throw Error('No hay tecla libre para esta oleada.');
   until[slot]=at+duration;
   const pos=order[j],x=clamp(lanes[pos]+(rng()-.5)*.035,.10,.90),kind=j===bombIndex?'bomb':species();
   // Adjacent lanes drift in alternating directions. Two wave heights alternate
   // so ascending and descending fruit are much less likely to cover each other.
   const peak=clamp((wave%2?.19:.27)+(pos%2)*.095+(rng()-.5)*.065,.14,.44);
   items.push({id:'f'+items.length,slot:slot+1,kind,at,duration,x0:x,x1:clamp(x+(pos%2?1:-1)*(.022+rng()*.055),.09,.91),peak,spin:(rng()>.5?1:-1)*(.8+rng()*1.7),wave,phase,rare:kind==='starfruit'});
  }
  t+=phase===1?1430:phase===2?1240:1070;wave++;
 }
 // Keep hazards readable even where neighbouring waves cross. The same
 // deterministic optimisation runs once on the server, never per frame.
 // Constrain each bomb to its own lane neighbourhood; do not move fruit or
 // change the number of opportunities, difficulty clock, IDs, or key leases.
 for(const bomb of items.filter(x=>x.kind==='bomb')){
  const bw=fruitWindow(bomb),near=items.filter(x=>x!==bomb&&x.kind!=='bomb'&&fruitWindow(x).start<bw.end&&fruitWindow(x).end>bw.start);
  if(!near.length)continue;
  const baseline={...bomb};let best=baseline,bestScore=hazardClearance(baseline,near);
  if(bestScore>=84)continue;
  for(const shift of [-.065,-.032,0,.032,.065])for(const peak of [.15,.23,.31,.39,.47]){
   const x0=clamp(baseline.x0+shift,.10,.90),x1=clamp(baseline.x1+shift,.10,.90);
   const candidate={...baseline,x0,x1,peak};
   const score=hazardClearance(candidate,near)-Math.abs(shift)*22-Math.abs(peak-baseline.peak)*4;
   if(score>bestScore){bestScore=score;best=candidate}
  }
  Object.assign(bomb,best);
 }
 return items;
}
function hazardClearance(bomb,fruits){
 let clearance=Infinity;
 const bw=fruitWindow(bomb);
 for(const f of fruits){
  const fw=fruitWindow(f),a=Math.max(bw.start,fw.start),b=Math.min(bw.end,fw.end);
  if(a>b)continue;
  const samples=Math.max(1,Math.ceil((b-a)/60));
  for(let i=0;i<=samples;i++){const t=a+(b-a)*i/samples,p=fruitPosition(bomb,t),q=fruitPosition(f,t);
   // Wide phones yield the tightest vertical spacing; evaluate conservative
   // normalized coordinates instead of device-specific pixel assumptions.
   const d=Math.hypot((p.x-q.x)*720,(p.y-q.y)*420);clearance=Math.min(clearance,d);
  }
 }
 return clearance;
}
// Normalized orchard coordinates; fruit follows a parabolic toss.
export function fruitPosition(item,now){
 const u=clamp((now-item.at)/item.duration,0,1);
 return {x:item.x0+(item.x1-item.x0)*u,y:1.12-4*(1.12-item.peak)*u*(1-u),rotation:item.spin*(u-.5)};
}
export function towerPosition(lane,now){
 const width=lane.width,level=lane.floor,modern=lane.rules===2;
 const speed=modern?Math.min(.00062,.000235+Math.max(0,level-1)*.000019):Math.min(.00055,.000235+Math.max(0,level-1)*.000017);
 const direction=level%2===0?-1:1;
 const a=.14,b=.86,span=b-a,phase=Math.max(0,now-lane.moveAt)*speed;
 const triangle=span-Math.abs((phase%(span*2))-span);
 return {x:direction===1?a+triangle:b-triangle,width,speed,...(modern?{ready:towerCanDrop(lane,now)}:{})};
}
// Used by the renderer and server together: the timing cue exactly matches
// the authoritative perfect-placement window, not a second visual heuristic.
export function towerAlignment(lane,now){
 const {x,width,speed}=towerPosition(lane,now),distance=Math.abs(x-lane.center),modern=lane.rules===2;
 const overlap=Math.max(0,width-distance);
 const limit=modern?Math.max(.035,Math.min(.060,width*.15)):.045;
 const window=modern?Math.min(.032,Math.max(.022,.032-Math.max(0,lane.floor-10)*.0005),width*.15):.032;
 const miss=overlap<limit,perfect=modern?!miss&&distance<=window:distance<=window;
 return {x,width,distance,overlap,ratio:width>0?overlap/width:0,perfect,miss,...(modern?{limit,window,speed,ready:towerCanDrop(lane,now)}:{})};
}
function laneFor(mode,startAt){
 return mode==='fruit'?{cuts:[],combo:0,bestCombo:0,lastFruit:-1,fruit:0,bombs:0,feedback:null}:
 {floor:1,width:.56,center:.5,moveAt:startAt,blocks:[{x:.5,width:.56,perfect:true}],perfect:0,streak:0,bestCombo:0,done:false,feedback:null};
}
export function createSkill(mode,players,seed,startAt,endAt,solo=false,version=1){
 if(!Object.hasOwn(SKILL_MODES,mode))throw Error('Modo exprés desconocido.');
 if(!Number.isFinite(startAt)||!Number.isFinite(endAt)||endAt<=startAt)throw Error('Tiempo inválido.');
 const ends=Math.min(endAt,startAt+SKILL_MODES[mode]);
 const seats=players.map(p=>({id:p.id,name:p.name,look:p.look??null,score:0,correct:0,bestStreak:0,connected:p.connected!==false}));
 const rules=typeof version==='object'&&version!==null?version.version:version;
 const modern=mode==='fruit'&&rules>=2,modernTower=mode==='tower'&&rules>=2;
 const requestedStyle=typeof version==='object'&&version!==null?version.style:null;
 const lanes=Object.fromEntries(seats.map(p=>[p.id,laneFor(mode,startAt)]));
 if(modernTower)for(const lane of Object.values(lanes))Object.assign(lane,{rules:2,precisionSum:0,events:[],failure:null,lastDropAt:-1,startedAt:startAt});
 if(modern)for(const lane of Object.values(lanes))Object.assign(lane,{lastCutAt:startAt,types:[],multiCuts:0,bestSwipe:0,burst:0,burstAt:-1,stars:0,events:[]});
 return {mode,startAt,endAt:ends,seq:1,finished:false,solo:!!solo,players:seats,lanes,items:mode==='fruit'?orchard(seed,startAt,ends,modern?2:1):[],winners:[],...(modern?{fruitRules:2}:{}),...(modernTower?{towerRules:2,towerStyle:Object.hasOwn(TOWER_STYLES,requestedStyle)?requestedStyle:Object.keys(TOWER_STYLES)[Math.floor(random(seed)()*Object.keys(TOWER_STYLES).length)]}:{})};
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
  if(!ids.length||ids.length>FRUIT_MAX_CUTS||ids.some(t=>typeof t!=='string'||!/^f[0-9]{1,3}$/.test(t)))throw Error('Corte inválido.');
  const modern=g.fruitRules===2,stamps=input.stamps;
  if(modern&&stamps!==undefined&&(!Array.isArray(stamps)||stamps.length!==ids.length||stamps.some(t=>!Number.isFinite(t))))throw Error('Tiempo de corte inválido.');
  // A bounded network grace interval is applied only to targets which were
  // genuinely in flight. It does not authorize future targets or repeat cuts.
  let awarded=0,bombs=0,cut=0,fruitCut=0;const eventCuts=[];
  for(const target of new Set(ids)){
   const item=g.items.find(f=>f.id===target);
   if(!item||lane.cuts.includes(target)||now<item.at||now>item.at+item.duration+(modern?FRUIT_HIT_GRACE:450))continue;
   let cutAt=now;
   if(modern){
    const window=fruitWindow(item),stamp=stamps?.[ids.indexOf(target)];
    // Allow a bounded transport delay, not early or already vanished fruit.
    // Old clients omit stamps; the receipt must still intersect the visible window.
    if(stamp!==undefined){if(stamp<now-FRUIT_HIT_GRACE||stamp>now+100||stamp<window.start-1||stamp>window.end+1||stamp>=g.endAt||now<window.start)continue;cutAt=Math.min(now,stamp);}
    else {if(now<window.start||now>window.end+FRUIT_HIT_GRACE)continue;cutAt=Math.min(now,window.end);}
    cutAt=Math.max(lane.lastCutAt??g.startAt,cutAt);lane.lastCutAt=cutAt;
   }
   lane.cuts.push(target);cut++;let delta=0;
   if(item.kind==='bomb'){
    const penalty=Math.min(75,player.score);player.score-=penalty;awarded-=penalty;delta=-penalty;
    lane.bombs++;bombs++;lane.combo=0;lane.lastFruit=-1;if(modern){lane.burst=0;lane.burstAt=-1;}
   }else {
    lane.combo=lane.lastFruit>=0&&cutAt-lane.lastFruit<=1300?lane.combo+1:1;
    lane.bestCombo=Math.max(lane.bestCombo,lane.combo);player.bestStreak=lane.bestCombo;
    lane.lastFruit=cutAt;lane.fruit++;fruitCut++;player.correct=lane.fruit;
    if(modern){if(!lane.types.includes(item.kind))lane.types.push(item.kind);if(item.rare)lane.stars++;
     if(lane.burstAt>=0&&cutAt-lane.burstAt<=190)lane.burst++;else lane.burst=1;
     lane.burstAt=cutAt;lane.bestSwipe=Math.max(lane.bestSwipe,lane.burst);if(lane.burst===2)lane.multiCuts++;
    }
    const pts=50+Math.min(100,Math.max(0,lane.combo-1)*10);
    player.score+=pts;awarded+=pts;delta=pts;
   }
   if(modern)eventCuts.push({id:target,kind:item.kind,at:cutAt,points:delta});
  }
  if(!cut)return false; // retransmissions and expired gestures are harmless
  lane.feedback={at:now,kind:bombs?'bomb':'fruit',points:awarded,cut,bombs,seq:g.seq+1};
  if(modern){
   Object.assign(lane.feedback,{fruitCut,combo:lane.combo,burst:lane.burst,events:eventCuts});
   lane.events=[...lane.events,lane.feedback].slice(-12);
  }
 }else{
  const modern=g.towerRules===2;
  if(modern&&input.op==='watch'){
   if(!lane.done)throw Error('Termina tu torre antes de mirar a otro constructor.');
   if(typeof input.target!=='string'||!g.players.some(p=>p.id===input.target&&!p.left&&p.id!==id&&!g.lanes[p.id]?.done))throw Error('Ese constructor ya terminó.');
   if(lane.watchId===input.target)return false;
   lane.watchId=input.target;g.seq++;return true;
  }
  if(input.op!=='drop'||input.floor!==lane.floor||lane.done)throw Error('Ese piso ya se colocó.');
  let placedAt=now;
  if(modern&&input.stamp!==undefined){
   if(!Number.isFinite(input.stamp)||input.stamp<now-TOWER_DROP_GRACE||input.stamp>now+100||input.stamp>=g.endAt)throw Error('El movimiento llegó fuera de tiempo. Intenta el siguiente bloque.');
   placedAt=Math.min(now,input.stamp);
  }
  if(!towerCanDrop(lane,placedAt))throw Error('Espera que aparezca el bloque.');
  const {x,width,overlap,perfect,miss,ratio}=towerAlignment(lane,placedAt),priorCenter=lane.center,priorWidth=lane.width,level=lane.floor;
  // Position, overlap and points are calculated by the server. A bounded
  // server-clock gesture timestamp compensates transport only; x/score/width
  // in the client input are never trusted.
  if(miss){
   lane.done=true;lane.feedback={at:now,kind:'fall',points:0,x,width,seq:g.seq+1};
   if(modern)lane.failure='miss';
  }else{
   const left=Math.max(x-width/2,lane.center-width/2),right=Math.min(x+width/2,lane.center+width/2);
   const nextWidth=perfect?width:right-left,center=perfect?lane.center:(left+right)/2;
   const removed=perfect?null:x<lane.center?{x:(x-width/2+left)/2,width:left-(x-width/2)}:{x:(right+x+width/2)/2,width:x+width/2-right};
   lane.streak=perfect?lane.streak+1:0;lane.bestCombo=Math.max(lane.bestCombo,lane.streak);player.bestStreak=lane.bestCombo;if(perfect)lane.perfect++;
   const pts=perfect?150+Math.min(100,Math.max(0,lane.streak-1)*20):100;
   player.score+=pts;lane.blocks.push({x:center,width:nextWidth,perfect});
   lane.center=center;lane.width=nextWidth;lane.floor++;player.correct=lane.floor-1;lane.moveAt=modern?placedAt+TOWER_SETTLE_MS:now;
   lane.feedback={at:now,kind:perfect?'perfect':'stack',points:pts,removed,seq:g.seq+1};
   if(modern)lane.precisionSum+=Math.round(ratio*1000);
  }
  if(modern){
   lane.lastDropAt=placedAt;
   Object.assign(lane.feedback,{placedAt,level,x,width,priorCenter,priorWidth,ratio:Math.round(ratio*1000),nextCenter:lane.center,nextWidth:lane.width,streak:lane.streak});
   lane.events=[...lane.events,lane.feedback].slice(-12);
  }
 }
 g.seq++;tickSkill(g,now);return true;
}
export function towerSpectator(g,id){
 const own=g?.lanes?.[id];if(g?.towerRules!==2||g.finished||!own?.done)return null;
 const active=g.players.filter(p=>p.id!==id&&!p.left&&!g.lanes[p.id]?.done).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 const p=active.find(p=>p.id===own.watchId)||active[0];if(!p)return null;
 const l=g.lanes[p.id],f=l.feedback;
 // Only the currently watched construction geometry, not event logs,
 // secrets or opponents' data while the requester is still competing.
 return {id:p.id,name:p.name,score:p.score,connected:p.connected!==false,lane:{rules:l.rules,floor:l.floor,width:l.width,center:l.center,moveAt:l.moveAt,perfect:l.perfect,streak:l.streak,bestCombo:l.bestCombo,done:l.done,blocks:l.blocks.map(b=>({...b})),feedback:f?{kind:f.kind,at:f.at,placedAt:f.placedAt,level:f.level,priorCenter:f.priorCenter,nextCenter:f.nextCenter,x:f.x,width:f.width,removed:f.removed?{...f.removed}:null}:null}};
}
export function publicSkill(g,id,now){
 if(!g)return null;
 const lane=g.lanes[id]??null;
 return {mode:g.mode,startAt:g.startAt,endAt:g.endAt,seq:g.seq,finished:g.finished,endedAt:g.endedAt??null,winners:[...g.winners],solo:g.solo,...(g.fruitRules===2?{fruitRules:2}:{}),...(g.towerRules===2?{towerRules:2,towerStyle:g.towerStyle,towerSpectator:towerSpectator(g,id)}:{}),
  players:g.players.map(p=>({...p,done:!!g.lanes[p.id]?.done,detail:g.mode==='fruit'?g.lanes[p.id]?.fruit??0:Math.max(0,(g.lanes[p.id]?.floor??1)-1)})),
  lane:lane?{...lane,...(g.mode==='fruit'?{cuts:[...lane.cuts],...(g.fruitRules===2?{types:[...lane.types],events:lane.events.map(f=>({...f,events:f.events.map(e=>({...e}))}))}: {})}:{blocks:lane.blocks.map(b=>({...b})),...(g.towerRules===2?{events:lane.events.map(f=>({...f,removed:f.removed?{...f.removed}:null}))}: {})}),feedback:lane.feedback?{...lane.feedback,...(lane.feedback.removed?{removed:{...lane.feedback.removed}}:{}),...(lane.feedback.events?{events:lane.feedback.events.map(e=>({...e}))}:{})}:null}:null,
  items:g.mode==='fruit'?g.items.map(i=>({...i})):[]};
}
