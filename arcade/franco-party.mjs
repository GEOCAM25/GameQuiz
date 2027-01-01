// All times use the dance clock. No independent intervals survive a pause or a restart.
export const carnivalVenues=['Jardín tropical','Carnaval chileno','Piscina de colores','Estadio de las estrellas']
export const isParty=mode=>mode==='fiesta'||mode==='carnaval'
export const venues=['Playa del Sol','Azotea en el puerto','Disco neón','Gran final']
export const looks=[
 {name:'Tropical',shirt:'#00d8ce',accent:'#edff49',shade:'#006784',goal:0},
 {name:'Sandía',shirt:'#ff4d8f',accent:'#91ffc7',shade:'#9d1745',goal:0},
 {name:'Electro',shirt:'#7141ff',accent:'#67faff',shade:'#36157c',goal:2},
 {name:'Rey de la pista',shirt:'#ffc73c',accent:'#fff2ad',shade:'#ba511a',goal:4}
]
export function locker(saved){
 const best=[1,2,3,4].includes(saved?.best)?saved.best:0
 const chosen=Number.isInteger(saved?.chosen)&&looks[saved.chosen]?.goal<=best?saved.chosen:0
 return {best,chosen}
}
export const challengeTitles={rain:'Lluvia de premios',freeze:'¡Estatua!',echo:'Copia el paso',clap:'¡Palmas!',spotlight:'Atrapa la luz',traffic:'Semáforo musical',mirror:'Espejo de Franco',finale:'Gran coreografía'}
const create=(kind,start,end,goal,extra)=>({kind,start,end,goal,count:0,settled:false,won:false,broken:false,...extra})
export const partyCount=g=>g.events.filter(b=>b.won).length
export function makeParty(seed){
 const turn=(seed*3+1)%4,freezeAt=25500+(seed%3)*500
 const drops=[0,3,1,2,0,3,2,1].map((lane,i)=>({
  lane:(turn+(seed%2?3:1)*lane)%4,kind:(i+seed)%2?'water':'energy',
  start:9150+i*610,taken:false
 }))
 const seq=[turn,(turn+1+(seed%3))%4,(turn+3-(seed%2))%4]
 if(seq[1]===seq[2])seq[2]=turn
 return [
  create('rain',9000,15000,5,{drops}),
  create('freeze',freezeAt,freezeAt+2000,1),
  create('echo',39500,47000,3,{seq,leader:seed%2}),
  create('clap',57500,63500,10)
 ]
}
// A completely separate set of challenges; classic Fiesta's rules and records stay intact.
export function makeCarnival(seed){
 const turn=(seed*3+1)%4
 const dirs=Array.from({length:8},(_,i)=>(turn+[0,1,3,2,0,2,1,3][i]*(seed%2?3:1))%4)
 const seq=[turn,(turn+1+seed%2)%4,(turn+3)%4]
 return [
  create('spotlight',9000,15000,5,{slots:dirs.slice(0,7).map((dir,i)=>({dir,start:9200+800*i,end:9950+800*i,hit:false}))}),
  create('traffic',25500+(seed%3)*500,27500+(seed%3)*500,2,{slots:[0,1,2,3].map((i)=>({dir:(turn+i)%4,green:(i+seed)%2===0,hit:false}))}),
  create('mirror',39500,47000,3,{seq,answers:seq.map(opposite),leader:seed%2}),
  create('finale',57500,63500,8,{slots:Array.from({length:10},(_,i)=>({dir:dirs[i%8],start:57650+i*560,end:58165+i*560,hit:false}))})
 ]
}
export const opposite=dir=>3-dir // left↔right and up↔down, same array order.
export function activeSlot(b,time){
 if(!b?.slots)return undefined
 if(b.kind==='traffic'){
  const i=Math.floor((time-b.start)/500)
  return b.slots[i]
 }
 return b.slots.find(slot=>slot.start<=time&&time<slot.end)
}
export const isMemory=b=>b?.kind==='echo'||b?.kind==='mirror'
export function localDateKey(date=new Date()){
 // Chilean calendar date for the shared daily challenge, independent of device timezone.
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date)
 const get=type=>parts.find(p=>p.type===type).value
 return get('year')+'-'+get('month')+'-'+get('day')
}
export function dailySeed(date=new Date()){
 const key=typeof date==='string'?date:localDateKey(date)
 let h=2166136261
 for(const c of key){h=Math.imul(h^c.charCodeAt(0),16777619)}
 return (h>>>0)%60
}
// Bounded, profile-local daily journal. No fabricated scores or online player identities.
const validDay=key=>typeof key==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(key)&&Number.isFinite(Date.parse(key+'T00:00:00Z'))&&new Date(key+'T00:00:00Z').toISOString().slice(0,10)===key
const num=(x,min,max)=>Number.isFinite(x)?Math.max(min,Math.min(max,Math.trunc(x))):0
export function carnivalJournal(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return {}
 return Object.fromEntries(Object.entries(value).filter(([key,v])=>validDay(key)&&v&&typeof v==='object')
  .sort(([a],[b])=>b.localeCompare(a)).slice(0,60).map(([key,v])=>[key,{points:num(v.points,0,999999),stars:num(v.stars,0,3),challenges:num(v.challenges,0,4)}]))
}
export function recordCarnival(value,key,points,stars,challenges){
 const log=carnivalJournal(value)
 if(!validDay(key))return log
 const prev=log[key]||{points:0,stars:0,challenges:0}
 log[key]={points:Math.max(prev.points,num(points,0,999999)),stars:Math.max(prev.stars,num(stars,0,3)),challenges:Math.max(prev.challenges,num(challenges,0,4))}
 return carnivalJournal(log)
}
export const medalDays=value=>Object.values(carnivalJournal(value)).filter(v=>v.stars>0).length
export function partyNotes(seed){
 const patterns=[
  [0,3,0,3,1,1,2,2],[0,0,3,3,2,1,2,1],[0,2,3,1,0,1,3,2],
  [1,2,3,3,0,0,1,2],[3,2,0,1,3,1,0,2],[2,1,3,0,3,0,1,2]
 ]
 const times=[
  [0,3,6,8,10,12,14,16],
  [0,2,4,6,8,10,12,14,16,27,29],
  [0,2,4,5,7,9,10,12,13],
  [0,2,4,5,7,9,10,12,14,15,17]
 ]
 return times.flatMap((beats,scene)=>beats.map((beat,i)=>{
  const pattern=scene===0?0:1+((seed+scene*2+Math.floor(i/8))%5)
  return {scene,t:scene*16000+beat*500,dir:patterns[pattern][i%8]}
 }))
}
export function challenge(g){
 return g.events.find(b=>b.start<=g.time&&g.time<b.end)
}
export function upcoming(g){
 return g.events.find(b=>b.start>g.time&&b.start-g.time<=1100)
}
export function echoIndex(b,time){
 return Math.floor((time-b.start-300)/1000)
}
export const watching=(b,time)=>isMemory(b)&&time<b.start+3500
export function falling(b,time){
 return b.drops.filter(d=>!d.taken&&d.start<=time&&time<Math.min(d.start+1760,b.end))
}
const directionNames=['izquierda','arriba','abajo','derecha']
export function bonusText(g,b){
 if(b.kind==='rain')return b.won?'¡Sigue atrapando premios!':'Toca 5 premios al caer'
 if(b.kind==='freeze')return b.broken?'¡Te moviste!':'¡Estatua! No toques las flechas'
 if(isMemory(b)){
  if(b.count===3)return '¡Igualito al profe!'
  if(watching(b,g.time)){const i=echoIndex(b,g.time);return i>=0&&i<3?(b.kind==='mirror'?'Pasos opuestos · mira ':'Mira ')+(i+1)+': '+directionNames[b.seq[i]]:b.kind==='mirror'?'Mira 3 pasos: luego haz los opuestos':'Mira los 3 pasos y recuerda'}
  return g.time-b.wrongAt<530?'¡Prueba otra vez!':b.kind==='mirror'?'¡Opuestos! ←→ · ↑↓':'¡Tu turno! Repite los 3 pasos'
 }
 if(b.kind==='spotlight'){const slot=activeSlot(b,g.time);return slot&&!slot.hit?'¡Atrapa la luz: '+directionNames[slot.dir]+'!':b.won?'¡Sigue atrapando luces!':'Toca la flecha iluminada'}
 if(b.kind==='traffic'){const slot=activeSlot(b,g.time);return slot?.green?(slot.hit?'¡Verde! ¡Bien!':'¡Verde! Toca '+directionNames[slot.dir]):'¡Rojo! No toques'}
 if(b.kind==='finale'){const slot=activeSlot(b,g.time);return slot&&!slot.hit?'¡Paso: '+directionNames[slot.dir]+'!':b.won?'¡Bravo! Termina la coreografía':'Sigue las flechas de la coreografía'}
 return b.count>=10?'¡Que suenen esas palmas!':'Alterna izquierda y derecha'
}
function celebrate(g,b){
 if(b.won||b.count<b.goal||(b.kind==='traffic'&&b.broken))return
 b.won=true;g.points+=500;g.students=Math.min(6,g.students+2)
 g.celebrateAt=g.time
}
export function settleParty(g){
 for(const b of g.events){
  if(b.settled||g.time<b.end)continue
  b.settled=true
  // An unattended run can't earn the freeze prize.
  if(b.kind==='freeze'&&!b.broken&&g.hits>0){
   b.count=1;celebrate(g,b)
  }
  if(b.kind==='traffic')celebrate(g,b)
  g.rewardAt=b.end;g.reward=b.won?'¡Reto logrado! +500':b.kind==='clap'?'¡Bien jugado!':'¡Vamos por el próximo!'
 }
}
export function playChallenge(g,b,dir){
 if(b.kind==='freeze'){
  b.broken=true
  return false
 }
 if(b.kind==='rain'){
  const drop=falling(b,g.time).find(d=>d.lane===dir)
  if(!drop)return false
  drop.taken=true
  g[drop.kind]=Math.min(100,g[drop.kind]+7)
  if(g.water&&g.energy)g.zero=0
  g.points+=100
 }else if(isMemory(b)){
  if(watching(b,g.time)||b.count>=3)return false
  if(dir!==(b.answers||b.seq)[b.count]){b.wrongAt=g.time;return false}
  b.wrongAt=-Infinity;g.points+=100
 }else if(['spotlight','traffic','finale'].includes(b.kind)){
  const slot=activeSlot(b,g.time)
  if(!slot)return false
  if(b.kind==='traffic'&&!slot.green){b.broken=true;return false}
  if(slot.hit||slot.dir!==dir)return false
  slot.hit=true
  g.points+=100
 }else if(b.kind==='clap'){
  // Both left-hand buttons and both right-hand buttons work as a pair.
  if((dir<2?0:1)!==b.count%2||g.time-b.last<100||b.count>=20)return false
  g.points+=50
 }else return false
 b.count++;b.last=g.time
 g.pose=b.kind==='clap'?6:dir;g.poseAt=g.time
 if(b.kind!=='traffic')celebrate(g,b)
 return true
}
