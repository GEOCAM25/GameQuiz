import test from 'node:test';import assert from 'node:assert/strict';
import {tracks,circuit,clamp,cupStanding,validStages} from '../arcade/formula.mjs';
import {createGP,driveGP,gpOrder,gpPosition,compareGP,gpTelemetry,gpParticipated,gpClockText,gpLiveGap,gpFinishResults,gpResultScore,gpTrackDelta,gpRenderBudget,gpVisualMotion,GP_STEP,GP_RACE_MODES} from '../arcade/formula-modern.mjs';
import {normalizeFormulaStats,formulaAchievementMedals} from '../arcade/formula-progress.mjs';
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs';
const tr=circuit(tracks[0]);
function pilot(track,g){return clamp((track.at(g.d+g.v*.07).curve-.011*g.x-.225*g.yaw)*Math.max(.007*g.v*g.v,13.34),-1,1)}
function run(track,config,policy='guided'){const g=createGP(track,config);for(let n=0;n<40000&&!g.finish;n++)driveGP(track,g,{gas:true,assist:policy!=='manual',steer:policy==='assist'?0:pilot(track,g),boost:policy==='guided'&&Math.abs(track.at(g.d).curve)<.003,manual:true});return g}
test('four modes, four original tracks, valid difficulty and time trial has no opponents',()=>{assert.equal(Object.keys(GP_RACE_MODES).length,4);assert.equal(tracks.length,4);for(const [mode,n] of [['sprint',1],['standard',3],['endurance',5],['time',1]]){const g=createGP(tr,{mode});assert.equal(g.lapsTarget,n);assert.equal(g.distanceTarget,n*tr.length);assert.equal(g.rivals.length,mode==='time'?0:5);assert.equal(gpPosition(g),mode==='time'?1:6)}const cup=createGP(tr,{mode:'sprint',cupStage:0});assert.equal(cup.lapsTarget,3);assert.equal(cup.cup,true);});
test('all four circuits guided sprint and novice stabilization complete; contacts bounded and no backwards progress',()=>{for(const spec of tracks){const track=circuit(spec);const g=run(track,{difficulty:'rookie',mode:'sprint',seed:4},'assist');assert.ok(g.finish);assert.equal(g.laps.length,1);assert.equal(g.d,track.length);assert.equal(g.sectorHistory.length,3);assert.ok(g.contacts<20);assert.ok(g.time<85);const h=run(track,{difficulty:'normal',mode:'sprint',seed:8});assert.ok(h.finish);assert.equal(h.rivals.filter(r=>r.finishAt!=null).length,5);assert.equal(gpOrder(h).length,6);assert.equal(new Set(gpOrder(h)).size,6);}});
test('properly classify finished rivals by crossing time rather than distance or ID',()=>{const g=createGP(tr);Object.assign(g.rivals[0],{finishAt:30,d:5000});Object.assign(g.rivals[1],{finishAt:28,d:4200});Object.assign(g.rivals[2],{finishAt:null,d:8000});g.finishAt=29;g.d=tr.length*3;assert.deepEqual(gpOrder(g).slice(0,4),[1,5,0,2]);assert.equal(gpPosition(g),2);assert.ok(compareGP(g.rivals[1],g.rivals[0])<0);});
test('time trial no rivals, exact final crossing and three sector durations equal lap time',()=>{const g=run(tr,{mode:'time',difficulty:'normal'});assert.ok(g.finish);assert.equal(g.rivals.length,0);assert.equal(g.time,g.finishAt);assert.equal(g.laps[0],g.time);assert.equal(g.sectorHistory.length,3);assert.ok(Math.abs(g.sectorHistory.reduce((s,v)=>s+v.seconds,0)-g.time)<1e-8);assert.equal(gpTelemetry(g).position,1);assert.equal(gpClockText(59.9999),'1:00.000');});
test('full championship settles rivals and preserves four-stage point totals and valid order',()=>{const stages=[];for(const [i,spec] of tracks.entries()){const track=circuit(spec),g=run(track,{difficulty:'normal',cupStage:i,mode:'sprint',seed:i+1});assert.ok(g.finish);assert.equal(g.laps.length,3);assert.ok(g.rivals.every(r=>r.finishAt!=null));stages.push(gpOrder(g));assert.ok(validStages(stages));assert.equal(cupStanding(stages).reduce((a,b)=>a+b.points,0),88*(i+1));}assert.equal(stages.length,4);});
test('endurance covers five laps with finite sectors, no duplicate crossings or steps after finish',()=>{const g=run(tr,{mode:'endurance',difficulty:'rookie'});assert.ok(g.finish);assert.equal(g.laps.length,5);assert.equal(g.sectorHistory.length,15);assert.equal(g.d,tr.length*5);const t=g.time;assert.equal(driveGP(tr,g,{gas:true}),false);assert.equal(g.time,t);});
test('wall rebound avoids permanent lock and repeated collision points while d never regresses',()=>{const g=createGP(tr,{mode:'time'});g.x=8.3;g.yaw=.3;g.v=62;const d=g.d;driveGP(tr,g,{gas:true,steer:1});assert.ok(g.x<=8.25);assert.ok(g.contacts>=1);assert.ok(g.v>0);assert.ok(g.d>=d);const contacts=g.contacts;driveGP(tr,g,{gas:true,steer:-1,assist:true});assert.equal(g.contacts,contacts);for(let i=0;i<500;i++){const old=g.d;driveGP(tr,g,{gas:true,steer:-.2,assist:true});assert.ok(g.d>=old&&Number.isFinite(g.v)&&Math.abs(g.x)<=8.25);}});
test('boost lock: no boost through braking or empty battery, release/recharge re-enables',()=>{const g=createGP(tr,{mode:'time'});g.v=50;g.energy=.1;driveGP(tr,g,{gas:true,boost:true});assert.equal(g.boosting,false);assert.equal(g.boostLocked,true);for(let i=0;i<100;i++)driveGP(tr,g,{gas:true,brake:true,boost:true});assert.equal(g.boosting,false);assert.ok(g.energy>12);driveGP(tr,g,{gas:true,boost:false});assert.equal(g.boostLocked,false);g.v=45;driveGP(tr,g,{gas:true,boost:true});assert.equal(g.boosting,true);});
test('invalid controls are finite; idle and automatic assists do not invent participation',()=>{const g=createGP(tr,{mode:'time'});for(let i=0;i<100;i++)driveGP(tr,g,{gas:false,steer:NaN,assist:true,manual:false});assert.equal(g.d,0);assert.equal(g.manualInputs,0);const h=createGP(tr,{mode:'time'});for(let i=0;i<300;i++)driveGP(tr,h,{gas:true,assist:true,manual:false});assert.ok(h.d>0);assert.equal(gpTelemetry(h).participated,false);});
test('reproducible seed and input sequence, different seed changes rival line styles',()=>{const a=createGP(tr,{mode:'sprint',seed:90}),b=JSON.parse(JSON.stringify(a)),c=createGP(tr,{mode:'sprint',seed:91});assert.notDeepEqual(a.rivals.map(r=>r.style),c.rivals.map(r=>r.style));for(let i=0;i<500;i++){const input={gas:true,steer:Math.sin(i*.03)*.2,assist:true};driveGP(tr,a,input);driveGP(tr,b,input)}assert.deepEqual(a,b);});
test('bounded telemetry and protected private stats on cloud aggregation',()=>{const g=run(tr,{mode:'time',difficulty:'rookie'});const m=gpTelemetry(g),stats=normalizeFormulaStats(m);assert.ok(stats);assert.equal(stats.win,null);const r={id:'gp1',mode:'formula',kind:'solo',date:1000,completed:true,final:true,score:777777,total:99,win:true,formulaStats:{...m,coordinates:[1,2]}};const rows=mergeProfileRows([],[r],2000);assert.equal(rows.length,1);assert.equal(rows[0].win,null);assert.equal(rows[0].score,stats.score);assert.equal(rows[0].total,1);assert.ok(!Object.hasOwn(rows[0].formulaStats,'coordinates'));const q=profileSummary(rows,true).bestGames[0];assert.equal(q.formulaTrackCount,1);assert.ok(!Object.hasOwn(q,'formulaTracks'));assert.equal(formulaAchievementMedals(q,true).length,4);});
test('aggressive and malformed inputs remain finite and cannot move backwards on all circuits',()=>{for(const [i,spec] of tracks.entries()){const track=circuit(spec),g=createGP(track,{mode:'sprint',seed:10+i});let rng=i+23;for(let t=0;t<6000&&!g.finish;t++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;const old=g.d;driveGP(track,g,{gas:true,steer:t%17===0?NaN:(rng/2**32-.5)*3,assist:t%2===0,boost:t%3===0,brake:t%11===0});assert.ok(g.d>=old-1e-9&&Math.abs(g.x)<=8.25&&Number.isFinite(g.v)&&g.energy>=0&&g.energy<=100&&g.events.length<=20);}}});
test('rival lane choice remains bounded and finish times freeze after chequered flag',()=>{const g=run(tr,{difficulty:'pro',mode:'sprint',seed:13});assert.ok(g.finish);const data=g.rivals.map(r=>({at:r.finishAt,d:r.d,laps:r.laps.length,x:r.x}));assert.ok(data.every(r=>r.at>0&&r.d===tr.length&&r.laps===1&&Math.abs(r.x)<=4.2));driveGP(tr,g,{gas:true});assert.deepEqual(g.rivals.map(r=>({at:r.finishAt,d:r.d,laps:r.laps.length,x:r.x})),data);});

