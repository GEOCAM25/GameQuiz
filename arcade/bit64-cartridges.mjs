// Original homebrew assembled in-browser; no external ROM or media.
function assembler(){
 const bytes=[],labels=new Map(),fixes=[]
 const op=(...words)=>{for(const word of words){if(!Number.isInteger(word)||word<0||word>65535)throw Error('Opcode inválido');bytes.push(word>>8,word&255)}}
 const at=name=>{if(labels.has(name))throw Error('Etiqueta duplicada');labels.set(name,512+bytes.length)}
 const ref=(prefix,name)=>{fixes.push([bytes.length,name]);op(prefix)}
 const data=(...values)=>bytes.push(...values)
 const finish=()=>{for(const [offset,name] of fixes){const address=labels.get(name);if(!address||address>=4096)throw Error('Etiqueta inválida');bytes[offset]|=address>>8;bytes[offset+1]=address&255}if(bytes.length>3584)throw Error('ROM demasiado grande');return Uint8Array.from(bytes)}
 return {op,at,j:name=>ref(0x1000,name),call:name=>ref(0x2000,name),i:name=>ref(0xa000,name),data,finish}
}
export function mazeCartridge(){
 const {op,at,j,call,i,data,finish}=assembler()
 // V0,V1 player; V2,V3 previous; V8 completed, V9 lives; V4-7 directions.
 op(0x6002,0x610e,0x6800,0x6903,0x6404,0x6506,0x6602,0x6708)
 at('loop');op(0x8200,0x8310)
 op(0xe4a1,0x70fe,0xe5a1,0x7002,0xe6a1,0x71fe,0xe7a1,0x7102)
 op(0x40fe,0x6000,0x4040,0x603e,0x41fe,0x6100,0x4120,0x611e)
 call('draw');i('player');op(0xd012,0x3f00);j('bump')
 // Exit spans y=14..17, reached when the whole player is clear of walls.
 op(0x403c);j('exitY');j('wait')
 at('exitY');op(0x410e);j('won');op(0x4110);j('won');j('wait')
 at('won');op(0x7801,0x6a06,0xfa18,0x4803,0x00fd,0x6002,0x610e);j('wait')
 at('bump');op(0x8020,0x8130);call('draw');i('player');op(0xd012,0x6a02,0xfa18)
 at('wait');op(0x6a05,0xfa15)
 at('delay');op(0xfa07,0x3a00);j('delay');j('loop')
 at('draw');op(0x00e0)
 // Three different passages. Bars never overlap.
 i('wall');op(0x4801);j('reverse');op(0x4802);j('middle');
 op(0x6c0e,0x6d00,0xdcdf,0x6d0f,0xdcd7,0x6c1c,0x6d0a,0xdcdf,0x6d19,0xdcd7,0x6c2a,0x6d00,0xdcdf,0x6d0f,0xdcd7,0x6c34,0x6d0a,0xdcdf,0x6d19,0xdcd7);j('flagDraw')
 at('reverse');op(0x6c0e,0x6d0a,0xdcdf,0x6d19,0xdcd7,0x6c1c,0x6d00,0xdcdf,0x6d0f,0xdcd7,0x6c2a,0x6d0a,0xdcdf,0x6d19,0xdcd7,0x6c34,0x6d00,0xdcdf,0x6d0f,0xdcd7);j('flagDraw')
 at('middle');op(0x6c0e,0x6d00,0xdcd8,0x6d14,0xdcdc,0x6c1c,0x6d00,0xdcdf,0x6d0f,0xdcd7,0x6c2a,0x6d0a,0xdcdf,0x6d19,0xdcd7,0x6c34,0x6d00,0xdcd8,0x6d14,0xdcdc)
 at('flagDraw')
 // Goal flag away from the final player coordinate; no collision on approach.
 i('flag');op(0x6c3a,0x6d0c,0xdcd7,0x00ee)
 at('wall');data(...Array(15).fill(0xc0))
 at('player');data(0xc0,0xc0)
 at('flag');data(0xfc,0,0,0,0,0,0xfc)
 return finish()
}
export function radarCartridge(){
 const {op,at,j,i,data,finish}=assembler()
 // Remember up to six digits (1..4). V8 score, V9 lives, VA sequence length.
 op(0x6800,0x6903,0x6a01)
 at('round');op(0x6e00,0x6b00)
 at('show');op(0xc003,0x7001,0x6c00,0x8cb0);i('sequence');op(0xfc1e,0xf055)
 // Render the target as a large-enough centered glyph; blank separates repeats.
 // V0 generated digit, V1/V2 draw coordinates.
 // Enlarge every original 4×5 glyph to an 8×10 pixel sprite.
 op(0x00e0,0x8d00,0x8dde,0x8dde,0x8dde,0x8c00,0x8cce,0x8dc4,0x7df6);i('largeDigits');op(0xfd1e,0x611c,0x620b,0xd12a,0x6d24,0xfd15)
 at('showWait');op(0xfd07,0x3d00);j('showWait')
 op(0x00e0,0x6d0c,0xfd15)
 at('blankWait');op(0xfd07,0x3d00);j('blankWait')
 op(0x7b01,0x5ba0);j('show')
 // Four corners indicate input phase. Wait for release after each answer.
 op(0x6e01,0x6b00);i('ready');op(0x611c,0x620b,0xd12a)
 at('input');op(0xf30a,0x6c00,0x8cb0);i('sequence');op(0xfc1e,0xf065)
 op(0x5030);j('wrong');op(0x6d04,0xfd18)
 at('release');op(0xe3a1);j('release');op(0x7b01,0x5ba0);j('input')
 op(0x88a4,0x7a01,0x4a07,0x00fd);j('round')
 at('wrong');op(0x79ff,0x6d09,0xfd18,0x4900,0x00fd)
 at('wrongRelease');op(0xe3a1);j('wrongRelease');j('round')
 at('ready');data(0xc3,0xc3,0,0,0x3c,0x3c,0,0,0xc3,0xc3)
 at('largeDigits')
 for(const rows of [[0x20,0x60,0x20,0x20,0x70],[0xf0,0x10,0xf0,0x80,0xf0],[0xf0,0x10,0xf0,0x10,0xf0],[0x90,0x90,0xf0,0x10,0x10]]){
  for(const row of rows){let wide=0;for(let x=0;x<4;x++)if(row&(0x80>>x))wide|=0xc0>>(x*2);data(wide,wide)}
 }
 at('sequence');data(0,0,0,0,0,0)
 return finish()
}
export const bit64Games=Object.freeze([
 Object.freeze({id:'stars',name:'Caza estrellas',icon:'★',description:'Mueve la nave y recoge 15 estrellas antes de perder las 3 vidas.',goal:15,keys:[4,6]}),
 Object.freeze({id:'meteors',name:'Evita los meteoros',icon:'☄',description:'Esquiva 15 meteoros. No dejes que alcancen tu nave.',goal:15,keys:[4,6]}),
 Object.freeze({id:'maze',name:'Laberinto de luz',icon:'▦',description:'Recorre los cuatro pasadizos alternando arriba y abajo. Cruza la salida 3 veces; chocar solo te detiene.',goal:3,keys:[2,4,6,8]}),
 Object.freeze({id:'radar',name:'Memoria radar',icon:'◈',description:'Mira los números del 1 al 4 y repite su orden cuando se encienda el símbolo. Hasta 6 números.',goal:21,keys:[1,2,3,4]}),
])
