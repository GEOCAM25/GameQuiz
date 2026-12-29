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
