import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePlayers,seedPositions,createTournament,bracketFor,updateMatchScore,reopenMatch,scoreboardUpdate,tournamentSummary} from '../arcade/tournament-tool.mjs';

test('nombres únicos y validados; permite tildes y distingue apellidos',()=>{
 assert.deepEqual(parsePlayers(' Ricardo  Soto\n\nÁlvarez\n  Patricio Soto '),['Ricardo Soto','Álvarez','Patricio Soto']);
 assert.throws(()=>parsePlayers('Uno'),/2 y 32/);
 assert.throws(()=>parsePlayers(' Matías\nmATias '),/repetido/);
 assert.throws(()=>parsePlayers('a\n'+ 'x'.repeat(49)),/48/);
 assert.throws(()=>createTournament(['A','B'],5));
});

test('todos los tamaños de 2 a 32 tienen pases libres y un campeón legítimo',()=>{
 for(let n=2;n<=32;n++){
  const names=Array.from({length:n},(_,i)=>`P${i+1}`);let t=createTournament(names,3),b=bracketFor(t);
  assert.equal(new Set(seedPositions(b.size)).size,b.size);
  const first=b.rounds[0];assert.equal(first.filter(m=>m.bye).length,b.size-n);
  let wins=0;
  while(!b.champion){const m=b.rounds.flat().find(m=>m.ready&&!m.complete);assert.ok(m,`torneo bloqueado para ${n}`);
   t=updateMatchScore(t,m.id,0,1);assert.equal(bracketFor(t).rounds.flat().find(x=>x.id===m.id).complete,false);
   t=updateMatchScore(t,m.id,0,1);b=bracketFor(t);wins++;assert.ok(wins<=n-1);}
  assert.equal(wins,n-1);assert.ok(names.includes(b.champion));assert.match(tournamentSummary(t),/Campeón:/);
 }
});

test('el cuadro protege duelos pendientes y completados, corrección invalida solo dependientes',()=>{
 let t=createTournament(['A','B','C','D','E','F','G','H']);
 assert.throws(()=>updateMatchScore(t,'1:0',0,1),/todavía/);
 t=updateMatchScore(t,'0:0',0,1);assert.throws(()=>updateMatchScore(t,'0:0',1,1),/terminó/);
 for(let i=1;i<4;i++)t=updateMatchScore(t,`0:${i}`,0,1);
 t=updateMatchScore(t,'1:0',0,1);t=updateMatchScore(t,'1:1',0,1);t=updateMatchScore(t,'2:0',0,1);
 assert.ok(bracketFor(t).champion);
 t=reopenMatch(t,'0:0');assert.equal(t.scores['1:0'],undefined);assert.equal(t.scores['2:0'],undefined);assert.deepEqual(t.scores['1:1'],[1,0]);assert.equal(bracketFor(t).champion,null);
 t=updateMatchScore(t,'0:0',1,1);assert.equal(bracketFor(t).rounds[1][0].sides[0],'H');
 assert.throws(()=>reopenMatch(t,'1:0'));
});

test('marcador no permite negativos ni superar 9999; pasos de 1 a 3',()=>{
 assert.deepEqual(scoreboardUpdate([0,5],0,-1),[0,5]);assert.deepEqual(scoreboardUpdate([0,5],1,-3),[0,2]);
 assert.deepEqual(scoreboardUpdate([9998,0],0,3),[9999,0]);assert.deepEqual(scoreboardUpdate([0,0],1,2),[0,2]);
 assert.throws(()=>scoreboardUpdate([0,0],2,1));assert.throws(()=>scoreboardUpdate([0,0],0,4));
});
