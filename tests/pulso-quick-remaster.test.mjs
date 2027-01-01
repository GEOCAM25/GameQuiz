import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cakeState,cakeInfo,cakeBite,cakeUpgrade,cakeRestart,CAKE_LEVELS} from '../arcade/pulse-cake.mjs';
import {crossStickDirection} from '../arcade/cross-control.mjs';
import {stream,quick,originals,pulseCreator,pulseTools,resolvePulse} from '../arcade/pulse-list.mjs';
import {tv,tvSource} from '../arcade/pulse-live.mjs';
import {cartoonFrame} from '../arcade/pulse-cartoons.mjs';
import {parsePulseNumber,pulseCalculate,pulseConvert,pulseDays} from '../arcade/pulse-tools.mjs';
globalThis.document={addEventListener(){}};globalThis.window={};
const {quickQuestions,memoryDeck}=await import('../arcade/pulse-quick.mjs');
const {slideBoard,slideMove,slideSolved,slideNeighbors,snakeMiniState,snakeMiniTurn,snakeMiniStep,recycleCards}=await import('../arcade/pulse-extra.mjs');
test('Pulso catalog includes only instantly playable games, six channel TV and tools; creator identities are unique',()=>{
 assert.equal(stream.length,43);assert.equal(new Set(stream).size,43);assert.equal(new Set(stream.map(x=>pulseCreator(x).handle)).size,43);assert.equal(new Set(stream.map(x=>pulseCreator(x).colors.join('-'))).size,43);
 assert.ok(stream.every(x=>quick.includes(x)||Object.hasOwn(originals,x)));assert.deepEqual(pulseTools,['calculator','converter','date-counter']);assert.equal(resolvePulse('duel'),'duel-online');assert.equal(resolvePulse('snake-online'),'snake');assert.equal(resolvePulse('impostor'),'impostor-quick');
 const view=fs.readFileSync('arcade/feed.mjs','utf8');assert.doesNotMatch(view,/Crear sala|open\(game\)/);assert.match(view,/cross-controls/);assert.match(view,/p-utility-nav/);assert.match(view,/sheet\.querySelector\('input'\)/);
});
test('cake migration preserves available migas, accumulated progress and purchase upgrades exactly',()=>{
 let s=cakeState({total:64,points:54,power:2});assert.equal(cakeInfo(s).remaining,96);assert.equal(cakeInfo(s).level.name,'Glaciar');
 s=cakeUpgrade(s);assert.deepEqual([s.total,s.points,s.power],[64,34,4]);s=cakeBite(s);assert.deepEqual([s.total,s.points,s.power],[68,38,4]);assert.deepEqual(cakeUpgrade(cakeState({total:5,points:5,power:1})),cakeState({total:5,points:5,power:1}));
});
test('cake four levels finish, cap all values and keep completion history after replay',()=>{
 let s=cakeState(),levels=new Set();let i=0;while(!cakeInfo(s).finished&&i++<1000){levels.add(cakeInfo(s).index);s=cakeInfo(s).canUpgrade?cakeUpgrade(s):cakeBite(s)}
 assert.equal(s.total,CAKE_LEVELS.at(-1).goal);assert.equal(s.wins,1);assert.equal(levels.size,4);assert.deepEqual(cakeBite(s),s);assert.equal(cakeRestart(s).wins,1);assert.equal(cakeRestart(s).best,600);assert.deepEqual(cakeState({total:-50,points:999,power:Infinity}),cakeState());
});
test('cardinal stick ignores drift, allows all four axes and avoids diagonal jitter',()=>{
 assert.equal(crossStickDirection(.03,.03),null);assert.equal(crossStickDirection(.7,.2),'right');assert.equal(crossStickDirection(-.7,.2),'left');assert.equal(crossStickDirection(.2,-.7),'up');assert.equal(crossStickDirection(.2,.7),'down');assert.equal(crossStickDirection(.52,.58,'right'),'right');assert.equal(crossStickDirection(-.52,.58,'right'),'down');
 const view=fs.readFileSync('arcade/rush-cross-view.mjs','utf8');assert.ok(['up','left','down','right'].every(d=>view.includes('data-cross-dir="'+d+'"')));assert.match(fs.readFileSync('arcade/stick.mjs','utf8'),/on\(document,'pointermove',move\)/);
});
test('every external TV player requests autoplay, muted inline, uses original provider and never proxies',()=>{
 assert.equal(tv.length,6);assert.equal(tv.filter(c=>c.kind==='video').length,2);assert.equal(tv.filter(c=>c.kind==='local').length,1);
 for(const c of tv.filter(c=>c.kind!=='local')){const u=new URL(tvSource(c,'https://game.example'));assert.equal(u.origin,'https://www.youtube.com');assert.equal(u.searchParams.get('autoplay'),'1');assert.equal(u.searchParams.get('mute'),'1');assert.equal(u.searchParams.get('playsinline'),'1');assert.equal(u.searchParams.get('origin'),'https://game.example');assert.match(c.site,/^https:\/\//)}
 assert.throws(()=>tvSource(tv.at(-1),'https://game.example'),/local/);
});
test('local cartoon TV cycles all three original episodes and four captions per episode',()=>{
 for(let i=0;i<3;i++)for(let j=0;j<4;j++){const f=cartoonFrame(i*18+j*4.5+1);assert.equal(f.index,i);assert.equal(f.beat,j);assert.ok(f.caption.length>10)}
 assert.equal(cartoonFrame(54.1).index,0);
});
test('all six rapid educational quiz modes have valid distinct choices and correct indices',()=>{
 for(const game of ['duel-online','numbers','sequence','stroop','trivia','words'])for(let seed=1;seed<=15;seed++){const d=quickQuestions(game,seed);assert.equal(d.length,game==='duel-online'?5:8);assert.ok(d.every(q=>q.prompt&&q.options.length===4&&new Set(q.options).size===4&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4));assert.equal(new Set(d.map(q=>q.prompt+'|'+(q.word||'')+'|'+(q.ink||''))).size,d.length)}
});
test('memory cards always contain exactly six pairs',()=>{for(let i=0;i<100;i++){const d=memoryDeck(),counts=d.reduce((m,k)=>(m[k]=(m[k]||0)+1,m),{});assert.equal(d.length,12);assert.equal(Object.keys(counts).length,6);assert.ok(Object.values(counts).every(x=>x===2));}});
test('calculator safely parses Chilean decimals, no evaluation and division zero is rejected',()=>{assert.equal(pulseCalculate('12,5','*','4'),50);assert.equal(pulseCalculate('-5.5','+','2'),-3.5);assert.throws(()=>pulseCalculate('1','/','0'),/cero/);assert.throws(()=>parsePulseNumber('1+alert(5)'),/válido/);assert.throws(()=>pulseCalculate('5','^','2'),/inválida/)});
test('converter temperature, mass, length and negative bounds are consistent',()=>{assert.equal(pulseConvert('32','temp','f','c'),0);assert.equal(pulseConvert('100','temp','c','f'),212);assert.equal(pulseConvert('1000','length','mm','m'),1);assert.equal(pulseConvert('2','mass','t','kg'),2000);assert.throws(()=>pulseConvert('-1','temp','k','c'),/cero absoluto/);assert.throws(()=>pulseConvert('-1','length','m','cm'),/mayor/);assert.throws(()=>pulseConvert('2','length','kg','m'),/compatibles/)});
test('calendar days use date-only arithmetic through leap day, DST and reversed dates',()=>{assert.equal(pulseDays('2024-02-28','2024-03-01'),2);assert.equal(pulseDays('2026-09-05','2026-09-07'),2);assert.equal(pulseDays('2026-12-31','2026-12-30'),-1);assert.throws(()=>pulseDays('2026-02-30','2026-03-01'),/válida/)});
test('sliding puzzle shuffles through legal moves so all 200 boards remain solvable',()=>{
 for(let k=0;k<200;k++){const b=slideBoard(22);assert.equal(new Set(b).size,9);assert.equal(slideSolved(b),false);const a=b.filter(Boolean);let inversions=0;for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)inversions+=Number(a[i]>a[j]);assert.equal(inversions%2,0);const next=slideNeighbors(b.indexOf(0));assert.ok(next.length>=2);assert.ok(slideMove(b,next[0]));assert.equal(slideMove(b,b.indexOf(0)),false)}
 const b=[1,2,3,4,5,6,7,0,8];assert.ok(slideMove(b,8));assert.ok(slideSolved(b))
});
test('snake mini rejects reverse, grows on fruit, detects border and never places fruit inside body',()=>{
 const s=snakeMiniState(()=>0);assert.equal(snakeMiniTurn(s,-1),false);s.food=55;snakeMiniStep(s,()=>0);assert.equal(s.points,1);assert.equal(s.body.length,4);assert.ok(!s.body.includes(s.food));assert.ok(snakeMiniTurn(s,-10));snakeMiniStep(s,()=>0);assert.equal(s.body[0],45);
 const wall={body:[59,58,57],dir:1,next:1,food:0,points:0,finished:false};snakeMiniStep(wall);assert.ok(wall.finished);
});
test('recycling deck consists of clear material classifications and distinct prompts',()=>{assert.ok(recycleCards.length>=10);assert.equal(new Set(recycleCards.map(c=>c[1])).size,recycleCards.length);assert.ok(recycleCards.every(c=>['Papel y cartón','Orgánico','Vidrio','Metal'].includes(c[2])))});
