// Pure rules shared by touch, keyboard and the replay tests.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export const cups=[
 {name:'Barrio',pace:1.48,reach:.26,need:3},
 {name:'Puerto',pace:1.92,reach:.33,need:3},
 {name:'Gran final',pace:2.36,reach:.40,need:4}
]
export function shootout(level=0){
 return {level:Number.isInteger(level)&&cups[level]?level:0,goals:0,streak:0,score:0,shots:[],bonus:0}
}
// x is measured from the centre in half-goal widths. y runs from bar to grass.
export function keeperAt(state,seconds){
 return .54*Math.sin(seconds*cups[state.level].pace+state.shots.length*1.97)
}
const marks=[[-.74,.24],[.75,.76],[.72,.21],[-.72,.74],[0,.22]]
export function targetAt(state){
 const [x,y]=marks[(state.shots.length+2*state.level)%marks.length]
 return {x,y}
}
export function kick(state,x,y,seconds){
 if(state.shots.length>=5||![x,y,seconds].every(Number.isFinite))return null
 const cup=cups[state.level],start=keeperAt(state,seconds),mark=targetAt(state)
 // A keeper already moving across goal cannot reverse at full speed for a high chip.
 const heightFactor=clamp(.6+y,.68,1)
 const reach=(cup.reach+.045*state.streak*Math.min(1,Math.abs(x)*2))*heightFactor
 const end=start+clamp(x-start,-reach,reach)
 const outside=Math.abs(x)>1||y<0||y>1
 const post=!outside&&(Math.abs(x)>.957||y<.062)
 // Gloves can extend farther at shoulder height. High corners take precision.
 const saved=!outside&&!post&&Math.abs(x-end)<=.215-.09*Math.abs(y-.5)
 const goal=!outside&&!post&&!saved
 const bonus=goal&&Math.hypot((x-mark.x)*1.25,y-mark.y)<.175
 const points=goal?100+state.streak*20+(bonus?80:0):0
 return {x,y,start,end,points,goal,bonus,outcome:outside?'¡Fuera!':post?'¡Al palo!':saved?'¡Atajó!':bonus?'¡Gol de oro!':'¡Gooool!'}
}
export function settleKick(state,shot){
 if(!shot||state.shots.length>=5||state.shots.includes(shot))return state
 return {...state,shots:[...state.shots,shot],goals:state.goals+Number(shot.goal),
  streak:shot.goal?state.streak+1:0,score:state.score+shot.points,bonus:state.bonus+Number(shot.bonus)}
}
export const toppings=['Salame','Champiñón','Aceituna','Albahaca','Ají']
export const customers=['Lila','Tomás','Paz','Santi','Emi','Cami']
export function tickets(random=Math.random){
 const seen=new Set()
 return [2,2,3,3,4,4].map(count=>{
  const choices=[]
  for(let bits=1;bits<32;bits++){
   const ids=toppings.map((_,i)=>i).filter(i=>bits&(1<<i))
   if(ids.length===count&&!seen.has(bits))choices.push({bits,ids})
  }
  const pick=choices[Math.min(choices.length-1,Math.floor(random()*choices.length))]
  seen.add(pick.bits)
  return pick.ids
 })
}
export function kitchen(mode='normal',random){
 return {mode:mode==='libre'?'libre':'normal',orders:tickets(random),index:0,score:0,perfect:0,streak:0,selected:[],stage:'prep'}
}
export function selectTopping(state,id){
 if(state.stage!=='prep'||!Number.isInteger(id)||id<0||id>=toppings.length)return state
 return {...state,selected:state.selected.includes(id)?state.selected.filter(x=>x!==id):[...state.selected,id]}
}
export function checkOrder(state){
 const order=state.orders[state.index]
 if(!order)return null
 const missing=order.filter(i=>!state.selected.includes(i)),extra=state.selected.filter(i=>!order.includes(i))
 return {missing,extra,ok:!extra.length&&!missing.length}
}
export function bake(state){
 return state.stage==='prep'&&checkOrder(state)?.ok?{...state,stage:'oven'}:state
}
// Reflect continuously at each end of the oven gauge. Pauses use the feed clock.
export function heat(state,elapsed){
 const period=1750-state.index*105
 const position=1-Math.abs(1-(Math.max(0,elapsed)/period)%2)
 const center=[.5,.67,.37,.57,.31,.72][state.index]??.5
 const radius=.155-.013*state.index
 return {position,center,radius,perfect:Math.abs(position-center)<=radius}
}
export function serve(state,elapsed){
 if(state.stage!=='oven'||!Number.isFinite(elapsed)||elapsed<0)return state
 const perfect=state.mode==='libre'||heat(state,elapsed).perfect
 const streak=perfect?state.streak+1:0
 const gain=perfect?150+20*(streak-1):65
 return {...state,stage:'served',gain,streak,score:state.score+gain,perfect:state.perfect+Number(perfect)}
}
export function nextTicket(state){
 if(state.stage!=='served')return state
 const index=state.index+1
 return {...state,index,stage:index===state.orders.length?'end':'prep',selected:[]}
}
// Isolate local high scores by account, game and difficulty.
export function pulseKey(game,mode,scope){
 return 'pulse-v2-'+game+'-'+mode+'-'+(scope||'guest')
}
export function safeBest(value){
 return Number.isSafeInteger(value)&&value>=0&&value<=100000?value:0
}
