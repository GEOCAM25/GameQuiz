// Rules v2 extend Ludo without changing an already running legacy board.
export const LUDO_RULES=2;
export const LUDO_VARIANTS=Object.freeze({quick:{name:'Exprés',target:1,pieces:2,start:1},duo:{name:'Doble meta',target:2,pieces:3,start:1},classic:{name:'Clásico',target:4,pieces:4,start:0}});
export const LUDO_CPU=Object.freeze({easy:'Principiante',normal:'Estratega',hard:'Experto'});
export const LUDO_CLOCKS=Object.freeze([25,40,60]);
export const LUDO_THEMES=Object.freeze({club:'Club Prisma',wood:'Madera dorada',neon:'Neón'});
export const ludoVariant=v=>Object.hasOwn(LUDO_VARIANTS,v)?v:'quick'
export const ludoCPU=v=>Object.hasOwn(LUDO_CPU,v)?v:'normal'
export const ludoTheme=v=>Object.hasOwn(LUDO_THEMES,v)?v:'club'
export const ludoTarget=g=>g?.rules===LUDO_RULES?LUDO_VARIANTS[ludoVariant(g.variant)].target:g?.quick?1:4
export const ludoClock=v=>LUDO_CLOCKS.includes(+v)?+v:25
// Rejection sampling eliminates modulo bias; injected source only for offline unit tests.
export function ludoUniform(sides=6,word=()=>globalThis.crypto.getRandomValues(new Uint32Array(1))[0]){
 if(!Number.isInteger(sides)||sides<2||sides>6)throw Error('Número de caras inválido.')
 const ceiling=Math.floor(0x100000000/sides)*sides;
 while(true){const x=word();if(Number.isInteger(x)&&x>=0&&x<ceiling)return 1+x%sides}
}
export function ludoSettings(v={}){
 return {rules:LUDO_RULES,variant:ludoVariant(v.variant),difficulty:ludoCPU(v.ludoDifficulty),theme:ludoTheme(v.ludoTheme),seconds:ludoClock(v.ludoSeconds),blockades:v.ludoBlockades===true,threeSixes:v.ludoThreeSixes===true,randomStart:v.ludoStart==='random'};
}
export function ludoSeatStats(){return {humanRolls:0,humanMoves:0,autoMoves:0,autoRolls:0,cpuRolls:0,cpuMoves:0,sixes:0,exits:0,captures:0,captured:0,goals:0,blocked:0,bonuses:0,distance:0}}
export function ludoParticipated(seat){return !!(seat?.stats&&(seat.stats.humanRolls>0||seat.stats.humanMoves>0))}

// Shared-device play puts the actual opening player nearest the viewer, even when drawn randomly.
export function ludoInitialColor(state,autoSeat=true){const g=state.ludo;return state.settings?.pass&&autoSeat?g.seats[g.turn]?.color:g.seats.find(p=>p.id===state.me)?.color}