test('live gap is approximate, distinguishes leader and time trial, cannot change confirmed order',()=>{const g=createGP(tr);const order=gpOrder(g);assert.equal(gpLiveGap(g).kind,'ahead');assert.ok(gpLiveGap(g).seconds>=0);g.d=1000;assert.equal(gpLiveGap(g).kind,'lead');assert.ok(gpLiveGap(g).seconds>=0);const h=createGP(tr,{mode:'time'});assert.deepEqual(gpLiveGap(h),{kind:'solo',seconds:null});assert.deepEqual(order,[4,3,2,1,0,5]);});

test('finish gaps are exact, leader advantage distinct and order agrees with crossing table',()=>{
 const g=run(tr,{mode:'sprint',difficulty:'rookie',seed:2}),rows=gpFinishResults(g);
 assert.deepEqual(rows.map(r=>r.id),gpOrder(g));assert.equal(rows[0].delta,0);
 for(const r of rows)assert.ok(Math.abs(r.delta-(r.time-rows[0].time))<1e-9);
 const mine=rows.find(r=>r.id===5),gap=gpLiveGap(g);
 assert.equal(gap.kind,mine.position===1?'finishLead':'finishBehind');
 assert.equal(gap.seconds,mine.position===1?rows[1].delta:mine.delta);
 assert.deepEqual(gpFinishResults(createGP(tr)),[]);
 const h=run(tr,{mode:'time'});assert.deepEqual(gpFinishResults(h),[{id:5,position:1,time:h.finishAt,delta:0}]);
});
test('display score and normalized cloud score agree at millisecond rounding edges',()=>{
 for(const mode of Object.keys(GP_RACE_MODES)){
  for(const ms of [22903,22999,23123,56462,60000,74745]){
   const c=GP_RACE_MODES[mode],timeMs=ms*c.laps,one=Math.floor(ms/3),v={rules:2,mode,difficulty:'normal',track:1,cup:false,laps:c.laps,timeMs,bestLapMs:ms,position:c.rivals?3:1,cleanLaps:0,collisions:3,offMs:200,peakKmh:300,boostMs:1000,overtakes:3,opponents:c.rivals?5:0,sectors:[one,one,ms-2*one],participated:true};
   assert.equal(normalizeFormulaStats(v).score,gpResultScore(mode,c.laps,timeMs,v.position));
  }
 }
});

