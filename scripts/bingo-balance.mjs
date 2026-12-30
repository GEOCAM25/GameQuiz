// Reproducible QA simulation only. Production cards and balls use crypto.
import {createMatch,addPlayer,begin,seeded,tick,gameAction} from '../arcade/engine.mjs'
import {bingoSettings,startModernBingo,cardStatus} from '../arcade/bingo-modern.mjs'
const games=Number(process.argv[2])||40,rows=[]
function simulate(seed,format,difficulty,interval){
 const settings={mode:'bingo',...bingoSettings({bingoFormat:format,bingoCards:2,bingoCaller:'auto',bingoInterval:interval,bingoRivals:2,bingoDifficulty:difficulty})}
 const r=createMatch({code:'SOLO',seed,settings})
 addPlayer(r,{id:'human',name:'Jugador'},0)
 for(let i=0;i<2;i++){const p=addPlayer(r,{id:'cpu'+i,name:'CPU '+i},0);p.bingoCPU=true}
 begin(r,0);const rand=seeded(seed);startModernBingo(r,0,n=>Math.floor(rand()*n))
 const act=(a,t)=>gameAction(r,r.players[0],{type:'bingo',roundId:r.bingo.roundId,...a},t)
 let nextHuman=1000,claimAt=null,claimKind=null,claimCard=null
 for(let t=0;t<1e6&&r.phase==='bingo';t+=100){
  tick(r,t);if(r.phase!=='bingo')break
  const b=r.bingo
  if(b.claim?.ids.includes('human'))continue
  if(t>=nextHuman){
   nextHuman=t+850+Math.floor(rand()*200)
   let marked=false
   for(const n of b.called){const c=b.cards.human.findIndex((card,i)=>card.flat().includes(n)&&!b.marks.human[i].includes(n));if(c>=0){act({kind:'mark',card:c,number:n,marked:true},t);marked=true;break}}
   if(marked)claimAt=null
  }
  const st=b.cards.human.map((c,i)=>cardStatus(c,b.marks.human[i],b.called,format))
  const kind=b.claim?.kind??(!b.lineWinners.length&&st.some(s=>s.line)?'line':st.some(s=>s.full)?'bingo':null)
  const c=kind==='line'&&!b.lineWinners.length?st.findIndex(s=>s.line):kind==='bingo'?st.findIndex(s=>s.full):-1
  if(c<0){claimAt=null;continue}
  if(claimAt===null||claimKind!==kind||claimCard!==c){claimAt=t+400;claimKind=kind;claimCard=c}
  else if(t>=claimAt){act({kind,card:c},t);claimAt=null}
 }
 return {mine:r.bingo.winners.includes('human'),tie:r.bingo.winners.length>1,exhausted:r.bingo.winners.length===0,balls:r.bingo.called.length,mark:r.bingo.manual.human}
}
for(const format of [30,75,90])for(const interval of [3,5])for(const difficulty of ['easy','normal','hard']){
 let mine=0,tie=0,end=0,balls=0,mark=0
 for(let i=1;i<=games;i++){const s=simulate(12345+i,format,difficulty,interval);mine+=s.mine;tie+=s.tie;end+=s.exhausted;balls+=s.balls;mark+=s.mark}
 rows.push({format,sec:interval,cpu:difficulty,games,humanBingo:mine,ties:tie,noWinner:end,averageBalls:+(balls/games).toFixed(1),humanMarkers:+(mark/games).toFixed(1)})
}
console.table(rows)
if(rows.some(r=>r.noWinner>0))console.warn('Hay partidas sin reclamación válida: revisar ritmo y dificultad.')
