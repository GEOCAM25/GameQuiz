import test from 'node:test'
import assert from 'node:assert/strict'
import {BOWL_OIL,BOWL_BALLS,BOWL_FORMATS,modernBowlSettings,modernBowlScore,bowlPreview,simulateModernBowl,modernBowlLane,settleModernBowlLane,modernBotShot,bowlFrames,bowlSplit} from '../arcade/bowling-modern.mjs'
import {BOWLING_MESHES} from '../arcade/bowling-models.mjs'
import {normalizeBowlingStats,bowlingStatsOf,bowlingProgressDetail,accumulateBowlingStats,bowlingAchievementMedals} from '../arcade/bowling-progress.mjs'
import {createMatch,addPlayer,begin,tick,gameAction,snapshot,validSettings} from '../arcade/engine.mjs'
import {roomProgress} from '../arcade/progress.mjs'
import {mergeCloudRows} from '../arcade/cloud-profile.mjs'
const cfg=modernBowlSettings({bowlingCPU:0, bowlingVariant:'quick'}),shot={x:8,angle:0,power:.85,spin:0},make=(count=1,settings={},code=count===1?'SOLO':'AAAAA')=>{const r=createMatch({code,seed:37,settings:{mode:'bowling',bowlingRules:2,bowlingCPU:0,bowlingVariant:'quick',...settings}});for(let i=0;i<count;i++)addPlayer(r,{id:'p'+i,name:'Test '+i},0);begin(r,0);return r}
const play=(r,i,controls,at)=>{let l=r.bowling.lanes['p'+i];gameAction(r,r.players[i],{type:'bowling',seq:l.seq,...controls},at);return l.shot.readyAt+1}
test('three valid tenpin lengths and options are gated while legacy settings stay valid',()=>{
 for(const [v,n] of [['quick',3],['half',5],['classic',10]]){const r=make(1,{bowlingVariant:v});assert.equal(r.bowling.total,n);assert.equal(bowlFrames(r.bowling.settings),n)}
 const x=validSettings({mode:'bowling',bowlingRules:2,bowlingVariant:'half',bowlingOil:'sport',bowlingBall:'heavy',bowlingTheme:'neon',bowlingCPU:3,bowlingDifficulty:'hard',bowlingTime:120,bowlingBumpers:true});assert.equal(x.bowlingVariant,'half');assert.equal(x.bowlingBall,'heavy');assert.equal(x.bowlingTheme,'neon');assert.ok(x.bowlingBumpers)
 const old=createMatch({code:'SOLO',settings:{mode:'bowling',bowlingVariant:'quick'}});addPlayer(old,{id:'p',name:'P'},0);begin(old,0);assert.equal(old.bowling.rules,undefined)
})
test('official 300, spare 150, final bonus and unresolved strike values',()=>{assert.equal(modernBowlScore(Array.from({length:10},(_,i)=>i===9?[10,10,10]:[10]),10).score,300);assert.equal(modernBowlScore(Array.from({length:10},(_,i)=>i===9?[5,5,5]:[5,5]),10).score,150);assert.deepEqual(modernBowlScore([[10],[7,3],[6,2]],3).values,[20,36,44]);assert.deepEqual(modernBowlScore([[10],[],[]],3).values,[null,null,null])})
test('all 9 combinations: pocket strikes, mirrored shots and deterministic replay',()=>{
 for(const ball of Object.keys(BOWL_BALLS))for(const oil of Object.keys(BOWL_OIL)){const set={bowlingBall:ball,bowlingOil:oil},a=simulateModernBowl(1023,shot,set),b=simulateModernBowl(1023,{...shot,x:-8},set);assert.equal(a.knocked,10,ball+oil);assert.equal(b.knocked,a.knocked);assert.deepEqual(a,simulateModernBowl(1023,shot,set));assert.ok(a.frames.every(f=>f.length===43&&f.every(Number.isFinite)));assert.equal(a.first.id,0);assert.ok(a.duration>=700&&a.duration<=7500)}
})
test('oil and weight change hook/velocity; mirrored spin reflects lane',()=>{
 const a={x:0,angle:0,power:.7,spin:.72},dry=bowlPreview(a,{bowlingOil:'dry'}),sport=bowlPreview(a,{bowlingOil:'sport'});assert.ok(dry.deck>sport.deck)
 const light=bowlPreview(a,{bowlingBall:'light'}),heavy=bowlPreview(a,{bowlingBall:'heavy'});assert.ok(light.speed>heavy.speed)
 const mirror=bowlPreview({...a,spin:-.72},{bowlingOil:'dry'});assert.ok(Math.abs(dry.deck+mirror.deck)<.001)
})
test('trajectory predicts first impact, gutter and assisted bounce',()=>{
 const a={x:38,angle:.12,power:.85,spin:0},plain=bowlPreview(a,cfg),gutter=simulateModernBowl(1023,a,cfg);assert.ok(plain.gutter);assert.ok(gutter.gutter);assert.equal(gutter.knocked,0)
 const assisted=bowlPreview(a,{...cfg,bowlingBumpers:true}),hit=simulateModernBowl(1023,a,{...cfg,bowlingBumpers:true});assert.ok(!assisted.gutter&&assisted.bounces>0);assert.ok(!hit.gutter&&hit.bounces>0)
 const normal=bowlPreview(shot,cfg),strike=simulateModernBowl(1023,shot,cfg);assert.ok(Math.abs(normal.deck-strike.first.x)<1)
})
test('reject nonsensical settings, malformed controls, future and duplicate actions',()=>{
 const r=make();for(const a of [{...shot,x:43},{...shot,angle:.151},{...shot,power:NaN},{...shot,spin:1.1}])assert.throws(()=>simulateModernBowl(1023,a,cfg),/Ajusta/);assert.throws(()=>simulateModernBowl(1024,shot,cfg),/Estado/)
 assert.throws(()=>gameAction(r,r.players[0],{type:'bowling',seq:99,...shot},1),/Espera/);play(r,0,shot,1);assert.throws(()=>play(r,0,shot,2),/Espera/)
})
test('bonus reset and conversions in final frame, including strike/partial/bonus',()=>{
 const l=modernBowlLane(0,3,cfg);l.index=2;settleModernBowlLane(l,{knocked:10,standing:0},1,cfg);assert.equal(l.standing,1023);settleModernBowlLane(l,{knocked:7,standing:7},2,cfg);assert.equal(l.standing,7);settleModernBowlLane(l,{knocked:3,standing:0},3,cfg);assert.ok(l.done);assert.deepEqual(l.frames[2],[10,7,3])
 const sp=modernBowlLane(0,3,cfg);sp.index=2;settleModernBowlLane(sp,{knocked:8,standing:384},1,cfg);settleModernBowlLane(sp,{knocked:2,standing:0},2,cfg);assert.equal(sp.standing,1023);settleModernBowlLane(sp,{knocked:10,standing:0},3,cfg);assert.equal(sp.stats.spares,1);assert.ok(sp.done)
})
test('recognized seven-ten split and conversion; timeouts do not create gutter or roll rewards',()=>{
 const l=modernBowlLane(0,3,cfg),mask=(1<<6)|(1<<9);assert.ok(bowlSplit(mask));assert.ok(!bowlSplit(mask|1));settleModernBowlLane(l,{knocked:8,standing:mask},1,cfg);assert.equal(l.stats.splits,1);settleModernBowlLane(l,{knocked:2,standing:0},2,cfg);assert.equal(l.stats.splitMade,1);settleModernBowlLane(l,{knocked:0,standing:1023,timeout:true},3,cfg);assert.equal(l.stats.timeouts,1);assert.equal(l.stats.gutters,0);assert.equal(l.stats.manual,2)
})
test('solo perfect rapid, records validated, private score and no fake victory',()=>{
 const r=make();let at=0;while(r.phase==='bowling'){at=play(r,0,shot,at+1);tick(r,at)}const s=snapshot(r,'p0',at),st=bowlingStatsOf(s);assert.equal(st.score,90);assert.equal(st.manual,5);assert.equal(st.strikes,5);assert.equal(st.win,null);assert.equal(roomProgress(s).score,90);assert.ok(bowlingProgressDetail(st).includes('5 strikes'));assert.ok(bowlingAchievementMedals(accumulateBowlingStats({},roomProgress(s))).some(x=>x.name==='Primer strike'))
 const invalid={...st,records:st.records.map((x,i)=>i?x:{...x,knocked:11})};assert.equal(normalizeBowlingStats(invalid),null);assert.equal(mergeCloudRows([roomProgress(s)],[roomProgress(s)]).length,1)
})
test('private settled replay can reconstruct exact animation with compact controls',()=>{
 const r=make(2);let at=play(r,0,shot,1),a=snapshot(r,'p0',1),b=snapshot(r,'p1',1);assert.ok(a.bowling.lane.shot.frames.length>0);assert.equal(b.bowling.lane.shot,null);assert.equal(b.bowling.lanes,undefined)
 tick(r,at);a=snapshot(r,'p0',at);const p=a.bowling.lane.lastReplay;assert.ok(p.controls);assert.equal(p.frames,undefined);assert.deepEqual(simulateModernBowl(p.standing,p.controls,r.bowling.settings).frames,simulateModernBowl(1023,shot,cfg).frames)
})
test('30 independent lanes with synchronized score and no fake win for AFK',()=>{
 const r=make(30);let t=10;for(let k=0;k<5;k++){let ends=[];for(let i=0;i<29;i++)ends.push(play(r,i,shot,t));t=Math.max(...ends);tick(r,t)}
 assert.equal(r.phase,'bowling');for(let i=0;i<6;i++){t+=76000;tick(r,t)}assert.equal(r.phase,'results');assert.equal(r.bowling.outcome.winners.length,29);assert.ok(r.bowling.outcome.tied);assert.equal(roomProgress(snapshot(r,'p29',t)),null)
})
test('solo CPU rivals play the same shot constraints and complete tournament',()=>{
 const r=make(1,{bowlingCPU:3,bowlingDifficulty:'normal'});let at=0;for(let i=0;i<5;i++){at=play(r,0,shot,at+1);tick(r,at)}for(let i=0;i<60&&r.phase==='bowling';i++){at+=3000;tick(r,at)}assert.equal(r.phase,'results');assert.equal(r.bowling.outcome.competitive,true);assert.equal(snapshot(r,'p0',at).bowling.board.length,4);assert.ok(Object.keys(r.bowling.lanes).filter(id=>id.startsWith('bowlbot')).every(id=>r.bowling.lanes[id].done))
})
test('Blender two LODs contain valid positions, indices and normals',()=>{for(const [name,lod] of Object.entries(BOWLING_MESHES)){assert.ok(lod.high.index.length>lod.low.index.length*3,name);for(const m of Object.values(lod)){assert.equal(m.position.length,m.normal.length);assert.ok(m.position.every(Number.isFinite));assert.ok(m.normal.every(Number.isFinite));assert.ok(m.index.every(i=>int(i,0,m.position.length/3-1)));assert.equal(m.index.length%3,0)}}function int(v,a,b){return Number.isInteger(v)&&v>=a&&v<=b}})
test('online group pause freezes a rolling ball and the lane clock for everyone',()=>{
 const r=make(2);const out=play(r,0,shot,1000),before=r.bowling.lanes.p0.shot.readyAt,deadline=r.bowling.lanes.p1.deadline;gameAction(r,r.players[1],{type:'pause'},1300);tick(r,9000);assert.ok(r.bowling.lanes.p0.shot);assert.equal(r.bowling.lanes.p0.shot.readyAt,before);assert.throws(()=>play(r,1,shot,9500),/pausada/)
 gameAction(r,r.players[1],{type:'resume'},10000);tick(r,12999);assert.ok(r.pause);tick(r,13000);assert.equal(r.pause,null);assert.equal(r.bowling.lanes.p0.shot.readyAt,before+11700);assert.equal(r.bowling.lanes.p1.deadline,deadline+11700);tick(r,out+11700);assert.equal(r.bowling.lanes.p0.frames[0][0],10);assert.throws(()=>gameAction(r,r.players[1],{type:'pause'},out+11701),/Ya usaste/)
})
test('a standing pin physically displaced by the first ball stays in position for the spare',()=>{
 const cfg=modernBowlSettings({bowlingVariant:'quick'}),l=modernBowlLane(0,3,cfg),first=simulateModernBowl(1023,{x:42,angle:0,power:.3,spin:0},cfg);const moved=first.positions.find(p=>p.id===8);assert.ok(moved&&Math.abs(moved.z-972.75)>.1)
 settleModernBowlLane(l,first,1,cfg);assert.deepEqual(l.positions,first.positions)
 const second=simulateModernBowl(l.standing,{x:14,angle:0,power:.75,spin:0},cfg,true,l.positions);assert.equal(second.frames[0][3+8*4],Math.round(moved.x*10)/10);assert.equal(second.frames[0][4+8*4],Math.round(moved.z*10)/10)
 settleModernBowlLane(l,second,2,cfg);assert.equal(l.positions,null);assert.deepEqual(l.lastReplay.positions,first.positions)
})
test('zero plus ten is a spare; bonus zero plus ten is displayed as slash',async()=>{
 const {bowlingMark}=await import('../arcade/bowling-modern.mjs'),l=modernBowlLane(0,3,cfg)
 settleModernBowlLane(l,{knocked:0,standing:1023,gutter:true},1,cfg);settleModernBowlLane(l,{knocked:10,standing:0},2,cfg)
 assert.equal(l.stats.strikes,0);assert.equal(l.stats.spares,1);assert.equal(bowlingMark(l.frames[0],1),'/')
 l.index=2;settleModernBowlLane(l,{knocked:10,standing:0},3,cfg);settleModernBowlLane(l,{knocked:0,standing:1023,gutter:true},4,cfg);settleModernBowlLane(l,{knocked:10,standing:0},5,cfg)
 assert.equal(l.stats.strikes,1);assert.equal(l.stats.spares,1);assert.equal(bowlingMark(l.frames[2],2),'/');assert.ok(l.done)
})
test('versioned bowling mark links preserve physics and hide sessions, reject impossible scores',async()=>{
 const {challengeURL,parseChallenge}=await import('../arcade/challenge.mjs'),r=make(1,{bowlingVariant:'half',bowlingOil:'sport',bowlingBall:'heavy',bowlingTheme:'neon',bowlingBumpers:true,bowlingTime:45});r.phase='results'
 const url=challengeURL('https://game.test/?room=SECRET&token=private#x','bowling',r,120),p=new URL(url);assert.equal(p.searchParams.get('marca'),'120');assert.equal(p.searchParams.get('room'),null);assert.equal(p.hash,'')
 const parsed=parseChallenge(url);assert.equal(parsed.config.target,120);assert.equal(parsed.config.bowlingVariant,'half');assert.equal(parsed.config.bowlingOil,'sport');assert.equal(parsed.config.bowlingBall,'heavy');assert.ok(parsed.config.bowlingBumpers);assert.equal(parsed.config.bowlingCPU,0)
 assert.equal(parseChallenge(url.replace('marca=120','marca=999')).config.target,undefined)
})
test('long disconnection retires the absent lane without a false competitive win',()=>{
 const r=make(2);let at=0;for(let i=0;i<5;i++){at=play(r,0,shot,at+1);tick(r,at)}
 r.players[1].connected=false;r.players[1].lastSeen=1;tick(r,100000);assert.equal(r.phase,'results');assert.ok(r.bowling.lanes.p1.retired)
 const a=snapshot(r,'p0',100000),b=snapshot(r,'p1',100000);assert.equal(a.bowling.outcome.competitive,false);assert.equal(roomProgress(a).win,null);assert.equal(roomProgress(b),null)
})
test('randomized full games in every configuration normalize without illegal pins or scores',async()=>{
 const {seeded}=await import('../arcade/engine.mjs');let games=0,rolls=0
 for(const format of ['quick','half','classic'])for(const oil of ['house','dry','sport'])for(const ball of ['light','medium','heavy'])for(const bumpers of [false,true])for(let seed=1;seed<=2;seed++){
  const settings=modernBowlSettings({bowlingVariant:format,bowlingOil:oil,bowlingBall:ball,bowlingBumpers:bumpers}),l=modernBowlLane(0,bowlFrames(settings),settings),rng=seeded(seed*1099)
  while(!l.done){const c={x:(rng()*2-1)*42,angle:(rng()*2-1)*.15,power:.2+rng()*.8,spin:rng()*2-1},r=simulateModernBowl(l.standing,c,settings,false,l.positions);assert.equal(r.standing&~l.standing,0);assert.ok(r.knocked>=0&&r.knocked<=10&&Number.isFinite(r.duration));settleModernBowlLane(l,r,0,settings);rolls++}
  const st=normalizeBowlingStats({rules:2,format,oil,ball,theme:'club',difficulty:'normal',solo:true,bumpers,ended:true,completed:true,win:null,records:l.records});assert.ok(st);assert.equal(st.score,modernBowlScore(l.frames,l.total).score);assert.ok(st.score<=l.total*30);games++
 }
 assert.equal(games,108);assert.ok(rolls>600)
})
