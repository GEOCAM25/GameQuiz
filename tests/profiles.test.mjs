import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {profileAPI,publicProfile,createMemoryProfileDB,createSQLiteProfileDB,mergeProfileRows,profileSummary,nameKey} from '../hosting/profiles.mjs'

let fixture=0
function setup(t,{memory=false}={}){
 const sql=memory?null:new DatabaseSync(':memory:')
 if(sql){sql.exec(readFileSync('drizzle/0001_game_profiles.sql','utf8'));sql.exec(readFileSync('drizzle/0002_profile_names.sql','utf8'));t.after(()=>sql.close())}
 const db=memory?createMemoryProfileDB():{prepare(query){const stmt=sql.prepare(query);return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}}},ip='192.0.2.'+(++fixture),now=1800000000000
 async function request(route,{method,body,credential,origin,headers={}}={}){
  return profileAPI(new Request('https://game.local/api/profile/'+route,{method:method||((body===undefined)?'GET':'POST'),headers:{'CF-Connecting-IP':ip,...(body===undefined?{}:{'Content-Type':'application/json'}),...(credential?{Authorization:'Bearer '+credential}:{}),...(origin?{Origin:origin}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)}),db,()=>now)
 }
 async function get(route,args,status=200){const response=await request(route,args);assert.equal(response.status,status,await response.clone().text());return response.json()}
 const create=async(name='Ricardo',rows=[],extra={})=>get('create',{body:{name,look:{character:'c3',color:'#72dbb5',outfit:'Astronauta',accessory:'crown'},rows,...extra}},201)
 return {db,sql,request,get,create,now}
}
const row=(id,patch={})=>({id,mode:'trivia',date:1799999999000,kind:'solo',completed:true,score:1250,correct:4,total:6,streak:3,win:true,accuracy:true,...patch})

test('perfil D1: credencial privada, verificador almacenado y recuperación en otro dispositivo',async t=>{
 const {sql,get,create}=setup(t),account=await create('Ricardo',[row('a')])
 assert.match(account.credential,/^gq1\.[0-9a-f-]{36}\.[a-f0-9]{64}$/)
 assert.equal(account.profile.name,'Ricardo');assert.equal(account.profile.look.character,'c3');assert.equal(account.rows.length,1)
 const stored=sql.prepare('SELECT * FROM game_profiles').get()
 assert.equal(stored.id,account.profile.id);assert.match(stored.auth_hash,/^[a-f0-9]{64}$/)
 assert.ok(!stored.payload.includes(account.credential));assert.ok(!JSON.stringify(stored).includes(account.credential.split('.').at(-1)))
 const recovered=await get('state',{credential:account.credential})
 assert.deepEqual(recovered.profile,account.profile);assert.deepEqual(recovered.rows,account.rows);assert.equal(recovered.credential,undefined)
 await get('state',{},401)
 await get('state',{credential:account.profile.id},401)
 await get('state',{credential:account.credential.slice(0,-1)+(account.credential.at(-1)==='a'?'b':'a')},401)
 await get('sync',{body:{rows:[row('unauthorized')]}},401)
})
test('nombres únicos e independientes; no se pueden leer por nombre o ID',async t=>{
 const {db,get,create}=setup(t),a=await create('Jugádor',[row('a')]),b=await create('Jugador 2',[row('b')])
 const rejected=await get('create',{body:{name:'  JUGADOR  ',rows:[row('b')]}},409)
 assert.equal(rejected.code,'NAME_TAKEN')
 assert.equal(rejected.credential,undefined)
 assert.notEqual(a.profile.id,b.profile.id);assert.notEqual(a.credential,b.credential)
 assert.deepEqual((await get('state',{credential:a.credential})).rows.map(r=>r.id),['a'])
 assert.deepEqual((await get('state',{credential:b.credential})).rows.map(r=>r.id),['b'])
 assert.equal(await publicProfile(db,a.profile.id),null);assert.equal(await publicProfile(db,'Jugador'),null)
 const fake=a.credential.replace(a.profile.id,b.profile.id)
 assert.equal(await publicProfile(db,fake),null)
})
test('deduplicación y fusión monotónica: snapshots atrasados, concurrencia y nueva partida real',async t=>{
 const {get,create}=setup(t),account=await create('A',[row('same',{completed:false,total:2,score:70,revision:1}),row('o')])
 const credential=account.credential,send=rows=>get('sync',{credential,body:{rows}})
 const first=await send([row('same',{total:6,score:1800,revision:5,final:true}),row('other')]);assert.equal(first.rows.length,3)
 const second=await send([row('same',{total:1,score:50,revision:0,completed:false}),row('other')]);assert.equal(second.rows.length,3)
 const current=second.rows.find(r=>r.id==='same');assert.equal(current.total,6);assert.equal(current.score,1800);assert.equal(current.completed,true)
 await Promise.all([send([row('device-A')]),send([row('device-B')])]);const state=await get('state',{credential})
 assert.equal(state.rows.length,5);assert.equal(state.summary.played,5);assert.equal(state.summary.wins,5)
 assert.ok(state.rows.some(x=>x.id==='device-A')&&state.rows.some(x=>x.id==='device-B'))
})
test('resumen para salas: agrega logros, mejores juegos por victorias, nunca credencial ni registros privados',async t=>{
 const {db,create,get}=setup(t),account=await create('A',[row('private-id',{detail:'mensaje privado',opponent:'No se comparte',date:1799999999001}),row('bowling',{mode:'bowling',score:99999999,accuracy:false,win:false}),row('trivia-2',{mode:'trivia',score:100,correct:3,total:4})])
 const pub=await publicProfile(db,account.credential)
 assert.equal(pub.name,'A');assert.equal(pub.summary.source,'personal');assert.equal(pub.summary.played,3)
 assert.equal(pub.summary.bestGames[0].mode,'trivia');assert.equal(pub.summary.bestGames[0].accuracyPercent,70)
 const serialized=JSON.stringify(pub);for(const privateValue of [account.credential,'private-id','mensaje privado','No se comparte','1799999999001'])assert.ok(!serialized.includes(privateValue),privateValue)
 assert.deepEqual(Object.keys(pub).sort(),['avatar','id','look','name','shareProgress','summary'])
 const updated=await get('sync',{credential:account.credential,body:{profile:{name:'Nuevo',shareProgress:false},revision:account.revision,rows:[]}})
 assert.equal(updated.profile.name,'Nuevo');assert.equal(updated.rows.length,3)
 assert.equal((await publicProfile(db,account.credential)).summary,null)
 const recovered=await get('state',{credential:account.credential});assert.equal(recovered.summary.played,3)
})
test('edición obsoleta no sobreescribe preferencias actuales y aun conserva nuevas partidas',async t=>{
 const {create,get}=setup(t),account=await create('A')
 const credential=account.credential
 const edited=await get('sync',{credential,body:{profile:{name:'B',look:{character:'c20',outfit:'Gala'}},revision:0}})
 assert.equal(edited.profile.look.character,'c20');assert.equal(edited.profile.name,'B')
 const stale=await get('sync',{credential,body:{profile:{name:'Obsoleto'},revision:0,rows:[row('new')]}})
 assert.equal(stale.profile.name,'B');assert.equal(stale.profileConflict,true);assert.equal(stale.rows.length,1)
})
test('valida entradas, tamaños, CORS único Pages y acceso por credenciales en Node preview',async t=>{
 const {create,get,request}=setup(t,{memory:true})
 await get('create',{body:{name:''}},400)
 const account=await create('A\u202e\x02',[row('x',{score:-213,total:2,correct:14,win:true,secret:'x',detail:'x'}),row('bad',{mode:'evil'}),row('x'.repeat(257))])
 assert.equal(account.profile.name,'A');assert.equal(account.rows.length,1);assert.equal(account.rows[0].score,0);assert.equal(account.rows[0].correct,2);assert.equal(account.rows[0].detail,undefined);assert.equal(account.rows[0].secret,undefined)
 const cors=await request('state',{credential:account.credential,origin:'https://geocam25.github.io'});assert.equal(cors.status,200);assert.equal(cors.headers.get('Access-Control-Allow-Origin'),'https://geocam25.github.io');assert.equal(cors.headers.get('Cache-Control'),'no-store')
 const preflight=await request('sync',{method:'OPTIONS',origin:'https://geocam25.github.io'});assert.equal(preflight.status,204);assert.match(preflight.headers.get('Access-Control-Allow-Headers'),/Authorization/)
 const wrong=await request('state',{credential:account.credential,origin:'https://other.example'});assert.equal(wrong.status,403);assert.equal(wrong.headers.get('Access-Control-Allow-Origin'),null)
 await get('sync',{body:{rows:Array.from({length:2001},(_,i)=>row('id-'+i))},credential:account.credential},400)
 await get('sync',{body:{rows:[]},credential:account.credential,headers:{'Content-Type':'text/plain'}},400)
})
test('retención acotada, registros más recientes primero, totales estables sin duplicados',()=>{
 const entries=Array.from({length:2400},(_,i)=>row('id-'+i,{date:1799999990000+i})),first=mergeProfileRows(entries.slice(0,1800),entries.slice(1800),1800000000000)
 assert.equal(first.length,2000);assert.equal(first[0].id,'id-2399');assert.equal(first.at(-1).id,'id-400');assert.equal(profileSummary(first).played,2000)
 const again=mergeProfileRows(first,entries,1800000000000);assert.deepEqual(again,first)
})

