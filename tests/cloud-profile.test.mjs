import test from 'node:test';
import assert from 'node:assert/strict';
import {createCloudProfile,mergeCloudRows} from '../arcade/cloud-profile.mjs';
import {readProgress,upsertProgress} from '../arcade/progress.mjs';
const store=()=>{const m=new Map();return {get:(k,v)=>m.has(k)?structuredClone(m.get(k)):v,set:(k,v)=>m.set(k,structuredClone(v)),remove:k=>m.delete(k)}};
const row=(id,total=1,extra={})=>({id,date:123,mode:'trivia',kind:'solo',total,score:total*100,correct:total,completed:false,win:null,...extra});
function mock(){
 let num=0;const accounts=new Map(),calls=[];
 const request=async(path,data,auth)=>{
  calls.push({path,data:structuredClone(data),auth});
  let account=accounts.get(auth),key=auth;
  if(path==='profile/create'){
   key='secret-'+(++num);account={profile:{id:'id-'+num,name:data.name,look:data.look,shareProgress:data.shareProgress!==false},rows:[],revision:1};accounts.set(key,account);
  }
  if(!account)throw Object.assign(Error('Clave inválida'),{status:401});
  if(data?.profile)account.profile={...account.profile,...data.profile};
  account.rows=mergeCloudRows(account.rows,data?.rows||[]);
  if(path==='profile/sync')account.revision++;
  return structuredClone({...account,summary:{source:'personal'},...(path==='profile/create'?{credential:key}:{})});
 };
 return {request,accounts,calls};
}
test('merge by id does not regress final results and preserves local private details',()=>{
 const got=mergeCloudRows([row('a',3,{completed:true,final:true,revision:9,detail:'privado'})],[row('a',2,{revision:3}),row('b')]);
 assert.equal(got.length,2);assert.equal(got.find(r=>r.id==='a').total,3);assert.equal(got.find(r=>r.id==='a').detail,'privado');
});
test('first setup is local and migrates legacy history, then syncs without exposing credential',async()=>{
 const db=store(),m=mock(),notices=[];db.set('gq3-profile',{name:'Ricardo',look:{character:'c1'}});
 db.set('gq3-history',[{date:123,mode:'trivia',score:400,correct:4,total:4}]);
 let online=false;const cloud=createCloudProfile({store:db,request:m.request,online:()=>online,onChange:s=>notices.push(s)});
 assert.equal(cloud.needsSetup,true);assert.equal(cloud.profile.name,'Ricardo');
 cloud.configure({name:'Ricardo',look:{character:'c2'},shareProgress:false});
 await cloud.sync();assert.equal(cloud.status,'offline');assert.equal(cloud.credential,'');
 assert.equal(readProgress(db).length,1);assert.equal(db.get('gq3-profile').look.character,'c2');
 online=true;await cloud.sync();assert.equal(cloud.status,'synced');assert.equal(cloud.credential,'secret-1');
 assert.equal(m.accounts.get('secret-1').rows.length,1);assert.equal(m.accounts.get('secret-1').profile.shareProgress,false);
 assert.deepEqual(cloud.roomFields(),{profileCredential:'secret-1'});assert(!JSON.stringify(notices).includes('secret-1'));
 upsertProgress(row('b',1,{detail:'private player name'}),db);
 await cloud.sync();assert.equal(m.accounts.get('secret-1').rows.length,2);assert.equal(m.accounts.get('secret-1').rows[0].detail,undefined);
 await cloud.sync();assert.equal(m.accounts.get('secret-1').rows.length,2);
});
test('restoring a different profile does not upload or merge another person’s local play history',async()=>{
 const a=store(),b=store(),m=mock();
 const old=createCloudProfile({store:a,request:m.request});old.configure({name:'A',look:{character:'c0'}});upsertProgress(row('old'),a);await old.sync();
 const fresh=createCloudProfile({store:b,request:m.request});fresh.configure({name:'B',look:{character:'c3'}});upsertProgress(row('new'),b);await fresh.sync();
 await assert.rejects(old.recover('wrong'),/Clave/);assert.equal(old.credential,'secret-1');assert.equal(readProgress(a)[0].id,'old');
 await old.recover(fresh.credential);assert.equal(old.profile.name,'B');assert.equal(old.credential,'secret-2');assert.deepEqual(readProgress(a).map(r=>r.id),['new']);
 assert.equal(a.get('gq-profile-device-backups')[0].rows[0].id,'old');
 await old.sync();assert.deepEqual(m.accounts.get('secret-2').rows.map(r=>r.id),['new']);
});
test('cloud reload pulls another device’s rows and uploads pending local offline rows',async()=>{
 const db=store(),m=mock(),cloud=createCloudProfile({store:db,request:m.request});cloud.configure({name:'A',look:{character:'c1'}});await cloud.sync();
 const key=cloud.credential;await m.request('profile/sync',{rows:[row('remote',3)]},key);
 const reload=createCloudProfile({store:db,request:m.request});upsertProgress(row('offline',2),db);await reload.sync();
 assert.deepEqual(readProgress(db).map(r=>r.id).sort(),['offline','remote']);
 assert.deepEqual(m.accounts.get(key).rows.map(r=>r.id).sort(),['offline','remote']);
});

