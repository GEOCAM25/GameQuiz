import test from 'node:test'
import assert from 'node:assert/strict'
import {machine,bit64Rom,bit64Key,bit64Themes} from '../arcade/pulse-retro.mjs'
import {bit64Games} from '../arcade/bit64-cartridges.mjs'
const routes=[
 [[2,24],[16,24],[16,4],[30,4],[30,24],[44,24],[44,4],[56,4],[56,14],[60,14]],
 [[2,4],[16,4],[16,24],[30,24],[30,4],[44,4],[44,24],[56,24],[56,14],[60,14]],
 [[16,14],[16,24],[30,24],[30,4],[44,4],[44,14],[60,14]],
]
test('Bit 64 · all original cartridges are distinct valid local byte arrays',()=>{
 assert.equal(bit64Games.length,4);const roms=bit64Games.map(g=>bit64Rom(g.id));assert.equal(new Set(roms.map(b=>Buffer.from(b).toString('hex'))).size,4);for(const b of roms){assert.ok(b instanceof Uint8Array&&b.length>=2&&b.length<=3584);assert.ok(machine(b))}assert.throws(()=>bit64Rom('unknown'));assert.equal(bit64Themes.length,3)
})
test('Bit 64 · three maze routes can be completed with direction controls',()=>{
 const m=machine(bit64Rom('maze'));m.frame(45)
 for(let stage=0;stage<3;stage++){
  for(const [x,y] of routes[stage]){
   for(let t=0;t<1000;t++){const [a,b]=m.v;if(a===x&&b===y)break;m.keys.fill(0);m.keys[a<x?6:a>x?4:b<y?8:2]=1;m.frame();if(m.v[8]>stage)break}
   m.keys.fill(0);for(let i=0;i<8;i++)m.frame()
   if(m.v[8]>stage)break
   assert.deepEqual([...m.v.slice(0,2)],[x,y])
  }
  assert.equal(m.v[8],stage+1)
 }
 assert.equal(m.halted,true);assert.equal(m.v[9],3)
})
test('Bit 64 · walls block movement without subtracting lives',()=>{
 const m=machine(bit64Rom('maze'));m.frame(45);m.keys[6]=1;for(let i=0;i<150;i++)m.frame();m.keys.fill(0);for(let i=0;i<10;i++)m.frame();assert.equal(m.v[0],12);assert.equal(m.v[1],14);assert.equal(m.v[8],0);assert.equal(m.v[9],3)
})
function radar(seed,correct=true){
 const rom=bit64Rom('radar');let x=seed>>>0,seq=[],seen=[],last=-1,held=false,taps=0
 const m=machine(rom,{rng:()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;const val=x/4294967296;seq.push((Math.floor(val*256)&3)+1);return val}})
 for(let i=0;i<25000&&!m.halted;i++){
  const wait=rom[m.pc-512]===0xf3&&rom[m.pc-511]===0x0a
  m.keys.fill(0)
  if(m.v[10]!==last){last=m.v[10];seen=[]}
  if(wait&&!held){
   const k=correct?seq[seq.length-m.v[10]+seen.length]:0
   assert.ok(k>=0&&k<=4);m.keys[k]=1;seen.push(k);taps++;held=true
  }else if(!wait)held=false
  m.frame()
 }
 return {m,taps}
}
test('Bit 64 · radar memory length increases and all 21 prompts can be answered',()=>{
 for(let i=0;i<60;i++){const {m,taps}=radar(i);assert.equal(m.halted,true);assert.equal(m.v[8],21);assert.equal(m.v[9],3);assert.equal(taps,21)}
})
test('Bit 64 · repeated wrong radar keys end the game instead of looping',()=>{
 const {m,taps}=radar(5,false);assert.equal(m.halted,true);assert.equal(m.v[8],0);assert.equal(m.v[9],0);assert.equal(taps,3)
})
test('Bit 64 · validates program bytes and rejects undefined opcode variants',()=>{
 for(const r of [null,{},[],[0,256],[1,-1],[NaN,0],[1,1.5],new Uint16Array([0,0])])assert.throws(()=>machine(r),/CHIP-8/)
 for(const r of [[0x50,1],[0x90,1],[0xd0,0],[0x80,8],[0xe0,0],[0xf0,0],[0,0]])assert.throws(()=>machine(r).frame(),/incompatible/)
})
test('Bit 64 · memory bounds and stack underflow/overflow are checked',()=>{
 for(const r of [[0xaf,0xff,0xf0,0x33],[0xaf,0xff,0xf1,0x55],[0xaf,0xff,0xf1,0x65],[0xaf,0xff,0xd0,0x12],[0,0xee],[0x22,0],[0x1f,0xff]])assert.throws(()=>machine(r).frame(60),/incompatible/)
})
test('Bit 64 · timers independent of CPU speed and work capped at 60 instructions',()=>{
 for(const speed of [1,8,14,24,60,999,Infinity]){const m=machine([0x60,0x3c,0xf0,0x15,0xf0,0x18,0x12,0x06]);for(let i=0;i<3;i++)m.tick();assert.equal(m.delay,60);assert.equal(m.beep,true);for(let i=0;i<60;i++)m.frame(speed);assert.equal(m.delay,0);assert.equal(m.beep,false)}
 const m=machine([0x70,1,0x12,0]);m.frame(1000000);assert.equal(m.v[0],30)
})
test('Bit 64 · compatibility switch changes shift and memory transfer behavior',()=>{
 const r=[0x60,8,0x61,3,0x80,0x16,0,0xfd]
 for(const quirks of ['modern','vip']){const m=machine(r,{quirks});m.frame();assert.equal(m.v[0],quirks==='vip'?1:4);assert.equal(m.v[15],quirks==='vip'?1:0)}
})
test('Bit 64 · PC keys map safely without overriding hex of local cartridges',()=>{
 for(const [key,code] of [['ArrowLeft',4],['ArrowRight',6],['ArrowUp',2],['ArrowDown',8],['a',4],['W',2],['d',6],['s',8],['F',15],['9',9]])assert.equal(bit64Key(key),code)
 assert.equal(bit64Key('a',true),10);assert.equal(bit64Key('d',true),13);assert.equal(bit64Key('ArrowLeft',true),-1);assert.equal(bit64Key('Enter'),-1)
})
test('Bit 64 · local records are isolated by profile and cartridge, never imported ROMs',async()=>{
 const {bit64Record}=await import('../arcade/pulse-retro.mjs');const items=new Map(),store={getItem:k=>items.get(k),setItem:(k,v)=>items.set(k,v)}
 assert.equal(bit64Record(store,'ana','stars',15),15);assert.equal(bit64Record(store,'ana','stars',2),15);assert.equal(bit64Record(store,'bob','stars'),0);assert.equal(bit64Record(store,'ana','radar'),0);assert.equal(bit64Record(store,'ana','own',255),0);assert.equal(items.size,1);assert.equal(bit64Record(store,'ana','stars',999),15);assert.equal(bit64Record(store,'bob','stars',NaN),0)
})
