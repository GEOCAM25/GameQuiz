import {partyNotes,makeParty,settleParty,challenge,playChallenge,upcoming,challengeTitles,bonusText,venues,carnivalVenues,isParty,makeCarnival} from './franco-party.mjs'
// Original four-step dance game. One quarter note is 500 ms, eight counts per phrase.
export const BEAT=500, PEOPLE=6
export const steps=[
 {id:'left',label:'Izquierda',key:'ArrowLeft',color:'#16e4f1',ink:'#06394e',angle:180},
 {id:'up',label:'Arriba',key:'ArrowUp',color:'#dcff43',ink:'#283810',angle:270},
 {id:'down',label:'Abajo',key:'ArrowDown',color:'#ff78c0',ink:'#4f0934',angle:90},
 {id:'right',label:'Derecha',key:'ArrowRight',color:'#ffb44a',ink:'#572617',angle:0}
]
export const modes={
 fiesta:{name:'Fiesta',window:365},
 carnaval:{name:'Carnaval',window:405},
 ensayo:{name:'Ensayo',window:9999},
 clase:{name:'Clase',window:450},
 turbo:{name:'Turbo',window:235}
}
export const scenes=['Calentamiento','Ritmo tropical','Fiesta neón']
export const makeKey=(owner,mode)=>'franco-v1:'+String(owner||'local')+':'+mode
const clamp=(x,l=0,h=100)=>Math.min(h,Math.max(l,x))
const patterns=[
 [0,3,0,3,1,1,2,2],[0,0,3,3,1,2,1,2],[1,0,1,3,2,0,2,3],
 [0,2,3,1,3,2,0,1],[1,2,3,0,3,2,1,0],[0,3,2,1,1,3,0,2]
]
export function routine(mode='clase',seed=0){
 if(isParty(mode))return partyNotes(seed)
 const list=[],turbo=mode==='turbo'
 if(mode==='ensayo')return [0,3,1,2,0,0,3,3,1,2,1,2].map((dir,i)=>({dir,t:i*1000,scene:0}))
 let k=0
 for(let scene=0;scene<3;scene++){
  const times=turbo?
   [[0,2,4,6],[0,1,2,4,5,6],[0,1,2,3,4,5,6,7]][scene]:
   [[0,4],[0,2,4,6],[0,2,4,6]][scene]
  for(let bar=0;bar<4;bar++){
   const phrase=scene===0&&bar<2?0:((seed+scene*2+(bar>>1))%5)+1
   for(const tick of times){
    // Short rest at the end of a section so both hands can reach the supplies.
    if((scene===0||scene===1)&&bar===3&&tick>=6)continue
    const dir=patterns[phrase][k++%8]
    list.push({dir,t:((scene*4+bar)*8+tick)*BEAT,scene})
   }
  }
 }
 return list
}
export function makeDance(mode='clase',seed=0){
 if(!Object.hasOwn(modes,mode))mode='clase'
 const practice=mode==='ensayo',party=isParty(mode)
 seed=Math.abs(Math.trunc(seed)||0)%(party?60:5)
 return {mode,notes:routine(mode,seed),duration:party?64000:48000,events:party?(mode==='carnaval'?makeCarnival(seed):makeParty(seed)):[],celebrateAt:-1e5,rewardAt:-1e5,rescueAt:null,look:0,i:0,time:practice?0:-2000,phase:practice?'dance':'count',
  points:0,combo:0,maxCombo:0,hits:0,perfect:0,misses:0,missStreak:0,water:100,energy:100,waterUntil:0,energyUntil:0,
  waterCount:0,energyCount:0,students:2,scene:0,sceneStats:Array.from({length:party?4:3},()=>({hits:0,misses:0,perfect:0})),late:0,early:0,boost:0,zero:0,pose:-1,poseAt:-1e4,feedback:'',last:-1e4,lastType:'',reason:''}
}
export function lesson(g){
 if(g.mode!=='ensayo')return ''
 if(g.i>=5&&!g.waterCount)return 'water'
 if(g.i>=9&&!g.energyCount)return 'energy'
 return ''
}
export function instruction(g){
 if(g.phase==='done')return ''
 if(g.phase==='count')return '¡Prepárate! Primera flecha: izquierda'
 if(lesson(g))return lesson(g)==='water'?'Toca Agua para quitar la sed':'Toca Plátano para recargar'
 const b=challenge(g),next=upcoming(g)
 if(b&&(g.water&&g.energy||b.kind==='rain'))return bonusText(g,b)
 if(!b&&next&&g.water&&g.energy)return 'Prepárate · '+challengeTitles[next.kind]
 if(g.mode!=='ensayo'&&(g.water<=28||g.energy<=28))return g.water<=g.energy?'¡Toma agua!':'¡Come plátano!'
 if(g.rescueAt!==null&&g.time-g.rescueAt<1400)return '¡La clase te salvó! +40 %'
 if(g.time-g.rewardAt<850)return g.reward
 if(g.time-g.last<540)return g.feedback
 const note=g.notes[g.i]
 if(!note)return '¡Último compás!'
 if(g.mode==='ensayo')return 'Toca '+steps[note.dir].label.toLowerCase()
 if(g.mode==='carnaval'&&Math.abs(note.t-g.time)<=modes[g.mode].window)return '¡Ahora: '+steps[note.dir].label.toLowerCase()+'!'
 if(g.time<3000)return 'Toca al llegar al círculo'
 if(g.combo>=5)return ['¡Se prendió la clase!','¡Eso, con ganas!','¡Hasta el fondo!','¡Vamos con todo!'][g.scene]
 return g.mode==='carnaval'?carnivalVenues[g.scene]:g.mode==='fiesta'?venues[g.scene]:scenes[g.scene]
}
function feedback(g,txt,type){
 g.feedback=txt;g.last=g.time;g.lastType=type
}
function end(g,reason){
 g.phase='done';g.reason=reason
}
function miss(g,reason){
 g.misses++;g.missStreak++;g.sceneStats[g.notes[g.i].scene].misses++;g.combo=0;g.boost=0
 // Carnaval is the welcoming daily party: a single slip never empties the class.
 if(g.mode==='carnaval'){if(g.missStreak%2===0)g.students=Math.max(1,g.students-1)}
 else g.students=Math.max(0,g.students-1)
 g.i++;feedback(g,reason,'miss')
}
export function advanceDance(g,ms){
 if(g.phase==='done'||!Number.isFinite(ms)||ms<=0)return
 if(g.mode==='ensayo'){g.time+=ms;return}
 const limit=g.duration
 const previous=Math.max(0,g.time)
 g.time=Math.min(limit,g.time+ms)
 if(g.time<0)return
 g.phase='dance'
 g.scene=Math.min(limit/16000-1,Math.floor(g.time/16000))
 const dt=Math.max(0,g.time-previous)/1000
 const beforeW=g.water,beforeE=g.energy
 g.water=clamp(g.water-dt*3.75)
 // Being thirsty makes leading the class more tiring.
 const thirsty=Math.max(0,dt-Math.max(0,beforeW-28)/3.75)
 g.energy=clamp(g.energy-dt*2.56-thirsty*2.1)
 if(!g.water||!g.energy){
  const baseTime=dt-thirsty
  const energyTime=beforeE<=2.56*baseTime?beforeE/2.56:baseTime+(beforeE-2.56*baseTime)/4.66
  const empty=Math.max(0,dt-Math.min(beforeW/3.75,energyTime))
  g.zero+=empty*1000
  if(g.zero>=5000-1e-6){
   // A successful challenge earns one automatic save per party.
   if(g.rescueAt===null&&g.events.some(b=>b.won)){
    g.rescueAt=g.celebrateAt=g.time
    g.water=clamp(g.water+40);g.energy=clamp(g.energy+40);g.zero=0
   }else {end(g,!g.water?'sed':'cansancio');return}
  }
 }else g.zero=0
 while(g.notes[g.i]&&g.notes[g.i].t+modes[g.mode].window<g.time)miss(g,'¡Sigue el ritmo!')
 if(g.events.length)settleParty(g)
 if(g.time>=limit)end(g,'fin')
}
export function doStep(g,dir){
 if((g.phase!=='dance'&&!(g.phase==='count'&&g.time>=-200))||!Number.isInteger(dir)||!steps[dir]||lesson(g))return false
 const b=challenge(g)
 if(b){
  if((!g.water||!g.energy)&&b.kind!=='rain')return false
  return playChallenge(g,b,dir)
 }
 const note=g.notes[g.i],practice=g.mode==='ensayo'
 if(!note)return false
 if(!practice&&(!g.water||!g.energy))return false
 const diff=Math.abs(note.t-g.time)
 if(!practice&&diff>modes[g.mode].window){feedback(g,'Espera el círculo','early');return false}
 if(note.dir!==dir){
  if(practice){feedback(g,'Prueba otra vez','miss');return false}
  miss(g,'¡Otro paso!');return false
 }
 const onTime=!practice&&diff<=(g.mode==='turbo'?95:148)
 g.hits++;g.combo++;g.i++;g.missStreak=0
 if(!practice&&(g.combo===5||g.combo===10||g.combo%15===0))g.celebrateAt=g.time
 g.maxCombo=Math.max(g.maxCombo,g.combo)
 g.sceneStats[note.scene].hits++
 if(onTime){g.perfect++;g.sceneStats[note.scene].perfect++}
 else if(!practice){if(g.time<note.t)g.early++;else g.late++}
 if(g.students<PEOPLE)g.students++
 g.boost=g.combo>=10?3:g.combo>=5?2:1
 const reward=(onTime?150:100)*g.boost
 g.points+=reward;g.pose=dir;g.poseAt=g.time
 feedback(g,(onTime?'¡Perfecto!':'¡Bien!')+' +'+reward,onTime?'perfect':'hit')
 if(practice){
  g.energy=clamp(g.energy-7);g.water=clamp(g.water-9)
  if(g.i===g.notes.length)end(g,'ensayo')
 }else{
  g.water=clamp(g.water-.35);g.energy=clamp(g.energy-(g.mode==='turbo'?.72:1.15))
 }
 return true
}
export function refuel(g,kind){
 if(g.phase!=='dance'||!['water','energy'].includes(kind))return false
 const cd=kind+'Until'
 if(g[cd]>g.time)return false
 if(g[kind]>=92){feedback(g,kind==='water'?'¡Sin sed!':'¡Energía llena!','full');return false}
 const water=kind==='water'
 g[kind]=clamp(g[kind]+(water?67:62));g[cd]=g.time+(g.mode==='ensayo'?1600:6500)
 g[kind+'Count']++
 if(g.water>0&&g.energy>0)g.zero=0
 g.pose=water?4:5;g.poseAt=g.time
 feedback(g,water?'¡Qué rica el agua!':'¡Energía extra!',kind)
 return true
}
export function summary(g){
 const precision=Math.round(g.hits*100/g.notes.length)
 const finished=g.reason==='fin',practice=g.reason==='ensayo'
 const stars=practice?0:finished?(precision>=90?3:precision>=75?2:precision>=60?1:0):0
 const title=practice?'¡Ya sabes bailar!':g.reason==='sed'?'¡Franco tiene sed!':g.reason==='cansancio'?'¡Franco necesita energía!':
 stars===3?'¡Clase magistral!':stars?'¡Se prendió la clase!':'¡A practicar!'
 return {precision,stars,title,won:stars>0}
}
