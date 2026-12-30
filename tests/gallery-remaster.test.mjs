import test from 'node:test';import assert from 'node:assert/strict'
import {startGallery,tickGallery,galleryAction,galleryLeft,galleryPublic,models,validArt,LIMIT} from '../arcade/art-game.mjs'
import {GALLERY_RULES,GALLERY_PICK_MS,galleryHasInk,galleryWireValid,galleryVoteValid,galleryShuffle,galleryRank} from '../arcade/gallery-rules.mjs'
const ink=['020000ffff'],erase=['820000ffff'];
const make=(count=3,code='QA')=>{const room={code,hostId:'p0',players:Array.from({length:count},(_,i)=>({id:'p'+i,name:'Artista '+i,connected:true})),settings:{mode:'galeria'}};startGallery(room,100);return room};
const send=(r,id,kind,payload={},now=150)=>galleryAction(r,r.players.find(p=>p.id===id)||{id}, {kind,roundId:r.rounds[0].id,...payload},now);
const pick=(r,seconds=90)=>send(r,r.hostId,'pick',{model:2,seconds});
const draw=(r,id,lines=ink,now=200)=>send(r,id,'draw',{lines},now)
const ballot=(r,id,n=4)=>r.gallery.order.map(o=>o===id?0:n)
const vote=(r,id,n=4,now=300)=>send(r,id,'vote',{notes:ballot(r,id,n)},now)
test('coverage validator rejects fully erased canvases and malformed vectors, restores visible dots and preserves 8-bit limits',()=>{
 assert.ok(galleryHasInk(ink));assert.equal(galleryHasInk([...ink,...erase]),false);assert.ok(galleryHasInk([...ink,...erase,'00aabb']));assert.ok(galleryHasInk(['00ffff']));assert.ok(galleryHasInk(['000000']));
 for(const v of [null,{},[1n],['bad'],['901111'],['00'+'ffff'.repeat(3400)],['801111']]){assert.doesNotThrow(()=>galleryWireValid(v));assert.equal(galleryWireValid(v),false)}
 assert.ok(validArt(['00'+'1111'.repeat(3280)]));assert.ok(JSON.stringify(['00'+'1111'.repeat(3280)]).length<=LIMIT)
})
test('host pick has a timeout with random valid model, local turns remain untimed',()=>{
 const r=make();assert.equal(r.gallery.rules,GALLERY_RULES);assert.equal(r.deadline,100+GALLERY_PICK_MS);assert.throws(()=>send(r,'p1','pick',{model:1}));tickGallery(r,r.deadline);assert.equal(r.phase,'art-draw');assert.ok(models[r.gallery.model]);assert.equal(r.gallery.drawSeconds,180);
 const local=make(2,'SOLO');assert.equal(local.deadline,0);tickGallery(local,1000000);assert.equal(local.phase,'art-pick');send(local,'p0','pick',{random:true,seconds:300},1000001);assert.equal(local.deadline,0);assert.ok(models[local.gallery.model])
})
test('private drafts and votes do not leak and only submitted artists may vote after deadline',()=>{
 const r=make(3);pick(r);draw(r,'p0');draw(r,'p1');const before=galleryPublic(r,'p2');assert.equal(before.sent,2);assert.deepEqual(before.art,[]);assert.equal(before.own,-1);assert.equal(before.rank.length,0);assert.equal(before.voted,false);
 tickGallery(r,r.deadline);assert.equal(r.phase,'art-vote');const spectator=galleryPublic(r,'p2');assert.equal(spectator.eligible,false);assert.equal(spectator.art.length,2);assert.equal(spectator.own,-1);assert.equal(spectator.rank.length,0);
 assert.throws(()=>vote(r,'p2',5,r.gallery.voteAt+1),/artistas/);
 const at=r.gallery.voteAt+2;vote(r,'p0',4,at);assert.equal(r.phase,'art-vote');const second=galleryPublic(r,'p1');assert.equal(second.ballots,1);assert.equal(second.voted,false);assert.equal(second.rank.length,0);assert.equal(second.votes,undefined);
 vote(r,'p1',5,at+1);assert.equal(r.phase,'results');assert.deepEqual(r.gallery.winners,['p0']);assert.equal(r.players[0].score,1000);assert.equal(r.players[1].score,800);assert.equal(r.players[2].score,0)
})
test('duplicate identical drawing and ballot are idempotent even after the phase advances',()=>{
 const r=make(2);pick(r);draw(r,'p0');draw(r,'p0');assert.equal(Object.keys(r.gallery.drawings).length,1);
 assert.throws(()=>draw(r,'p0',['001111']),/acción/);draw(r,'p1');assert.equal(r.phase,'art-vote');draw(r,'p0');
 vote(r,'p0',3);vote(r,'p0',3);assert.equal(Object.keys(r.gallery.votes).length,1);assert.throws(()=>vote(r,'p0',5),/acción/);vote(r,'p1',4);assert.equal(r.phase,'results');vote(r,'p0',3);assert.equal(r.gallery.rank.length,2)
})
test('one ballot is not a contest; result retains neutral artwork without inventing points or winners',()=>{
 const r=make(3);pick(r);for(const p of r.players)draw(r,p.id);vote(r,'p0',5);tickGallery(r,r.deadline);assert.equal(r.gallery.outcome,'insufficient-votes');assert.deepEqual(r.gallery.winners,[]);assert.ok(r.players.every(p=>p.score===0&&p.correct===0));assert.equal(galleryPublic(r,'p1').art.length,3)
})
test('temporary disconnect waits for drawing deadline; explicitly leaving before voting removes its drawing',()=>{
 const r=make(3);pick(r);draw(r,'p0');r.players[2].connected=false;draw(r,'p1');assert.equal(r.phase,'art-draw');r.players[2].connected=true;draw(r,'p2');assert.equal(r.phase,'art-vote');
 const q=make(3);pick(q);draw(q,'p0');q.players=q.players.filter(p=>p.id!=='p0');q.hostId='p1';galleryLeft(q,200);assert.equal(q.gallery.drawings.p0,undefined);assert.deepEqual(q.gallery.active,['p1','p2']);draw(q,'p1');draw(q,'p2');assert.equal(q.phase,'art-vote');assert.ok(!q.gallery.order.includes('p0'))
})
test('departing voter does not deadlock the round, completed votes retained without changing identities',()=>{
 const r=make(3);pick(r);for(const p of r.players)draw(r,p.id);vote(r,'p0',4);r.players=r.players.filter(p=>p.id!=='p0');r.hostId='p1';galleryLeft(r,310);assert.equal(r.phase,'art-vote');vote(r,'p1',4,320);vote(r,'p2',4,330);assert.equal(r.phase,'results');assert.equal(r.gallery.rank.find(x=>x.id==='p0').name,'Artista 0');assert.equal(r.gallery.rank.length,3);assert.equal(r.gallery.winners.length,3)
})
test('rational ties stay ties regardless of different valid vote counts; self votes and nonartists rejected',()=>{
 const order=['a','b','c'],votes={a:[0,4,4],b:[4,0,4],d:[5,5,5]},roster={a:'A',b:'B',c:'C'};
 assert.equal(galleryVoteValid(order,'d',votes.d),false);assert.equal(galleryVoteValid(order,'a',[1,4,4]),false);
 const r=galleryRank(order,{a:ink,b:ink,c:ink},votes,roster,[]);assert.equal(r.contest,true);assert.equal(r.ballots,2);assert.deepEqual(new Set(r.winners),new Set(order));assert.equal(r.rows.find(x=>x.id==='c').count,2)
})
test('legacy room already open retains v1 gallery wire rules',()=>{
 const r=make(2);delete r.gallery.rules;r.deadline=0;pick(r);draw(r,'p0',ink);draw(r,'p1',ink);assert.equal(r.phase,'art-vote');assert.equal(galleryPublic(r,'p0').rules,undefined);vote(r,'p0');vote(r,'p1');assert.equal(r.phase,'results');assert.ok(r.gallery.rank.every(x=>x.mean===4))
})
test('secure shuffle never changes roster, and dense repeated coverage is bounded',()=>{
 const ids=Array.from({length:30},(_,i)=>String(i));for(let i=0;i<100;i++){const out=galleryShuffle(ids);assert.equal(new Set(out).size,30);assert.deepEqual([...out].sort(),[...ids].sort())}
 const dense=['02'+'0000ffff'.repeat(1640)];assert.ok(galleryHasInk(dense))
})
test('online group pause freezes the gallery deadline, prevents draws and resumes after a synchronized three-second countdown',async()=>{
 const {pauseAction,tick,gameAction}=await import('../arcade/engine.mjs'),r=make(2);pick(r);const deadline=r.deadline;pauseAction(r,r.players[0],{type:'pause'},300);assert.equal(r.pause.until,90300);assert.throws(()=>gameAction(r,r.players[1],{type:'art',kind:'draw',roundId:r.rounds[0].id,lines:ink},400),/pausada/);tick(r,90000);assert.equal(r.deadline,deadline);assert.equal(r.phase,'art-draw');
 pauseAction(r,r.players[0],{type:'resume'},1000);tick(r,3999);assert.ok(r.pause);tick(r,4000);assert.equal(r.pause,null);assert.equal(r.deadline,deadline+3700);assert.throws(()=>pauseAction(r,r.players[0],{type:'pause'},4100),/Ya usaste/);draw(r,'p0',ink,4200);draw(r,'p1',ink,4200);assert.equal(r.phase,'art-vote')
})
test('progress reflects actual anonymous result and rating count, ties and invalid contests are neutral',async()=>{
 const {galleryStatsOf,normalizeGalleryStats,accumulateGalleryStats,galleryAchievementMedals}=await import('../arcade/gallery-progress.mjs'),{roomProgress}=await import('../arcade/progress.mjs');
 const r=make(2);pick(r);draw(r,'p0');draw(r,'p1');vote(r,'p0',4);vote(r,'p1',5);
 const state=id=>({...r,me:id,gallery:galleryPublic(r,id),matchId:'qa-gallery',total:1,version:2,__private:false});
 const a=roomProgress(state('p0'),500),b=roomProgress(state('p1'),500);assert.equal(a.score,1000);assert.equal(a.win,true);assert.equal(a.galleryStats.count,1);assert.equal(b.score,800);assert.equal(b.win,false);assert.equal(a.accuracy,false);assert.equal(normalizeGalleryStats({...a.galleryStats,points:999999}),null);assert.equal(normalizeGalleryStats({...a.galleryStats,count:0}),null);
 const aggregate=accumulateGalleryStats({mode:'galeria'},a);assert.equal(aggregate.galleryBest,500);assert.ok(galleryAchievementMedals(aggregate).some(m=>m.name.includes('destacada')));
 const q=make(2);pick(q);draw(q,'p0');draw(q,'p1');vote(q,'p0',5);vote(q,'p1',5);
 const tie={...q,me:'p0',gallery:galleryPublic(q,'p0'),matchId:'qa-tie',total:1,version:2};assert.equal(galleryStatsOf(tie).win,null);assert.equal(roomProgress(tie).win,null);
 const x=make(2);pick(x);draw(x,'p0');draw(x,'p1');vote(x,'p0');tickGallery(x,x.deadline);const bad={...x,me:'p0',gallery:galleryPublic(x,'p0'),matchId:'qa-no-contest',total:1,version:2};assert.equal(roomProgress(bad),null)
})
test('automatic group resume after 90 seconds shifts deadline by exactly 93 seconds and cannot be used by spectators',async()=>{
 const {pauseAction,tick}=await import('../arcade/engine.mjs'),r=make(3);pick(r);const deadline=r.deadline;
 draw(r,'p0',ink,200);assert.throws(()=>pauseAction(r,r.players[0],{type:'pause'},300),/participando/);pauseAction(r,r.players[1],{type:'pause'},400);
 tick(r,90400);assert.equal(r.pause.resumeAt,93400);tick(r,93399);assert.ok(r.pause);tick(r,93400);assert.equal(r.pause,null);assert.equal(r.deadline,deadline+93000);
 assert.throws(()=>pauseAction(r,r.players[1],{type:'pause'},93500),/Ya usaste/);draw(r,'p1',ink,93501);draw(r,'p2',ink,93502);assert.equal(r.phase,'art-vote')
})
test('local shared contest attributes an individual score only to one explicit matching profile, never default guest',async()=>{
 const {galleryLocalOwner}=await import('../arcade/gallery-progress.mjs'),players=[{id:'1',name:'Rícardo'},{id:'2',name:'Jugador'}];assert.equal(galleryLocalOwner(players,' Ricardo ').id,'1');assert.equal(galleryLocalOwner(players,'Jugador'),null);assert.equal(galleryLocalOwner(players,'Otro'),null);assert.equal(galleryLocalOwner([...players,{id:'3',name:'RICARDO'}],'Ricardo'),null)
})
