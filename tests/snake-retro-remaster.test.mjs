import test from 'node:test';import assert from 'node:assert/strict'
import {cols,rows} from '../arcade/snake.mjs'
import {retroCreate,restoreRetro,retroTurn,retroStep,retroSpawn,retroNeighbor,retroConnectedWalls,retroSafeWalls,retroDelay,retroStats,retroParticipated,retroMode,retroSpeed,retroTheme,retroDuelSettings,RETRO_SIZE} from '../arcade/snake-retro-core.mjs'
import {normalizeRetroStats,accumulateRetroStats,retroAchievementMedals,retroPersonalBest,retroBestTable,retroProfileScope,retroProfileTransition} from '../arcade/snake-retro-progress.mjs'
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs'
test('retro v2 has deterministic state, sanitized modes, three visual themes and three speeds',()=>{
 const a=retroCreate('maze','turbo',42),b=retroCreate('maze','turbo',42);assert.deepEqual(a,b);assert.deepEqual(retroCreate('__proto__','oops',0).body,[202,201,200,199]);assert.equal(retroMode('x'),'classic');assert.equal(retroSpeed('x'),'normal');assert.equal(retroTheme('x'),'lcd');assert.equal(a.mode,'maze');assert.ok(retroConnectedWalls(a.walls));assert.equal(a.food.cell,208);assert.equal(RETRO_SIZE,cols*rows)
 for(let i=0;i<6;i++){retroStep(a);retroStep(b)}assert.deepEqual(a,b);assert.notEqual(retroCreate('classic','normal',42).rng,retroCreate('classic','normal',43).rng)
})
test('turn buffer rejects reversals, repeated keys and invalid numbers; inputs are consumed once',()=>{
 const s=retroCreate();assert.equal(retroTurn(s,3),false);assert.equal(retroTurn(s,1),false);assert.equal(retroTurn(s,NaN),false);assert.equal(retroTurn(s,'0'),false);assert.equal(retroTurn(s,0),true);assert.equal(retroTurn(s,3),true);assert.equal(retroTurn(s,2),false);retroStep(s);assert.equal(s.dir,0);retroStep(s);assert.equal(s.dir,3);assert.equal(s.turns,2)
})
test('strict borders crash but wrap crosses the physical edge without teleporting through the board',()=>{
 for(const mode of ['classic','wrap','maze']){const s=retroCreate(mode);s.body=[23,22,21,20];s.dir=1;s.food={cell:102,kind:'apple'};retroStep(s);assert.equal(s.over,mode!=='wrap');if(mode==='wrap'){assert.equal(s.body[0],0);assert.equal(s.nearMisses,1);assert.equal(s.events.at(-1).kind,'wrap')}else assert.equal(s.reason,'edge')}
 assert.equal(retroNeighbor(0,3,true),23);assert.equal(retroNeighbor(0,0,true),360);assert.equal(retroNeighbor(0,0,false),-1)
})
test('vacating tail is a legal move, but tail that grows is still occupied',()=>{
 const a=retroCreate();a.body=[25,24,0,1];a.dir=0;a.food={cell:99,kind:'apple'};retroStep(a);assert.equal(a.over,false);assert.equal(a.body[0],1);assert.equal(new Set(a.body).size,4);
 const b=retroCreate();b.body=[25,24,0,1];b.dir=0;b.food={cell:1,kind:'apple'};retroStep(b);assert.ok(b.over);assert.equal(b.reason,'body');
})
function fullGrid(mode){
 const s=retroCreate(mode,'normal',8);s.body=[3,2,1,0];s.dir=1;s.food={cell:4,kind:'apple'};
 let dir=1;
 for(let y=0;y<rows;y++){
  const from=y===0?4:dir===1?1:cols-2,to=dir===1?cols:-1;
  for(let x=from;x!==to;x+=dir===1?1:-1){s.food.cell=y*cols+x;retroStep(s);assert.ok(!s.over||s.won)}
  if(y<rows-1){retroTurn(s,2);s.food.cell=(y+1)*cols+(dir===1?cols-1:0);retroStep(s);dir=dir===1?3:1;retroTurn(s,dir)}
 }
 return s
}
test('classic can fill entire grid with exactly 380 fruits; gold every fifth and no bonus creep',()=>{
 const s=fullGrid('classic');assert.ok(s.won&&s.over);assert.equal(s.reason,'full');assert.equal(s.body.length,384);assert.equal(s.eaten,380);assert.equal(s.gold,76);assert.equal(s.points,5320);assert.equal(s.bonusPoints,0);assert.equal(s.food,null);assert.ok(normalizeRetroStats(retroStats(s)));assert.equal(retroStep(s),false)
})
test('wrap full grid covers every unique cell and special fruit score is internally consistent',()=>{
 const s=fullGrid('wrap');assert.ok(s.won);assert.equal(s.body.length,384);assert.equal(new Set(s.body).size,384);assert.ok(s.stars>0&&s.ice>0&&s.bonusPoints>0);assert.ok(s.bestCombo>100);assert.equal(normalizeRetroStats(retroStats(s)).score,s.points)
})
test('food spawn never occupies body, wall or warned cell when free alternatives exist',()=>{
 for(let i=1;i<=300;i++){const s=retroCreate(i%2?'maze':'wrap','normal',i);s.warning=[0,383];retroSpawn(s);assert.ok(s.food.cell>=0&&s.food.cell<384);assert.ok(!s.body.includes(s.food.cell)&&!s.walls.includes(s.food.cell)&&!s.warning.includes(s.food.cell))}
})
function mazeWarning(seed=42){const s=retroCreate('maze','normal',seed);s.eaten=3;s.food={cell:203,kind:'apple'};retroStep(s);assert.equal(s.eaten,4);return s}
test('maze warns six moves before adding symmetric walls; keeps static board connected',()=>{
 for(let seed=1;seed<=80;seed++){const s=mazeWarning(seed);assert.equal(s.warning.length,2);assert.equal(s.warning[0]+s.warning[1],383);assert.equal(s.wallAt,s.steps+6);assert.ok(s.warning.every(k=>!s.body.includes(k)&&!s.walls.includes(k)&&k!==s.food.cell));assert.ok(retroSafeWalls([...s.walls,...s.warning]));}
 const s=mazeWarning(),pending=[...s.warning];s.steps=s.wallAt-1;s.body=[202,201,200,199];s.dir=1;s.food={cell:100,kind:'apple'};if(pending.includes(100))s.food.cell=101;retroStep(s);assert.equal(s.warning.length,0);if(s.wallsAdded){assert.equal(s.wallsAdded,2);assert.ok(pending.every(k=>s.walls.includes(k)))}assert.ok(retroConnectedWalls(s.walls))
})
test('new wall is cancelled instead of materializing over head, food or snake',()=>{
 const s=mazeWarning(17),pending=[...s.warning];s.steps=s.wallAt-1;s.food={cell:pending[0],kind:'gold'};retroStep(s);assert.equal(s.wallsAdded,0);assert.equal(s.warning.length,0);assert.ok(s.events.some(e=>e.kind==='wall-cancel'))
})
test('speed ramps smoothly and ice is a bounded temporary slowdown',()=>{
 const s=retroCreate('wrap','turbo');let first=retroDelay(s);s.eaten=8;assert.ok(retroDelay(s)<first);s.slow=8;assert.equal(retroDelay(s),first-22+55);retroStep(s);assert.equal(s.slow,7);s.eaten=300;s.slow=0;assert.equal(retroDelay(s),82)
})
test('an automatic straight run does not count; deliberate turns qualify after real steps',()=>{
 const s=retroCreate();for(let i=0;i<30&&!s.over;i++)retroStep(s);assert.equal(s.over,true);assert.equal(s.eaten,1);assert.equal(retroParticipated(s),false);assert.equal(normalizeRetroStats(retroStats(s)),null)
 const a=retroCreate();retroTurn(a,0);for(let i=0;i<30&&!a.over;i++)retroStep(a);assert.equal(retroParticipated(a),true);const got=normalizeRetroStats(retroStats(a));assert.ok(got);assert.equal(got.win,null)
})
test('profile rejects invented fruit counts, impossible scores, false completions and strips raw coordinates',()=>{
 const s=fullGrid('classic'),raw=retroStats(s),good=normalizeRetroStats(raw);assert.equal(good.win,true);
 for(const patch of [{gold:0},{points:999999},{length:4},{turns:0},{reason:'edge'},{participated:false},{bonusPoints:10}])assert.equal(normalizeRetroStats({...raw,...patch}),null)
 const record={id:'retro-q',mode:'snake',date:1000,kind:'solo',completed:true,final:true,score:0,total:0,win:false,snakeRetroStats:{...raw,coordinates:[1,2]}};
 const rows=mergeProfileRows([],[record],2000);assert.equal(rows[0].score,raw.points);assert.equal(rows[0].win,true);assert.equal(rows[0].total,raw.eaten);assert.equal(rows[0].snakeRetroStats.coordinates,undefined);
 const g=profileSummary(rows,true).bestGames[0];assert.equal(g.retroModeCount,1);assert.equal(g.retroModes,undefined);assert.equal(g.retroFull,true);assert.equal(retroAchievementMedals(g,true).length,5)
})

