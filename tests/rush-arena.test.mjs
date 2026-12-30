import test from 'node:test'
import assert from 'node:assert/strict'
import {createArena,tickArena,actionArena,publicArena,leaveArena,compareBombRanks,bombRank,BOMB_MOVE_INTERVAL,BOMB_SPECIAL_INTERVAL,bombMoveDue,BOMB_THEMES,bombTheme,bombDisplayFuse,CROWN_THEMES,crownTheme,crownRank,crownForfeit,CROWN_SHIELD_MS,CROWN_RECAPTURE_MS,crownCanSteal,CROWN_CARRIER_SPEED} from '../arcade/rush-arena.mjs'
const players=[{id:'a',name:'Ana',look:{character:'c0'}},{id:'b',name:'Beto',look:{character:'c1'}},{id:'c',name:'Cami',look:{character:'c2'}}];
const make=(mode,solo=false)=>createArena(mode,solo?[players[0]]:players,42,3000,mode==='crown'?93000:63000,solo);
test('express arenas share countdown, input validation, bounded field and deterministic updates',()=>{
 const a=make('bomb'),b=make('bomb');assert.equal(actionArena(a,'a',{kind:'move',dx:1,dy:0},2990),false)
 assert.throws(()=>actionArena(a,'ghost',{kind:'move',dx:1,dy:0},3000),/habilitado/)
 assert.throws(()=>actionArena(a,'a',{kind:'move',dx:Infinity,dy:0},3000),/inválido/)
 assert.throws(()=>actionArena(a,'a',{kind:'move',dx:100,dy:0},3000),/inválido/)
 for(const g of [a,b]){
   for(let i=3000;i<7000;i+=100){if(i%300===0)actionArena(g,'a',{kind:'move',dx:1,dy:1},i);tickArena(g,i);}
 }
 assert.deepEqual(a,b);assert.ok(a.players.every(p=>p.x>=.35&&p.x<=a.size-.35&&p.y>=.35&&p.y<=a.size-.35))
 assert.ok(a.seq>0);assert.equal(actionArena(a,'a',{kind:'move',dx:0,dy:0},7000),true);tickArena(a,7400);assert.equal(a.players[0].vx,0)
});
test('hot potato passes and does not reset shared fuse; explosion eliminates exactly one player',()=>{
 const g=make('bomb'),owner=g.players.find(p=>p.id===g.holder),receiver=g.players.find(p=>p!==owner),fuse=g.fuseAt;
 owner.x=5;owner.y=5;receiver.x=5.5;receiver.y=5;
 tickArena(g,g.transferAt+100);
 assert.equal(g.holder,receiver.id);assert.equal(g.fuseAt,fuse);assert.equal(owner.passes,1);
 // Separate both so it can't immediately pass back.
 receiver.x=1;receiver.y=1;owner.x=9;owner.y=9;
 tickArena(g,fuse);
 assert.equal(receiver.eliminated,true);assert.equal(g.players.filter(p=>p.eliminated).length,1);
 assert.notEqual(g.holder,receiver.id);assert.equal(g.event.kind,'boom');
});
test('crown awards points only for actual carry time and can be stolen',()=>{
 const g=make('crown'),owner=g.players.find(p=>p.id===g.holder),other=g.players.find(p=>p!==owner);
 owner.x=5;owner.y=5;other.x=5.5;other.y=5;
 tickArena(g,g.transferAt+100);assert.equal(g.holder,other.id);assert.ok(owner.score>0)
 owner.x=1;owner.y=1;other.x=8;other.y=8;
 tickArena(g,g.stepAt+1000);assert.ok(other.score>=10)
 tickArena(g,93000);assert.equal(g.finished,true);assert.ok(g.winners.length);assert.ok(g.players.reduce((sum,p)=>sum+p.carryMs,0)<=90000)
});
test('floor warnings, holes, and jumping are resolved on authoritative board',()=>{
 const g=make('floor'),a=g.players[0];a.x=4.5;a.y=4.5;
 tickArena(g,3100);const index=4*g.size+4,deadline=g.tiles[index];
 assert.ok(deadline>3100);assert.equal(a.touched,1);
 actionArena(g,'a',{kind:'special'},deadline-200);tickArena(g,deadline+50);assert.equal(g.tiles[index],-1);assert.equal(a.eliminated,false)
 actionArena(g,'a',{kind:'move',dx:1,dy:0},deadline+100);tickArena(g,deadline+400);assert.equal(a.eliminated,false)
 const b=g.players.find(p=>p.id==='b');assert.equal(b.eliminated,true)
});
test('all three solo games have real deterministic opponents, finish under their deadline and publish winner IDs',()=>{
 for(const mode of ['bomb','crown','floor']){
   const g=make(mode,true);assert.ok(g.players.length>=5);assert.ok(g.players.some(x=>x.bot));
   for(let t=3000;t<=g.endAt+100&&!g.finished;t+=100){
     if(t%300===0)actionArena(g,'a',{kind:'move',dx:Math.sin(t/1000),dy:Math.cos(t/1300)},t)
     if(t%1800===0)actionArena(g,'a',{kind:'special'},t);
     tickArena(g,t)
   }
   assert.ok(g.finished,mode);assert.ok(g.winners.length);assert.ok(g.finishedAt<=g.endAt)
   const view=JSON.parse(JSON.stringify(publicArena(g,'a',g.endAt)));
   assert.ok(view.players.every(p=>Number.isFinite(p.score)&&!Object.hasOwn(p,'inputUntil')))
   assert.ok(view.winners.every(id=>view.players.some(p=>p.id===id)))
 }
});
test('players who leave cannot keep or win an objective; held bomb/crown transfers safely',()=>{
 for(const mode of ['bomb','crown']){
   const g=make(mode),owner=g.players.find(p=>p.id===g.holder);owner.left=true;tickArena(g,3100);
   assert.ok(owner.eliminated);assert.notEqual(owner.id,g.holder);
   tickArena(g,g.endAt);assert.ok(!g.winners.includes(owner.id));
 }
 const floor=make('floor');leaveArena(floor,'a',3100);assert.equal(floor.players[0].eliminated,true)
});
test('shared turbo stations recharge authoritatively and never reset possession or fuse',()=>{
 for(const mode of ['bomb','crown']){
   const g=make(mode),p=g.players[0],pad=g.pads[0],holder=g.holder,fuse=g.fuseAt;
   p.x=pad.x-.3;p.y=pad.y;
   actionArena(g,p.id,{kind:'move',dx:1,dy:0},3000);
   tickArena(g,3100);
   assert.equal(pad.readyAt,9100);
   assert.equal(p.boostUntil,4000);
   assert.equal(g.holder,holder);assert.equal(g.fuseAt,fuse);
   const q=g.players[1];q.x=pad.x-.3;q.y=pad.y;
   actionArena(g,q.id,{kind:'move',dx:1,dy:0},3100);
   tickArena(g,3200);assert.equal(q.boostUntil,0);
   const snap=publicArena(g,p.id,3200);
   assert.deepEqual(snap.pads,g.pads);snap.pads[0].readyAt=0;assert.equal(pad.readyAt,9100);
   // Re-enter after cooldown with the same participant.
   tickArena(g,8950);p.x=pad.x-.3;p.y=pad.y;
   actionArena(g,p.id,{kind:'move',dx:1,dy:0},9050);
   tickArena(g,9200);assert.ok(pad.readyAt>=15100);
 }
 assert.deepEqual(publicArena(make('floor'),'a',3000).pads,[]);
});

