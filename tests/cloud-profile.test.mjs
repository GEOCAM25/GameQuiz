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
