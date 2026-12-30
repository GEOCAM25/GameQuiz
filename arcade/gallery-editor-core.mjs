import {GALLERY_INK_LIMIT,galleryWireValid,galleryStrokeValid} from './gallery-rules.mjs'
export const GALLERY_PALETTE=Object.freeze(['#23223d','#eb4056','#ff9435','#ffd539','#2db674','#2298ec','#854cee','#ed65ad','#ffffff'])
export const GALLERY_COLOR_NAMES=Object.freeze(['Negro','Rojo','Naranja','Amarillo','Verde','Azul','Violeta','Rosa','Goma'])
export const GALLERY_WIDTHS=Object.freeze([3,8,20])
const clamp=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0
export function galleryPoint(x,y){return [x,y].map(v=>Math.round(clamp(v)*255).toString(16).padStart(2,'0')).join('')}
export function galleryDecode(line){const points=[];for(let i=2;i<line.length;i+=4)points.push([parseInt(line.slice(i,i+2),16)/255,parseInt(line.slice(i+2,i+4),16)/255]);return points}
export function galleryShape(kind,start,end){
 if(!/^[0-9a-f]{4}$/.test(start)||!/^[0-9a-f]{4}$/.test(end))return []
 const [[x,y]]=galleryDecode('00'+start),[[a,b]]=galleryDecode('00'+end);
 const loX=Math.min(x,a),hiX=Math.max(x,a),loY=Math.min(y,b),hiY=Math.max(y,b);
 let pts;
 if(kind==='line')pts=[[x,y],[a,b]];
 else if(kind==='rect')pts=[[loX,loY],[hiX,loY],[hiX,hiY],[loX,hiY],[loX,loY]];
 else if(kind==='oval'){const cx=(loX+hiX)/2,cy=(loY+hiY)/2,rx=(hiX-loX)/2,ry=(hiY-loY)/2;pts=Array.from({length:33},(_,i)=>{const t=(i%32)/32*Math.PI*2;return[cx+Math.cos(t)*rx,cy+Math.sin(t)*ry]})}
 else pts=[[x,y],[a,b]];
 return pts.map(([i,j])=>galleryPoint(i,j)).filter((p,i,a)=>i===0||p!==a[i-1])
}
export function galleryHistory(initial=[],limit=30){
 limit=Number.isInteger(limit)?Math.max(1,Math.min(60,limit)):30;
 let lines=galleryWireValid(initial,true)?initial.slice():[],past=Array.from({length:Math.min(limit,lines.length)},(_,i)=>lines.slice(0,Math.max(0,lines.length-limit)+i)),future=[],active=false,bytes=JSON.stringify(lines).length;
 function remember(){past.push(lines.slice());if(past.length>limit)past.shift();future=[]}
 function refresh(){bytes=JSON.stringify(lines).length}
 return {get lines(){return lines},get active(){return active},get remaining(){return GALLERY_INK_LIMIT-bytes},get canUndo(){return !active&&past.length>0},get canRedo(){return !active&&future.length>0},
 begin(header,point){if(active||lines.length>=220||typeof header!=='string'||header.length!==2||typeof point!=='string'||point.length!==4||!galleryStrokeValid(header+point)||GALLERY_INK_LIMIT-bytes<header.length+point.length+3)return false;remember();lines.push(header+point);refresh();active=true;return true},
 extend(point){if(!active||!/^[0-9a-f]{4}$/.test(point)||lines.at(-1).endsWith(point)||GALLERY_INK_LIMIT-bytes<4)return false;lines[lines.length-1]+=point;bytes+=4;return true},
 shape(points){if(!active||!Array.isArray(points)||!points.length||!points.every(p=>typeof p==='string'&&/^[0-9a-f]{4}$/.test(p)))return false;const line=lines.at(-1),prefix=line.slice(0,2),next=prefix+points.join('');if(bytes-line.length+next.length>GALLERY_INK_LIMIT)return false;lines[lines.length-1]=next;refresh();return true},
 end(){active=false;return lines.slice()},clear(){if(active||!lines.length)return false;remember();lines=[];refresh();return true},undo(){if(active||!past.length)return false;future.push(lines.slice());lines=past.pop();refresh();return true},redo(){if(active||!future.length)return false;past.push(lines.slice());lines=future.pop();refresh();return true}
 }
}