test('no se crea esquema D1 durante requests; falta de migración devuelve 503',async t=>{
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());const db={prepare(query){const stmt=sql.prepare(query);return {bind(...args){return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}}};
 const request=new Request('https://game.local/api/profile/create',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'A'})});
 const response=await profileAPI(request,db);assert.equal(response.status,503);assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'game_profiles'").get().n,0);
 const local=createSQLiteProfileDB(sql);const localResponse=await profileAPI(new Request('https://game.local/api/profile/create',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'A'})}),local);assert.equal(localResponse.status,201);
})

test('límite de sincronización no permite bloquear otra cuenta con su ID público',async t=>{
 const {create,request}=setup(t,{memory:true}),account=await create('A'),fake=account.credential.slice(0,-1)+(account.credential.at(-1)==='a'?'b':'a');
 for(let i=0;i<185;i++)assert.equal((await request('state',{credential:fake})).status,401);
 assert.equal((await request('state',{credential:account.credential})).status,200);
 for(let i=0;i<179;i++)assert.equal((await request('state',{credential:account.credential})).status,200);
 assert.equal((await request('state',{credential:account.credential})).status,429);
})


test('nombres normalizados, simultáneos y cambios que conservan los puntos al colisionar',async t=>{
 for(const memory of [false,true]){
  const {get,request,create}=setup(t,{memory})
  const a=await create('Álvaro   Pérez',[row('original')]),b=await create('María')
  const failed=await get('sync',{credential:b.credential,body:{profile:{name:'ALVARO Perez',shareProgress:false},revision:b.revision,rows:[row('offline')]}},409)
  assert.equal(failed.code,'NAME_TAKEN');assert.equal(failed.nameConflict,true);assert.equal(failed.profile.name,'María')
  assert.equal(failed.profile.shareProgress,false);assert.equal(failed.rows.length,1)
  const restored=await get('state',{credential:b.credential})
  assert.equal(restored.rows[0].id,'offline')
  const same=await get('sync',{credential:a.credential,body:{profile:{name:'álvaro pérez'},revision:a.revision}})
  assert.equal(same.profile.name,'álvaro pérez')
  const claims=await Promise.all(['Pudú','PUDU'].map(name=>request('create',{body:{name}})))
  assert.deepEqual(claims.map(r=>r.status).sort(),[201,409])
  const c=await create('C'),d=await create('D')
  const renames=await Promise.all([c,d].map(account=>request('sync',{credential:account.credential,body:{profile:{name:'Único'},revision:0,rows:[row(account.profile.name)]}})))
  assert.deepEqual(renames.map(r=>r.status).sort(),[200,409])
  for(const x of [c,d])assert.equal((await get('state',{credential:x.credential})).rows.length,1)
 }
})
test('ranking Top 20 por juego, sin datos privados ni jugadores que no jugaron',async t=>{
 for(const memory of [false,true]){
  const {get,request,create}=setup(t,{memory})
  for(let i=0;i<23;i++)await create('Jugador '+i,[row('private-'+i,{score:i===21?210:i*10,win:i%2===0}),row('bowling-'+i,{mode:'bowling',score:100+i})])
  const publicA=await create('Primer puesto',[row('secret-1',{score:9999,detail:'no mostrar'}),row('secret-2',{score:1000,completed:false,total:1})])
  await create('Privado',[row('hidden',{score:999999})],{shareProgress:false})
  await create('Sin jugar',[row('not-started',{score:0,total:0,completed:false,win:false})])
  const result=await get('leaderboard?mode=trivia')
  assert.equal(result.source,'personal');assert.equal(result.players.length,20)
  assert.equal(result.players[0].name,publicA.profile.name);assert.equal(result.players[0].score,10999);assert.equal(result.players[0].played,2)
  assert.equal(result.players[0].rank,1);assert.equal(result.players[19].rank,20)
  assert.ok(result.players.every(p=>p.name!=='Privado'&&p.name!=='Sin jugar'))
  assert.deepEqual(Object.keys(result.players[0]).sort(),['avatar','completed','look','name','played','rank','score','wins'])
  assert.ok(!JSON.stringify(result).includes('secret-1'))
  const bowling=await get('leaderboard?mode=bowling');assert.equal(bowling.players[0].name,'Jugador 22')
  const empty=await get('leaderboard?mode=karaoke');assert.deepEqual(empty.players,[])
  await get('leaderboard?mode=trash',{},400)
  const cors=await request('leaderboard?mode=trivia',{origin:'https://geocam25.github.io'});assert.equal(cors.headers.get('Access-Control-Allow-Origin'),'https://geocam25.github.io')
  await get('sync',{credential:publicA.credential,body:{profile:{shareProgress:false},revision:publicA.revision}})
  assert.ok((await get('leaderboard?mode=trivia')).players.every(p=>p.name!=='Primer puesto'))
 }
})
test('migración D1 y SQLite conserva credenciales, historial y nombres no repetidos',async t=>{
 for(const local of [false,true]){
  const sql=new DatabaseSync(':memory:');t.after(()=>sql.close())
  sql.exec(readFileSync('drizzle/0001_game_profiles.sql','utf8'))
  const names=['Álvaro','alvaro','JúAN','juan','José','Jose','José · 6','Pingüino','PÏNGÜINO','Åke','ake','Δήμος','δημος','🦊','́']
  for(const [i,name] of names.entries()){
   const payload=JSON.stringify({profile:{name,shareProgress:true},rows:[row('id-'+i)]})
   sql.prepare('INSERT INTO game_profiles VALUES (?,?,?,?,?)').run('account-'+i,'verifier-'+i,7,i,payload)
  }
  if(local)createSQLiteProfileDB(sql);else sql.exec(readFileSync('drizzle/0002_profile_names.sql','utf8'))
  const got=sql.prepare('SELECT * FROM game_profiles ORDER BY updated_at,id').all()
  assert.equal(new Set(got.map(x=>x.name_key)).size,names.length)
  for(const [i,x] of got.entries()){
   const payload=JSON.parse(x.payload)
   assert.equal(x.name_key,nameKey(payload.profile.name),payload.profile.name)
   assert.equal(x.id,'account-'+i);assert.equal(x.auth_hash,'verifier-'+i);assert.deepEqual(payload.rows,[row('id-'+i)])
   if([0,2,4,6,7,9,11,13].includes(i)){assert.equal(payload.profile.name,names[i]);assert.equal(x.revision,7)}
   else {assert.notEqual(payload.profile.name,names[i]);assert.equal(x.revision,8)}
  }
 }
})

for(const memory of [false,true])test('Teclado Ciego · puesto 21, medallas y privacidad · '+(memory?'memoria':'SQL'),async t=>{
 const {create,get}=setup(t,{memory})
 const mine=await create('Prueba Sol',[row('oculto',{mode:'blind',score:250,detail:'nota privada'})])
 for(let i=0;i<20;i++)await create('Perfil '+i,[row('r'+i,{mode:'blind'})])
 const {credential}=mine
 const rank=await get('leaderboard?mode=blind',{credential})
 assert.equal(rank.players.length,20)
 assert.equal(rank.mine.rank,21);assert.equal(rank.mine.score,250)
 assert.equal((await get('leaderboard?mode=blind')).mine,null)
 const pub=await get('public?name=prueba%20sol')
 assert.equal(pub.summary.bestGames[0].mode,'blind')
 assert.equal(pub.summary.completed,1)
 assert.doesNotMatch(JSON.stringify([pub,rank]),/oculto|nota privada|credential|auth_hash|owner|revision|date|name_key|"id"/)
 await get('sync',{credential,body:{profile:{shareProgress:false},revision:mine.revision}})
 await get('public?name=Prueba%20Sol',{},404)
 assert.equal((await get('leaderboard?mode=blind',{credential})).mine,null)
})

test('floor achievements are recovered through private profile state and published only as safe aggregates',async t=>{
 const {db,create,get}=setup(t);
 const floor=(id,map,ms,extra={})=>row(id,{mode:'floor',accuracy:false,total:1,correct:0,score:300,win:false,detail:'private name and note',floorStats:{map,survivalMs:ms,tiles:45,jumps:5,landings:3,forfeit:false,secret:'private opponent',...extra}});
 const account=await create('Piso perfil QA',[floor('floor-x','glacier',26000),floor('floor-y','lava',13000)]);
 const credential=account.credential;
 const recovered=await get('state',{credential});assert.equal(recovered.rows.length,2);assert.ok(recovered.rows.every(r=>r.floorStats&&r.floorStats.secret===undefined&&r.detail===undefined));
 const third=floor('floor-z','galaxy',14500),abandoned=floor('floor-abandoned','glacier',60000,{forfeit:true,landings:4});abandoned.win=true;
 const next=await get('sync',{credential,body:{rows:[third,abandoned]}});assert.equal(next.rows.length,4);
 assert.equal(next.rows.find(r=>r.id==='floor-abandoned').win,null);
 const pub=await publicProfile(db,credential),summary=pub.summary.bestGames.find(g=>g.mode==='floor');
 assert.equal(summary.floorBestMs,26000);assert.equal(summary.floorBestLandings,3);assert.equal(summary.floorMapsCount,3);
 assert.ok(!JSON.stringify(pub).includes('floor-x')&&!JSON.stringify(pub).includes('private opponent')&&!JSON.stringify(pub).includes('floorMaps"'));
 await get('state',{},401);
 const hidden=await get('sync',{credential,body:{profile:{name:'Piso perfil QA',shareProgress:false},revision:next.revision}});
 assert.equal(hidden.profile.shareProgress,false);assert.equal((await publicProfile(db,credential)).summary,null);
 assert.equal((await get('state',{credential})).rows.length,4);
});

