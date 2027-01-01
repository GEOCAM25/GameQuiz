export const LIGHTS=[
 ['luci','Luci','✨','#eaca48'],['dani','Dani','🪽','#37c8cd'],['mari','Mari','●','#ef6b8f'],['milo','Milo','☾','#a88bf6'],['bela','Bela','✿','#ffab53'],['beto','Beto','◆','#76d977'],['cric','Cric','♪','#77a7fd'],['luma','Luma','★','#ff7a66']
];
export const MODES={sequence:['En orden','Repite el orden exacto.','➜'],reverse:['Al revés','Repite desde la última luz hasta la primera.','↶'],pattern:['Constelación','Recuerda qué amigos brillaron, en cualquier orden.','✦'],missing:['¿Quién falta?','Mira el grupo y encuentra a quien desapareció.','?']};
export const LEVELS={easy:['Tranquilo',4,3,850,400,3],normal:['Normal',6,3,680,320,3],hard:['Experto',8,4,560,280,2]};
export const LENGTHS={quick:['Rápida',5],normal:['Normal',7],long:['Maratón',9]};
export const WORLDS={forest:'Bosque lucero',lake:'Lago lunar',stars:'Jardín estelar'};
const choose=(o,v,f)=>Object.hasOwn(o,v)?v:f;
export function lightConfig(o={}){return {mode:choose(MODES,o?.mode,'sequence'),level:choose(LEVELS,o?.level,'easy'),length:choose(LENGTHS,o?.length,'quick'),world:choose(WORLDS,o?.world,'forest'),school:o?.school===true}}
export const lightKey=c=>[c.mode,c.level,c.length,c.school?'school':'arcade'].join(':');
export const lightScope=s=>typeof s==='string'&&s.length<=150?s:'guest';
function rnd(g,n){g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0;return Math.floor(g.seed/4294967296*n)}
const pick=(g,x)=>x[rnd(g,x.length)];
function length(g){const group=g.cfg.mode==='pattern'||g.cfg.mode==='missing',base=LEVELS[g.cfg.level][2]-(group&&g.cfg.level==='easy'?1:0);return Math.min(group?g.count-1:12,base+g.round-1)}
function challenge(g){const n=length(g),distinct=g.cfg.mode==='pattern'||g.cfg.mode==='missing';let set=[];
 if(!distinct&&g.sequence?.length){set=g.sequence.slice(0,n)}
 while(set.length<n){const pool=Array.from({length:g.count},(_,i)=>i).filter(i=>distinct?!set.includes(i):i!==set.at(-1));set.push(pick(g,pool))}
 g.sequence=set;g.missing=g.cfg.mode==='missing'?pick(g,set):null;
}
function demo(g){g.phase='demo';g.elapsed=0;g.input=[];g.remaining=null;g.feedback=null}
export function createLights(config,seed=1){const cfg=lightConfig(config),level=LEVELS[cfg.level],g={cfg,seed:seed>>>0,count:level[1],round:1,rounds:LENGTHS[cfg.length][1],lives:cfg.school?null:level[5],score:0,correct:0,attempts:0,completed:0,streak:0,bestStreak:0,longest:0,replays:0,retry:0,phase:'countdown',remaining:3000,elapsed:0,input:[],sequence:[],missing:null,feedback:null,result:null};challenge(g);return g}
export function lightsTiming(g){const [, , ,on,off]=LEVELS[g.cfg.level],a=g.cfg.school?Math.max(950,on):on,b=g.cfg.school?Math.max(440,off):off,group=g.cfg.mode==='pattern'||g.cfg.mode==='missing';return {on:a,off:b,group,duration:group?Math.max(1800,g.sequence.length*650)+(b*2):(a+b)*g.sequence.length}}
export function lightDisplay(g){if(g.phase==='demo'){const t=lightsTiming(g);if(t.group)return g.elapsed<t.duration-t.off*2?g.sequence.slice():[];const i=Math.floor(g.elapsed/(t.on+t.off));return g.elapsed%(t.on+t.off)<t.on&&i<g.sequence.length?[g.sequence[i]]:[]}
 if(g.phase==='input'&&g.cfg.mode==='missing')return g.sequence.filter(i=>i!==g.missing);return []}
