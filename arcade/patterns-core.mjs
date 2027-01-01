// Original, deterministic logic puzzles. Each puzzle supplies its intended rule family.
export const TYPES={
 repeat:['Islas de figuras','Reconoce el bloque que vuelve a aparecer.','repeat'],
 turn:['Giros espaciales','Sigue las flechas que giran.','turn'],
 quantity:['Cristales en fila','Cuenta objetos y descubre el salto.','quantity'],
 step:['Escalera numérica','Suma o resta siempre la misma cantidad.','step'],
 alternate:['Dos movimientos','Alterna dos saltos numéricos.','alternate'],
 missing:['Pieza perdida','Reconstruye la casilla que falta en medio.','missing']
};
export const MODES={mixed:['Viaje completo','Seis tipos de pruebas en el taller.','logo'],...TYPES};
export const LEVELS={easy:['Explorador',8,25000],normal:['Constructor',12,20000],hard:['Inventor',16,16000]};
export const WORLDS={factory:'Taller de Prisma',garden:'Jardín geométrico',space:'Estación de órbita'};
export const SHAPES=['circle','cube','triangle','star','heart','diamond'];
const NAMES={circle:'Círculo azul',cube:'Cubo naranja',triangle:'Triángulo verde',star:'Estrella amarilla',heart:'Corazón rosa',diamond:'Rombo violeta',up:'Arriba',right:'Derecha',down:'Abajo',left:'Izquierda'};
export const DIRS=['up','right','down','left'];
const pick=(o,k,d)=>typeof k==='string'&&Object.hasOwn(o,k)?k:d;
export const cfgFor=v=>({mode:pick(MODES,v?.mode,'mixed'),level:pick(LEVELS,v?.level,'easy'),world:pick(WORLDS,v?.world,'factory'),school:v?.school===true});
export const scopeFor=v=>typeof v==='string'&&v.length<=150?v:'guest';
export const token=(kind,value)=>({kind,value,label:kind==='shape'||kind==='arrow'?NAMES[value]:kind==='count'?value+' cristal'+(value===1?'':'es'):String(value)});
export function tokenKey(t){return t.kind+':'+t.value}
const rand=s=>{s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296};
export function shuffle(s,a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i)),signed=n=>(n>=0?'+':'−')+Math.abs(n);
const stepLabel=d=>d>0?'suma '+d:'resta '+Math.abs(d);
function numericOptions(value,step=1){const opts=[value];for(const v of [value+step,value-step,value+1,value-1,value+2,value-2,value+5])if(v>=0&&!opts.includes(v)&&opts.length<4)opts.push(v);return opts}
const mk=(type,i,row,blank,kind,options,hint,why,rule)=>{const answer=token(kind,row[blank]),full=row.map(v=>token(kind,v));return {id:type+(i+1),type,level:1+Math.floor(i/8),row:full,blank,answer,options:options.map(v=>token(kind,v)),hint,why,rule}};
function puzzle(type,i){
 const tier=Math.floor(i/8),j=i%8;
 if(type==='repeat'){
  const a=SHAPES[(j+tier)%6],b=SHAPES[(j+tier+1+(j>=6?1:0))%6],c=SHAPES[(j+tier+3)%6];
  const unit=tier===0?[a,b]:tier===1?(j%2?[a,b,b]:[a,a,b]):[a,b,c],n=unit.length*2,blank=n+(tier===2?j%3:0);
  const row=range(blank+1,k=>unit[k%unit.length]);return mk(type,i,row,blank,'shape',[row[blank],...SHAPES.filter(x=>x!==row[blank]).slice(0,3)],'Lee el bloque de '+unit.length+' figuras de izquierda a derecha.','Se repite: '+unit.map(x=>NAMES[x]).join(' → ')+'. Después sigue '+NAMES[row[blank]]+'.',{unit});
 }
 if(type==='turn'){
  const start=j%4,delta=j<4?1:-1,step=tier===0?delta:tier===1?2:(j%2?1:-1),n=5+(tier===2||tier===1&&j>=4?1:0),blank=tier===2?2+Math.floor(j/4):n-1;
  const row=range(n,k=>DIRS[(start+step*k+40)%4]),turn=step===2?'media vuelta':step===1?'un cuarto de vuelta a la derecha':'un cuarto de vuelta a la izquierda';
  return mk(type,i,row,blank,'arrow',[row[blank],...DIRS.filter(x=>x!==row[blank])],'Compara dos flechas vecinas: ¿cuánto gira cada una?','Cada flecha gira '+turn+'. Por eso falta la flecha '+NAMES[row[blank]].toLowerCase()+'.',{start,step});
 }
 if(type==='quantity'){
  const d=tier===0?(j%2?1:-1):tier===1?(j%2?2:-2):(j%2?1:-1),start=d>0?1+Math.floor(j/2):6+Math.floor(j/2);
  const n=tier===1?(d>0&&start===4?3:4):5,row=range(n,k=>start+k*d),blank=tier===2?1+j%3:n-1,ans=row[blank];
  return mk(type,i,row,blank,'count',numericOptions(ans,Math.abs(d)).map(v=>v<=9?v:0).filter((v,k,a)=>a.indexOf(v)===k).concat(range(10,k=>k).filter(v=>!numericOptions(ans,Math.abs(d)).map(w=>w<=9?w:0).includes(v))).slice(0,4),'Cuenta primero cada grupo, después compara las cantidades.','Se '+stepLabel(d)+' cristal'+(Math.abs(d)===1?'':'es')+' en cada paso. Falta un grupo de '+ans+'.',{start,d});
 }
 if(type==='step'||type==='missing'){
  const d=(1+j%4+tier*2)*(j<4?1:-1),start=d>0?j+2:(Math.abs(d)*5+j+4),n=6,blank=type==='missing'?1+j%4:n-1,row=range(n,k=>start+k*d),ans=row[blank];
  return mk(type,i,row,blank,'number',numericOptions(ans,Math.abs(d)),'Resta un número del siguiente para encontrar el salto.','Cada paso '+stepLabel(d)+'. El número de la casilla es '+ans+'.',{start,d});
 }
 const da=1+tier+(j%3),db=da+1+(j%2),start=j+1,n=7,blank=tier===2?2+j%4:n-1,row=[start];for(let k=1;k<n;k++)row.push(row[k-1]+(k%2?da:db));const ans=row[blank];
 return mk(type,i,row,blank,'number',numericOptions(ans,da),'Busca dos saltos que se repitan uno después del otro.','Los saltos se alternan: '+signed(da)+', '+signed(db)+'. La casilla correcta es '+ans+'.',{start,da,db});
}
export const BANK=Object.keys(TYPES).flatMap(t=>range(24,i=>puzzle(t,i)));
export function deckFor(v,seed=1){const cfg=cfgFor(v),s={seed:seed>>>0},n=LEVELS[cfg.level][1],max=Object.keys(LEVELS).indexOf(cfg.level)+1,types=cfg.mode==='mixed'?shuffle(s,Object.keys(TYPES)):[cfg.mode],groups={};for(const type of types){const pool=BANK.filter(c=>c.type===type);groups[type]=[...shuffle(s,pool.filter(c=>c.level<=max)),...shuffle(s,pool.filter(c=>c.level>max))]}const out=[];while(out.length<n){for(const t of types)if(out.length<n&&groups[t].length)out.push(groups[t].shift())}return shuffle(s,out).map(c=>({...c,choices:shuffle(s,c.options)}))}
export function create(v,seed=1){const cfg=cfgFor(v),cards=deckFor(cfg,seed);return {cfg,cards,index:0,stage:'countdown',time:3000,limit:LEVELS[cfg.level][2],elapsed:0,score:0,correct:0,mastered:0,streak:0,bestStreak:0,answered:false,hintUsed:false,hints:0,feedback:null,missed:[],attempts:0,result:null}}
export const current=g=>g.cards[g.index];
const begin=g=>{g.stage='play';g.time=g.cfg.school?null:g.limit;g.feedback=null};
export function hint(g){if(g.stage!=='play'||g.hintUsed)return false;g.hintUsed=true;g.hints++;return true}
function answer(g,key,timeout=false){const c=current(g),ok=!timeout&&key===tokenKey(c.answer),first=!g.answered;g.attempts++;g.answered=true;let points=0;if(ok){g.mastered++;if(first){g.correct++;g.streak++;g.bestStreak=Math.max(g.streak,g.bestStreak);points=100+10*Math.min(g.streak,5)-(g.hintUsed?30:0)}else points=g.cfg.school?35:0;g.score+=points}else{g.streak=0;if(!g.missed.includes(c.id))g.missed.push(c.id)}g.feedback={ok,first,timeout,points,answer:c.answer,why:c.why,selected:c.choices.find(x=>tokenKey(x)===key)||null,aided:g.hintUsed};g.stage='feedback';g.time=null;return true}
export function choose(g,key){const c=current(g);return g.stage==='play'&&c.choices.some(x=>tokenKey(x)===key)?answer(g,key):false}
export function next(g){if(g.stage!=='feedback')return false;if(g.cfg.school&&!g.feedback.ok){begin(g);return true}g.index++;if(g.index>=g.cards.length){g.stage='done';g.time=null;const accuracy=Math.round(g.correct/g.cards.length*100);g.result={score:g.score,total:g.cards.length,correct:g.correct,mastered:g.mastered,accuracy,stars:accuracy>=90?3:accuracy>=65?2:accuracy>=40?1:0,bestStreak:g.bestStreak,hints:g.hints,attempts:g.attempts,missed:[...g.missed],elapsed:Math.round(g.elapsed/100)/10}}else{g.answered=g.hintUsed=false;begin(g)}return true}
export function tick(g,dt){let x=Math.max(0,Number.isFinite(dt)?dt:0);if(g.stage==='countdown'){g.time-=Math.min(g.time,x);if(g.time===0)begin(g);return g}if(g.stage!=='play')return g;if(g.time===null){g.elapsed+=x;return g}const d=Math.min(g.time,x);g.elapsed+=d;g.time-=d;if(g.time===0)answer(g,null,true);return g}
export const recordKey=v=>{const c=cfgFor(v);return [c.mode,c.level,c.school?'school':'arcade'].join(':')};
export function day(d=new Date()){d=d instanceof Date&&Number.isFinite(d.getTime())?d:new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function validDay(k){if(typeof k!=='string'||!/^\d{4}-\d\d-\d\d$/.test(k))return false;const y=+k.slice(0,4),m=+k.slice(5,7),d=+k.slice(8);return y>=2000&&y<=2199&&m>=1&&m<=12&&d>=1&&d<=new Date(Date.UTC(y,m,0)).getUTCDate()}
export function seedFor(k){if(!validDay(k))return null;let h=2166136261;for(const c of 'patrones:'+k)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h}
export function daily(k=day()){if(!validDay(k))k=day();const s=seedFor(k),g=create({mode:'mixed',level:'normal',world:Object.keys(WORLDS)[s%3]},s);g.dailyKey=k;return g}
export function shared(q=''){try{const a=new URLSearchParams(q).getAll('retoPatrones');return a.length===1&&validDay(a[0])?a[0]:null}catch{return null}}
export function shareURL(origin,path,k){const u=new URL(path,origin);u.search='';if(validDay(k))u.searchParams.set('retoPatrones',k);u.hash='pulso/sequence';return u.href}
export function records(raw,isDaily=false){const out={};if(raw&&typeof raw==='object')for(const k of Object.keys(raw).filter(k=>isDaily?validDay(k):/^(mixed|repeat|turn|quantity|step|alternate|missing):(easy|normal|hard):(school|arcade)$/.test(k)).sort().slice(isDaily?-31:0)){const v=raw[k];if(v&&Number.isSafeInteger(v.score)&&v.score>=0&&v.score<=2400&&Number.isSafeInteger(v.correct)&&v.correct>=0&&v.correct<=16)out[k]={score:v.score,correct:v.correct,elapsed:Math.max(0,Math.min(99999,Number(v.elapsed)||0))}}return out}
export function save(raw,g,isDaily=false){const out=records(raw,isDaily),r=g.result,k=isDaily?g.dailyKey:recordKey(g.cfg);if(!r||!k)return out;const old=out[k],v={score:r.score,correct:r.correct,elapsed:r.elapsed};if(!old||v.score>old.score||v.score===old.score&&(v.correct>old.correct||v.correct===old.correct&&v.elapsed<old.elapsed))out[k]=v;return records(out,isDaily)}