test('Corta frutas recovers private harvest fields and exposes only opted-in aggregate medals',async t=>{
 const {db,create,get}=setup(t),record=(id,cut,bombs,types)=>row(id,{mode:'fruit',accuracy:false,total:1,correct:1,score:cut*50,win:false,detail:'private raw log',fruitStats:{rules:2,total:65,cut,bombs,combo:cut,types,stars:2,burst:4,secret:'private gesture'}});
 const account=await create('Cosecha perfil QA',[record('fruit-private-a',18,0,6)]),credential=account.credential;
 const synced=await get('sync',{credential,body:{rows:[record('fruit-private-b',42,2,9)]}});
 assert.equal(synced.rows.length,2);
 assert.ok(synced.rows.every(r=>r.fruitStats&&!Object.hasOwn(r.fruitStats,'secret')&&!Object.hasOwn(r,'detail')));
 const pub=await publicProfile(db,credential),best=pub.summary.bestGames.find(g=>g.mode==='fruit');
 assert.equal(best.fruitBestCut,42);assert.equal(best.fruitBestSafe,18);assert.equal(best.fruitBestCombo,42);assert.equal(best.fruitBestTypes,9);
 assert.doesNotMatch(JSON.stringify(pub),/fruit-private|private gesture|"fruitStats"/);
 const hidden=await get('sync',{credential,body:{profile:{name:'Cosecha perfil QA',shareProgress:false},revision:synced.revision}});
 assert.equal(hidden.profile.shareProgress,false);assert.equal((await publicProfile(db,credential)).summary,null);
 const recovered=await get('state',{credential});assert.equal(recovered.rows.length,2);assert.equal(recovered.rows.find(r=>r.id==='fruit-private-b').fruitStats.cut,42);
});

test('tower personal records recover private metrics and expose only safe opt-in aggregate achievements',async t=>{
 const {db,create,get}=setup(t),record=(id,floors,width,style)=>row(id,{mode:'tower',accuracy:false,total:1,correct:1,score:floors*150,win:false,detail:'private construction log',towerStats:{rules:2,floors,perfect:floors,streak:floors,width,failed:false,precision:98,style,secret:'private coordinates'}});
 const account=await create('Torre perfil QA',[record('tower-private-a',5,100,'urban')]),credential=account.credential;
 const sync=await get('sync',{credential,body:{rows:[record('tower-private-b',20,81,'orbital')]}});
 assert.equal(sync.rows.length,2);assert.ok(sync.rows.every(r=>r.towerStats&&!Object.hasOwn(r.towerStats,'secret')&&!Object.hasOwn(r,'detail')));
 const pub=await publicProfile(db,credential),g=pub.summary.bestGames.find(g=>g.mode==='tower');
 assert.equal(g.towerBestHeight,20);assert.equal(g.towerStableWidth,81);assert.equal(g.towerBestStreak,20);assert.equal(g.towerStylesCount,2);
 assert.doesNotMatch(JSON.stringify(pub),/tower-private|private coordinates|"towerStats"|"towerStyles"/);
 const hidden=await get('sync',{credential,body:{profile:{name:'Torre perfil QA',shareProgress:false},revision:sync.revision}});
 assert.equal(hidden.profile.shareProgress,false);assert.equal((await publicProfile(db,credential)).summary,null);
 assert.equal((await get('state',{credential})).rows.find(r=>r.id==='tower-private-b').towerStats.floors,20);
});

test('Encuentra al diferente guarda métricas acotadas y permite ocultar sus medallas públicas',async t=>{
 const {db,create,get}=setup(t),record=(id,correct,wrong,themes)=>row(id,{mode:'odd',accuracy:false,total:correct+wrong,correct,score:correct*100,win:false,detail:'private answer locations',oddStats:{rules:3,correct,wrong,streak:correct,clean:correct,bonus:Math.floor(correct/5),themes,fastestMs:500,secret:'private answer positions'}});
 const account=await create('Detective perfil QA',[record('odd-private-a',8,0,['orbit','garden','machines','treasure'])]),credential=account.credential;
 const sync=await get('sync',{credential,body:{rows:[record('odd-private-b',16,2,['shapes','numbers','letters','island'])]}});
 assert.equal(sync.rows.length,2);assert.ok(sync.rows.every(r=>r.oddStats&&!Object.hasOwn(r.oddStats,'secret')&&!Object.hasOwn(r,'detail')));
 const pub=await publicProfile(db,credential),g=pub.summary.bestGames.find(g=>g.mode==='odd');
 assert.equal(g.oddBestCorrect,16);assert.equal(g.oddBestStreak,16);assert.equal(g.oddBestBonus,3);assert.equal(g.oddBestAccuracy,100);assert.equal(g.oddFamilyCount,8);
 assert.doesNotMatch(JSON.stringify(pub),/odd-private|private answer|"oddStats"|"oddFamilies"/);
 const hidden=await get('sync',{credential,body:{profile:{name:'Detective perfil QA',shareProgress:false},revision:sync.revision}});
 assert.equal(hidden.profile.shareProgress,false);assert.equal((await publicProfile(db,credential)).summary,null);
 const recovered=await get('state',{credential});assert.equal(recovered.rows.length,2);assert.equal(recovered.rows.find(r=>r.id==='odd-private-b').oddStats.accuracy,89);
});

test('vote sync retains safe aggregate participation even if interrupted, clamps untrusted fields, supports private profiles',async t=>{
 const {db,create,get}=setup(t),record=(id,voted,rounds,pack,forfeit=false)=>row(id,{mode:'vote',kind:'online',accuracy:true,total:999,correct:999,score:99999,win:true,detail:'private ballots',final:true,voteStats:{rules:3,pack,rounds,voted,forfeit,ballots:[{by:'secret',targetId:'private'}]}});
 const a=await create('Pandilla perfil QA',[record('vote-private-a',8,8,'chile')]),credential=a.credential;
 const sync=await get('sync',{credential,body:{rows:[record('vote-private-b',4,4,'familia'),record('vote-private-c',2,2,'mix',true),record('vote-private-d',0,4,'fiesta')] }});
 assert.equal(sync.rows.length,4);assert.ok(sync.rows.every(v=>!Object.hasOwn(v,'detail')&&v.win===null&&v.accuracy===false&&v.score===10*v.correct));
 const interrupted=sync.rows.find(v=>v.id==='vote-private-c');assert.equal(interrupted.completed,false);assert.equal(interrupted.voteStats.forfeit,true);assert.equal(interrupted.score,20);
 assert.ok(sync.rows.every(v=>v.voteStats&&!Object.hasOwn(v.voteStats,'ballots')));
 const pub=await publicProfile(db,credential),g=pub.summary.bestGames.find(v=>v.mode==='vote');assert.equal(g.voteTotalParticipations,12);assert.equal(g.voteBestComplete,8);assert.equal(g.votePackCount,2);assert.equal(g.completed,2);assert.equal(g.wins,0);
 assert.doesNotMatch(JSON.stringify(pub),/vote-private|private ballots|"voteStats"|"votePacks"|"ballots"/);
 const hidden=await get('sync',{credential,body:{profile:{name:'Pandilla perfil QA',shareProgress:false},revision:sync.revision}});assert.equal(hidden.profile.shareProgress,false);assert.equal((await publicProfile(db,credential)).summary,null);
 const recovery=await get('state',{credential});assert.equal(recovery.rows.find(v=>v.id==='vote-private-c').voteStats.voted,2);
});

test('snake-duel profile persists structured records with privacy, no victory on forfeit, and opt-out',async t=>{
 const {db,create,get}=setup(t),record=(id,theme,food,gold,lives,steps,forfeit=false)=>row(id,{mode:'snake-online',kind:'online',final:true,total:1,accuracy:false,score:food*10,win:true,detail:'private rival',serpentStats:{rules:2,theme,speed:'normal',food,gold,lives,length:food+4,steps,walls:8,forfeit,opponent:'secret player'}});
 const a=await create('Serpiente perfil QA',[record('snake-private-a','neon',12,3,3,70)]),credential=a.credential;
 const sync=await get('sync',{credential,body:{rows:[record('snake-private-b','ruins',9,1,2,55),record('snake-private-c','oasis',20,2,1,80),record('snake-private-forfeit','oasis',99,9,3,90,true)]}});
 assert.equal(sync.rows.length,4);assert.ok(sync.rows.every(r=>r.serpentStats&&!Object.hasOwn(r.serpentStats,'opponent')&&!Object.hasOwn(r,'detail')));
 const stopped=sync.rows.find(r=>r.id==='snake-private-forfeit');assert.equal(stopped.completed,false);assert.equal(stopped.win,null);
 const pub=await publicProfile(db,credential),g=pub.summary.bestGames.find(g=>g.mode==='snake-online');
 assert.equal(g.serpentBestFood,20);assert.equal(g.serpentGold,6);assert.equal(g.serpentMapCount,3);assert.equal(g.serpentFlawless,true);
 assert.doesNotMatch(JSON.stringify(pub),/snake-private|secret player|serpentStats|serpentMaps/);
 const hidden=await get('sync',{credential,body:{profile:{name:'Serpiente perfil QA',shareProgress:false},revision:sync.revision}});assert.equal(hidden.profile.shareProgress,false);assert.equal((await publicProfile(db,credential)).summary,null);
 const recovered=await get('state',{credential});assert.equal(recovered.rows.find(r=>r.id==='snake-private-c').serpentStats.food,20);
});