export const lightExpected=g=>g.cfg.mode==='reverse'?g.sequence.slice().reverse():g.cfg.mode==='missing'?[g.missing]:g.sequence.slice();
function finish(g){const won=g.completed===g.rounds;g.phase='done';g.remaining=null;g.result={won,score:g.score,completed:g.completed,rounds:g.rounds,accuracy:g.attempts?Math.round(g.correct/g.attempts*100):0,longest:g.longest,streak:g.bestStreak,replays:g.replays,stars:won?(g.retry===0&&g.replays===0?3:2):g.completed>=Math.ceil(g.rounds/2)?1:0}}
function fail(g,why){g.streak=0;g.retry++;if(g.lives!==null)g.lives--;g.feedback={ok:false,why,answer:lightExpected(g)};g.phase='feedback';g.remaining=null}
function pass(g){g.completed++;g.streak++;g.bestStreak=Math.max(g.streak,g.bestStreak);g.longest=Math.max(g.longest,g.sequence.length);const points=100+20*g.sequence.length+Math.min(5,g.streak)*10;g.score+=points;g.feedback={ok:true,points,answer:lightExpected(g)};g.phase='feedback';g.remaining=null}
// In the browser, a stalled frame must not hide a memory cue. Only the demonstration slows down.
export function lightFrameDelta(g,dt){const ms=Math.max(0,Number.isFinite(dt)?dt:0);return g?.phase==='demo'?Math.min(ms,100):g?.phase==='countdown'?Math.min(ms,g.remaining+100):ms}
export function lightsTick(g,dt){let ms=Math.max(0,Number.isFinite(dt)?dt:0);for(let i=0;i<5&&ms>0;i++){if(g.phase==='countdown'){const d=Math.min(ms,g.remaining);g.remaining-=d;ms-=d;if(g.remaining===0)demo(g)}
 else if(g.phase==='demo'){const t=lightsTiming(g),d=Math.min(ms,t.duration-g.elapsed);g.elapsed+=d;ms-=d;if(g.elapsed>=t.duration){g.phase='input';g.remaining=g.cfg.school?null:(8+g.sequence.length*2)*1000}}
 else if(g.phase==='input'&&g.remaining!==null){const d=Math.min(ms,g.remaining);g.remaining-=d;ms-=d;if(g.remaining===0)fail(g,'time')}
 else break}return g}
export function lightsAct(g,i){if(g.phase!=='input'||!Number.isInteger(i)||i<0||i>=g.count)return 'ignored';if(g.cfg.mode==='pattern'&&g.input.includes(i))return 'ignored';const exp=lightExpected(g),ok=g.cfg.mode==='pattern'?exp.includes(i):exp[g.input.length]===i;g.attempts++;if(!ok){fail(g,'wrong');return 'wrong'}g.correct++;g.input.push(i);if(g.input.length===exp.length){pass(g);return 'pass'}return 'correct'}
export function lightsNext(g){if(g.phase!=='feedback')return false;if(g.feedback.ok){if(g.completed>=g.rounds){finish(g);return true}g.round++;challenge(g)}else if(g.lives===0){finish(g);return true}demo(g);return true}
export function lightsReplay(g){if(g.phase!=='input'||(!g.cfg.school&&g.replays>=2))return false;g.replays++;demo(g);return true}
export function lightRecords(o={}){const r={};if(!o||typeof o!=='object')return r;for(const [k,v] of Object.entries(o)){if(!/^(sequence|reverse|pattern|missing):(easy|normal|hard):(quick|normal|long):(school|arcade)$/.test(k)||!v||!Number.isSafeInteger(v.score)||v.score<0||v.score>100000)continue;r[k]={score:v.score,completed:Math.max(0,Math.min(9,Number(v.completed)||0)),accuracy:Math.max(0,Math.min(100,Number(v.accuracy)||0))}}return r}
export function lightSave(o,g){const r=lightRecords(o);if(!g.result)return r;const k=lightKey(g.cfg),v=g.result;if(!r[k]||v.score>r[k].score||(v.score===r[k].score&&v.accuracy>r[k].accuracy))r[k]={score:v.score,completed:v.completed,accuracy:v.accuracy};return r}

export function lightDay(date=new Date()){const d=date instanceof Date&&Number.isFinite(date.getTime())?date:new Date();return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function lightValidDay(k){if(typeof k!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(k))return false;const y=+k.slice(0,4),m=+k.slice(5,7),d=+k.slice(8,10);if(y<2000||y>2199||m<1||m>12||d<1)return false;return d<=new Date(Date.UTC(y,m,0)).getUTCDate()}
export function lightDaySeed(k){if(!lightValidDay(k))return null;let h=2166136261;for(const c of 'lights:'+k)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h}
export function createDailyLights(k=lightDay()){if(!lightValidDay(k))k=lightDay();const seed=lightDaySeed(k),mode=Object.keys(MODES)[seed%4],world=Object.keys(WORLDS)[(seed>>>8)%3],g=createLights({mode,world,level:'normal',length:'quick'},seed);g.dailyKey=k;return g}
export function lightSharedDay(search=''){try{const values=new URLSearchParams(search).getAll('retoLuces');return values.length===1&&lightValidDay(values[0])?values[0]:null}catch{return null}}
export function lightShareLink(origin,pathname,key){const url=new URL(pathname,origin);url.search='';if(lightValidDay(key))url.searchParams.set('retoLuces',key);url.hash='pulso/fireflies';return url.href}
export function lightDailyRecords(raw){const out={};if(raw&&typeof raw==='object')for(const k of Object.keys(raw).filter(lightValidDay).sort().slice(-31)){const v=raw[k];if(!v||!Number.isSafeInteger(v.score)||v.score<0||v.score>100000)continue;out[k]={score:v.score,completed:Math.trunc(Math.max(0,Math.min(5,Number(v.completed)||0))),accuracy:Math.trunc(Math.max(0,Math.min(100,Number(v.accuracy)||0)))}}return out}
export function lightDailySave(raw,g){const r=lightDailyRecords(raw),k=g?.dailyKey,v=g?.result;if(!v||!lightValidDay(k))return r;if(!r[k]||v.score>r[k].score||(v.score===r[k].score&&v.accuracy>r[k].accuracy))r[k]={score:v.score,completed:v.completed,accuracy:v.accuracy};return lightDailyRecords(r)}
