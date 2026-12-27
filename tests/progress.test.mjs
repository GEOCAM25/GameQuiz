import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,addPlayer,begin,tick,answer,snapshot,nextRound,gameAction} from '../arcade/engine.mjs';
import {recordRoomProgress,readProgress,summarizeProgress,recordTableDuel,upsertProgress,progressStatsHTML} from '../arcade/progress.mjs';
function store(initial={}){
 const m=new Map(Object.entries(initial));
 return {get(k,f){return m.has(k)?structuredClone(m.get(k)):f;},set(k,v){m.set(k,structuredClone(v));}};
}
function make(mode,settings={},solo=true,seed=1,t=1000){
 const r=createMatch({code:solo?'SOLO':'QABCD',seed,settings:{mode,count:6,time:15,...settings}});
 addPlayer(r,{id:'a',name:'Ricardo'},t);if(!solo)addPlayer(r,{id:'b',name:'Amigo'},t);
 begin(r,t);return r;
}
const known=s=>summarizeProgress(readProgress(s));
test('quiz begins after a confirmed answer, counts partial rounds, completion once, same state reload, and fresh replay',()=>{
 const db=store(),r=make('trivia');
 let t=r.startedAt;tick(r,t);
 assert.equal(recordRoomProgress(snapshot(r,'a',t),db,t).row,null);
 answer(r,'a',r.rounds[r.index].answer,r.rounds[r.index].id,t+300);
 const first=snapshot(r,'a',t+300);
 recordRoomProgress(first,db,t+300);recordRoomProgress(first,db,t+400);
 assert.equal(known(db).played,1);assert.equal(known(db).rounds,1);assert.equal(known(db).completed,0);
 for(let i=1;i<6;i++){t+=1000;nextRound(r,t);tick(r,r.startedAt);answer(r,'a',r.rounds[r.index].answer,r.rounds[r.index].id,r.startedAt+300);recordRoomProgress(snapshot(r,'a'),db,t);}
 nextRound(r,t+1000);let finished=snapshot(r,'a');recordRoomProgress(finished,db,t+1000);recordRoomProgress(finished,db,t+2000);
 assert.equal(known(db).played,1);assert.equal(known(db).completed,1);assert.equal(known(db).rounds,6);assert.equal(known(db).wins,1);assert.equal(known(db).score,r.players[0].score);assert.equal(known(db).correct,6);
 const newR=make('trivia',{},true,2,t+10000);tick(newR,newR.startedAt);answer(newR,'a',newR.rounds[0].answer,newR.rounds[0].id,newR.startedAt+250);
 recordRoomProgress(snapshot(newR,'a'),db);assert.equal(known(db).played,2);
});
test('Pool: actual completed CPU and group matches keep authoritative score, winner and stable identity',()=>{
 const b=(id,x,y)=>({id,x,y,down:false}),db=store();
 const r=make('pool',{poolVariant:'quick'},true,4);
 const snap0=snapshot(r,'a');assert.equal(recordRoomProgress(snap0,db).row,null);
 r.pool.points[0]=3;r.pool.balls=[b(0,500,220),b(1,500,90),b(2,750,250)];
 gameAction(r,r.players[0],{type:'pool',kind:'shoot',angle:-Math.PI/2,power:.5,seq:r.pool.seq},1000);
 recordRoomProgress(snapshot(r,'a'),db);assert.equal(known(db).played,1);assert.equal(known(db).completed,0);
 tick(r,r.pool.readyAt+1);assert.equal(r.phase,'results');
 recordRoomProgress(snapshot(r,'a'),db);recordRoomProgress(snapshot(r,'a'),db);
 assert.deepEqual([known(db).played,known(db).completed,known(db).wins,known(db).score],[1,1,1,r.players[0].score]);
 assert.equal(snapshot(r,'a').matchId,snap0.matchId);
 const other=make('pool',{poolVariant:'quick'},false,5);
 other.pool.points[0]=3;other.pool.balls=[b(0,500,220),b(1,500,90),b(2,750,250)];
 gameAction(other,other.players[0],{type:'pool',kind:'shoot',angle:-Math.PI/2,power:.5,seq:other.pool.seq},1000);
 tick(other,other.pool.readyAt+1);
 recordRoomProgress(snapshot(other,'a'),db);recordRoomProgress(snapshot(other,'b'),db);
 assert.equal(known(db).completed,3);assert.equal(known(db).wins,2);
});
test('Bowling: lane completion immediately counts before other phones finish; final score updates without duplicating',()=>{
 const r=make('bowling',{bowlingVariant:'quick'},false,6),db=store();let t=1000;
 for(let i=0;i<5;i++){const l=r.bowling.lanes.a;
  gameAction(r,r.players[0],{type:'bowling',seq:l.seq,x:8,angle:0,power:.85,spin:0},t);t=l.shot.readyAt+1;tick(r,t);recordRoomProgress(snapshot(r,'a'),db);
 }
 assert.equal(r.phase,'bowling');assert.equal(r.bowling.lanes.a.done,true);assert.equal(known(db).completed,1);assert.equal(known(db).rounds,3);assert.equal(known(db).score,90);
 for(let i=0;i<6;i++){const l=r.bowling.lanes.b;
  if(l.done)break;
  gameAction(r,r.players[1],{type:'bowling',seq:l.seq,x:38,angle:.12,power:.75,spin:0},t);t=l.shot.readyAt+1;tick(r,t);
 }
 assert.equal(r.phase,'results');recordRoomProgress(snapshot(r,'a'),db);recordRoomProgress(snapshot(r,'a'),db);
 assert.equal(known(db).completed,1);assert.equal(known(db).wins,1);assert.equal(known(db).score,90);
});
test('Online duel: completed rounds and winner are counted, not the size of the deck',()=>{
 const r=make('duel-online',{duelGoal:3},false,7),db=store();
 for(let i=0;i<3;i++){
  tick(r,r.startedAt);gameAction(r,r.players[0],{type:'duelAnswer',roundId:r.rounds[r.index].id,value:r.rounds[r.index].answer},r.startedAt+150);
  tick(r,r.startedAt+400);recordRoomProgress(snapshot(r,'a'),db);tick(r,r.deadline);
 }
 assert.equal(r.phase,'results');recordRoomProgress(snapshot(r,'a'),db);
 assert.deepEqual([known(db).played,known(db).completed,known(db).rounds,known(db).wins,known(db).score],[1,1,3,1,3]);
});
test('legacy results and local duel logs migrate once; no 50-record cap',()=>{
 const localDuel={date:7,names:['Ricardo','Amigo'],scores:[5,3],theme:'mix'};
 const db=store({'gq3-profile':{name:'Ricardo'},'gq3-history':[{date:1,mode:'trivia',score:2400,correct:3,total:6,streak:2}],'gq-duel-results':[localDuel]});
 assert.equal(known(db).played,2);assert.equal(known(db).score,2405);assert.equal(known(db).wins,1);
 recordTableDuel(localDuel,db);assert.equal(known(db).played,2);
 for(let i=0;i<60;i++)upsertProgress({id:'match-'+i,mode:'golf',score:10,total:8,completed:true,date:i+100},db);
 assert.equal(known(db).played,62);assert.equal(known(db).completed,62);
 assert.match(progressStatsHTML(readProgress(db)),/62<\/b>/);
});
test('Practice replay does not inflate progress, and extended match updates same record',()=>{
 const db=store(),r=make('trivia',{practice:true});
 tick(r,r.startedAt);answer(r,'a',r.rounds[0].answer,r.rounds[0].id,r.startedAt+1);recordRoomProgress(snapshot(r,'a'),db);
 assert.equal(known(db).played,0);
 const a={id:'bach-1',mode:'bachillerato',date:1,completed:true,total:5,score:100,win:true};
 upsertProgress(a,db);upsertProgress({...a,completed:false,total:6,score:150},db);assert.equal(known(db).completed,1);
 upsertProgress({...a,total:8,score:200},db);assert.equal(known(db).played,1);assert.equal(known(db).rounds,8);assert.equal(known(db).score,200);
});
