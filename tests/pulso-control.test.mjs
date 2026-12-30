import test from 'node:test'
import assert from 'node:assert/strict'
import {stick,snapAxis} from '../arcade/stick.mjs'
import {channelFor} from '../arcade/pulse-channels.mjs'
import {stream} from '../arcade/pulse-list.mjs'
import {launch,cluster} from '../arcade/pulse-rules.mjs'
test('Pulso · canales distintos y estables para todo el catálogo',()=>{
 const ids=stream,channels=ids.map(channelFor)
 assert.equal(new Set(channels.map(c=>c.name)).size,ids.length)
 assert.equal(new Set(channels.map(c=>c.image)).size,ids.length)
 for(const id of ['fireflies','hoops','gems','reef'])assert.ok(stream.includes(id))
})
test('Gemas · unir vecinas sin saltar de una fila a otra',()=>{
 assert.deepEqual(cluster([0,1,1,1,0,1],2,3).sort(),[1,2,5])
 assert.deepEqual(cluster([0,0,0,0],0,2).sort(),[0,1,2,3])
})
test('Canasta · trayectoria contraria al arrastre, con potencia limitada',()=>{
 assert.ok(launch(-20,100).vx>0)
 assert.ok(launch(10,100).vy<launch(10,40).vy)
 assert.ok(Math.abs(launch(0,200).vy-launch(0,108).vy)<1e-9)
 const shot=launch(-17,100)
 assert.ok(Array.from({length:120},(_,i)=>i/100).some(t=>Math.abs(435+shot.vy*t+570*t*t-180)<3&&shot.vy+1140*t>0))
})
test('Cruza el caos · centro estable y cambio de eje sin oscilaciones',()=>{
 assert.equal(snapAxis(7,4,100),null)
 assert.equal(snapAxis(13,17,100),'y')
 assert.equal(snapAxis(18,17,100,'y'),'y')
 assert.equal(snapAxis(27,17,100,'y'),'x')
 assert.equal(snapAxis(6,6,100,'x'),null)
})
test('Cruza el caos · arrastre desde el pulgar, segundo dedo y suelta fuera del área',t=>{
 const prev=[globalThis.window,globalThis.document]
 globalThis.window=new EventTarget();globalThis.document=new EventTarget()
 t.after(()=>{[globalThis.window,globalThis.document]=prev})
 const el=Object.assign(new EventTarget(),{getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),style:{},firstChild:{style:{}},classList:{add(){},remove(){}}})
 const ctl=new AbortController(),values=[]
 stick(el,ctl.signal,(x,y,cancel)=>values.push([x,y,cancel]),true)
 const fire=(target,name,x,y,id=1)=>target.dispatchEvent(Object.assign(new Event(name),{pointerId:id,button:0,clientX:x,clientY:y}))
 fire(el,'pointerdown',65,49);assert.equal(values[0][0],0)
 fire(document,'pointermove',65,-10);assert.equal(values.at(-1)[1],-1)
 fire(document,'pointerup',20,20,2);assert.equal(values.length,2)
 fire(document,'pointerup',65,-10);assert.deepEqual(values.at(-1),[0,0,false])
 fire(el,'pointerdown',5,53);assert.equal(values.at(-1)[0],-1)
 fire(document,'pointercancel',5,53);assert.deepEqual(values.at(-1),[0,0,true]);ctl.abort()
})