test('bomb pass points cannot be farmed by repeated directed passes within one fuse',()=>{
 const g=make('bomb'),a=g.players.find(p=>p.id===g.holder),b=g.players.find(p=>p!==a),c=g.players.find(p=>p!==a&&p!==b);
 a.x=4;a.y=4;b.x=4.4;b.y=4;c.x=9;c.y=9;
 for(const at of [3500,4400,5300])tickArena(g,at);
 assert.equal(a.passes,2);assert.equal(b.passes,1);
 assert.equal(a.score,43);assert.equal(b.score,43);assert.equal(g.event.bonus,0);
 assert.equal(g.fuseAt,12500);assert.equal(publicArena(g,a.id,5300).bombRound,1);
 assert.ok(!('bombPassPairs' in publicArena(g,a.id,5300)));
});
test('bomb departure preserves deadline, excludes disconnected participants, rejects later input',()=>{
 const g=make('bomb'),id=g.holder,fuse=g.fuseAt;
 leaveArena(g,id,3500);assert.equal(g.fuseAt,fuse);assert.notEqual(g.holder,id);
 assert.ok(g.players.find(p=>p.id===id).left);assert.throws(()=>actionArena(g,id,{kind:'move',dx:1,dy:0},3600),/habilitado/);
 tickArena(g,g.endAt);assert.ok(!g.winners.includes(id));
 const h=createArena('bomb',players,42,3000,6000);leaveArena(h,h.holder,5500);assert.equal(h.fuseAt,6000);
});
test('bomb ten-player seeded matches remain finite and finish within deadline',()=>{
 const roster=Array.from({length:10},(_,i)=>({id:'p'+i,name:'P'+i}));
 for(let seed=1;seed<=24;seed++){
  const g=createArena('bomb',roster,seed,3000,63000);
  for(let t=3000;t<=63000&&!g.finished;t+=100){
   for(let i=0;i<g.players.length;i++){const p=g.players[i];if(p.eliminated||p.left)continue;
    if(t%400===0)actionArena(g,p.id,{kind:'move',dx:Math.sin(t/350+i),dy:Math.cos(t/580-i)},t);
    if(t%3100===0)actionArena(g,p.id,{kind:'special'},t);
   }
   if(t===7000&&seed%4===0)leaveArena(g,g.holder,t);
   tickArena(g,t);assert.ok(g.fuseAt<=g.endAt);assert.ok(g.players.every(p=>Number.isFinite(p.score)&&Number.isFinite(p.x)&&Number.isFinite(p.y)));
  }
  assert.ok(g.finished);assert.ok(g.winners.length);assert.ok(g.finishedAt<=g.endAt);assert.ok(g.winners.every(id=>g.players.some(p=>p.id===id&&!p.left)));
 }
});

