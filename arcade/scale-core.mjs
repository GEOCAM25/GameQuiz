// Pulso workshop: physical mass equivalence, small integer arithmetic, and multi-piece assembly.
// Does not change Balanza mental v2's multiplayer protocol.
export const TYPES={
 equal:['Equilibra el peso','Busca una pesa equivalente.','equal'],
 missing:['Pesa perdida','Completa el peso del segundo platillo.','missing'],
 compare:['¿Qué lado pesa más?','Compara ambos lados sin mover pesas.','compare'],
 operations:['Máquina de números','Elige la operación que equivale al peso.','operations'],
 build:['Construye el equilibrio','Coloca varias pesas; hay más de una solución posible.','build'],
 market:['Mercado de gramos','Equilibra paquetes expresados en gramos.','market']
};
export const MODES={mixed:['Fábrica completa','Seis talleres de equilibrio.','logo'],...TYPES};
export const LEVELS={easy:['Aprendiz',8,25000],normal:['Constructor',12,18000],hard:['Ingeniero',16,14000]};
export const WORLDS={wood:'Taller de madera',market:'Mercado del puerto',orbit:'Estación de pesas'};
const own=(o,k,d)=>typeof k==='string'&&Object.hasOwn(o,k)?k:d;
export function conf(v){return {mode:own(MODES,v?.mode,'mixed'),level:own(LEVELS,v?.level,'easy'),world:own(WORLDS,v?.world,'wood'),school:v?.school===true}}
export const scopeFor=v=>typeof v==='string'&&v.length<=150?v:'guest';
export const sum=a=>a.reduce((n,v)=>n+v,0);
const rand=s=>{s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296};
const int=(s,a,b)=>a+Math.floor(rand(s)*(b-a+1));
function shuffle(s,a){a=[...a];for(let i=a.length-1;i>0;i--){const j=int(s,0,i);[a[i],a[j]]=[a[j],a[i]]}return a}
function split(s,n,k=2){k=Math.min(k,n);const a=[];let rest=n;for(let i=k;i>1;i--){const v=int(s,1,rest-i+1);a.push(v);rest-=v}a.push(rest);return shuffle(s,a)}
export function formatMass(n,unit='u'){return n+' '+unit}
function choiceTotals(s,total,count=4,step=1){const pool=Array.from({length:18},(_,i)=>total+(i-9)*step).filter(x=>x>0&&x!==total);return [total,...shuffle(s,pool).slice(0,count-1)]}
function operation(s,total,tier){const b=int(s,1,Math.min(total-1,5+tier*3)),factors=[];for(let i=2;i<=8;i++)if(total%i===0&&total/i>=2&&total/i<=10)factors.push([i,total/i]);if(tier===2&&factors.length&&rand(s)<.5){const [a,b]=factors[int(s,0,factors.length-1)];return {text:a+' × '+b,op:'multiply',parts:[a,b],mass:total}}if(tier>=1&&rand(s)<.45){const d=int(s,2,9);return {text:(total+d)+' − '+d,op:'subtract',parts:[total+d,d],mass:total}}return {text:(total-b)+' + '+b,op:'sum',parts:[total-b,b],mass:total}}
const count=tier=>tier===2?6:4;
function make(type,i){
 const tier=Math.floor(i/8),j=i%8,s={seed:(0x637ce123+(Object.keys(TYPES).indexOf(type)+1)*73319+i*7837)>>>0},n=count(tier),t=(tier===0?5:tier===1?12:24)+j*(tier+1),unit=type==='market'?'g':'u',scale=type==='market'?50:1;
 let left=split(s,t,tier===2?3:2),fixed=[],options=[],tokens=null,answer=null,why='',hint='',target=t;
 if(type==='equal'||type==='market'||type==='missing'){
  if(type==='missing'||type==='market')fixed=split(s,int(s,1,t-2),tier===2?2:1);const need=t-sum(fixed);
  if(type==='market'){left=left.map(x=>x*scale);fixed=fixed.map(x=>x*scale);target*=scale}
  options=choiceTotals(s,need,n).map(v=>({id:'w'+v,mass:v*scale,label:formatMass(v*scale,unit)}));answer='w'+need;
  why=left.map(x=>x+'').join(' + ')+' = '+formatMass(target,unit)+'. '+(fixed.length?'Ya hay '+formatMass(sum(fixed),unit)+' a la derecha; faltan '+formatMass(need*scale,unit)+'.':'Coloca '+formatMass(need*scale,unit)+' para que ambos lados pesen igual.');
  hint='Suma el platillo izquierdo.'+(fixed.length?' Descuenta lo que ya está en el derecho.':' Busca el mismo total.');
 }else if(type==='compare'){
  const diff=[-3,2,0,4,-2,0,3,-4][j]*(tier+1),right=t+diff;fixed=split(s,right,tier===2?3:2);options=[{id:'left',label:'Izquierda',side:'left'},{id:'same',label:'Igual',side:'same'},{id:'right',label:'Derecha',side:'right'}];answer=diff===0?'same':diff>0?'right':'left';why='Izquierda: '+formatMass(t)+'; derecha: '+formatMass(right)+'. '+(diff===0?'Pesan igual.':'El lado '+(diff>0?'derecho':'izquierdo')+' pesa '+formatMass(Math.abs(diff))+' más.');hint='Suma las pesas de cada lado y compara los totales.';
 }else if(type==='operations'){
  options=choiceTotals(s,t,n).map(v=>{const op=operation(s,Math.max(2,v),tier);return {id:'o'+v,label:op.text,mass:op.mass,op:op.op,parts:op.parts}});answer='o'+t;
  // Avoid the sole possible collision when an incorrect candidate of mass 1 is raised to 2.
  if(options.some((v,k)=>options.findIndex(x=>x.mass===v.mass)!==k)){const used=new Set();for(const o of options){if(used.has(o.mass)){let v=o.mass+1;while(options.some(x=>x.mass===v))v++;const op=operation(s,v,tier);Object.assign(o,{label:op.text,mass:v,op:op.op,parts:op.parts})}used.add(o.mass)}}
  const c=options.find(x=>x.id===answer);why='La operación '+c.label+' = '+formatMass(t)+'. Ambos lados quedan iguales.';hint='Resuelve una operación a la vez y compara el resultado con el platillo izquierdo.';
 }else{
  const correctParts=split(s,t,tier===0?2:3),max=t-1,extras=Array.from({length:6-correctParts.length},()=>int(s,1,Math.min(max,5+tier*5)));
  tokens=shuffle(s,[...correctParts,...extras]).map((mass,k)=>({id:k,mass,label:formatMass(mass)}));why='Cualquier conjunto de pesas que sume '+formatMass(t)+' equilibra la balanza.';hint='Prueba a sumar dos o tres pesas. Puedes retirarlas y cambiar tu combinación.';
 }
 return {id:type+(i+1),type,level:tier+1,left,fixed,unit,target,options,tokens,answer,why,hint}
}
export const BANK=Object.keys(TYPES).flatMap(type=>Array.from({length:24},(_,i)=>make(type,i)));
export function possibleSums(tokens){const sums=new Set([0]);for(const token of tokens)for(const n of [...sums])sums.add(n+token.mass);return sums}
export function deckFor(v,seed=1){const cfg=conf(v),s={seed:seed>>>0},n=LEVELS[cfg.level][1],max=Object.keys(LEVELS).indexOf(cfg.level)+1,types=cfg.mode==='mixed'?shuffle(s,Object.keys(TYPES)):[cfg.mode],groups={};for(const type of types){const pool=BANK.filter(c=>c.type===type);groups[type]=[...shuffle(s,pool.filter(c=>c.level<=max)),...shuffle(s,pool.filter(c=>c.level>max))]}const out=[];while(out.length<n){for(const t of types)if(out.length<n&&groups[t].length)out.push(groups[t].shift())}return shuffle(s,out).map(c=>({...c,choices:c.options.length?shuffle(s,c.options):null,tiles:c.tokens?shuffle(s,c.tokens.map(x=>({...x}))):null}))}
export function create(v,seed=1){const cfg=conf(v),cards=deckFor(cfg,seed);return {cfg,cards,index:0,stage:'countdown',time:3000,limit:LEVELS[cfg.level][2],elapsed:0,score:0,correct:0,mastered:0,streak:0,bestStreak:0,answered:false,hintUsed:false,hints:0,selection:[],feedback:null,missed:[],attempts:0,records:[],result:null}}
export const current=g=>g.cards[g.index];
export function selectedMasses(g){const c=current(g);return c?.tiles?g.selection.map(id=>c.tiles.find(t=>t.id===id)?.mass).filter(Number.isFinite):[]}
export function rightMasses(g){const c=current(g);if(!c)return [];if(c.type==='build')return [...c.fixed,...selectedMasses(g)];if(c.type==='compare')return c.fixed.slice();if(g.feedback?.selected?.mass!=null)return [...c.fixed,g.feedback.selected.mass];return c.fixed.slice()}
export function liveDifference(g){const c=current(g);return c?sum(rightMasses(g))-c.target:0}
export const tilt=d=>!Number.isFinite(d)||d===0?0:Math.sign(d)*Math.min(13,3+Math.log2(Math.abs(d)+1)*2.5);
function begin(g){g.stage='play';g.time=g.cfg.school?null:g.limit+(current(g).type==='build'?12000:0);g.feedback=null}
export function add(g,id){const c=current(g);if(g.stage!=='play'||c?.type!=='build'||!Number.isInteger(id)||g.selection.includes(id)||!c.tiles.some(t=>t.id===id))return false;g.selection.push(id);return true}
export function remove(g,id){if(g.stage!=='play'||current(g)?.type!=='build'||!g.selection.includes(id))return false;g.selection=g.selection.filter(x=>x!==id);return true}
export function undo(g){return g.selection.length?remove(g,g.selection.at(-1)):false}
export function clear(g){if(g.stage!=='play'||current(g)?.type!=='build'||!g.selection.length)return false;g.selection=[];return true}
export function hint(g){if(g.stage!=='play'||g.hintUsed)return false;g.hintUsed=true;g.hints++;return true}
function resolve(g,key,timeout=false){const c=current(g),sel=c.type==='build'?{mass:sum(selectedMasses(g)),label:selectedMasses(g).join(' + ')||'0'}:c.choices.find(t=>t.id===key)||null,diff=c.type==='compare'?sum(c.fixed)-c.target:sum(c.fixed)+(sel?.mass||0)-c.target,ok=!timeout&&(c.type==='build'?g.selection.length>0&&diff===0:key===c.answer),first=!g.answered;g.attempts++;g.answered=true;let points=0;if(ok){g.mastered++;if(first){g.correct++;g.streak++;g.bestStreak=Math.max(g.streak,g.bestStreak);points=100+10*Math.min(g.streak,5)-(g.hintUsed?30:0)}else points=g.cfg.school?35:0;g.score+=points}else{g.streak=0;if(!g.missed.includes(g.index))g.missed.push(g.index)}
 if(first)g.records.push({index:g.index,type:c.type,ok,timeout,diff,aided:g.hintUsed});
 const correct=c.type==='build'?formatMass(c.target,c.unit):c.choices.find(t=>t.id===c.answer)?.label;
 g.feedback={ok,first,timeout,points,answer:correct,selected:sel,why:c.why,aided:g.hintUsed,diff};g.stage='feedback';g.time=null;return true}