test('profile sync client interoperates with authenticated server, private progress toggle, second device',async()=>{
 const {profileAPI,createMemoryProfileDB,publicProfile}=await import('../hosting/profiles.mjs');
 const backend=createMemoryProfileDB(),request=async(path,data,auth)=>{
  const result=await profileAPI(new Request('https://game.local/api/'+path,{method:data?'POST':'GET',headers:{...(data?{'Content-Type':'application/json'}:{}),...(auth?{Authorization:'Bearer '+auth}:{})},body:data?JSON.stringify(data):undefined}),backend);
  const json=await result.json();if(!result.ok)throw Object.assign(Error(json.error),{status:result.status});return json;
 };
 const a=store(),b=store(),first=createCloudProfile({store:a,request});
 first.configure({name:'Ricardo',look:{character:'c12'},shareProgress:true});upsertProgress(row('match-1',5,{completed:true,win:true,detail:'private name'}),a);await first.sync();
 assert.equal(first.status,'synced');assert.match(first.credential,/^gq1\./);
 let pub=await publicProfile(backend,first.credential);
 assert.equal(pub.summary.wins,1);assert.equal(pub.look.character,'c12');assert(!JSON.stringify(pub).includes(first.credential));assert(!JSON.stringify(pub).includes('private name'));
 first.configure({...first.profile,shareProgress:false});await first.sync();
 pub=await publicProfile(backend,first.credential);assert.equal(pub.summary,null);
 const second=createCloudProfile({store:b,request});await second.recover(first.credential);assert.equal(second.profile.name,'Ricardo');assert.equal(readProgress(b).length,1);assert.equal(second.profile.shareProgress,false);
});

