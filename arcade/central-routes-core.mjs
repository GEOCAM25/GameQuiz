// Fictional board-game logistics, not real emergency procedures.
export const centralMissions=[
 {name:'Festival del parque',icon:'🎪',scene:0,brief:'Entrega carteles y linternas a los puestos de la fiesta.',places:['Fuente','Jardín','Puesto de juegos','Teatro'],icons:['⛲','🌷','🎯','🎭'],cargo:'carteles',slots:[3,5,4],goal:7,orders:[['Recibe los carteles','09:10'],['Revisa las cajas','09:25'],['Carga el carro','09:40'],['Abre el puesto','10:00']],missing:'El puesto tiene tres mesas. Falta indicar dónde queda dentro del parque.',correct:'La coordenada del puesto',wrong:['El color favorito de la guía','El nombre de un árbol'],walls:[5,6,9]},
 {name:'Isla de las cometas',icon:'🪁',scene:1,brief:'Coordina cajas de cometas y señales para una feria isleña.',places:['Muelle','Palmeras','Mirador','Feria'],icons:['⚓','🌴','🔭','🪁'],cargo:'cometas',slots:[2,6,5],goal:8,orders:[['Recibe las cometas','14:05'],['Cuenta las cajas','14:18'],['Prepara el carro','14:30'],['Inicia la feria','15:00']],missing:'El registro dice que faltan cometas en la feria, pero no cuántas.',correct:'La cantidad de cometas',wrong:['El sabor de un helado','El color del cielo'],walls:[1,5,10]},
 {name:'Estación de estrellas',icon:'🚉',scene:2,brief:'Lleva guías del museo y material para la exposición.',places:['Reloj','Café','Museo','Exposición'],icons:['🕰️','☕','🏛️','⭐'],cargo:'guías',slots:[4,6,3],goal:9,orders:[['Llegan las guías','11:04'],['Se confirman las cajas','11:17'],['Se trasladan al salón','11:45'],['Abre la muestra','12:00']],missing:'La entrega al museo está escrita, pero falta cuándo abre la exposición.',correct:'La hora de apertura',wrong:['El tamaño del cartel','El color del café'],walls:[4,5,10]},
 {name:'Barrio de las luces',icon:'🎈',scene:0,brief:'Reparte banderines para que todos los puestos queden preparados.',places:['Plaza','Bicicletas','Biblioteca','Escenario'],icons:['🎈','🚲','📚','🎤'],cargo:'banderines',slots:[5,4,7],goal:11,orders:[['Recibe los banderines','16:10'],['Ordena por puesto','16:20'],['Completa las entregas','16:45'],['Comienza la fiesta','17:05']],missing:'La ficha indica destino y cantidad, pero no identifica a qué puesto corresponde la caja.',correct:'El código de la caja o puesto',wrong:['El color del lápiz','El número de ventanas'],walls:[2,6,9]}
]
const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
const goodDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d
function rng(seed){let x=seed>>>0;return()=>x=(Math.imul(x,1664525)+1013904223)>>>0}
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=r()%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
export function centralDailySeed(day){let h=2166136261;for(const c of 'central-rutas-v1:'+day)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h}
export const centralDailyMission=day=>centralDailySeed(day)%centralMissions.length
export const coord=n=>String.fromCharCode(65+n%4)+(1+Math.floor(n/4))
export const adjacent=(a,b)=>int(a,15)&&int(b,15)&&Math.abs(a%4-b%4)+Math.abs(Math.floor(a/4)-Math.floor(b/4))===1
export function centralShortest(start,end,walls){
 const q=[[start]],seen=new Set([start,...walls]);while(q.length){const p=q.shift(),last=p.at(-1);if(last===end)return p;for(let i=0;i<16;i++)if(adjacent(last,i)&&!seen.has(i)){seen.add(i);q.push([...p,i])}}return []
}
function transform(n,s){let x=n%4,y=Math.floor(n/4);if(s&4)x=3-x;for(let i=0;i<(s&3);i++)[x,y]=[3-y,x];return y*4+x}
function choice(title,prompt,options,correct,lesson,hint,r){const a=shuffle(options.map((v,i)=>({v,i})),r);return {kind:'choice',title,prompt,options:a.map(x=>x.v),correct:a.findIndex(x=>x.i===correct),lesson,hint}}
export function centralTasks(id,seed){
 if(!int(id,3)||!int(seed,0xffffffff))return []
 const m=centralMissions[id],g=rng(seed),r=()=>g()>>>16,tr=r()%8,landmarks=[[0,3,12,15],[0,3,12,14],[0,3,13,8],[0,7,12,11]][id].map((v,i)=>({at:transform(v,tr),name:m.places[i],icon:m.icons[i]})),start=landmarks[0].at,end=landmarks[3].at,walls=m.walls.map(n=>transform(n,tr))
 // Extra blocks are procedural but only accepted if a path still exists.
 const extra=r()%3,candidates=shuffle(Array.from({length:16},(_,i)=>i).filter(i=>!walls.includes(i)&&!landmarks.some(l=>l.at===i)),r)
 for(const n of candidates){if(walls.length>=m.walls.length+extra)break;if(centralShortest(start,end,[...walls,n]).length)walls.push(n)}
 const shortest=centralShortest(start,end,walls),target=landmarks[1+(r()%3)],shift=r()%26;
 const ordered=m.orders.map(([label,time])=>{const [h,min]=time.split(':').map(Number),minutes=h*60+min+shift;return {label,time:String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')}}),events=shuffle(ordered,r);
 if(events.every((x,i)=>x===ordered[i]))[events[0],events[1]]=[events[1],events[0]]
 const delta=r()%5,goal=m.goal+delta*2,slots=shuffle(m.slots.map((n,i)=>({n:n+delta,label:['Carro azul','Carro coral','Carro verde'][i],color:['blue','coral','green'][i]})),r),pair=slots.map((_,i)=>i).filter(i=>slots.some((w,j)=>j!==i&&slots[i].n+w.n===goal))
 return [
  {kind:'locate',title:'Lee el mapa',prompt:'Toca '+target.name+' en '+coord(target.at)+'.',landmarks,walls,correct:target.at,lesson:target.name+' está en '+coord(target.at)+'. Lee primero la letra de columna y después el número de fila.',hint:'Busca columna '+coord(target.at)[0]+' y fila '+coord(target.at)[1]+'.'},
  {kind:'route',title:'Traza el recorrido',prompt:'Lleva el carrito de '+m.places[0]+' a '+m.places[3]+'. Cada paso une casillas vecinas. Evita los bloques y usa como máximo '+(shortest.length-1)+' pasos.',landmarks,walls,start,end,maxSteps:shortest.length-1,solution:shortest,lesson:'La ruta más corta tiene '+(shortest.length-1)+' pasos; sólo cuentan desplazamientos horizontales o verticales.',hint:'Primer paso de una ruta válida: '+coord(shortest[1])+'.'},
  {kind:'timeline',title:'Organiza el turno',prompt:'Toca los cuatro registros en orden cronológico, del primero al último.',events,correct:ordered.map(x=>events.indexOf(x)),lesson:'Orden correcto: '+ordered.map(x=>x.time).join(' → ')+'.',hint:'Comienza por '+ordered[0].time+'.'},
  {kind:'capacity',title:'Carga exacta',prompt:'Selecciona dos carros cuyas plazas sumen exactamente '+goal+' '+m.cargo+'.',slots,goal,correct:pair,lesson:slots[pair[0]].n+' + '+slots[pair[1]].n+' = '+goal+'. Compara las capacidades antes de confirmar.',hint:'Prueba combinaciones de dos carros, sin repetir.'},
  choice('Mensaje incompleto',m.missing+' ¿Qué dato pedirías?', [m.correct,...m.wrong],0,'Sólo hace falta '+m.correct.toLowerCase()+'. Una pregunta específica evita suposiciones.','Lee qué dato no aparece en el mensaje.',r)
 ]
}
function routeShape(t,a){return Array.isArray(a)&&a.length>=2&&a.length<=16&&Array.from(a).every(v=>int(v,15))&&new Set(a).size===a.length&&a[0]===t.start&&a.at(-1)===t.end&&a.every((v,i)=>i===0||adjacent(a[i-1],v))}
export function validCentralAnswer(t,a){
 if(!t)return false
 if(t.kind==='locate')return int(a,15)
 if(t.kind==='choice')return int(a,t.options.length-1)
 if(t.kind==='route')return routeShape(t,a)
 const n=t.kind==='timeline'?4:2,max=t.kind==='timeline'?3:2
 return Array.isArray(a)&&a.length===n&&Array.from(a).every(v=>int(v,max))&&new Set(a).size===n
}
export function centralCorrect(t,a){
 if(!validCentralAnswer(t,a))return false
 if(t.kind==='route')return a.length-1<=t.maxSteps&&!a.some(v=>t.walls.includes(v))
 if(t.kind==='capacity')return a.reduce((sum,i)=>sum+t.slots[i].n,0)===t.goal
 if(t.kind==='timeline')return a.every((v,i)=>v===t.correct[i])
 return a===t.correct
}
export function normalizeCentralStats(v){
 if(!v||v.rules!==1||!['reto','diario'].includes(v.mode)||!int(v.mission,3)||!int(v.seed,0xffffffff)||!Array.isArray(v.answers)||v.answers.length!==5)return null
 if(v.mode==='diario'&&(!goodDay(v.day)||v.seed!==centralDailySeed(v.day)||v.mission!==centralDailyMission(v.day)))return null
 let correct=0,points=0,streak=0,best=0,hints=0,mapped=0,loaded=0,ordered=0;const tasks=centralTasks(v.mission,v.seed),answers=[]
 for(let i=0;i<5;i++){const t=tasks[i],rec=v.answers[i];if(!rec||typeof rec.hint!=='boolean'||!validCentralAnswer(t,rec.answer))return null;const a=Array.isArray(rec.answer)?rec.answer.slice():rec.answer;answers.push({answer:a,hint:rec.hint});hints+=Number(rec.hint);if(centralCorrect(t,a)){correct++;streak++;best=Math.max(best,streak);points+=120+20*(streak-1)-(rec.hint?40:0);mapped+=Number(t.kind==='route');loaded+=Number(t.kind==='capacity');ordered+=Number(t.kind==='timeline')}else streak=0}
 return {rules:1,mode:v.mode,mission:v.mission,seed:v.seed,...(v.mode==='diario'?{day:v.day}:{}),answers,correct,points,best,hints,mapped,loaded,ordered,medals:correct===5?3:correct>=3?2:correct>=1?1:0}
}
export function centralProgressFields(v){const s=normalizeCentralStats(v);return s?{kind:'solo',score:s.points,total:5,correct:s.correct,streak:s.best,completed:true,final:true,win:s.correct===5,accuracy:true,centralRoutesStats:s}:null}
export function centralProgressRow(v,id,date){const f=centralProgressFields(v);if(!f||!/^central:[\w-]{8,96}$/.test(id)||!Number.isFinite(date))return null;return {mode:'central',id:f.centralRoutesStats.mode==='diario'?'central:daily-'+f.centralRoutesStats.day:id,date,...f}}
export function centralDetail(v){const s=normalizeCentralStats(v);return s?centralMissions[s.mission].name+' · '+s.correct+'/5 · '+s.hints+(s.hints===1?' pista':' pistas'):''}
export function accumulateCentralStats(g,row){const s=normalizeCentralStats(row.centralRoutesStats);if(!s)return g;g.crCorrect=(g.crCorrect||0)+s.correct;g.crPerfect=(g.crPerfect||0)+Number(s.correct===5);g.crNoHint=(g.crNoHint||0)+Number(s.correct===5&&!s.hints);g.crDaily=(g.crDaily||0)+Number(s.mode==='diario'&&s.correct===5);g.crMapped=(g.crMapped||0)+s.mapped;g.crLoaded=(g.crLoaded||0)+s.loaded;g.crBest=Math.max(g.crBest||0,s.points);g.crMask=(g.crMask||0)|(s.correct===5?1<<s.mission:0);return g}
export function centralAchievementMedals(g,pending=false){if(g?.mode!=='central')return [];return [['🧭','Primer mapa',g.crMapped>=1],['📦','Carga exacta',g.crLoaded>=1],['🎪','Fiesta lista',g.crPerfect>=1],['⭐','Operador experto',g.crNoHint>=1],['🗓️','Ruta del día',g.crDaily>=1],['🚐','Cuatro misiones',g.crMask===15]].map(([mark,name,earned])=>({mark,name,earned:!!earned})).filter(m=>pending||m.earned)}