test('interpolation follows short wrapped path; reduced motion can snap to the grid',async()=>{
 const {retroRenderPosition}=await import('../arcade/snake-retro-art.mjs');
 assert.deepEqual(retroRenderPosition(23,0,.5,true),[705,0]);assert.deepEqual(retroRenderPosition(0,23,.5,true),[-15,0]);
 assert.deepEqual(retroRenderPosition(360,0,.5,true),[0,465]);assert.deepEqual(retroRenderPosition(0,360,.5,true),[0,-15]);
 assert.deepEqual(retroRenderPosition(24,25,.5,false),[15,30]);assert.deepEqual(retroRenderPosition(null,25,1,false),[30,30]);
})
test('each fruit level and combo event emitted once; crash cell stays in board bounds',()=>{
 const s=retroCreate('wrap');s.body=[3,2,1,0];s.dir=1;for(let i=4;i<=8;i++){s.food.cell=i;retroStep(s)}
 assert.equal(s.eaten,5);assert.equal(s.gold,1);assert.equal(s.points,100);assert.equal(s.events.filter(e=>e.kind==='level').length,1);assert.equal(s.events.filter(e=>e.kind==='combo').length,1);
 const a=retroCreate();a.body=[23,22,21,20];a.dir=1;retroStep(a);assert.equal(a.crashCell,23);assert.equal(a.events.at(-1).kind,'crash');assert.equal(a.events.at(-1).cell,23)
})