test('Cross v3 cloud records expose only aggregate course medals, preserve forfeit and respect hiding',async t=>{
 const {db,create,get}=setup(t),record=(id,route,ms,misses,forfeit=false)=>row(id,{mode:'cross',kind:'online',final:true,total:1,accuracy:false,score:4400,win:true,detail:'private rival',crossStats:{rules:3,route,pace:'normal',best:24,misses,safe:30,road:14,river:8,near:2,checkpoint:20,clean:20,finishMs:ms,forfeit,coordinates:'private location'}});
 const a=await create('Cruce perfil QA',[record('cross-private-a','lagoon',25000,0)]),credential=a.credential;
 const sync=await get('sync',{credential,body:{rows:[record('cross-private-b','boulevard',28000,2),record('cross-private-c','festival',31000,1),record('cross-private-forfeit','festival',10000,0,true)]}});
 assert.equal(sync.rows.length,4);assert.ok(sync.rows.every(r=>!Object.hasOwn(r,'detail')&&!Object.hasOwn(r.crossStats,'coordinates')));
 const stopped=sync.rows.find(r=>r.id==='cross-private-forfeit');assert.equal(stopped.completed,false);assert.equal(stopped.win,null);
 const pub=await publicProfile(db,credential),g=pub.summary.bestGames.find(x=>x.mode==='cross');
 assert.equal(g.crossRouteCount,3);assert.equal(g.crossFastestMs,25000);assert.equal(g.crossFlawless,true);assert.equal(g.crossSafe,90);
 assert.doesNotMatch(JSON.stringify(pub),/cross-private|private location|crossStats|crossRoutes/);
 const hidden=await get('sync',{credential,body:{profile:{name:'Cruce perfil QA',shareProgress:false},revision:sync.revision}});assert.equal(hidden.profile.shareProgress,false);assert.equal((await publicProfile(db,credential)).summary,null);
 assert.equal((await get('state',{credential})).rows.find(r=>r.id==='cross-private-a').crossStats.finishMs,25000);
});

test('Fórmula D1 validates impossible times, preserves real aggregates and private track history',async t=>{
 const {db,create,get}=setup(t),make=(id,track,mode,laps,timeMs,bestLapMs,position,cleanLaps)=>row(id,{mode:'formula',final:true,kind:'solo',score:999999,total:99,win:true,accuracy:true,detail:'private race',formulaStats:{rules:2,participated:true,mode,difficulty:'normal',track,cup:false,laps,timeMs,bestLapMs,position,cleanLaps,collisions:0,offMs:0,peakKmh:320,boostMs:1500,overtakes:2,opponents:mode==='time'?0:5,sectors:[7000,7000,bestLapMs-14000],coordinates:[10,20]}});
 const crono=make('gp-private-time',0,'time',1,22000,22000,1,1),win=make('gp-private-win',1,'standard',3,70500,23000,1,3),loss=make('gp-private-loss',2,'sprint',1,25000,25000,2,1),endurance=make('gp-private-endurance',3,'endurance',5,115500,22000,1,5);
 const fake=make('gp-fake',0,'time',1,1000,1000,1,1),account=await create('Piloto QA',[crono,win,loss,endurance,fake]);
 assert.equal(account.rows.length,4);assert.equal(account.rows.find(r=>r.id===crono.id).win,null);assert.equal(account.rows.find(r=>r.id===loss.id).win,false);
 for(const v of account.rows){assert.ok(v.score<3000);assert.equal(v.total,v.formulaStats.laps);assert.equal(v.accuracy,false);assert.equal(v.detail,undefined);assert.equal(v.formulaStats.coordinates,undefined)}
 const pub=await publicProfile(db,account.credential),g=pub.summary.bestGames.find(x=>x.mode==='formula');assert.equal(g.formulaWins,2);assert.equal(g.formulaTrackCount,4);assert.equal(g.formulaCleanRace,true);assert.equal(g.formulaPeak,320);assert.doesNotMatch(JSON.stringify(pub),/gp-private|coordinates|formulaTracks|formulaStats/);
 const privateState=await get('sync',{credential:account.credential,body:{profile:{name:'Piloto QA',shareProgress:false},revision:account.revision}});
 assert.equal(privateState.profile.shareProgress,false);assert.equal((await publicProfile(db,account.credential)).summary,null);assert.equal((await get('state',{credential:account.credential})).rows.length,4);
});

test('Retro solo D1 keeps three mode aggregates, no invented win or unrelated duel rewrite',async t=>{
 const {db,create,get}=setup(t);
 const make=(id,mode,reason,wraps=0)=>row(id,{mode:'snake',final:true,kind:'solo',score:8000,total:100,win:true,accuracy:true,detail:'private retro note',snakeRetroStats:{rules:2,mode,difficulty:'normal',points:70,bonusPoints:0,eaten:5,gold:1,stars:0,ice:0,bestCombo:1,steps:90,turns:25,wallsAdded:0,length:9,wraps,won:false,reason,participated:true,coordinates:[42]}});
 const rows=[make('retro-classic','classic','edge'),make('retro-wrap','wrap','body',2),make('retro-maze','maze','wall'),row('old-local-duel',{mode:'snake',kind:'shared',total:18,score:0,win:null,final:true})];
 const malformed=make('fake-retro','wrap','edge',0),a=await create('Retro D1 QA',[...rows,malformed]);assert.equal(a.rows.length,4);
 const modern=a.rows.filter(v=>v.snakeRetroStats);assert.equal(modern.length,3);assert.ok(modern.every(v=>v.win===null&&v.score===70&&v.total===5&&v.accuracy===false&&!Object.hasOwn(v.snakeRetroStats,'coordinates')));
 const local=a.rows.find(v=>v.id==='old-local-duel');assert.equal(local.kind,'shared');assert.equal(local.total,18);assert.equal(local.snakeRetroStats,undefined);
 const pub=await publicProfile(db,a.credential),g=pub.summary.bestGames.find(x=>x.mode==='snake');assert.equal(g.retroModeCount,3);assert.equal(g.retroGold,3);assert.equal(g.retroBest,5);assert.equal(g.wins,0);assert.doesNotMatch(JSON.stringify(pub),/retro-classic|retro-wrap|retro-maze|coordinates|snakeRetroStats|retroModes/);
 await get('sync',{credential:a.credential,body:{profile:{name:'Retro D1 QA',shareProgress:false},revision:a.revision}});assert.equal((await publicProfile(db,a.credential)).summary,null);assert.equal((await get('state',{credential:a.credential})).rows.length,4);
});

test('Dibujo sorpresa: recuperación real, dos cuentas, deduplicación y privacidad sin vectores en memoria y D1',async t=>{
 for(const memory of [true,false]){
  const {db,create,get}=setup(t,{memory}),a=await create('Arte A'),b=await create('Arte B');
  const id='partes:obra-privada-1234',stats={rules:2,lesson:11,parts:7,strokes:40,colors:7,points:700,completed:true,layers:['vector privado ficticio'],image:'png privado ficticio'};
  const drawing=row(id,{mode:'partes',score:99999,total:99,streak:99,correct:99,win:true,partsStats:stats,accuracy:true,layers:['vector privado ficticio']});
  await get('sync',{credential:a.credential,body:{rows:[drawing,drawing]}});
  const restored=await get('state',{credential:a.credential}),other=await get('state',{credential:b.credential});
  assert.equal(other.rows.length,0);assert.equal(restored.rows.length,1);const r=restored.rows[0];assert.equal(r.score,700);assert.equal(r.total,7);assert.equal(r.streak,0);assert.equal(r.win,null);assert.equal(r.partsStats.colors,7);assert.equal(r.partsStats.layers,undefined);assert.equal(r.partsStats.image,undefined);assert.equal(r.layers,undefined);
  const pub=await publicProfile(db,a.credential),g=pub.summary.bestGames[0];assert.equal(g.partsWorks,1);assert.equal(g.partsLessonCount,1);assert.equal(g.partsLessons,undefined);assert.ok(!JSON.stringify(pub).includes(id));assert.ok(!JSON.stringify(pub).includes('privado ficticio'));
  await get('sync',{credential:a.credential,body:{profile:{name:'Arte A',shareProgress:false},revision:restored.revision,rows:[drawing]}});
  assert.equal((await publicProfile(db,a.credential)).summary,null);assert.equal((await get('state',{credential:a.credential})).rows.length,1)
 }
})

