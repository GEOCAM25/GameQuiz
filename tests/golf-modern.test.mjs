import test from 'node:test';
import assert from 'node:assert/strict';
import {modernGolfSettings,modernGolfRoute,simulateModernGolf,modernGolfPoints,golfMotionPoint,golfHoleLabel} from '../arcade/golf-modern.mjs';
import {courseFor,simulateShot} from '../arcade/golf.mjs';
import {createMatch,addPlayer,begin,gameAction,tick,snapshot,pauseAction,validSettings,nextRound} from '../arcade/engine.mjs';
import {solveGolf} from '../scripts/golf-solve.mjs';
import {golfStatsOf,normalizeGolfStats,golfAchievementMedals} from '../arcade/golf-progress.mjs';
import {roomProgress} from '../arcade/progress.mjs';
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs';
import {mergeCloudRows} from '../arcade/cloud-profile.mjs';
import {challengeURL,parseChallenge} from '../arcade/challenge.mjs';
import {GOLF_MODELS} from '../arcade/golf-models.mjs';
const seed=903,ball=(x,y,strokes=0)=>({x,y,strokes,seq:0});
const mk=(settings={},solo=true)=>{const r=createMatch({code:solo?'SOLO':'ABCDE',seed,settings:{mode:'golf',golfRules:2,golfHoles:3,countIn:false,...settings}});addPlayer(r,{id:'a',name:'QA A'},1000);if(!solo)addPlayer(r,{id:'b',name:'QA B'},1000);begin(r,1000);tick(r,4100);return r};
const shot=(r,id,a,p,at)=>gameAction(r,r.players.find(u=>u.id===id),{type:'golf',roundId:r.rounds[r.index].id,seq:r.golf[id].seq,angle:a,power:p},at);
test('Twelve distinct courses across three worlds; four formats and exact options normalization',()=>{
 for(const world of ['tour','coast','neon','canyon'])for(const holes of [3,6,9,12]){const r=modernGolfRoute({golfWorld:world,golfHoles:holes});assert.equal(r.length,holes);assert.equal(new Set(r.map(x=>x.id)).size,holes);if(world!=='tour')assert.equal(r[0].world,world);for(const c of r){assert.ok(c.start.every(Number.isFinite)&&c.hole.every(Number.isFinite));assert.ok(c.par>=2&&c.par<=4)}}
 const s=validSettings({mode:'golf',golfRules:2,golfClock:150,golfDifficulty:'bad',golfHoles:99,golfWorld:'evil'});assert.deepEqual(modernGolfSettings(s),modernGolfSettings({}));
 assert.equal(courseFor(12).name,'Rebote lunar');assert.equal(simulateShot(courseFor(0),ball(100,320),-.3,.7).strokes,1);
});
test('Every course has a valid route at all three difficulties',()=>{
 for(const difficulty of ['easy','normal','hard'])for(const c of modernGolfRoute({golfHoles:12,golfDifficulty:difficulty})){const path=solveGolf(c);assert.ok(path.shots?.length<=c.maxStrokes,c.id+' '+difficulty);let b=ball(...c.start);for(const {a,p} of path.shots)b=simulateModernGolf(c,b,a,p);assert.ok(b.sunk,c.id);assert.ok(b.strokes<=c.maxStrokes)}
});
test('Water costs one extra stroke and returns to prior point, portals teleport without interpolating through a barrier',()=>{
 const c=modernGolfRoute({golfHoles:12}).find(c=>c.id==='coast-2'),b=ball(320,150);let w=simulateModernGolf(c,b,0,.45);assert.equal(w.penalty,1);assert.equal(w.strokes,2);assert.equal(w.x,b.x);assert.equal(w.y,b.y);assert.ok(w.events.some(e=>e.type==='water-reset'));
 const portal=modernGolfRoute({golfHoles:12}).find(c=>c.id==='neon-2'),p=simulateModernGolf(portal,ball(240,200),0,.6);assert.ok(p.portal&&p.jumps.length===1);let k=p.jumps[0],readyAt=1000+p.duration;const at=1000+(k+.35)/(p.path.length-1)*p.duration;const q=golfMotionPoint({...p,at:1000,readyAt},at);assert.deepEqual(q,{x:p.path[k][0],y:p.path[k][1]});
});
test('Terrain slows or accelerates, captures are difficulty-dependent and scoring reflects par',()=>{
 const c=modernGolfRoute({golfHoles:3})[0],b=ball(200,200);const base={...c,walls:[],bumpers:[],portals:[],zones:[],hole:[740,330]},s=simulateModernGolf({...base,zones:[['sand',215,100,300,200]]},b,0,.5),g=simulateModernGolf(base,b,0,.5);assert.ok(s.x<g.x);
 assert.equal(modernGolfPoints({par:2},{strokes:1,sunk:true}),1400);assert.equal(modernGolfPoints({par:3},{strokes:3,sunk:true}),1000);assert.equal(modernGolfPoints(c,{strokes:1,sunk:false}),0);assert.match(golfHoleLabel(c,1,true),/uno/);
 assert.throws(()=>simulateModernGolf(c,b,NaN,.5));assert.throws(()=>simulateModernGolf(c,b,0,0));assert.throws(()=>simulateModernGolf(c,b,0,Infinity));
});
test('Modern stroke ID rejects stale and duplicated command; room clocks, guide and terrain remain authoritative',()=>{
 const r=mk({golfClock:120,golfDifficulty:'hard',golfGuide:'short'}),q=r.rounds[0];assert.equal(r.deadline-r.startedAt,120000);assert.equal(q.course.maxStrokes,7);assert.equal(q.course.guide,'short');
 const a={type:'golf',roundId:q.id,seq:0,angle:0,power:.5};gameAction(r,r.players[0],a,4200);assert.equal(r.golf.a.seq,1);assert.throws(()=>gameAction(r,r.players[0],a,4201),/detenga/);tick(r,r.golf.a.readyAt+1);assert.throws(()=>gameAction(r,r.players[0],a,r.golf.a.readyAt+2),/corresponde/);
});
test('Group pause retains animation times, independent simultaneous players, and timeout allows a last accepted shot to settle',()=>{
 const r=mk({golfClock:60},false),a=r.players[0],b=r.players[1];shot(r,'a',0,.7,4200);shot(r,'b',.3,.45,4200);
 const prev=r.golf.a.readyAt,deadline=r.deadline,paths=structuredClone(r.golf);pauseAction(r,b,{type:'pause'},4300);assert.throws(()=>shot(r,'a',0,.3,4400),/pausada/);tick(r,5300);assert.deepEqual(r.golf,paths);
 pauseAction(r,a,{type:'resume'},5400);tick(r,8401);assert.equal(r.golf.a.readyAt,prev+4100);assert.equal(r.deadline,deadline+4100);assert.deepEqual(r.golf.a.path,paths.a.path);
 const last=r.deadline;tick(r,last-100);shot(r,'a',0,.5,last-50);tick(r,last+1);assert.equal(r.phase,'playing');tick(r,r.golf.a.readyAt+1);assert.equal(r.phase,'reveal');
});
test('Three-hole real engine route and profile aggregation; partial snapshots merge without duplicates',()=>{
 const r=mk({golfDifficulty:'easy'}),rows=[];let at=4200;
 for(let i=0;i<3;i++){const c=r.rounds[i].course,path=solveGolf(c).shots;for(const {a,p} of path){shot(r,'a',a,p,at);at=r.golf.a.readyAt+1;tick(r,at)}assert.equal(r.phase,'reveal');rows.push(roomProgress(snapshot(r,'a',at)));nextRound(r,at);at+=3100;tick(r,at)}
 assert.equal(r.phase,'results');const final=roomProgress(snapshot(r,'a',at));assert.ok(final.completed);assert.equal(final.correct,3);assert.equal(final.golfStats.worlds.length,3);assert.equal(final.score,r.players[0].score);assert.ok(final.golfStats.ones>=1);
 const merged=mergeProfileRows(mergeProfileRows([],rows,Date.now()),[final,...rows],Date.now());assert.equal(merged.length,1);assert.equal(merged[0].score,final.score);assert.equal(mergeCloudRows(rows,[final,...rows])[0].golfStats.records.length,3);assert.equal(golfAchievementMedals(profileSummary(merged,true).bestGames[0],true).length,8);
 assert.equal(normalizeGolfStats({...final.golfStats,records:final.golfStats.records.map((x,i)=>i?x:{...x,manual:9999})}),null);
});
test('Completely inactive player does not receive XP or fake medal',()=>{
 const r=mk({golfClock:60});let at=r.deadline;
 for(let i=0;i<3;i++){tick(r,at);assert.equal(r.phase,'reveal');nextRound(r,at);at+=3100;tick(r,at);at=r.deadline}
 assert.equal(r.phase,'results');assert.equal(golfStatsOf(snapshot(r,'a',at)),null);assert.equal(roomProgress(snapshot(r,'a',at)),null);
});
test('Sharing preserves entire modern circuit configuration and strips private parameters',()=>{
 const settings={mode:'golf',...modernGolfSettings({golfWorld:'neon',golfHoles:12,golfDifficulty:'hard',golfClock:120,golfGuide:'off'})};const url=challengeURL('https://example.test/?token=abc&room=ABC#private','golf',{code:'SOLO',phase:'results',settings},1234);const p=parseChallenge(url);assert.equal(new URL(url).searchParams.has('token'),false);assert.equal(new URL(url).hash,'');assert.equal(p.config.target,1234);assert.deepEqual(modernGolfSettings(p.config),modernGolfSettings(settings));assert.equal(parseChallenge('https://example.test/?juego=golf&marca=1234').config.golfRules,undefined);
});
test('Original Blender meshes have finite positions/normals, index bounds and reasonable triangle budget',()=>{
 for(const [name,parts] of Object.entries(GOLF_MODELS)){let tris=0;for(const m of parts){assert.equal(m.position.length,m.normal.length);assert.ok(m.position.every(Number.isFinite)&&m.normal.every(Number.isFinite));assert.ok(m.index.every(i=>Number.isInteger(i)&&i>=0&&i<m.position.length/3));tris+=m.index.length/3}assert.ok(tris>80&&tris<3000,name)}
});