test('bomb exposes bounded event history so final blast and handoff survive coalesced snapshots',()=>{
 const g=make('bomb'),a=g.players.find(p=>p.id===g.holder),b=g.players.find(p=>p!==a),c=g.players.find(p=>p!==a&&p!==b);
 a.x=4;a.y=4;b.x=4.4;b.y=4;c.x=9;c.y=9;
 for(let t=3500;t<=11600;t+=900)tickArena(g,t);
 assert.ok(g.recentEvents.length<=8);assert.ok(g.recentEvents.length>1);
 const view=publicArena(g,a.id,11600);assert.ok(view.recentEvents.every((e,i)=>i===0||e.seq>view.recentEvents[i-1].seq));
 view.recentEvents[0].kind='tampered';assert.notEqual(g.recentEvents[0].kind,'tampered');
 tickArena(g,g.fuseAt);assert.ok(g.recentEvents.some(e=>e.kind==='boom'));assert.ok(g.recentEvents.length<=8);
});

test('bomb rank shares position for ties; survivors rank above eliminated players',()=>{
 const players=[{id:'a',score:100},{id:'b',score:100},{id:'c',score:1200,eliminated:true,eliminatedAt:5000},{id:'d',score:5,eliminated:true,eliminatedAt:6000}];
 assert.equal(bombRank(players,'a'),1);assert.equal(bombRank(players,'b'),1);
 assert.equal(bombRank(players,'d'),3);assert.equal(bombRank(players,'c'),4);
 assert.deepEqual([...players].sort(compareBombRanks).map(p=>p.id),['a','b','d','c']);
});

test('bomb solo AI chases or evades with legal deterministic intent and no wall lock',()=>{
 const a=make('bomb',true),b=make('bomb',true);
 for(const g of [a,b]){
  const holder=g.players.find(p=>p.bot),runner=g.players.filter(p=>p.bot&&p!==holder)[0];
  g.holder=holder.id;holder.x=5;holder.y=5;runner.x=.42;runner.y=.42;
  for(let t=3000;t<=5000;t+=100)tickArena(g,t);
  assert.ok(runner.x>.42||runner.y>.42);
  for(const p of g.players.filter(p=>p.bot))assert.ok(Math.hypot(p.dx,p.dy)<=1.000001);
 }
 assert.deepEqual(a,b);
});

test('bomb delayed rejoin after deadline does not extend game or fuse',()=>{
 const g=make('bomb');for(const p of g.players.slice(1))p.left=true;
 tickArena(g,g.endAt+60000);
 assert.equal(g.finishedAt,g.endAt);assert.ok(g.fuseAt<=g.endAt);assert.deepEqual(g.winners,[g.players[0].id]);
});

