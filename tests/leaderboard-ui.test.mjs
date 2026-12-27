import test from 'node:test';
import assert from 'node:assert/strict';
import {rankingHTML,rankingRowsHTML} from '../arcade/leaderboard.mjs';
import {MODES} from '../arcade/catalog.mjs';
test('all games and local duel selectable in the rankings',()=>{
 const html=rankingHTML('golf');
 for(const m of [...MODES,{id:'duel'}])assert.ok(html.includes('value="'+m.id+'"'));
 assert.match(html,/value="golf" selected/);
 assert.match(html,/Top 20 mundial/);
});
test('twenty rows maximum, own player mark and arbitrary names safely escaped',()=>{
 const players=Array.from({length:30},(_,i)=>({rank:i+1,name:i===0?'<script>evil</script>':i===1?'Ricardo':'Player '+i,look:{character:'c1'},score:1000-i,wins:2,completed:4}));
 const html=rankingRowsHTML({players},'Ricardo');
 assert.equal((html.match(/class="ranking-row /g)||[]).length,20);
 assert.ok(html.includes('&lt;script&gt;evil&lt;/script&gt;'));
 assert.ok(!html.includes('<script>evil</script>'));
 assert.ok(html.includes('rank-you">Tú'));
 assert.ok(!html.includes('Player 20'));
 assert.match(rankingRowsHTML({players:[]}),/Aún no hay jugadores/);
});
