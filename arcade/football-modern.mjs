// Original stadium and CPU settings. All values are validated on the room server.
export const FOOTBALL_RULES=2;
export const FOOTBALL_ARENAS=Object.freeze({
 copa:{name:'Estadio Copa',icon:'🏟️',sky:'#b8e8ff',turf:['#238b4b','#35aa5d'],base:'#203b63',stand:['#566adb','#34438f'],trim:'#f9ca45',crowd:['#fec65e','#f39866','#9bafff','#edfff2'],light:'#fff4b8'},
 night:{name:'Noche neón',icon:'🌃',sky:'#252451',turf:['#187963','#24977a'],base:'#141c3b',stand:['#3a4289','#28275e'],trim:'#5ee8fe',crowd:['#90f1ff','#ff8cce','#d7b0ff','#fff8bd'],light:'#8cdbff'},
 coast:{name:'Bahía del Sol',icon:'🌴',sky:'#ffc690',turf:['#529b48','#68b65d'],base:'#276c7e',stand:['#e69a54','#b76348'],trim:'#ffe1a4',crowd:['#fff1bf','#8fe6c3','#ffd59a','#ef8f82'],light:'#ffe7ae'}
});
export const FOOTBALL_CPU=Object.freeze({
 easy:{name:'Aficionado',speed:.80,reaction:500,tackle:1.35,shootRange:9,passPressure:2.2,aimSpread:5.6},
 normal:{name:'Competitivo',speed:.92,reaction:320,tackle:1.64,shootRange:11,passPressure:3.2,aimSpread:3.4},
 hard:{name:'Profesional',speed:1.03,reaction:150,tackle:1.90,shootRange:14,passPressure:4.2,aimSpread:1.15}
});
export function footballArena(value){return Object.hasOwn(FOOTBALL_ARENAS,value)?value:'copa'}
export function footballDifficulty(value){return Object.hasOwn(FOOTBALL_CPU,value)?value:'normal'}
export function footballTeamPreference(value){return value===0||value===1?value:null}
export function footballCameraInput(dx,dz,wide=false,reverse=false){
 // Rotate screen direction with the camera view, not with the roster order.
 const x=wide?dz:dx,z=wide?-dx:dz,sign=reverse?-1:1;return{dx:x*sign,dz:z*sign}
}
// Prefer a teammate in the facing direction with a clear passing lane.
// Segment obstruction penalizes risky passes without making them impossible.
export function footballPassTarget(seats,player){
 if(!player||!Array.isArray(seats))return null;
 const opponents=seats.filter(p=>p.team!==player.team),allies=seats.filter(p=>p.id!==player.id&&p.team===player.team);
 const rank=p=>{const dx=p.x-player.x,dz=p.z-player.z,dist=Math.hypot(dx,dz);if(dist<.15)return 1000;const dot=(dx*(player.fx||0)+dz*(player.fz||0))/dist;let risk=0;
  for(const o of opponents){const t=Math.max(0,Math.min(1,((o.x-player.x)*dx+(o.z-player.z)*dz)/(dist*dist))),gap=Math.hypot(o.x-(player.x+dx*t),o.z-(player.z+dz*t));if(t>.05&&gap<2.4)risk+=(2.4-gap)*(t>.9?2.5:3.5);}
  return dist*.75-dot*4+risk+(dist>22?(dist-22)*1.5:0)
 };
 return allies.sort((a,b)=>rank(a)-rank(b)||a.slot-b.slot||a.id.localeCompare(b.id))[0]||null
}
