import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,addPlayer,begin,tick,snapshot,gameAction,playerLeft,validSettings} from '../arcade/engine.mjs'
import {footballTeams,FOOTBALL_W,FOOTBALL_L,footballAction} from '../arcade/football.mjs'
import {roomProgress} from '../arcade/progress.mjs'
import {applyAction} from '../hosting/actions.mjs'
const create=(count,size=0,code='LOCAL',duration=90)=>{const r=createMatch({code,seed:100,settings:{mode:'football',footballSize:size,footballTime:duration}});for(let i=0;i<count;i++)addPlayer(r,{id:'p'+i,name:'Jugador '+i,look:{character:'c'+i%40}},0);return r;}
test('auto teams 1v1 to 5v5, odd count bots, remaining players reserve, observers excluded',()=>{
 for(let n=1;n<=30;n++){const r=create(n);if(n===30)r.players[29].footballRole='watch';begin(r,0);let g=r.football;assert.equal(g.size,Math.min(5,Math.ceil((n-(n===30?1:0))/2)));assert.equal(g.seats.length,g.size*2);assert.equal(g.seats.filter(s=>s.team===0).length,g.size);assert.equal(g.seats.filter(s=>s.team===1).length,g.size);assert.equal(g.reserves.length,Math.max(0,n-(n===30?1:0)-10));assert.equal(new Set(g.seats.map(s=>s.id)).size,g.seats.length);}
 const r=create(6,1);begin(r,0);assert.equal(r.football.seats.length,2);assert.equal(r.football.reserves.length,4);assert.equal(snapshot(r,'p5',0).football.role,'reserve');
});
test('late joins watch, observers cannot move or score, no forged goal command',()=>{
 const r=create(11);r.players[10].footballRole='watch';begin(r,0);addPlayer(r,{id:'late',name:'Late'},100);
 assert.equal(snapshot(r,'late',100).football.role,'watch');assert.equal(snapshot(r,'p10',100).football.role,'watch');
 assert.throws(()=>gameAction(r,r.players[10],{type:'football',matchId:r.rounds[0].id,inputSeq:1,dx:1,dz:1},100),/mirando/);
 assert.throws(()=>gameAction(r,r.players[0],{type:'football',matchId:r.rounds[0].id,inputSeq:1,kick:'goal'},100),/inválida/);
 assert.equal(roomProgress(snapshot(r,'p10',100)),null);
});
test('movement, dribble, shot, goal, kickoff, score and authoritative stale input',()=>{
 const r=create(2,1);begin(r,0);tick(r,3000);const g=r.football,p=r.players[0],s=g.seats[0];
 s.x=0;s.z=1;s.fx=0;s.fz=-1;g.seats[1].z=20;const id=r.rounds[0].id;
 footballAction(r,p,{matchId:id,inputSeq:1,dx:0,dz:-1},3000);tick(r,3500);assert(s.z<0);assert(Math.abs(s.x)<=FOOTBALL_W/2);
 footballAction(r,p,{matchId:id,inputSeq:1,dx:1,dz:1},3500);assert.equal(g.inputs[p.id].seq,1);assert.equal(g.inputs[p.id].dx,0);
 s.x=0;s.z=-19;s.fx=0;s.fz=-1;g.ball.owner=p.id;g.ball.x=0;g.ball.z=-20;
 footballAction(r,p,{matchId:id,inputSeq:2,dx:0,dz:-1,kick:'shoot'},3500);tick(r,3900);
 assert.equal(g.score[0],1);assert.equal(g.stats[p.id].goals,1);assert.equal(g.phase,'goal');
 tick(r,7000);assert.equal(g.phase,'playing');assert(Math.abs(g.ball.z)<FOOTBALL_L/2);
});
test('substitute takes disconnected player slot; match stays balanced; reserves gain stats only after play',()=>{
 const r=create(12);begin(r,0);r.players[0].connected=false;tick(r,3000);const g=r.football;assert.equal(g.seats.length,10);assert.equal(snapshot(r,'p10',3000).football.role,'player');assert.equal(snapshot(r,'p0',3000).football.role,'reserve');assert(g.stats.p10.played);
 r.players=r.players.filter(p=>p.id!=='p1');playerLeft(r,3200);assert.equal(g.seats.length,10);assert.equal(snapshot(r,'p11',3200).football.role,'player');
 assert.equal(new Set(g.seats.map(s=>s.id)).size,10);
});
test('both halves, spectator progress excluded, winners earn points and replay settings valid',()=>{
 const r=create(3,1);r.players[2].footballRole='watch';begin(r,0);const g=r.football;
 g.score=[3,1];g.stats.p0.goals=3;g.playMs=44950;g.simAt=4000;g.phase='playing';tick(r,4250);assert.equal(g.phase,'halftime');tick(r,g.until+600);assert.equal(g.half,2);
 g.playMs=89950;g.phase='playing';tick(r,g.simAt+250);assert.equal(r.phase,'results');assert.equal(g.winner,0);assert.equal(r.players[0].score,900);const p=roomProgress(snapshot(r,'p0',100000));assert.equal(p.score,900);assert(p.completed);assert.equal(p.win,true);assert.equal(roomProgress(snapshot(r,'p2',100000)),null);
 assert.equal(validSettings({mode:'football',footballSize:5,footballTime:300}).footballSize,5);assert.equal(validSettings({footballSize:6}).footballSize,undefined);
});
