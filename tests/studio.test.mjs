import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {studioMaterial,guideLight} from '../arcade/studio.mjs'
import {stage} from '../arcade/world.mjs'

const ctx={console:{warn(){},log(){}}}
vm.runInNewContext(readFileSync('js/vendor/three.min.js','utf8'),ctx)
const T=ctx.THREE
test('los reflejos usan los vectores de vista del material estándar incluido',()=>{
 const material=studioMaterial(T,{color:'#b4ccff',roughness:.4})
 const shader={fragmentShader:T.ShaderLib.standard.fragmentShader}
 material.onBeforeCompile(shader)
 assert.match(T.ShaderChunk.lights_fragment_begin,/vec3 geometryViewDir/)
 assert.ok(shader.fragmentShader.includes('gqReflection'))
 assert.ok(shader.fragmentShader.indexOf('gqReflection')>shader.fragmentShader.indexOf('#include <lights_fragment_begin>'))
 assert.equal(shader.fragmentShader.split('#include <opaque_fragment>').length,2)
 material.dispose()
})
test('la animación de apuntado mantiene trayectoria, altura y modo de movimiento reducido',()=>{
 const dots=Array.from({length:20},(_,i)=>({visible:true,position:new T.Vector3(0,1,i),scale:new T.Vector3(2,1,2)}))
 guideLight(dots,1000,2,false)
 assert.ok(dots.some(d=>d.scale.x>2))
 guideLight(dots,1100,2,true)
 dots.forEach((d,i)=>{assert.deepEqual(d.position.toArray().join(','),'0,1,'+i);assert.equal(d.scale.toArray().join(','),'2,1,2')})
})
test('sin WebGL se conserva el color y se distinguen caras con luz y sombra',()=>{
 const canvas={style:{},clientWidth:120,clientHeight:100,getContext:type=>type==='2d'?context:null}
 const context={canvas,createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(){}}
 const original=globalThis.window,ratio=globalThis.devicePixelRatio
 try{
  globalThis.window={THREE:T};globalThis.devicePixelRatio=1
  const w=stage(canvas,'#aaf')
  w.camera.position.set(1,2,5);w.camera.lookAt(0,0,0)
  w.orb('#eb3318',0,0,0,1.3,1.3,1.3)
  w.draw()
  const colors=new Set(context.pixels)
  assert.ok(colors.size>140, `Solo se distinguieron ${colors.size} tonos`)
  assert.ok(context.pixels.some(c=>(c&255)>((c>>8)&255)))
  w.destroy()
 }finally{globalThis.window=original;globalThis.devicePixelRatio=ratio}
})
test('los escenarios de las partidas están disponibles sin conexión',()=>{
 const sw=readFileSync('sw.js','utf8')
 for(const name of ['cosmos','library','islands','arena']){
  const path='arcade/media/world-'+name+'.webp'
  assert.equal(readFileSync(path).toString('ascii',8,12),'WEBP')
  assert.ok(sw.includes(path))
 }
})

test('el lienzo busca sus fondos desde el subdirectorio del sitio',()=>{
 for(const file of ['coast','green','course','football-view']){
  const src=readFileSync('arcade/'+file+'.mjs','utf8')
  const declaration=src.split('canvas.style.background=')[1].split('\n')[0]
  assert.match(declaration,/url\(arcade\/media\/world-/)
  assert.doesNotMatch(declaration,/var\(--/)
 }
})
