import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createArena,actionArena,tickArena,leaveArena,publicArena,FLOOR_THEMES,floorTheme,floorReinforced,floorCrackDuration,FLOOR_JUMP_MS,FLOOR_JUMP_COOLDOWN,FLOOR_SPEED,floorMoveDue,FLOOR_MOVE_BUDGET,FLOOR_STOP_BUDGET,floorTileState,floorLanding,floorRank,floorForfeit,compareFloorRanks,bombMoveDue,BOMB_MOVE_INTERVAL,BOMB_SPECIAL_INTERVAL} from '../arcade/rush-arena.mjs'
const roster=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'Jugador '+i,look:{character:'c'+i}}));
function game(n=3,theme='glacier'){return createArena('floor',roster(n),42,3000,63000,false,{theme})}

test('floor maps are selectable, distinct and rotationally symmetric; larger groups get space',()=>{
 const patterns=[];
 for(const id of Object.keys(FLOOR_THEMES)){
  for(const n of [3,6,10]){
   const g=game(n,id),size=g.size,coords=[];
   assert.equal(g.arenaTheme,id);assert.equal(size,n<=6?17:19);assert.equal(g.tiles.length,size*size);assert.ok(g.tiles.every(v=>v===0));
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    assert.equal(floorReinforced(id,size,x,y),floorReinforced(id,size,size-1-x,size-1-y));
    assert.equal(floorReinforced(id,size,x,y),floorReinforced(id,size,y,x));
    if(floorReinforced(id,size,x,y))coords.push([x,y]);
   }
   assert.ok(coords.length>=8&&coords.length<50);if(n===6)patterns.push(JSON.stringify(coords));
   assert.equal(publicArena(g,'p0',3000).arenaTheme,id);
  }
 }
 assert.equal(new Set(patterns).size,3);assert.equal(floorTheme('__proto__'),FLOOR_THEMES.glacier);
 const random=new Set(Array.from({length:50},(_,i)=>createArena('floor',roster(3),i+1,3000,63000).arenaTheme));assert.equal(random.size,3);
});

test('floor speed, warning stages and reinforced tile deadline are authoritative',()=>{
 const g=game(),p=g.players[0],size=g.size;const x=8,y=4;
 assert.equal(floorReinforced('glacier',size,x,y),true);
 p.x=x+.5;p.y=y+.5;
 actionArena(g,p.id,{kind:'move',dx:0,dy:0},g.startAt);
 tickArena(g,g.startAt+100);
 const stop=g.tiles[y*size+x];assert.equal(stop,g.startAt+100+floorCrackDuration(100,true));
 assert.equal(floorCrackDuration(100,true)-floorCrackDuration(100),650);
 assert.ok(floorCrackDuration(0)>floorCrackDuration(20000)&&floorCrackDuration(20000)>floorCrackDuration(40000));
 assert.equal(floorTileState(g,p.x,p.y,stop-651),'crack');assert.equal(floorTileState(g,p.x,p.y,stop-650),'danger');
 assert.equal(floorTileState(g,p.x,p.y,stop),'hole');
 assert.equal(floorTileState(g,-1,p.y,stop),'hole');
});

test('floor jump preview predicts landing, safe landings count once, cooldown and holes remain real',()=>{
 const g=game(),p=g.players[0],size=g.size;p.x=5.5;p.y=5.5;
 g.players[1].x=2;g.players[1].y=2;g.players[2].x=15;g.players[2].y=15;
 const start=g.startAt;g.tiles[5*size+6]=-1;
 const hint=floorLanding(g,p,start,1,0);assert.equal(hint.tile,'solid');assert.ok(hint.x>8&&hint.x<8.1);assert.equal(hint.ms,600);
 actionArena(g,p.id,{kind:'move',dx:1,dy:0},start);assert.equal(actionArena(g,p.id,{kind:'special'},start),true);
 assert.equal(p.jumpUntil,start+FLOOR_JUMP_MS);assert.equal(p.jumps,1);
 assert.equal(actionArena(g,p.id,{kind:'special'},start+100),false);
 tickArena(g,start+600);assert.equal(p.safeLandings,1);assert.equal(p.eliminated,false);assert.ok(Math.abs(p.x-hint.x)<1e-6);
 assert.equal(actionArena(g,p.id,{kind:'special'},start+FLOOR_JUMP_COOLDOWN-1),false);
 const recent=publicArena(g,p.id,start+600).recentEvents;assert.ok(recent.some(e=>e.kind==='jump')&&recent.some(e=>e.kind==='land'));
 assert.equal(publicArena(g,p.id,start+600).players[0].safeLandings,1);
});

test('floor ranking rewards survival instead of an early high score, ties share rank',()=>{
 const rows=[{id:'a',score:2},{id:'b',score:2},{id:'c',score:900,eliminated:true,eliminatedAt:5000},{id:'d',score:10,eliminated:true,eliminatedAt:6000}];
 assert.deepEqual([...rows].sort(compareFloorRanks).map(p=>p.id),['a','b','d','c']);
 assert.equal(floorRank(rows,'a'),1);assert.equal(floorRank(rows,'b'),1);assert.equal(floorRank(rows,'d'),3);
 const g=game(2);tickArena(g,g.startAt+1000);leaveArena(g,g.players[1].id,g.startAt+1000);
 assert.ok(floorForfeit(g));assert.ok(g.players[0].score<150);
});

