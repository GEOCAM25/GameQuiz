import test from 'node:test'
import assert from 'node:assert/strict'
import {MOTOR_SHELLS,MOTOR_SHELLS_LOW} from '../arcade/motor-shell-models.mjs'
import {MOTOR_RULES,motorControl,motorDecode,motorKeysValid} from '../arcade/motor-modern.mjs'
import {driver,drive,autoDrive,vehicles,circuits,motorSoloRank,stepRival} from '../arcade/motor.mjs'
import {motorRaceOf,motorStatsOf,motorProgressDetail,normalizeMotorRace,normalizeMotorStats,accumulateMotorStats,motorAchievementMedals} from '../arcade/motor-progress.mjs'
import {createMatch,addPlayer,begin,snapshot,tick,gameAction,validSettings} from '../arcade/engine.mjs'
import {verifyRun} from '../arcade/race.mjs'
import {roomProgress} from '../arcade/progress.mjs'
import {mergeCloudRows} from '../arcade/cloud-profile.mjs'
import {challengeURL,parseChallenge} from '../arcade/challenge.mjs'
const play=(q,vehicle='sport',mode='auto')=>{const p=driver(0,vehicle,q.motorRules??2,q.motorWeather),c=circuits[q.track];let keys='';while(!p.finish&&p.f<2250){let k=autoDrive(p,c,0);if(mode==='mixed'&&p.f>=15&&p.f<27)k=10;if(mode==='mixed'&&p.f>=30&&p.f<40)k=k%3+12;keys+=k.toString(36);drive(p,c,k)}return {p,keys}}
const make=(count=1,settings={},code=count===1?'SOLO':'AAAAA')=>{const r=createMatch({code,seed:31,settings:{mode:'motor',motorSeries:1,...settings}});for(let i=0;i<count;i++)addPlayer(r,{id:'p'+i,name:'Piloto '+i,vehicle:vehicles[i%5].id},0);begin(r,0);tick(r,r.startedAt);return r}
const race=(r,p,keys,at)=>gameAction(r,r.players[p],{type:'race',roundId:r.rounds[r.index].id,keys},at)
test('five original Blender models have distinct, finite geometry, valid indices, normals and reduced LOD',()=>{
 assert.equal(Object.keys(MOTOR_SHELLS).length,5)
 for(const v of vehicles){
  const high=MOTOR_SHELLS[v.id],low=MOTOR_SHELLS_LOW[v.id];assert.ok(high.index.length>low.index.length*2)
  for(const m of [high,low]){
   assert.equal(m.position.length,m.normal.length);assert.equal(m.position.length%3,0);assert.equal(m.index.length%3,0);assert.ok(m.position.every(Number.isFinite));assert.ok(m.index.every(k=>Number.isInteger(k)&&k>=0&&k<m.position.length/3))
   for(let n=0;n<m.normal.length;n+=3)assert.ok(Math.abs(Math.hypot(...m.normal.slice(n,n+3))-1)<.00004)
   for(let k=0;k<m.index.length;k+=3){const [a,b,c]=m.index.slice(k,k+3).map(i=>m.position.slice(i*3,i*3+3));const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]);assert.ok(Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])>1e-7)}
  }
 }
 assert.equal(new Set(vehicles.map(v=>JSON.stringify(MOTOR_SHELLS[v.id].position))).size,5)
})
test('proof controls accept exactly two versioned alphabets with deterministic priority',()=>{
 const values=new Set()
 for(const [flag,base] of [['none',0],['nitro',3],['power',6],['brake',9],['drift',12]])for(const direction of [-1,0,1]){const k=motorControl({direction,[flag]:true});assert.equal(motorDecode(k),base+direction+1);values.add(k)}
 assert.equal(values.size,15);assert.equal(motorControl({direction:0,nitro:true,brake:true,power:true}),'7');assert.equal(motorControl({direction:0,nitro:true,brake:true}),'a');assert.equal(motorControl({brake:true},1),'1')
 assert.ok(motorKeysValid('0123456789abcde',2));assert.ok(motorKeysValid('012345678',1));for(const k of ['','f','A',' ',null,'a0'])assert.equal(motorKeysValid(k,1),false)
})
test('manual brake slows immediately, cancels nitro and keeps legacy rules unchanged',()=>{
 const c=circuits[0],p=driver(0,'sport',2),normal=driver(0,'sport',2),old=driver();for(let i=0;i<25;i++)for(const d of [p,normal,old])drive(d,c,i===0?4:1)
 for(let i=0;i<5;i++){drive(p,c,'a');drive(normal,c,1);drive(old,c,1)}
 assert.ok(p.speed<normal.speed*.75);assert.equal(p.boost,0);assert.equal(p.brakeFrames,5);assert.equal(old.brakeFrames,undefined)
})
test('rain changes deterministic grip, braking and speed; sunset is visual only',()=>{
 const c=circuits[0],dry=driver(0,'sport',2,'clear'),wet=driver(0,'sport',2,'rain'),sunset=driver(0,'sport',2,'sunset')
 for(let i=0;i<45;i++)for(const p of [dry,wet,sunset])drive(p,c,1)
 assert.ok(wet.z<dry.z);assert.equal(sunset.z,dry.z);assert.equal(sunset.speed,dry.speed)
})
test('manual drift is earned only in corner and cannot be farmed on a straight',()=>{
 const c=circuits[0],p=driver(0,'sport',2);p.speed=1;p.z=5;p.charge=1
 for(let i=0;i<12;i++)drive(p,c,'d')
 assert.equal(p.manualSlides,0)
 let found=false;
 for(let z=111;z<165;z+=3){const d=driver(0,'sport',2);d.z=z;d.speed=1.3;d.charge=0;d.x=-2.5;d.yaw=-.3;d.cursor=c.items.findIndex(x=>x.z>z);for(let i=0;i<14;i++)drive(d,c,'e');if(d.manualSlides){found=true;assert.ok(d.charge>25);assert.ok(d.slides>=d.manualSlides);break}}
 assert.ok(found)
})
test('all 75 weather, circuit and vehicle combinations finish and mixed brake/drift proofs replay identically',()=>{
 for(const weather of ['clear','rain','sunset'])for(const [track,c] of circuits.entries())for(const v of vehicles){
  const r=make(1,{motorStart:track,motorWeather:weather}),q=r.rounds[0];r.players[0].vehicle=v.id
  const {p,keys}=play(q,v.id,'mixed');assert.ok(p.finish,weather+track+v.id);assert.equal(p.splits.length,3)
  const replay=verifyRun(r,r.players[0],{roundId:q.id,keys},r.startedAt+Math.ceil(p.f*1000/30))
  assert.deepEqual(replay,p);assert.ok(motorRaceOf(p,q))
  assert.throws(()=>verifyRun(r,r.players[0],{roundId:q.id,keys:keys+'f'},r.startedAt+Math.ceil(p.f*1000/30)+20),/sincronización/)
 }
})
test('series settings accept 1, 3 and 5 unique tracks starting from chosen route and reject invalid values',()=>{
 for(const count of [1,3,5]){
  const r=make(1,{motorSeries:count,motorStart:4,motorWeather:'rain',motorDifficulty:'hard'})
  assert.equal(r.rounds.length,count);assert.deepEqual(r.rounds.map(q=>q.track),[4,0,1,2,3].slice(0,count));assert.ok(r.rounds.every(q=>q.motorRules===2&&q.motorWeather==='rain'))
 }
 const cfg=validSettings({mode:'motor',motorSeries:99,motorWeather:'bogus',motorDifficulty:'extreme',motorVehicle:'nope',motorRules:19});assert.ok(!cfg.motorSeries&&!cfg.motorWeather&&!cfg.motorDifficulty&&!cfg.motorVehicle&&!cfg.motorRules)
})
test('solo standings replay AI deterministically, record honest proof and preserve result across reconnect',()=>{
 const r=make(1,{motorStart:1,motorWeather:'rain',motorDifficulty:'easy'}),q=r.rounds[0],{p,keys}=play(q,'sport','mixed'),at=r.startedAt+Math.ceil(p.f*1000/30)
 const a=motorSoloRank(keys,q,'sport','easy'),b=motorSoloRank(keys,q,'sport','hard');assert.deepEqual(a,motorSoloRank(keys,q,'sport','easy'));assert.notDeepEqual(a,b)
 race(r,0,keys,at);assert.equal(r.phase,'reveal')
 const s=snapshot(r,'p0',at),rank=s.history[0].motorRank;assert.equal(rank.length,4);assert.ok(rank.every((x,i)=>!i||!x.finished||rank[i-1].elapsed<=x.elapsed));assert.equal(s.history[0].mine.motorStats.frame,p.finish)
 assert.ok(!JSON.stringify(s).includes('controls'))
 const row=roomProgress(s,at);assert.equal(row.score,r.players[0].score);assert.equal(row.motorStats.races.length,1);assert.equal(row.win,rank[0].id==='p0'&&rank[0].elapsed!==rank[1].elapsed?true:rank[0].elapsed===rank[1].elapsed&&rank.slice(0,2).some(x=>x.id==='p0')?null:false)
 assert.deepEqual(roomProgress(snapshot(structuredClone(r),'p0',at),at),row)
})
test('online ranking publishes no private controls, handles pulse elapsed and DNF, validates 30 players',()=>{
 const r=make(30,{motorStart:0,motorWeather:'clear'}),q=r.rounds[0];const submissions=r.players.slice(0,29).map(x=>play(q,x.vehicle,'mixed'));const at=r.startedAt+Math.ceil(Math.max(...submissions.map(x=>x.p.f))*1000/30)+20
 for(const [i,{keys}] of submissions.entries())race(r,i,keys,at)
 assert.equal(r.phase,'playing');tick(r,r.deadline+1);assert.equal(r.phase,'reveal')
 const s=snapshot(r,'p0',r.deadline),rank=s.history[0].motorRank;assert.equal(rank.length,30);assert.equal(rank.at(-1).id,'p29');assert.equal(rank.at(-1).finished,false);assert.equal(rank.at(-1).elapsed,null)
 assert.ok(rank.slice(0,29).every((x,i)=>!i||rank[i-1].elapsed<=x.elapsed));assert.ok(!JSON.stringify(s).includes('controls'));assert.ok(!JSON.stringify(s).includes('shots'))
 assert.equal(roomProgress(snapshot(r,'p29')),null);assert.equal(s.history[0].mine.motorStats.points,s.history[0].mine.points)
})
test('invalid profile stats and private fields are rejected or stripped, aggregate medals count only real finishes',()=>{
 const q={track:0,motorWeather:'rain',motorRules:2},r=motorRaceOf(play(q).p,q),value={rules:2,series:1,races:[{...r,secret:'private',points:9999}],solo:true,difficulty:'normal',win:true}
 const s=normalizeMotorStats(value);assert.equal(s.points,r.points);assert.equal(s.races[0].secret,undefined)
 assert.equal(normalizeMotorRace({...r,splits:[1,1,2]}),null);assert.equal(normalizeMotorRace({...r,maxKmh:900}),null);assert.equal(normalizeMotorRace({...r,penalty:4}),null);assert.equal(normalizeMotorStats({...value,series:3,races:[r,r]}),null)
 const g=accumulateMotorStats({mode:'motor'},{motorStats:s});assert.equal(g.motorFinishes,1);assert.ok(motorAchievementMedals(g).some(x=>x.name==='Piloto de costa'));assert.match(motorProgressDetail(s),/1\/1 metas/)
})
test('challenge links reproduce rules, weather, vehicle and series, do not share opponent-dependent marks',()=>{
 const r=make(1,{motorStart:3,motorWeather:'rain',motorSeries:3,motorDifficulty:'hard'});r.players[0].vehicle='buggy'
 const url=challengeURL('https://example.test/?room=SECRET','motor',r,5000),v=parseChallenge(url).config
 assert.equal(v.motorRules,2);assert.equal(v.motorWeather,'rain');assert.equal(v.motorSeries,3);assert.equal(v.motorVehicle,'buggy');assert.equal(v.motorStart,3);assert.equal(v.target,5000);assert.equal(new URL(url).searchParams.has('room'),false)
 assert.equal(parseChallenge('https://example.test/?juego=motor&marca=2000').config.motorRules,1)
 assert.equal(new URL(challengeURL('https://example.test','motor',make(2),550)).searchParams.has('marca'),false)
})
test('cloud merge keeps newer race proof rather than stale score and exposes only known normalized data',()=>{
 const q={track:0,motorWeather:'clear',motorRules:2},r=motorRaceOf(play(q).p,q),stats=normalizeMotorStats({rules:2,series:1,races:[r],solo:true,difficulty:'normal',win:true})
 const a={id:'a',mode:'motor',total:1,completed:true,final:true,revision:5,date:5,motorStats:stats,score:stats.points}
 const b={...a,total:0,revision:1,final:false,completed:false,score:999999,motorStats:undefined}
 const [saved]=mergeCloudRows([a],[b]);assert.equal(saved.score,stats.points);assert.deepEqual(saved.motorStats,stats)
})
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {roomAPI} from '../hosting/rooms.mjs'
import {profileAPI,publicProfile} from '../hosting/profiles.mjs'
import {gameMedalsSection,publicHTML} from '../arcade/leaderboard.mjs'
test('D1-compatible 2-device wet championship: secure relay, equal results, persisted private progress and public medals',async t=>{
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());for(const f of ['0000_game_rooms','0001_game_profiles','0002_profile_names'])sql.exec(readFileSync('drizzle/'+f+'.sql','utf8'))
 const db={prepare(q){const stmt=sql.prepare(q);return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}}},start=Date.now();let now=start
 const api=async(route,body,token,expected=200,profile=false)=>{const req=new Request('https://test.local/api/'+(profile?'profile/':'')+route,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.88',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}),res=await(profile?profileAPI(req,db,()=>now):roomAPI(req,db,async()=>[],()=>now)),data=await res.json();assert.equal(res.status,expected,data.error);return data}
 const host=await api('create',{name:'QA Host',vehicle:'truck',settings:{mode:'motor',motorSeries:3,motorStart:4,motorWeather:'rain'}},null,201),guest=await api('join',{name:'QA Invitado',code:host.state.code,vehicle:'buggy'})
 await api('action',{type:'ready',ready:true},guest.token);await api('action',{type:'start'},host.token)
 for(let i=0;i<3;i++){
  now+=6100;let {state}=await api('state',null,host.token),q=state.question
  const proofs=[play(q,'truck','mixed'),play(q,'buggy','mixed')];assert.ok(proofs.every(x=>x.p.finish&&/[a-e]/.test(x.keys)))
  now+=1000;await api('race',{roundId:q.id,keys:proofs[0].keys.slice(0,30)},host.token)
  const relay=await api('race',{roundId:q.id,keys:proofs[1].keys.slice(0,30)},guest.token);assert.equal(relay.runners.length,2);assert.ok(relay.runners.every(r=>Number.isFinite(r.yaw)&&Number.isFinite(r.speed)&&!('keys' in r)))
  await api('race',{roundId:q.id,keys:'1f'},host.token,400)
  now+=Math.ceil(Math.max(...proofs.map(x=>x.p.f))*1000/30)
  await api('action',{type:'race',roundId:q.id,keys:proofs[0].keys},host.token)
  await api('action',{type:'race',roundId:q.id,keys:proofs[1].keys},guest.token)
  const a=(await api('state',null,host.token)).state,b=(await api('state',null,guest.token)).state
  assert.equal(a.phase,'reveal');assert.deepEqual(a.history.at(-1).motorRank,b.history.at(-1).motorRank);assert.equal(a.history.at(-1).mine.motorStats.vehicle,'truck');assert.equal(b.history.at(-1).mine.motorStats.vehicle,'buggy')
  await api('action',{type:'next'},host.token)
 }
 const state=(await api('state',null,host.token)).state,row=roomProgress(state,now)
 assert.ok(row.completed&&row.final&&row.motorStats.races.length===3);assert.equal(row.score,state.players.find(p=>p.id===state.me).score)
 const account=await api('create',{name:'Piloto QA',rows:[row],shareProgress:true},null,201,true)
 const recovered=await api('state',null,account.credential,200,true)
 assert.equal(recovered.rows.length,1);assert.equal(recovered.rows[0].motorStats.races.length,3);assert.equal(recovered.rows[0].score,row.score)
 const pub=await publicProfile(db,account.credential);const g=pub.summary.bestGames.find(x=>x.mode==='motor');assert.equal(g.motorFinishes,3);assert.equal(g.motorTracks,undefined);assert.equal(g.motorStats,undefined);assert.match(gameMedalsSection([g]),/Derrape experto/);assert.match(publicHTML(pub),/3 metas/)
})
import {motorLiveOrder} from '../arcade/motor-modern.mjs'
test('live place compares matching relay frames, not interpolated lag, and preserves actual finish order',()=>{
 const z=Array.from({length:101},(_,n)=>n*1.4),run={f:100,z:140,finish:0}
 const other=new Map([['b',{f:80,z:120,speed:1.6,finish:0}]])
 assert.equal(motorLiveOrder(run,other,z).place,2)
 assert.ok(Math.abs(motorLiveOrder(run,other,z).gap-8)<1e-8)
 other.get('b').z=105;assert.equal(motorLiveOrder(run,other,z).place,1)
 assert.equal(motorLiveOrder({...run,finish:100},new Map([['b',{f:90,z:110,finish:90}]]),z).place,2)
 assert.equal(motorLiveOrder({...run,finish:100},new Map([['b',{f:100,z:140,finish:100}]]),z).place,1)
})
import {motorRouteMap} from '../arcade/motor-modern.mjs'
test('mini route maps are the actual centerlines, maintain proportions and clamp off-track markers',()=>{
 for(const c of circuits){const map=motorRouteMap(c),begin=map.pointAt(0),end=map.pointAt(c.length);assert.match(map.path,/^M[\d.]+ [\d.]+ L/);assert.notDeepEqual(begin,end);assert.deepEqual(map.pointAt(-400),begin);assert.deepEqual(map.pointAt(c.length+400),end);for(let z=0;z<c.length;z+=11){const p=map.pointAt(z);assert.ok(p.x>=7.99&&p.x<=124.01&&p.y>=7.99&&p.y<=88.01)}}
})
test('a one-player online time trial records a finish but no imaginary multiplayer victory',()=>{
 const r=make(1,{motorStart:0},'AAAAA'),q=r.rounds[0],{p,keys}=play(q),at=r.startedAt+Math.ceil(p.f*1000/30)
 race(r,0,keys,at);const s=snapshot(r,'p0',at),row=roomProgress(s,at);assert.equal(row.win,null);assert.equal(row.correct,1);assert.equal(row.motorStats.win,null)
})
import {motorChampionship} from '../arcade/motor-progress.mjs'
test('a retired racer remains in the historical results, never displaces a remaining pilot in final standings',()=>{
 const s={code:'AAAAA',players:[{id:'a'},{id:'b'}],history:[{motorRank:[{id:'c',name:'Retirado',points:3200,finished:true,elapsed:10000},{id:'a',name:'A',points:1600,finished:true,elapsed:30000},{id:'b',name:'B',points:1000,finished:true,elapsed:45000}]}]};
 const rank=motorChampionship(s);assert.deepEqual(rank.map(r=>r.id),['a','b','c']);assert.equal(rank.at(-1).retired,true);assert.equal(rank.at(-1).points,3200)
})
