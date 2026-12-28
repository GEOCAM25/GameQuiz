import test from 'node:test'
import assert from 'node:assert/strict'
import {steeringInput,placeInRace,progressPercent,bindSteering} from '../arcade/track-controls.mjs'

test('dos teclas o dedos pueden alternar sin soltar la dirección anterior',()=>{
 const seen=[],input=steeringInput(d=>seen.push(d))
 input.press('KeyA',-1);input.press(3,1);input.release(3)
 input.press('KeyD',1);input.release('KeyA');input.clear()
 assert.deepEqual(seen,[-1,1,-1,1,0])
})
test('deslizar sobre las dos flechas cambia de dirección y cancelar no deja el volante girado',()=>{
 const seen=[],buttons=[-1,1].map(dir=>({dataset:{steer:dir},classList:{toggle(){}},getBoundingClientRect:()=>dir<0?{right:60}:{left:70},setPointerCapture(){}}))
 const [left]=buttons
 const before=[globalThis.window,globalThis.document]
 try{
  globalThis.window={};globalThis.document={}
  bindSteering(buttons,(el,type,fn)=>el[type]=fn,()=>true,d=>seen.push(d))
  const pointer={button:0,pointerId:5,preventDefault(){}}
  left.pointerdown(pointer)
  left.pointermove({...pointer,clientX:64})
  left.pointermove({...pointer,clientX:72})
  left.pointercancel(pointer)
  left.lostpointercapture(pointer)
  left.pointermove({...pointer,clientX:48})
  left.pointerdown(pointer)
  window.blur()
  assert.deepEqual(seen,[-1,1,0,-1,0])
 }finally{[globalThis.window,globalThis.document]=before}
})
test('la posición excluye el fantasma y tiene en cuenta las penalizaciones al llegar',()=>{
 const others=new Map([['record',{z:100,finish:71}],['a',{z:100,finish:90}],['b',{z:92,finish:0}]])
 assert.equal(placeInRace({z:91,finish:0},others),3)
 assert.equal(placeInRace({z:100,finish:96},others),2)
 assert.equal(placeInRace({z:100,finish:96},others,()=>12),1)
 assert.deepEqual([-2,25,75,118].map(z=>progressPercent(z,100)),[0,25,75,100])
})
