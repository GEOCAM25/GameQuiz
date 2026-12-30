import assert from 'node:assert/strict';
import test from 'node:test';
import {PDFDocument} from '../arcade/vendor/pdf-lib.mjs';
import {fullScanQuad,validScanQuad,scanHomography,scanProject,scanOutputSize,scanPageLayout,validScanFile,validScanDimensions,buildScanPDF} from '../arcade/scanner-tool.mjs';
const jpg=Uint8Array.from(Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAIAAwDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD1miiiqJP/2Q==','base64'));
test('Las esquinas de perspectiva se mapean exactamente y el recorte debe ser convexo',()=>{
 const q=[[.12,.03],[.85,.11],[.92,.93],[.03,.8]],H=scanHomography(q);
 assert(validScanQuad(q));
 for(let i=0;i<4;i++){const p=scanProject(H,...fullScanQuad()[i]);for(let j=0;j<2;j++)assert(Math.abs(p[j]-q[i][j])<1e-9);}
 assert(!validScanQuad([[0,0],[1,1],[1,0],[0,1]]));assert(!validScanQuad([[0,0],[.001,0],[.001,1],[0,1]]));
});
test('La resolución conserva proporciones y no amplía de más',()=>{
 assert.deepEqual(scanOutputSize(fullScanQuad(),4000,2000,2000),[2000,1000]);
 assert.deepEqual(scanOutputSize(fullScanQuad(),500,1000,2000),[500,1000]);
});
test('PDF A4 y Carta orientados correctamente y hoja ajustada sin márgenes',()=>{
 const A=scanPageLayout(100,200,'a4');assert.deepEqual(A.page,[595.28,841.89]);assert(A.x>=14&&A.y>=14);
 const L=scanPageLayout(200,100,'letter');assert.deepEqual(L.page,[792,612]);
 const fit=scanPageLayout(200,100,'fit');assert.deepEqual(fit,{page:[100,50],width:100,height:50,x:0,y:0});
});
test('Límites de formatos, dimensiones y tamaño de archivos',()=>{
 assert(validScanFile({type:'image/jpeg',size:1024}));assert(!validScanFile({type:'image/heic',size:1024}));assert(!validScanFile({type:'image/svg+xml',size:1024}));assert(!validScanFile({type:'image/jpeg',size:30e6}));assert(validScanDimensions(4000,4000));assert(!validScanDimensions(10000,10000));
});
test('PDF real de múltiples páginas se guarda y vuelve a abrir con tamaños correctos',async()=>{
 const bytes=await buildScanPDF([jpg,jpg],'letter');assert(Buffer.from(bytes).subarray(0,5).toString()==='%PDF-');
 const pdf=await PDFDocument.load(bytes);assert.equal(pdf.getPageCount(),2);assert.deepEqual(pdf.getPage(0).getSize(),{width:792,height:612});
});
