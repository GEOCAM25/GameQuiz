import {snakeModes,snakeSpeeds,freshSnake} from './snake.mjs'
import {RETRO_SIZE} from './snake-retro-core.mjs'
const int=(v,limit)=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=limit?v:null;
export function normalizeRetroStats(v){
 if(!v||v.rules!==2||v.participated!==true||!Object.hasOwn(snakeModes,v.mode)||!Object.hasOwn(snakeSpeeds,v.difficulty)||!['edge','wall','body','full'].includes(v.reason))return null
 const eaten=int(v.eaten,RETRO_SIZE-4),gold=int(v.gold,80),stars=int(v.stars,60),ice=int(v.ice,50),bestCombo=int(v.bestCombo,RETRO_SIZE),steps=int(v.steps,200000),turns=int(v.turns,200000),wallsAdded=int(v.wallsAdded,16),length=int(v.length,RETRO_SIZE),wraps=int(v.wraps,200000),bonusPoints=int(v.bonusPoints,RETRO_SIZE*15)
 if([eaten,gold,stars,ice,bestCombo,steps,turns,wallsAdded,length,wraps,bonusPoints].includes(null)||turns<1||steps<3||eaten>steps||turns>steps||wraps>steps||length!==eaten+4||bestCombo>eaten||bestCombo===0&&eaten>0||wallsAdded%2||wallsAdded>Math.floor(eaten/4)*2||v.mode!=='maze'&&wallsAdded||v.mode!=='wrap'&&wraps)return null
 let expectedGold=0,expectedStar=0,expectedIce=0
 for(let i=1;i<=eaten;i++){if(i%5===0)expectedGold++;else if(v.mode!=='classic'&&i%9===0)expectedIce++;else if(v.mode!=='classic'&&i%7===0)expectedStar++}
 if(gold!==expectedGold||stars!==expectedStar||ice!==expectedIce||bonusPoints%5||v.mode==='classic'&&bonusPoints||bestCombo<3&&bonusPoints||bonusPoints>Math.max(0,eaten-2)*Math.min(15,Math.max(0,bestCombo-2)*5)||v.mode==='wrap'&&v.reason==='edge'||v.mode!=='maze'&&v.reason==='wall')return null
 const wallCount=freshSnake(v.mode).walls.length+wallsAdded,won=v.reason==='full'&&length+wallCount===RETRO_SIZE;
 if((v.won===true)!==won||v.reason==='full'&&!won||length+wallCount>RETRO_SIZE||length+wallCount===RETRO_SIZE&&!won)return null
 const points=eaten*10+gold*20+stars*10+ice*5+bonusPoints;if(v.points!==points)return null;
 return {rules:2,mode:v.mode,difficulty:v.difficulty,points,bonusPoints,eaten,gold,stars,ice,bestCombo,steps,turns,wallsAdded,length,wraps,won,reason:v.reason,participated:true,win:won?true:null,score:points}
}
export function retroProgressDetail(v){const s=normalizeRetroStats(v);return s?snakeModes[s.mode]+' · '+s.eaten+(s.eaten===1?' fruta':' frutas')+' · combo '+s.bestCombo:''}
export function accumulateRetroStats(a,row){const s=row?.completed?normalizeRetroStats(row.snakeRetroStats):null;if(!s)return a;a.retroBest=Math.max(a.retroBest||0,s.eaten);a.retroGold=(a.retroGold||0)+s.gold;a.retroCombo=Math.max(a.retroCombo||0,s.bestCombo);a.retroFull=!!a.retroFull||s.won;a.retroHigh=Math.max(a.retroHigh||0,s.points);a.retroModes=[...new Set([...(a.retroModes||[]),s.mode])].sort();a.retroModeCount=a.retroModes.length;return a}
export function retroAchievementMedals(g,pending=false){if(g?.mode!=='snake')return[];return [{mark:'🍏',name:'Recolector · 25 frutas en una partida',earned:g.retroBest>=25},{mark:'🟡',name:'Dorada · 10 manzanas doradas',earned:g.retroGold>=10},{mark:'⚡',name:'Combo veloz · 5 frutas seguidas',earned:g.retroCombo>=5},{mark:'🗺️',name:'Retro tour · 3 modos',earned:g.retroModeCount>=3},{mark:'🐍',name:'Serpiente infinita · tablero lleno',earned:!!g.retroFull}].filter(m=>pending||m.earned)}

export function retroBestTable(rows){
 const best={};
 if(!Array.isArray(rows))return best;
 for(const row of rows){if(row?.mode!=='snake'||!row.completed)continue;const s=normalizeRetroStats(row.snakeRetroStats);if(s){const key=s.mode+':'+s.difficulty;best[key]=Math.max(best[key]||0,s.score)}}
 return best
}
export function retroPersonalBest(rows,mode,difficulty){return retroBestTable(rows)[mode+':'+difficulty]||0}
export function retroProfileScope(value){return typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)?value.toLowerCase():'guest'}
export function retroProfileTransition(old,next,reason){old=retroProfileScope(old);next=retroProfileScope(next);return old===next?'same':old==='guest'&&next!=='guest'&&reason==='create'?'adopt':'switch'}
