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

import {qrPayload,qrCopyTextLimit,decodeQrText,copyQrText} from '../arcade/qr-tool.mjs';
import {renderQrTextPage} from '../arcade/qr-text-page.mjs';
const base='https://geocam25.github.io/GameQuiz/?v=11.7.0';
test('QR texto puro conserva el original y enlaces web válidos abren la dirección normalizada',()=>{
 const text='  ¡Hola!\nÑandú 🐍 #?  ';
 assert.deepEqual(qrPayload('text',text,base),{payload:text,copy:text});
 const expected='https://ejemplo.cl/%C3%B1?palabra=hola#fin';
 assert.deepEqual(qrPayload('url','  https://ejemplo.cl/ñ?palabra=hola#fin ',base),{payload:expected,copy:expected});
 for(const invalid of ['texto','javascript:alert(1)','http:foo','ftp://example.com','https://'])assert.throws(()=>qrPayload('url',invalid,base),/dirección|enlace/);
});
test('QR texto para copiar conserva Unicode, espacios, BOM y caracteres especiales sin enviar texto al servidor',()=>{
 for(const text of ['  ¡Hola!\nÑandú 🐍 #?  ','\uFEFFTexto con BOM','<script>alert(1)</script>','你好 — ❤️','línea\r\n2']){
  const result=qrPayload('copy',text,base),url=new URL(result.payload);
  assert.equal(url.origin,'https://geocam25.github.io');assert.equal(url.pathname,'/GameQuiz/texto-qr.html');assert.equal(url.search,'');
  assert.match(url.hash,/^#t=[A-Za-z0-9_-]+$/);
  assert.equal(decodeQrText(url.hash),text);assert.equal(result.copy,text);
  assert.equal(encodeQR(result.payload).getModule(0,0),true);
 }
});
test('QR texto para copiar aplica límites reales del enlace y rechaza fragmentos inválidos',()=>{
 const limit=qrCopyTextLimit(base);
 assert.ok(limit>800&&limit<MAX_QR_BYTES);
 assert.ok(qrByteLength(qrPayload('copy','a'.repeat(limit),base).payload)<=MAX_QR_BYTES);
 assert.throws(()=>qrPayload('copy','a'.repeat(limit+1),base),/hasta/);
 assert.throws(()=>qrPayload('copy','ñ'.repeat(Math.floor(limit/2)+1),base),/hasta/);
 for(const hash of ['', '#t=', '#t=abc=', '#t=abc!', '#t=a', '#t=_w','#t=YQ0', '#t=YQ'.padEnd(1500,'a')]){
  if(hash==='#t=YQ0'){assert.equal(decodeQrText(hash),'a\r');continue}
  assert.throws(()=>decodeQrText(hash),/no es válido/);
 }
});
test('Página de texto no copia automáticamente y respeta texto literal al copiar o seleccionar',async()=>{
 const nodes=Object.fromEntries(['content','message','button','status','invalid'].map(x=>['#qr-copy-'+x,{hidden:true,value:'',textContent:''}]));
 let selected=false,copied=null;Object.assign(nodes['#qr-copy-message'],{focus(){},select(){selected=true},setSelectionRange(a,b){assert.equal(a,0);assert.equal(b,this.value.length)}});
 const doc={querySelector:selector=>nodes[selector]},text=' <b>Texto</b> & ñ\n ',hash=new URL(qrPayload('copy',text,base).payload).hash;
 assert.equal(renderQrTextPage(doc,hash,{async writeText(value){copied=value}}),true);
 assert.equal(copied,null);assert.equal(nodes['#qr-copy-message'].value,text);assert.equal(nodes['#qr-copy-content'].hidden,false);
 await nodes['#qr-copy-button'].onclick();assert.equal(copied,text);assert.match(nodes['#qr-copy-status'].textContent,/copiado/);
 renderQrTextPage(doc,hash,{async writeText(){throw Error('denied')}});
 await nodes['#qr-copy-button'].onclick();assert.equal(selected,true);assert.match(nodes['#qr-copy-status'].textContent,/seleccionado/);
 assert.equal(renderQrTextPage(doc,'#mal',null),false);assert.equal(nodes['#qr-copy-content'].hidden,true);assert.equal(nodes['#qr-copy-message'].value,'');
 assert.equal(await copyQrText(text,null),false);
});