test('lapped traffic and finish-line seam share physical proximity without corrupting standings',()=>{
 const n=tr.length;assert.equal(gpTrackDelta(n-2,2,n),4);assert.equal(gpTrackDelta(2,n-2,n),-4);assert.equal(gpTrackDelta(n+10,2*n+12,n),2);
 const g=createGP(tr,{mode:'endurance',difficulty:'normal',seed:19});
 g.d=n-2;g.v=35;g.x=0;g.rivals.forEach((r,i)=>{r.x=i===0?0:3.8;r.targetX=r.x;r.d=i===0?2:70+40*i;r.v=35;});
 assert.ok(g.d>g.rivals[0].d);driveGP(tr,g,{gas:true,manual:true});
 assert.ok(g.contacts>=1);assert.ok(g.contactRivals.includes(0));assert.ok(g.d<n);assert.ok(gpOrder(g).indexOf(5)<gpOrder(g).indexOf(0));
});

test('adaptive graphics scales down on sustained slow frames and recovers with hysteresis',()=>{
 let b={scale:1};for(let i=0;i<30;i++)b=gpRenderBudget(b,45);assert.equal(b.scale,.85);
 for(let i=0;i<150;i++)b=gpRenderBudget(b,48);assert.equal(b.scale,.55);
 const paused=gpRenderBudget(b,3000);assert.equal(paused.scale,.55);assert.equal(paused.slow,0);assert.equal(paused.fast,0);
 b=paused;for(let i=0;i<180;i++)b=gpRenderBudget(b,16);assert.equal(b.scale,.65);
 for(let i=0;i<800;i++)b=gpRenderBudget(b,16);assert.equal(b.scale,1);
});