test('paused snapshot restores state without replaying effects or exposing arbitrary fields',()=>{
 const s=retroCreate('wrap','easy',16);for(let n=0;n<6;n++)retroStep(s);retroTurn(s,0);retroStep(s);retroTurn(s,3);const copy=restoreRetro({...s,privateToken:'no'});assert.ok(copy);assert.equal(copy.steps,s.steps);assert.equal(copy.points,s.points);assert.deepEqual(copy.body,s.body);assert.deepEqual(copy.queue,s.queue);assert.equal(copy.privateToken,undefined);assert.deepEqual(copy.events,[]);
 for(let n=0;n<20&&!s.over&&!copy.over;n++){retroStep(s);retroStep(copy);assert.deepEqual(copy.body,s.body);assert.equal(copy.points,s.points);assert.deepEqual(copy.food,s.food);assert.equal(copy.rng,s.rng)}
});
test('resume rejects corrupt score, body overlap, disconnected walls, wrong fruit, reverse queue and finished states',()=>{
 const s=retroCreate('maze','normal',21);for(let i=0;i<6;i++)retroStep(s);assert.ok(restoreRetro(s));
 const broken=[{points:9999},{body:[s.body[0],...s.body.slice(0,-1)]},{food:{cell:s.body[0],kind:'apple'}},{food:{cell:s.food.cell,kind:'star'}},{queue:[3]},{over:true},{walls:[...s.walls,0]},{steps:0},{rng:0},{gold:9}];for(const patch of broken)assert.equal(restoreRetro({...s,...patch}),null,JSON.stringify(patch));
});