test('offline name conflict preserves unsynced progress and permits a new name',async()=>{
 const db=store();let online=false,attempts=0;
 const service=mock(),request=async(path,data,auth)=>{
  if(path==='profile/create'){attempts++;if(data.name.toLowerCase()==='ocupado')throw Object.assign(Error('Ese nombre ya está ocupado'),{status:409,code:'NAME_TAKEN'});}
  return service.request(path,data,auth);
 };
 const cloud=createCloudProfile({store:db,request,online:()=>online});cloud.configure({name:'Ocupado'});
 upsertProgress(row('offline-1',4,{completed:true,win:true}),db);await cloud.sync();
 assert.equal(cloud.status,'offline');assert.equal(attempts,0);
 online=true;await cloud.sync();assert.equal(cloud.status,'name-conflict');assert.equal(cloud.credential,'');
 assert.equal(readProgress(db)[0].score,400);
 await cloud.sync();assert.equal(attempts,1,'do not hammer name conflict on reconnect');
 cloud.configure({name:'Disponible'});await cloud.sync();
 assert.equal(cloud.status,'synced');assert.equal(cloud.profile.name,'Disponible');
 assert.equal(service.accounts.get(cloud.credential).rows.length,1);assert.equal(service.accounts.get(cloud.credential).rows[0].score,400);
});
test('duplicate rename reverts to canonical name but syncs points without duplicate retries',async()=>{
 const db=store(),service=mock();
 const request=async(path,data,auth)=>{
  if(path==='profile/sync'&&data?.profile?.name==='Ocupado'){
   const canonical=await service.request(path,{rows:data.rows},auth);
   throw Object.assign(Error('Ese nombre ya está ocupado'),{status:409,code:'NAME_TAKEN',data:canonical});
  }
  return service.request(path,data,auth);
 };
 const cloud=createCloudProfile({store:db,request});cloud.configure({name:'Original'});await cloud.sync();
 upsertProgress(row('new-score',2),db);cloud.configure({...cloud.profile,name:'Ocupado'});await cloud.sync();
 assert.equal(cloud.status,'name-conflict');assert.equal(cloud.profile.name,'Original');assert.equal(service.accounts.get(cloud.credential).rows.length,1);
 upsertProgress(row('more-score',3),db);await cloud.sync();
 assert.equal(service.accounts.get(cloud.credential).rows.length,2);assert.equal(cloud.profile.name,'Original');
 cloud.configure({...cloud.profile,name:'Otro'});await cloud.sync();assert.equal(cloud.status,'synced');
});

test('password login never merges guest rows and events expose no secrets',async()=>{
 const db=store(),calls=[],events=[],uuid='a'.repeat(8)+'-aaaa-aaaa-aaaa-'+'a'.repeat(12),recovery='gq1.'+uuid+'.'+'a'.repeat(64),session='gqs1.'+uuid+'.'+'b'.repeat(64),replacement='gqs1.'+uuid+'.'+'c'.repeat(64);
 const salt='3'.repeat(64);
 const account={profile:{name:'Cuenta',look:{},shareProgress:true},rows:[row('remote')],summary:{source:'personal'},revision:1};
 const request=async(path,data,auth)=>{
  calls.push({path,data,auth});if(path.startsWith('profile/challenge?name='))return {clientSalt:salt,proofVersion:1};if(path==='profile/login')return {...account,credential:session};
  if(path==='profile/security')return {passwordEnabled:true,credentialType:'session',clientSalt:salt,proofVersion:1,...(data?{credential:replacement}:{})};
  if(path==='profile/state'||path==='profile/sync')return account;
  if(path==='profile/logout'||path==='profile/revoke')return {ok:true};
  throw Error('unexpected');
 }
 upsertProgress(row('guest'),db);const cloud=createCloudProfile({store:db,request,onCredentialChange:event=>events.push(event)});
 await cloud.login('Cuenta','una contraseña larga');
 assert.equal(cloud.credential,session);assert.equal(cloud.recoveryCredential,'');assert.deepEqual(readProgress(db).map(r=>r.id),['remote']);
 assert.equal(db.get('gq-profile-device-backups')[0].rows[0].id,'guest');
 await assert.rejects(cloud.recover(session),/no una clave/);
 const sec=await cloud.security();assert.equal(sec.passwordEnabled,true);
 const sec2=await cloud.security({password:'otra contraseña muy larga',currentPassword:'una contraseña larga'});
 assert.equal(sec2.credential,undefined);assert.equal(cloud.credential,replacement);
 await cloud.logout();
 assert.equal(cloud.credential,'');assert.equal(cloud.configured,false);assert.deepEqual(readProgress(db),[]);
 assert.deepEqual(events.map(e=>e.reason),['login','revoke','logout']);
 assert(!JSON.stringify(events).includes(session));assert(!JSON.stringify(events).includes(replacement));
 assert(!JSON.stringify(db.get('gq-profile-cloud-v1')).includes('contraseña'));
 assert(calls.some(c=>c.path==='profile/logout'&&c.auth===replacement));
 const loginRequest=calls.find(c=>c.path==='profile/login'),change=calls.find(c=>c.path==='profile/security'&&c.data);
 assert.deepEqual(Object.keys(loginRequest.data).sort(),['name','proof']);assert.match(loginRequest.data.proof,/^[a-f0-9]{64}$/);
 assert.deepEqual(Object.keys(change.data).sort(),['clientSalt','currentProof','proof']);assert.equal(change.data.currentProof,loginRequest.data.proof);assert.match(change.data.proof,/^[a-f0-9]{64}$/);assert.notEqual(change.data.clientSalt,salt);assert(!JSON.stringify(calls).includes('contraseña'));
 // Recover from a private gq1 code; rotating password sessions keeps the recovery credential.
 await cloud.recover(recovery);assert.equal(cloud.recoveryCredential,recovery);
 await cloud.logout({revoke:true});assert.equal(cloud.credential,recovery);
});

