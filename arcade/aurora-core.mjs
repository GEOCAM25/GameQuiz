export const AURORA_W=720,AURORA_H=432,MAX_STROKES=72,MAX_POINTS=4800,MAX_WORKS=8
export const auroraScenes=['Fiordo de hielo','Bosque cordillerano','Costa de pingüinos']
export const auroraColors=[['Verde menta','#64ffb2'],['Rosa mágico','#ff83df'],['Azul celeste','#71dbff'],['Amarillo sol','#ffe273'],['Violeta','#bd9bff'],['Rojo coral','#ff756f'],['Blanco estrella','#fffdf1'],['Naranja','#ffac67']]
export const auroraBrushes=['Cortina','Cometa','Estrellas']
const int=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max
const validPoint=p=>Array.isArray(p)&&p.length===2&&int(p[0],AURORA_W)&&int(p[1],AURORA_H)
export function normalizeArtwork(v){
 if(!v||v.rules!==1||!int(v.scene,2)||!Array.isArray(v.strokes)||v.strokes.length>MAX_STROKES)return null
 let count=0;const strokes=[]
 for(const s of v.strokes){
  if(!s||!int(s.color,7)||!int(s.brush,2)||!int(s.width,2)||!Array.isArray(s.points)||!s.points.length||s.points.length>MAX_POINTS-count)return null
  if(!Array.from(s.points).every(validPoint))return null
  count+=s.points.length;strokes.push({color:s.color,brush:s.brush,width:s.width,points:s.points.map(p=>p.slice())})
 }
 return {rules:1,scene:v.scene,strokes}
}
export function newArtwork(scene=0){return {rules:1,scene:int(scene,2)?scene:0,strokes:[]}}
export function appendStroke(art,stroke){if(!art||!Array.isArray(art.strokes))return art;return normalizeArtwork({...art,strokes:[...art.strokes,stroke]})||art}
export function normalizeGallery(rows){
 if(!Array.isArray(rows))return []
 const ids=new Set();const out=[]
 for(const w of rows.slice(0,MAX_WORKS)){
  if(!w||typeof w.id!=='string'||!/^aurora-[a-z0-9-]{8,80}$/.test(w.id)||ids.has(w.id)||!Number.isSafeInteger(w.date)||w.date<0)continue
  const art=normalizeArtwork(w.art);if(!art||!art.strokes.length)continue
  ids.add(w.id);out.push({id:w.id,date:w.date,art})
 }
 return out
}
export const auroraScope=scope=>'aurora-gallery-v1:'+encodeURIComponent(typeof scope==='string'&&scope.length<=200?scope:'guest')
export const auroraDraftScope=scope=>'aurora-draft-v1:'+encodeURIComponent(typeof scope==='string'&&scope.length<=200?scope:'guest')
export function saveArtwork(rows,work){
 const current=normalizeGallery(rows),w=normalizeGallery([work])[0];if(!w)return null
 if(!current.some(x=>x.id===w.id)&&current.length===MAX_WORKS)return null
 return [w,...current.filter(x=>x.id!==w.id)]
}
const question=(prompt,choices,answer,lesson)=>({kind:'choice',prompt,choices,answer,lesson})
const palette=[
 question('¿Qué color pertenece a la familia cálida?',['Azul','Naranja','Violeta'],1,'Naranja recuerda al sol y al fuego.'),
 question('¿Qué color pertenece a la familia fría?',['Coral','Amarillo','Azul'],2,'Azul recuerda al hielo y al agua.'),
 question('Elige la pareja de colores cálidos.',['Rojo + naranja','Azul + celeste','Azul + violeta'],0,'Rojo y naranja son cálidos.'),
 question('Elige la pareja de colores fríos.',['Amarillo + naranja','Azul + violeta','Rojo + coral'],1,'Azul y violeta suelen considerarse fríos.'),
 question('¿Qué combinación da contraste entre cálido y frío?',['Rojo + naranja','Amarillo + rojo','Naranja + azul'],2,'Naranja y azul contrastan por temperatura.'),
 question('Para un paisaje de hielo, ¿qué familia suele usarse?',['Fría','Cálida','Solo negro'],0,'La familia fría sugiere hielo; tú puedes elegir cualquier color al dibujar.')
]
const light=[
 question('En una pantalla, ¿qué dan luz roja + verde?',['Cian','Amarillo','Magenta'],1,'La mezcla aditiva de rojo y verde da amarillo.'),
 question('En una pantalla, ¿qué dan luz roja + azul?',['Magenta','Verde','Amarillo'],0,'Rojo y azul producen magenta en luz aditiva.'),
 question('En una pantalla, ¿qué dan luz verde + azul?',['Amarillo','Rojo','Cian'],2,'Verde y azul producen cian.'),
 question('Si juntas luz roja, verde y azul a máxima intensidad…',['Negro','Blanco','Naranja'],1,'En una pantalla RGB, los tres canales al máximo dan blanco.'),
 question('¿Qué pasa si apagas las tres luces RGB?',['Negro','Blanco','Violeta'],0,'Sin emisión de luz, la pantalla ideal se ve negra.'),
 question('¿Mezclar luces es igual que mezclar pinturas?',['Siempre','Solo de noche','No'],2,'La pintura absorbe luz; una pantalla la emite. No son la misma mezcla.')
]
const constellations=[
 {name:'Barquito',points:[[15,62],[32,75],[69,75],[86,62],[58,62],[58,23]]},
 {name:'Cometa',points:[[46,16],[76,43],[48,65],[18,43],[46,16],[48,65],[67,84]]},
 {name:'Montañas',points:[[12,72],[31,34],[48,72],[67,22],[88,72]]},
 {name:'Pingüino',points:[[45,15],[68,30],[73,61],[54,80],[30,67],[23,42],[45,15]]},
 {name:'Farol',points:[[30,20],[70,20],[70,63],[50,84],[30,63],[30,20]]},
 {name:'Ola',points:[[13,66],[29,40],[45,28],[65,42],[85,65]]}
]
// Duplicate positions are intentional in closed geometric figures; index remains unique.
const uniquePoints=c=>c.points.filter((p,i,a)=>a.findIndex(x=>x[0]===p[0]&&x[1]===p[1])===i)
function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s}}
export function auroraDailySeed(day){let h=2166136261;for(const c of 'aurora-1:'+day){h=Math.imul(h^c.charCodeAt(0),16777619)>>>0}return h}
export function auroraTasks(seed){
 const r=rng(seed),a=r()%6,b=r()%6,c=r()%6
 const order=(i,skip)=>Array.from({length:6},(_,j)=>(i+j)%6).find(n=>n!==skip)
 const c2=(c+1+r()%5)%6
 const makeStar=n=>({kind:'stars',prompt:'Une los puntos: '+constellations[n].name,lesson:'Cada número marca el orden del dibujo. Es una figura imaginaria, no un mapa astronómico.',points:uniquePoints(constellations[n])})
 return [palette[a],makeStar(c),light[b],palette[order((a+1+r()%5)%6,a)],makeStar(c2),light[order((b+1+r()%5)%6,b)]]
}
export function taskCorrect(task,answer){
 if(task?.kind==='choice')return int(answer,2)&&answer===task.answer
 if(task?.kind==='stars')return Array.isArray(answer)&&answer.length===task.points.length&&Array.from(answer).every((v,i)=>v===i)
 return false
}
const dayValid=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x
export function normalizeAuroraStats(v){
 if(!v||v.rules!==1||!['reto','diario'].includes(v.mode)||!int(v.seed,0xffffffff)||!Array.isArray(v.answers)||v.answers.length!==6)return null
 if(v.mode==='diario'&&(!dayValid(v.day)||auroraDailySeed(v.day)!==v.seed))return null
 const tasks=auroraTasks(v.seed),answers=[];let correct=0,streak=0,best=0,points=0
 for(let i=0;i<tasks.length;i++){
  const t=tasks[i],a=v.answers[i];if(t.kind==='choice'){if(!int(a,2))return null;answers.push(a)}
  else {if(!Array.isArray(a)||a.length!==t.points.length||Array.from(a).some(n=>!int(n,t.points.length-1))||new Set(a).size!==a.length)return null;answers.push(a.slice())}
  if(taskCorrect(t,a)){correct++;streak++;best=Math.max(best,streak);points+=100+20*(streak-1)}else streak=0
 }
 return {rules:1,mode:v.mode,seed:v.seed,...(v.mode==='diario'?{day:v.day}:{}),answers,correct,points,best,medals:correct===6?3:correct>=4?2:correct>=2?1:0}
}
export function auroraProgressFields(value){const s=normalizeAuroraStats(value);return s?{kind:'solo',score:s.points,total:6,correct:s.correct,streak:s.best,completed:true,final:true,win:s.correct===6,accuracy:true,auroraStats:s}:null}
export function auroraProgressRow(value,id,date){const f=auroraProgressFields(value);if(!f||!/^aurora:[\w-]{8,96}$/.test(id)||!Number.isFinite(date))return null;const key=f.auroraStats.mode==='diario'?'aurora:daily-'+f.auroraStats.day:id;return {mode:'aurora',id:key,date,...f}}
export function accumulateAuroraStats(g,row){const s=normalizeAuroraStats(row.auroraStats);if(!s)return g;g.auCorrect=(g.auCorrect||0)+s.correct;g.auPerfect=(g.auPerfect||0)+Number(s.correct===6);g.auDaily=(g.auDaily||0)+Number(s.mode==='diario'&&s.correct===6);g.auBest=Math.max(g.auBest||0,s.points);return g}
export function auroraAchievementMedals(g){if(g?.mode!=='aurora')return [];return [['🌈','Primera luz',g.auCorrect>=1],['✨','Veinte aciertos',g.auCorrect>=20],['🌌','Cielo perfecto',g.auPerfect>=1],['⭐','Cinco cielos perfectos',g.auPerfect>=5],['🗓️','Aurora del día',g.auDaily>=1],['🏆','Coleccionista de luz',g.auCorrect>=100]].filter(x=>x[2]).map(([mark,name])=>({mark,name,earned:true}))}

