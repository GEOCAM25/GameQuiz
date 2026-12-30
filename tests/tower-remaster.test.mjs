import test from 'node:test';
import assert from 'node:assert/strict';
import {createSkill,actionSkill,tickSkill,publicSkill,towerPosition,towerAlignment,towerCanDrop,towerWidthPercent,towerPrecision,towerStyle,TOWER_STYLES,TOWER_BASE_WIDTH,TOWER_SETTLE_MS,TOWER_MIN_HOLD,TOWER_DROP_GRACE,skillRank} from '../arcade/rush-skill.mjs';
import {towerLayout,towerWorldX,towerWorldWidth,paintTowerBlock,makeTowerBlockAtlas,paintTowerSky,paintTowerAtmosphere,paintTowerCrane,TOWER_MATERIALS} from '../arcade/tower-art.mjs';
import {createMatch,addPlayer,begin,tick,snapshot,gameAction,validSettings} from '../arcade/engine.mjs';
import {parseChallenge,challengeURL} from '../arcade/challenge.mjs';
import {roomProgress,progressListHTML} from '../arcade/progress.mjs';
import {normalizeTowerStats,towerProgressDetail} from '../arcade/tower-progress.mjs';
import {mergeCloudRows} from '../arcade/cloud-profile.mjs';
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs';
import {progressGameMedals,gameMedals} from '../arcade/levels.mjs';
import {createGameServer} from '../server.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {roomAPI} from '../hosting/rooms.mjs';
const start=100000,end=start+45000,roster=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'Constructor '+i,look:{character:'c'+i}}));
const match=(n=1,style='urban')=>createSkill('tower',roster(n),42,start,end,n===1,{version:2,style});
function align(lane,x=lane.center,after=0){
 for(let t=Math.max(lane.moveAt+TOWER_MIN_HOLD,after);t<lane.moveAt+16000;t++)if(Math.abs(towerPosition(lane,t).x-x)<.00035)return t;
 throw Error('Alineación no encontrada');
}
function drop(g,id,t,receipt=t,extra={}){return actionSkill(g,id,{op:'drop',floor:g.lanes[id].floor,stamp:t,x:999,score:999999,...extra},receipt)}
test('tower v2 styles validated and deterministic, shared geometry independent of artwork',()=>{
 const seen=new Set();
 for(let seed=0;seed<90;seed++){
  const a=createSkill('tower',roster(1),seed,start,end,true,2),b=createSkill('tower',roster(1),seed,start,end,true,2);
  assert.equal(a.towerStyle,b.towerStyle);seen.add(a.towerStyle);
  const selected=createSkill('tower',roster(2),seed,start,end,false,{version:2,style:'sunset'});
  assert.equal(selected.towerStyle,'sunset');assert.equal(publicSkill(selected,'p1').towerStyle,'sunset');
  assert.deepEqual(towerAlignment(selected.lanes.p0,start+700),towerAlignment(a.lanes.p0,start+700));
 }
 assert.equal(seen.size,3);assert.equal(towerStyle('__proto__'),TOWER_STYLES.urban);
 assert.equal(validSettings({mode:'tower',towerStyle:'orbital'}).towerStyle,'orbital');assert.equal(validSettings({towerStyle:'not-a-style'}).towerStyle,undefined);
});
test('tower modern alignment never calls a miss perfect, thresholds follow width and phase',()=>{
 for(const width of [.56,.28,.1,.05,.036])for(const floor of [1,5,12,20,40,65]){
  const lane={rules:2,width,center:.5,moveAt:start,floor,done:false};
  for(let t=start;t<start+6500;t+=50){
   const cue=towerAlignment(lane,t);assert.ok(cue.window<=.032&&cue.window<=width*.15+1e-10);
   assert.ok(cue.limit>=.035&&cue.limit<=.06);assert.equal(cue.miss,cue.overlap<cue.limit);
   assert.ok(!(cue.perfect&&cue.miss));assert.ok(cue.ratio>=0&&cue.ratio<=1);assert.equal(cue.ready,t>=start+TOWER_MIN_HOLD);
  }
 }
 const old={width:.05,center:.5,moveAt:start,floor:1};const newLane={...old,rules:2};const t=align(newLane,.52);
 assert.equal(towerAlignment(newLane,t).perfect,false);
});
test('tower validates action timing and receipt lag, exact geometry and settling; ignored forged points',()=>{
 const g=match(),l=g.lanes.p0;
 assert.throws(()=>drop(g,'p0',start+10),/Espera/);
 let t=align(l);assert.throws(()=>drop(g,'p0',t,t+TOWER_DROP_GRACE+1),/fuera de tiempo/);
 assert.throws(()=>drop(g,'p0',t,t-101),/fuera de tiempo/);
 assert.throws(()=>actionSkill(g,'p0',{op:'drop',floor:1,stamp:NaN},t),/fuera de tiempo/);
 assert.equal(drop(g,'p0',t,t+240),true);
 assert.equal(l.floor,2);assert.equal(l.width,TOWER_BASE_WIDTH);assert.equal(l.perfect,1);
 assert.equal(g.players[0].score,150);assert.equal(l.moveAt,t+TOWER_SETTLE_MS);
 assert.equal(towerCanDrop(l,l.moveAt+79),false);assert.equal(towerCanDrop(l,l.moveAt+80),true);
 assert.throws(()=>actionSkill(g,'p0',{op:'drop',floor:1,stamp:t},t+500),/ya se colocó/);
 t=align(l);drop(g,'p0',t,t+120);assert.equal(l.floor,3);assert.equal(l.streak,2);assert.equal(g.players[0].score,320);
 assert.equal(l.events.length,2);assert.ok(towerPrecision(l)>=99);
});
test('partial placement has exact clipped geometry, shrinking support and separate debris; miss closes lane only',()=>{
 const g=match(2),l=g.lanes.p0,first=align(l);drop(g,'p0',first);
 const t=align(l,.73),cue=towerAlignment(l,t);assert.ok(!cue.perfect&&!cue.miss);
 const prior=l.width;drop(g,'p0',t);assert.equal(l.floor,3);assert.ok(Math.abs(l.width-cue.overlap)<.001);
 assert.ok(l.feedback.removed.width>0);assert.ok(Math.abs(l.feedback.removed.width+l.width-prior)<1e-9);assert.equal(l.streak,0);
 assert.ok(l.center>.5);assert.equal(towerWidthPercent(l),Math.round(l.width/TOWER_BASE_WIDTH*100));
 const miss=align(l,.14);drop(g,'p0',miss);assert.ok(l.done);assert.equal(l.failure,'miss');assert.equal(g.finished,false);
 assert.ok(!g.lanes.p1.done);assert.equal(g.players[1].score,0);assert.throws(()=>drop(g,'p0',miss+1000),/ya se colocó/);
 const pub=publicSkill(g,'p0');assert.ok(!Object.hasOwn(pub,'lanes'));assert.equal(pub.lane.events.length,3);
 pub.lane.events[1].removed.width=999;assert.notEqual(l.events[1].removed.width,999);
});
test('legacy tower series and v2 challenge URL preserve rule version, style and seed',()=>{
 const root='https://game.example/?room=ABCDE&token=private#other',old=parseChallenge('https://game.example/?juego=tower&serie=42&marca=222');
 assert.equal(old.config.rushVersion,1);
 const legacy=createMatch({code:'SOLO',seed:42,settings:old.config});addPlayer(legacy,{id:'p0',name:'QA'},start);begin(legacy,start);assert.equal(legacy.rush.towerRules,undefined);
 const l=legacy.rush.lanes.p0,t=align(l);assert.equal(towerPosition(l,legacy.rush.startAt).x,.14);actionSkill(legacy.rush,'p0',{op:'drop',floor:1},t);assert.equal(l.moveAt,t);
 const m=createMatch({code:'SOLO',seed:42,settings:{mode:'tower',towerStyle:'orbital'}});addPlayer(m,{id:'p0',name:'QA'},start);begin(m,start);assert.equal(m.rush.towerRules,2);assert.equal(m.rush.towerStyle,'orbital');
 for(const [room,v] of [[legacy,1],[m,2]]){
  const url=challengeURL(root,'tower',room,222),p=parseChallenge(url);assert.equal(p.config.rushVersion,v);assert.equal(p.config.challengeSeed,42);assert.ok(!url.includes('private')&&!url.includes('ABCDE'));
  if(v===2)assert.equal(p.config.towerStyle,'orbital');
 }
});
test('tower layout keeps the moving floor and cables inside portrait/landscape and overview',()=>{
 for(const h of [260,350,520,760,1110])for(const n of [1,2,7,15,54,90])for(const overview of [false,true]){
  const l=towerLayout(720,h,n,overview);assert.ok(l.step>=(overview?2.5:27)&&l.step<=52);if(overview&&n<=54)assert.equal(l.first,0);
  assert.ok(l.first>=0&&l.first<n);assert.ok(l.levelY-l.gap-l.depth>=10,{h,n,l});
  assert.ok(l.base+l.step<=h);assert.ok(l.levelY<=l.base-l.step);
  for(const center of [.14,.5,.86])assert.ok(towerWorldX(center,720)>=0&&towerWorldX(center,720)<=720);
  assert.ok(towerWorldWidth(.56,720)>towerWorldWidth(.05,720));
 }
});
test('tower art caches bounded block variants, supports original shapes and distinct skies',()=>{
 function make(){const calls=[];const grad={addColorStop(v,c){assert.ok(Number.isFinite(v));assert.ok(typeof c==='string')}};
  return new Proxy({calls},{get(o,k){if(k in o)return o[k];if(k==='createLinearGradient'||k==='createRadialGradient')return (...args)=>{assert.ok(args.every(Number.isFinite));return grad};
   return (...args)=>{for(const q of args)if(typeof q==='number')assert.ok(Number.isFinite(q),String(k));calls.push([k,...args.map(x=>typeof x==='object'?'canvas':x)])};
  },set(o,k,v){assert.ok(typeof v!=='number'||Number.isFinite(v));o[k]=v;return true}})
 }
 let count=0;const atlas=makeTowerBlockAtlas((w,h)=>{count++;assert.ok(w>0&&h>0);return {width:w,height:h,getContext:make}},1.5),c=make();
 for(let i=0;i<3;i++)for(const style of Object.keys(TOWER_MATERIALS))atlas.draw(c,20,100,160,31,style,7,{perfect:true});
 assert.equal(count,3);for(let floor=0;floor<60;floor++)atlas.draw(c,30,120,100+floor,35,'urban',floor);assert.ok(atlas.size<=36);
 const scene=[];for(const style of Object.keys(TOWER_MATERIALS))for(let stage=1;stage<=4;stage++){const ctx=make();paintTowerSky(ctx,720,390,style,stage);paintTowerAtmosphere(ctx,720,390,stage,1000);scene.push(JSON.stringify(ctx.calls));}
 assert.ok(new Set(scene).size>=4);paintTowerBlock(c,50,90,5,25,'orbital',12);paintTowerCrane(c,720,100,100,70,16,'urban');atlas.clear();assert.equal(atlas.size,0);
});
test('tower full-round stats and medals retain private bounded numbers, never coordinates or gestures',()=>{
 const room=createMatch({code:'SOLO',seed:42,settings:{mode:'tower',towerStyle:'sunset'}});addPlayer(room,{id:'p0',name:'QA'},start);begin(room,start);
 const g=room.rush,l=g.lanes.p0;for(let i=0;i<22;i++){const t=align(l);gameAction(room,room.players[0],{type:'rush',roundId:g.roundId,input:{op:'drop',floor:l.floor,stamp:t}},t)}
 tick(room,g.endAt);const s=snapshot(room,'p0',g.endAt),row=roomProgress(s,g.endAt);
 assert.equal(row.towerStats.floors,22);assert.equal(row.towerStats.perfect,22);assert.equal(row.towerStats.streak,22);assert.equal(row.towerStats.width,100);assert.equal(row.towerStats.style,'sunset');assert.equal(row.towerStats.failed,false);
 assert.match(row.key7,/torre-v2/);assert.match(progressListHTML([row]),/Ciudad del cobre · 22 pisos/);
 const bad=normalizeTowerStats({...row.towerStats,perfect:999,streak:999,width:999,private:'secret'});
 assert.equal(bad.perfect,22);assert.equal(bad.streak,22);assert.equal(bad.width,100);assert.equal(bad.private,undefined);
 const synced=mergeProfileRows([],[{...row,towerStats:{...row.towerStats,private:'secret'}}],g.endAt+1);assert.ok(!JSON.stringify(synced).includes('secret'));
 const agg=profileSummary(synced,true).bestGames[0];assert.equal(agg.towerBestHeight,22);assert.equal(agg.towerStableWidth,100);assert.equal(agg.towerStylesCount,1);assert.ok(!Object.hasOwn(agg,'towerStyles'));
 const local=progressGameMedals(mergeCloudRows([row],synced))[0];assert.equal(gameMedals(local).filter(x=>/Arquitecto|Pulso perfecto|Cimientos firmes|Rascacielos/.test(x.name)).length,4);
 assert.match(towerProgressDetail(bad),/22 perfectos/);
});
test('tower 30 lanes remain independent, ties share rank and early quit is excluded',()=>{
 const g=match(30);const t=align(g.lanes.p0);for(const p of g.players)drop(g,p.id,t,t+110);
 g.players[0].left=true;assert.throws(()=>drop(g,'p0',t+1000),/No participas/);
 tickSkill(g,end);assert.equal(g.winners.length,29);assert.ok(g.players.every(p=>p.score===150));assert.equal(skillRank(g.players,'p9'),1);assert.equal(skillRank(g.players,'p0'),0);
 assert.ok(!Object.hasOwn(publicSkill(g,'p25'),'lanes'));
});
test('tower exact deadline, stale and failed inputs cannot award progress after a completed round',()=>{
 const g=match(),l=g.lanes.p0;
 tickSkill(g,end);assert.equal(g.finished,true);assert.equal(g.endedAt,end);assert.throws(()=>drop(g,'p0',start+500,end+1),/activa/);
 const second=match();const t=align(second.lanes.p0);drop(second,'p0',t);const old=t;const next=align(second.lanes.p0);
 assert.throws(()=>drop(second,'p0',old,next+1),/fuera de tiempo|Espera/);
 assert.ok(second.lanes.p0.floor===2);
});