test('two-stage password proof interoperates with real profile API including rotation and revocation',async()=>{
 const {profileAPI,createMemoryProfileDB}=await import('../hosting/profiles.mjs');
 const backend=createMemoryProfileDB(),captured=[];
 const request=async(path,data,auth)=>{
  captured.push({path,data});
  const response=await profileAPI(new Request('https://game.local/api/'+path,{method:data?'POST':'GET',headers:{...(data?{'Content-Type':'application/json'}:{}),...(auth?{Authorization:'Bearer '+auth}:{})},body:data?JSON.stringify(data):undefined}),backend);
  const json=await response.json();if(!response.ok)throw Object.assign(Error(json.error),{status:response.status});return json;
 };
 const first=createCloudProfile({store:store(),request});
 first.configure({name:'Prueba de acceso'});await first.sync();
 const original='Una montaña de nubes y flores',next='Ocho estrellas y un buen paseo';
 assert.equal((await first.security()).passwordEnabled,false);
 assert.equal((await first.security({password:original})).passwordEnabled,true);
 const second=createCloudProfile({store:store(),request});
 await second.login(first.profile.name,original);const oldSession=second.credential;
 assert.match(oldSession,/^gqs1\./);assert.equal(second.recoveryCredential,'');
 await second.security({password:next,currentPassword:original});
 assert.notEqual(second.credential,oldSession);assert.match(second.credential,/^gqs1\./);
 await assert.rejects(request('profile/state',undefined,oldSession),e=>e.status===401);
 await second.logout({revoke:true,currentPassword:next});assert.equal(second.credential,'');
 const third=createCloudProfile({store:store(),request});
 await third.login(first.profile.name,next);assert.match(third.credential,/^gqs1\./);
 await third.logout();
 assert.match(first.recoveryCredential,/^gq1\./);
 assert(!JSON.stringify(captured).includes(original));assert(!JSON.stringify(captured).includes(next));
});
test('floor structured records sync and restore without names or arbitrary details',async()=>{
 const db=store(),m=mock(),profile=createCloudProfile({store:db,request:m.request});
 profile.configure({name:'Piso QA',look:{character:'c3'}});
 const stats={map:'lava',survivalMs:24500,tiles:67,jumps:5,landings:4,forfeit:false,privateName:'Do not sync'};
 upsertProgress(row('floor-a',1,{mode:'floor',score:400,completed:true,final:true,revision:10,detail:'private note',floorStats:stats}),db);
 await profile.sync();const cloud=m.accounts.get('secret-1').rows[0];
 assert.deepEqual(cloud.floorStats,{map:'lava',survivalMs:24500,tiles:67,jumps:5,landings:4,forfeit:false});
 assert.equal(cloud.detail,undefined);assert.equal(cloud.floorStats.privateName,undefined);
 const local={...cloud};delete local.floorStats;assert.deepEqual(mergeCloudRows([local],[cloud])[0].floorStats,cloud.floorStats);
});

