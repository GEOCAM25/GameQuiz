import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {encodeQR,qrContrast,qrByteLength,qrGeometry,drawQR,MAX_QR_BYTES} from '../arcade/qr-tool.mjs';

const matrixHash=q=>createHash('sha256').update(Array.from({length:q.size},(_,y)=>Array.from({length:q.size},(_,x)=>Number(q.getModule(x,y))).join('')).join('\n')).digest('hex');

test('QR de enlace, caracteres chilenos y emoji coinciden con matrices verificadas mediante un lector independiente',()=>{
 const samples=[
  ['https://geocam25.github.io/GameQuiz/','02ee45e93e68a2ff93db5062d2a49e0e9f465df0589770fdba916fcbf884f02c'],
  ['¡Hola, Ricardo! Ñandú 🐍\nTexto de prueba.','6e0aa4c5b579a8aaf618f40e2ac0ea6f011f38a041df932f482b5dd9f3b4fdd6'],
  ['0123456789012345678901234567890','e0749e756da417d048d8e56f367908f234d5b52cafaa93a4db5567627e6d41a7'],
  ['https://ejemplo.cl/?dato='+('abc-123_'.repeat(120)),'62496db6b70514e8a59e73429efa7ed24fbf8d42f6a17c2566bf9fa15604a7e4'],
  ['ñ'.repeat(600),'56aae1f127597d991cdad6f4059af1974d43a3366bb1933908e15b1ac54c22a8']
 ];
 for(const [text,hash] of samples)assert.equal(matrixHash(encodeQR(text)),hash);
});
test('límite UTF-8 y contraste aseguran códigos legibles',()=>{
 assert.equal(qrByteLength('ñ'.repeat(600)),MAX_QR_BYTES);
 assert.throws(()=>encodeQR('ñ'.repeat(601)),/demasiado largo/);
 assert.throws(()=>encodeQR('  '),/Escribe/);
 for(const [f,b] of [['#111111','#ffffff'],['#4826a8','#f4f0ff'],['#12473f','#ecfcf2'],['#17345c','#eef6ff']])assert.equal(qrContrast(f,b).valid,true);
 assert.equal(qrContrast('#dddddd','#ffffff').valid,false);
 assert.equal(qrContrast('#ffffff','#000000').valid,false);
 assert.throws(()=>qrContrast('red','#ffffff'),/válidos/);
});
test('el PNG se dibuja nítido con 4 módulos de margen y fondo opaco',()=>{
 const qr=encodeQR('GameQuiz'),g=qrGeometry(qr),rects=[];
 const ctx={fillStyle:'',fillRect(...args){rects.push([this.fillStyle,...args])}};
 const canvas={getContext(kind,options){assert.equal(kind,'2d');assert.equal(options.alpha,false);return ctx}};
 assert.deepEqual(drawQR(canvas,qr),g);
 assert.equal(canvas.width,canvas.height);assert.ok(canvas.width>=1024);
 assert.deepEqual(rects[0],['#ffffff',0,0,g.size,g.size]);
 for(const [color,x,y,w,h] of rects.slice(1)){
  assert.equal(color,'#111111');assert.equal(w,g.scale);assert.equal(h,g.scale);
  assert.ok(x>=4*g.scale&&y>=4*g.scale&&x+w<=g.size-4*g.scale&&y+h<=g.size-4*g.scale);
 }
});
test('Herramientas está fuera del catálogo y se incluye en caché offline y navegación',()=>{
 const index=readFileSync('index.html','utf8'),sw=readFileSync('sw.js','utf8'),app=readFileSync('arcade/app.mjs','utf8'),catalog=readFileSync('arcade/catalog.mjs','utf8');
 assert.match(index,/data-nav="tools"/);assert.match(app,/target==='tools'/);assert.doesNotMatch(catalog,/id:\s*['"]qr['"]/);
 for(const path of ['arcade/tools-view.mjs','arcade/qr-tool.mjs','arcade/qr-vendor.mjs','arcade/tools.css'])assert.ok(sw.includes(path));
});
