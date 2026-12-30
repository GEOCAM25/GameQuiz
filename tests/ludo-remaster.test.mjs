import test from 'node:test'
import assert from 'node:assert/strict'
import {LUDO_RULES,LUDO_VARIANTS,ludoUniform,ludoTarget,ludoSettings,ludoParticipated,ludoInitialColor} from '../arcade/ludo-modern.mjs'
import {LUDO_PAWNS,LUDO_PAWNS_LOW} from '../arcade/ludo-pawns.mjs'
import {ludoBoardPoint} from '../arcade/table.mjs'
import {goal,safeSquares,square,moves,rankMoves,blockedMove} from '../arcade/ludo.mjs'
import {createMatch,addPlayer,begin,gameAction,tick,snapshot,playerLeft,validSettings,pauseAction} from '../arcade/engine.mjs'
import {roomProgress} from '../arcade/progress.mjs'
import {normalizeLudoStats,ludoStatsOf,accumulateLudoStats,ludoAchievementMedals,ludoProgressDetail} from '../arcade/ludo-progress.mjs'
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs'
import {mergeCloudRows} from '../arcade/cloud-profile.mjs'
import {gameMedalsSection,publicHTML} from '../arcade/leaderboard.mjs'
const create=(n=2,settings={},code='ROOM1')=>{const r=createMatch({code,seed:41,settings:{mode:'ludo',ludoRules:2,variant:'quick',...settings}});for(let i=0;i<n;i++)addPlayer(r,{id:'p'+i,name:'Piloto '+i},0);begin(r,0);return r}
const action=(r,kind,piece,at=100)=>gameAction(r,r.players.find(x=>x.id===r.ludo.seats[r.ludo.turn].id),{type:'ludo',kind,piece,seq:r.ludo.seq,roundId:r.rounds[0].id},at)
function rollAs(t,r,n,at=100){const mock=t.mock.method(globalThis.crypto,'getRandomValues',a=>{a[0]=n-1;return a});try{action(r,'roll',undefined,at)}finally{mock.mock.restore()}}
function fixed(r,n,i=0){r.ludo.die=n;const st=r.ludo.seats[r.ludo.turn].stats;st.humanRolls++;st.sixes+=Number(n===6);action(r,'move',i)}
test('Ludo original four Blender toy meshes have distinct silhouettes, validated normals and efficient LOD',()=>{
 assert.equal(LUDO_PAWNS.length,4);assert.equal(LUDO_PAWNS_LOW.length,4);assert.equal(new Set(LUDO_PAWNS.map(m=>JSON.stringify(m.position))).size,4)
 for(let i=0;i<4;i++){assert.ok(LUDO_PAWNS[i].index.length>LUDO_PAWNS_LOW[i].index.length*3);for(const m of [LUDO_PAWNS[i],LUDO_PAWNS_LOW[i]]){assert.equal(m.position.length,m.normal.length);assert.ok(m.index.every(k=>Number.isInteger(k)&&k>=0&&k<m.position.length/3));for(let k=0;k<m.normal.length;k+=3)assert.ok(Math.abs(Math.hypot(...m.normal.slice(k,k+3))-1)<.00005)}}
})
test('all 52 path cells are unique and seat rotations share coordinates; home and target align on board',()=>{
 const all=new Set;for(let seat=0;seat<4;seat++)for(let d=0;d<=50;d++){const key=square({color:seat},d),point=ludoBoardPoint(seat,d,0),global=ludoBoardPoint(0,key<=50?key:0,0);assert.ok(point.every(v=>v>=-7&&v<=7));if(key<=50)assert.deepEqual(point,global);all.add(key)}
 assert.equal(all.size,52);for(let seat=0;seat<4;seat++){const hs=new Set(Array.from({length:4},(_,i)=>ludoBoardPoint(seat,-1,i).join(',')));assert.equal(hs.size,4);assert.equal(new Set(Array.from({length:6},(_,i)=>ludoBoardPoint(seat,51+i,i).join(','))).size,6)}
})
test('cryptographic die rejects high words rather than introducing modulo bias',()=>{
 const q=[0xffffffff,0xfffffffe,5],seen=[];assert.equal(ludoUniform(6,()=>{const n=q.shift();seen.push(n);return n}),6);assert.equal(seen.length,3)
 assert.equal(ludoUniform(4,()=>0xffffffff),4);assert.throws(()=>ludoUniform(1),/caras/)
})
test('three modern formats, distinct target and pieces, settings validate and legacy room remains unchanged',()=>{
 for(const [variant,format] of Object.entries(LUDO_VARIANTS)){const r=create(4,{variant,ludoTheme:'wood',ludoDifficulty:'hard',ludoSeconds:60,ludoBlockades:true});assert.equal(r.ludo.rules,2);assert.equal(ludoTarget(r.ludo),format.target);assert.equal(r.ludo.seats[0].pieces.length,format.pieces);assert.equal(r.ludo.seats[0].pieces.filter(x=>x===0).length,format.start);assert.equal(r.deadline-r.startedAt,60000)}
 const cfg=validSettings({mode:'ludo',ludoRules:2,variant:'duo',ludoTheme:'neon',ludoSeconds:40,ludoDifficulty:'hard',ludoBlockades:true,ludoThreeSixes:true,ludoStart:'random'});assert.equal(cfg.variant,'duo');assert.equal(cfg.ludoSeconds,40);assert.equal(cfg.ludoTheme,'neon')
 const bad=validSettings({mode:'ludo',ludoRules:99,variant:'unknown',ludoTheme:'__proto__',ludoSeconds:2,ludoDifficulty:'god',ludoBlockades:'true'});assert.ok(!bad.ludoRules&&!bad.ludoTheme&&!bad.variant&&!bad.ludoDifficulty&&!bad.ludoBlockades)
 const legacy=create(2,{ludoRules:undefined});assert.equal(legacy.ludo.rules,undefined);assert.deepEqual(legacy.ludo.seats[0].pieces,[0,-1]);assert.equal(legacy.deadline-legacy.startedAt,25000)
})
test('solo legal move advances automatically and records human roll, distance, exact event once',t=>{
 const r=create(),g=r.ludo;rollAs(t,r,4)
 assert.deepEqual(g.seats[0].pieces,[4,-1]);assert.equal(g.seats[0].stats.humanRolls,1);assert.equal(g.seats[0].stats.humanMoves,1);assert.equal(g.seats[0].stats.distance,4);assert.equal(g.turn,1);assert.deepEqual(g.events.map(e=>e.kind),['roll','move'])
 assert.ok(g.events[1].id>g.events[0].id);assert.throws(()=>gameAction(r,r.players[0],{type:'ludo',kind:'roll',seq:1,roundId:r.rounds[0].id},110),/turno/)
})
test('a double blockade prevents traversing and landing, but stars and disabled rule preserve original captures',()=>{
 for(const enabled of [false,true]){const r=create(2,{variant:'classic',ludoBlockades:enabled}),g=r.ludo;g.seats[0].pieces=[4,-1,-1,-1];g.seats[1].pieces=[32,32,-1,-1]; // global shared square 6
  g.die=4;assert.equal(blockedMove(g,4,4),enabled);assert.equal(moves(g).includes(0),!enabled)
  g.seats[1].pieces=[34,34,-1,-1];assert.equal(blockedMove(g,4,4),false); // global 8 safe
 }
})
test('three-six option passes third roll only, previous two moves preserved and new player not penalized',t=>{
 const r=create(2,{variant:'classic',ludoThreeSixes:true}),g=r.ludo;
 rollAs(t,r,6);assert.equal(g.turn,0);assert.equal(g.seats[0].pieces[0],0);
 rollAs(t,r,6);assert.ok(g.die===6);action(r,'move',0);const previous=g.seats[0].pieces.slice()
 rollAs(t,r,6);assert.equal(g.turn,1);assert.deepEqual(g.seats[0].pieces,previous);assert.equal(g.seats[0].sixChain,0);assert.equal(g.events.at(-1).kind,'three-sixes');
 rollAs(t,r,6);assert.equal(g.turn,1);assert.equal(g.seats[1].sixChain,1)
})
test('capture and goal result derive correct stats, no premature victory in double-meta',()=>{
 const r=create(2,{variant:'duo'}),g=r.ludo;g.seats[0].pieces=[4,55,-1];g.seats[1].pieces=[33,0,-1]
 fixed(r,3,0);assert.equal(g.seats[1].pieces[0],-1);assert.equal(g.seats[0].stats.captures,1);assert.equal(g.seats[1].stats.captured,1);assert.equal(g.turn,0)
 fixed(r,1,1);assert.equal(g.seats[0].stats.goals,1);assert.equal(r.phase,'ludo');assert.equal(g.turn,1);
 g.turn=0;g.seats[0].pieces[0]=55;fixed(r,1,0);assert.equal(g.ended,true);assert.equal(g.winner,'p0');assert.equal(r.phase,'results');const stats=ludoStatsOf(snapshot(r,'p0'));assert.equal(stats.goals,2);assert.equal(stats.win,true);assert.equal(stats.score,r.players[0].score);assert.equal(roomProgress(snapshot(r,'p0')).completed,true)
})
test('idle automatic moves and immediate opponents leaving do not manufacture progress or winner',()=>{
 const r=create(2),g=r.ludo;g.seats[0].pieces[0]=55;g.die=1;tick(r,r.deadline+1);assert.equal(r.phase,'results');assert.equal(g.winner,null);assert.equal(g.reason,'no-contest');assert.equal(r.players[0].score,0);assert.equal(roomProgress(snapshot(r,'p0')),null)
 const q=create(2);q.players.pop();playerLeft(q,500);assert.equal(q.ludo.winner,null);assert.equal(q.players[0].score,0)
})
test('once-per-player group pause freezes server deadline and blocks controls, 3 second authorized resume',()=>{
 const r=create(2),g=r.ludo;const before=r.deadline,seq=g.seq;
 pauseAction(r,r.players[1],{type:'pause'},500);tick(r,before+3000);assert.equal(g.seq,seq);assert.throws(()=>action(r,'roll',undefined,1000),/pausada/);
 pauseAction(r,r.players[0],{type:'resume'},1000);tick(r,3999);assert.ok(r.pause);tick(r,4000);assert.equal(r.pause,null);assert.equal(r.deadline,before+3500)
 assert.throws(()=>pauseAction(r,r.players[1],{type:'pause'},4100),/Ya usaste/)
})
test('CPU easy, normal and expert choose only legal moves; modern automated 4-player variants reach a real end',()=>{
 for(const difficulty of ['easy','normal','hard'])for(const variant of ['quick','duo','classic']){
  const r=create(4,{ludoDifficulty:difficulty,variant,ludoBlockades:variant==='classic',ludoThreeSixes:true},'SOLO'),g=r.ludo;for(const s of g.seats)s.cpu=true;r.deadline=1;
  for(let i=0;i<12000&&r.phase==='ludo';i++)tick(r,r.deadline+1)
  assert.equal(r.phase,'results');assert.ok(g.winner);assert.equal(g.seats.find(s=>s.id===g.winner).pieces.filter(d=>d===goal).length,ludoTarget(g));assert.ok(g.events.length<=18);assert.ok(g.seats.every(s=>s.pieces.every(p=>p>=-1&&p<=goal)))
 }
})
test('normalized cloud stats omit private fields, reject invalid totals, and result medals earned from participation',()=>{
 const r=create(),g=r.ludo;g.seats[0].pieces[0]=55;fixed(r,1);const row=roomProgress(snapshot(r,'p0')),stats=row.ludoStats;assert.ok(stats.completed&&stats.win&&row.score>0)
 const sanitized=normalizeLudoStats({...stats,secret:'private',score:999999});assert.equal(sanitized.secret,undefined);assert.equal(sanitized.score,stats.score)
 assert.equal(normalizeLudoStats({...stats,humanRolls:0,humanMoves:0}),null);assert.equal(normalizeLudoStats({...stats,distance:99999}),null)
 const records=mergeProfileRows([],[row],Date.now()),pub=profileSummary(records,true).bestGames[0];assert.equal(pub.ludoGoals,1);assert.equal(pub.ludoRolls,1);assert.equal(pub.ludoVariants,undefined);assert.equal(pub.ludoStats,undefined)
 const local=accumulateLudoStats({},row);assert.ok(ludoAchievementMedals(local).some(m=>m.name==='Primera tirada'));assert.match(gameMedalsSection([{...local,mode:'ludo',completed:1,wins:1}]),/Primera tirada/)
 assert.match(publicHTML({name:'QA',summary:profileSummary(records,true)}),/1 metas/);assert.match(ludoProgressDetail(stats),/1\/1 metas/)
 assert.equal(mergeCloudRows([row],[{...row,revision:0,ludoStats:undefined,completed:false,total:0,score:19000}])[0].score,row.score)
})
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {roomAPI} from '../hosting/rooms.mjs'
test('D1 modern Ludo room: two clients share selected rules, dice/actions, stale turn rejection and pause resume',async t=>{
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());for(const f of ['0000_game_rooms','0001_game_profiles','0002_profile_names'])sql.exec(readFileSync('drizzle/'+f+'.sql','utf8'))
 const db={prepare(q){const stmt=sql.prepare(q);return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}}};let now=Date.now()
 const api=async(route,body,token,status=200)=>{const req=new Request('https://test.local/api/'+route,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.29',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined}),res=await roomAPI(req,db,async()=>[],()=>now),data=await res.json();assert.equal(res.status,status,data.error);return data}
 const host=await api('create',{name:'Ludo Host',settings:{mode:'ludo',ludoRules:2,variant:'duo',ludoTheme:'neon',ludoSeconds:40,ludoBlockades:true,ludoThreeSixes:true}},null,201),guest=await api('join',{name:'Ludo Invitado',code:host.state.code})
 await api('action',{type:'ready',ready:true},guest.token);const started=(await api('action',{type:'start'},host.token)).state;assert.equal(started.ludo.rules,2);assert.equal(started.ludo.variant,'duo');assert.equal(started.ludo.theme,'neon');assert.equal(started.ludo.seconds,40);assert.equal(started.ludo.blockades,true)
 now+=3200;const state=(await api('state',null,host.token)).state,cmd={type:'ludo',kind:'roll',seq:state.ludo.seq,roundId:state.ludo.roundId};
 await api('action',cmd,guest.token,400)
 const mock=t.mock.method(globalThis.crypto,'getRandomValues',a=>{a[0]=3;return a});try{await api('action',cmd,host.token)}finally{mock.mock.restore()}
 const a=(await api('state',null,host.token)).state,b=(await api('state',null,guest.token)).state;assert.deepEqual(a.ludo,b.ludo);assert.equal(a.ludo.seats[0].pieces[0],4);assert.equal(a.ludo.turn,1)
 await api('action',cmd,host.token,400)
 await api('action',{type:'pause'},guest.token)
 const pa=(await api('state',null,host.token)).state;assert.equal(pa.pause.by,b.me);now+=1200;await api('action',{type:'resume'},host.token);now+=3001;
 const resumed=(await api('state',null,guest.token)).state;assert.equal(resumed.pause,null);assert.equal(resumed.ludo.turn,1);assert.ok(resumed.deadline>pa.deadline)
 await api('action',{type:'pause'},guest.token,400)
 now=resumed.deadline+1;const later=(await api('state',null,host.token)).state;assert.ok(later.ludo.seq>resumed.ludo.seq);assert.equal(later.ludo.seats[1].stats.autoRolls,1)
})
test('early quit with a single roll each is no contest; sustained participating opponent permits forfeit result',()=>{
 for(const count of [1,3]){
  const r=create(),g=r.ludo;g.seats[0].stats.humanRolls=count;g.seats[0].stats.humanMoves=count;g.seats[1].stats.humanRolls=count;g.seats[1].stats.humanMoves=count;
  r.players.pop();playerLeft(r,600);const row=roomProgress(snapshot(r,'p0'))
  assert.equal(g.winner,count===3?'p0':null);assert.equal(g.reason,count===3?'forfeit':'no-contest');assert.equal(row.completed,count===3);assert.equal(row.score,count===3?1500:0)
 }
})
import {ludoCaptureRisk} from '../arcade/ludo.mjs'
test('capture risk counts distinct dice and actual barrier protection; safe stars are always safe',()=>{
 const r=create(2,{variant:'classic',ludoBlockades:true,ludoDifficulty:'hard'}),g=r.ludo
 g.seats[0].pieces=[1,-1,-1,-1];g.seats[1].pieces=[26,27,-1,-1]; // enemies at global 0 and 1, could reach global 4 with 4 or 3
 g.die=3;assert.ok(Math.abs(ludoCaptureRisk(g,0,4)-2/6)<1e-8)
 g.seats[0].pieces[1]=4;assert.equal(ludoCaptureRisk(g,0,4),0)
 assert.equal(ludoCaptureRisk(g,0,8),0)
 assert.ok(rankMoves(g).every(m=>Number.isInteger(m.risk)&&m.risk>=0&&m.risk<=100))
})
import {ludoAbandonState} from '../arcade/ludo-progress.mjs'
test('explicit exit preserves own turns as interrupted, not completed; genuine later finish takes precedence',()=>{
 const r=create(),g=r.ludo;g.seats[0].pieces[0]=55;g.seats[0].stats.humanRolls=2;g.seats[0].stats.humanMoves=1;
 const before=snapshot(r,'p0'),exited=ludoAbandonState(before),a=roomProgress(exited);assert.equal(before.phase,'ludo');assert.equal(a.ludoStats.reason,'left');assert.equal(a.completed,false);assert.equal(a.final,true);assert.equal(a.score,0);assert.equal(a.ludoStats.humanRolls,2)
 fixed(r,1);const b=roomProgress(snapshot(r,'p0'));assert.equal(b.completed,true);assert.ok(b.revision>a.revision);assert.equal(mergeCloudRows([a],[b])[0].score,b.score);assert.equal(mergeProfileRows([a],[b],Date.now())[0].ludoStats.reason,'goal')
})
test('random initial turn is uniformly selected independently of host and works with two to four seats',t=>{
 for(const n of [2,3,4]){const mock=t.mock.method(globalThis.crypto,'getRandomValues',a=>{a[0]=n-1;return a});try{const r=create(n,{ludoStart:'random'});assert.equal(r.ludo.turn,n-1)}finally{mock.mock.restore()}}
})

