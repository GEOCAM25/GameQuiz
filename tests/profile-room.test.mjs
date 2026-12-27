import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGameServer} from '../server.mjs'
test('Node: perfil creado, identidad y resumen verificado al entrar, sin exponer clave privada',async t=>{
 const game=createGameServer();await new Promise(resolve=>game.server.listen(0,'127.0.0.1',resolve));t.after(()=>game.close())
 const root='http://127.0.0.1:'+game.server.address().port+'/api/'
 async function api(path,body,credential){const r=await fetch(root+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(credential?{Authorization:'Bearer '+credential}:{})},body:body&&JSON.stringify(body)});const data=await r.json();return {status:r.status,data}}
 const creation=await api('profile/create',{name:'Paco',look:{character:'c32'},rows:[{id:'b1',mode:'bowling',completed:true,score:120,total:3,win:true}]})
 assert.equal(creation.status,201);const account=creation.data
 const reserved=await api('create',{name:' PÁCO '});assert.equal(reserved.status,409);assert.equal(reserved.data.code,'NAME_TAKEN')
 assert.equal((await api('create',{name:'Invitado',profileCredential:''})).status,401)
 assert.equal((await api('create',{name:'Invitado',profileCredential:null})).status,401)
 
 const r=await api('create',{name:'Falso',look:{character:'c1'},profileCredential:account.credential})
 assert.equal(r.status,201);assert.equal(r.data.state.players[0].name,'Paco');assert.equal(r.data.state.players[0].look.character,'c32')
 const code=r.data.state.code,forged=await api('join',{code,name:'PACO'});assert.equal(forged.status,409);assert.equal(forged.data.code,'NAME_TAKEN')
 assert.equal((await api('join',{code,name:'Invitado',profileCredential:'invalid'})).status,401)
 assert.equal((await api('join',{code,name:'Invitado'})).status,200)
 
 assert.equal(r.data.state.players[0].profileSummary.played,1);assert.ok(!JSON.stringify(r.data.state).includes(account.credential))
 assert.equal((await api('profile/state',undefined,account.credential)).data.rows.length,1)
 const saved=await api('profile/sync',{rows:[],profile:{name:'Paco',look:{character:'c32'},shareProgress:false},revision:account.revision},account.credential);assert.equal(saved.status,200)
 const change=await api('action',{type:'profileRefresh',profileCredential:account.credential},r.data.token);assert.equal(change.status,200);assert.equal(change.data.state.players[0].profileSummary,null)
})