test('Worker publicado empaquetado: Dibujo sorpresa sincroniza métrica válida y rechaza contenido privado',async t=>{
 const {default:worker}=await import('../dist/server/index.js'),{db}=setup(t);
 const call=async(route,body,credential)=>{
  const response=await worker.fetch(new Request('https://game.local/api/profile/'+route,{method:body?'POST':'GET',headers:{'CF-Connecting-IP':'192.0.2.241','Content-Type':'application/json',...(credential?{Authorization:'Bearer '+credential}:{})},body:body?JSON.stringify(body):undefined}),{DB:db});
  return {status:response.status,value:await response.json()}
 };
 const account=await call('create',{name:'Artista Worker QA',rows:[]});assert.equal(account.status,201);
 const credential=account.value.credential,id='partes:obra-worker-1111';
 const drawing=row(id,{mode:'partes',score:700,total:7,win:null,accuracy:false,partsStats:{rules:2,lesson:9,parts:7,strokes:14,colors:7,points:700,completed:true,image:'NO_SYNCHRONIZE'}});
 const sync=await call('sync',{rows:[drawing,drawing]},credential);assert.equal(sync.status,200);assert.equal(sync.value.rows.length,1);assert.equal(sync.value.rows[0].partsStats.strokes,14);assert.equal(sync.value.rows[0].partsStats.image,undefined);
 const recovered=await call('state',null,credential);assert.equal(recovered.status,200);assert.equal(recovered.value.summary.bestGames[0].partsWorks,1);assert.equal(recovered.value.rows[0].score,700)
})

test('Worker empaquetado Duelo de pinceles: puntos normalizados, recuperación y privacidad de dibujo y notas',async t=>{
 const {default:worker}=await import('../dist/server/index.js'),{db}=setup(t);
 async function call(route,body,credential){
  const response=await worker.fetch(new Request('https://game.local/api/profile/'+route,{method:body?'POST':'GET',headers:{'CF-Connecting-IP':'192.0.2.242','Content-Type':'application/json',...(credential?{Authorization:'Bearer '+credential}:{})},body:body?JSON.stringify(body):undefined}),{DB:db});
  return {status:response.status,value:await response.json()}
 }
 const account=await call('create',{name:'Pincel Worker QA',rows:[]});assert.equal(account.status,201);const credential=account.value.credential;
 const stats={rules:2,model:4,artists:3,ballots:3,count:2,sum:9,strokes:19,voted:true,win:true,points:900,completed:true,lines:['NO_SYNC'],notes:[5,4,0],author:'NO_SYNC'};
 const drawing=row('gallery-worker',{mode:'galeria',kind:'online',score:999999,correct:999,streak:99,total:99,win:false,accuracy:true,galleryStats:stats,lines:['NO_SYNC']});
 const r=await call('sync',{rows:[drawing,drawing]},credential);assert.equal(r.status,200);assert.equal(r.value.rows.length,1);assert.equal(r.value.rows[0].score,900);assert.equal(r.value.rows[0].total,1);assert.equal(r.value.rows[0].win,true);assert.equal(r.value.rows[0].galleryStats.lines,undefined);assert.equal(r.value.rows[0].galleryStats.notes,undefined);
 const restored=await call('state',null,credential);assert.equal(restored.value.summary.bestGames[0].galleryBest,450);assert.equal(restored.value.summary.bestGames[0].galleryModels,undefined);assert.equal(restored.value.rows[0].score,900);
 const pub=await publicProfile(db,credential);assert.equal(pub.summary.bestGames[0].galleryWorks,1);assert.ok(!JSON.stringify(pub).includes('NO_SYNC'));assert.ok(!JSON.stringify(pub).includes('gallery-worker'))
})

test('Worker empaquetado Teclado Ciego: restaura estadísticas calculadas, difiere marcas y no expone texto privado',async t=>{
 const {default:worker}=await import('../dist/server/index.js'),{db}=setup(t);
 async function call(route,body,credential){
  const response=await worker.fetch(new Request('https://game.local/api/profile/'+route,{method:body?'POST':'GET',headers:{'CF-Connecting-IP':'192.0.2.243','Content-Type':'application/json',...(credential?{Authorization:'Bearer '+credential}:{})},body:body?JSON.stringify(body):undefined}),{DB:db});
  return {status:response.status,value:await response.json()}
 }
 const a=await call('create',{name:'Teclado Worker QA',rows:[]});assert.equal(a.status,201);const credential=a.value.credential;
 const stats={rules:2,difficulty:'hard',variant:'race',correct:5,mistakes:1,chars:65,activeMs:60000,times:[10000,12000,8000,15000,15000],points:4001,win:true,completed:true,prompt:'NO_SYNC',wpm:999};
 stats.points=stats.times.reduce((sum,ms)=>sum+500+Math.max(0,500-Math.floor(ms/60)),0);
 const play=row('blind-worker-private',{mode:'blind',kind:'online',score:99999,total:99,streak:99,win:false,blindStats:stats,accuracy:true});
 const sync=await call('sync',{rows:[play,play,{...play,id:'bad-blind',blindStats:{...stats,points:99999}}]},credential);assert.equal(sync.status,200);assert.equal(sync.value.rows.length,1);const saved=sync.value.rows[0];assert.equal(saved.score,stats.points);assert.equal(saved.total,5);assert.equal(saved.blindStats.wpm,13);assert.equal(saved.blindStats.accuracy,83);assert.equal(saved.blindStats.prompt,undefined);assert.equal(saved.win,true);
 const recovered=await call('state',null,credential);assert.equal(recovered.status,200);assert.equal(recovered.value.rows.length,1);
 const pub=await publicProfile(db,credential),summary=pub.summary.bestGames[0];assert.equal(summary.blindBestWpm,13);assert.equal(summary.blindCorrect,5);assert.equal(summary.blindDifficultyCount,1);assert.equal(summary.blindDifficulties,undefined);assert.doesNotMatch(JSON.stringify(pub),/NO_SYNC|blind-worker-private|blindStats/);
});

test('Worker empaquetado Fútbol Arena 3D: guarda estadísticas verificadas, normaliza puntos y no comparte detalle privado',async t=>{
 const {default:worker}=await import('../dist/server/index.js'),{db}=setup(t);
 async function call(route,body,credential){const response=await worker.fetch(new Request('https://game.local/api/profile/'+route,{method:body?'POST':'GET',headers:{'CF-Connecting-IP':'192.0.2.244','Content-Type':'application/json',...(credential?{Authorization:'Bearer '+credential}:{})},body:body?JSON.stringify(body):undefined}),{DB:db});return {status:response.status,value:await response.json()}}
 const a=await call('create',{name:'Futbol Worker QA',rows:[]});assert.equal(a.status,201);const credential=a.value.credential;
 const stats={rules:2,pitch:'coast',difficulty:'hard',size:5,duration:180,team:0,scoreline:[4,1],goals:3,assists:1,shots:6,passes:9,passesCompleted:8,tackles:4,saves:2,playMs:150000,possessionMs:40000,sprintMs:20000,distance:462.41,win:true,points:1000,completed:true,private:'NO_SYNC'};
 const play=row('football-worker-private',{mode:'football',kind:'online',score:99999,total:99,win:false,footballStats:stats});
 const sync=await call('sync',{rows:[play,play,{...play,id:'bad-football',footballStats:{...stats,passesCompleted:99}}]},credential);assert.equal(sync.status,200);assert.equal(sync.value.rows.length,1);
 const saved=sync.value.rows[0];assert.equal(saved.score,1000);assert.equal(saved.total,1);assert.equal(saved.footballStats.distance,462.4);assert.equal(saved.footballStats.private,undefined);assert.equal(saved.win,true);
 const state=await call('state',null,credential);assert.equal(state.value.rows.length,1);const pub=await publicProfile(db,credential),summary=pub.summary.bestGames[0];assert.equal(summary.footballGoals,3);assert.equal(summary.footballPassAccuracy,89);assert.equal(summary.footballHatTricks,1);assert.equal(summary.footballPitchCount,1);assert.equal(summary.footballPitches,undefined);assert.doesNotMatch(JSON.stringify(pub),/NO_SYNC|football-worker-private|footballStats/);
});

test('D1 bingo moderno: otro dispositivo recupera premios, medallas y privacidad del cartón',async t=>{
 const {get,create,db,now}=setup(t),account=await create('Bingo QA Perfil')
 const stats={rules:2,format:30,cards:3,kind:'online',competitive:true,caller:'auto',prize:'both',ended:true,reason:'claimed',line:true,full:true,hasWinner:true,claimed:true,acted:true,called:28,draws:0,manual:11,marked:25,best:9}
 const result=row('bingo-qa-private-record',{mode:'bingo',date:now-1000,kind:'online',accuracy:false,total:1,correct:1,final:true,revision:1000040,score:900000,win:false,bingoStats:{...stats,bag:[15,27],privateCard:[2,3,9]}})
 const saved=await get('sync',{credential:account.credential,body:{rows:[result]}})
 assert.equal(saved.rows[0].score,1300);assert.equal(saved.rows[0].win,true)
 assert.equal(saved.rows[0].bingoStats.privateCard,undefined);assert.equal(saved.rows[0].bingoStats.bag,undefined)
 const recovered=await get('state',{credential:account.credential});assert.equal(recovered.rows[0].bingoStats.full,true)
 assert.equal(recovered.summary.bestGames[0].bingoLines,1);assert.equal(recovered.summary.bestGames[0].bingoFull,1)
 const old=row('bingo-qa-private-record',{...result,revision:9,final:false,completed:false,total:0,score:0,win:null,bingoStats:{...stats,ended:false,reason:null,full:false,hasWinner:false,line:false,claimed:false,marked:3,best:2,manual:3}})
 const merged=await get('sync',{credential:account.credential,body:{rows:[old]}})
 assert.equal(merged.rows[0].score,1300);assert.equal(merged.rows.length,1)
 const pub=await publicProfile(db,account.credential);assert.equal(pub.summary.bestGames[0].bingoManual,11);assert.equal(pub.summary.bestGames[0].bingoFormats,undefined);assert.ok(!JSON.stringify(pub).includes('bingo-qa-private-record'))
 await get('sync',{credential:account.credential,body:{profile:{name:'Bingo QA Perfil',shareProgress:false},revision:merged.revision}})
 assert.equal((await publicProfile(db,account.credential)).summary,null)
})

