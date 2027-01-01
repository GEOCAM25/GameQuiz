import {TRIVIA_DIDACTIC} from './trivia-didactic.mjs';
import {TRIVIA_VISUAL_BANK} from './trivia-visual-bank.mjs';
import {TRIVIA_ARENA_EXTRA,ARENA_VISUAL_BANK} from './trivia-arena-bank.mjs';
import {triviaFactFingerprint,triviaHash,triviaRandom} from './trivia-modern.mjs';
import {relevantTriviaVisual} from './trivia-images.mjs';
export const TOPICS={naturaleza:['Naturaleza','nature'],ciencia:['Ciencia','science'],geografia:['Mundo','world'],lenguaje:['Lenguaje','words'],matematicas:['Matemáticas','math'],chile:['Chile','chile'],visual:['Detective visual','visual']};
export const PACKS={mixed:['Gran concurso',Object.keys(TOPICS)],...Object.fromEntries(Object.entries(TOPICS).map(([k,v])=>[k,[v[0],[k]]]))};
export const LEVELS={easy:['Explorador',8,25000],normal:['Estrella',12,18000],hard:['Campeón',16,13000]};
export const WORLDS={studio:'Estudio dorado',neon:'Arena neón',adventure:'Expedición'};
const own=(o,k,d)=>typeof k==='string'&&Object.hasOwn(o,k)?k:d;
export const config=v=>({pack:own(PACKS,v?.pack,'mixed'),level:own(LEVELS,v?.level,'easy'),world:own(WORLDS,v?.world,'studio'),school:v?.school===true,photos:v?.photos!==false});
export const scopeFor=v=>typeof v==='string'&&v.length&&v.length<=150?v:'guest';
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const tier=k=>Object.keys(LEVELS).indexOf(k);
const shuffle=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function bank(){const seen=new Map();for(const q of [...TRIVIA_ARENA_EXTRA,...TRIVIA_DIDACTIC,...TRIVIA_VISUAL_BANK,...ARENA_VISUAL_BANK]){
 if(!q?.q||!q.explanation||!Array.isArray(q.o)||q.o.length!==4||new Set(q.o.map(norm)).size!==4||!q.o[q.c])continue;const fact=triviaFactFingerprint(q),key=triviaHash(fact),topic=q.origin==='visual'?'visual':own(TOPICS,q.topic,'ciencia');if(seen.has(key))continue;
 seen.set(key,{...q,key,fact,topic,level:own(LEVELS,q.level,'normal')});
}return [...seen.values()]}
export const BANK=bank();
export const cleanRecent=v=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'&&/^[a-z0-9]{1,8}$/.test(x)))].slice(-600):[];
export function mergeRecent(...gs){const s=new Set();for(const g of gs)for(const x of cleanRecent(g)){s.delete(x);s.add(x)}return [...s].slice(-600)}
export function deckFor(v,seed=1,history=[],countOverride=null){const cfg=config(v),r=triviaRandom(seed>>>0),max=tier(cfg.level),rec=new Map(cleanRecent(history).map((x,i)=>[x,i])),types=PACKS[cfg.pack][1],count=countOverride||LEVELS[cfg.level][1],groups={};
 for(const topic of types){let qs=BANK.filter(q=>q.topic===topic),fresh=qs.filter(q=>!rec.has(q.key)),old=qs.filter(q=>rec.has(q.key)).sort((a,b)=>rec.get(a.key)-rec.get(b.key));const prefer=cfg.level==='easy'?['easy','normal','hard']:cfg.level==='normal'?['normal','easy','hard']:['hard','normal','easy'];let f=[];for(const t of prefer)f.push(...shuffle(fresh.filter(q=>q.level===t),r));groups[topic]=[...f,...old]}
 let deck=[],prev=null,pos=-1,posRun=0;
 while(deck.length<count){let available=types.filter(t=>groups[t].length),unseen=available.filter(t=>!rec.has(groups[t][0].key));let order=shuffle(unseen.length?unseen:available,r);if(!order.length)break;if(order.length>1&&order[0]===prev)[order[0],order[1]]=[order[1],order[0]];
 for(const topic of order){if(deck.length===count)break;let pool=groups[topic],q=pool.shift();if(!q)continue;prev=topic;const orderRng=triviaRandom((seed^parseInt(q.key,36)^Math.imul(deck.length+1,2654435761))>>>0);let ids=shuffle([0,1,2,3],orderRng),a=ids.indexOf(q.c);
 if(posRun>=2&&a===pos){let j=(a+1+Math.floor(orderRng()*3))%4;[ids[a],ids[j]]=[ids[j],ids[a]];a=j}posRun=a===pos?posRun+1:1;pos=a;
 let image=null;if(topic==='visual')image={src:q.img,alt:q.imgAlt,credit:'Ilustración original GameQuiz'};else if(cfg.photos){const v=relevantTriviaVisual('learn',q,seed+deck.length);if(v)image={src:v.src,alt:v.alt,credit:v.credit,source:v.source,license:v.license,licenseUrl:v.licenseUrl}}
 deck.push({key:q.key,topic,level:q.level,prompt:q.q,options:ids.map(i=>q.o[i]),answer:a,explanation:q.explanation,image,visual:topic==='visual',fresh:!rec.has(q.key),gold:(deck.length+1)%4===0});
 }}return deck;
}
export function create(v,seed=1,history=[],n=null){const cfg=config(v),deck=deckFor(cfg,seed,history,n);return {cfg,deck,seed:seed>>>0,index:0,stage:'countdown',remaining:3000,limit:LEVELS[cfg.level][2],elapsed:0,score:0,correct:0,mastered:0,streak:0,bestStreak:0,records:[],answered:false,attempts:0,hintUsed:false,hints:0,halfLeft:true,timeLeft:true,removed:[],halfUsed:false,timeUsed:false,feedback:null,result:null}}
export const current=g=>g.deck[g.index];
function begin(g){g.stage='play';g.remaining=g.cfg.school?null:g.limit;g.feedback=null}
export function half(g){const c=current(g);if(g.stage!=='play'||!g.halfLeft||g.removed.length)return false;let others=shuffle([0,1,2,3].filter(i=>i!==c.answer),triviaRandom(g.seed^Math.imul(g.index+1,19547)));g.removed=others.slice(0,2);g.halfLeft=false;g.halfUsed=true;return true}
export function extraTime(g){if(g.stage!=='play'||!g.timeLeft||g.remaining===null)return false;g.remaining+=10000;g.timeLeft=false;g.timeUsed=true;return true}
export function hintText(g){const word=current(g)?.options[current(g)?.answer]||'';const n=Number(word.replace(',','.'));if(/^[-+]?\d+(?:[.,]\d+)?$/.test(word)&&Number.isFinite(n)){if(Number.isInteger(n))return 'El número es '+(n%2===0?'par.':'impar.');return 'El número está entre '+Math.floor(n)+' y '+Math.ceil(n)+'.'}
 const w=word.trim();return 'La respuesta comienza con «'+[...w][0]+'».';
}
export function hint(g){if(g.stage!=='play'||g.hintUsed)return false;g.hintUsed=true;g.hints++;return true}
function resolve(g,pick,timeout=false){const c=current(g),first=!g.answered,ok=!timeout&&pick===c.answer;g.answered=true;g.attempts++;let points=0;
 if(ok){g.mastered++;if(first){g.correct++;g.streak++;g.bestStreak=Math.max(g.streak,g.bestStreak);points=Math.max(20,(100+10*Math.min(g.streak,5))*(c.gold?2:1)-(g.hintUsed?30:0)-(g.halfUsed?30:0)-(g.timeUsed?20:0));}else points=35;g.score+=points}else g.streak=0;
 if(first)g.records.push({key:c.key,topic:c.topic,ok,pick,answer:c.answer,timeout,gold:c.gold,fresh:c.fresh,aided:g.hintUsed||g.halfUsed||g.timeUsed});
 g.feedback={ok,first,points,pick,timeout};g.stage='feedback';g.remaining=null;return true}
