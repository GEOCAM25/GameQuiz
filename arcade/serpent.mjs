import {snakeDuel,advanceDuel,turnSnake,cols} from './snake.mjs'
import {createSerpentOnline,tickSerpentOnline,inputSerpentOnline,publicSerpent} from './serpent-modern.mjs';

// Between lives the board keeps its obstacles. The two start lanes stay clear.
const reserve=new Set([5,6,7,8,9,10].flatMap(y=>Array.from({length:24},(_,x)=>y*cols+x)))
export function matchSnake(mode='classic'){
 const board=snakeDuel(mode)
 board.fruits.push(57,326,182,201)
 return {mode,board,lives:[3,3],food:[0,0],steps:0,ended:false,hit:[],winner:null}
}
function obstacle(m,rng){
 const {snakes,fruits}=m.board
 const used=new Set([...reserve,57,326,...fruits,...snakes[0].walls,...snakes.flatMap(s=>s.body)])
 const options=[]
 for(let j=25;j<359;j++)if(!used.has(j)&&!snakes.some(s=>Math.abs(s.body[0]%cols-j%cols)+Math.abs(Math.floor(s.body[0]/cols)-Math.floor(j/cols))<4))options.push(j)
 if(options.length&&snakes[0].walls.length<48){
  const cell=options[Math.floor(rng()*options.length)]
  for(const s of snakes)s.walls.push(cell)
 }
}
export function movePair(m,rng=Math.random){
 if(m.ended)return
 const g=m.board
 m.hit=[]
 advanceDuel(g,rng)
 if(g.over&&g.reason==='Choque'){
  m.hit=g.winner===null?[0,1]:[1-g.winner]
  for(const i of m.hit)m.lives[i]--
  if(m.lives.includes(0)){
   m.ended=true;m.winner=m.lives[0]===m.lives[1]?null:m.lives[0]>m.lives[1]?0:1
  }else{
   const next=matchSnake(m.mode).board
   for(const s of next.snakes)s.walls=[...g.snakes[0].walls]
   m.board=next
  }
 }else{
  g.snakes.forEach((s,i)=>{m.food[i]+=s.eaten;s.eaten=0})
 }
 if(++m.steps%17===0)obstacle(m,rng)
}
export function onlinePair(mode,players,seed,startAt,endAt,solo=false,config){
 if(config?.version===2)return createSerpentOnline(mode,players,seed,startAt,endAt,config);
 return {mode,players,seq:0,startAt,endAt,next:startAt+320,match:matchSnake(),finished:false}
}
export function pairTick(g,t){
 if(g.serpentRules===2)return tickSerpentOnline(g,t);
 while(!g.finished&&g.next<=t){
  movePair(g.match)
  g.seq++
  g.players.forEach((p,i)=>{p.correct=g.match.food[i];p.score=p.correct*10+100*(3-g.match.lives[1-i])})
  g.next+=g.match.hit.length?2600:Math.max(235,320-4*g.match.board.eaten)
  if(g.match.ended){
   g.finished=true;const i=g.match.winner
   if(i!==null)g.players[i].score+=500
   g.winners=i===null?g.players.map(p=>p.id):[g.players[i].id]
  }
 }
}
export function pairInput(g,id,a,now){
 if(g.serpentRules===2)return inputSerpentOnline(g,id,a,now);
 if(a.kind!=='turn'||![0,1,2,3].includes(a.dir))throw Error('Dirección inválida')
 const i=g.players.findIndex(p=>p.id===id)
 if(i<0)throw Error('No participas en este duelo')
 turnSnake(g.match.board.snakes[i],a.dir);g.seq++
}
export function pairPublic(g,id){
 if(g.serpentRules===2)return publicSerpent(g,id);
 return {players:g.players,match:{...g.match,board:{...g.match.board,snakes:g.match.board.snakes.map(({queue,...s})=>s)}},next:g.next}
}
