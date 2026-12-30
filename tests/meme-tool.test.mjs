import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
 MEME_MAX_BYTES,MEME_MAX_PIXELS,MEME_TEMPLATES,MEME_FORMATS,
 memeDimensions,clipMemeText,validMemeImage,validMemeDimensions,memeCoverRect,wrapMemeLines,renderMemeTool
} from '../arcade/meme-tool.mjs';

test('El estudio exporta memes cuadrados, historias y stickers con resoluciones nítidas',()=>{
 assert.deepEqual(memeDimensions('square'),{width:1080,height:1080});
 assert.deepEqual(memeDimensions('story'),{width:1080,height:1920});
 assert.deepEqual(memeDimensions('sticker'),{width:512,height:512});
 assert.deepEqual(memeDimensions('bad'),memeDimensions('square'));
 assert.equal(Object.keys(MEME_FORMATS).length,3);
 assert.equal(new Set(MEME_TEMPLATES.map(t=>t.id)).size,MEME_TEMPLATES.length);
 assert.ok(MEME_TEMPLATES.length>=5);
 assert.equal(typeof renderMemeTool,'function');
});
test('Las fotos se recortan al formato sin estirar ni crear bordes',()=>{
 assert.deepEqual(memeCoverRect(1920,1080,1080,1080),{x:-420,y:0,width:1920,height:1080});
 assert.deepEqual(memeCoverRect(100,200,100,100),{x:0,y:-50,width:100,height:200});
 assert.throws(()=>memeCoverRect(0,100,512,512),RangeError);
 for(const [a,b,w,h] of [[800,1200,1080,1920],[1920,1080,512,512],[400,500,1080,1080]]){
   const r=memeCoverRect(a,b,w,h);assert.ok(r.width>=w-1e-8&&r.height>=h-1e-8);
   assert.ok(Math.abs(r.width/r.height-a/b)<1e-9);
   assert.ok(Math.abs(r.x+r.width/2-w/2)<1e-8&&Math.abs(r.y+r.height/2-h/2)<1e-8);
 }
});
test('La carga local rechaza tipos activos, archivos enormes y dimensiones inseguras',()=>{
 for(const type of ['image/png','image/jpeg','image/webp','image/gif','image/avif'])assert.equal(validMemeImage({type,size:MEME_MAX_BYTES}),true);
 for(const type of ['image/svg+xml','text/html','application/octet-stream',''])assert.equal(validMemeImage({type,size:1}),false);
 assert.equal(validMemeImage({type:'image/png',size:MEME_MAX_BYTES+1}),false);
 assert.equal(validMemeImage({type:'image/png',size:0}),false);
 assert.equal(validMemeImage(null),false);
 assert.equal(validMemeDimensions(6000,4000),MEME_MAX_PIXELS===24_000_000);
 assert.equal(validMemeDimensions(6001,4000),false);
 assert.equal(validMemeDimensions(9000,100),false);
 assert.equal(validMemeDimensions(0,200),false);
});
test('Textos conservan acentos, emojis y saltos de línea, limitan caracteres y quitan controles',()=>{
 assert.equal(clipMemeText('¡Qué risa! 😂\nOTRA FRASE'),'¡Qué risa! 😂\nOTRA FRASE');
 assert.equal(clipMemeText('A\u0000B\u001bC'),'ABC');
 assert.equal(clipMemeText('😂'.repeat(200)), '😂'.repeat(120));
 assert.equal(clipMemeText(null),'');
});
test('El ajuste de captions respeta líneas, palabras largas y emoji completos',()=>{
 const measure=s=>Array.from(s).length;
 assert.deepEqual(wrapMemeLines('hola mundo feliz',10,measure),['hola mundo','feliz']);
 assert.deepEqual(wrapMemeLines('123456789',4,measure),['1234','5678','9']);
 assert.deepEqual(wrapMemeLines('A\n\nB',10,measure),['A','','B']);
 assert.deepEqual(wrapMemeLines('👀😂✨',2,measure),['👀😂','✨']);
});
