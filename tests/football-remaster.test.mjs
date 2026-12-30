import test from 'node:test';import assert from 'node:assert/strict';
import {createMatch,addPlayer,begin,tick,snapshot,gameAction,validSettings} from '../arcade/engine.mjs'
import {footballTeams,footballAction,footballTeamAction} from '../arcade/football.mjs'
import {FOOTBALL_ARENAS,FOOTBALL_CPU,footballCameraInput} from '../arcade/football-modern.mjs'
import {FOOTBALL_BALL_MODEL,FOOTBALL_BALL_LOW} from '../arcade/football-ball-model.mjs'
const create=(count=2,size=1,settings={})=>{const room=createMatch({code:'QAFOOT',seed:123,settings:{mode:'football',footballSize:size,footballTime:90,...settings}});for(let i=0;i<count;i++)addPlayer(room,{id:'p'+i,name:'QA '+i},0);return room}
const go=(r)=>{begin(r,0);tick(r,3000);return r.football}
const act=(r,i,a,at)=>footballAction(r,r.players[i],{matchId:r.rounds[0].id,inputSeq:a.inputSeq??1,dx:0,dz:0,...a},at)
test('Blender football has 32 original curved panels, high and low geometry, positive winding and unit normals',()=>{
 for(const [i,model] of [FOOTBALL_BALL_MODEL,FOOTBALL_BALL_LOW].entries()){
  assert.equal(model.length,2);let tris=0;
  for(const m of model){assert.equal(m.position.length,m.normal.length);assert.equal(m.position.length%3,0);assert.equal(m.index.length%3,0);assert.ok(m.index.every(k=>Number.isInteger(k)&&k>=0&&k<m.position.length/3));tris+=m.index.length/3;
   for(let n=0;n<m.position.length;n+=3){assert.ok(Math.abs(Math.hypot(...m.position.slice(n,n+3))-.46)<.00003);assert.ok(Math.abs(Math.hypot(...m.normal.slice(n,n+3))-1)<.00003)}
   for(let k=0;k<m.index.length;k+=3){const [a,b,c]=m.index.slice(k,k+3).map(n=>m.position.slice(n*3,n*3+3));const u=b.map((v,j)=>v-a[j]),v=c.map((x,j)=>x-a[j]);const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];assert.ok(cross.reduce((n,x,j)=>n+x*a[j],0)>0)}
  }
  assert.equal(tris,i===0?1620:180)
 }
});
test('preferences fill teams without exceeding capacity; host can assign teammates and nobody else can',()=>{
 const r=create(8,2);footballTeamAction(r,r.players[0],{targetId:'p1',team:0});footballTeamAction(r,r.players[0],{targetId:'p2',team:1});footballTeamAction(r,r.players[3],{team:1});
 assert.throws(()=>footballTeamAction(r,r.players[3],{targetId:'p1',team:1}),/anfitrión/);
 const g=footballTeams(r.players,2);assert.equal(g.seats.filter(p=>p.team===0).length,2);assert.equal(g.seats.find(p=>p.id==='p2').team,1);assert.equal(g.seats.find(p=>p.id==='p3').team,1);
 assert.equal(new Set(g.seats.map(p=>p.id)).size,4);assert.equal(g.reserves.length,4);begin(r,0);assert.throws(()=>footballTeamAction(r,r.players[0],{team:1}),/antes/);
});
test('stadium, CPU selection and camera direction are bounded and deterministic',()=>{
 assert.equal(Object.keys(FOOTBALL_ARENAS).length,3);assert.equal(Object.keys(FOOTBALL_CPU).length,3);let r=create(1,2,{footballPitch:'night',footballDifficulty:'hard'});let g=go(r);assert.equal(g.pitch,'night');assert.equal(g.difficulty,'hard');assert.equal(snapshot(r,'p0').football.rules,2);
 assert.equal(validSettings({footballPitch:'bad',footballDifficulty:'unknown'}).footballPitch,undefined);
 assert.deepEqual(footballCameraInput(1,0,true),{dx:0,dz:-1});assert.deepEqual(footballCameraInput(0,-1,true),{dx:-1,dz:-0});assert.deepEqual(footballCameraInput(.4,-.6,false,true),{dx:-.4,dz:.6})
});
test('kickoff blocks premature input; shot charge clamps and lob creates height, lands and records shot',()=>{
 const r=create();begin(r,0);assert.throws(()=>act(r,0,{kick:'shoot'},1000),/saque/);tick(r,3000);const g=r.football,s=g.seats[0];s.x=0;s.z=0;s.fx=0;s.fz=-1;g.ball.owner=s.id;g.seats[1].z=20;act(r,0,{kick:'lob',charge:5},3000);tick(r,3500);
 assert.equal(g.stats.p0.shots,1);assert.ok(g.ball.y>1.4&&g.ball.y<3);assert.equal(g.inputs.p0.charge,1);tick(r,5000);assert.ok(g.ball.y>=.62&&g.ball.y<=3);
});
test('possession and sprint metrics are tracked only on field; tackles lock briefly and preserve balanced seats',()=>{
 const r=create(2);const g=go(r),s=g.seats[0],b=g.seats[1];s.x=0;s.z=0;b.x=0;b.z=1.6;g.ball.owner=s.id;g.ball.tackleLockUntil=0;
 act(r,1,{kick:'tackle'},3000);tick(r,3150);assert.equal(g.ball.owner,b.id);assert.equal(g.stats.p1.tackles,1);
 act(r,0,{kick:'tackle'},3150);tick(r,3300);assert.equal(g.ball.owner,b.id);assert.equal(g.stats.p0.tackles,0);
 act(r,1,{inputSeq:2,dx:1,dz:0,sprint:true},3300);tick(r,3900);assert.ok(g.stats.p1.playMs>0&&g.stats.p1.distance>0&&g.stats.p1.sprintMs>0&&g.stats.p1.possessionMs>0);assert.ok(g.stats.p1.sprintMs<=g.stats.p1.playMs);
});
test('CPU match remains bounded with honest stats at every difficulty and 5v5 teams',()=>{
 for(const difficulty of Object.keys(FOOTBALL_CPU)){const r=create(1,5,{footballDifficulty:difficulty}),g=go(r);for(let ms=3400;ms<=48000;ms+=400)tick(r,ms);assert.equal(g.seats.length,10);assert.ok(g.seats.every(s=>Number.isFinite(s.x)&&Number.isFinite(s.z)&&s.stamina>=0&&s.stamina<=1&&Math.abs(s.x)<=16&&Math.abs(s.z)<=24));assert.ok(Number.isFinite(g.ball.y));assert.ok(g.playMs>10000);assert.ok(g.stats.p0.playMs>0)}
});
import {footballStatsOf,normalizeFootballStats,footballAchievementMedals,accumulateFootballStats} from '../arcade/football-progress.mjs'
import {roomProgress} from '../arcade/progress.mjs'
test('finished modern football computes honest stats and does not credit an idle player',()=>{
 const r=create(2);const g=go(r);g.score=[3,0];const a=g.stats.p0;Object.assign(a,{goals:3,shots:5,assists:0,passes:8,passesCompleted:5,tackles:4,saves:1,playMs:85000,possessionMs:18000,sprintMs:9000,distance:250});
 g.playMs=90000;g.phase='playing';g.half=2;tick(r,g.simAt+200);
 const s=snapshot(r,'p0'),stats=footballStatsOf(s);assert.equal(s.phase,'results');assert.equal(stats.points,900);assert.equal(stats.win,true);assert.equal(roomProgress(s).score,900);
 assert.equal(roomProgress(snapshot(r,'p1')),null);assert.equal(r.players[1].score,0);assert.equal(normalizeFootballStats({...stats,passesCompleted:99}),null);assert.equal(normalizeFootballStats({...stats,points:99999}),null);assert.equal(normalizeFootballStats({...stats,scoreline:[0,3]}),null);assert.equal(normalizeFootballStats({...stats,private:'raw profile'}).private,undefined);
 let summary=accumulateFootballStats({mode:'football'},{completed:true,footballStats:stats});assert.equal(summary.footballGoals,3);assert.equal(summary.footballSaves,1);assert.ok(footballAchievementMedals(summary).some(m=>m.name.includes('Hat-trick')));
});

