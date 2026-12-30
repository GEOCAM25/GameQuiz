import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,addPlayer,begin,snapshot,gameAction,tick,playerLeft,validSettings} from '../arcade/engine.mjs';
import {startModernDomino,modernDominoTiles,modernDominoBotChoice,modernDominoLegal} from '../arcade/domino-modern.mjs';
import {roomProgress} from '../arcade/progress.mjs';
import {normalizeDominoStats,dominoAchievementMedals} from '../arcade/domino-progress.mjs';
import {mergeCloudRows} from '../arcade/cloud-profile.mjs';
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs';
const at=10000;
const room=(opts={},solo=false)=>{const r=createMatch({code:solo?'SOLO':'ABCDE',seed:82,settings:{mode:'domino',dominoRules:2,dominoSeats:opts.dominoSeats||4,...opts}});for(let i=0;i<(solo?1:r.settings.dominoSeats);i++)addPlayer(r,{id:'p'+i,name:'Jugador '+i},at);begin(r,at);return r};
const act=(r,id,a,t)=>gameAction(r,r.players.find(p=>p.id===id),{type:'domino',seq:r.domino.seq,...a},t);
function simulate(r){let t=at;const g=r.domino;let lastRound=g.round;for(let i=0;i<1400&&r.phase==='domino';i++){if(g.stage==='round-result'){t=r.deadline;tick(r,t);continue;}const id=g.turn,seat=g.seats.find(s=>s.id===id);if(seat.bot){t=Math.max(t+1,g.botAt);tick(r,t)}else act(r,id,modernDominoBotChoice(g,id,r.seed),++t);
 if(g.round!==lastRound)lastRound=g.round;
 for(let j=1;j<g.chain.length;j++)assert.equal(g.chain[j-1].b,g.chain[j].a);
 assert.equal(new Set([...Object.values(g.hands).flat(),...g.stock,...g.chain].map(t=>t.id)).size,modernDominoTiles(g.max).length);
 }assert.equal(r.phase,'results');return t}
