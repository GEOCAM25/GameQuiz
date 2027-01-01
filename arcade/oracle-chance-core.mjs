// Science-fair probability activities. No stakes, prizes, forecasts or money.
export const oracleTokens=[
 {name:'Sol',mark:'☀',shape:'Sol',color:'#f4bc29',asset:'sun'},
 {name:'Luna',mark:'☾',shape:'Luna',color:'#9b91f5',asset:'moon'},
 {name:'Estrella',mark:'★',shape:'Estrella',color:'#f37d91',asset:'star'},
 {name:'Planeta',mark:'●',shape:'Planeta',color:'#38b4ce',asset:'planet'}
]
export const oracleLabs=[
 {name:'Observatorio',icon:'🔭',scene:0,brief:'Compara fichas celestes y experimenta con el azar.'},
 {name:'Jardín lunar',icon:'🌙',scene:1,brief:'Explora fracciones y eventos posibles con el equipo de ciencia.'},
 {name:'Taller de cometas',icon:'🪁',scene:2,brief:'Cuenta resultados y ajusta dos bolsas de fichas.'},
 {name:'Festival estelar',icon:'✨',scene:0,brief:'Pon a prueba todas las habilidades del laboratorio.'}
]
const int=(a,max)=>Number.isInteger(a)&&a>=0&&a<=max
function validDay(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d}
export function oracleRandom(seed){if(!int(seed,0xffffffff))throw RangeError('invalid seed');let x=seed>>>0;return n=>{if(!Number.isSafeInteger(n)||n<=0||n>0x100000000)throw RangeError('invalid range');const limit=Math.floor(0x100000000/n)*n;let y;do{x=(x+0x9e3779b9)>>>0;y=Math.imul(x^(x>>>16),0x21f0aaad);y=Math.imul(y^(y>>>15),0x735a2d97);y=(y^(y>>>15))>>>0}while(y>=limit);return y%n}}
const shuffle=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
export function oracleDailySeed(day){let h=2166136261;for(const c of 'oraculo-ciencia-v1:'+day)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h}
export const oracleDailyLab=day=>oracleDailySeed(day)%oracleLabs.length
export const oracleTotal=counts=>counts.reduce((s,n)=>s+n,0)
const validCounts=counts=>Array.isArray(counts)&&counts.length===4&&Array.from(counts).every(n=>int(n,32))&&oracleTotal(counts)>0
export function oracleDraw(counts,r){if(!validCounts(counts)||typeof r!=='function')return -1;let n=r(oracleTotal(counts));if(!int(n,oracleTotal(counts)-1))return -1;for(let i=0;i<counts.length;i++){if(n<counts[i])return i;n-=counts[i]}return -1}
export function oracleSample(counts,r,n=10){if(!int(n,32)||!validCounts(counts)||typeof r!=='function')return [];const values=Array.from({length:n},()=>oracleDraw(counts,r));return values.includes(-1)?[]:values}
export function oracleDiceSample(seed,n){if(!int(seed,0xffffffff)||!int(n,60))return [];const r=oracleRandom(seed);return Array.from({length:n},()=>1+r(6))}
export const oracleClass=(counts,target)=>!validCounts(counts)||!int(target,3)?null:counts[target]===0?'Imposible':counts[target]===oracleTotal(counts)?'Seguro':'Posible'
const describe=i=>oracleTokens[i].name.toLowerCase()
function options(labels,correct,r){const order=shuffle(labels.map((label,i)=>({label,i})),r);return {options:order.map(x=>x.label),correct:order.findIndex(x=>x.i===correct)}}
export function oracleTasks(lab,seed){
 if(!int(lab,3)||!int(seed,0xffffffff))return []
 const r=oracleRandom((seed^Math.imul(lab+1,0x9e3779b9))>>>0),ids=shuffle([0,1,2,3],r)
 const counts=[0,0,0,0],max=4+r(4),mid=2+r(max-2),low=1+r(mid-1)
 counts[ids[0]]=max;counts[ids[1]]=mid;counts[ids[2]]=low
 const fraction=[0,0,0,0],fi=shuffle(ids,r);fraction[fi[0]]=1+r(4);fraction[fi[1]]=2+r(4);fraction[fi[2]]=1+r(4)
 const ftarget=fi[r(3)],total=oracleTotal(fraction),fnum=fraction[ftarget],wrong=shuffle(Array.from({length:total+1},(_,i)=>i).filter(n=>n!==fnum),r).slice(0,2)
 const sampleCounts=[0,0,0,0],si=shuffle(ids,r);sampleCounts[si[0]]=2+r(4);sampleCounts[si[1]]=2+r(4);sampleCounts[si[2]]=1+r(3)
 const starget=si[r(3)],sample=oracleSample(sampleCounts,r,10),observed=sample.filter(x=>x===starget).length,expected=10*sampleCounts[starget]/oracleTotal(sampleCounts)
 const certain=[0,0,0,0],ci=shuffle(ids,r),certainty=r(3),ctarget=ci[0]
 if(certainty===0)certain[ci[1]]=2+r(5)
 else if(certainty===1)certain[ctarget]=3+r(5)
 else{certain[ctarget]=1+r(4);certain[ci[1]]=1+r(4)}
 const bi=shuffle(ids,r),base=2+r(4),gap=1+r(4),balanced=[0,0,0,0];balanced[bi[0]]=base;balanced[bi[1]]=base+gap
 return [
  {kind:'most',title:'Más probable',prompt:'Saca una ficha al azar. ¿Qué figura es más probable?',counts,...options(ids.slice(0,3).map(i=>oracleTokens[i].name),0,r),target:ids[0],lesson:'Hay '+max+' fichas de '+describe(ids[0])+', más que de las otras figuras. Más fichas del mismo tipo significa mayor probabilidad.',hint:'Busca el grupo con más fichas.'},
  {kind:'fraction',title:'Fracciones del azar',prompt:'¿Qué fracción representa sacar '+describe(ftarget)+'? Usa fichas favorables / fichas totales, sin simplificar.',counts:fraction,target:ftarget,...options([fnum,...wrong].map(n=>n+'/'+total),0,r),lesson:'Hay '+fnum+(fnum===1?' ficha de ':' fichas de ')+describe(ftarget)+' de '+total+' en total: '+fnum+'/'+total+'. El numerador cuenta las favorables y el denominador todas.',hint:'Cuenta las fichas de '+describe(ftarget)+' y luego cuenta todas.'},
  {kind:'experiment',title:'Experimento de 10 fichas',prompt:'Extrae diez fichas, devolviendo cada una a la bolsa. Luego indica cuántas veces salió '+describe(starget)+'.',counts:sampleCounts,target:starget,sample,correct:observed,expected,lesson:'Salió '+describe(starget)+' '+observed+(observed===1?' vez':' veces')+' de 10. El promedio esperado era '+expected.toFixed(1).replace('.',',')+'; el azar puede dar un resultado distinto.',hint:'Cada ficha que sale vuelve a la bolsa. Cuenta sólo las apariciones en el registro.'},
  {kind:'certainty',title:'¿Seguro o imposible?',prompt:'¿Qué pasaría al extraer '+describe(ctarget)+'? Elige seguro, posible sin certeza o imposible.',counts:certain,target:ctarget,...options(['Imposible','Seguro','Posible'],certainty,r),lesson:certainty===0?'No hay fichas de ese tipo: el evento es imposible.':certainty===1?'Todas las fichas son de ese tipo: el evento es seguro.':'Hay fichas de ese tipo y de otros: el evento es posible, pero no seguro.',hint:'Revisa si ninguna, todas o algunas fichas coinciden con la figura.'},
  {kind:'balance',title:'Equilibra la bolsa',prompt:'Agrega fichas de '+describe(bi[0])+' hasta que ambas figuras tengan la misma cantidad.',counts:balanced,target:bi[0],other:bi[1],correct:gap,max:6,lesson:base+' + '+gap+' = '+(base+gap)+'. Cuando hay la misma cantidad de ambas figuras, sus probabilidades son iguales.',hint:'Compara los dos grupos y calcula cuánto le falta al menor.'}
 ]
}
export function validOracleAnswer(task,a){if(!task)return false;if(task.kind==='experiment')return int(a,10);if(task.kind==='balance')return int(a,task.max);return int(a,task.options.length-1)}
export const oracleCorrect=(t,a)=>validOracleAnswer(t,a)&&a===t.correct
export function normalizeOracleStats(v){
 if(!v||v.rules!==1||!['reto','diario'].includes(v.mode)||!int(v.lab,3)||!int(v.seed,0xffffffff)||!Array.isArray(v.answers)||v.answers.length!==5)return null
 if(v.mode==='diario'&&(!validDay(v.day)||v.seed!==oracleDailySeed(v.day)||v.lab!==oracleDailyLab(v.day)))return null
 const tasks=oracleTasks(v.lab,v.seed),answers=[];let correct=0,points=0,streak=0,best=0,hints=0,fractions=0,experiments=0,balanced=0,certainty=0
 for(let i=0;i<5;i++){const t=tasks[i],a=v.answers[i];if(!a||typeof a.hint!=='boolean'||!validOracleAnswer(t,a.answer))return null;answers.push({answer:a.answer,hint:a.hint});hints+=Number(a.hint);if(oracleCorrect(t,a.answer)){correct++;streak++;best=Math.max(streak,best);points+=120+20*(streak-1)-(a.hint?40:0);fractions+=Number(t.kind==='fraction');experiments+=Number(t.kind==='experiment');balanced+=Number(t.kind==='balance');certainty+=Number(t.kind==='certainty')}else streak=0}
 return {rules:1,mode:v.mode,lab:v.lab,seed:v.seed,...(v.mode==='diario'?{day:v.day}:{}),answers,correct,points,best,hints,fractions,experiments,balanced,certainty,medals:correct===5?3:correct>=3?2:correct>=1?1:0}
}
export function oracleProgressFields(v){const s=normalizeOracleStats(v);return s?{kind:'solo',score:s.points,total:5,correct:s.correct,streak:s.best,completed:true,final:true,win:s.correct===5,accuracy:true,oracleChanceStats:s}:null}
export function oracleProgressRow(v,id,date){const f=oracleProgressFields(v);if(!f||!/^oracle:[\w-]{8,96}$/.test(id)||!Number.isFinite(date)||f.oracleChanceStats.mode==='reto'&&id.startsWith('oracle:daily-'))return null;return {mode:'luck',id:f.oracleChanceStats.mode==='diario'?'oracle:daily-'+f.oracleChanceStats.day:id,date,...f}}
export function oracleDetail(v){const s=normalizeOracleStats(v);return s?oracleLabs[s.lab].name+' · '+s.correct+'/5 · '+s.hints+(s.hints===1?' pista':' pistas'):''}
export function accumulateOracleStats(g,row){const s=normalizeOracleStats(row.oracleChanceStats);if(!s)return g;g.ocCorrect=(g.ocCorrect||0)+s.correct;g.ocPerfect=(g.ocPerfect||0)+Number(s.correct===5);g.ocNoHint=(g.ocNoHint||0)+Number(s.correct===5&&!s.hints);g.ocDaily=(g.ocDaily||0)+Number(s.mode==='diario'&&s.correct===5);g.ocFractions=(g.ocFractions||0)+s.fractions;g.ocExperiments=(g.ocExperiments||0)+s.experiments;g.ocBalanced=(g.ocBalanced||0)+s.balanced;g.ocBest=Math.max(g.ocBest||0,s.points);g.ocMask=(g.ocMask||0)|(s.correct===5?1<<s.lab:0);return g}
export function oracleAchievementMedals(g,pending=false){if(g?.mode!=='luck')return [];return [['🔭','Primera observación',g.ocCorrect>=1],['🧮','Fracciones claras',g.ocFractions>=1],['🧪','Experimento completo',g.ocExperiments>=1],['⚖️','Bolsa equilibrada',g.ocBalanced>=1],['🗓️','Ciencia diaria',g.ocDaily>=1],['🏅','Cuatro laboratorios',g.ocMask===15]].map(([mark,name,earned])=>({mark,name,earned:!!earned})).filter(m=>pending||m.earned)}
