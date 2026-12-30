import test from 'node:test';
import assert from 'node:assert/strict';
import {createSkill,actionSkill,tickSkill,publicSkill,orchard,fruitPosition,fruitWindow,fruitVisible,fruitKeySlot,fruitCoverage,FRUIT_MODERN_KINDS,FRUIT_HIT_GRACE} from '../arcade/rush-skill.mjs';
import {fruitCanvasLayout,fruitInputRadius,fruitSegmentHit,fruitSegmentTargets} from '../arcade/fruit-input.mjs';
import {fruitClockEstimate} from '../arcade/fruit-clock.mjs';
import {createMatch,addPlayer,begin,snapshot,gameAction,tick,playerLeft} from '../arcade/engine.mjs';
import {challengeURL,parseChallenge} from '../arcade/challenge.mjs';
import {roomProgress,progressListHTML} from '../arcade/progress.mjs';
import {normalizeFruitStats,fruitProgressDetail,fruitAchievementMedals} from '../arcade/fruit-progress.mjs';
import {mergeCloudRows} from '../arcade/cloud-profile.mjs';
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs';
import {progressGameMedals,gameMedals} from '../arcade/levels.mjs';
import {createGameServer} from '../server.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {roomAPI} from '../hosting/rooms.mjs';
const base=100000, end=base+30000, roster=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'Cosechador '+i,look:{character:'c'+i}}));
const modern=(n=2,seed=42)=>createSkill('fruit',roster(n),seed,base,end,false,2);
function cut(g,id,item,at=item.at+item.duration*.5,receipt=at){
 return actionSkill(g,id,{op:'slice',targets:[item.id],stamps:[at],points:999999},receipt)
}
test('orchard v2 is deterministic, every species occurs, hazards arrive later, keys never collide through 400 seeds',()=>{
 for(let seed=0;seed<400;seed++){
  const items=orchard(seed,base,end,2),other=orchard(seed,base,end,2);
  assert.deepEqual(items,other);
  assert.ok(items.length>65&&items.length<85);
  const food=items.filter(f=>f.kind!=='bomb');assert.equal(new Set(food.map(f=>f.kind)).size,FRUIT_MODERN_KINDS.length);
  assert.ok(food.length>55);assert.ok(items.filter(f=>f.kind==='bomb').length>5);
  assert.ok(items.every(f=>f.kind!=='bomb'||f.wave>=3));assert.equal(new Set(items.map(f=>f.id)).size,items.length);
  for(const item of items){
   assert.ok(item.x0>=.09&&item.x1<=.91);assert.ok(item.peak>=.14&&item.peak<=.47);assert.ok(item.at<end);
   const w=fruitWindow(item);assert.ok(w.start>item.at&&w.end<item.at+item.duration);
   assert.ok(!fruitVisible(item,w.start-1,true));assert.ok(fruitVisible(item,w.start+1,true));assert.ok(!fruitVisible(item,w.end+1,true));
   assert.ok(Math.abs(fruitPosition(item,item.at+item.duration/2).y-item.peak)<1e-9);
  }
  for(const t of items.flatMap(f=>[f.at,f.at+f.duration])){
   const active=items.filter(f=>t>=f.at&&t<=f.at+f.duration),slots=active.map(fruitKeySlot);
   assert.ok(slots.every(k=>k>=1&&k<=9));assert.equal(new Set(slots).size,slots.length);assert.ok(active.length<=8);
  }
 }
});
test('hazard placement reduces bomb/fruit overlap by at least half in mixed wave samples',()=>{
 const counts=[0,0],pairs=[0,0],overlaps=[0,0];
 for(let ver=1;ver<=2;ver++)for(let seed=0;seed<120;seed++){
  const items=orchard(seed,base,end,ver);
  for(let t=base;t<end;t+=100){
   const visible=items.filter(x=>fruitVisible(x,t,ver===2));
   for(let i=0;i<visible.length;i++)for(let j=i+1;j<visible.length;j++){
    const a=visible[i],b=visible[j],p=fruitPosition(a,t),q=fruitPosition(b,t);
    const overlapping=Math.hypot((p.x-q.x)*720,(p.y-q.y)*520)<fruitInputRadius(a.kind,720,520)+fruitInputRadius(b.kind,720,520);
    pairs[ver-1]++;if(overlapping)overlaps[ver-1]++;
    if(overlapping&&(a.kind==='bomb'||b.kind==='bomb'))counts[ver-1]++;
   }
  }
 }
 assert.ok(counts[1]<counts[0]*.5,{counts});assert.ok(overlaps[1]/pairs[1]<overlaps[0]/pairs[0]);
});
test('modern cuts reject hidden launches, late/forged/future timestamps, duplicate ids and stale final actions',()=>{
 const g=modern(),f=g.items[0],w=fruitWindow(f),at=Math.ceil(w.start+50);
 assert.equal(cut(g,'p0',f,f.at+2),false);
 assert.equal(cut(g,'p0',f,at,at-110),false);
 assert.equal(cut(g,'p0',f,at,at+FRUIT_HIT_GRACE+1),false);
 assert.equal(cut(g,'p0',f,w.end+4,w.end+4),false);
 assert.throws(()=>actionSkill(g,'p0',{op:'slice',targets:[f.id],stamps:[NaN]},at),/inválido/);
 assert.throws(()=>actionSkill(g,'p0',{op:'slice',targets:[f.id],stamps:[]},at),/inválido/);
 assert.throws(()=>actionSkill(g,'p0',{op:'slice',targets:Array(7).fill(f.id)},at),/inválido/);
 assert.equal(cut(g,'p0',f,at,at+360),true);assert.equal(g.players[0].score,50);
 assert.equal(cut(g,'p0',f,at,at+380),false);
 assert.equal(g.lanes.p0.fruit,1);assert.equal(g.lanes.p0.cuts.length,1);
 tickSkill(g,end);assert.equal(g.finished,true);assert.throws(()=>cut(g,'p0',f,at,end+1),/activa/);
});
test('historical fruit rooms and challenge links retain original series and scoring rules',()=>{
 const a=createSkill('fruit',roster(1),42,base,end,false,1),b=createSkill('fruit',roster(1),42,base,end,false,2),f=a.items[0];
 assert.deepEqual(a.items,orchard(42,base,end));assert.notDeepEqual(a.items,b.items);assert.equal(a.fruitRules,undefined);
 assert.equal(actionSkill(a,'p0',{op:'slice',target:f.id},f.at+1),true);
 const root='https://game.example/?room=ABCDE&token=private#foo',legacy=parseChallenge(root.split('?')[0]+'?juego=fruit&serie=42&marca=200');
 assert.equal(legacy.config.rushVersion,1);
 for(const [g,rules] of [[a,1],[b,2]]){
  const u=challengeURL(root,'fruit',{code:'SOLO',settings:{mode:'fruit'},seed:42,rush:g},200);
  const parsed=parseChallenge(u);assert.equal(parsed.config.rushVersion,rules);assert.equal(parsed.config.challengeSeed,42);assert.ok(!u.includes('private')&&!u.includes('ABCDE'));
  const room=createMatch({code:'SOLO',seed:42,settings:parsed.config});addPlayer(room,{id:'p0',name:'QA'},base);begin(room,base);
  assert.equal(room.rush.fruitRules,rules===2?2:undefined);
  assert.deepEqual(room.rush.items,orchard(42,room.rush.startAt,room.rush.endAt,rules));
 }
});
test('modern burst and combo use validated cut times rather than packet schedule; bombs reset only the lane',()=>{
 const g=modern(),a=g.items[0],b=g.items[1],t=Math.round(Math.max(fruitWindow(a).start,fruitWindow(b).start)+250);
 assert.equal(cut(g,'p0',a,t,t+100),true);assert.equal(cut(g,'p0',b,t+120,t+500),true);
 assert.equal(g.lanes.p0.bestSwipe,2);assert.equal(g.lanes.p0.multiCuts,1);assert.equal(g.players[0].score,110);
 assert.equal(g.players[1].score,0);const h=g.items.find(f=>f.kind==='bomb');
 cut(g,'p0',h);assert.equal(g.players[0].score,35);assert.equal(g.lanes.p0.combo,0);assert.equal(g.lanes.p0.burst,0);assert.equal(g.lanes.p0.bombs,1);
 assert.equal(cut(g,'p1',a,t,t+200),true);assert.equal(g.players[1].score,50);
 const p=publicSkill(g,'p1',t+200);assert.ok(!Object.hasOwn(p,'lanes'));assert.deepEqual(p.lane.cuts,[a.id]);
 assert.equal(p.lane.events.length,1);assert.equal(p.lane.events[0].events[0].kind,a.kind);
 assert.equal(publicSkill(g,'p0').lane.events.length,3);
 const data=JSON.parse(JSON.stringify(g));assert.equal(data.lanes.p0.burstAt,-1);
});
test('fruit server scores for 30 independent lanes; deterministic phase and ranking; early exits do not become winners',()=>{
 const g=modern(30),item=g.items[0],t=item.at+item.duration*.5;
 for(const p of g.players)cut(g,p.id,item,t,t+80);
 assert.ok(g.players.every(p=>p.score===50));assert.ok(g.players.every(p=>g.lanes[p.id].cuts.length===1));
 assert.equal(publicSkill(g,'p9').items.length,publicSkill(g,'p22').items.length);
 g.players[0].left=true;assert.throws(()=>cut(g,'p0',g.items[1],t+100),/No participas/);
 tickSkill(g,end);assert.equal(g.winners.length,29);assert.ok(!g.winners.includes('p0'));
 assert.equal(fruitCoverage(g,g.lanes.p9).cut,1);assert.equal(fruitCoverage(g,g.lanes.p9).missed,fruitCoverage(g,g.lanes.p9).total-1);
});
test('geometry uses segment order, tap, rotation and real responsive pixel sizes',()=>{
 const a={x:0,y:100},b={x:720,y:100},f=(id,kind,x,y)=>({item:{id,kind},x,y});
 const seen=fruitSegmentTargets(a,b,[f('f4','orange',.8,.2),f('f1','apple',.2,.2),f('f3','bomb',.5,.2),f('f0','lemon',.5,.9)],720,500);
 assert.deepEqual(seen.map(x=>x.item.id),['f1','f3','f4']);
 assert.ok(fruitSegmentHit({x:40,y:50},{x:40,y:50},40,57,10).hit);
 for(const [w,h] of [[359,420],[374,500],[612,262],[980,716]]){
  const box=fruitCanvasLayout(w,h,3);assert.equal(box.w,720);assert.ok(Math.abs(box.h/720-h/w)<1e-9);assert.ok(box.px<=1760&&box.py<=2200);
  const r=fruitInputRadius('apple',box.w,box.h);assert.ok(r>=29&&r<=43);assert.ok(fruitInputRadius('bomb',box.w,box.h)<r)
 }
 assert.equal(fruitCanvasLayout(390,600,3,true).px,507);
});
test('fruit clock accepts request midpoint but ignores delayed push and high-latency outliers',()=>{
 let s=fruitClockEstimate(null,{serverNow:1100,receivedAt:1200,requestedAt:1000});assert.equal(s.offset,0);
 s=fruitClockEstimate(s,{serverNow:1230,receivedAt:1600});assert.equal(s.offset,0);
 s=fruitClockEstimate(s,{serverNow:1700,requestedAt:1650,receivedAt:2400});assert.equal(s.offset,0);
 s=fruitClockEstimate(s,{serverNow:2600,requestedAt:2500,receivedAt:2600});assert.equal(s.offset,21);
 s=fruitClockEstimate(s,{serverNow:19500,requestedAt:19000,receivedAt:19200});assert.equal(s.offset,400);
});
test('finished result records real harvest, preserves version-specific personal marks and privacy-safe medals',()=>{
 const room=createMatch({code:'SOLO',seed:42,settings:{mode:'fruit'}});addPlayer(room,{id:'p0',name:'QA'},base);begin(room,base);
 const g=room.rush,food=g.items.filter(f=>f.kind!=='bomb');
 for(const item of food)gameAction(room,room.players[0],{type:'rush',roundId:g.roundId,input:{op:'slice',target:item.id}},item.at+item.duration/2);
 tick(room,g.endAt);const snap=snapshot(room,'p0',g.endAt),row=roomProgress(snap,g.endAt);
 assert.equal(row.fruitStats.total,food.length);assert.equal(row.fruitStats.cut,food.length);assert.equal(row.fruitStats.types,9);assert.equal(row.fruitStats.bombs,0);
 assert.ok(row.completed);assert.match(row.key7,/cosecha-v2/);assert.match(progressListHTML([row]),/9\/9 tipos/);
 const normalized=normalizeFruitStats({...row.fruitStats,secret:'private',burst:999,cut:999});
 assert.equal(normalized.cut,normalized.total);assert.equal(normalized.burst,normalized.cut);assert.equal(normalized.secret,undefined);
 const synced=mergeProfileRows([],[{...row,fruitStats:{...row.fruitStats,secret:'private'}}],g.endAt+1);assert.ok(!JSON.stringify(synced).includes('private'));
 const aggregate=profileSummary(synced,true).bestGames[0];assert.equal(aggregate.fruitBestTypes,9);assert.equal(aggregate.fruitBestCoverage,100);assert.ok(!Object.hasOwn(aggregate,'fruitStats'));
 const local=progressGameMedals(mergeCloudRows([row],synced)).find(x=>x.mode==='fruit');assert.equal(local.fruitBestTypes,9);
 assert.ok(gameMedals(local).some(x=>/Coleccionista/.test(x.name)));assert.ok(fruitAchievementMedals(local).some(x=>/Pulso firme/.test(x.name)));
 assert.match(fruitProgressDetail(normalized),/frutas/);
});
test('100 full deterministic harvests: all valid targets score, all nine types possible, no negative points',()=>{
 for(let seed=0;seed<100;seed++){
  const g=modern(3,seed),targets=[...g.items].sort((a,b)=>a.at+a.duration/2-b.at-b.duration/2);
  for(const f of targets){const now=f.at+f.duration/2;if(now>=g.endAt)continue;
   if(f.kind!=='bomb')cut(g,'p0',f,now);
   if(f.kind==='bomb'||Number(f.id.slice(1))%3===0)cut(g,'p1',f,now);
  }
  tickSkill(g,g.endAt);assert.equal(g.lanes.p0.types.length,9);assert.equal(g.lanes.p0.bombs,0);
  assert.ok(g.players[0].score>4000&&g.players[0].score<12000);assert.ok(g.players[1].score>=0&&g.players[1].score<g.players[0].score);
  assert.equal(g.players[2].score,0);assert.deepEqual(g.winners,['p0']);
 }
});
test('Node HTTP: 30 seats, common orchard, simultaneous cuts, retry, reconnect, host-only replay',async t=>{
 let now=base;const game=createGameServer({clock:()=>now});await new Promise(res=>game.server.listen(0,'127.0.0.1',res));t.after(()=>game.close());
 const url='http://127.0.0.1:'+game.server.address().port+'/api/';
 async function call(path,body,token,status=200){const res=await fetch(url+path,{method:body?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const data=await res.json();assert.equal(res.status,status,data.error||path);return data}
 const a=await call('create',{name:'Fruta A',settings:{mode:'fruit'}},null,201),group=[a];
 for(let i=1;i<30;i++)group.push(await call('join',{name:'Fruta '+i,code:a.state.code}));
 await call('join',{name:'Extra',code:a.state.code},null,400);
 for(const p of group.slice(1))await call('action',{type:'ready',ready:true},p.token);
 const start=(await call('action',{type:'start'},a.token)).state,roundId=start.rush.roundId,items=start.rush.items,item=items[0],at=Math.round(item.at+item.duration/2);
 assert.equal(start.rush.fruitRules,2);now=at+130;
 const input={type:'rush',roundId,input:{op:'slice',targets:[item.id],stamps:[at],score:100000}};
 const replies=await Promise.all(group.map(p=>call('action',input,p.token)));assert.ok(replies.every(r=>r.state.rush.lane.fruit===1&&r.state.rush.lane.events.length===1));
 const retry=await call('action',input,group[3].token);assert.equal(retry.state.rush.lane.fruit,1);
 const one=(await call('state',undefined,group[3].token)).state;assert.deepEqual(one.rush.items,items);assert.ok(!Object.hasOwn(one.rush,'lanes'));
 await call('action',{type:'leave'},group.at(-1).token);await call('state',undefined,group.at(-1).token,401);
 now=start.rush.endAt+1;await new Promise(r=>setTimeout(r,250));const outcomes=await Promise.all(group.slice(0,-1).map(p=>call('state',undefined,p.token)));
 assert.ok(outcomes.every(r=>r.state.phase==='results'));assert.deepEqual(outcomes[0].state.rush.ranking,outcomes[15].state.rush.ranking);assert.equal(outcomes[0].state.rush.winners.length,29);
 await call('action',{type:'replay'},group[2].token,403);const lobby=await call('action',{type:'replay'},a.token);assert.equal(lobby.state.phase,'lobby');
});
test('D1-style persistent rooms: visible-window validation, two clients, stale gesture and synchronized result',async()=>{
 const sql=new DatabaseSync(':memory:');try{
  for(const name of ['0000_game_rooms.sql','0001_game_profiles.sql','0002_profile_names.sql'])sql.exec(readFileSync('drizzle/'+name,'utf8'));
  const db={prepare(query){const st=sql.prepare(query);return {bind(...args){return {first:()=>st.get(...args),all:()=>({results:st.all(...args)}),run:()=>({meta:st.run(...args)})}}}}};
  let now=base;
  async function call(path,body,token,status=200){
   const req=new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.9',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
   const res=await roomAPI(req,db,async()=>[],()=>now),data=await res.json();assert.equal(res.status,status,data.error||path);return data
  }
  const a=await call('create',{name:'Fruta D1 A',settings:{mode:'fruit'}},null,201),b=await call('join',{name:'Fruta D1 B',code:a.state.code});
  await call('action',{type:'ready',ready:true},b.token);const start=(await call('action',{type:'start'},a.token)).state,roundId=start.rush.roundId,f=start.rush.items[0];
  now=f.at+2;const early=await call('action',{type:'rush',roundId,input:{op:'slice',targets:[f.id],stamps:[now]}},b.token);assert.equal(early.state.rush.lane.fruit,0);
  now=Math.round(f.at+f.duration*.5);const aCut={type:'rush',roundId,input:{op:'slice',targets:[f.id],stamps:[now]}};await call('action',aCut,a.token);
  now+=170;await call('action',aCut,b.token);
  const s=(await call('state',null,b.token)).state;assert.equal(s.rush.lane.fruit,1);assert.equal(s.rush.ranking[0].score,50);assert.equal(s.rush.ranking[1].score,50);
  now=start.rush.endAt+5;const aa=(await call('state',null,a.token)).state,bb=(await call('state',null,b.token)).state;
  assert.equal(aa.phase,'results');assert.deepEqual(aa.rush.winners,bb.rush.winners);assert.deepEqual(aa.rush.ranking,bb.rush.ranking);
 }finally{sql.close()}
});

test('fruit ties share the same competition rank in live and final scoreboards',async()=>{
 const {fruitRank}=await import('../arcade/rush-skill.mjs');
 const roster=[{id:'a',score:120},{id:'b',score:120},{id:'c',score:70},{id:'d',score:999,left:true}];
 assert.deepEqual(roster.map(p=>fruitRank(roster,p.id)),[1,1,3,0]);
 assert.equal(fruitRank(roster,'unknown'),0);
 const g=modern(2);tickSkill(g,g.endAt);assert.deepEqual(g.winners,['p0','p1']);
});

test('swept blade meets moving fruit at the real contact instant instead of the last frame',async()=>{
 const {fruitSweptTargets}=await import('../arcade/fruit-input.mjs');
 const item={id:'f0',kind:'apple',at:1000,duration:1000,x0:.2,x1:.8,peak:.2,spin:0};
 const t0=1300,t1=1400,p=fruitPosition(item,t0),q=fruitPosition(item,t1),w=720,h=600;
 // The blade crosses the former fruit position while the target moves.
 const a={x:p.x*w-65,y:p.y*h},b={x:q.x*w+40,y:q.y*h};
 const hit=fruitSweptTargets(a,b,[item],w,h,t0,t1);
 assert.equal(hit.length,1);assert.ok(hit[0].at>=t0&&hit[0].at<=t1);assert.ok(fruitVisible(item,hit[0].at,true));
 assert.equal(fruitSweptTargets({x:0,y:0},{x:10,y:10},[item],w,h,t0,t1).length,0);
 const early=fruitSweptTargets({x:0,y:h},{x:w,y:h},[item],w,h,1000,1001);assert.equal(early.length,0);
});

test('first contact respects hit radius and swept results match dense flight geometry at phone and desktop size',async()=>{
 const {fruitSweptTargets}=await import('../arcade/fruit-input.mjs');
 assert.equal(fruitSegmentHit({x:0,y:0},{x:100,y:0},50,0,10).k,.4);
 assert.equal(fruitSegmentHit({x:0,y:0},{x:100,y:0},1,0,10).k,0);
 const set=orchard(55,base,end,2);let checked=0,disagree=0;
 for(const h of [365,720,1130])for(const item of set.filter(f=>f.kind!=='bomb').slice(0,55)){
  const w=720,r=fruitInputRadius(item.kind,w,h)+4,t=fruitWindow(item).start+300;
  for(let phase=0;phase<16;phase++){
   const from=t+phase*15,to=from+95,p=fruitPosition(item,from),q=fruitPosition(item,to),angle=phase*2.399963;
   const a={x:p.x*w+Math.cos(angle)*r*1.6,y:p.y*h+Math.sin(angle)*r*1.6},b={x:q.x*w+Math.cos(angle+phase*.23)*r*.7,y:q.y*h+Math.sin(angle+phase*.23)*r*.7};
   let dense=false;for(let ms=from;ms<=to;ms+=1){const u=(ms-from)/(to-from),f=fruitPosition(item,ms);if(fruitVisible(item,ms,true)&&Math.hypot(a.x+(b.x-a.x)*u-f.x*w,a.y+(b.y-a.y)*u-f.y*h)<=r){dense=true;break}}
   if((fruitSweptTargets(a,b,[item],w,h,from,to).length>0)!==dense)disagree++;checked++;
  }
 }
 assert.ok(checked>2000);assert.ok(disagree/checked<.01,{checked,disagree});
});

test('D1 retries keep trusted server arrival time for fruit, even with a delayed transactional conflict',async()=>{
 const sql=new DatabaseSync(':memory:');try{
  for(const name of ['0000_game_rooms.sql','0001_game_profiles.sql','0002_profile_names.sql'])sql.exec(readFileSync('drizzle/'+name,'utf8'));
  let now=base,force=false,retries=0;
  const db={prepare(query){const st=sql.prepare(query);return {bind(...args){return {first:()=>st.get(...args),all:()=>({results:st.all(...args)}),
   run:()=>{if(force&&query.startsWith('UPDATE game_rooms SET revision')){force=false;retries++;now+=900;return {meta:{changes:0}}}return {meta:st.run(...args)}}
  }}}}};
  async function call(path,body,token,status=200){const req=new Request('https://game.local/api/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.17',...(token?{authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});const res=await roomAPI(req,db,async()=>[],()=>now),data=await res.json();assert.equal(res.status,status,data.error||path);return data}
  const a=await call('create',{name:'Fruta CAS A',settings:{mode:'fruit'}},null,201),group=[a];
  for(let i=1;i<30;i++)group.push(await call('join',{name:'Fruta CAS '+i,code:a.state.code}));
  for(const p of group.slice(1))await call('action',{type:'ready',ready:true},p.token);
  const start=(await call('action',{type:'start'},a.token)).state,f=start.rush.items[0],roundId=start.rush.roundId;
  now=Math.round(f.at+f.duration/2);const at=now,body={type:'rush',roundId,input:{op:'slice',targets:[f.id],stamps:[at]}};
  // Thirty concurrent scores must all be retained. Force one delayed CAS
  // conflict separately after the batch, not a fake client timestamp.
  const replies=await Promise.all(group.map(p=>call('action',body,p.token)));assert.ok(replies.every(x=>x.state.rush.lane.fruit===1));
  const item=start.rush.items.find(f=>f.at>start.rush.startAt+4500&&f.kind!=='bomb');now=Math.round(item.at+item.duration/2);
  const valid={type:'rush',roundId,input:{op:'slice',targets:[item.id],stamps:[now]}};force=true;
  const res=await call('action',valid,a.token);assert.equal(retries,1);assert.equal(res.state.rush.lane.fruit,2);
  // The exact same late packet from another player was not received before
  // the wait and must not be retrospectively accepted.
  const late=await call('action',valid,group[1].token);assert.equal(late.state.rush.lane.fruit,1);
  now=start.rush.endAt+1;const ended=(await call('state',null,a.token)).state;assert.equal(ended.phase,'results');assert.equal(ended.rush.winners[0],a.state.me);
  const row=sql.prepare('SELECT payload FROM game_rooms WHERE code=?').get(start.code);
  assert.ok(row.payload.length<160000);
 }finally{sql.close()}
});

test('worst-case full 30-player harvest keeps event history and private snapshot sizes bounded',()=>{
 const g=modern(30,55),items=g.items.filter(x=>x.kind!=='bomb').sort((a,b)=>a.at+a.duration/2-b.at-b.duration/2);
 for(const item of items){
  const at=Math.round(item.at+item.duration/2);if(at>=g.endAt)continue;
  for(const p of g.players)cut(g,p.id,item,at);
 }
 tickSkill(g,g.endAt);assert.ok(g.players.every(p=>p.score===g.players[0].score));
 assert.ok(g.players.every(p=>g.lanes[p.id].events.length<=12));assert.ok(g.winners.length===30);
 const total=JSON.stringify(g).length,own=publicSkill(g,'p0',end);
 assert.ok(total<250000,{total});assert.ok(JSON.stringify(own).length<35000);
 assert.ok(!Object.hasOwn(own,'lanes'));assert.equal(own.lane.fruit,g.lanes.p0.fruit);
 assert.ok(own.players.every(p=>!Object.hasOwn(p,'cuts')&&!Object.hasOwn(p,'events')));
 own.lane.events[0].events[0].points=-999;assert.notEqual(g.lanes.p0.events[0].events[0].points,-999);
 own.lane.feedback.events[0].points=-1000;assert.notEqual(g.lanes.p0.feedback.events[0].points,-1000);
});
