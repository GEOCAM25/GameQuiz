const vectors=[[0,-1],[1,0],[0,1],[-1,0]]
export const cols=24,rows=16
export const snakeModes={classic:'Clásico',wrap:'Sin bordes',maze:'Laberinto'}
export const snakeSpeeds={easy:270,normal:220,turbo:165}
function wallsFor(mode){
 if(mode!=='maze')return []
 // Symmetrical corridors, generous openings, no dead-end box around the spawn.
 const walls=[]
 for(const y of [3,12])for(const x of [3,4,5,6,17,18,19,20])walls.push(y*cols+x)
 for(const x of [4,19])for(const y of [5,6,10,11])walls.push(y*cols+x)
 return walls
}
function spawn(s,rng){
 const occupied=new Set([...s.body,...s.walls])
 const free=[]
 for(let i=0;i<cols*rows;i++)if(!occupied.has(i))free.push(i)
 if(!free.length){s.over=true;s.won=true;return -1}
 return free[Math.min(free.length-1,Math.floor(rng()*free.length))]
}
export function freshSnake(mode='classic'){
 if(!Object.hasOwn(snakeModes,mode))mode='classic'
 return {body:[202,201,200,199],food:208,dir:1,queue:[],points:0,eaten:0,over:false,won:false,mode,walls:wallsFor(mode),gold:false,streak:0,lastGain:0}
}
export function snakeDelay(s,difficulty='normal'){
 return Math.max(difficulty==='easy'?104:76,(snakeSpeeds[difficulty]||220)-Math.floor(s.eaten/4)*13)
}
export function turnSnake(s,dir){
 const last=s.queue.at(-1)??s.dir
 if(s.queue.length<2&&vectors[dir]&&(last+dir)%2!==0)s.queue.push(dir)
}
export function advanceSnake(s,rng=Math.random){
 if(s.over)return
 s.dir=s.queue.shift()??s.dir
 const [dx,dy]=vectors[s.dir],h=s.body[0]
 let x=h%cols+dx,y=Math.floor(h/cols)+dy
 if(s.mode==='wrap'){x=(x+cols)%cols;y=(y+rows)%rows}
 const cell=y*cols+x,ate=cell===s.food
 if(x<0||x>=cols||y<0||y>=rows||s.walls.includes(cell)||s.body.slice(0,ate?undefined:-1).includes(cell)){s.over=true;return}
 if(!ate)s.body.pop()
 s.body.unshift(cell)
 if(ate){
   s.eaten++;s.lastGain=s.gold?30:10;s.points+=s.lastGain;s.food=spawn(s,rng);
   // Every fifth fruit is a visible golden bonus, worth three times normal.
   s.gold=s.eaten%5===4&&!s.won
 }
}

export function snakeDuel(mode='classic'){
 const a=freshSnake(mode),b=freshSnake(mode)
 a.body=[149,148,147,146]
 b.body=[234,235,236,237];b.dir=3
 return {snakes:[a,b],fruits:[155,228],eaten:0,over:false,winner:null,reason:''}
}
// Resolve both moves against the same board. A tail moves away unless its owner eats.
export function advanceDuel(game,rng=Math.random){
 if(game.over)return
 const {snakes,fruits}=game
 const next=snakes.map(s=>{
   s.dir=s.queue.shift()??s.dir
   const [dx,dy]=vectors[s.dir]
   let x=s.body[0]%cols+dx,y=Math.floor(s.body[0]/cols)+dy
   if(s.mode==='wrap'){x=(x+cols)%cols;y=(y+rows)%rows}
   if(x<0||x>=cols||y<0||y>=rows)return -1
   return x+y*cols
 })
 const eating=next.map(k=>fruits.includes(k))
 const occupied=new Set([...snakes[0].walls,...snakes.flatMap((s,i)=>eating[i]?s.body:s.body.slice(0,-1))])
 const crashed=next.map(k=>k<0||occupied.has(k)||next[0]===next[1])
 if(crashed.some(Boolean)){
   game.winner=crashed[0]===crashed[1]?null:crashed[0]?1:0
   game.over=true;game.reason='Choque'
   return
 }
 snakes.forEach((s,i)=>{
   s.body.unshift(next[i])
   if(!eating[i])s.body.pop()
   else {s.eaten++;game.eaten++;fruits.splice(fruits.indexOf(next[i]),1)}
 })
 const winners=snakes.map(s=>s.eaten>=5)
 if(winners.some(Boolean)){
   game.winner=winners[0]===winners[1]?null:winners[0]?0:1
   game.over=true;game.reason='Cinco manzanas'
   return
 }
 while(fruits.length<2)fruits.push(spawn({body:snakes.flatMap(s=>s.body).concat(fruits),walls:snakes[0].walls},rng))
}
