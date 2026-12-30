// Deterministic synthetic attention/latency models, not human playtests.
import {createSocial,actionSocial,publicSocial,tickSocial} from '../arcade/rush-social.mjs';
import {oddHash} from '../arcade/odd-puzzles.mjs';
const rounds=Number(process.argv[2])||300;
const policies=[
 {name:'azar',delay:90,accuracy:0,scale:0},
 {name:'casual',delay:780,accuracy:.84,scale:110},
 {name:'cuidadoso',delay:1150,accuracy:.97,scale:100},
 {name:'experto',delay:410,accuracy:.995,scale:55}
];
function random(seed){let n=seed;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
function run(version,seed,p){
 const start=1000,end=31000,g=createSocial('odd',[{id:'p',name:'QA'}],seed,start,end,true,version);
 const r=random(oddHash(seed+':'+p.name));let time=start;
 while(time<end){
  const s=publicSocial(g,'p',time),b=s.board;if(!b)break;
  const answer=b.tiles.findIndex(x=>b.tiles.filter(y=>y===x).length===1);
  const candidates=b.tiles.map((_,i)=>i).filter(i=>!s.my.misses?.includes(i)),incorrect=candidates.filter(i=>i!==answer);
  const index=p.accuracy===0?candidates[Math.floor(r()*candidates.length)]:r()<Math.max(.4,p.accuracy-(b.size-3)*.018)?answer:incorrect.length?incorrect[Math.floor(r()*incorrect.length)]:answer;
  time=Math.max(time,s.my.readyAt)+Math.round(p.delay+(b.size-3)*p.scale+r()*90);
  if(time>=end)break;
  actionSocial(g,'p',{kind:'pick',board:b.board,index,attempt:s.my.attempt},time);
 }
 tickSocial(g,end);const a=g.players[0];return {score:a.score,correct:a.correct,wrong:a.wrong,streak:a.bestStreak,accuracy:a.correct+a.wrong?100*a.correct/(a.correct+a.wrong):0};
}
for(const version of [2,3])for(const p of policies){
 const rows=Array.from({length:rounds},(_,i)=>run(version,i+1,p)),avg=k=>Math.round(rows.reduce((s,x)=>s+x[k],0)*100/rounds)/100;
 console.log(JSON.stringify({version,policy:p.name,rounds,score:avg('score'),correct:avg('correct'),wrong:avg('wrong'),streak:avg('streak'),accuracy:avg('accuracy'),min:Math.min(...rows.map(x=>x.score)),max:Math.max(...rows.map(x=>x.score))}));
}
