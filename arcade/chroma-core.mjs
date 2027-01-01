// Pulso's attention laboratory. Distinct from the existing online Stroop v2 protocol.
export const FAMILIES={
 color:{label:'Color',visual:'TINTA',description:'Identifica la tinta o lee la palabra.',icon:'color',palette:[['green','Verde','#176d40'],['blue','Azul','#215cc7'],['red','Rojo','#be2444'],['purple','Morado','#7938a5'],['orange','Naranjo','#a84700'],['teal','Turquesa','#006f86']]},
 shape:{label:'Figuras',visual:'FIGURA',description:'Mira la silueta o lee el nombre.',icon:'shape',palette:[['circle','Círculo'],['square','Cuadrado'],['triangle','Triángulo'],['diamond','Rombo'],['star','Estrella'],['hexagon','Hexágono']]},
 direction:{label:'Direcciones',visual:'FLECHA',description:'Sigue la flecha, no la palabra que la contradice.',icon:'direction',palette:[['up','Arriba'],['right','Derecha'],['down','Abajo'],['left','Izquierda'],['upRight','Arriba derecha'],['downLeft','Abajo izquierda']]},
 quantity:{label:'Cantidades',visual:'PUNTOS',description:'Cuenta los puntos o lee el número.',icon:'quantity',palette:[['one','1'],['two','2'],['three','3'],['four','4'],['five','5'],['six','6']]}
};
export const MODES={
 mixed:['Laboratorio mixto','Combina las cuatro familias de atención.','logo'],
 color:['Color o palabra',FAMILIES.color.description,'color'],
 shape:['Figuras o nombres',FAMILIES.shape.description,'shape'],
 direction:['Flechas o palabras',FAMILIES.direction.description,'direction'],
 quantity:['Puntos o número',FAMILIES.quantity.description,'quantity'],
 accessible:['Sin colores','Figuras, flechas y cantidades; no hace falta distinguir colores.','accessible']
};
export const RULES={switch:'Consigna cambiante',visual:'Solo mirar',word:'Solo leer'};
export const LEVELS={easy:['Calma',8,24000,4,.25],normal:['Ágil',12,15000,4,.125],hard:['Turbo',16,10000,6,.0625]};
export const WORLDS={lab:'Laboratorio Chroma',lagoon:'Laguna luminosa',stage:'Estudio de Prisma'};
const own=(o,k,d)=>typeof k==='string'&&Object.hasOwn(o,k)?k:d;
export function conf(v){return {mode:own(MODES,v?.mode,'mixed'),rule:own(RULES,v?.rule,'switch'),level:own(LEVELS,v?.level,'easy'),world:own(WORLDS,v?.world,'lab'),school:v?.school===true}}
export const scopeFor=v=>typeof v==='string'&&v.length<=150?v:'guest';
const rand=s=>{s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296};
function shuffle(s,a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function maxRun(a){let n=0,last=null,m=0;for(const v of a){n=v===last?n+1:1;m=Math.max(m,n);last=v}return m}
export function rulePlan(s,n,rule){if(rule!=='switch')return Array(n).fill(rule);const a=Array.from({length:n},(_,i)=>i<n/2?'visual':'word');for(let i=0;i<48;i++){const p=shuffle(s,a);if(maxRun(p)<=3)return p}return Array.from({length:n},(_,i)=>i%2?'word':'visual')}
const familyPlan=(s,n,mode)=>{const families=mode==='mixed'?Object.keys(FAMILIES):mode==='accessible'?['shape','direction','quantity']:[mode],out=[];while(out.length<n){let b=shuffle(s,families);if(b.length>1&&b[0]===out.at(-1))b.push(b.shift());out.push(...b.slice(0,n-out.length))}return out};
export function optionsFor(family,level){const n=LEVELS[level][3];return FAMILIES[family].palette.slice(0,n).map(([id,label,hex])=>({id,label,hex:hex||null}))}
function balancedRules(s,families,setting){if(setting!=='switch')return rulePlan(s,families.length,setting);for(let i=0;i<512;i++){const r=rulePlan(s,families.length,setting);if([...new Set(families)].every(f=>{const q=r.filter((_,j)=>families[j]===f),a=q.filter(x=>x==='visual').length;return Math.abs(a-(q.length-a))<=1}))return r}return rulePlan(s,families.length,setting)}
export function questionBank(family,level){const p=optionsFor(family,level);return ['visual','word'].flatMap(rule=>p.flatMap(word=>p.map(visual=>({family,rule,word,visual,answer:rule==='word'?word.id:visual.id,congruent:word.id===visual.id,id:[family,rule,word.id,visual.id].join(':')}))))}
export function buildDeck(v,seed=1){
 const cfg=conf(v),s={seed:seed>>>0},[name,n,time,count,ratio]=LEVELS[cfg.level],families=familyPlan(s,n,cfg.mode),rules=balancedRules(s,families,cfg.rule),congruents=shuffle(s,Array.from({length:n},(_,i)=>i<Math.round(n*ratio)));let used=new Set(),lastAnswer='',answerRun=0,lastPos=-1,posRun=0,previous=null,deck=[];
 for(let i=0;i<n;i++){
  const family=families[i],rule=rules[i],want=congruents[i],pool=questionBank(family,cfg.level).filter(c=>c.rule===rule&&c.congruent===want),eligible=pool.filter(c=>(!previous||previous.family!==family||previous.word.id!==c.word.id||previous.visual.id!==c.visual.id)&&!(answerRun>=2&&c.answer===lastAnswer)),fresh=eligible.filter(c=>!used.has(c.id)),candidate=(fresh.length?fresh:eligible.length?eligible:pool)[Math.floor(rand(s)*(fresh.length||eligible.length||pool.length))],choices=shuffle(s,optionsFor(family,cfg.level));let pos=choices.findIndex(x=>x.id===candidate.answer);
  if(posRun>=2&&pos===lastPos){let j=(pos+1+Math.floor(rand(s)*(choices.length-1)))%choices.length;[choices[pos],choices[j]]=[choices[j],choices[pos]];pos=j}
  posRun=pos===lastPos?posRun+1:1;lastPos=pos;answerRun=candidate.answer===lastAnswer?answerRun+1:1;lastAnswer=candidate.answer;used.add(candidate.id);previous=candidate;
  const visual=FAMILIES[family].visual,wordName=family==='quantity'?'el número':'la palabra',visualName={color:'la tinta',shape:'la figura',direction:'la flecha',quantity:'los puntos'}[family],correct=choices[pos].label;
  const why=family==='quantity'?'El número escrito era '+candidate.word.label+' y había '+candidate.visual.label+(candidate.visual.label==='1'?' punto.':' puntos.'):family==='color'?'La palabra decía «'+candidate.word.label+'» y la tinta era '+candidate.visual.label.toLowerCase()+'.':'La palabra decía «'+candidate.word.label+'» y '+visualName+' indicaba '+candidate.visual.label.toLowerCase()+'.';
  deck.push({...candidate,choices,switched:i>0&&(rules[i]!==rules[i-1]||family!==families[i-1]),cue:rule==='word'?(family==='quantity'?'NÚMERO':'PALABRA'):visual,prompt:rule==='word'?'Lee '+wordName+'.':family==='quantity'?'Cuenta los puntos.':'Mira '+visualName+'.',hint:rule==='word'?'Ignora lo que ves y lee el texto aislado.':'Ignora la palabra y observa la pista visual.',why:why+' La consigna pedía '+(rule==='word'?'leer '+wordName:'observar '+visualName)+': '+correct+'.'})
 }
 return deck;
}
export function create(v,seed=1){const cfg=conf(v),cards=buildDeck(cfg,seed);return {cfg,cards,index:0,stage:'countdown',time:3000,limit:LEVELS[cfg.level][2],elapsed:0,cardElapsed:0,score:0,correct:0,mastered:0,streak:0,bestStreak:0,answered:false,hintUsed:false,hints:0,feedback:null,missed:[],attempts:0,records:[],result:null}}
export const current=g=>g.cards[g.index];
const begin=g=>{g.stage='play';g.time=g.cfg.school?null:g.limit;g.cardElapsed=0;g.feedback=null};
export function hint(g){if(g.stage!=='play'||g.hintUsed)return false;g.hintUsed=true;g.hints++;return true}
function resolve(g,key,timeout=false){const c=current(g),ok=!timeout&&key===c.answer,first=!g.answered,elapsed=Math.round(g.cardElapsed);g.attempts++;g.answered=true;let points=0;if(ok){g.mastered++;if(first){g.correct++;g.streak++;g.bestStreak=Math.max(g.streak,g.bestStreak);points=100+10*Math.min(g.streak,5)-(g.hintUsed?30:0)}else points=g.cfg.school?35:0;g.score+=points}else{g.streak=0;if(!g.missed.includes(g.index))g.missed.push(g.index)}
 if(first){const distractor=!ok&&!timeout&&!c.congruent&&key===(c.rule==='word'?c.visual.id:c.word.id);g.records.push({index:g.index,family:c.family,rule:c.rule,switched:c.switched,congruent:c.congruent,ok,timeout,distractor,elapsed,aided:g.hintUsed})}
 g.feedback={ok,first,timeout,points,answer:c.choices.find(x=>x.id===c.answer),selected:c.choices.find(x=>x.id===key)||null,why:c.why,aided:g.hintUsed};g.stage='feedback';g.time=null;return true}
export function choose(g,key){return g.stage==='play'&&current(g).choices.some(x=>x.id===key)?resolve(g,key):false}
export function median(a){a=a.filter(x=>Number.isFinite(x)&&x>=0).sort((x,y)=>x-y);return !a.length?null:a.length%2?a[(a.length-1)/2]:Math.round((a[a.length/2-1]+a[a.length/2])/2)}
function summary(g){const total=g.cards.length,accuracy=Math.round(g.correct/total*100),by={};for(const k of ['visual','word','switch']){const r=g.records.filter(x=>k==='switch'?x.switched:x.rule===k);by[k]={n:r.length,ok:r.filter(x=>x.ok).length}}return {score:g.score,total,correct:g.correct,mastered:g.mastered,accuracy,stars:accuracy>=90?3:accuracy>=65?2:accuracy>=40?1:0,bestStreak:g.bestStreak,hints:g.hints,attempts:g.attempts,missed:[...g.missed],elapsed:Math.round(g.elapsed/100)/10,median:median(g.records.filter(x=>x.ok).map(x=>x.elapsed)),distractors:g.records.filter(x=>x.distractor).length,by}}
export function next(g){if(g.stage!=='feedback')return false;if(g.cfg.school&&!g.feedback.ok){begin(g);return true}g.index++;if(g.index>=g.cards.length){g.stage='done';g.time=null;g.result=summary(g)}else{g.answered=g.hintUsed=false;begin(g)}return true}
export function tick(g,dt){let x=Math.max(0,Number.isFinite(dt)?dt:0);if(g.stage==='countdown'){g.time-=Math.min(g.time,x);if(g.time===0)begin(g);return g}if(g.stage!=='play')return g;if(g.time===null){g.elapsed+=x;g.cardElapsed+=x;return g}const d=Math.min(g.time,x);g.elapsed+=d;g.cardElapsed+=d;g.time-=d;if(g.time===0)resolve(g,null,true);return g}
export const recordKey=v=>{const c=conf(v);return [c.mode,c.rule,c.level,c.school?'school':'arcade'].join(':')};
export function day(d=new Date()){d=d instanceof Date&&Number.isFinite(d.getTime())?d:new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function validDay(k){if(typeof k!=='string'||!/^\d{4}-\d\d-\d\d$/.test(k))return false;const y=+k.slice(0,4),m=+k.slice(5,7),d=+k.slice(8);return y>=2000&&y<=2199&&m>=1&&m<=12&&d>=1&&d<=new Date(Date.UTC(y,m,0)).getUTCDate()}
export function seedFor(k){if(!validDay(k))return null;let h=2166136261;for(const c of 'chroma:'+k)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h}
export function daily(k=day()){if(!validDay(k))k=day();const s=seedFor(k),g=create({mode:'mixed',rule:'switch',level:'normal',world:Object.keys(WORLDS)[s%3]},s);g.dailyKey=k;return g}
export function shared(q=''){try{const a=new URLSearchParams(q).getAll('retoChroma');return a.length===1&&validDay(a[0])?a[0]:null}catch{return null}}
export function shareURL(origin,path,k){const u=new URL(path,origin);u.search='';if(validDay(k))u.searchParams.set('retoChroma',k);u.hash='pulso/stroop';return u.href}
export function records(raw,isDaily=false){const out={};if(raw&&typeof raw==='object')for(const k of Object.keys(raw).filter(k=>isDaily?validDay(k):/^(mixed|color|shape|direction|quantity|accessible):(switch|visual|word):(easy|normal|hard):(school|arcade)$/.test(k)).sort().slice(isDaily?-31:0)){const v=raw[k];if(v&&Number.isSafeInteger(v.score)&&v.score>=0&&v.score<=2400&&Number.isSafeInteger(v.correct)&&v.correct>=0&&v.correct<=16)out[k]={score:v.score,correct:v.correct,elapsed:Math.max(0,Math.min(99999,Number(v.elapsed)||0))}}return out}
export function save(raw,g,isDaily=false){const out=records(raw,isDaily),r=g.result,k=isDaily?g.dailyKey:recordKey(g.cfg);if(!r||!k)return out;const old=out[k],v={score:r.score,correct:r.correct,elapsed:r.elapsed};if(!old||v.score>old.score||v.score===old.score&&(v.correct>old.correct||v.correct===old.correct&&v.elapsed<old.elapsed))out[k]=v;return records(out,isDaily)}
export function legacyBest(raw,old,mode,level){const score=x=>Number.isSafeInteger(+x)&&+x>=0?Math.min(8,+x):0;return ['color','shape'].includes(mode)?Math.max(score(raw),mode==='color'&&level==='normal'?score(old):0):0}
// Local, profile-separated milestones for completed Pulso sessions only.
export const BADGES={
 precision:['Mente brillante','90% de precisión al primer intento.','logo'],
 tint:['Ojo de tinta','Cuatro aciertos de tinta en una partida.','color'],
 reading:['Lectura clara','Cuatro aciertos leyendo la consigna.','accessible'],
 shapes:['Maestro de figuras','75% o más en el reto de figuras.','shape'],
 accessible:['Sin colores','75% o más en el modo Sin colores.','accessible'],
 switcher:['Cambio maestro','Seis aciertos después de un cambio.','direction'],
 turbo:['Estrella turbo','80% o más en dificultad Turbo.','logo'],
 learning:['Aprendiz constante','Completa todos los retos sin reloj.','quantity']
};
export function badgeStore(raw){return Array.isArray(raw)?Object.keys(BADGES).filter(k=>raw.includes(k)):[]}
export function earnedBadges(g){const r=g?.result;if(!r||g.stage!=='done'||!g.cfg||!Array.isArray(g.records))return [];const c=g.cfg,tint=g.records.filter(x=>x.family==='color'&&x.rule==='visual'&&x.ok).length,checks={precision:r.accuracy>=90,tint:tint>=4,reading:r.by.word.ok>=4,shapes:c.mode==='shape'&&r.accuracy>=75,accessible:c.mode==='accessible'&&r.accuracy>=75,switcher:r.by.switch.ok>=6,turbo:c.level==='hard'&&r.accuracy>=80,learning:c.school&&r.mastered===r.total};return Object.keys(BADGES).filter(k=>checks[k])}
export function mergeBadges(raw,g){return badgeStore([...badgeStore(raw),...earnedBadges(g)])}