import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {roomAPI} from '../hosting/rooms.mjs';
test('D1 30 players: same course and clock, simultaneous shots stay independent, guest reload and pause preserve all paths',async t=>{
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());for(const f of ['0000_game_rooms','0001_game_profiles','0002_profile_names'])sql.exec(readFileSync('drizzle/'+f+'.sql','utf8'));const db={prepare(q){const stmt=sql.prepare(q);return{bind(...args){return{first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}}};
 let now=10000;
 async function api(route,body,token,expected=200,ip=1){const res=await roomAPI(new Request('https://test.local/api/'+route,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.'+(30+ip),...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}),db,async()=>[],()=>now);const data=await res.json();assert.equal(res.status,expected,data.error||route);return data}
 const host=await api('create',{name:'Golf A',settings:{mode:'golf',golfRules:2,golfHoles:3,golfWorld:'tour',golfDifficulty:'easy',golfClock:120,countIn:true}},null,201),all=[host];
 for(let i=1;i<30;i++)all.push(await api('join',{name:'Golf QA '+i,code:host.state.code},null,200,i+1));
 for(let i=1;i<30;i++)await api('action',{type:'ready',ready:true},all[i].token,200,i+1);
 await api('action',{type:'start'},host.token);now+=3100;const first=(await api('state',null,host.token)).state,q=first.question;
 assert.equal(q.course.id,'coast-1');assert.equal(first.total,3);assert.equal(Object.keys(first.golf).length,30);
 for(let i=0;i<30;i++)await api('action',{type:'golf',roundId:q.id,seq:0,angle:Math.atan2(q.course.hole[1]-q.course.start[1],q.course.hole[0]-q.course.start[0])+.02*(i-15),power:.49+i*.01},all[i].token,200,i+1);
 const a=(await api('state',null,host.token)).state,b=(await api('state',null,all[29].token,200,30)).state;assert.deepEqual(a.golf,b.golf);assert.equal(new Set(Object.values(a.golf).map(x=>JSON.stringify(x.path))).size,30);assert.ok(Object.values(a.golf).every(x=>x.seq===1&&x.manual===1));
 const shot=a.golf[host.state.me];now+=200;await api('action',{type:'pause'},all[10].token,200,11);now+=1000;const frozen=(await api('state',null,all[29].token,200,30)).state;assert.ok(frozen.pause);assert.deepEqual(frozen.golf[host.state.me].path,shot.path);await api('action',{type:'resume'},host.token);now+=3001;
 const resume=(await api('state',null,host.token)).state;assert.equal(resume.pause,null);assert.equal(resume.golf[host.state.me].readyAt,shot.readyAt+4000);
 now=Math.max(...Object.values(resume.golf).map(x=>x.readyAt))+1;
 const after=(await api('state',null,all[29].token,200,30)).state;assert.ok(['playing','reveal'].includes(after.phase));
});
test('1500 seeded golf shots retain finite bounded positions, legal stroke counts, unique portal and bounded events',()=>{
 let n=132989;const rng=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);const courses=['easy','normal','hard'].flatMap(golfDifficulty=>modernGolfRoute({golfHoles:12,golfDifficulty}));
 for(let i=0;i<1500;i++){const c=courses[i%courses.length],b=ball(...c.start),s=simulateModernGolf(c,b,(rng()*2-1)*Math.PI,.04+rng()*.96);assert.ok(s.path.every(p=>p.every(Number.isFinite)));assert.ok(Number.isFinite(s.x)&&Number.isFinite(s.y));assert.ok(s.x>=38&&s.x<=762&&s.y>=38&&s.y<=382);assert.ok(s.path.length<=270&&s.events.length<=80);assert.ok(s.events.every((e,j)=>j===0||e.at>=s.events[j-1].at));assert.ok(s.jumps.length<=1);assert.equal(s.strokes,s.penalty+1);if(s.penalty)assert.deepEqual([s.x,s.y],c.start);if(s.sunk)assert.deepEqual([s.x,s.y],c.hole)}
});
import {golfMovingBumpers} from '../arcade/golf-modern.mjs';
test('Moving bumpers are deterministic shot-relative colliders, not decorative animations',()=>{
 const c=modernGolfRoute({golfHoles:12}).find(c=>c.id==='canyon-4'),zero=golfMovingBumpers(c,0)[0],quarter=golfMovingBumpers(c,1850/4)[0];assert.equal(zero.y,200);assert.equal(quarter.y,258);
 const b=ball(300,255),s=simulateModernGolf(c,b,0,.8);assert.deepEqual(s,simulateModernGolf(c,b,0,.8));assert.ok(s.events.some(e=>e.type==='moving-bumper'));assert.ok(s.banks>=1);
});

test('Twelve-hole tours finish with correct points; no competitive win against inactive guest',()=>{
 for(const solo of [true,false]){const r=mk({golfHoles:12,golfDifficulty:'easy',golfClock:60},solo);let at=4200;for(let i=0;i<12;i++){const c=r.rounds[i].course;for(const {a,p} of solveGolf(c).shots){shot(r,'a',a,p,at);at=r.golf.a.readyAt+1;tick(r,at)}if(!solo&&r.phase==='playing'){at=r.deadline;tick(r,at)}assert.equal(r.phase,'reveal');nextRound(r,at);at+=3100;tick(r,at)}assert.equal(r.phase,'results');const state=snapshot(r,'a',at),rec=roomProgress(state);assert.ok(rec?.completed);assert.equal(rec.correct,12);assert.equal(rec.score,r.players[0].score);assert.equal(rec.win,solo?true:null);if(!solo){assert.equal(state.golfCompetitive,false);assert.equal(roomProgress(snapshot(r,'b',at)),null);}}
});
