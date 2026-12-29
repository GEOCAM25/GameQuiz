import test from 'node:test'
import assert from 'node:assert/strict'
import {createSocial,actionSocial,tickSocial,publicSocial} from '../arcade/rush-social.mjs'

const players=Array.from({length:4},(_,i)=>({id:'p'+i,name:'Jugador '+i,look:{character:'c'+i}}))
const odd=(n=2)=>createSocial('odd',players.slice(0,n),42,3000,33000,n===1)
const vote=(solo=false)=>createSocial('vote',players.slice(0,solo?1:4),42,3000,63000,solo)
function different(b){const count=new Map();b.tiles.forEach(t=>count.set(t,(count.get(t)||0)+1));assert.equal(count.size,2);assert.equal([...count.values()].filter(x=>x===1).length,1);return b.tiles.findIndex(t=>count.get(t)===1)}
test('odd has a deterministic, fair board sequence, no answer/seed in snapshot, progressively increases grid',()=>{
 const g=odd(),now=3000;
 assert.equal(publicSocial(g,'p0',now-1).board,null)
 let t=now,lastSize=0
 for(let i=0;i<13;i++){
  const a=publicSocial(g,'p0',t),b=publicSocial(g,'p1',t);
  assert.ok(a.board.size>=lastSize);lastSize=a.board.size
  assert.ok(!('seed' in a)&&!('answer' in a.board)&&!('boardNo' in a.players[0]))
  assert.deepEqual(a.board,b.board)
  const index=different(a.board);for(const p of players.slice(0,2))actionSocial(g,p.id,{kind:'pick',board:i,index},t);
  t+=240
 }
 assert.equal(g.players[0].correct,13);assert.equal(g.players[1].correct,13);
 assert.equal(g.players[0].score,g.players[1].score)
 assert.equal(lastSize,6)
 tickSocial(g,33000);assert.equal(g.finished,true);assert.deepEqual(g.winners,['p0','p1'])
})
test('odd penalizes wrong guesses, rejects duplicates, stale or malformed actions, and never accepts post-deadline',()=>{
 const g=odd(),a=publicSocial(g,'p0',3000),answer=different(a.board);
 assert.throws(()=>actionSocial(g,'unknown',{kind:'pick',board:0,index:answer},3000),/inválida/)
 assert.throws(()=>actionSocial(g,'p0',{kind:'pick',board:0,index:-1},3000),/no existe/)
 actionSocial(g,'p0',{kind:'pick',board:0,index:answer},3000)
 assert.equal(g.players[0].score,100);assert.equal(g.players[0].streak,1)
 assert.throws(()=>actionSocial(g,'p0',{kind:'pick',board:0,index:answer},3200),/cambió/)
 const b=publicSocial(g,'p0',3200);actionSocial(g,'p0',{kind:'pick',board:1,index:(different(b.board)+1)%b.board.tiles.length},3200)
 assert.equal(g.players[0].score,60);assert.equal(g.players[0].streak,0)
 assert.throws(()=>actionSocial(g,'p0',{kind:'pick',board:1,index:different(b.board)},3201),/Espera/)
 assert.throws(()=>actionSocial(g,'p0',{kind:'pick',board:1,index:different(b.board)},33000),/activa/)
 tickSocial(g,33000);assert.deepEqual(g.winners,['p0'])
})
test('odd excludes departed players from actions and rankings',()=>{
 const g=odd();const b=publicSocial(g,'p0',3000).board;
 actionSocial(g,'p0',{kind:'pick',board:0,index:different(b)},3000);
 g.players[0].left=true;
 assert.throws(()=>actionSocial(g,'p0',{kind:'pick',board:1,index:0},4000),/inválida/);
 tickSocial(g,33000);assert.equal(g.winners.length,0)
})
test('vote ballots are genuinely anonymous to other players until reveal and no names of voters ever leak',()=>{
 const g=vote();tickSocial(g,3000);
 const v=publicSocial(g,'p0',3000).vote;
 assert.equal(v.stage,'vote');assert.ok(v.prompt);
 assert.ok(!('counts' in v)&&!('leaders' in v));
 actionSocial(g,'p0',{kind:'vote',round:0,targetId:'p2'},3100);
 let own=publicSocial(g,'p0',3100),other=publicSocial(g,'p1',3100);
 assert.equal(own.vote.myTarget,'p2');assert.equal(other.vote.myTarget,null);
 assert.equal(other.vote.submitted,1);assert.ok(!('counts' in other.vote)&&!('rounds' in other));
 assert.throws(()=>actionSocial(g,'p0',{kind:'vote',round:0,targetId:'p1'},3200),/una vez/)
 assert.throws(()=>actionSocial(g,'p1',{kind:'vote',round:0,targetId:'wrong'},3200),/válido/)
 actionSocial(g,'p1',{kind:'vote',round:0,targetId:'p2'},3200);
 tickSocial(g,v.voteEnds)
 const revealed=publicSocial(g,'p3',v.voteEnds).vote;
 assert.equal(revealed.stage,'reveal');
 assert.deepEqual(revealed.leaders,['p2']);assert.equal(revealed.counts.find(x=>x.id==='p2').count,2)
 assert.ok(!('ballots' in revealed))
 assert.throws(()=>actionSocial(g,'p2',{kind:'vote',round:0,targetId:'p0'},v.voteEnds),/cerró/)
 tickSocial(g,g.endAt);assert.equal(g.finished,true);assert.deepEqual(g.winners,[])
 const recap=publicSocial(g,'p0',g.endAt).recap;assert.equal(recap.length,4);assert.ok(recap.every(r=>!('ballots' in r)))
})
test('vote rounds use unique prompts; departed votes are excluded and bots vote without client actions',()=>{
 const g=vote();tickSocial(g,3000);actionSocial(g,'p0',{kind:'vote',round:0,targetId:'p1'},3500);g.players[0].left=true
 const v=publicSocial(g,'p2',3500).vote;assert.equal(v.submitted,0);
 tickSocial(g,v.voteEnds);assert.equal(publicSocial(g,'p2',v.voteEnds).vote.leaders.length,0);
 const s=vote(true);assert.equal(s.players.length,4);assert.equal(s.players.filter(p=>p.bot).length,3)
 tickSocial(s,s.endAt);assert.equal(s.finished,true);const ss=publicSocial(s,'p0',s.endAt)
 assert.equal(new Set(ss.recap.map(x=>x.prompt)).size,4);
 assert.ok(ss.recap.every(r=>r.counts.reduce((sum,x)=>sum+x.count,0)===3));
 assert.ok(s.players.filter(p=>p.bot).every(p=>p.correct===4&&p.score===40))
})
test('social state survives room JSON serialization and rejects nonfinite timestamps',()=>{
 let g=JSON.parse(JSON.stringify(odd()));
 assert.throws(()=>actionSocial(g,'p0',{kind:'pick',board:0,index:0},NaN),/activa/)
 const b=publicSocial(g,'p0',3000).board;actionSocial(g,'p0',{kind:'pick',board:0,index:different(b)},3000);
 g=JSON.parse(JSON.stringify(g));assert.equal(g.players[0].score,100);assert.equal(publicSocial(g,'p0',3300).board.board,1)
})