test('bomb initial holder varies fairly across consecutive seeds and participant slots',()=>{
 const counts=Array(5).fill(0),roster=counts.map((_,i)=>({id:'seat'+i,name:'Seat '+i}));
 for(let seed=1;seed<=500;seed++){
  const g=createArena('bomb',roster,seed,3000,63000);
  counts[Number(g.holder.slice(4))]++;
 }
 assert.ok(counts.every(c=>c>=65&&c<=135),JSON.stringify(counts));
});

test('bomb input pacing remains below the room action cap even with continuous direction changes',()=>{
 let last=-Infinity,signature='',moves=0,specials=0,nextSpecial=0;
 for(let t=0;t<60000;t+=10){
  const next=t%20===0?'1.000:0.000':'0.000:1.000';
  if(bombMoveDue(t,last,signature,next)){moves++;last=t;signature=next}
  if(t>=nextSpecial){specials++;nextSpecial=t+BOMB_SPECIAL_INTERVAL}
 }
 assert.ok(moves+specials<420,{moves,specials});assert.ok(BOMB_MOVE_INTERVAL<670);
 assert.equal(bombMoveDue(179,0,'1.000:0.000','0.000:0.000'),false);
 assert.equal(bombMoveDue(180,0,'1.000:0.000','0.000:0.000'),true);
 assert.equal(bombMoveDue(1000,0,'0.000:0.000','0.000:0.000'),false);
});

test('bomb arena themes are deterministic, synchronized and backward compatible',()=>{
 const themes=new Set(),layouts=new Set();
 for(let seed=1;seed<=30;seed++){
  const g=createArena('bomb',players,seed,3000,63000),id=g.arenaTheme;themes.add(id);
  assert.ok(Object.hasOwn(BOMB_THEMES,id));
  assert.ok(g.pads.length===4&&g.pads.every(p=>p.x>=2&&p.x<=g.size-2&&p.y>=2&&p.y<=g.size-2));
  layouts.add(JSON.stringify(g.pads.map(p=>[p.x,p.y])));
  const symmetry=g.pads.reduce((sum,p)=>[sum[0]+p.x,sum[1]+p.y],[0,0]);assert.deepEqual(symmetry,[2*g.size,2*g.size]);
  assert.equal(publicArena(g,'a',3000).arenaTheme,publicArena(g,'b',3000).arenaTheme);
  assert.equal(g.arenaTheme,createArena('bomb',players,seed,3000,63000).arenaTheme);
 }
 assert.deepEqual(themes,new Set(Object.keys(BOMB_THEMES)));assert.equal(layouts.size,3);
 assert.equal(bombTheme(undefined),BOMB_THEMES.neon);assert.equal(bombTheme('__proto__'),BOMB_THEMES.neon);
});

test('bomb display tolerates jitter without gaining time within the same fuse',()=>{
 const state={startAt:3000,fuseAt:12500,bombRound:1};
 const before=bombDisplayFuse(state,2500,null);assert.equal(before.ms,9500);
 const a=bombDisplayFuse(state,9000,before);assert.equal(a.ms,3500);
 const jitter=bombDisplayFuse(state,8700,a);assert.equal(jitter.ms,3500);
 const next=bombDisplayFuse({...state,bombRound:2,fuseAt:20200},13000,jitter);assert.equal(next.ms,7200);
 assert.equal(bombDisplayFuse({...state,finished:true},9200,a).ms,0);
});

test('bomb snapshots are isolated from authoritative event IDs and avatar look',()=>{
 const g=make('bomb');tickArena(g,g.endAt);assert.ok(g.finished);
 const snap=publicArena(g,'a',g.endAt);
 snap.event.ids.push('forged');snap.recentEvents.at(-1).ids.push('forged2');snap.players[0].look.character='c39';
 assert.ok(!g.event.ids.includes('forged')&&!g.event.ids.includes('forged2'));assert.notEqual(g.players[0].look.character,'c39');
});