test('solo mode and velocity map cleanly to shared duel settings',()=>{
 assert.deepEqual(retroDuelSettings('maze','turbo'),{snakeMap:'ruins',snakeSpeed:'turbo'});
 assert.deepEqual(retroDuelSettings('wrap','easy'),{snakeMap:'oasis',snakeSpeed:'relax'});
 assert.deepEqual(retroDuelSettings('other','oops'),{snakeMap:'neon',snakeSpeed:'normal'});
});

test('personal high score is restored only from the matching modern mode and speed',()=>{
 const a=fullGrid('classic'),b=fullGrid('wrap');const ar=retroStats(a),br=retroStats(b);
 const rows=[{mode:'snake',completed:true,snakeRetroStats:ar},{mode:'snake',completed:true,snakeRetroStats:br},{mode:'snake',completed:false,snakeRetroStats:{...ar,difficulty:'easy'}},{mode:'snake',completed:true,score:999999},{mode:'snake-online',completed:true,snakeRetroStats:ar}];
 assert.equal(retroPersonalBest(rows,'classic','normal'),a.points);assert.equal(retroPersonalBest(rows,'wrap','normal'),b.points);assert.equal(retroPersonalBest(rows,'classic','easy'),0);assert.equal(retroPersonalBest(rows,'maze','normal'),0)
})

test('record matrix separates all mode and difficulty keys; scope adoption only on new local profile creation',()=>{
 const a=retroStats(fullGrid('classic')),b=retroStats(fullGrid('wrap'));
 const rows=[{mode:'snake',completed:true,snakeRetroStats:a},{mode:'snake',completed:true,snakeRetroStats:{...b,difficulty:'turbo'}}];
 const t=retroBestTable(rows);assert.equal(t['classic:normal'],a.points);assert.equal(t['wrap:turbo'],b.points);assert.equal(t['wrap:normal'],undefined);
 const U='11111111-1111-1111-1111-111111111111',V='22222222-2222-2222-2222-222222222222';
 assert.equal(retroProfileScope('gq1.'+U+'.secret-token'),'guest');assert.equal(retroProfileScope(U),U);
 assert.equal(retroProfileTransition('guest',U,'create'),'adopt');assert.equal(retroProfileTransition('guest',U,'login'),'switch');assert.equal(retroProfileTransition(U,V,'create'),'switch');assert.equal(retroProfileTransition(U,U,'login'),'same')
});

test('maze resume preserves warned pair, deadline, random seed and eventual commit',()=>{
 const s=retroCreate('maze','easy',97);
 function guide(g){const head=g.body[0],blocked=new Set([...g.body.slice(1,-1),...g.walls,...g.warning]),queue=[],seen=new Set([head]);for(const d of [g.dir,(g.dir+1)%4,(g.dir+3)%4]){const c=retroNeighbor(head,d);if(c>=0&&!blocked.has(c)){seen.add(c);queue.push({c,d})}}for(let i=0;i<queue.length;i++){const {c,d}=queue[i];if(c===g.food.cell)return d;for(let k=0;k<4;k++){const n=retroNeighbor(c,k);if(n>=0&&!blocked.has(n)&&!seen.has(n)){seen.add(n);queue.push({c:n,d})}}}return queue[0]?.d??g.dir}
 for(let i=0;i<500&&!s.warning.length&&!s.over;i++){const d=guide(s);if(d!==s.dir)retroTurn(s,d);retroStep(s)}
 assert.equal(s.warning.length,2);const b=restoreRetro(s);assert.ok(b);assert.deepEqual(b.warning,s.warning);assert.equal(b.wallAt,s.wallAt);
 for(let i=0;i<6&&!s.over;i++){const d=guide(s);if(d!==s.dir){retroTurn(s,d);retroTurn(b,d)}retroStep(s);retroStep(b);assert.deepEqual(b.body,s.body);assert.deepEqual(b.walls,s.walls);assert.deepEqual(b.food,s.food);assert.equal(b.rng,s.rng)}
 assert.equal(s.warning.length,0);assert.equal(s.wallsAdded,2);
})
test('2,000 malformed or inconsistent serialized snapshots never throw or resume',()=>{
 const s=retroCreate('wrap','normal',77);for(let i=0;i<6;i++)retroStep(s);assert.ok(restoreRetro(s));
 let rng=19;const mutate=['body','food','mode','speed','queue','points','gold','turns','walls','rng','steps','over','rules','bonusPoints','warning','seq','length','difficulty'];
 const bad=[null,{},[],false,-999,Infinity,'__proto__','invalid',Array(400).fill(999)];
 for(let i=0;i<2000;i++){rng=(Math.imul(rng,1664525)+1013904223)>>>0;let key=mutate[rng%mutate.length];if(key==='speed'||key==='length')key='steps';const value=bad[(rng>>>7)%bad.length];const raw={...s,[key]:value};
  // Some zero-like values can be legitimate booleans only for over=false;
  // canonical accepted states must be exact safe state, otherwise reject.
  const result=restoreRetro(raw);if(result)assert.deepEqual(result,restoreRetro(s))
 }
})

