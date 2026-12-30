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
test('vote rounds use unique prompts; departed votes are excluded and solo games are rejected',()=>{
 const g=vote();tickSocial(g,3000);actionSocial(g,'p0',{kind:'vote',round:0,targetId:'p1'},3500);g.players[0].left=true
 const v=publicSocial(g,'p2',3500).vote;assert.equal(v.submitted,0);
 tickSocial(g,v.voteEnds);assert.equal(publicSocial(g,'p2',v.voteEnds).vote.leaders.length,0);
 assert.throws(()=>vote(true),/amigos/)
 tickSocial(g,g.endAt);assert.equal(g.finished,true)
 assert.equal(new Set(publicSocial(g,'p2',g.endAt).recap.map(x=>x.prompt)).size,4)
})
test('social state survives room JSON serialization and rejects nonfinite timestamps',()=>{
 let g=JSON.parse(JSON.stringify(odd()));
 assert.throws(()=>actionSocial(g,'p0',{kind:'pick',board:0,index:0},NaN),/activa/)
 const b=publicSocial(g,'p0',3000).board;actionSocial(g,'p0',{kind:'pick',board:0,index:different(b)},3000);
 g=JSON.parse(JSON.stringify(g));assert.equal(g.players[0].score,100);assert.equal(publicSocial(g,'p0',3300).board.board,1)
})

test('new odd mix cycles 6 themes without repeats and awards fair deterministic double boards',()=>{
 const g=odd(),themes=new Set(),original=[];
 let t=3000;
 for(let i=0;i<12;i++){
  const a=publicSocial(g,'p0',t).board,b=publicSocial(g,'p1',t).board;
  assert.deepEqual(a,b);themes.add(a.theme);
  assert.equal(a.bonus,i%5===4);assert.ok(a.label);
  const prev=g.players[0].score;
  for(const p of players.slice(0,2))actionSocial(g,p.id,{kind:'pick',board:i,index:different(a)},t);
  const expected=(100+Math.min(250,i*25)+Math.min(90,(a.size-3)*30))*(a.bonus?2:1);
  assert.equal(g.players[0].score-prev,expected);
  assert.equal(g.players[0].last.bonus,a.bonus);
  original.push(a);t+=240;
  if(i%6===5){assert.equal(themes.size,6);themes.clear()}
 }
 const same=odd();
 for(let i=0;i<12;i++){const b=publicSocial(same,'p0',3000+i*240).board;assert.deepEqual(b,original[i]);actionSocial(same,'p0',{kind:'pick',board:i,index:different(b)},3000+i*240)}
})
test('vote game uses four unique themes and never publishes individual live participation scores',()=>{
 const g=vote();tickSocial(g,3000);
 assert.equal(new Set(g.rounds.map(r=>r.theme)).size,4);
 for(const r of g.rounds){
  tickSocial(g,r.at);
  actionSocial(g,'p0',{kind:'vote',round:r.round,targetId:'p2'},r.at+1);
  const other=publicSocial(g,'p1',r.at+1);
  assert.ok(other.vote.icon&&other.vote.label);
  assert.equal(other.vote.submitted,1);
  assert.equal(other.vote.myTarget,null);
  assert.ok(other.players.every(p=>p.score===0&&p.correct===0));
  assert.ok(!('counts' in other.vote));
  tickSocial(g,r.voteEnds);
  const revealed=publicSocial(g,'p1',r.voteEnds);
  assert.deepEqual(revealed.vote.leaders,['p2']);
  assert.ok(revealed.players.every(p=>p.score===0&&p.correct===0));
 }
 tickSocial(g,g.endAt);
 const done=publicSocial(g,'p1',g.endAt);
 assert.equal(done.players.find(p=>p.id==='p0').score,40);
 assert.ok(done.recap.every(r=>r.counts.length===4&&!('ballots' in r)&&r.label));
})
test('legacy active odd state remains valid after upgrade',()=>{
 const g=odd();delete g.socialVersion;
 const board=publicSocial(g,'p0',3000).board;
 assert.equal(board.theme,'emoji');assert.equal(board.bonus,false);
 actionSocial(g,'p0',{kind:'pick',board:0,index:different(board)},3000);
 assert.equal(g.players[0].score,100);
})
