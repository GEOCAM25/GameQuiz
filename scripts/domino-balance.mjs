// Reproducible one-round matches: first deal seeded, one CPU strategy per seat.
// Both strategies see only their own hand and public board, never hidden stock.
import {createMatch,addPlayer,gameAction,tick} from '../arcade/engine.mjs';
import {startModernDomino,modernDominoBotChoice} from '../arcade/domino-modern.mjs';
const rng=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const variants=['draw','block','teams'],levels=['easy','normal','hard'],sets=[6,9,10];
for(const max of sets)for(const variant of variants){
 const rounds=[];
 for(const skill of levels){let wins=0,ties=0,points=0,turns=0;const N=120;
 for(let i=0;i<N;i++){const seats=variant==='teams'?4:2,r=createMatch({code:'ABCDE',seed:i+1,settings:{mode:'domino',dominoRules:2,dominoMax:max,dominoSeats:seats,dominoFormat:'single',dominoVariant:variant,dominoDifficulty:skill}});for(let p=0;p<seats;p++)addPlayer(r,{id:'p'+p,name:'Player '+p},1000);startModernDomino(r,1000,rng(i+1));const g=r.domino;
 for(let j=0;j<500&&r.phase==='domino';j++){const id=g.turn,team=g.seats.find(s=>s.id===id).team,level=variant==='teams'?(team===0?skill:'normal'):(id==='p0'?skill:'normal');const saved=g.settings.dominoDifficulty;g.settings.dominoDifficulty=level;const a=modernDominoBotChoice(g,id,i+7);g.settings.dominoDifficulty=saved;gameAction(r,r.players.find(p=>p.id===id),{type:'domino',seq:g.seq,...a},1001+j)}
 if(!g.finished)throw Error('Mesa no terminó');if(g.outcome.tied)ties++;else if(g.winners.includes('p0'))wins++;points+=g.points.p0;turns+=g.turns;
 }
 rounds.push({skill,won:wins,ties,meanPoints:Math.round(points/N*10)/10,meanTurns:Math.round(turns/N*10)/10});
 }
 console.log(JSON.stringify({max,variant,rounds}));
}