test('Bachillerato D1: recuperación privada, puntuación recalculada, fortalezas agregadas y sin borradores',async t=>{
 const {get,create,db,now}=setup(t),account=await create('STOP QA Perfil')
 const round=letter=>({letter,known:6,reviewed:0,unknown:0,invalid:0,empty:0,duplicates:0,unique:6,bonus:0,mask:63,submitted:true,stopped:true})
 const stats={rules:2,kind:'online',seconds:60,grace:10,reviewMode:'group',planned:3,ended:true,competitive:true,win:true,rounds:['A','C','P'].map(round)}
 const record=row('stop-private-id',{mode:'bachillerato',date:now-2000,kind:'online',total:3,correct:18,completed:true,score:999999,win:false,final:true,accuracy:false,revision:399999,bachStats:{...stats,privateDraft:'NO_COMPARTIR'}})
 const saved=await get('sync',{credential:account.credential,body:{rows:[record]}});assert.equal(saved.rows[0].score,1800);assert.equal(saved.rows[0].correct,18);assert.equal(saved.rows[0].win,true)
 const restored=await get('state',{credential:account.credential});assert.equal(restored.rows[0].bachStats.rounds.length,3);assert.equal(restored.rows[0].bachStats.privateDraft,undefined)
 const old={...record,revision:100000,total:1,score:600,completed:false,final:false,bachStats:{...stats,planned:3,ended:false,competitive:false,win:null,rounds:[round('A')]}}
 const merged=await get('sync',{credential:account.credential,body:{rows:[old]}});assert.equal(merged.rows[0].score,1800)
 const pub=await publicProfile(db,account.credential);assert.deepEqual(pub.summary.bestGames[0].bachCategories,[3,3,3,3,3,3]);assert.equal(pub.summary.bestGames[0].bachLetters,undefined);assert.ok(!JSON.stringify(pub).includes('stop-private-id'))
 await get('sync',{credential:account.credential,body:{profile:{name:'STOP QA Perfil',shareProgress:false},revision:merged.revision}})
 assert.equal((await publicProfile(db,account.credential)).summary,null)
})

test('Salto Turbo v2 · sincronización privada, puntaje derivado y estadísticas sin controles',async t=>{
 const {db,create,get}=setup(t),{modernTrack,modernRunner,modernStep,modernPilot,modernRaceStats}=await import('../arcade/race-modern.mjs')
 const q=modernTrack(0,'easy'),p=modernRunner();while(!p.finish&&p.f<2250)modernStep(p,q,modernPilot(p,q));assert.ok(p.finish)
 const proof={...modernRaceStats(p),keys:'111222333',secret:'do-not-share'},stats={rules:2,series:3,variant:'classic',difficulty:'easy',solo:true,rounds:[{index:0,track:0,quota:3,qualified:true,place:1,proof}],ended:false,win:null}
 const item=row('turbo-private',{mode:'race',score:999999,correct:888,total:1,completed:false,final:false,win:true,saltoStats:stats,accuracy:false,revision:1})
 const a=await create('Pruebas Turbo',[item]);const recovered=(await get('state',{credential:a.credential})).rows[0]
 assert.equal(recovered.score,1880);assert.equal(recovered.correct,1);assert.equal(recovered.win,null);assert.equal(recovered.saltoStats.rounds[0].proof.finish,p.finish)
 assert.ok(!JSON.stringify(recovered).includes('111222333'));assert.ok(!JSON.stringify(recovered).includes('do-not-share'))
 const pub=await publicProfile(db,a.credential);assert.ok(!JSON.stringify(pub).includes('turbo-private'));assert.ok(!JSON.stringify(pub).includes('"proof"'))
 const bad={...item,id:'bad-race',saltoStats:{...stats,rounds:[{...stats.rounds[0],proof:{...proof,passes:9000}}]}}
 const updated=await get('sync',{credential:a.credential,body:{rows:[bad]}});assert.ok(updated.rows.every(x=>x.id!=='bad-race'))
})

test('Bowling v2 D1 profile derives points and badges from validated pins, never stores shot controls',async t=>{
 const {create,get,db}=setup(t),{modernBowlSettings,modernBowlLane,simulateModernBowl,settleModernBowlLane}=await import('../arcade/bowling-modern.mjs')
 const cfg=modernBowlSettings({bowlingVariant:'quick',bowlingCPU:0}),l=modernBowlLane(0,3,cfg);for(let i=0;i<5;i++)settleModernBowlLane(l,simulateModernBowl(l.standing,{x:8,angle:0,power:.85,spin:0},cfg),i+1,cfg)
 const stats={rules:2,format:'quick',oil:'house',ball:'medium',theme:'club',difficulty:'normal',solo:true,bumpers:false,ended:true,completed:true,win:null,records:l.records.map(r=>({...r,secret:'private-input',controls:{x:8}}))}
 const a=await create('Bowling QA',[row('bowl-private',{mode:'bowling',score:99999,correct:99,total:3,completed:true,final:true,win:true,bowlingStats:stats,accuracy:false})]);const rec=(await get('state',{credential:a.credential})).rows[0]
 assert.equal(rec.score,90);assert.equal(rec.bowlingStats.strikes,5);assert.equal(rec.win,null);assert.ok(!JSON.stringify(rec).includes('private-input'));assert.ok(!JSON.stringify(rec).includes('"controls"'))
 const pub=await publicProfile(db,a.credential);assert.ok(!JSON.stringify(pub).includes('bowl-private'));assert.ok(!JSON.stringify(pub).includes('"records"'))
 const invalid={...rec,id:'bad-bowl',bowlingStats:{...stats,records:stats.records.map((r,i)=>i?r:{...r,standing:1023})}}
 const b=await get('sync',{credential:a.credential,body:{rows:[invalid]}});assert.ok(b.rows.every(r=>r.id!=='bad-bowl'))
})

test('Zumba: sincroniza resultados validados, muestra Top 20 y respeta perfiles privados',async t=>{
 for(const memory of [false,true]){
  const {get,create,now}=setup(t,{memory})
  const dance=(id,points,hits)=>({id:'zumba:'+id,mode:'zumba',date:now-1000,kind:'solo',completed:true,score:points,total:39,correct:hits,streak:20,win:true,francoStats:{rules:1,mode:'carnaval',reason:'fin',hits,misses:39-hits,perfect:20,streak:20,points,challenges:3,water:3,banana:3,day:'2027-01-01'}})
  const first=await create('Bailarín uno',[dance('private-one',12000,34)])
  const second=await create('Bailarín dos',[dance('private-two',9000,29)])
  await create('Bailarín privado',[dance('private-three',16000,39)],{shareProgress:false})
  assert.equal(first.rows[0].francoStats.mode,'carnaval')
  const rank=await get('leaderboard?mode=zumba',{credential:first.credential})
  assert.deepEqual(rank.players.map(p=>p.name),[first.profile.name,second.profile.name])
  assert.equal(rank.players[0].score,12000)
  assert.equal(rank.mine.name,first.profile.name)
  assert.ok(!JSON.stringify(rank).includes('private-one'))
  const sync=await get('sync',{credential:first.credential,body:{rows:[dance('private-one',12000,34)],revision:first.revision}})
  assert.equal(sync.rows.length,1)
 }
})

test('Penales Copa: replay derives score, deduplicates, ranks and respects private profiles',async t=>{
 const {makePenaltyCup,currentPenalty,resolveShot,resolveSave}=await import('../arcade/penalty-cup-core.mjs')
 const {penaltyCupProgressRow}=await import('../arcade/penalty-cup-progress.mjs')
 for(const memory of [false,true]){
  const {create,get,now,db}=setup(t,{memory})
  function match(id,good){let g=makePenaltyCup('copa','normal',12);while(!g.finished){const r=currentPenalty(g);g=resolveShot(g,r.target,good?r.center:.01);g=resolveSave(g,r.striker,1000)}return penaltyCupProgressRow(g,'penales:'+id,now-1000)}
  const gold=match('private-gold',true),silver=match('private-silver',false)
  const a=await create('Arquero uno',[{...gold,score:999999,correct:200}])
  const b=await create('Arquero dos',[silver])
  await create('Arquero privado',[match('private-third',true)],{shareProgress:false})
  assert.equal(a.rows[0].score,1750);assert.equal(a.rows[0].correct,10)
  assert.equal(a.summary.bestGames[0].pkGoals,5);assert.equal(a.summary.bestGames[0].pkSaves,5)
  const rank=await get('leaderboard?mode=penales',{credential:a.credential})
  assert.deepEqual(rank.players.map(x=>x.name),[a.profile.name,b.profile.name]);assert.equal(rank.players[0].score,1750)
  assert.ok(!JSON.stringify(rank).includes('private-gold'));assert.ok(!JSON.stringify(rank).includes('"actions"'))
  const sync=await get('sync',{credential:a.credential,body:{rows:[gold,{...gold,id:'penales:bad-row',penaltyCupStats:{...gold.penaltyCupStats,actions:[]}}]}})
  assert.equal(sync.rows.length,1)
  const pub=await publicProfile(db,a.credential);assert.equal(pub.summary.bestGames[0].pkBestPerfect,5);assert.ok(!JSON.stringify(pub).includes('"actions"'))
 }
})