export function choose(g,key){return g.stage==='play'&&current(g).type!=='build'&&current(g).choices.some(x=>x.id===key)?resolve(g,key):false}
export function submit(g){return g.stage==='play'&&current(g).type==='build'&&g.selection.length>0?resolve(g,null):false}
export function next(g){if(g.stage!=='feedback')return false;if(g.cfg.school&&!g.feedback.ok){begin(g);return true}g.index++;if(g.index>=g.cards.length){g.stage='done';g.time=null;const accuracy=Math.round(g.correct/g.cards.length*100),by={};for(const t of Object.keys(TYPES)){const a=g.records.filter(r=>r.type===t);by[t]={n:a.length,ok:a.filter(r=>r.ok).length}}g.result={score:g.score,total:g.cards.length,correct:g.correct,mastered:g.mastered,accuracy,stars:accuracy>=90?3:accuracy>=65?2:accuracy>=40?1:0,bestStreak:g.bestStreak,hints:g.hints,attempts:g.attempts,missed:[...g.missed],elapsed:Math.round(g.elapsed/100)/10,by}}else{g.answered=g.hintUsed=false;g.selection=[];begin(g)}return true}
export function tick(g,dt){let x=Math.max(0,Number.isFinite(dt)?dt:0);if(g.stage==='countdown'){g.time-=Math.min(g.time,x);if(g.time===0)begin(g);return g}if(g.stage!=='play')return g;if(g.time===null){g.elapsed+=x;return g}const d=Math.min(g.time,x);g.elapsed+=d;g.time-=d;if(g.time===0)resolve(g,null,true);return g}
export const recordKey=v=>{const c=conf(v);return [c.mode,c.level,c.school?'school':'arcade'].join(':')};
export function day(d=new Date()){d=d instanceof Date&&Number.isFinite(d.getTime())?d:new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function validDay(k){if(typeof k!=='string'||!/^\d{4}-\d\d-\d\d$/.test(k))return false;const y=+k.slice(0,4),m=+k.slice(5,7),d=+k.slice(8);return y>=2000&&y<=2199&&m>=1&&m<=12&&d>=1&&d<=new Date(Date.UTC(y,m,0)).getUTCDate()}
export function seedFor(k){if(!validDay(k))return null;let h=2166136261;for(const c of 'balanza:'+k)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h}
export function daily(k=day()){if(!validDay(k))k=day();const s=seedFor(k),g=create({mode:'mixed',level:'normal',world:Object.keys(WORLDS)[s%3]},s);g.dailyKey=k;return g}
export function shared(q=''){try{const a=new URLSearchParams(q).getAll('retoBalanza');return a.length===1&&validDay(a[0])?a[0]:null}catch{return null}}
export function shareURL(origin,path,k){const u=new URL(path,origin);u.search='';if(validDay(k))u.searchParams.set('retoBalanza',k);u.hash='pulso/balance-quick';return u.href}
export function records(raw,isDaily=false){const out={};if(raw&&typeof raw==='object')for(const k of Object.keys(raw).filter(k=>isDaily?validDay(k):/^(mixed|equal|missing|compare|operations|build|market):(easy|normal|hard):(school|arcade)$/.test(k)).sort().slice(isDaily?-31:0)){const v=raw[k];if(v&&Number.isSafeInteger(v.score)&&v.score>=0&&v.score<=2400&&Number.isSafeInteger(v.correct)&&v.correct>=0&&v.correct<=16)out[k]={score:v.score,correct:v.correct,elapsed:Math.max(0,Math.min(99999,Number(v.elapsed)||0))}}return out}
export function save(raw,g,isDaily=false){const out=records(raw,isDaily),r=g.result,k=isDaily?g.dailyKey:recordKey(g.cfg);if(!r||!k)return out;const old=out[k],v={score:r.score,correct:r.correct,elapsed:r.elapsed};if(!old||v.score>old.score||v.score===old.score&&(v.correct>old.correct||v.correct===old.correct&&v.elapsed<old.elapsed))out[k]=v;return records(out,isDaily)}
export const legacyMode=m=>({mixed:'mixed',equal:'weights',missing:'unknown',operations:'operations'}[m]||null);
export function legacyBest(raw){return Number.isSafeInteger(+raw)?Math.max(0,Math.min(8,+raw)):0}
export const BADGES={balance:['Equilibrio perfecto','90% de precisión.','logo'],build:['Constructor de pesas','75% de aciertos en Construye.','build'],market:['Maestro del mercado','75% de aciertos en Mercado.','market'],compare:['Ojo de balanza','75% de aciertos en Comparar.','compare'],operations:['Máquina mental','75% de aciertos en Operaciones.','operations'],school:['Aprendiz constante','Completa todos los retos sin reloj.','missing'],expert:['Ingeniero experto','80% de precisión en Ingeniero.','logo']};
export function badgeStore(raw){return Array.isArray(raw)?Object.keys(BADGES).filter(k=>raw.includes(k)):[]}
export function earnedBadges(g){const r=g?.result;if(!r||g.stage!=='done')return [];const cfg=g.cfg,checks={balance:r.accuracy>=90,build:cfg.mode==='build'&&r.accuracy>=75,market:cfg.mode==='market'&&r.accuracy>=75,compare:cfg.mode==='compare'&&r.accuracy>=75,operations:cfg.mode==='operations'&&r.accuracy>=75,school:cfg.school&&r.mastered===r.total,expert:cfg.level==='hard'&&r.accuracy>=80};return Object.keys(BADGES).filter(k=>checks[k])}
export function mergeBadges(raw,g){return badgeStore([...badgeStore(raw),...earnedBadges(g)])}
