// All times use the dance clock. No independent intervals survive a pause or a restart.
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
export const challengeTitles={rain:'Lluvia de premios',freeze:'¡Estatua!',echo:'Copia el paso',clap:'¡Palmas!'}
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
export const watching=(b,time)=>b.kind==='echo'&&time<b.start+3500
export function falling(b,time){
 return b.drops.filter(d=>!d.taken&&d.start<=time&&time<Math.min(d.start+1760,b.end))
}
export function bonusText(g,b){
 if(b.kind==='rain')return b.won?'¡Sigue atrapando premios!':'Toca 5 premios al caer'
 if(b.kind==='freeze')return b.broken?'¡Te moviste!':'¡Estatua! No toques las flechas'
 if(b.kind==='echo'){
  if(b.count===3)return '¡Igualito al profe!'
  if(watching(b,g.time))return 'Mira los 3 pasos y recuerda'
  return g.time-b.wrongAt<530?'¡Prueba otra vez!':'¡Tu turno! Repite los 3 pasos'
 }
 return b.count>=10?'¡Que suenen esas palmas!':'Alterna izquierda y derecha'
}
function celebrate(g,b){
 if(b.won||b.count<b.goal)return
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
 }else if(b.kind==='echo'){
  if(watching(b,g.time)||b.count>=3)return false
  if(dir!==b.seq[b.count]){b.wrongAt=g.time;return false}
  b.wrongAt=-Infinity;g.points+=100
 }else if(b.kind==='clap'){
  // Both left-hand buttons and both right-hand buttons work as a pair.
  if((dir<2?0:1)!==b.count%2||g.time-b.last<100||b.count>=20)return false
  g.points+=50
 }else return false
 b.count++;b.last=g.time
 g.pose=b.kind==='clap'?6:dir;g.poseAt=g.time
 celebrate(g,b)
 return true
}