export function choose(g,k){return g.stage==='play'&&Number.isInteger(k)&&k>=0&&k<4&&!g.removed.includes(k)?resolve(g,k):false}
export function next(g){if(g.stage!=='feedback')return false;if(g.cfg.school&&!g.feedback.ok){g.removed=[];begin(g);return true}g.index++;if(g.index>=g.deck.length){g.stage='done';const by={};for(const k of Object.keys(TOPICS)){const a=g.records.filter(x=>x.topic===k);by[k]={total:a.length,hits:a.filter(x=>x.ok).length}}
 const accuracy=Math.round(g.correct/g.deck.length*100);g.result={score:g.score,total:g.deck.length,correct:g.correct,mastered:g.mastered,accuracy,stars:accuracy>=90?3:accuracy>=65?2:accuracy>=40?1:0,bestStreak:g.bestStreak,hints:g.hints,attempts:g.attempts,fresh:g.records.filter(x=>x.fresh).length,gold:g.records.filter(x=>x.gold&&x.ok).length,by,elapsed:Math.round(g.elapsed/100)/10};return true}
 g.answered=g.hintUsed=g.halfUsed=g.timeUsed=false;g.removed=[];g.stage='countdown';g.remaining=650;g.feedback=null;return true}
export function tick(g,dt){const n=Number.isFinite(dt)?Math.max(0,dt):0;if(g.stage!=='countdown'&&g.stage!=='play')return false;if(g.stage==='play')g.elapsed+=g.remaining===null?n:Math.min(n,g.remaining);if(g.remaining===null)return false;g.remaining=Math.max(0,g.remaining-n);if(g.remaining>0)return false;if(g.stage==='countdown')begin(g);else resolve(g,null,true);return true}
export const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export function validDay(k){if(typeof k!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(k))return false;const [y,m,d]=k.split('-').map(Number);if(y<2000||y>2199)return false;const x=new Date(y,m-1,d);return x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===d}
export function daily(k=day()){if(!validDay(k))return null;let g=create({pack:'mixed',level:'hard',world:'studio',photos:true},k.split('-').reduce((a,b)=>a*100+Number(b),0),[],14);g.dailyKey=k;return g}
export const recordKey=v=>{const c=config(v);return c.pack+':'+c.level+':'+(c.school?'school':'arcade')};
export function records(raw,isDaily=false){let out={};if(raw&&typeof raw==='object')for(const k of Object.keys(raw).filter(k=>isDaily?validDay(k):/^(mixed|naturaleza|ciencia|geografia|lenguaje|matematicas|chile|visual):(easy|normal|hard):(school|arcade)$/.test(k)).sort()){let v=raw[k];if(v&&Number.isSafeInteger(v.score)&&v.score>=0&&v.score<=3600&&Number.isSafeInteger(v.correct)&&v.correct>=0&&v.correct<=16)out[k]={score:v.score,correct:v.correct,elapsed:Math.max(0,Math.min(99999,Number(v.elapsed)||0))}}return isDaily?Object.fromEntries(Object.entries(out).slice(-31)):out}
export function save(raw,g,isDaily=false){const out=records(raw,isDaily),r=g.result,k=isDaily?g.dailyKey:recordKey(g.cfg);if(!r||!k)return out;let v={score:r.score,correct:r.correct,elapsed:r.elapsed},old=out[k];if(!old||v.score>old.score||v.score===old.score&&(v.correct>old.correct||v.correct===old.correct&&v.elapsed<old.elapsed))out[k]=v;return records(out,isDaily)}
export const BADGES={star:['Estrella del saber','90% de precisión','science'],combo:['Racha de oro','Seis aciertos seguidos','math'],gold:['Boleto dorado','Dos preguntas doradas correctas','world'],nature:['Explorador verde','Completa Naturaleza con 75%','nature'],chile:['Orgullo de Chile','Completa Chile con 75%','chile'],visual:['Ojo experto','Completa Detective visual con 75%','visual'],school:['Aprendiz constante','Todas las preguntas aprendidas en Escuela','words'],daily:['Concurso diario','Completa las 14 preguntas diarias','science'],fresh:['Curiosidad infinita','Diez preguntas nuevas correctas','world']};
export const badgeStore=v=>Array.isArray(v)?Object.keys(BADGES).filter(k=>v.includes(k)):[];
export function earnedBadges(g){const r=g?.result;if(!r)return [];let p=g.cfg.pack;const checks={star:r.accuracy>=90,combo:r.bestStreak>=6,gold:r.gold>=2,nature:p==='naturaleza'&&r.accuracy>=75,chile:p==='chile'&&r.accuracy>=75,visual:p==='visual'&&r.accuracy>=75,school:g.cfg.school&&r.mastered===r.total,daily:!!g.dailyKey&&r.mastered===r.total,fresh:g.records.filter(x=>x.fresh&&x.ok).length>=10};return Object.keys(BADGES).filter(k=>checks[k])}
export const shareDay=s=>{const x=new URLSearchParams(s).get('triviaArena');return validDay(x)?x:null};
export const shareURL=(origin,path,k)=>origin+path+(validDay(k)?'?triviaArena='+k:'')+'#pulso/trivia';
