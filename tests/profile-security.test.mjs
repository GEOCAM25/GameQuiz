import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {pbkdf2Sync,randomBytes} from 'node:crypto'
import {profileAPI,authenticatedProfileId,publicProfile,createSQLiteProfileDB,createMemoryProfileDB} from '../hosting/profiles.mjs'
const password='tigre nube camino violeta',replacement='río sol camina bosque azul'
const proofFor=(text,salt)=>pbkdf2Sync(text.normalize('NFC'),Buffer.concat([Buffer.from('GameQuiz password proof v1\0','utf8'),Buffer.from(salt,'hex')]),600000,32,'sha256').toString('hex')
const proofSet=text=>{const clientSalt=randomBytes(32).toString('hex');return {clientSalt,proof:proofFor(text,clientSalt)}}
let fixture=0
function fixtureSetup(t,memory=false){
 const sql=memory?null:new DatabaseSync(':memory:');if(sql)t.after(()=>sql.close())
 let db=memory?createMemoryProfileDB():createSQLiteProfileDB(sql),now=1810000000000,ip='198.51.100.'+(++fixture),clock=()=>now
 const send=async(route,body,credential,expected=200,newIP=ip)=>{const request=new Request('https://game.local/api/profile/'+route,{method:body===undefined?'GET':'POST',headers:{'CF-Connecting-IP':newIP,...(body===undefined?{}:{'content-type':'application/json'}),...(credential?{Authorization:'Bearer '+credential}:{})},body:body===undefined?undefined:JSON.stringify(body)});const r=await profileAPI(request,db,clock);assert.equal(r.status,expected,await r.clone().text());assert.equal(r.headers.get('Cache-Control'),'no-store');return r.json()}
 const challenge=name=>send('challenge?name='+encodeURIComponent(name))
 const login=async(name,text,expected=200)=>{const c=await challenge(name);assert.equal(c.proofVersion,1);return send('login',{name,proof:proofFor(text,c.clientSalt)},null,expected)}
 return {send,challenge,login,clock,sql,db,advance:ms=>now+=ms,reset:()=>{if(sql)db=createSQLiteProfileDB(sql)},create:name=>send('create',{name},null,201)}
}
test('two-stage setup/login, independent server salt and 100k verifier; persistent sessions',async t=>{
 const x=fixtureSetup(t),a=await x.create('Ricárdo');assert.equal((await x.send('security',undefined,a.credential)).passwordEnabled,false)
 await x.send('security',{password:'raw password forbidden'},a.credential,400)
 await x.send('security',{proof:'short',clientSalt:'short'},a.credential,400)
 const setup=proofSet(password);await x.send('security',setup,a.credential)
 const v=x.sql.prepare('SELECT * FROM game_profile_security').get()
 assert.equal(v.iterations,100000);assert.match(v.salt,/^[0-9a-f]{64}$/);assert.equal(v.client_salt,setup.clientSalt);assert.notEqual(v.salt,v.client_salt)
 assert.equal(v.password_hash,pbkdf2Sync(Buffer.from(setup.proof,'hex'),Buffer.from(v.salt,'hex'),100000,32,'sha256').toString('hex'))
 const unknown=await x.login('nobody',password,401),invalid=await x.login('RícArdo','wrong password phrase',401)
 assert.deepEqual(unknown,invalid)
 const login=await x.login(' RICARDO ',password);assert.match(login.credential,/^gqs1\.[a-f0-9-]{36}\.[a-f0-9]{64}$/)
 assert.equal(login.profile.id,a.profile.id);assert.equal(login.sessionExpiresAt,x.clock()+90*86400000)
 x.reset();assert.equal((await x.send('state',undefined,login.credential)).profile.name,'Ricárdo')
 assert.equal(await authenticatedProfileId(x.db,login.credential,x.clock),a.profile.id)
 const pub=await publicProfile(x.db,login.credential,x.clock)
 for(const value of [password,setup.proof,login.credential,a.credential,v.password_hash,v.salt,setup.clientSalt]){assert.ok(!JSON.stringify(pub).includes(value));assert.ok(!JSON.stringify(login.profile).includes(value))}
 const persisted=JSON.stringify(x.sql.prepare('SELECT * FROM game_profile_sessions').all());assert.ok(!persisted.includes(login.credential.split('.').at(-1)));assert.ok(!JSON.stringify(v).includes(password));assert.ok(!JSON.stringify(v).includes(setup.proof))
 assert.equal((await x.send('security',undefined,login.credential)).credentialType,'session')
 assert.equal((await x.send('security',undefined,login.credential)).clientSalt,setup.clientSalt)
})
test('challenge returns stable indistinguishable salt for missing or unset profiles; normalized names',async t=>{
 const x=fixtureSetup(t),a=await x.create('Ána')
 const c1=await x.challenge(' ana '),c2=await x.challenge('Ana'),d1=await x.challenge('missing'),d2=await x.challenge('MISSING')
 assert.deepEqual(c1,c2);assert.deepEqual(d1,d2);assert.notEqual(c1.clientSalt,d1.clientSalt);assert.match(c1.clientSalt,/^[a-f0-9]{64}$/)
 assert.deepEqual(Object.keys(c1).sort(),['clientSalt','proofVersion']);assert.deepEqual(Object.keys(d1),Object.keys(c1))
 assert.notEqual(c1.clientSalt,x.sql.prepare('SELECT secret FROM game_profile_challenge_key').get().secret)
 x.reset();assert.deepEqual(await x.challenge('missing'),d1)
 const setup=proofSet(password);await x.send('security',setup,a.credential);assert.deepEqual(await x.challenge('Ána'),{clientSalt:setup.clientSalt,proofVersion:1})
})
test('session logout, change, revoke and expiration; recovery unaffected',async t=>{
 const x=fixtureSetup(t),a=await x.create('Ana'),setup=proofSet(password);await x.send('security',setup,a.credential)
 const b=await x.login('Ana',password),c=await x.login('Ana',password)
 await x.send('logout',{},b.credential);await x.send('state',undefined,b.credential,401);await x.send('state',undefined,c.credential)
 const newSetup=proofSet(replacement);await x.send('security',{...newSetup,currentProof:'0'.repeat(64)},c.credential,401)
 const next=await x.send('security',{...newSetup,currentProof:setup.proof},c.credential);assert.ok(next.credential);assert.equal(next.clientSalt,newSetup.clientSalt)
 await x.send('state',undefined,c.credential,401);await x.send('state',undefined,next.credential)
 await x.login('Ana',password,401)
 const newSession=await x.login('Ana',replacement)
 await x.send('revoke',{},a.credential);await x.send('state',undefined,newSession.credential,401);await x.send('state',undefined,next.credential,401)
 const fresh=await x.login('Ana',replacement)
 x.advance(90*86400000);await x.send('state',undefined,fresh.credential,401);await x.send('state',undefined,a.credential)
})
test('D1 durable per-name/IP rate and challenge limit, fixed window, independent account',async t=>{
 const x=fixtureSetup(t),a=await x.create('Beto'),b=await x.create('Cata'),sa=proofSet(password),sb=proofSet(password)
 await Promise.all([x.send('security',sa,a.credential),x.send('security',sb,b.credential)])
 await Promise.all(Array.from({length:6},()=>x.send('login',{name:'Beto',proof:'0'.repeat(64)},null,401)))
 x.reset();await x.send('login',{name:'Beto',proof:sa.proof},null,429)
 const good=await x.send('login',{name:'Cata',proof:sb.proof});assert.equal(good.profile.id,b.profile.id)
 assert.equal((await x.send('state',undefined,a.credential)).profile.id,a.profile.id)
 for(let i=0;i<20;i++)await x.challenge('absent')
 await x.send('challenge?name=absent',undefined,null,429)
 x.advance(15*60000+1);const result=await x.send('login',{name:'Beto',proof:sa.proof});assert.equal(result.profile.id,a.profile.id)
 assert.match((await x.challenge('absent')).clientSalt,/^[a-f0-9]{64}$/)
})
test('memory adapter supports proof and session; D1 migration applies and preserves profiles',async t=>{
 const x=fixtureSetup(t,true),a=await x.create('Memoria'),setup=proofSet(password);await x.send('security',setup,a.credential);const log=await x.login('Memoria',password);assert.equal(await authenticatedProfileId(x.db,log.credential,x.clock),a.profile.id)
 const sql=new DatabaseSync(':memory:');t.after(()=>sql.close())
 for(const f of ['0001_game_profiles','0002_profile_names','0005_profile_security'])sql.exec(readFileSync('drizzle/'+f+'.sql','utf8'))
 assert.ok(sql.prepare("SELECT name FROM sqlite_master WHERE name='game_profile_sessions'").get())
})