test('floor paced input and specials stay below the 420/min action cap',()=>{
 let last=-Infinity,sig='',actions=0,next=0,history=[],sent=[];
 for(let t=0;t<120000;t+=10){
   const d=t%300<120?'0.000:1.000':t%300<220?'1.000:0.000':'0.000:0.000';
   if(floorMoveDue(t,last,sig,d,history)){last=t;sig=d;history.push(t);sent.push(t)}if(t>=next){actions++;sent.push(t);next=t+FLOOR_JUMP_COOLDOWN-100}
   if(t%1000===0){const recent=sent.filter(x=>t-x<60000);assert.ok(recent.length<420,{t,count:recent.length})}
 }
 assert.equal(floorMoveDue(12,10,'1.000:0.000','0.000:0.000',[10]),true,'stop must not wait for heartbeat');
 assert.equal(floorMoveDue(100,10,'0.000:0.000','1.000:0.000',[10]),false);
 const filled=Array(FLOOR_MOVE_BUDGET).fill(1000);assert.equal(floorMoveDue(1100,1000,'1.000:0.000','0.000:0.000',filled),true);assert.equal(floorMoveDue(1230,1000,'1.000:0.000','0.000:1.000',filled),false);
 assert.ok(FLOOR_STOP_BUDGET+Math.ceil(60000/(FLOOR_JUMP_COOLDOWN-100))<420);
});

test('floor balanced CPU games last longer than the old 8-second median and idle never wins',()=>{
 let duration=0,wins=0;const maps=new Set();
 for(let seed=1;seed<=90;seed++){
  const g=createArena('floor',[roster(1)[0]],seed,3000,63000,true);
  for(let t=g.startAt;t<=g.endAt&&!g.finished;t+=100)tickArena(g,t);
  assert.ok(g.finished);duration+=g.finishedAt-g.startAt;
  if(g.winners.includes('p0'))wins++;maps.add(g.arenaTheme);
  assert.ok(g.players.every(p=>p.x>=.35&&p.y>=.35&&p.x<=g.size-.35&&p.y<=g.size-.35&&p.safeLandings<=p.jumps));
 }
 assert.equal(wins,0);assert.equal(maps.size,3);assert.ok(duration/90>16000&&duration/90<49000,{avg:duration/90});
});
test('floor late-game rings are telegraphed before collapse, synchronized and leave the center safe',()=>{
 const g=game(3,'galaxy'),size=g.size,at=g.startAt+45000;
 g.stepAt=at-100;for(const [i,p] of g.players.entries()){p.x=8.5+i;p.y=8.5}
 tickArena(g,at);assert.equal(g.floorCollapseStage,1);assert.equal(g.tiles[0],at+2400);assert.equal(g.tiles[size+1],0);
 assert.equal(g.event.kind,'collapse');assert.equal(publicArena(g,'p0',at).collapseStage,1);
 // Re-enter the next fixed step without running the intervening UI polls.
 g.stepAt=g.startAt+49900;for(const p of g.players){g.tiles[Math.floor(p.y)*size+Math.floor(p.x)]=0}
 tickArena(g,g.startAt+50000);assert.equal(g.floorCollapseStage,2);assert.equal(g.tiles[0],-1);assert.equal(g.tiles[size+1],g.startAt+52400);
 g.stepAt=g.startAt+54900;for(const p of g.players){g.tiles[Math.floor(p.y)*size+Math.floor(p.x)]=0}
 tickArena(g,g.startAt+55000);assert.equal(g.floorCollapseStage,3);assert.ok(g.tiles[2*size+2]>g.startAt+55000);assert.equal(g.tiles[7*size+7],0);
});
test('floor fractional-time jump preview uses next physics boundary and does not promise a safe hole',()=>{
 const g=game(),p=g.players[0],size=g.size;p.x=5.5;p.y=5.5;g.players[1].x=2;g.players[1].y=2;g.players[2].x=15;g.players[2].y=15;
 const at=g.startAt+37;tickArena(g,at);const hint=floorLanding(g,p,at,1,0);
 assert.equal(hint.ms,563);g.tiles[Math.floor(hint.y)*size+Math.floor(hint.x)]=-1;
 assert.equal(floorLanding(g,p,at,1,0).tile,'hole');
 g.tiles[Math.floor(hint.y)*size+Math.floor(hint.x)]=0;
 actionArena(g,p.id,{kind:'move',dx:1,dy:0},at);actionArena(g,p.id,{kind:'special'},at);
 tickArena(g,at+hint.ms);assert.ok(Math.abs(p.x-hint.x)<1e-6);assert.equal(p.safeLandings,1);
});

test('old in-flight floor rooms keep their original speed, jump, crack timing and no sudden death',()=>{
 const g=game(3);delete g.floorRulesVersion;delete g.floorCollapseStage;delete g.arenaTheme;
 const p=g.players[0];p.x=4.5;p.y=4.5;g.players[1].x=8;g.players[1].y=8;g.players[2].x=13;g.players[2].y=13;
 tickArena(g,g.startAt+100);assert.equal(g.tiles[4*g.size+4],g.startAt+100+1800);
 actionArena(g,p.id,{kind:'move',dx:1,dy:0},g.startAt+100);tickArena(g,g.startAt+200);assert.equal(p.vx,4);
 assert.equal(actionArena(g,p.id,{kind:'special'},g.startAt+200),true);assert.equal(p.jumpUntil,g.startAt+690);
 assert.equal(publicArena(g,p.id,g.startAt+200).floorRulesVersion,1);
});