test('rejects snapshots with inconsistent direction, impossible combos or too many dynamic walls',()=>{
 const s=retroCreate('maze','normal',5);for(let i=0;i<6;i++)retroStep(s);assert.ok(restoreRetro(s));
 for(const patch of [{dir:3},{lastEat:0},{combo:0},{bestCombo:0},{bonusPoints:5,points:15},{nextWall:100},{wallsAdded:2,walls:[...s.walls,0,383]}])assert.equal(restoreRetro({...s,...patch}),null,JSON.stringify(patch));
 const full=retroStats(fullGrid('classic'));assert.equal(normalizeRetroStats({...full,won:false,reason:'edge'}),null);assert.equal(normalizeRetroStats({...full,won:false,reason:'edge',wallsAdded:2}),null)
});

test('dynamic walls must preserve at least two exits per open tile, not merely one connected component',()=>{
 assert.ok(retroConnectedWalls([1]));assert.equal(retroSafeWalls([1]),false);assert.ok(retroSafeWalls(freshMazeWalls()));
 function freshMazeWalls(){return retroCreate('maze').walls}
 for(let i=1;i<=80;i++){const s=mazeWarning(i);assert.ok(retroSafeWalls([...s.walls,...s.warning]));}
})

test('1,000 deterministic warning seeds preserve two exits and never install over food',()=>{
 let installed=0,cancelled=0;
 for(let seed=1;seed<=1000;seed++){
  const s=mazeWarning(seed),b=mazeWarning(seed);assert.deepEqual(s.warning,b.warning);
  const pending=[...s.warning];assert.equal(pending.length,2);assert.ok(retroSafeWalls([...s.walls,...pending]));
  s.steps=s.wallAt-1;s.body=[202,201,200,199];s.dir=1;s.food={cell:seed%2?pending[0]:100,kind:'gold'};
  if(seed%2===0&&pending.includes(100))s.food.cell=101;
  retroStep(s);assert.equal(s.warning.length,0);assert.ok(retroSafeWalls(s.walls));
  if(seed%2){assert.equal(s.wallsAdded,0);cancelled++}else if(s.wallsAdded){assert.equal(s.wallsAdded,2);installed++}
 }
 assert.ok(installed>400&&cancelled===500)
});
test('all three speed curves remain ordered across levels and ice never produces zero or negative delay',()=>{
 for(const eaten of [0,4,12,24,48,120,380]){const samples=['easy','normal','turbo'].map(d=>{const s=retroCreate('wrap',d);s.eaten=eaten;return retroDelay(s)});assert.ok(samples[0]>samples[1]&&samples[1]>samples[2]);assert.ok(samples.every(n=>n>=82));for(const d of ['easy','normal','turbo']){const s=retroCreate('wrap',d);s.eaten=eaten;const n=retroDelay(s);s.slow=8;assert.equal(retroDelay(s),n+55)}}
})