// Original guided strokes in normalized artwork coordinates; no stored template
// or external drawing recognition. Both drawing directions are accepted.
export const auroraGuides=[
 {name:'Arco de aurora',color:0,brush:0,width:2,points:Array.from({length:25},(_,i)=>[Math.round(AURORA_W*(.12+.76*i/24)),Math.round(AURORA_H*(.51-.31*Math.sin(Math.PI*i/24)))])},
 {name:'Ola de cometa',color:1,brush:1,width:1,points:Array.from({length:25},(_,i)=>[Math.round(AURORA_W*(.12+.76*i/24)),Math.round(AURORA_H*(.43-.15*Math.sin(Math.PI*2*i/24)))])},
 {name:'Constelación mágica',color:3,brush:2,width:1,points:[[.18,.35],[.29,.17],[.43,.31],[.57,.13],[.70,.32],[.82,.20]].map(([x,y])=>[Math.round(AURORA_W*x),Math.round(AURORA_H*y)])}
]
export function guideStroke(i){
 if(!int(i,auroraGuides.length-1))return null
 const g=auroraGuides[i],points=[]
 g.points.forEach((p,k)=>{if(!k){points.push(p.slice());return}const a=g.points[k-1],n=Math.max(1,Math.ceil(Math.hypot(p[0]-a[0],p[1]-a[1])/9));for(let j=1;j<=n;j++)points.push([Math.round(a[0]+(p[0]-a[0])*j/n),Math.round(a[1]+(p[1]-a[1])*j/n)])})
 return {color:g.color,brush:g.brush,width:g.width,points}
}
export function traceQuality(i,points){
 const guide=guideStroke(i);if(!guide||!Array.isArray(points)||points.length<3||points.length>MAX_POINTS||!Array.from(points).every(validPoint))return 0
 const actual=points.filter((_,j)=>j%Math.max(1,Math.ceil(points.length/250))===0)
 const tolerance=44
 const near=(p,ps)=>ps.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<=tolerance)
 return Math.round(100*Math.min(guide.points.filter(p=>near(p,actual)).length/guide.points.length,actual.filter(p=>near(p,guide.points)).length/actual.length))
}
