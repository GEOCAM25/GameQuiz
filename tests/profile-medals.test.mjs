import test from 'node:test'
import assert from 'node:assert/strict'
import {gameMedals,progressGameMedals,gameMedalsHTML} from '../arcade/levels.mjs'
import {profileShareURL,publicHTML} from '../arcade/leaderboard.mjs'
test('medals are earned by per-game completions/wins, not arbitrary score',()=>{
 assert.deepEqual(gameMedals({completed:0,wins:0,score:9999999}),[])
 assert.deepEqual(gameMedals({completed:1,wins:0}).map(x=>x.name),['Debut'])
 assert.deepEqual(gameMedals({completed:20,wins:10}).map(x=>x.name),['Debut','Constancia','Campeón','Maestro'])
 assert.equal(progressGameMedals([{mode:'trivia',completed:true,win:true},{mode:'trivia',completed:false},{mode:'pool',completed:true}]).find(x=>x.mode==='trivia').completed,1)
 assert.match(gameMedalsHTML({completed:5,wins:0}),/Constancia/)
})
test('public share link strips private room/query and fragment and escapes profile',()=>{
 const url=profileShareURL('https://geocam25.github.io/GameQuiz/?room=ABCDE&token=secret#private','Ricardo & Vale')
 const u=new URL(url);assert.equal(u.searchParams.get('perfil'),'Ricardo & Vale');assert.equal(u.searchParams.has('room'),false);assert.equal(u.searchParams.has('token'),false);assert.equal(u.hash,'')
 assert.doesNotMatch(publicHTML({name:'<img onerror=bad>',summary:{played:1,completed:1,wins:1,bestGames:[]}}),/<img onerror/)
 assert.match(publicHTML({name:'Privado',summary:null}),/no comparte/)
})

test('floor achievements use privacy-safe verified game metrics, omit forfeits and survive cloud record merge',async()=>{
 const {normalizeFloorStats,floorProgressDetail}=await import('../arcade/floor-progress.mjs');
 const {mergeProfileRows,profileSummary}=await import('../hosting/profiles.mjs');
 const {progressGameMedals,gameMedals}=await import('../arcade/levels.mjs');
 const stats=(map,ms,landings=3,forfeit=false)=>({map,survivalMs:ms,tiles:40,jumps:4,landings,forfeit,privateName:'not shared'});
 const base={mode:'floor',date:1000,kind:'solo',score:90,total:1,correct:0,completed:true,final:true,win:false};
 const rows=[{...base,id:'a',floorStats:stats('glacier',21500)},{...base,id:'b',floorStats:stats('lava',16500)},{...base,id:'c',floorStats:stats('galaxy',17000)},{...base,id:'forfeit',floorStats:stats('lava',60000,4,true)}];
 assert.equal(normalizeFloorStats({...rows[0].floorStats,map:'__proto__'}),null);
 assert.deepEqual(normalizeFloorStats({map:'lava',survivalMs:90000,tiles:999,jumps:4,landings:500,forfeit:false,private:'x'}),{map:'lava',survivalMs:60000,tiles:361,jumps:4,landings:4,forfeit:false});
 const merged=mergeProfileRows([],rows,50000);assert.ok(merged.every(r=>!Object.hasOwn(r.floorStats,'privateName')));
 const publicGame=profileSummary(merged,true).bestGames.find(g=>g.mode==='floor');
 assert.equal(publicGame.floorBestMs,21500);assert.equal(publicGame.floorBestLandings,3);assert.equal(publicGame.floorMapsCount,3);assert.ok(!Object.hasOwn(publicGame,'floorMaps'));
 const local=progressGameMedals(merged).find(g=>g.mode==='floor');assert.equal(local.floorMapsCount,3);
 const names=gameMedals(publicGame).map(m=>m.name);assert.ok(names.some(n=>n.includes('Superviviente'))&&names.some(n=>n.includes('Saltador'))&&names.some(n=>n.includes('Explorador')));
 assert.match(floorProgressDetail({...stats('lava',1000,1),tiles:1}),/1 loseta · 1 aterrizaje/);
});

