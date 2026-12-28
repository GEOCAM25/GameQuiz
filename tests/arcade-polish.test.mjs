import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tracks,circuit,grid,drive,GP_DIFFICULTIES} from '../arcade/formula.mjs'
import {freshSnake,advanceSnake,turnSnake,snakeDelay} from '../arcade/snake.mjs'
import {artHistory,artPoint} from '../arcade/art-history.mjs'
import {validArt} from '../arcade/art-game.mjs'
test('cuatro circuitos cerrados, velocidades y dificultades diferenciadas',()=>{
 assert.equal(tracks.length,4)
 for(const t of tracks){const c=circuit(t);assert.ok(c.length>700);assert.ok(c.points.every(p=>Number.isFinite(p.curve)&&p.brake>=23));assert.deepEqual(c.at(c.length),c.at(0))}
 const c=circuit(tracks[0]);assert.ok(grid(c,'pro').rivals[0].skill>grid(c,'rookie').rivals[0].skill);assert.equal(GP_DIFFICULTIES.normal,1)
})
test('impulso consume energía, freno la recupera, sin energía no acelera por impulso',()=>{
 const c=circuit(tracks[0]),a=grid(c),b=grid(c);a.v=b.v=45;a.rivals=b.rivals=[]
 drive(c,a,{gas:true,steer:0,boost:true},.1);drive(c,b,{gas:true,steer:0},.1)
 assert.ok(a.v>b.v);assert.ok(a.energy<b.energy);assert.equal(a.boosting,true)
 const before=a.energy;drive(c,a,{gas:false,steer:0,brake:true,boost:true},.1);assert.ok(a.energy>before);assert.equal(a.boosting,false)
 a.energy=0;drive(c,a,{gas:true,steer:0,boost:true},.1);assert.equal(a.boosting,false)
})
test('serpiente · borde infinito, paredes, velocidades, dorada multiplica puntos',()=>{
 let s=freshSnake('wrap');s.body=[23,22,21,20];s.dir=1;s.food=80;advanceSnake(s);assert.equal(s.body[0],0);assert.equal(s.over,false)
 s=freshSnake('maze');const wall=s.walls.find(i=>i%24===3);s.body=[wall-1,wall-2,wall-3,wall-4];s.dir=1;advanceSnake(s);assert.equal(s.over,true)
 s=freshSnake();s.food=s.body[0]+1;s.gold=true;advanceSnake(s,()=>.1);assert.equal(s.points,30);assert.equal(s.eaten,1);assert.ok(!s.body.includes(s.food));assert.ok(snakeDelay(s,'turbo')<snakeDelay(s,'easy'))
})
test('dibujo: historial deshace y rehace el trazo o limpiar, ramifica y conserva protocolo',()=>{
 const h=artHistory();h.begin('00'+artPoint(.1,.2));h.extend(artPoint(.3,.4));h.end();const one=h.lines.slice()
 assert.ok(validArt(one));h.begin('11'+artPoint(.5,.6));h.end();const two=h.lines.slice()
 assert.ok(h.undo());assert.deepEqual(h.lines,one);assert.ok(h.redo());assert.deepEqual(h.lines,two)
 assert.ok(h.clear());assert.equal(h.lines.length,0);h.undo();assert.deepEqual(h.lines,two)
 h.undo();h.begin('01'+artPoint(.8,.8));h.end();assert.equal(h.canRedo,false);assert.ok(validArt(h.lines));const restored=artHistory(two);assert.ok(restored.undo());assert.deepEqual(restored.lines,one)
})