test('final interrupted vote syncs private aggregate without nominees or a completion badge',async()=>{
 const local=store(),remote=store(),m=mock(),a=createCloudProfile({store:local,request:m.request});
 a.configure({name:'Grupo QA'});
 const data=row('vote-interrupted',2,{mode:'vote',kind:'online',final:true,correct:1,score:10,completed:false,voteStats:{rules:3,pack:'chile',rounds:2,voted:1,forfeit:true,ballots:['private']},detail:'private target'});
 upsertProgress(data,local);await a.sync();
 const saved=m.accounts.get(a.credential).rows[0];assert.deepEqual(saved.voteStats,{rules:3,pack:'chile',rounds:2,voted:1,forfeit:true});assert.equal(saved.detail,undefined);assert.equal(saved.completed,false);
 const b=createCloudProfile({store:remote,request:m.request});await b.recover(a.credential);
 const retrieved=readProgress(remote)[0];assert.deepEqual(retrieved.voteStats,saved.voteStats);assert.equal(retrieved.completed,false);
});

test('interrupted snake duel syncs structured progress without opponent identity and without completion',async()=>{
 const local=store(),remote=store(),m=mock(),a=createCloudProfile({store:local,request:m.request});a.configure({name:'Serpiente QA'});
 const data=row('snake-partial',1,{mode:'snake-online',kind:'online',final:true,completed:false,correct:2,score:20,serpentStats:{rules:2,theme:'ruins',speed:'turbo',food:2,gold:0,lives:3,length:6,steps:12,walls:0,forfeit:true,opponent:'private player'},detail:'private name'});
 upsertProgress(data,local);await a.sync();
 const saved=m.accounts.get(a.credential).rows[0];assert.equal(saved.serpentStats.forfeit,true);assert.equal(saved.serpentStats.food,2);assert.equal(saved.completed,false);assert.equal(saved.serpentStats.opponent,undefined);assert.equal(saved.detail,undefined);
 const b=createCloudProfile({store:remote,request:m.request});await b.recover(a.credential);assert.deepEqual(readProgress(remote)[0].serpentStats,saved.serpentStats);
});

test('cross partial result cloud sync keeps safe aggregate but not coordinates or completion',async()=>{
 const db=store(),other=store(),m=mock(),a=createCloudProfile({store:db,request:m.request});a.configure({name:'Cruce QA'});
 const data=row('cross-partial',1,{mode:'cross',kind:'online',final:true,completed:false,score:112,correct:1,crossStats:{rules:3,route:'festival',pace:'turbo',best:1,misses:1,safe:1,road:1,river:0,near:1,checkpoint:0,clean:1,finishMs:null,forfeit:true,coordinates:'private'},detail:'private names'});
 upsertProgress(data,db);await a.sync();const saved=m.accounts.get(a.credential).rows[0];assert.equal(saved.crossStats.forfeit,true);assert.equal(saved.crossStats.coordinates,undefined);assert.equal(saved.detail,undefined);assert.equal(saved.completed,false);
 const b=createCloudProfile({store:other,request:m.request});await b.recover(a.credential);assert.deepEqual(readProgress(other)[0].crossStats,saved.crossStats);
});

test('hockey match stats sync and restore without raw coordinates or rival identity',async()=>{
 const db=store(),other=store(),m=mock(),a=createCloudProfile({store:db,request:m.request});a.configure({name:'Hockey QA'});
 const data=row('hockey-q',2,{mode:'hockey',kind:'shared',final:true,completed:true,score:350,win:true,hockeyStats:{rules:2,participated:true,arena:'wood',skill:'normal',mode:'quick',solo:false,goals:2,conceded:1,shots:8,saves:3,hits:10,bankGoals:1,longestRally:4,maxSpeed:215,seconds:60,opponent:'Private',coordinates:[1,2]},detail:'private name'});
 upsertProgress(data,db);await a.sync();const saved=m.accounts.get(a.credential).rows[0];assert.equal(saved.hockeyStats.score,350);assert.equal(saved.hockeyStats.win,true);assert.equal(saved.hockeyStats.opponent,undefined);assert.equal(saved.hockeyStats.coordinates,undefined);assert.equal(saved.detail,undefined);
 const b=createCloudProfile({store:other,request:m.request});await b.recover(a.credential);assert.deepEqual(readProgress(other)[0].hockeyStats,saved.hockeyStats);
});