test('crown initial holder is fair and all three royal arenas have distinct symmetric pad layouts',()=>{
 const count=[0,0,0],themes=new Set(),layouts=new Set();
 for(let seed=1;seed<=500;seed++){
  const g=createArena('crown',players,seed,3000,93000),view=publicArena(g,'a',3000);count[players.findIndex(p=>p.id===g.holder)]++;
  themes.add(g.arenaTheme);layouts.add(JSON.stringify(g.pads.map(p=>[p.x,p.y])));
  assert.equal(view.arenaTheme,g.arenaTheme);assert.equal(view.holderSince,3000);assert.ok(g.pads.every(p=>p.x>=2&&p.x<=9&&p.y>=2&&p.y<=9));
 }
 assert.ok(count.every(c=>c>130&&c<205),JSON.stringify(count));assert.equal(themes.size,3);assert.equal(layouts.size,3);assert.equal(crownTheme('__proto__'),CROWN_THEMES.palace);
});
test('crown manual steal and possession streaks count only actual holder time',()=>{
 const g=make('crown'),first=g.players.find(p=>p.id===g.holder),second=g.players.find(p=>p!==first),third=g.players.find(p=>p!==first&&p!==second);
 first.x=4;first.y=4;second.x=5.4;second.y=4;third.x=9;third.y=9;
 tickArena(g,4300);assert.equal(first.carryMs,1300);assert.equal(first.longestHoldMs,1300);
 assert.equal(actionArena(g,second.id,{kind:'special'},4300),true);assert.equal(g.holder,second.id);assert.equal(g.holderSince,4300);
 assert.equal(second.steals,1);assert.equal(first.losses,1);assert.equal(first.holdStreakMs,0);
 tickArena(g,5300);assert.equal(second.carryMs,1000);assert.equal(first.carryMs,1300);
 const shot=publicArena(g,second.id,5300);assert.equal(shot.crownChanges,1);assert.equal(shot.recentEvents.at(-1).kind,'steal');assert.equal(shot.players.find(p=>p.id===second.id).longestHoldMs,1000);
 assert.equal(crownRank(shot.players,first.id),1);assert.equal(crownRank(shot.players,second.id),2);
});
test('crown ten-player deterministic matches conserve possession time and no departed player wins',()=>{
 const roster=Array.from({length:10},(_,i)=>({id:'p'+i,name:'P'+i}));
 for(let seed=1;seed<=30;seed++){
  const g=createArena('crown',roster,seed,3000,93000);
  for(let t=3000;t<=93000&&!g.finished;t+=100){
   for(let i=0;i<g.players.length;i++){const p=g.players[i];if(p.left||p.eliminated)continue;
    if(t%400===0)actionArena(g,p.id,{kind:'move',dx:Math.sin(t/350+i),dy:Math.cos(t/580-i)},t);
    if(t%3100===0)actionArena(g,p.id,{kind:'special'},t);
   }
   if(seed%5===0&&t===9500)leaveArena(g,g.holder,t);tickArena(g,t);
  }
  assert.equal(g.finished,true);assert.ok(g.finishedAt<=93000);assert.ok(g.players.reduce((n,p)=>n+p.carryMs,0)<=90000);
  assert.ok(g.players.every(p=>p.score===Math.floor(p.carryMs/100)&&p.longestHoldMs<=p.carryMs));
  assert.ok(g.winners.every(id=>!g.players.find(p=>p.id===id).left));
 }
});

test('crown crowd separation stays bounded, deterministic and still permits legal steals',()=>{
 const roster=Array.from({length:10},(_,i)=>({id:'p'+i,name:'P'+i})),a=createArena('crown',roster,42,3000,93000),b=createArena('crown',roster,42,3000,93000),old=a.holder;
 for(const g of [a,b]){for(const p of g.players){p.x=5.5;p.y=5.5};tickArena(g,4300);}
 assert.deepEqual(a,b);assert.notEqual(a.holder,old);
 assert.ok(a.players.every(p=>p.x>=.35&&p.x<=a.size-.35&&p.y>=.35&&p.y<=a.size-.35));
 assert.ok(new Set(a.players.map(p=>p.x.toFixed(3)+':'+p.y.toFixed(3))).size>8);
 const winner=a.players.find(p=>p.id===a.holder);assert.ok(winner.boostUntil>4300-100);
});

