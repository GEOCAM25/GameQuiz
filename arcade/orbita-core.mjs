// Órbita Flash · deterministic reflex/attention/memory arcade.
// No medical or diagnostic interpretation of reaction times is implied.
export const ORBIT_MODES={
 mix:{name:'Órbita',icon:'🚀',description:'Cuatro tipos de retos en una misión.'},
 hunt:{name:'Caza',icon:'⭐',description:'Atrapa estrellas y cristales de energía.'},
 focus:{name:'Atención',icon:'🎯',description:'Identifica forma y color de la señal.'},
 memory:{name:'Memoria',icon:'🧠',description:'Recuerda el orden de las luces.'},
 precision:{name:'Precisión',icon:'⏱️',description:'Toca cuando el pulso entre a la zona verde.'}
};
export const ORBIT_LEVELS={
 easy:{name:'Cadete',grid:3,hunt:2100,focus:2800,sequence:2,preview:620,memory:2300,precision:2000,band:[.48,.84]},
 normal:{name:'Piloto',grid:3,hunt:1600,focus:2200,sequence:3,preview:550,memory:1800,precision:1700,band:[.54,.79]},
 hard:{name:'Comandante',grid:4,hunt:1250,focus:1700,sequence:4,preview:480,memory:1450,precision:1400,band:[.59,.75]}
};
export const ORBIT_WORLDS={
 nebula:{name:'Nebulosa violeta',colors:['#241342','#6229ad','#a783ff'],icon:'🪐'},
 aurora:{name:'Aurora celeste',colors:['#071b37','#126377','#6deede'],icon:'🌌'},
 solar:{name:'Sol de ámbar',colors:['#2c1437','#ab4c60','#ffbe72'],icon:'☀️'}
};
export const ORBIT_TIMES=[30,45,60];
export const ORBIT_SHAPES=[
 {id:'star',name:'estrella',icon:'✦'},{id:'diamond',name:'rombo',icon:'◆'},{id:'circle',name:'círculo',icon:'●'},{id:'triangle',name:'triángulo',icon:'▲'}
];
export const ORBIT_COLORS=[
 {id:'gold',name:'dorado',hex:'#ffd56b'},{id:'mint',name:'menta',hex:'#61e6cf'},{id:'pink',name:'rosa',hex:'#ff87b8'},{id:'blue',name:'azul',hex:'#73b9ff'}
];
const order=['hunt','focus','memory','precision'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const valid=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
export function orbitConfig(raw={}){raw=raw&&typeof raw==='object'?raw:{};return {mode:valid(ORBIT_MODES,raw.mode)?raw.mode:'mix',level:valid(ORBIT_LEVELS,raw.level)?raw.level:'normal',world:valid(ORBIT_WORLDS,raw.world)?raw.world:'nebula',seconds:ORBIT_TIMES.includes(raw.seconds)?raw.seconds:30,rival:raw.rival==='nova'?'nova':'solo'}}
export function orbitDate(now=new Date()){const d=new Date(now);if(!Number.isFinite(d.getTime()))return null;return String(d.getFullYear()).padStart(4,'0')+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
export function orbitDailySeed(date){if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;const d=new Date(date+'T00:00:00Z');if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==date)return null;let h=2166136261;for(const c of date){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function random(g){g.rng=(g.rng+0x6d2b79f5)>>>0;let t=g.rng;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
const choice=(g,a)=>a[Math.floor(random(g)*a.length)];
function shuffle(g,a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(random(g)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const indices=n=>Array.from({length:n},(_,i)=>i);
function nextCell(g){
 const n=g.grid*g.grid;
 if(!g.bag.length){g.bag=shuffle(g,indices(n));if(g.bag[0]===g.lastCell&&n>1)[g.bag[0],g.bag[1]]=[g.bag[1],g.bag[0]]}
 let p=g.bag.shift();g.lastCell=p;return p;
}
function randomCell(g,kind='decoy'){return {kind,shape:choice(g,ORBIT_SHAPES).id,color:choice(g,ORBIT_COLORS).id}}
function novaRandom(n){n.rng=(n.rng+0x6d2b79f5)>>>0;let t=n.rng;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}
function novaDelay(cfg,n){const base={mix:1650,hunt:1350,focus:1740,memory:1450,precision:1950}[cfg.mode],scale={easy:1.3,normal:1,hard:.88}[cfg.level];return Math.round(base*scale*(.84+novaRandom(n)*.38))}
function createNova(cfg,seed){const n={name:'Nova',rng:(seed^0x6ae951fa)>>>0,score:0,hits:0,misses:0,streak:0,left:0};n.left=novaDelay(cfg,n);return n}
function tickNova(g,used){const n=g.rival;if(!n||used<=0)return;n.left-=used;while(n.left<=0){const rate={easy:.69,normal:.74,hard:.8}[g.cfg.level];if(novaRandom(n)<rate){n.hits++;n.streak++;const base={mix:104,hunt:95,focus:110,memory:100,precision:116}[g.cfg.mode];n.score+=base+Math.min(70,(n.streak-1)*6)+Math.round(novaRandom(n)*18)}else{n.misses++;n.streak=0}n.left+=novaDelay(g.cfg,n)}}
const activeMode=g=>g.cfg.mode==='mix'?order[(g.round-1)%order.length]:g.cfg.mode;
function timePhase(g,phase,duration){g.phase=phase;g.phaseLeft=duration;g.phaseDuration=duration}
function nextRound(g){
 if(g.time<=0){finish(g,'time');return}
 g.round++;g.type=activeMode(g);g.feedback=null;g.tried=[];g.selected=[];g.early=false;g.previewIndex=-1;
 const l=ORBIT_LEVELS[g.cfg.level],n=g.grid*g.grid,chosen=nextCell(g);g.target=chosen;g.bonus=false;g.sequence=[];g.board=Array.from({length:n},()=>randomCell(g));g.prompt=null;
 if(g.type==='hunt'){
  g.bonus=g.round%5===0;
  g.board=g.board.map((_,i)=>i===chosen?{kind:'target',shape:g.bonus?'diamond':'star',color:'gold'}:{kind:'decoy',shape:choice(g,['diamond','circle','triangle']),color:choice(g,['mint','pink','blue'])});
  g.prompt={kind:g.bonus?'crystal':'star'};timePhase(g,'active',Math.max(800,l.hunt-Math.min(220,Math.floor(g.round/8)*45)));
 }else if(g.type==='focus'){
  const combos=ORBIT_SHAPES.flatMap(s=>ORBIT_COLORS.map(c=>({kind:'focus',shape:s.id,color:c.id})));
  const cells=shuffle(g,combos).slice(0,n);g.board=cells;g.prompt={...cells[chosen],kind:'focus'};timePhase(g,'active',l.focus);
 }else if(g.type==='memory'){
  const extra=shuffle(g,indices(n).filter(i=>i!==chosen)).slice(0,l.sequence-1);
  g.sequence=[chosen,...extra];g.target=g.sequence[0];g.board=indices(n).map(()=>({kind:'memory',shape:'circle',color:'blue'}));
  g.prompt={kind:'memory',length:g.sequence.length};timePhase(g,'preview',l.preview*g.sequence.length+350);
 }else if(g.type==='precision'){
  g.board=g.board.map((_,i)=>i===chosen?{kind:'precision',shape:'star',color:'mint'}:{kind:'blank',shape:'circle',color:'blue'});
  g.prompt={kind:'precision',band:[...l.band]};timePhase(g,'active',l.precision);
 }
}
export function createOrbit(raw={},seed=1,daily=null){
 const cfg=orbitConfig(raw),day=orbitDailySeed(daily)!==null?daily:null;
 if(day){cfg.mode='mix';cfg.level='normal';cfg.seconds=45;cfg.world='nebula';cfg.rival='solo';seed=orbitDailySeed(day)}
 const g={rules:2,cfg,seed:seed>>>0,rng:seed>>>0,day,grid:ORBIT_LEVELS[cfg.level].grid,bag:[],lastCell:-1,status:'playing',phase:'countdown',phaseLeft:3000,phaseDuration:3000,time:cfg.seconds*1000,limit:cfg.seconds*1000,elapsed:0,round:0,type:cfg.mode==='mix'?'hunt':cfg.mode,target:-1,board:[],sequence:[],previewIndex:-1,selected:[],tried:[],early:false,prompt:null,score:0,hits:0,wrong:0,timeouts:0,completedRounds:0,streak:0,bestStreak:0,reactionSum:0,perfects:0,bonusHits:0,feedback:null,result:null,serial:0,rival:cfg.rival==='nova'?createNova(cfg,seed>>>0):null};
 return g;
}
const elapsedPhase=g=>g.phaseDuration-g.phaseLeft;
export function orbitPreviewCell(g){if(g.phase!=='preview'||!g.sequence.length)return -1;const l=ORBIT_LEVELS[g.cfg.level],t=elapsedPhase(g)-160,i=Math.floor(t/l.preview);return t>=0&&i>=0&&i<g.sequence.length&&t%l.preview<l.preview*.72?g.sequence[i]:-1}
export function orbitProgress(g){return g.phaseDuration>0?clamp(elapsedPhase(g)/g.phaseDuration,0,1):0}
export function orbitAccuracy(g){const n=g.hits+g.wrong+g.timeouts;return n?Math.round(100*g.hits/n):0}
function feedback(g,ok,text,points=0){g.feedback={ok,text,points};g.serial++}
function finish(g,reason){
 if(g.status==='done')return;
 g.status='done';g.phase='done';g.phaseLeft=0;
 const accuracy=orbitAccuracy(g),stars=g.hits===0?0:accuracy>=90&&g.bestStreak>=8?3:accuracy>=70&&g.hits>=4?2:1;
 g.result={reason,score:g.score,hits:g.hits,wrong:g.wrong,timeouts:g.timeouts,accuracy,bestStreak:g.bestStreak,averageMs:g.hits?Math.round(g.reactionSum/g.hits):null,perfects:g.perfects,bonusHits:g.bonusHits,rounds:g.completedRounds,stars,seconds:Math.ceil(g.elapsed/1000),day:g.day,rival:g.rival?{name:g.rival.name,score:g.rival.score,hits:g.rival.hits,misses:g.rival.misses,outcome:g.score>g.rival.score?'win':g.score===g.rival.score?'tie':'lose'}:null};
}
function wrong(g,text){g.wrong++;g.streak=0;feedback(g,false,text)}
function advance(g,ok,text,points=0){feedback(g,ok,text,points);timePhase(g,'feedback',ok?230:320)}
function timeout(g){g.timeouts++;g.streak=0;advance(g,false,g.type==='precision'?'¡Pasó la ventana!':'¡Se escapó!')}
function award(g,base,ms,perfect=false){
 g.hits++;g.streak++;g.bestStreak=Math.max(g.bestStreak,g.streak);
 g.reactionSum+=Math.round(Math.max(0,ms));if(perfect)g.perfects++;
 const p=base+Math.min(90,(g.streak-1)*6)+Math.max(0,Math.round((1-clamp(ms/g.phaseDuration,0,1))*45));g.score+=p;return p;
}
export function orbitTick(g,dt){
 if(!g||g.status!=='playing'||!Number.isFinite(dt)||dt<=0)return false;
 let remain=Math.min(dt,2000),changed=false,guard=0;
 while(remain>0&&g.status==='playing'&&guard++<16){
  let used=Math.min(remain,g.phaseLeft,g.phase==='countdown'?Infinity:g.time);
  if(used<0)used=0;g.phaseLeft=Math.max(0,g.phaseLeft-used);remain-=used;
  if(g.phase!=='countdown'){g.time=Math.max(0,g.time-used);g.elapsed+=used;tickNova(g,used);if(g.time<=0){finish(g,'time');changed=true;break}}
  if(g.phaseLeft>0)break;
  if(g.phase==='countdown'){nextRound(g);changed=true}
  else if(g.phase==='preview'){timePhase(g,'active',ORBIT_LEVELS[g.cfg.level].memory);g.target=g.sequence[0];changed=true}
  else if(g.phase==='active'){timeout(g);changed=true}
  else if(g.phase==='feedback'){nextRound(g);changed=true}
  else break;
 }
 return changed;
}
export function orbitHit(g,index){
 if(!g||g.status!=='playing'||g.phase!=='active'||!int(index,0,g.grid*g.grid-1))return {changed:false};
 if(g.selected.includes(index)||g.tried.includes(index))return {changed:false};
 const ms=elapsedPhase(g);
 if(index!==g.target){g.tried.push(index);wrong(g,g.type==='memory'?'Ese no era el siguiente.':'¡Ojo con los señuelos!');return {changed:true,ok:false,text:g.feedback.text}}
 if(g.type==='precision'){
  let p=orbitProgress(g),[a,b]=ORBIT_LEVELS[g.cfg.level].band;
  if(p<a){if(g.early)return {changed:false};g.early=true;wrong(g,'¡Aún no! Espera que llegue al verde.');return {changed:true,ok:false,text:g.feedback.text}}
  if(p>b){g.timeouts++;g.streak=0;advance(g,false,'Un poco tarde.');return {changed:true,ok:false,text:g.feedback.text}}
  const perfect=Math.abs(p-(a+b)/2)<(b-a)*.22,points=award(g,perfect?180:115,ms,perfect);g.completedRounds++;advance(g,true,perfect?'¡Pulso perfecto!':'¡Buen pulso!',points);return {changed:true,ok:true,complete:true,points};
 }
 if(g.type==='memory'){
  const points=award(g,105,ms);g.selected.push(index);g.tried=[];
  if(g.selected.length===g.sequence.length){g.completedRounds++;advance(g,true,'¡Secuencia completa!',points);return {changed:true,ok:true,complete:true,points}}
  g.target=g.sequence[g.selected.length];timePhase(g,'active',ORBIT_LEVELS[g.cfg.level].memory);feedback(g,true,'¡Bien! Sigue el orden.',points);return {changed:true,ok:true,points}
 }
 const points=award(g,g.bonus?175:g.type==='focus'?120:95,ms);if(g.bonus)g.bonusHits++;g.completedRounds++;
 advance(g,true,g.bonus?'¡Cristal de energía!':g.type==='focus'?'¡Excelente atención!':'¡Estrella atrapada!',points);return {changed:true,ok:true,complete:true,points};
}
export function orbitScope(value){return typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)?value.toLowerCase():'guest'}
export function orbitRecordKey(cfg,day=null){const c=orbitConfig(cfg);return orbitDailySeed(day)!==null?'daily:'+day:[c.mode,c.level,c.seconds,...(c.rival==='nova'?['nova']:[])].join(':')}
function safeRecord(r){return r&&int(r.score,0,1000000)&&int(r.hits,0,10000)&&int(r.accuracy,0,100)&&int(r.bestStreak,0,10000)&&int(r.plays,1,99999)&&int(r.stars,0,3)?{score:r.score,hits:r.hits,accuracy:r.accuracy,bestStreak:r.bestStreak,plays:r.plays,stars:r.stars}:null}
export function orbitRecords(raw){
 const out={};if(!raw||typeof raw!=='object')return out;
 // Enumerate the known fixed keys instead of trusting arbitrary persisted input.
 for(const mode of Object.keys(ORBIT_MODES))for(const level of Object.keys(ORBIT_LEVELS))for(const seconds of ORBIT_TIMES)for(const rival of ['solo','nova']){
  const k=orbitRecordKey({mode,level,seconds,rival}),r=safeRecord(raw[k]);if(r)out[k]=r
 }
 const daily=Object.keys(raw).filter(k=>k.startsWith('daily:')&&orbitDailySeed(k.slice(6))!==null&&safeRecord(raw[k])).sort().slice(-30);
 for(const k of daily)out[k]=safeRecord(raw[k]);return out
}
export function orbitSave(raw,g){
 const r=orbitRecords(raw);if(g?.status!=='done'||!g.result||g.result.hits===0)return r;
 const k=orbitRecordKey(g.cfg,g.day),prev=r[k],x=g.result,best=!prev||x.score>prev.score;
 r[k]={score:Math.max(prev?.score||0,x.score),hits:best?x.hits:prev.hits,accuracy:best?x.accuracy:prev.accuracy,bestStreak:Math.max(prev?.bestStreak||0,x.bestStreak),plays:Math.min(99999,(prev?.plays||0)+1),stars:Math.max(prev?.stars||0,x.stars)};
 return orbitRecords(r)
}