test('chosen team takes precedence over an automatic seat, and reserves remain balanced when possible',()=>{
 const r=create(6,2);r.players[2].footballTeam=0;r.players[3].footballTeam=0;r.players[4].footballTeam=1;r.players[5].footballTeam=0;
 const g=footballTeams(r.players,2);assert.deepEqual(g.seats.filter(s=>s.team===0).map(s=>s.id),['p2','p3']);assert.deepEqual(g.seats.filter(s=>s.team===1).map(s=>s.id),['p0','p1']);assert.deepEqual(g.reserves,[{id:'p4',team:1},{id:'p5',team:0}]);
});
import {footballPassTarget} from '../arcade/football-modern.mjs'
test('passing preview and server favor an open teammate rather than a blocked lane',()=>{
 const p={id:'a',team:0,slot:0,x:0,z:0,fx:0,fz:-1},b={id:'b',team:0,slot:1,x:0,z:-6},c={id:'c',team:0,slot:2,x:6,z:-5},o={id:'d',team:1,slot:0,x:0,z:-3};
 assert.equal(footballPassTarget([p,b,c,o],p).id,'c');assert.equal(footballPassTarget([p,o],p),null);assert.equal(footballPassTarget([p,b,c],p).id,'b');
});

test('rival possession cannot be stolen by the shoot button; tackle is required and the ball stays inside touchlines',()=>{
 const r=create(),g=go(r),a=g.seats[0],b=g.seats[1];a.x=0;a.z=0;b.x=.7;b.z=.7;g.ball.owner=a.id;g.ball.x=0;g.ball.z=0;
 act(r,1,{kick:'shoot'},3000);tick(r,3150);assert.equal(g.ball.owner,a.id);assert.equal(g.stats.p1.shots,0);
 a.x=15.3;a.z=0;a.fx=1;a.fz=0;g.ball.owner=a.id;tick(r,3300);assert.ok(g.ball.x<=16-.35+1e-8);
});

