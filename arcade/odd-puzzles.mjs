// Original, platform-independent symbols. IDs are stable for replay links.
// Every pair changes geometry as well as (occasionally) color.
export const ODD_THEMES=Object.freeze([
 {id:'orbit',name:'Órbita',icon:'🪐',pairs:[['planet-ring','planet-moon'],['rocket-fin','rocket-window'],['star-five','star-four'],['comet-tail','comet-double'],['satellite-left','satellite-up'],['moon-crescent','moon-half'],['ufo-dome','ufo-flat'],['orbit-dot','orbit-two']]},
 {id:'garden',name:'Jardín',icon:'🌱',pairs:[['leaf-tip','leaf-split'],['flower-four','flower-five'],['cactus-one','cactus-two'],['mushroom-dot','mushroom-two'],['tulip-open','tulip-closed'],['sprout-left','sprout-right'],['tree-round','tree-triangle'],['berry-one','berry-two']]},
 {id:'machines',name:'Robots',icon:'🤖',pairs:[['bot-round','bot-square'],['bot-one','bot-two'],['bot-aerial','bot-ears'],['gear-six','gear-eight'],['battery-full','battery-half'],['chip-dot','chip-cross'],['bolt-one','bolt-two'],['switch-left','switch-right']]},
 {id:'shapes',name:'Geometría',icon:'◇',pairs:[['gem-triangle','gem-square'],['gem-pentagon','gem-hexagon'],['ring-one','ring-double'],['arrow-up','arrow-right'],['cross-plus','cross-x'],['tiles-three','tiles-four'],['bars-up','bars-down'],['eye-horizontal','eye-vertical']]},
 {id:'island',name:'Isla',icon:'🏝️',pairs:[['shell-left','shell-right'],['boat-one','boat-two'],['fish-left','fish-right'],['wave-one','wave-two'],['anchor-round','anchor-square'],['flag-left','flag-right'],['sun-six','sun-eight'],['mountain-one','mountain-two']]},
 {id:'treasure',name:'Tesoro',icon:'💎',pairs:[['key-one','key-two'],['chest-round','chest-square'],['coin-star','coin-cross'],['crown-three','crown-four'],['lock-closed','lock-open'],['shield-up','shield-down'],['diamond-one','diamond-two'],['hourglass-top','hourglass-bottom']]},
 {id:'letters',name:'Letras',icon:'🔤',pairs:[['letter-M','letter-N'],['letter-E','letter-F'],['letter-P','letter-R'],['letter-C','letter-G'],['letter-L','letter-I'],['letter-S','letter-Z'],['letter-V','letter-Y'],['letter-Q','letter-O']]},
 {id:'numbers',name:'Códigos',icon:'🔢',pairs:[['digit-6','digit-9'],['digit-3','digit-8'],['digit-14','digit-41'],['digit-55','digit-56'],['digit-21','digit-12'],['digit-72','digit-27'],['digit-28','digit-82'],['digit-18','digit-13']]}
]);
export const ODD_LEVELS=Object.freeze([{name:'Explorador',size:3,start:0},{name:'Detective',size:4,start:4},{name:'Analista',size:5,start:8},{name:'Ojo de águila',size:6,start:12}]);
export const oddHash=x=>{let h=2166136261;for(const c of String(x))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
function random(seed){let x=seed>>>0;return()=>{x=(x+0x6D2B79F5)>>>0;let t=x;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,seed){const r=random(seed),copy=[...a];for(let i=copy.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy}
export function oddTheme(id){return ODD_THEMES.find(t=>t.id===id)||ODD_THEMES[0]}
export function oddLevel(n){return Math.max(0,Math.min(ODD_LEVELS.length-1,Math.floor(n/4)))}
export function oddBoard(seed,n){
 if(!Number.isSafeInteger(n)||n<0)throw Error('Reto inválido.');
 const level=oddLevel(n),{size,start}=ODD_LEVELS[level],cycle=Math.floor(n/ODD_THEMES.length);
 const order=shuffle(ODD_THEMES,oddHash(seed+':themes-v3'));
 const theme=order[(n%order.length+cycle)%order.length];
 const pairCycle=Math.floor(cycle/theme.pairs.length),pairOrder=shuffle(theme.pairs,oddHash(seed+':symbols:'+theme.id+(pairCycle?':'+pairCycle:'')));
 if(pairCycle){const previous=shuffle(theme.pairs,oddHash(seed+':symbols:'+theme.id+(pairCycle>1?':'+(pairCycle-1):'')));if(pairOrder[0]===previous.at(-1))[pairOrder[0],pairOrder[1]]=[pairOrder[1],pairOrder[0]];}
 const pair=pairOrder[cycle%pairOrder.length];
 const reverse=random(oddHash(seed+':flip:'+n))()>=.5;
 // A seeded position permutation makes guesses at the last answer useless.
 // Each cell is visited once per position cycle, even at 6x6.
 const cells=Array.from({length:size*size},(_,i)=>i),positionCycle=Math.floor((n-start)/cells.length);
 const positions=shuffle(cells,oddHash(seed+':cell:'+size+(positionCycle?':'+positionCycle:'')));
 if(positionCycle){const previous=shuffle(cells,oddHash(seed+':cell:'+size+(positionCycle>1?':'+(positionCycle-1):'')));if(positions[0]===previous.at(-1))[positions[0],positions[1]]=[positions[1],positions[0]];}
 const answer=positions[(n-start)%positions.length];
 return {board:n,size,level,theme:theme.id,label:theme.name,bonus:(n+1)%5===0,tiles:Array.from({length:size*size},(_,i)=>pair[i===answer?(reverse?0:1):(reverse?1:0)]),answer};
}
export function oddAccuracy(correct,wrong){const attempts=correct+wrong;return attempts?Math.round(correct/attempts*100):null}
export function oddRank(rows,id){const own=rows.find(r=>r.id===id&&!r.left);return own?1+rows.filter(r=>!r.left&&r.score>own.score).length:null}