test('all double sets and 2/3/4 seats, variants, multiple rounds and solo: exact conservation, legal chains, private hands, complete scoring',()=>{
 for(const max of [6,9,10])for(const [variant,seats] of [['draw',2],['draw',3],['draw',4],['block',2],['block',3],['teams',4]])for(const solo of [true,false]){
  const r=room({dominoMax:max,dominoSeats:seats,dominoVariant:variant,dominoFormat:'three',dominoOpener:'winner'},solo),g=r.domino;
  const view=snapshot(r,'p0',at).domino;assert.ok(!Object.hasOwn(view,'hands')&&!Object.hasOwn(view,'stock'));assert.ok(view.seats.every(s=>!('pips'in s)));assert.deepEqual(view.hand,g.hands.p0);
  const t=simulate(r);assert.equal(g.records.length,3);assert.ok(g.records.every(r=>r.points>=0));
  const row=roomProgress(snapshot(r,'p0',t),t);assert.ok(row);assert.equal(row.completed,true);assert.equal(row.score,g.points.p0);assert.equal(row.total,3);assert.equal(row.correct,g.roundWins.p0);assert.equal(row.dominoStats.played,g.played.p0);
  assert.ok(!Object.hasOwn(row.dominoStats.records[0],'hand'));assert.deepEqual(normalizeDominoStats(row.dominoStats),row.dominoStats);
 }
});
test('only own legal tiles accepted and stale or out of turn rejected',()=>{const r=room(),g=r.domino,id=g.turn,other=g.seats.find(x=>x.id!==id).id,seq=g.seq;
 assert.throws(()=>act(r,other,{kind:'play',tile:g.opening,side:'right'},at),/turno/);assert.throws(()=>act(r,id,{kind:'draw'},at),/robar/);assert.throws(()=>act(r,id,{kind:'play',tile:g.opening,side:'left'},at),/encaja/);
 act(r,id,{kind:'play',tile:g.opening,side:'right'},at);assert.throws(()=>gameAction(r,r.players.find(p=>p.id===g.turn),{type:'domino',seq,kind:'pass'},at),/turno/);
});
test('Expert simulation is deterministic and cannot inspect opponents’ private hands or stock order',()=>{let checked=0;for(let n=0;n<20;n++){const r=room({dominoDifficulty:'hard',dominoMax:10,dominoSeats:4}),g=r.domino;for(let i=0;i<20&&r.phase==='domino';i++){const id=g.turn,a=modernDominoBotChoice(g,id,n+1);if(modernDominoLegal(g,id).flatMap(x=>x.sides).length>1){const h=structuredClone(g);for(const s of h.seats.filter(s=>s.id!==id))h.hands[s.id]=h.hands[s.id].map(()=>({id:'private',a:0,b:0}));h.stock=h.stock.map(()=>({id:'private',a:0,b:0}));assert.deepEqual(modernDominoBotChoice(h,id,n+1),a);assert.deepEqual(modernDominoBotChoice(g,id,n+1),a);checked++;}act(r,id,a,at+i+1)}}assert.ok(checked>100)});
test('draw on same turn keeps deadline and any number of draw actions does not add time',()=>{
 const r=room({dominoSeats:2,dominoTime:30}),g=r.domino,id=g.turn;
 g.chain=[{id:'0-0',a:0,b:0,by:'other'}];g.hands[id]=[{id:'3-3',a:3,b:3}];g.stock=[{id:'5-6',a:5,b:6}];const deadline=r.deadline;act(r,id,{kind:'draw'},at+1000);assert.equal(r.deadline,deadline);assert.equal(g.stats[id].draws,1);assert.equal(g.turn,id);
});
test('AFK participation does not award progress; retreat ends without false victory',()=>{
 const r=room({dominoSeats:2});const g=r.domino;for(let i=0;i<1000&&r.phase==='domino';i++)tick(r,r.deadline);assert.equal(r.phase,'results');assert.equal(g.competitive,false);assert.equal(roomProgress(snapshot(r,'p0',r.deadline||at)),null);
 const b=room({dominoSeats:2}),s=b.domino;b.players.splice(1);playerLeft(b,at+1);assert.equal(b.phase,'results');assert.equal(s.reason,'retired');assert.deepEqual(s.winners,[]);
});
test('profile normalizes score from records, rejects forged impossible state, excludes private data and stale snapshots',()=>{
 const r=room({dominoSeats:2,dominoFormat:'three'}),t=simulate(r),row=roomProgress(snapshot(r,'p0',t),t),data={...row,score:9999999,dominoStats:{...row.dominoStats,private:'secret'}};
 const merged=mergeProfileRows([], [data],Date.now());assert.equal(merged[0].score,row.score);assert.ok(!Object.hasOwn(merged[0].dominoStats,'private'));assert.deepEqual(mergeCloudRows([{...row,dominoStats:undefined}],merged)[0].dominoStats,row.dominoStats);const stats=profileSummary(merged,true).bestGames[0];assert.equal(stats.dominoPlayed,row.dominoStats.played);assert.equal(dominoAchievementMedals(stats,true).length,7);assert.equal(normalizeDominoStats({...row.dominoStats,records:[{...row.dominoStats.records[0],played:1000}]}),null);assert.equal(normalizeDominoStats({...row.dominoStats,records:row.dominoStats.records.map((r,i)=>i? r:{...r,count:r.count+1})}),null)
});
test('Disconnected player has 90-second reconnection grace; deadline and private hand preserved, then retires without false team victory',()=>{
 const r=room({dominoTime:30,dominoSeats:4,dominoVariant:'teams'}),g=r.domino,who=r.players.find(s=>s.id===g.turn),original=structuredClone(g.hands[who.id]);who.connected=false;tick(r,at+1000);assert.equal(g.reconnect.id,who.id);assert.equal(r.deadline,at+91000);assert.deepEqual(g.hands[who.id],original);assert.equal(modernDominoLegal(g,who.id).length,0);tick(r,at+60000);assert.equal(g.turn,who.id);who.connected=true;tick(r,at+80000);assert.equal(g.reconnect,null);assert.equal(r.deadline,at+109000);assert.deepEqual(g.hands[who.id],original);
 who.connected=false;tick(r,at+82000);tick(r,at+172000);assert.equal(r.phase,'results');assert.equal(g.reason,'retired');assert.equal(g.competitive,false);assert.deepEqual(g.winners,[]);
});
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {roomAPI} from '../hosting/rooms.mjs';
test('D1 four-player team series: private deals, shared pause and resume, stale commands, exact three-round results and rematch',async t=>{
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());for(const f of ['0000_game_rooms','0001_game_profiles','0002_profile_names'])sql.exec(readFileSync('drizzle/'+f+'.sql','utf8'));
 const db={prepare(q){const stmt=sql.prepare(q);return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}}};let now=10000;
 async function api(route,body,auth,status=200){const res=await roomAPI(new Request('https://test.local/api/'+route,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.144',...(auth?{Authorization:'Bearer '+auth}:{})},body:body?JSON.stringify(body):undefined}),db,async()=>[],()=>now);const data=await res.json();assert.equal(res.status,status,data.error||route);return data}
 const h=await api('create',{name:'Ana',settings:{mode:'domino',dominoRules:2,dominoMax:9,dominoSeats:4,dominoFormat:'three',dominoVariant:'teams',dominoTime:30,dominoOpener:'winner',countIn:true}},null,201),users=[h];
 for(const name of ['Beto','Caro','Dani'])users.push(await api('join',{name,code:h.state.code}));
 for(const u of users.slice(1))await api('action',{type:'ready',ready:true},u.token);
 let state=(await api('action',{type:'start'},h.token)).state;assert.equal(state.domino.rules,2);
 const byId=new Map(users.map(u=>[u.state.me,u]));now+=3200;
 const first=await Promise.all(users.map(u=>api('state',null,u.token)));assert.equal(new Set(first.flatMap(x=>x.state.domino.hand.map(t=>t.id))).size,40);assert.ok(first.every(x=>x.state.domino.settings.dominoVariant==='teams'&&!x.state.domino.hands&&!x.state.domino.stock));
 await api('action',{type:'pause'},users[1].token);const paused=(await api('state',null,h.token)).state;assert.equal(paused.pause.by,users[1].state.me);const original=paused.domino.hand;now+=1000;await api('action',{type:'resume'},h.token);now+=3001;
 state=(await api('state',null,h.token)).state;assert.equal(state.pause,null);assert.deepEqual(state.domino.hand,original);assert.ok(state.deadline>paused.deadline);
 const opener=byId.get(state.domino.turn);let d=(await api('state',null,opener.token)).state.domino,m=d.legal[0];const command={type:'domino',kind:'play',tile:m.id,side:m.sides[0],seq:d.seq};await api('action',command,opener.token);await api('action',command,opener.token,400);
 for(let i=0;i<400;i++){state=(await api('state',null,h.token)).state;if(state.phase==='results')break;if(state.domino.stage==='round-result'){await api('action',{type:'domino',kind:'next',seq:state.domino.seq},h.token);continue}
  const owner=byId.get(state.domino.turn),p=(await api('state',null,owner.token)).state.domino,move=p.legal[0];await api('action',{type:'domino',seq:p.seq,...(move?{kind:'play',tile:move.id,side:move.sides[0]}:{kind:'pass'})},owner.token);now+=5;
 }
 const final=await Promise.all(users.map(u=>api('state',null,u.token)));assert.ok(final.every(x=>x.state.phase==='results'&&x.state.domino.records.length===3));assert.equal(new Set(final.map(x=>JSON.stringify(x.state.domino.winners))).size,1);assert.ok(final.every(x=>roomProgress(x.state)?.dominoStats.records.length===3));assert.ok(final.every(x=>x.state.domino.records.every(r=>Object.values(r.seats).every(s=>!s.stats))));
 const replay=await api('action',{type:'replay'},h.token);assert.equal(replay.state.phase,'lobby');assert.equal(replay.state.domino,null);
});
import {challengeURL,parseChallenge} from '../arcade/challenge.mjs';
test('Share game settings without making a misleading random-score challenge or including room credentials',()=>{
 const r=room({dominoSeats:4,dominoMax:10,dominoVariant:'teams',dominoFormat:'five',dominoTime:90,dominoOpener:'winner',dominoTheme:'midnight',dominoDifficulty:'hard'},true),u=challengeURL('https://test.local/?sala=ABCDE&token=SECRET#private','domino',r,99),c=parseChallenge(u);
 assert.ok(!u.includes('SECRET')&&!u.includes('ABCDE')&&!u.includes('marca')&&!u.includes('#private'));assert.equal(c.id,'domino');for(const k of ['dominoRules','dominoMax','dominoSeats','dominoVariant','dominoFormat','dominoTime','dominoOpener','dominoTheme','dominoDifficulty'])assert.equal(c.config[k],r.settings[k]);
 const malformed=parseChallenge('https://test.local/?juego=domino&reglas=2&dominoVariant=hack&dominoTime=-1&dominoMax=999');assert.equal(malformed.config.dominoVariant,'draw');assert.equal(malformed.config.dominoTime,60);assert.equal(malformed.config.dominoMax,6);
});
test('Ninety diverse multi-round series preserve tiles, team scoring, manual participation and valid history after every turn',()=>{
 const variants=['draw','block','teams'],formats=['single','three','five'],difficulty=['easy','normal','hard'];
 for(let seed=0;seed<90;seed++){const v=variants[seed%3],seats=v==='teams'?4:2+(Math.floor(seed/3)%3),r=room({dominoMax:[6,9,10][Math.floor(seed/9)%3],dominoVariant:v,dominoSeats:seats,dominoFormat:formats[Math.floor(seed/3)%3],dominoDifficulty:difficulty[Math.floor(seed/27)%3],dominoOpener:seed%2?'winner':'highest'},seed%2===0),t=simulate(r),g=r.domino;
  assert.equal(g.records.length,g.series);for(const rec of g.records){const seats=Object.values(rec.seats);assert.equal(rec.winners.length?(g.settings.dominoVariant==='teams'?2:1):0,rec.winners.length);assert.equal(rec.points,seats.filter(x=>x.won).length?seats.filter(x=>!x.won).reduce((n,x)=>n+x.pips,0):0);assert.ok(seats.every(x=>x.stats.played===x.played))}
  const row=roomProgress(snapshot(r,'p0',t),t);assert.ok(row?.dominoStats);assert.equal(row.score,g.points.p0);assert.equal(row.dominoStats.played,g.played.p0);
 }
});
test('Every configured seat count is enforced for team games; malformed settings clamp safely',()=>{
 const s=validSettings({mode:'domino',dominoRules:2,dominoMax:999,dominoSeats:1,dominoVariant:'bogus',dominoFormat:'99',dominoTime:0,dominoDifficulty:'none',dominoOpener:'none'});
 assert.equal(s.dominoMax,6);assert.equal(s.dominoSeats,2);assert.equal(s.dominoVariant,'draw');assert.equal(s.dominoFormat,'single');assert.equal(s.dominoTime,60);assert.equal(s.dominoDifficulty,'normal');
 const g=room({dominoVariant:'teams',dominoSeats:3},true).domino;assert.equal(g.seats.length,4);assert.equal(g.settings.dominoSeats,4);const r=createMatch({code:'ABCDE',seed:1,settings:{mode:'domino',dominoRules:2,dominoVariant:'teams'}});for(let i=0;i<3;i++)addPlayer(r,{id:'u'+i,name:'Jugador '+i},at);assert.throws(()=>begin(r,at),/cuatro/);
});
test('Team finisher is the actual player who emptied their hand, and opens the next round when configured',()=>{
 const r=room({dominoSeats:4,dominoVariant:'teams',dominoFormat:'three',dominoOpener:'winner'}),g=r.domino;
 g.turn='p2';g.chain=[{id:'2-2',a:2,b:2,by:'p1'}];g.hands.p2=[{id:'2-3',a:2,b:3}];g.hands.p0=[{id:'0-0',a:0,b:0}];g.hands.p1=[{id:'4-4',a:4,b:4}];g.hands.p3=[{id:'6-6',a:6,b:6}];act(r,'p2',{kind:'play',tile:'2-3',side:'right'},at+1);assert.equal(g.roundResult.finisher,'p2');assert.deepEqual(g.roundResult.winners,['p0','p2']);assert.equal(g.roundResult.points,20);assert.equal(snapshot(r,'p0',at+1).domino.roundResult.finisher,'p2');tick(r,r.deadline);assert.equal(g.round,2);assert.equal(g.turn,'p2');assert.equal(g.opening,null);
});
