import {LUPA_WORDS,LUPA_CATEGORIES,LUPA_AGENTS} from './lupa-data.mjs';
export const LUPA_MODES={mixed:['Patrulla mixta','Tres tipos de caso en una misma misión','🔍'],detective:['Detective','Encuentra la pista intrusa','🕵'],undercover:['Encubierto','Completa la coartada y deduce la clave','🕶'],decode:['Código secreto','Descifra la palabra con tres pistas','🔑']};
export const LUPA_LEVELS={easy:['Aprendiz',5,28000],normal:['Agente',7,23000],hard:['Experto',9,18000]};
export const LUPA_WORLDS={office:'Oficina de Lupa',museum:'Museo nocturno',station:'Estación secreta'};
const valid=(o,k,f)=>typeof k==='string'&&Object.hasOwn(o,k)?k:f;
export function lupaConfig(v={}){return {mode:valid(LUPA_MODES,v?.mode,'mixed'),level:valid(LUPA_LEVELS,v?.level,'easy'),world:valid(LUPA_WORLDS,v?.world,'office'),category:v?.category==='all'?'all':valid(LUPA_CATEGORIES,v?.category,'all'),school:v?.school===true}}
const rand=s=>{s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296};
function shuffle(s,a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const select=(s,a)=>a[Math.floor(rand(s)*a.length)];
const related=(a,b)=>a.category===b.category;
const overlapping=new Set(['l26:l31','l31:l26']); // train and metro are related categories; use a clearer contrasting clue
export function lupaBuildCase(word,role,level,s){
 const pool=LUPA_WORDS.filter(x=>x.id!==word.id),same=pool.filter(x=>related(x,word)&&!overlapping.has(word.id+':'+x.id)),different=pool.filter(x=>!related(x,word)),foreign=select(s,level==='easy'?different:same),good=shuffle(s,word.clues),agents=shuffle(s,LUPA_AGENTS);
 const suspect=Math.floor(rand(s)*4),decoy=foreign.clues[0],seats=agents.map((p,i)=>({...p,clue:role==='detective'?(i===suspect?decoy:good[i<suspect?i:i-1]):good[i%3]}));
 const wordChoices=shuffle(s,[word,...shuffle(s,level==='easy'?[...same,...different.slice(0,6)]:same).slice(0,3)]).map(w=>({id:w.id,label:w.word}));
 const clueChoices=shuffle(s,[{id:'right',label:good[3]},...shuffle(s,same).slice(0,3).map(w=>({id:w.id,label:w.clues[0]}))]);
 return {id:word.id,word,role,foreign,good,agents,seats,suspect,wordChoices,clueChoices}
}
export function lupaDeck(config,seed=1){const c=lupaConfig(config),s={seed:seed>>>0},n=LUPA_LEVELS[c.level][1],bank=c.category==='all'?LUPA_WORDS:LUPA_WORDS.filter(w=>w.category===c.category),roles=shuffle(s,['detective','undercover','decode']),selected=shuffle(s,bank),out=[];

 for(let i=0;i<n;i++)out.push(lupaBuildCase(selected[i],c.mode==='mixed'?roles[i%3]:c.mode,c.level,s));return out}
export function lupaCreate(config,seed=1){const cfg=lupaConfig(config),cases=lupaDeck(cfg,seed);return {cfg,cases,seed:seed>>>0,index:0,stage:'countdown',time:3000,limit:LUPA_LEVELS[cfg.level][2],elapsed:0,score:0,correct:0,steps:0,totalSteps:cases.reduce((n,c)=>n+(c.role==='undercover'?2:1),0),solved:0,streak:0,bestStreak:0,caseOK:true,hintsUsed:0,caseHint:false,hintStep:false,evidence:null,excluded:null,feedback:null,history:[],result:null}}
export const lupaCurrent=g=>g.cases[g.index];
export function lupaOptions(g){const c=lupaCurrent(g);if(!c)return [];if(g.stage==='detective')return c.seats.map((p,i)=>({id:String(i),label:p.name}));if(g.stage==='clue')return c.clueChoices;if(g.stage==='word')return c.wordChoices;return []}
function firstStage(c){return c.role==='detective'?'detective':c.role==='undercover'?'clue':'word'}
function begin(g,stage){g.stage=stage;g.time=g.cfg.school?null:g.limit;g.feedback=null;g.hintStep=false;g.evidence=null;g.excluded=null}
function finish(g){if(g.result)return;g.stage='done';g.time=null;const accuracy=Math.round(g.correct/g.totalSteps*100);g.result={score:g.score,solved:g.solved,correct:g.correct,totalSteps:g.totalSteps,total:g.cases.length,accuracy,stars:accuracy>=90?3:accuracy>=65?2:accuracy>=40?1:0,bestStreak:g.bestStreak,hintsUsed:g.hintsUsed,elapsed:Math.round(g.elapsed/100)/10,history:[...g.history]}}
export function lupaChoose(g,id,timeout=false){if(!['detective','clue','word'].includes(g.stage)||(!timeout&&(id===g.excluded||!lupaOptions(g).some(x=>x.id===id))))return false;
 const c=lupaCurrent(g),stage=g.stage,correct=stage==='detective'?String(c.suspect):stage==='clue'?'right':c.word.id,ok=id===correct,choice=lupaOptions(g).find(x=>x.id===id)?.label||'Sin respuesta';
 const right=lupaOptions(g).find(x=>x.id===correct)?.label||'',explain=stage==='detective'?c.seats[c.suspect].name+' presentó «'+c.seats[c.suspect].clue+'»: pertenece a la ficha '+c.foreign.word+'. Las otras pistas describen '+c.word.word+'.':stage==='clue'?'La pista «'+c.good[3]+'» pertenece a la misma ficha que las tres pistas de los agentes.':c.word.word+' encaja con estas pistas: '+c.good.slice(0,3).join(' · ')+'.';
 g.steps++;let points=0;if(ok){g.correct++;g.streak++;g.bestStreak=Math.max(g.streak,g.bestStreak);points=100+Math.min(g.streak,5)*10-(g.hintStep?30:0);g.score+=points}else{g.streak=0;g.caseOK=false}
 g.feedback={stage,ok,timeout:!!timeout,choice,right,explain,points,aided:g.hintStep};
 g.history.push({caseId:c.id,role:c.role,stage,word:c.word.word,...g.feedback});g.stage='feedback';g.time=null;return true
}
// A single magnifier action per case: interrogate an agent, cross out a distractor, or retrieve a fourth clue.
// The question stays active. A correct answer on the aided step deducts 30 points, never below zero.
export function lupaInspect(g,target=null){if(g.caseHint||!['detective','clue','word'].includes(g.stage))return false;const c=lupaCurrent(g);if(g.stage==='detective'){if(typeof target!=='string'||!/^[0-3]$/.test(target))return false;const i=Number(target),p=c.seats[i];g.evidence={title:'Pregunta extra a '+p.name,text:i===c.suspect?c.foreign.clues[1]:c.good[3]}}else if(g.stage==='word'){g.evidence={title:'Pista adicional',text:c.good[3]}}else{const opt=c.clueChoices.find(x=>x.id!=='right');g.excluded=opt.id;g.evidence={title:'Una pista descartada',text:'«'+opt.label+'» no pertenece al expediente.'}}g.caseHint=g.hintStep=true;g.hintsUsed++;return true}
export function lupaContinue(g){if(g.stage!=='feedback')return false;const c=lupaCurrent(g);if(g.feedback.stage==='clue'){begin(g,'word');return true}if(g.caseOK)g.solved++;g.index++;g.caseOK=true;g.caseHint=false;if(g.index>=g.cases.length)finish(g);else begin(g,firstStage(lupaCurrent(g)));return true}
export function lupaTick(g,dt){let t=Math.max(0,Number.isFinite(dt)?dt:0);if(g.stage==='countdown'){const d=Math.min(g.time,t);g.time-=d;if(g.time===0)begin(g,firstStage(lupaCurrent(g)));return g}
 if(!['detective','clue','word'].includes(g.stage))return g;if(g.time===null){g.elapsed+=t;return g}const d=Math.min(g.time,t);g.elapsed+=d;g.time-=d;if(g.time===0)lupaChoose(g,null,true);return g}
export const lupaKey=v=>{const c=lupaConfig(v);return [c.mode,c.level,c.category,c.school?'school':'arcade'].join(':')};
export const lupaScope=v=>typeof v==='string'&&v.length<=150?v:'guest';
export function lupaDay(d=new Date()){d=d instanceof Date&&Number.isFinite(d.getTime())?d:new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function lupaValidDay(k){if(typeof k!=='string'||!/^\d{4}-\d\d-\d\d$/.test(k))return false;const y=+k.slice(0,4),m=+k.slice(5,7),d=+k.slice(8);return y>=2000&&y<=2199&&m>=1&&m<=12&&d>=1&&d<=new Date(Date.UTC(y,m,0)).getUTCDate()}
export function lupaSeed(k){if(!lupaValidDay(k))return null;let h=2166136261;for(const c of 'lupa:'+k)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h}
export function lupaDaily(k=lupaDay()){if(!lupaValidDay(k))k=lupaDay();const s=lupaSeed(k),g=lupaCreate({mode:'mixed',level:'normal',world:Object.keys(LUPA_WORLDS)[s%3]},s);g.dailyKey=k;return g}
export function lupaShared(q=''){try{const a=new URLSearchParams(q).getAll('retoLupa');return a.length===1&&lupaValidDay(a[0])?a[0]:null}catch{return null}}
export function lupaShare(origin,path,k){const u=new URL(path,origin);u.search='';if(lupaValidDay(k))u.searchParams.set('retoLupa',k);u.hash='pulso/impostor-quick';return u.href}
export function lupaRecords(raw,daily=false){const out={};if(raw&&typeof raw==='object')for(const k of Object.keys(raw).filter(k=>daily?lupaValidDay(k):/^(mixed|detective|undercover|decode):(easy|normal|hard):(all|animales|comida|espacio|viajes|casa|naturaleza):(school|arcade)$/.test(k)).sort().slice(daily?-31:0)){let v=raw[k];if(v&&Number.isSafeInteger(v.score)&&v.score>=0&&v.score<=2700&&Number.isSafeInteger(v.correct)&&v.correct>=0&&v.correct<=18)out[k]={score:v.score,correct:v.correct,elapsed:Math.max(0,Math.min(99999,Number(v.elapsed)||0))}}return out}
export function lupaSave(raw,g,daily=false){const out=lupaRecords(raw,daily),r=g.result,k=daily?g.dailyKey:lupaKey(g.cfg);if(!r||!k)return out;const old=out[k],v={score:r.score,correct:r.correct,elapsed:r.elapsed};if(!old||v.score>old.score||v.score===old.score&&(v.correct>old.correct||v.correct===old.correct&&v.elapsed<old.elapsed))out[k]=v;return lupaRecords(out,daily)}