test('vote leaderboard presents participation without advertising winners or exposing individual ballots',async()=>{
 const {rankingRowsHTML,gameMedalsSection,publicHTML}=await import('../arcade/leaderboard.mjs');
 const data={mode:'vote',players:[{name:'QA Amigos',score:80,wins:0,completed:1,look:{character:'c1'}}]};
 const html=rankingRowsHTML(data);assert.match(html,/pts de participación/);assert.match(html,/1 junta terminada/);assert.doesNotMatch(html,/victorias/);
 const section=gameMedalsSection([{mode:'vote',completed:1,wins:0,voteBestComplete:8,voteTotalParticipations:8,votePackCount:1}]);
 assert.match(section,/Sin ganadores/);assert.match(section,/Presente/);assert.match(section,/Maratón de amigos/);
 const profile=publicHTML({name:'QA Amigos',summary:{played:1,completed:1,wins:0,bestGames:[{mode:'vote',score:80,wins:0,completed:1,voteBestComplete:8,voteTotalParticipations:8,votePackCount:1}]}});
 assert.match(profile,/Sin ganadores/);assert.match(profile,/8 votos válidos/);
});

test('snake medals display meaningful private aggregate records on public opt-in profiles',async()=>{
 const {gameMedalsSection,publicHTML}=await import('../arcade/leaderboard.mjs');
 const stats={mode:'snake-online',completed:3,wins:1,score:550,serpentBestFood:15,serpentGold:4,serpentBestLength:19,serpentMapCount:3,serpentFlawless:true};
 const own=gameMedalsSection([stats]);assert.match(own,/15 frutas/);assert.match(own,/Rey de la cosecha/);assert.match(own,/Cazador dorado/);assert.match(own,/Escamas intactas/);assert.match(own,/Explorador de arenas/);
 const shared=publicHTML({name:'QA Serpiente',summary:{played:3,completed:3,wins:1,bestGames:[stats]}});assert.match(shared,/3\/3 arenas/);assert.doesNotMatch(shared,/serpentStats|opponent/);
});

test('cross medallas list the four fair goal-related achievements without coordinate details',async()=>{
 const {gameMedalsSection,publicHTML}=await import('../arcade/leaderboard.mjs');
 const g={mode:'cross',completed:3,wins:1,score:14000,crossBest:24,crossBestClean:25,crossRouteCount:3,crossFastestMs:22000,crossFlawless:true};
 const markup=gameMedalsSection([g]);assert.match(markup,/24\/24/);assert.match(markup,/Llegué a la meta/);assert.match(markup,/Corredor relámpago/);assert.match(markup,/Intacto/);assert.match(markup,/Explorador urbano/);
 assert.match(publicHTML({name:'Cruce QA',summary:{completed:3,wins:1,bestGames:[g]}}),/3\/3 rutas/);
});

test('Salto Turbo medals and opt-in public aggregates are displayed without private proofs',async()=>{
 const {gameMedalsSection,publicHTML}=await import('../arcade/leaderboard.mjs')
 const g={mode:'race',completed:2,wins:1,score:5000,saltoRaces:9,saltoQualified:6,saltoClean:2,saltoPads:12,saltoSaves:8,saltoCups:1,saltoExpert:0}
 const own=gameMedalsSection([g]);assert.match(own,/6 metas/);assert.match(own,/Primera meta · Ganado/);assert.match(own,/Experto supersónico · Pendiente/)
 const shared=publicHTML({name:'Turbo QA',summary:{completed:2,wins:1,bestGames:[g]}});assert.match(shared,/6 metas/);assert.doesNotMatch(shared,/"proof"|"keys"/)
})

test('Bowling v2 shows six pending/earned medals without private shot controls',async()=>{
 const {gameMedalsSection,publicHTML}=await import('../arcade/leaderboard.mjs'),g={mode:'bowling',completed:3,wins:1,score:500,bowlRolls:35,bowlStrikes:13,bowlSpares:11,bowlSplitMade:1,bowlClean:2,bowlHigh:208,bowlPerfect:0}
 const own=gameMedalsSection([g]);assert.match(own,/13 strikes/);assert.match(own,/Primer strike · Ganado/);assert.match(own,/Club de 200 · Ganado/);assert.match(own,/Partida perfecta · Pendiente/)
 const shared=publicHTML({name:'Bowling QA',summary:{completed:3,wins:1,bestGames:[g]}});assert.match(shared,/208 récord normal/);assert.doesNotMatch(shared,/controls|positions/)
})
