import test from 'node:test';
import assert from 'node:assert/strict';
import {HOCKEY_DT,HOCKEY_ARENAS,HOCKEY_SKILLS,HOCKEY_MODES,createHockey,stepHockey,hockeyTarget,hockeyResult,hockeyOptions,hockeyProjection,hockeyQualityCeiling,hockeyGuide,hockeyIntercept,faceoff} from '../arcade/hockey-core.mjs';
const live=(o={})=>{const g=createHockey({solo:false,...o},42);g.phase='play';g.countdown=0;return g};
const tick=(g,n)=>{for(let i=0;i<n&&g.phase!=='done';i++)stepHockey(g);};
test('three arenas, three skills, timed and goal modes, invalid configuration is sanitized',()=>{
 assert.equal(Object.keys(HOCKEY_ARENAS).length,3);assert.equal(Object.keys(HOCKEY_SKILLS).length,3);assert.equal(Object.keys(HOCKEY_MODES).length,3);assert.deepEqual(hockeyOptions({arena:'evil',skill:'bad',mode:'x',goal:99,view:'x'}),{arena:'ice',skill:'normal',mode:'goals',goal:5,solo:true,view:'top'});
 const g=createHockey({solo:false},8);assert.equal(g.countdown,3);tick(g,359);assert.equal(g.phase,'faceoff');tick(g,1);assert.equal(g.phase,'play');assert.ok(g.puck.vy>0);assert.equal(g.activeTime,0);
});
test('center goals credit the opposite team only, switch serve to conceder and no duplicate points',()=>{
 for(const d of [-1,1]){const g=live();Object.assign(g.puck,{x:0,y:78*d,vx:0,vy:190*d});stepHockey(g);const i=d===1?0:1;assert.equal(g.score[i],1);assert.equal(g.score[1-i],0);assert.equal(g.phase,'faceoff');assert.equal(g.serveSide,d);assert.equal(g.stats[i].goals,1);assert.equal(g.stats[1-i].conceded,1);tick(g,60);assert.equal(g.score[i],1);}
});
test('side and closed end walls, physical post and high-speed ricochet cannot escape or score falsely',()=>{
 const g=live();Object.assign(g.puck,{x:45.9,y:0,vx:240,vy:0});stepHockey(g);assert.ok(g.puck.x<=46&&g.puck.vx<0);assert.deepEqual(g.score,[0,0]);
 const h=live();Object.assign(h.puck,{x:31,y:70.9,vx:0,vy:240});stepHockey(h);assert.ok(h.puck.y<=71&&h.puck.vy<0);assert.equal(h.score[0],0);
 const q=live();Object.assign(q.puck,{x:22,y:69,vx:0,vy:240});tick(q,4);assert.ok(q.puck.vy<=0);assert.deepEqual(q.score,[0,0]);assert.ok(q.events.some(e=>e.kind==='wall'&&e.wall==='post'));
});
test('paddles can never cross center, teleport, escape table or accept invalid target',()=>{
 const g=live();for(const [i,m] of g.paddles.entries()){assert.equal(hockeyTarget(g,i,999,-m.side*999),true);assert.equal(m.tx,40.5);assert.equal(Math.abs(m.ty),9.5);assert.ok(m.x===0);assert.equal(hockeyTarget(g,i,NaN,1),false);}
 tick(g,1);for(const p of g.paddles)assert.ok(Math.hypot(p.x,p.y-p.side*55)<=178/120+1e-9);
 tick(g,100);for(const p of g.paddles){assert.ok(Math.abs(p.x)<=40.5&&p.y*p.side>=9.5&&p.y*p.side<=65.5)}
});
test('moving paddle transfers momentum, cap keeps disc speed <=240 and registers a save',()=>{
 const g=live();const m=g.paddles[1];m.x=0;m.y=55;m.tx=0;m.ty=9.5;Object.assign(g.puck,{x:0,y:42.5,vx:0,vy:120});stepHockey(g);assert.ok(g.puck.vy<0);assert.ok(Math.hypot(g.puck.vx,g.puck.vy)<=240);assert.ok(g.stats[1].hits>=1);assert.ok(g.stats[1].shots>=1);assert.ok(g.stats[1].saves>=1);
});
test('bank shot credited only to last striker and no bank credit across a new touch',()=>{
 const g=live();g.lastTouch=1;g.bankSince=1;Object.assign(g.puck,{x:0,y:-78,vx:0,vy:-220});stepHockey(g);assert.equal(g.score[1],1);assert.equal(g.stats[1].bankGoals,1);
 const h=live();h.lastTouch=0;h.bankSince=2;Object.assign(h.puck,{x:0,y:-78,vx:0,vy:-220});stepHockey(h);assert.equal(h.stats[1].bankGoals,0);
});
test('timed game freezes clock on faceoff, ties stay ties, final goal at deadline counts once',()=>{
 const g=createHockey({solo:false,mode:'quick'},12);tick(g,360);assert.equal(g.remaining,60);g.remaining=HOCKEY_DT;Object.assign(g.puck,{x:45,y:0,vx:7,vy:0});stepHockey(g);assert.equal(g.phase,'done');assert.equal(g.remaining,0);assert.equal(g.winner,null);assert.equal(hockeyResult(g).win,null);assert.deepEqual(g.score,[0,0]);assert.equal(stepHockey(g),false);
 const h=live({mode:'quick'});h.remaining=HOCKEY_DT;Object.assign(h.puck,{x:0,y:-78,vx:0,vy:-180});stepHockey(h);assert.equal(h.phase,'done');assert.equal(h.winner,1);assert.equal(hockeyResult(h).score,250);
});
test('goal mode ends exactly on 3/5/7, clean sheet true only for winner, max active time draw is allowed',()=>{
 for(const n of [3,5,7]){const g=live({goal:n});g.score[1]=n-1;Object.assign(g.puck,{x:0,y:-78,vx:0,vy:-180});stepHockey(g);assert.equal(g.winner,1);assert.equal(g.score[1],n);assert.equal(g.reason,'goals');assert.equal(hockeyResult(g).clean,true);assert.equal(hockeyResult(g,0).clean,false);assert.equal(hockeyResult(g).score,n*100+150);}
 const g=live();g.activeTime=180-HOCKEY_DT;stepHockey(g);assert.equal(g.reason,'limit');assert.equal(g.winner,null);
});
test('stalled puck is not artificially accelerated or awarded, alternating neutral faceoff',()=>{
 const g=live();g.puck.vx=0;g.puck.vy=0;tick(g,289);assert.equal(g.phase,'faceoff');assert.deepEqual(g.score,[0,0]);assert.equal(g.serveSide,-1);assert.ok(g.events.some(e=>e.kind==='stall'));
});
test('inverse screen transform is exact for portrait, landscape, both cameras and keyboard vectors',()=>{
 for(const [w,h] of [[320,420],[375,510],[390,640],[740,235],[1360,740]])for(const angle of [false,true]){const P=hockeyProjection(w,h,w>h*1.15,angle);for(const x of [-50,-19,0,39,50])for(const y of [-75,-20,0,31,75]){const p=P.point(x,y),q=P.world(...p);assert.ok(Math.abs(q.x-x)<1e-9&&Math.abs(q.y-y)<1e-9);assert.ok(p[0]>=0&&p[0]<=w&&p[1]>=0&&p[1]<=h)}assert.deepEqual(P.vector(1,0),P.land?{x:-0,y:1}:{x:1,y:0});}
});
test('predicted intercept reflects both bands and rejects unreachable opposite approach',()=>{
 assert.equal(hockeyIntercept({x:0,y:0,vx:0,vy:-100},-52),0);
 assert.ok(hockeyIntercept({x:43,y:0,vx:90,vy:-100},-52)<20);
 assert.ok(Math.abs(hockeyIntercept({x:-43,y:0,vx:-90,vy:-100},-52))<=46);
});
test('identical seed and fixed-step input produce identical full JSON through every game mode',()=>{
 for(const arena of Object.keys(HOCKEY_ARENAS))for(const skill of Object.keys(HOCKEY_SKILLS)){const a=createHockey({arena,skill,mode:'quick'},307),b=JSON.parse(JSON.stringify(a));for(let i=0;i<1800;i++){if(i%20===0){const x=Math.sin(i*.04)*32,y=35+Math.cos(i*.03)*18;hockeyTarget(a,1,x,y);hockeyTarget(b,1,x,y)}stepHockey(a);stepHockey(b)}assert.deepEqual(a,b);}
});
test('random aggressive inputs remain finite and inside physical bounds over 40 matches',()=>{
 for(let seed=1;seed<=40;seed++){const g=createHockey({solo:false,goal:7},seed);let r=seed;for(let i=0;i<2000&&g.phase!=='done';i++){if(i%10===0){for(let p=0;p<2;p++){r=(Math.imul(r,1664525)+1013904223)>>>0;hockeyTarget(g,p,(r/2**32-.5)*180,(r%10000/10000-.5)*220)}}stepHockey(g);assert.ok(Number.isFinite(g.puck.x)&&Number.isFinite(g.puck.y)&&Number.isFinite(g.puck.vx)&&Number.isFinite(g.puck.vy));assert.ok(Math.abs(g.puck.x)<=50.1&&Math.abs(g.puck.y)<=82);assert.ok(Math.hypot(g.puck.vx,g.puck.vy)<=240.001);for(const p of g.paddles)assert.ok(Math.abs(p.x)<=40.501&&p.y*p.side>=9.499&&p.y*p.side<=65.501);assert.ok(g.events.length<=16)}}
});
import {normalizeHockeyStats,hockeyAchievementMedals,hockeyProgressDetail} from '../arcade/hockey-progress.mjs';
import {gameMedals,progressGameMedals} from '../arcade/levels.mjs';
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs';
import {mergeCloudRows} from '../arcade/cloud-profile.mjs';
test('only actual human movement participates, idle has no new-profile stats',()=>{
 const g=createHockey({solo:true,mode:'quick'},1);tick(g,2000);assert.equal(hockeyResult(g).participated,false);assert.equal(g.inputs[0],0);assert.equal(g.inputs[1],0);
 assert.ok(hockeyTarget(g,1,20,40));tick(g,240);assert.equal(hockeyResult(g).participated,true);assert.ok(g.inputs[1]>0);
});
test('hockey progress uses bounded private stats, recomputes win and score, five medals, old rows intact',()=>{
 const stats={rules:2,participated:true,arena:'ice',skill:'expert',mode:'quick',solo:true,goals:7,conceded:0,shots:11,saves:5,hits:20,bankGoals:3,longestRally:12,maxSpeed:212,seconds:60,win:false,score:1,privateName:'Never public'};
 const row={id:'h1',mode:'hockey',date:1000,kind:'solo',completed:true,final:true,score:999999,total:80,correct:0,accuracy:true,win:false,hockeyStats:stats};
 const old={...row,id:'h0',score:400};delete old.hockeyStats;
 const next=[row,{...row,id:'h2',hockeyStats:{...stats,arena:'neon'}},{...row,id:'h3',hockeyStats:{...stats,arena:'wood'}},old,{...row,id:'bad',hockeyStats:{...stats,participated:false}}];
 const rows=mergeProfileRows([],next,2000);assert.equal(rows.length,4);const good=rows.find(x=>x.id==='h1');assert.equal(good.score,850);assert.equal(good.win,true);assert.equal(good.total,7);assert.equal(good.accuracy,false);assert.ok(!Object.hasOwn(good.hockeyStats,'privateName'));assert.equal(rows.find(x=>x.id==='h0').score,400);
 const publicGame=profileSummary(rows,true).bestGames[0];assert.equal(publicGame.hockeyGoals,21);assert.equal(publicGame.hockeyArenaCount,3);assert.equal(publicGame.hockeyBanks,9);assert.ok(!Object.hasOwn(publicGame,'hockeyArenas'));assert.equal(hockeyAchievementMedals(publicGame).length,5);assert.ok(gameMedals(progressGameMedals(rows)[0]).some(x=>x.name.includes('Tour de pistas')));assert.match(hockeyProgressDetail(good.hockeyStats),/Glaciar azul · Rojo 7 : 0 Azul/);
 const legacy={...good};delete legacy.hockeyStats;assert.deepEqual(mergeCloudRows([legacy],rows).find(x=>x.id==='h1').hockeyStats,normalizeHockeyStats(stats));
});
import {createMemoryProfileDB,profileAPI,publicProfile} from '../hosting/profiles.mjs';
import {createCloudProfile} from '../arcade/cloud-profile.mjs';
import {upsertProgress,readProgress} from '../arcade/progress.mjs';
test('actual profile API restores hockey on another device, opt-out hides aggregate and preserves owner',async()=>{
 const db=createMemoryProfileDB(),newStore=()=>{const m=new Map();return{get:(k,d)=>m.get(k)??d,set:(k,v)=>m.set(k,structuredClone(v)),remove:k=>m.delete(k)}};
 const aStore=newStore(),bStore=newStore();
 const request=async(path,data,auth)=>{const req=new Request('https://game.local/api/'+path,{method:data?'POST':'GET',headers:{'Content-Type':'application/json',...(auth?{Authorization:'Bearer '+auth}:{})},body:data?JSON.stringify(data):undefined});const res=await profileAPI(req,db);assert.ok(res.ok,await res.clone().text());return res.json()};
 const a=createCloudProfile({store:aStore,request,online:()=>true});a.configure({name:'Hockey QA integral',shareProgress:true});
 const stats={rules:2,participated:true,arena:'neon',skill:'normal',mode:'quick',solo:true,goals:3,conceded:2,shots:9,saves:4,hits:14,bankGoals:2,longestRally:8,maxSpeed:230,seconds:60,opponent:'no publicar'};
 upsertProgress({id:'hockey-real-1',mode:'hockey',kind:'solo',date:Date.now(),score:450,total:5,correct:0,streak:0,completed:true,final:true,win:true,hockeyStats:stats},aStore);await a.sync();await a.refresh();
 const b=createCloudProfile({store:bStore,request,online:()=>true});await b.recover(a.recoveryCredential);assert.equal(readProgress(bStore)[0].hockeyStats.goals,3);assert.equal(readProgress(bStore)[0].hockeyStats.opponent,undefined);
 const p=await publicProfile(db,a.credential);assert.equal(p.summary.bestGames[0].hockeyGoals,3);assert.ok(!Object.hasOwn(p.summary.bestGames[0],'hockeyArenas'));
 a.configure({name:'Hockey QA integral',shareProgress:false});await a.sync();const hidden=await publicProfile(db,a.credential);assert.equal(hidden.summary,null);assert.equal(readProgress(aStore)[0].hockeyStats.goals,3);
});
test('rapid moving paddle and puck cannot tunnel, duplicate contacts cannot mint repeated shots',()=>{
 const g=live();const m=g.paddles[1];m.x=0;m.y=55;m.tx=0;m.ty=10;Object.assign(g.puck,{x:0,y:39.5,vx:0,vy:240});tick(g,4);assert.ok(g.puck.vy<0);assert.ok(g.stats[1].hits>=1&&g.stats[1].hits<=2);assert.ok(g.puck.y<m.y);
});