test('kickoff has a short fair protection window and CPU difficulty scales shot precision',()=>{
 const r=create();const g=go(r),a=g.seats[0],b=g.seats[1];assert.ok(g.ball.tackleLockUntil>=3650);a.x=0;a.z=0;b.x=0;b.z=1.5;g.ball.owner=a.id;
 act(r,1,{kick:'tackle'},3000);tick(r,3150);assert.equal(g.ball.owner,a.id);assert.equal(g.stats.p1.tackles,0);
 assert.ok(FOOTBALL_CPU.easy.aimSpread>FOOTBALL_CPU.normal.aimSpread&&FOOTBALL_CPU.normal.aimSpread>FOOTBALL_CPU.hard.aimSpread);
});

test('a CPU teammate steps up to defend if a closer human is idle, rather than conceding an unopposed run',()=>{
 const r=create(1,2,{footballDifficulty:'normal'}),g=go(r),human=g.seats.find(s=>s.id==='p0'),ally=g.seats.find(s=>s.team===0&&s.bot),enemy=g.seats.find(s=>s.team===1);
 human.x=0;human.z=0;human.vx=human.vz=0;ally.x=-6;ally.z=8;enemy.x=0;enemy.z=2;g.ball.owner=enemy.id;g.ball.x=0;g.ball.z=2;ally.botInput=null;ally.nextBotAt=0;
 const before=Math.hypot(ally.x-enemy.x,ally.z-enemy.z);tick(r,3300);const after=Math.hypot(ally.x-enemy.x,ally.z-enemy.z);
 assert.ok(after<before);
});

test('legacy active football rooms without modern fields remain playable and keep original scoring',()=>{
 const r=create(2),g=go(r);delete g.rules;delete g.pitch;delete g.difficulty;
 for(const p of r.players){const s=g.stats[p.id];g.stats[p.id]={team:s.team,goals:0,assists:0,passes:0,tackles:0,played:true}}
 g.ball={x:0,z:-20,vx:0,vz:0,owner:'p0',last:'p0',assist:null,freeUntil:0};
 const a=g.seats[0];a.x=0;a.z=-19;a.fx=0;a.fz=-1;g.seats[1].z=19;act(r,0,{kick:'shoot'},3000);tick(r,3400);
 assert.equal(g.score[0],1);assert.equal(g.stats.p0.goals,1);assert.equal(snapshot(r,'p0').football.rules,1);
 g.playMs=90000;g.phase='playing';g.half=2;tick(r,g.simAt+200);
 const progress=roomProgress(snapshot(r,'p0'));assert.equal(progress.score,500);assert.equal(progress.win,true);assert.equal(progress.footballStats,undefined)
});