test('shared random starter initially faces active player; turning off auto seat or playing online preserves own color',()=>{
 const state={settings:{pass:true},me:'p0',ludo:{turn:2,seats:[{id:'p0',color:0},{id:'p1',color:1},{id:'p2',color:2},{id:'p3',color:3}]}};
 assert.equal(ludoInitialColor(state),2);assert.equal(ludoInitialColor(state,false),0);assert.equal(ludoInitialColor({...state,settings:{pass:false}}),0);
});
test('324 configurations finish with valid cells, true winning goals and matching human progress',t=>{
 let seed=0x7f4a7c15,finished=0,rollCount=0;
 const mock=t.mock.method(globalThis.crypto,'getRandomValues',a=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;a[0]=seed>>>0;return a});
 try{for(const n of [2,3,4])for(const v of ['quick','duo','classic'])for(const d of ['easy','normal','hard'])for(const b of [false,true])for(const s of [false,true])for(const theme of ['club','wood','neon']){
  const room=create(n,{variant:v,ludoTheme:theme,ludoDifficulty:d,ludoBlockades:b,ludoThreeSixes:s,ludoStart:'random'},'SOLO');let steps=0,now=100;
  while(room.phase==='ludo'&&steps++<20000){const g=room.ludo,seat=g.seats[g.turn];if(seat.cpu){now=Math.max(now+1,room.deadline+1);tick(room,now)}else{const cmd=g.die?{kind:'move',piece:rankMoves(g)[0].piece}:{kind:'roll'};action(room,cmd.kind,cmd.piece,++now)}
   assert.ok(g.seats.every(s=>s.pieces.every(p=>Number.isInteger(p)&&p>=-1&&p<=goal)));assert.ok(g.events.length<=18);
   if(g.blockades)for(const player of g.seats)for(const p of player.pieces){const q=square(player,p);if(q<0||safeSquares.includes(q))continue;assert.ok(!g.seats.some(s=>s!==player&&s.pieces.some(v=>square(s,v)===q)))}
  }
  assert.equal(room.phase,'results');const g=room.ludo,win=g.seats.find(s=>s.id===g.winner);assert.ok(win);assert.equal(win.pieces.filter(p=>p===goal).length,ludoTarget(g));const stats=ludoStatsOf(snapshot(room,'p0'));assert.ok(stats?.ended&&stats.completed);assert.equal(stats.score,room.players[0].score);finished++;rollCount+=g.rolls;
 }}finally{mock.mock.restore()}
 assert.equal(finished,324);assert.ok(rollCount>30000);
})
