import test from 'node:test';
import assert from 'node:assert/strict';
import {rackPoolModern,simulatePoolModern,legalCueModern,poolModernInputs,POOL_CLOTH,resetPoolBall} from '../arcade/pool-modern-physics.mjs';
import {modernPoolSettings,modernPoolTargets,evaluatePoolModern,modernPoolBot} from '../arcade/pool-modern.mjs';
import {createMatch,addPlayer,begin,snapshot,gameAction,tick,pauseAction,playerLeft,validSettings} from '../arcade/engine.mjs';
const at=1000,ball=(id,x,y,down=false)=>({id,x,y,down});
const room=(opts={},solo=false)=>{const r=createMatch({code:solo?'SOLO':'ABCDE',seed:93,settings:{mode:'pool',poolRules:2,...opts}});addPlayer(r,{id:'a',name:'Uno'},at);if(!solo)addPlayer(r,{id:'b',name:'Dos'},at);begin(r,at);return r};
const shoot=(r,id,a,t=at)=>gameAction(r,r.players.find(p=>p.id===id),{type:'pool',kind:'shoot',seq:r.pool.seq,...a},t);
const settle=r=>tick(r,r.pool.readyAt+1);
test('Three racks and cloths, fixed-step and deterministic effects; no NaN',()=>{
 for(const variant of ['normal','quick','nine'])for(const cloth of Object.keys(POOL_CLOTH)){const rack=rackPoolModern(variant);assert.equal(rack.length,variant==='normal'?16:variant==='quick'?8:10);assert.equal(new Set(rack.map(b=>b.id)).size,rack.length);const cmd={angle:0,power:1,side:.45,vertical:-.35},a=simulatePoolModern(rack,cmd,{cloth,breakShot:true}),b=simulatePoolModern(rack,cmd,{cloth,breakShot:true});assert.deepEqual(a,b);assert.equal(a.first,1);assert.ok(a.frames.length>1&&a.frames.length<=182);assert.ok(a.events.length<=180);assert.ok(a.balls.every(b=>Number.isFinite(b.x)&&Number.isFinite(b.y)));assert.ok(a.pockets.every(p=>p.pocket>=0&&p.pocket<6))}
 assert.throws(()=>poolModernInputs({angle:0,power:1,side:1,vertical:1}),/efecto/);assert.throws(()=>poolModernInputs({angle:NaN,power:1}),/dirección/);assert.doesNotThrow(()=>poolModernInputs(poolModernInputs({angle:0,power:1,side:.707,vertical:.707})));
});
test('Spin changes cue trajectory after collision; fast cloth travels farther; kitchen placement is respected',()=>{
 const r=[ball(0,200,250),ball(1,400,250)],draw=simulatePoolModern(r,{angle:0,power:.5,vertical:-1}),follow=simulatePoolModern(r,{angle:0,power:.5,vertical:1});
 assert.ok(draw.balls[0].x<follow.balls[0].x);
 const a=simulatePoolModern([ball(0,200,200)],{angle:0,power:.3},{cloth:'fast'}),b=simulatePoolModern([ball(0,200,200)],{angle:0,power:.3},{cloth:'practice'});assert.ok(a.balls[0].x>b.balls[0].x);assert.ok(legalCueModern(r,200,200,{breakArea:true}));assert.equal(legalCueModern(r,300,200,{breakArea:true}),false);
 const spot=[ball(0,690,250),ball(8,500,250,true)];assert.ok(resetPoolBall(spot,8));assert.ok(Math.hypot(spot[0].x-spot[1].x,spot[0].y-spot[1].y)>23);
});
test('Nine ball must touch lowest-numbered ball first; legal combination wins, foul respots nine',()=>{
 const g=room({poolVariant:'nine'}).pool;g.frameShots=1;g.balls=[ball(0,500,220),ball(2,500,90),ball(9,500,50)];
 assert.deepEqual(modernPoolTargets(g,0).map(b=>b.id),[2]);const shot={balls:g.balls.map(b=>({...b,down:b.id===9})),potted:[9],pockets:[{id:9,pocket:1}],first:2,rail:true,railIds:[2]};assert.equal(evaluatePoolModern(g,shot).winner,0);
 const foul={...shot,first:9};const out=evaluatePoolModern(g,foul);assert.equal(out.winner,null);assert.equal(out.foul,true);assert.deepEqual(out.respot,[9]);
});
test('Eight ball called pocket, early black and strict break are handled without fictional points',()=>{
 const g=room({poolCall:true,poolStrictBreak:true}).pool;g.frameShots=1;g.groups=['solids','stripes'];g.balls=[ball(0,500,220),ball(8,500,90),ball(9,700,200)];
 const shot={balls:g.balls.map(b=>({...b,down:b.id===8})),potted:[8],pockets:[{id:8,pocket:1}],first:8,rail:true,railIds:[8]};assert.equal(evaluatePoolModern(g,shot,1).winner,0);assert.equal(evaluatePoolModern(g,shot,4).winner,1);g.balls.push(ball(1,200,300));assert.equal(evaluatePoolModern(g,shot,1).winner,1);
 g.frameShots=0;const weak={...shot,first:1,potted:[],pockets:[],railIds:[2],balls:g.balls};assert.equal(evaluatePoolModern(g,weak).foul,true);
});
test('Modern server shot locks duplicates, confirms contact then advances, records spin & pockets',()=>{
 const r=room({poolVariant:'quick',poolClock:30});const n=r.pool.seq;shoot(r,'a',{angle:0,power:1,side:.4,vertical:.2});assert.throws(()=>gameAction(r,r.players[0],{type:'pool',kind:'shoot',angle:0,power:1,seq:n},at),/turno/);
 assert.equal(r.pool.shot.input.side,.4);assert.ok(r.pool.shot.events.some(e=>e.kind==='contact'));assert.equal(r.deadline,r.pool.readyAt+30000);settle(r);assert.equal(r.pool.shot,null);assert.equal(r.pool.stats[0].manual,1);
});
test('Group pause freezes authoritative shot animation and resumes from exact time',()=>{
 const r=room();shoot(r,'a',{angle:0,power:1});const {at:sa,readyAt}=r.pool.shot,deadline=r.deadline;
 pauseAction(r,r.players[1],{type:'pause'},at+400);tick(r,readyAt+1000);assert.ok(r.pool.shot);pauseAction(r,r.players[0],{type:'resume'},at+1000);tick(r,at+3999);assert.ok(r.pause);tick(r,at+4000);assert.equal(r.pause,null);assert.equal(r.pool.shot.at,sa+3600);assert.equal(r.pool.shot.readyAt,readyAt+3600);assert.equal(r.deadline,deadline+3600);
});
test('Best of three: winner clinches at two frames; score only awarded after result with manual participation',()=>{
 const r=room({poolVariant:'quick',poolSeries:3});const g=r.pool;
 for(let i=0;i<2;i++){g.turn=0;g.frameShots=1;g.points[0]=3;g.balls=[ball(0,500,220),ball(1,500,90),ball(2,700,300)];shoot(r,'a',{angle:-Math.PI/2,power:.5},g.readyAt+1);g.stats[1].manual=1;settle(r);if(i===0){assert.equal(g.stage,'frame-result');assert.equal(g.frameWins[0],1);const deadline=r.deadline;tick(r,deadline);assert.equal(g.frame,2);assert.equal(g.stage,'playing');assert.equal(g.turn,1)}}
 assert.equal(r.phase,'results');assert.equal(g.winner,0);assert.equal(g.frameWins[0],2);assert.equal(g.records.length,2);assert.equal(g.outcome.competitive,true);
});
test('Reconnect retains table and time; timeout after grace ends without false win',()=>{
 const r=room();const original=structuredClone(r.pool.balls);r.players[0].connected=false;tick(r,at+1000);assert.equal(r.pool.reconnect.id,'a');assert.equal(r.deadline,at+91000);r.players[0].connected=true;tick(r,at+50000);assert.equal(r.pool.reconnect,null);assert.deepEqual(r.pool.balls,original);r.players[0].connected=false;tick(r,at+51000);tick(r,at+141000);assert.equal(r.phase,'results');assert.equal(r.pool.winner,null);assert.equal(r.pool.outcome.competitive,false);
 const other=room();other.players.pop();playerLeft(other,at+100);assert.equal(other.phase,'results');assert.equal(other.pool.winner,null);
});
test('Bot uses supported input and correct smallest target, and choices deterministic without mutating table',()=>{
 for(const variant of ['normal','quick','nine'])for(const cpu of ['easy','normal','hard']){const r=room({poolVariant:variant,poolCPU:cpu},true),g=r.pool;g.frameShots=1;g.turn=1;g.ballInHand=true;const before=structuredClone(g),a=modernPoolBot(g,1);assert.deepEqual(a,modernPoolBot(g,1));assert.deepEqual(g,before);assert.doesNotThrow(()=>poolModernInputs(a));if(a.place)assert.ok(legalCueModern(g.balls,a.place.x,a.place.y));}
});
import {roomProgress} from '../arcade/progress.mjs';
import {poolAchievementMedals,normalizePoolStats} from '../arcade/pool-progress.mjs';
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs';
import {mergeCloudRows} from '../arcade/cloud-profile.mjs';
import {POOL_MESHES} from '../arcade/pool-models.mjs';
test('Seeded racks vary while retaining 8 in center, opposite back corners, 9 center and apex one',()=>{
 const signatures=new Set();for(let seed=0;seed<40;seed++){const normal=rackPoolModern('normal',seed);assert.deepEqual(normal,rackPoolModern('normal',seed));assert.equal(normal.find(b=>b.id===1).x,690);assert.equal(normal.find(b=>b.id===8).y,250);const back=normal.filter(b=>Math.abs(b.x-(690+4*20.65))<.01).sort((a,b)=>a.y-b.y);assert.ok((back[0].id<8)!==(back.at(-1).id<8));signatures.add(JSON.stringify(normal));const nine=rackPoolModern('nine',seed);assert.equal(nine.find(b=>b.id===9).y,250);assert.equal(nine.find(b=>b.id===1).x,690)}assert.equal(signatures.size,40);
});
test('Blender cue and ball meshes finite, valid indices, outward normals and low LOD reduced',()=>{
 let tris={};for(const [lod,data] of Object.entries(POOL_MESHES)){let sum=0;for(const [name,m] of [...Object.entries(data).filter(([n])=>n!=='cue'),...Object.entries(data.cue)]){assert.equal(m.position.length,m.normal.length);assert.ok(m.position.every(Number.isFinite)&&m.normal.every(Number.isFinite));assert.ok(m.index.every(i=>Number.isInteger(i)&&i>=0&&i<m.position.length/3));sum+=m.index.length/3;if(['ball','capA','stripe','capB'].includes(name))for(let j=0;j<m.position.length;j+=3)assert.ok(m.position[j]*m.normal[j]+m.position[j+1]*m.normal[j+1]+m.position[j+2]*m.normal[j+2]>.85)}tris[lod]=sum}assert.ok(tris.low<tris.high/2);
});
test('Progress is derived from safe frame records, rejects impossible statistics and merges partial snapshots',()=>{
 const r=room({poolVariant:'quick',poolSeries:3}),g=r.pool,rows=[];
 for(let i=0;i<2;i++){g.turn=0;g.frameShots=1;g.points[0]=3;g.balls=[ball(0,500,220),ball(1,500,90),ball(2,700,300)];shoot(r,'a',{angle:-Math.PI/2,power:.5},g.readyAt+1);g.stats[1].manual=1;settle(r);rows.push(roomProgress(snapshot(r,'a',g.readyAt+1)));if(i===0)tick(r,r.deadline)}
 const final=rows.at(-1);assert.ok(final.completed&&final.win===true);assert.equal(final.poolStats.records.length,2);assert.equal(final.score,2200);assert.equal(final.score,g.totalPotted[0]*100+g.frameWins[0]*1000);
 const merged=mergeProfileRows(mergeProfileRows([],rows,Date.now()),[rows[0],final],Date.now());assert.equal(merged.length,1);assert.equal(merged[0].score,2200);assert.equal(mergeCloudRows(rows,[rows[0],final])[0].poolStats.records.length,2);assert.equal(poolAchievementMedals(profileSummary(merged,true).bestGames[0],true).length,8);
 assert.equal(normalizePoolStats({...final.poolStats,records:final.poolStats.records.map((r,i)=>i?r:{...r,banks:999})}),null);
});
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {roomAPI} from '../hosting/rooms.mjs';
test('D1 two-player modern Pool: same seeded table, pause during shot, reconnect, exact shared results and rematch',async t=>{
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());for(const f of ['0000_game_rooms','0001_game_profiles','0002_profile_names'])sql.exec(readFileSync('drizzle/'+f+'.sql','utf8'));const db={prepare(q){const stmt=sql.prepare(q);return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}}};let now=10000;
 async function api(route,body,auth,status=200){const res=await roomAPI(new Request('https://test.local/api/'+route,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.188',...(auth?{Authorization:'Bearer '+auth}:{})},body:body?JSON.stringify(body):undefined}),db,async()=>[],()=>now);const data=await res.json();assert.equal(res.status,status,data.error||route);return data}
 const host=await api('create',{name:'QA A',settings:{mode:'pool',poolRules:2,poolVariant:'quick',poolCloth:'practice',poolTheme:'blue',poolClock:30,poolSeries:1,countIn:true}},null,201),guest=await api('join',{name:'QA B',code:host.state.code});await api('action',{type:'ready',ready:true},guest.token);let state=(await api('action',{type:'start'},host.token)).state;assert.equal(state.pool.rules,2);now+=3100;
 const a=(await api('state',null,host.token)).state,b=(await api('state',null,guest.token)).state;assert.deepEqual(a.pool.balls,b.pool.balls);const command={type:'pool',kind:'shoot',seq:a.pool.seq,angle:Math.PI,power:.45,side:.2,vertical:-.1};await api('action',command,host.token);await api('action',command,host.token,400);const shot=(await api('state',null,guest.token)).state.pool.shot;assert.ok(shot.frames.length>1);
 now+=300;await api('action',{type:'pause'},guest.token);now+=1000;const frozen=(await api('state',null,host.token)).state;assert.deepEqual(frozen.pool.shot.frames,shot.frames);await api('action',{type:'resume'},host.token);now+=3001;state=(await api('state',null,guest.token)).state;assert.equal(state.pause,null);assert.ok(state.pool.shot.readyAt>shot.readyAt);
 const byId=new Map([[host.state.me,host],[guest.state.me,guest]]);
 for(let i=0;i<100;i++){const st=(await api('state',null,host.token)).state;await api('state',null,guest.token);if(st.phase==='results')break;if(st.pool.shot){now=st.pool.readyAt+1;continue}if(st.pool.stage==='frame-result'){await api('action',{type:'pool',kind:'next',seq:st.pool.seq},host.token);continue}const u=byId.get(st.pool.ids[st.pool.turn]),cmd=modernPoolBot(st.pool,77);let seq=st.pool.seq;if(cmd.place&&st.pool.ballInHand){const placed=await api('action',{type:'pool',seq,kind:'place',...cmd.place},u.token);seq=placed.state.pool.seq}await api('action',{type:'pool',seq,kind:'shoot',...cmd},u.token);now+=20}
 const aFinal=(await api('state',null,host.token)).state,bFinal=(await api('state',null,guest.token)).state;assert.equal(aFinal.phase,'results');assert.equal(bFinal.phase,'results');assert.deepEqual(aFinal.pool.balls,bFinal.pool.balls);assert.deepEqual(aFinal.pool.outcome,bFinal.pool.outcome);assert.ok(roomProgress(aFinal)?.poolStats);assert.ok(roomProgress(bFinal)?.poolStats);assert.equal((await api('action',{type:'replay'},host.token)).state.phase,'lobby');
});
test('Legitimate break-and-run victory is competitive even if the opponent never got a shot; idle loser receives no XP',()=>{
 const r=room({poolVariant:'quick'}),g=r.pool;g.frameShots=1;g.points[0]=3;g.balls=[ball(0,500,220),ball(1,500,90),ball(2,700,300)];shoot(r,'a',{angle:-Math.PI/2,power:.5});settle(r);assert.equal(g.winner,0);assert.ok(g.competitive);assert.equal(roomProgress(snapshot(r,'a')).win,true);assert.equal(roomProgress(snapshot(r,'b')),null);
});
import {challengeURL,parseChallenge} from '../arcade/challenge.mjs';
test('Shared Pool settings reproduce configuration without scores or private room parameters',()=>{
 const match={settings:{mode:'pool',...modernPoolSettings({poolVariant:'normal',poolSeries:5,poolClock:90,poolCPU:'hard',poolCloth:'fast',poolTheme:'neon',poolGuide:'short',poolStrictBreak:true,poolCall:true})}};
 const link=challengeURL('https://example.com/?token=secret&room=ABCDE#private','pool',match,1234),url=new URL(link);
 assert.equal(url.searchParams.has('token'),false);assert.equal(url.searchParams.has('room'),false);assert.equal(url.searchParams.has('marca'),false);assert.equal(url.hash,'');
 assert.deepEqual(modernPoolSettings(parseChallenge(link).config),modernPoolSettings(match.settings));
 assert.equal(parseChallenge('https://example.com/?juego=pool&reglas=2&poolVariant=nine&poolCall=1&poolClock=999').config.poolCall,false);
});
test('600 seeded shots across three cloths: bounded physics, unique pocket events, monotonic event times',()=>{
 let n=147;const random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<600;i++){
  const variant=['normal','quick','nine'][i%3],cloth=Object.keys(POOL_CLOTH)[Math.floor(i/3)%3],balls=rackPoolModern(variant,i),phi=random()*Math.PI*2,spin=random();
  const shot=simulatePoolModern(balls,{angle:i%2?random()*.8-.4:random()*Math.PI*2,power:.12+random()*.88,side:Math.cos(phi)*spin,vertical:Math.sin(phi)*spin},{cloth,breakShot:i%2===1});
  assert.equal(shot.balls.length,balls.length);assert.equal(new Set(shot.potted).size,shot.potted.length);assert.ok(shot.balls.every(b=>Number.isFinite(b.x)&&Number.isFinite(b.y)&&b.x>=-1&&b.x<=1001&&b.y>=-1&&b.y<=501));assert.ok(shot.events.every((e,j)=>j===0||e.ms>=shot.events[j-1].ms));assert.ok(shot.frames.length<=182&&shot.events.length<=180);
 }
});