test('crown shield and previous-holder cooldown prevent instant repeated steal',()=>{
 const g=make('crown'),a=g.players.find(p=>p.id===g.holder),b=g.players.find(p=>p!==a),c=g.players.find(p=>p!==a&&p!==b);
 a.x=4;a.y=4;b.x=5.4;b.y=4;c.x=9;c.y=9;
 tickArena(g,g.startAt+1300);assert.ok(actionArena(g,b.id,{kind:'special'},g.startAt+1300));
 const at=g.holderSince;
 assert.equal(g.transferAt,at+CROWN_SHIELD_MS);assert.equal(a.crownLockUntil,at+CROWN_RECAPTURE_MS);
 assert.equal(crownCanSteal(g,c,at+CROWN_SHIELD_MS-1),false);assert.equal(crownCanSteal(g,c,at+CROWN_SHIELD_MS),true);
 assert.equal(crownCanSteal(g,a,at+CROWN_SHIELD_MS),false);assert.equal(crownCanSteal(g,a,at+CROWN_RECAPTURE_MS),true);
});

test('crown carrier speed advantage is authoritative, shield cannot be bypassed by special',()=>{
 const g=make('crown'),h=g.players.find(p=>p.id===g.holder),r=g.players.find(p=>p!==h);
 h.x=4;h.y=4;r.x=5.2;r.y=4;
 assert.ok(actionArena(g,r.id,{kind:'special'},g.startAt+100));assert.equal(g.holder,h.id);
 actionArena(g,h.id,{kind:'move',dx:0,dy:1},g.startAt+200);tickArena(g,g.startAt+300);
 assert.ok(Math.abs(h.vy-3.2*CROWN_CARRIER_SPEED)<1e-8);
});

test('crown transfers between 100 ms steps preserve exact time, with no phantom points on leaving',()=>{
 const g=make('crown'),a=g.players.find(p=>p.id===g.holder),b=g.players.find(p=>p!==a),c=g.players.find(p=>p!==a&&p!==b);
 a.x=4;a.y=4;b.x=5.4;b.y=4;c.x=9;c.y=9;
 tickArena(g,4357);assert.equal(a.carryMs,1357);
 assert.equal(actionArena(g,b.id,{kind:'special'},4357),true);
 tickArena(g,4400);assert.equal(a.carryMs,1357);assert.equal(b.carryMs,43);assert.equal(b.score,0);
 tickArena(g,4500);assert.equal(b.carryMs,143);assert.equal(b.score,1);
 leaveArena(g,b.id,4569);assert.equal(b.carryMs,212);
 tickArena(g,4630);const carry=g.players.reduce((n,p)=>n+p.carryMs,0);
 assert.equal(carry,1630);assert.equal(b.carryMs,212);assert.equal(b.longestHoldMs,212);
 tickArena(g,g.endAt);assert.equal(g.players.reduce((n,p)=>n+p.carryMs,0),90000);
});
test('crown clock integration is independent from intermediate polls',()=>{
 const a=make('crown'),b=make('crown');
 for(let t=3000;t<=10000;t+=100)tickArena(a,t);
 for(let t=3000;t<=10000;t+=37)tickArena(b,t);tickArena(b,10000);
 assert.deepEqual(a.players,b.players);assert.equal(a.holder,b.holder);assert.equal(a.crownClockAt,b.crownClockAt);
});
test('crown displayed clock never adds seconds due to network jitter',async()=>{
 const {crownDisplaySeconds}=await import('../arcade/rush-arena.mjs'),g=make('crown');
 assert.equal(crownDisplaySeconds(g,2000),90);assert.equal(crownDisplaySeconds(g,80000,90),13);
 assert.equal(crownDisplaySeconds(g,78500,13),13);assert.equal(crownDisplaySeconds(g,92999,13),1);
 g.finished=true;assert.equal(crownDisplaySeconds(g,88000,1),0);
});
test('crown turbo cannot shorten an existing station or post-steal boost or waste cooldown',()=>{
 const g=make('crown'),h=g.players.find(p=>p.id===g.holder),p=g.players.find(q=>q!==h);
 h.x=1;h.y=1;p.x=8;p.y=8;
 const t=g.startAt+1300;tickArena(g,t);p.boostUntil=t+900;const before=p.specialAt;
 assert.equal(actionArena(g,p.id,{kind:'special'},t),false);assert.equal(p.boostUntil,t+900);assert.equal(p.specialAt,before);
 assert.equal(actionArena(g,p.id,{kind:'special'},t+600),true);assert.equal(p.boostUntil,t+1020);
 h.boostUntil=t+1900;const heldBefore=h.specialAt;
 assert.equal(actionArena(g,h.id,{kind:'special'},t+700),false);assert.equal(h.boostUntil,t+1900);assert.equal(h.specialAt,heldBefore);
});