test('brief neutral or accidental automatic input does not qualify for progress',()=>{
 const g=createGP(tr,{mode:'time'});for(let k=0;k<10;k++)driveGP(tr,g,{gas:true,manual:true});assert.equal(gpParticipated(g),false);
 for(let k=0;k<300;k++)driveGP(tr,g,{gas:true,assist:true,manual:false});assert.equal(gpTelemetry(g).participated,false);
 for(let k=0;k<22;k++)driveGP(tr,g,{gas:true,steer:.1,manual:true});assert.equal(gpParticipated(g),true);assert.ok(g.travel>1);
});
test('each sector keeps a signed difference and its fastest split without corrupting lap clock',()=>{
 const g=run(tr,{mode:'standard',difficulty:'rookie'}),e=g.events.filter(x=>x.kind==='sector');
 for(const v of e){assert.ok(v.delta===null||Number.isFinite(v.delta));assert.equal(v.personalBest,v.delta===null||v.delta<0)}
 for(let i=0;i<3;i++)assert.equal(g.sectorBest[i],Math.min(...g.sectorHistory.filter(v=>v.sector===i+1).map(v=>v.seconds)));
 assert.ok(Math.abs(g.sectorHistory.reduce((n,v)=>n+v.seconds,0)-g.time)<1e-8);
});

test('steering visual has independent front yaw and modest chassis pitch; reduced motion removes shake',()=>{
 const g=createGP(tr,{mode:'sprint'});g.steer=.8;g.lastInput={brake:true};g.off=true;g.v=40;g.time=1;
 const m=gpVisualMotion(g,g);assert.ok(m.frontYaw<-.2&&m.roll<0&&m.pitch>0&&Math.abs(m.bump)<=.035);
 const quiet=gpVisualMotion(g,g,true);assert.equal(quiet.frontYaw,m.frontYaw);assert.equal(quiet.roll,0);assert.equal(quiet.pitch,0);assert.equal(quiet.bump,0);
});
