// Synthetic comparison, not human playtests; seeded safety/greedy policies.
import assert from 'node:assert/strict';
import {SERPENT_MAPS,SERPENT_SPEEDS,createSerpentOnline,tickSerpentOnline,inputSerpentOnline,serpentScore,serpentDelay} from '../arcade/serpent-modern.mjs';
const balanced=process.argv[3]==='balanced',seeds=Number(process.argv[2])||80,cols=24,rows=16,vec=[[0,-1],[1,0],[0,1],[-1,0]];
const seats=[{id:'a'},{id:'b'}],start=1000,end=start+120000;
function rng(seed){let n=seed>>>0;return()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
function next(k,d,wrap){let x=k%cols+vec[d][0],y=Math.floor(k/cols)+vec[d][1];if(wrap){x=(x+cols)%cols;y=(y+rows)%rows}return x<0||x>=cols||y<0||y>=rows?-1:y*cols+x}
function dist(a,b,wrap){let x=Math.abs(a%cols-b%cols),y=Math.abs(Math.floor(a/cols)-Math.floor(b/cols));if(wrap){x=Math.min(x,cols-x);y=Math.min(y,rows-y)}return x+y}
function choose(m,seat,kind,r){
 const s=m.board.snakes[seat],d=s.queue.at(-1)??s.dir,options=[d,(d+1)%4,(d+3)%4],wrap=SERPENT_MAPS[m.theme].wrap;
 if(kind==='azar')return options[Math.floor(r()*options.length)];
 const used=new Set([...s.walls,...m.board.snakes.flatMap(t=>t.body.slice(0,-1))]);
 const q=options.map(o=>{const dest=next(s.body[0],o,wrap);if(dest<0||used.has(dest))return [o,-10000];let score=-Math.min(...m.board.fruits.map(k=>dist(dest,k,wrap)))+r()*.15;
  if(kind==='cuidadoso'){const neighbors=vec.map((_,i)=>next(dest,i,wrap)).filter(k=>k>=0&&!used.has(k));score+=neighbors.length*1.3;if(m.warning?.cells.includes(dest))score-=8}
  return [o,score]});
 q.sort((a,b)=>b[1]-a[1]);return q[0][0]
}
for(const theme of Object.keys(SERPENT_MAPS))for(const speed of Object.keys(SERPENT_SPEEDS)){
 const sum={matches:0,food:[0,0],gold:[0,0],wins:[0,0],ties:0,walls:0,steps:0,ends:{vidas:0,tiempo:0}};
 for(let i=0;i<seeds;i++){
  const g=createSerpentOnline('snake-online',seats,i+1,start,end,{theme,speed}),r=rng(i+99);let tick=0;
  while(!g.finished){if(g.next>end){tickSerpentOnline(g,end);break}const m=g.match,now=Math.max(start,g.next-1);
   for(let j=0;j<2;j++){let kind=balanced?'cuidadoso':(i+j)%2?'cuidadoso':'azar',dir=choose(m,j,kind,r);if(m.board.snakes[j].dir!==dir)inputSerpentOnline(g,seats[j].id,{kind:'turn',dir,epoch:m.epoch,seq:m.turnSeq[j],step:m.steps},now)}
   tickSerpentOnline(g,Math.min(end,g.next));tick++;assert.ok(tick<=810);
   assert.ok(m.board.fruits.length<=6&&new Set(m.board.fruits).size===m.board.fruits.length);assert.ok(m.board.snakes[0].walls.length<=48);
   assert.ok(m.board.snakes[0].walls.every(k=>m.board.snakes[0].walls.includes(383-k)));
   assert.ok(m.lives.every(v=>v>=0&&v<=3));if(!g.finished)assert.ok(m.board.fruits.length===6);
  }
  const m=g.match;sum.matches++;sum.steps+=m.steps;sum.walls+=m.landedObstacles;sum.ends[g.endReason]++;
  for(let j=0;j<2;j++){const ix=(i+j)%2;sum.food[ix]+=m.food[j];sum.gold[ix]+=m.gold[j];if(g.winners.length===1&&g.winners[0]===seats[j].id)sum.wins[ix]++;assert.equal(g.players[j].score,serpentScore(m,j));}
  if(g.winners.length===2)sum.ties++;
 }
 console.log(JSON.stringify({theme,speed,policy:balanced?'cuidadoso vs cuidadoso':'azar vs cuidadoso',...sum,avgFood:sum.food.map(n=>+(n/seeds).toFixed(2)),avgSteps:+(sum.steps/seeds).toFixed(1),avgWalls:+(sum.walls/seeds).toFixed(1)}));
}