test('Pizzería Festival: exact replay score, public aggregates, privacy and deduplication',async t=>{
 const {makePizzaFestival,pizzaTicket,ingredientBits,toggleQuarter,submitPizza,removePizza,takeChange,deliverPizza}=await import('../arcade/pizza-festival-core.mjs')
 const {pizzaFestivalRow}=await import('../arcade/pizza-festival-progress.mjs')
 for(const memory of [false,true]){
  const {create,get,now,db}=setup(t,{memory})
  function match(id,good){let g=makePizzaFestival('festival','normal',12);while(!g.finished){const t=pizzaTicket(g);t.masks.forEach((m,q)=>ingredientBits(m).forEach(i=>{g=toggleQuarter(g,q,i)}));g=submitPizza(g);g=removePizza(g,good?t.center:0);g=takeChange(g,t.change);g=deliverPizza(g)}return pizzaFestivalRow(g,'pizza:'+id,now-1000)}
  const gold=match('private-gold',true),silver=match('private-silver',false)
  const a=await create('Chef uno',[{...gold,score:999999,correct:200}]);const b=await create('Chef dos',[silver]);await create('Chef privado',[match('private-third',true)],{shareProgress:false})
  assert.equal(a.rows[0].score,2600);assert.equal(a.rows[0].correct,5);assert.equal(a.summary.bestGames[0].pzOrders,5);assert.equal(a.summary.bestGames[0].pzPerfectOrders,5)
  const rank=await get('leaderboard?mode=pizza',{credential:a.credential});assert.deepEqual(rank.players.map(p=>p.name),[a.profile.name,b.profile.name]);assert.equal(rank.players[0].score,2600);assert.ok(!JSON.stringify(rank).includes('private-gold'))
  const sync=await get('sync',{credential:a.credential,body:{rows:[gold,{...gold,id:'pizza:invalid123',pizzaFestivalStats:{...gold.pizzaFestivalStats,orders:[]}}]}});assert.equal(sync.rows.length,1)
  const pub=await publicProfile(db,a.credential);assert.equal(pub.summary.bestGames[0].pzBestPerfect,5);assert.ok(!JSON.stringify(pub).includes('"orders"'))
 }
})

test('Jardín de margaritas: exact proof, private controls and public medals',async t=>{
 const {makeMeadow,meadowTask,startMemory,togglePetal,submitPetals,choosePollination,waterFlower,nextMeadow,expireMeadow,meadowDifficulties}=await import('../arcade/meadow-magic-core.mjs')
 const {meadowProgressRow}=await import('../arcade/meadow-magic-progress.mjs')
 for(const memory of [false,true]){
  const {create,get,now,db}=setup(t,{memory})
  function match(id,good){let g=makeMeadow('jardin','normal',12);while(!g.finished){const r=meadowTask(g);if(g.stage==='study')g=startMemory(g);if(!good)g=expireMeadow(g,meadowDifficulties.normal.time);else if(r.type==='petalos'){for(let i=0;i<r.target;i++)g=togglePetal(g,i);g=submitPetals(g,0)}else if(r.type==='polinizacion')g=choosePollination(g,r.target,0);else{for(const i of r.sequence)g=waterFlower(g,i,0)}g=nextMeadow(g)}return meadowProgressRow(g,'meadow:'+id,now-1000)}
  const gold=match('private-gold',true),silver=match('private-silver',false)
  const a=await create('Jardinero uno',[{...gold,score:999999}]);const b=await create('Jardinero dos',[silver]);await create('Jardinero privado',[match('private-third',true)],{shareProgress:false})
  assert.equal(a.rows[0].score,1080);assert.equal(a.rows[0].correct,6);assert.equal(a.summary.bestGames[0].mgHits,6)
  const rank=await get('leaderboard?mode=meadow',{credential:a.credential});assert.deepEqual(rank.players.map(x=>x.name),[a.profile.name,b.profile.name]);assert.equal(rank.players[0].score,1080)
  assert.ok(!JSON.stringify(rank).includes('private-gold'));assert.ok(!JSON.stringify(rank).includes('"proof"'))
  const sync=await get('sync',{credential:a.credential,body:{rows:[gold,{...gold,id:'meadow:invalid123',meadowMagicStats:{...gold.meadowMagicStats,rounds:[]}}]}})
  assert.equal(sync.rows.length,1);const pub=await publicProfile(db,a.credential);assert.equal(pub.summary.bestGames[0].mgBestPerfect,6);assert.ok(!JSON.stringify(pub).includes('"proof"'))
 }
})

test('Turno de noche: replay, score recalculation, leaderboard and privacy',async t=>{
 const {createNight,nightMove,tickNight,nightRowTicks,NIGHT_COUNTDOWN,nightObstacles}=await import('../arcade/night-delivery-core.mjs')
 const {nightProgressRow}=await import('../arcade/night-delivery-progress.mjs')
 for(const memory of [false,true]){
  const {create,get,now,db}=setup(t,{memory})
  function match(id,good){let g=tickNight(createNight({seed:41}),NIGHT_COUNTDOWN);while(!g.finished){const r=g.rows[g.index];g=nightMove(g,good?r.target:r.cells.findIndex(x=>nightObstacles.includes(x)));g=tickNight(g,nightRowTicks(g))}return nightProgressRow(g,'night:'+id,now-1000)}
  const gold=match('private-gold',true),silver=match('private-silver',false)
  const a=await create('Repartidor uno',[{...gold,score:999999}]),b=await create('Repartidor dos',[silver]);await create('Repartidor privado',[match('private-third',true)],{shareProgress:false})
  assert.equal(a.rows[0].score,gold.score);assert.equal(a.rows[0].correct,3);assert.equal(a.summary.bestGames[0].ndDeliveries,3)
  const rank=await get('leaderboard?mode=road',{credential:a.credential});assert.deepEqual(rank.players.map(p=>p.name),[a.profile.name,b.profile.name]);assert.equal(rank.players[0].score,gold.score)
  assert.ok(!JSON.stringify(rank).includes('private-gold'));assert.ok(!JSON.stringify(rank).includes('nightDeliveryStats'))
  const sync=await get('sync',{credential:a.credential,body:{rows:[gold,{...gold,id:'night:invalid123',nightDeliveryStats:{...gold.nightDeliveryStats,rows:[]}}]}})
  assert.equal(sync.rows.length,1);const pub=await publicProfile(db,a.credential);assert.equal(pub.summary.bestGames[0].ndPerfect,1);assert.ok(!JSON.stringify(pub).includes('nightDeliveryStats'))
 }
})

test('Aurora Austral: deterministic proof, rank and drawings remain private',async t=>{
 const {auroraTasks,auroraDailySeed,auroraProgressRow}=await import('../arcade/aurora-core.mjs')
 const day='2027-01-01',seed=auroraDailySeed(day)
 for(const memory of [false,true]){
  const {create,get,now,db}=setup(t,{memory})
  function match(id,good){const answers=auroraTasks(seed).map(task=>task.kind==='choice'?(good?task.answer:(task.answer+1)%3):task.points.map((_,i)=>good?i:task.points.length-1-i));return auroraProgressRow({rules:1,mode:'diario',day,seed,answers},'aurora:'+id,now-1000)}
  const gold=match('private-gold',true),silver=match('private-silver',false)
  const a=await create('Aurora Uno',[{...gold,score:999999,art:{private:'hidden-art'}}]),b=await create('Aurora Dos',[silver]);await create('Aurora privada',[match('private-third',true)],{shareProgress:false})
  assert.equal(a.rows[0].score,900);assert.equal(a.rows[0].correct,6);assert.equal(a.summary.bestGames[0].auPerfect,1)
  const rank=await get('leaderboard?mode=aurora',{credential:a.credential});assert.ok(rank.players.some(p=>p.name===a.profile.name));assert.equal(rank.players[0].name,a.profile.name);assert.equal(rank.players[0].score,900);assert.ok(!rank.players.some(p=>p.name==='Aurora privada'))
  const sync=await get('sync',{credential:a.credential,body:{rows:[gold,{...gold,id:'aurora:invalid123',auroraStats:{...gold.auroraStats,answers:[]}}]}});assert.equal(sync.rows.length,1)
  const pub=await publicProfile(db,a.credential);assert.equal(pub.summary.bestGames[0].auDaily,1);for(const v of [a.rows,rank,pub])assert.ok(!JSON.stringify(v).includes('hidden-art'));for(const v of [rank,pub])assert.ok(!JSON.stringify(v).includes('auroraStats'))
 }
})

