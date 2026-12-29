import {qrLibrary} from './qr-vendor.mjs';

export const MAX_QR_BYTES=1200;
export const qrByteLength=text=>new TextEncoder().encode(String(text??'')).length;
export function qrContrast(foreground,background){
 const luminance=hex=>{
  if(!/^#[0-9a-f]{6}$/i.test(hex))throw Error('Elige colores válidos.');
  const channels=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255);
  return channels.map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
 };
 const dark=luminance(foreground),light=luminance(background);
 const ratio=(Math.max(dark,light)+.05)/(Math.min(dark,light)+.05);
 return {ratio,valid:light>dark&&ratio>=4.5};
}

export function encodeQR(content){
 const text=String(content??'');
 if(!text.trim())throw Error('Escribe un enlace o texto.');
 const bytes=new TextEncoder().encode(text);
 if(bytes.length>MAX_QR_BYTES)throw Error('El texto es demasiado largo. Usa hasta 1.200 bytes.');
 // ECI 26 explicitly marks non-ASCII text as UTF-8. Keep ASCII codes compact.
 const {QrCode,QrSegment}=qrLibrary;
 const segments=bytes.some(b=>b>=128)?[QrSegment.makeEci(26),QrSegment.makeBytes(Array.from(bytes))]:QrSegment.makeSegments(text);
 return QrCode.encodeSegments(segments,QrCode.Ecc.MEDIUM);
}

// Keep a 4-module quiet zone, a fully opaque background, and an integer
// pixel scale so printed/downloaded codes have sharp, scannable modules.
export function qrGeometry(qr,minPixels=1024){
 const border=4,scale=Math.max(1,Math.ceil(minPixels/(qr.size+2*border)));
 return {border,scale,size:(qr.size+2*border)*scale};
}
export function drawQR(canvas,qr,foreground='#111111',background='#ffffff',minPixels=1024){
 if(!qrContrast(foreground,background).valid)throw Error('Usa un código oscuro sobre un fondo claro con buen contraste.');
 const {border,scale,size}=qrGeometry(qr,minPixels);
 canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)throw Error('No se pudo preparar la imagen.');
 ctx.imageSmoothingEnabled=false;
 ctx.fillStyle=background;ctx.fillRect(0,0,size,size);
 ctx.fillStyle=foreground;
 for(let y=0;y<qr.size;y++)for(let x=0;x<qr.size;x++)if(qr.getModule(x,y))ctx.fillRect((x+border)*scale,(y+border)*scale,scale,scale);
 return {size,border,scale};
}

// Text-copy QR encodes its contents in the fragment, which is not sent to the
// server when the recipient opens the page. Preserve exact UTF-8 text.
export function qrTextPageURL(base){
 const url=new URL('texto-qr.html',base);
 if(!['http:','https:'].includes(url.protocol))throw Error('Abre GameQuiz desde su dirección web para crear este código.');
 url.hash='';url.search='';
 return url;
}
const base64url=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export function qrCopyTextLimit(base){
 const prefix=qrByteLength(qrTextPageURL(base).href+'#t=');
 return Math.max(0,Math.floor((MAX_QR_BYTES-prefix)*3/4));
}
export function qrPayload(mode,content,base){
 const text=String(content??'');
 if(!text.trim())throw Error('Escribe un enlace o texto.');
 if(qrByteLength(text)>MAX_QR_BYTES)throw Error('Usa hasta 1.200 bytes.');
 if(mode==='text')return {payload:text,copy:text};
 if(mode==='url'){
  const next=text.trim();
  let url;
  try{url=new URL(next)}catch{throw Error('Escribe una dirección web completa, por ejemplo https://ejemplo.cl.')}
  if(!/^https?:\/\//i.test(next)||!['http:','https:'].includes(url.protocol)||!url.hostname)throw Error('Usa un enlace web que comience con https:// o http://.');
  if(qrByteLength(url.href)>MAX_QR_BYTES)throw Error('La dirección web es demasiado larga.');
  return {payload:url.href,copy:url.href};
 }
 if(mode==='copy'){
  const limit=qrCopyTextLimit(base);
  if(qrByteLength(text)>limit)throw Error('Este modo admite hasta '+limit+' bytes de texto.');
  const url=qrTextPageURL(base);url.hash='t='+base64url(new TextEncoder().encode(text));
  if(qrByteLength(url.href)>MAX_QR_BYTES)throw Error('El texto es demasiado largo para este código.');
  return {payload:url.href,copy:text};
 }
 throw Error('Elige un tipo de código QR.');
}
export function decodeQrText(hash){
 const match=/^#t=([A-Za-z0-9_-]+)$/.exec(String(hash??''));
 if(!match||match[1].length>MAX_QR_BYTES||match[1].length%4===1)throw Error('Este enlace de texto no es válido.');
 try{
  const encoded=match[1];
  const bytes=Uint8Array.from(atob(encoded.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  if(base64url(bytes)!==encoded)throw Error('invalid');
  const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
  if(!text.trim()||bytes.length>MAX_QR_BYTES)throw Error('invalid');
  return text;
 }catch{throw Error('Este enlace de texto no es válido.')}
}
export async function copyQrText(text,clipboard){
 if(!clipboard?.writeText)return false;
 try{await clipboard.writeText(text);return true}catch{return false}
}