test('Fórmula time trial synchronizes through real profile API and restores without a false victory',async()=>{
 const {profileAPI,createMemoryProfileDB,publicProfile,mergeProfileRows}=await import('../hosting/profiles.mjs');
 const backend=createMemoryProfileDB(),request=async(path,data,auth)=>{
  const result=await profileAPI(new Request('https://game.local/api/'+path,{method:data?'POST':'GET',headers:{...(data?{'Content-Type':'application/json'}:{}),...(auth?{Authorization:'Bearer '+auth}:{})},body:data?JSON.stringify(data):undefined}),backend);
  const json=await result.json();if(!result.ok)throw Object.assign(Error(json.error),{status:result.status});return json;
 };
 const a=store(),b=store(),first=createCloudProfile({store:a,request});
 first.configure({name:'Fórmula QA',look:{character:'c12'},shareProgress:true});
 const modern=row('race-gp',1,{mode:'formula',final:true,completed:true,score:999,win:true,formulaStats:{rules:2,participated:true,mode:'time',difficulty:'normal',track:3,cup:false,laps:1,timeMs:23000,bestLapMs:23000,position:1,cleanLaps:1,collisions:0,offMs:0,peakKmh:310,boostMs:1000,overtakes:0,opponents:0,sectors:[7000,8000,8000],coordinates:[1,2]},detail:'private diagnostic'});
 const legacy=row('race-gp',5,{mode:'formula',completed:true,final:true,score:999999,win:true});
 upsertProgress(modern,a);await first.sync();
 const second=createCloudProfile({store:b,request});await second.recover(first.credential);
 const recovered=readProgress(b)[0];assert.equal(recovered.win,null);assert.equal(recovered.total,1);assert.equal(recovered.score,994);assert.equal(recovered.formulaStats.coordinates,undefined);assert.equal(recovered.detail,undefined);
 for(const r of [mergeProfileRows([legacy],[modern])[0],mergeProfileRows([modern],[legacy])[0],mergeCloudRows([legacy],[modern])[0],mergeCloudRows([modern],[legacy])[0]]){assert.equal(r.win,null);assert.equal(r.score,994);assert.equal(r.total,1)}
 let pub=await publicProfile(backend,first.credential);assert.equal(pub.summary.wins,0);assert.equal(pub.summary.bestGames[0].formulaTrackCount,1);assert.equal(pub.summary.bestGames[0].formulaTracks,undefined);
 first.configure({...first.profile,shareProgress:false});await first.sync();pub=await publicProfile(backend,first.credential);assert.equal(pub.summary,null);
 await second.recover(first.credential);assert.deepEqual(readProgress(b)[0].formulaStats,recovered.formulaStats);
});

