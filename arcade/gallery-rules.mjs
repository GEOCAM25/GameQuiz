// Eight-bit wire format remains compatible with previously installed clients.
// The server only needs a low-resolution coverage map to reject erased/empty
// artwork. The full-resolution canvas is still rendered by every client.
export const GALLERY_RULES=2
export const GALLERY_PICK_MS=45000
export const GALLERY_DRAW_TIMES=Object.freeze([90,180,300])
export const GALLERY_INK_LIMIT=13200
const GRID=96
export function galleryStrokeValid(line){
 return typeof line==='string'&&/^[0-8][0-2](?:[0-9a-f]{4})+$/.test(line)
}
export function galleryWireValid(lines,empty=false){
 return Array.isArray(lines)&&lines.length<=220&&lines.every(galleryStrokeValid)&&JSON.stringify(lines).length<=GALLERY_INK_LIMIT&&(empty||lines.some(l=>l[0]!=='8'))
}
export function galleryHasInk(lines){
 if(!galleryWireValid(lines))return false
 const mask=new Uint8Array(GRID*GRID);let count=0
 const draw=(x,y,r,erase)=>{
  const x0=Math.max(0,x-r),x1=Math.min(GRID-1,x+r),y0=Math.max(0,y-r),y1=Math.min(GRID-1,y+r)
  for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++){
   if((ix-x)**2+(iy-y)**2>r*r)continue
   const at=iy*GRID+ix;if(erase){if(mask[at]){mask[at]=0;count--}}else if(!mask[at]){mask[at]=1;count++}
  }
 }
 for(const line of lines){
  const erase=line[0]==='8',r=[0,1,2][+line[1]]+(erase?1:0);let lastX=-1,lastY=-1
  for(let i=2;i<line.length;i+=4){
   const x=Math.round(parseInt(line.slice(i,i+2),16)*(GRID-1)/255),y=Math.round(parseInt(line.slice(i+2,i+4),16)*(GRID-1)/255)
   if(x===lastX&&y===lastY)continue
   if(lastX<0)draw(x,y,r,erase)
   else {
    const dx=x-lastX,dy=y-lastY,n=Math.max(Math.abs(dx),Math.abs(dy))
    for(let k=1;k<=n;k++)draw(Math.round(lastX+dx*k/n),Math.round(lastY+dy*k/n),r,erase)
   }
   lastX=x;lastY=y
  }
 }
 return count>0
}
export function galleryRandomIndex(n){
 if(!Number.isInteger(n)||n<=0)return 0;
 try{const ceiling=Math.floor(0x100000000/n)*n,buf=new Uint32Array(1);do{crypto.getRandomValues(buf)}while(buf[0]>=ceiling);return buf[0]%n}catch{return Math.floor(Math.random()*n)}
}
export function galleryShuffle(items,index=galleryRandomIndex){const a=items.slice();for(let i=a.length-1;i>0;i--){const j=index(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
export function galleryVoteValid(order,id,notes){
 return Array.isArray(order)&&order.includes(id)&&Array.isArray(notes)&&notes.length===order.length&&order.every((owner,i)=>owner===id?notes[i]===0:Number.isInteger(notes[i])&&notes[i]>=1&&notes[i]<=5)
}
export function galleryRank(order,drawings,votes,roster,players){
 const valid=Object.entries(votes).filter(([id,notes])=>galleryVoteValid(order,id,notes))
 const rows=order.map((id,index)=>{
  const values=valid.map(([,notes])=>notes[index]).filter(n=>n>=1&&n<=5),sum=values.reduce((a,b)=>a+b,0),count=values.length;
  const name=players.find(p=>p.id===id)?.name||roster[id]||'Artista retirado';
  return {index,id,name,sum,count,mean:count?sum/count:0,strokes:drawings[id]?.filter(l=>l[0]!=='8').length||0}
 }).sort((a,b)=>(b.sum*a.count-a.sum*b.count)||b.count-a.count||a.index-b.index)
 const contest=order.length>=2&&valid.length>=2&&rows.every(r=>r.count>0)
 const top=rows[0];const winners=contest?rows.filter(r=>r.sum*top.count===top.sum*r.count).map(r=>r.id):[];
 return {rows,ballots:valid.length,contest,winners,outcome:order.length<2?'insufficient-drawings':contest?'voted':'insufficient-votes'}
}