test('El último tren: proof, daily canonical id, private leaderboard and medals',async t=>{
 const {trainTasks,trainDailySeed,trainDailyCase,trainProgressRow}=await import('../arcade/train-case-core.mjs')
 const day='2027-01-01',seed=trainDailySeed(day),caseId=trainDailyCase(day)
 for(const memory of [false,true]){
  const {create,get,now,db}=setup(t,{memory})
  const match=(id,good)=>trainProgressRow({rules:1,mode:'diario',day,seed,caseId,answers:trainTasks(caseId,seed).map(t=>({answer:good?t.correct:t.kind==='choice'?(t.correct+1)%3:t.correct.slice().reverse(),hint:false}))},'train:'+id,now-1000)
  const gold=match('private-gold',true),weak=match('private-weak',false)
  const a=await create('Inspector Uno',[{...gold,score:999999,notes:'hidden-text'}]);await create('Inspector Dos',[weak]);await create('Inspector Privado',[gold],{shareProgress:false})
  assert.equal(a.rows[0].score,800);assert.equal(a.summary.bestGames[0].tcPerfect,1)
  const rank=await get('leaderboard?mode=casefile',{credential:a.credential});assert.equal(rank.players[0].name,a.profile.name);assert.equal(rank.players[0].score,800);assert.ok(!rank.players.some(x=>x.name==='Inspector Privado'))
  const sync=await get('sync',{credential:a.credential,body:{rows:[weak,{...gold,id:'train:invalid123'},{...gold,trainCaseStats:{...gold.trainCaseStats,answers:[]}}]}});assert.equal(sync.rows.length,1);assert.equal(sync.rows[0].score,800)
  const pub=await publicProfile(db,a.credential);assert.equal(pub.summary.bestGames[0].tcDaily,1);assert.equal(pub.summary.bestGames[0].tcTimeline,1)
  for(const v of [a.rows,rank,pub])assert.ok(!JSON.stringify(v).includes('hidden-text'));for(const v of [rank,pub])assert.ok(!JSON.stringify(v).includes('trainCaseStats'))
 }
})

test('Central: replay proof, best daily record, private profile and six medals',async t=>{
 const {centralTasks,centralDailySeed,centralDailyMission,centralProgressRow}=await import('../arcade/central-routes-core.mjs')
 const day='2027-01-01',seed=centralDailySeed(day),mission=centralDailyMission(day)
 for(const memory of [false,true]){
  const {create,get,now,db}=setup(t,{memory})
  const match=(id,hint)=>centralProgressRow({rules:1,mode:'diario',day,seed,mission,answers:centralTasks(mission,seed).map(t=>({answer:t.solution||t.correct,hint}))},'central:'+id,now-1000)
  const gold=match('private-gold',false),weak=match('private-weak',true)
  const a=await create('Operador Uno',[{...gold,score:999999,notes:'hidden-text'}]);await create('Operador Dos',[weak]);await create('Operador Privado',[gold],{shareProgress:false})
  assert.equal(a.rows[0].score,800);assert.equal(a.summary.bestGames[0].crPerfect,1)
  const rank=await get('leaderboard?mode=central',{credential:a.credential});assert.equal(rank.players[0].name,a.profile.name);assert.equal(rank.players[0].score,800);assert.ok(!rank.players.some(x=>x.name==='Operador Privado'))
  const sync=await get('sync',{credential:a.credential,body:{rows:[{...weak,revision:999999},{...gold,id:'central:invalid123'},{...gold,centralRoutesStats:{...gold.centralRoutesStats,answers:[]}}]}});assert.equal(sync.rows.length,1);assert.equal(sync.rows[0].score,800)
  const pub=await publicProfile(db,a.credential);assert.equal(pub.summary.bestGames[0].crDaily,1);assert.equal(pub.summary.bestGames[0].crMapped,1)
  for(const v of [a.rows,rank,pub])assert.ok(!JSON.stringify(v).includes('hidden-text'));for(const v of [rank,pub])assert.ok(!JSON.stringify(v).includes('centralRoutesStats'))
 }
})

test('Oráculo: daily proof, ranking, privacy and replay do not depend on random reward',async t=>{
 const {oracleTasks,oracleDailySeed,oracleDailyLab,oracleProgressRow}=await import('../arcade/oracle-chance-core.mjs')
 const day='2027-01-01',seed=oracleDailySeed(day),lab=oracleDailyLab(day)
 for(const memory of [false,true]){
  const {create,get,now,db}=setup(t,{memory})
  const match=(id,hint)=>oracleProgressRow({rules:1,mode:'diario',day,seed,lab,answers:oracleTasks(lab,seed).map(t=>({answer:t.correct,hint}))},'oracle:'+id,now-1000)
  const gold=match('private-gold',false),weak=match('private-weak',true)
  const a=await create('Cosmo Uno',[{...gold,score:999999,notes:'hidden-text'}]);await create('Cosmo Dos',[weak]);await create('Cosmo Privado',[gold],{shareProgress:false})
  assert.equal(a.rows[0].score,800);assert.equal(a.summary.bestGames[0].ocPerfect,1)
  const rank=await get('leaderboard?mode=luck',{credential:a.credential});assert.equal(rank.players[0].name,a.profile.name);assert.equal(rank.players[0].score,800);assert.ok(!rank.players.some(x=>x.name==='Cosmo Privado'))
  const sync=await get('sync',{credential:a.credential,body:{rows:[{...weak,revision:999999},{...gold,id:'oracle:invalid123'},{...gold,oracleChanceStats:{...gold.oracleChanceStats,answers:[]}}]}});assert.equal(sync.rows.length,1);assert.equal(sync.rows[0].score,800)
  const pub=await publicProfile(db,a.credential);assert.equal(pub.summary.bestGames[0].ocDaily,1);assert.equal(pub.summary.bestGames[0].ocExperiments,1)
  for(const v of [a.rows,rank,pub])assert.ok(!JSON.stringify(v).includes('hidden-text'));for(const v of [rank,pub])assert.ok(!JSON.stringify(v).includes('oracleChanceStats'))
 }
})

test('Serpiente mini: deterministic replay, daily score, private profiles and separate ranking',async t=>{
 const {orchardDailySeed,orchardDailyMap,orchardCreate,orchardStep,orchardNeighbor,orchardOpposite,orchardTarget,orchardProgressRow}=await import('../arcade/snake-orchard-core.mjs')
 const day='2027-01-01',seed=orchardDailySeed(day),map=orchardDailyMap(day),conf={rules:1,mode:'diario',seed,map,difficulty:'normal',skin:0,day}
 function drive(s){const target=orchardTarget(s),goals=s.food.filter(f=>f.type===target).map(f=>f.cell),blocked=new Set([...s.walls,...s.body.slice(1,-1)]),q=[[s.body[0],-1]],seen=new Set([s.body[0],...blocked]);for(let at=0;at<q.length;at++){const [p,first]=q[at];if(goals.includes(p)&&first>=0)return first;for(let d=0;d<4;d++){if(first<0&&d===orchardOpposite(s.dir))continue;const n=orchardNeighbor(p,d);if(n>=0&&!seen.has(n)){seen.add(n);q.push([n,first<0?d:first])}}}return [0,1,2,3].find(d=>d!==orchardOpposite(s.dir)&&orchardNeighbor(s.body[0],d)>=0&&!blocked.has(orchardNeighbor(s.body[0],d)))??s.dir}
 function produce(bot,id,now){let s=orchardCreate(conf),steps='';while(!s.finished){const d=bot?drive(s):s.dir;orchardStep(s,d);steps+=d}return orchardProgressRow({...conf,steps},'orchard:'+id,now-1000)}
 for(const memory of [false,true]){
  const {create,get,now,db}=setup(t,{memory}),gold=produce(true,'garden-gold',now),weak=produce(false,'garden-weak',now);assert.ok(gold.score>weak.score)
  const a=await create('Huerto Uno',[{...gold,score:999999,notes:'hidden-text'}]);await create('Huerto Dos',[weak]);await create('Huerto Privado',[gold],{shareProgress:false});assert.equal(a.rows[0].score,gold.score)
  const rank=await get('leaderboard?mode=snake-mini',{credential:a.credential});assert.equal(rank.players[0].name,a.profile.name);assert.equal(rank.players[0].score,gold.score);assert.ok(!rank.players.some(x=>x.name==='Huerto Privado'))
  const sync=await get('sync',{credential:a.credential,body:{rows:[{...weak,revision:999999},{...gold,id:'orchard:invalid123'},{...gold,snakeOrchardStats:{...gold.snakeOrchardStats,steps:'3'}}]}});assert.equal(sync.rows.length,1);assert.equal(sync.rows[0].score,gold.score)
  const pub=await publicProfile(db,a.credential);assert.equal(pub.summary.bestGames[0].soFruits,gold.snakeOrchardStats.fruits);assert.equal(pub.summary.bestGames[0].mode,'snake-mini')
  for(const v of [a.rows,rank,pub])assert.ok(!JSON.stringify(v).includes('hidden-text'));for(const v of [rank,pub])assert.ok(!JSON.stringify(v).includes('snakeOrchardStats'))
 }
})