test('Serpiente retro structured result syncs to a real profile and restores without false victory',async()=>{
 const {profileAPI,createMemoryProfileDB,publicProfile,mergeProfileRows}=await import('../hosting/profiles.mjs');
 const backend=createMemoryProfileDB(),request=async(path,data,auth)=>{
  const result=await profileAPI(new Request('https://game.local/api/'+path,{method:data?'POST':'GET',headers:{...(data?{'Content-Type':'application/json'}:{}),...(auth?{Authorization:'Bearer '+auth}:{})},body:data?JSON.stringify(data):undefined}),backend);
  const json=await result.json();if(!result.ok)throw Object.assign(Error(json.error),{status:result.status});return json;
 };
 const a=store(),b=store(),first=createCloudProfile({store:a,request});first.configure({name:'Retro QA',look:{character:'c6'},shareProgress:true});
 const modern=row('retro-id',5,{mode:'snake',kind:'solo',completed:true,final:true,win:true,score:999999,snakeRetroStats:{rules:2,mode:'wrap',difficulty:'normal',points:75,bonusPoints:5,eaten:5,gold:1,stars:0,ice:0,bestCombo:3,steps:60,turns:15,wallsAdded:0,length:9,wraps:3,won:false,reason:'body',participated:true,coordinates:[1,2]},detail:'secret notes'});
 const legacy=row('retro-id',50,{mode:'snake',completed:true,final:true,win:true,score:999999});
 upsertProgress(modern,a);await first.sync();
 const second=createCloudProfile({store:b,request});await second.recover(first.credential);
 const recovered=readProgress(b)[0];const {retroPersonalBest}=await import('../arcade/snake-retro-progress.mjs');assert.equal(retroPersonalBest(readProgress(b),'wrap','normal'),75);assert.equal(retroPersonalBest(readProgress(b),'wrap','easy'),0);assert.match(first.accountId,/^[a-f0-9-]{36}$/i);assert.equal(second.accountId,first.accountId);assert.equal(recovered.win,null);assert.equal(recovered.score,75);assert.equal(recovered.total,5);assert.equal(recovered.snakeRetroStats.coordinates,undefined);assert.equal(recovered.detail,undefined);
 for(const value of [mergeProfileRows([legacy],[modern])[0],mergeProfileRows([modern],[legacy])[0],mergeCloudRows([legacy],[modern])[0],mergeCloudRows([modern],[legacy])[0]]){assert.equal(value.score,75);assert.equal(value.win,null);assert.equal(value.total,5)}
 let pub=await publicProfile(backend,first.credential);assert.equal(pub.summary.wins,0);assert.equal(pub.summary.bestGames[0].retroModeCount,1);assert.equal(pub.summary.bestGames[0].retroModes,undefined);
 first.configure({...first.profile,shareProgress:false});await first.sync();pub=await publicProfile(backend,first.credential);assert.equal(pub.summary,null);
});

test('Teclado Ciego v2 cloud merge keeps validated final metrics over old incomplete or inflated counters',()=>{
 const times=[1000,2000,3000,4000,5000],points=times.reduce((n,t)=>n+500+Math.max(0,500-Math.floor(t/60)),0);
 const blindStats={rules:2,difficulty:'hard',variant:'rounds',correct:5,mistakes:0,chars:65,activeMs:15000,times,points,win:null,completed:true,prompt:'private raw prompt'};
 const modern={id:'blind-modern',mode:'blind',kind:'online',date:1799999999000,completed:true,final:true,revision:9,score:points,total:5,correct:5,streak:5,win:null,accuracy:false,blindStats};
 const legacy={...modern,score:999999,win:true,revision:10,total:99};delete legacy.blindStats;
 for(const r of [mergeCloudRows([modern],[legacy])[0],mergeCloudRows([legacy],[modern])[0]]){assert.equal(r.score,points);assert.equal(r.total,5);assert.equal(r.win,null);assert.equal(r.blindStats.wpm,52);assert.equal(r.blindStats.prompt,undefined);assert.equal(r.completed,true)}
});

test('Fútbol remaster cloud merge uses normalized final match over stale counters',()=>{
 const stats={rules:2,pitch:'night',difficulty:'normal',size:2,duration:90,team:1,scoreline:[1,2],goals:1,assists:1,shots:3,passes:5,passesCompleted:3,tackles:2,saves:1,playMs:85000,possessionMs:20000,sprintMs:15000,distance:220.01,win:true,points:600,completed:true};
 const modern={id:'fb-modern',mode:'football',kind:'online',date:1799999999000,completed:true,final:true,revision:1000009,score:600,total:1,correct:1,streak:0,win:true,accuracy:false,footballStats:stats};
 const stale={...modern,score:99999,win:false,revision:1000010,total:99};delete stale.footballStats;
 for(const v of [mergeCloudRows([modern],[stale])[0],mergeCloudRows([stale],[modern])[0]]){assert.equal(v.score,600);assert.equal(v.total,1);assert.equal(v.win,true);assert.equal(v.footballStats.distance,220)}
});