test('Node HTTP: 30 tower players, synchronized style and precision, duplicate dropped floor rejected, replay host only',async t=>{
 let now=start;const server=createGameServer({clock:()=>now});await new Promise(r=>server.server.listen(0,'127.0.0.1',r));t.after(()=>server.close());
 const url='http://127.0.0.1:'+server.server.address().port+'/api/';
 async function call(path,body,token,status=200){const res=await fetch(url+path,{method:body?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const data=await res.json();assert.equal(res.status,status,data.error||path);return data}
 const a=await call('create',{name:'Torre HTTP A',settings:{mode:'tower',towerStyle:'orbital'}},null,201),group=[a];
 for(let i=1;i<30;i++)group.push(await call('join',{name:'Torre HTTP '+i,code:a.state.code}));
 await call('join',{name:'Extra',code:a.state.code},null,400);
 for(const p of group.slice(1))await call('action',{type:'ready',ready:true},p.token);
 const first=(await call('action',{type:'start'},a.token)).state,roundId=first.rush.roundId,at=align(first.rush.lane);assert.equal(first.rush.towerStyle,'orbital');
 now=at+180;const input={type:'rush',roundId,input:{op:'drop',floor:1,stamp:at,x:999,score:999999}};
 const replies=await Promise.all(group.map(p=>call('action',input,p.token)));assert.ok(replies.every(r=>r.state.rush.lane.floor===2&&r.state.rush.lane.perfect===1));
 await call('action',input,group[0].token,400);
 const read=(await call('state',null,group[4].token)).state;assert.equal(read.rush.lane.floor,2);assert.equal(read.rush.lane.width,TOWER_BASE_WIDTH);assert.equal(read.rush.ranking[0].score,150);
 assert.ok(!Object.hasOwn(read.rush,'lanes'));
 const t2=align(read.rush.lane);now=t2+100;
 const second={type:'rush',roundId,input:{op:'drop',floor:2,stamp:t2}};await call('action',second,a.token);
 await call('action',{type:'leave'},group.at(-1).token);await call('state',null,group.at(-1).token,401);
 now=first.rush.endAt+5;await new Promise(r=>setTimeout(r,250));
 const results=await Promise.all(group.slice(0,-1).map(p=>call('state',null,p.token)));assert.ok(results.every(r=>r.state.phase==='results'));assert.deepEqual(results[0].state.rush.ranking,results[18].state.rush.ranking);assert.deepEqual(results[0].state.rush.winners,[a.state.me]);
 await call('action',{type:'replay'},group[1].token,403);const lobby=await call('action',{type:'replay'},a.token);assert.equal(lobby.state.phase,'lobby');
});
test('D1 30 simultaneous placements and a delayed CAS preserve trusted receipt, not arbitrary stale timestamps',async()=>{
 const sql=new DatabaseSync(':memory:');try{
  for(const name of ['0000_game_rooms.sql','0001_game_profiles.sql','0002_profile_names.sql'])sql.exec(readFileSync('drizzle/'+name,'utf8'));
  let now=start,force=false,retries=0;
  const db={prepare(query){const st=sql.prepare(query);return {bind(...args){return {first:()=>st.get(...args),all:()=>({results:st.all(...args)}),run:()=>{if(force&&query.startsWith('UPDATE game_rooms SET revision')){force=false;retries++;now+=900;return {meta:{changes:0}}}return {meta:st.run(...args)}}}}}}};
  async function call(path,body,token,status=200){const req=new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.29',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const res=await roomAPI(req,db,async()=>[],()=>now),data=await res.json();assert.equal(res.status,status,data.error||path);return data}
  const a=await call('create',{name:'Torre D1 A',settings:{mode:'tower',towerStyle:'sunset'}},null,201),group=[a];
  for(let i=1;i<30;i++)group.push(await call('join',{name:'Torre D1 '+i,code:a.state.code}));
  for(const p of group.slice(1))await call('action',{type:'ready',ready:true},p.token);
  const first=(await call('action',{type:'start'},a.token)).state,roundId=first.rush.roundId,at=align(first.rush.lane);
  now=at+160;const input={type:'rush',roundId,input:{op:'drop',floor:1,stamp:at}};
  const replies=await Promise.all(group.map(p=>call('action',input,p.token)));assert.ok(replies.every(r=>r.state.rush.lane.floor===2&&r.state.rush.lane.perfect===1));
  let state=(await call('state',null,a.token)).state;assert.equal(state.rush.towerStyle,'sunset');
  const t2=align(state.rush.lane);now=t2;const second={type:'rush',roundId,input:{op:'drop',floor:2,stamp:t2}};
  force=true;const result=await call('action',second,a.token);assert.equal(retries,1);assert.equal(result.state.rush.lane.floor,3);assert.equal(result.state.rush.lane.perfect,2);
  await call('action',second,group[1].token,400);
  now=first.rush.endAt+1;const aa=(await call('state',null,a.token)).state,bb=(await call('state',null,group[1].token)).state;assert.equal(aa.phase,'results');assert.deepEqual(aa.rush.ranking,bb.rush.ranking);assert.deepEqual(aa.rush.winners,[a.state.me]);assert.equal(bb.rush.lane.floor,2);
 }finally{sql.close()}
});
test('maximum 30 participant towers keep snapshots bounded; private events do not leak',()=>{
 const g=match(30),l=g.lanes.p0;
 while(!g.finished){const t=align(l);if(t>=g.endAt)break;for(const p of g.players)drop(g,p.id,t);}
 if(!g.finished)tickSkill(g,end);assert.ok(g.players.every(p=>p.score===g.players[0].score));assert.ok(g.winners.length===30);
 assert.ok(g.players.every(p=>g.lanes[p.id].events.length<=12));
 const own=publicSkill(g,'p12',end);assert.ok(JSON.stringify(own).length<40000);
 assert.ok(JSON.stringify(g).length<450000);assert.ok(own.players.every(p=>!Object.hasOwn(p,'blocks')&&!Object.hasOwn(p,'events')));
});

test('fallen tower player can spectate only one active rival, switch and fall back when they leave',()=>{
 const g=match(4),a=g.lanes.p0,b=g.lanes.p1,c=g.lanes.p2;
 assert.equal(publicSkill(g,'p0').towerSpectator,null);
 let t=align(a,.14);drop(g,'p0',t);assert.ok(a.width<TOWER_BASE_WIDTH);
 t=align(a,.86);drop(g,'p0',t);assert.equal(a.done,true);assert.equal(g.finished,false);
 assert.throws(()=>actionSkill(g,'p1',{op:'watch',target:'p2'},t+1),/Termina tu torre/);
 const initial=publicSkill(g,'p0');assert.equal(initial.towerSpectator.id,'p1');assert.ok(!Object.hasOwn(initial.towerSpectator.lane,'events'));assert.equal(publicSkill(g,'p1').towerSpectator,null);
 const score=g.players[0].score,seq=g.seq;
 assert.throws(()=>actionSkill(g,'p0',{op:'watch',target:'p0'},t+1),/terminó/);
 assert.equal(actionSkill(g,'p0',{op:'watch',target:'p2'},t+2),true);assert.equal(g.seq,seq+1);
 assert.equal(actionSkill(g,'p0',{op:'watch',target:'p2'},t+3),false);
 assert.equal(publicSkill(g,'p0').towerSpectator.id,'p2');assert.equal(g.players[0].score,score);
 const tb=align(b,b.center,t+5);drop(g,'p1',tb);
 const tc=align(c,c.center,t+5);drop(g,'p2',tc);
 const watched=publicSkill(g,'p0').towerSpectator;assert.equal(watched.lane.floor,2);watched.lane.blocks[0].x=999;assert.notEqual(c.blocks[0].x,999);
 g.players[2].left=true;assert.equal(publicSkill(g,'p0').towerSpectator.id,'p1');
 tickSkill(g,end);assert.equal(publicSkill(g,'p0').towerSpectator,null);assert.ok(!g.winners.includes('p0'));
});

test('D1 persistent spectator switches only after elimination, recovers selection and rejects inactive targets',async()=>{
 const sql=new DatabaseSync(':memory:');try{
  for(const name of ['0000_game_rooms.sql','0001_game_profiles.sql','0002_profile_names.sql'])sql.exec(readFileSync('drizzle/'+name,'utf8'));
  const db={prepare(query){const st=sql.prepare(query);return {bind(...args){return {first:()=>st.get(...args),all:()=>({results:st.all(...args)}),run:()=>({meta:st.run(...args)})}}}}};
  let now=start;async function call(path,body,token,status=200){const req=new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.30',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const res=await roomAPI(req,db,async()=>[],()=>now),data=await res.json();assert.equal(res.status,status,data.error||path);return data}
  const a=await call('create',{name:'QA caido',settings:{mode:'tower'}},null,201),b=await call('join',{name:'QA vivo B',code:a.state.code}),c=await call('join',{name:'QA vivo C',code:a.state.code});
  for(const p of [b,c])await call('action',{type:'ready',ready:true},p.token);
  const state=(await call('action',{type:'start'},a.token)).state,roundId=state.rush.roundId;
  const doDrop=async(p,s,target)=>{now=align(s.rush.lane,target);return (await call('action',{type:'rush',roundId,input:{op:'drop',floor:s.rush.lane.floor,stamp:now}},p.token)).state};
  let aa=await doDrop(a,state,.14);aa=await doDrop(a,aa,.86);assert.equal(aa.rush.lane.done,true);assert.ok(aa.rush.towerSpectator);
  await call('action',{type:'rush',roundId,input:{op:'watch',target:a.state.me}},b.token,400);
  const picked=await call('action',{type:'rush',roundId,input:{op:'watch',target:c.state.me}},a.token);
  assert.equal(picked.state.rush.towerSpectator.id,c.state.me);assert.ok(!Object.hasOwn(picked.state.rush.towerSpectator.lane,'events'));
  const reentered=(await call('state',null,a.token)).state;assert.equal(reentered.rush.towerSpectator.id,c.state.me);
  await call('action',{type:'leave'},c.token);const after=(await call('state',null,a.token)).state;assert.equal(after.rush.towerSpectator.id,b.state.me);
  await call('action',{type:'rush',roundId,input:{op:'watch',target:c.state.me}},a.token,400);
  assert.equal(after.rush.ranking.find(p=>p.id===a.state.me).score,100);
 }finally{sql.close()}
});