test('seeded initial serve is balanced exactly over 100 consecutive seeds, goal possession is fair',()=>{const count=[0,0];for(let seed=1;seed<=100;seed++){const g=createHockey({solo:false},seed);count[g.serveSide>0?1:0]++;assert.equal(g.score[0]+g.score[1],0);}assert.deepEqual(count,[50,50]);});

test('adaptive raster quality limits low-end, reduced-motion and capable devices explicitly',()=>{assert.equal(hockeyQualityCeiling({cores:2,memory:8}),1.25);assert.equal(hockeyQualityCeiling({cores:8,memory:2}),1.25);assert.equal(hockeyQualityCeiling({cores:8,memory:12,reduced:true}),1.25);assert.equal(hockeyQualityCeiling({cores:8,memory:8}),2);});
test('simultaneous center pinch is neutral, both counted and puck cleared instead of favoring array order',()=>{
 const g=live();for(const p of g.paddles){p.x=0;p.y=p.side*13.1;p.tx=0;p.ty=p.side*9.5}Object.assign(g.puck,{x:0,y:0,vx:0,vy:0,spin:0});stepHockey(g);
 assert.ok(g.events.some(e=>e.kind==='clash'));assert.equal(g.lastTouch,null);assert.equal(g.stats[0].hits,1);assert.equal(g.stats[1].hits,1);assert.ok(Math.abs(g.puck.vx)>0);assert.deepEqual(g.score,[0,0]);assert.ok(Math.abs(g.puck.x)<=46);assert.ok(Math.hypot(g.puck.vx,g.puck.vy)<=240);
});
test('mirrored local players have symmetric physics, opposite goals and identical speed across 80 seeds',()=>{
 for(let seed=1;seed<=80;seed++){
 const a=createHockey({solo:false,mode:'quick'},seed),b=JSON.parse(JSON.stringify(a));b.serveSide=-a.serveSide;
 for(let t=0;t<1400;t++){
  if(t%16===0)for(let i=0;i<2;i++){const side=i===0?-1:1,x=Math.sin(seed*.3+t*.05+i*.8)*38,y=side*(30+Math.cos(t*.031+seed+i)*20);hockeyTarget(a,i,x,y);hockeyTarget(b,1-i,x,-y);}
  stepHockey(a);stepHockey(b);
  assert.equal(a.phase,b.phase);assert.deepEqual(a.score,[b.score[1],b.score[0]]);
  for(const [x,y] of [[a.puck.x,b.puck.x],[a.puck.y,-b.puck.y],[a.puck.vx,b.puck.vx],[a.puck.vy,-b.puck.vy],[a.puck.spin,-b.puck.spin]])assert.ok(Math.abs(x-y)<1e-6,`seed ${seed} step ${t}: ${x} != ${y}`);
 }
 }
});

test('easy-mode free-flight guide reflects the band and leaves physical state unchanged',()=>{const p={x:44,y:5,vx:90,vy:90,spin:0},before={...p},v=hockeyGuide(p);assert.ok(v.length>3);assert.ok(v.every(q=>Math.abs(q.x)<=46&&q.y<=71));assert.ok(v.at(-1).x<v[0].x);assert.deepEqual(p,before);assert.deepEqual(hockeyGuide({...p,vy:-80}),[]);});
