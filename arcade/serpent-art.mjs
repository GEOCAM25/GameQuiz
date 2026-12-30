// Original procedural art for three duel arenas; no external image or shader.
// Discrete board cells are authoritative; interpolation is presentation only.
import {SERPENT_MAPS,SERPENT_COLS as cols,SERPENT_ROWS as rows,serpentMap} from './serpent-modern.mjs';
const unit=30,W=cols*unit,H=rows*unit;
export const SERPENT_ART_SIZE={width:W,height:H};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),xy=k=>[k%cols,Math.floor(k/cols)];
const pal=[
 {body:'#21bcd5',light:'#79f7ff',dark:'#106481',face:'#b1fbff',band:'#076d82'},
 {body:'#f06b72',light:'#ffc1a8',dark:'#a52c54',face:'#ffe1c9',band:'#9d3452'}
];
function box(c,x,y,w,h,r,color){c.fillStyle=color;c.beginPath();if(typeof c.roundRect==='function')c.roundRect(x,y,w,h,r);else{r=Math.min(r,w/2,h/2);c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath()}c.fill()}
function circle(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function polygon(c,p,fill,stroke=null){c.beginPath();for(let i=0;i<p.length;i++)i?c.lineTo(...p[i]):c.moveTo(...p[i]);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}}
function line(c,x,y,X,Y,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
const themes={
 neon:{grid:'#3a5a79',dot:'#50adc444',floor:'#101c36',alt:'#152a45',edge:'#4ab9df'},
 oasis:{grid:'#347078',dot:'#7bde9977',floor:'#153743',alt:'#1a4550',edge:'#79f1c3'},
 ruins:{grid:'#615172',dot:'#bda19655',floor:'#30243e',alt:'#3a2d49',edge:'#d5a274'}
};
export function paintSerpentFloor(c,theme='neon'){
 theme=serpentMap(theme);const t=themes[theme];c.fillStyle=t.floor;c.fillRect(0,0,W,H);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const a=x*unit,b=y*unit;if((x+y)%2){c.fillStyle=t.alt;c.fillRect(a,b,unit,unit)}
  if(theme==='neon'&&(x%4===0&&y%4===0)){circle(c,a+4,b+4,2,t.dot);line(c,a+7,b+4,a+15,b+4,t.dot,1)}
  if(theme==='oasis'&&(x+y)%5===0){line(c,a+3,b+26,a+9,b+24,t.dot,1.3);line(c,a+13,b+25,a+21,b+27,t.dot,1)}
  if(theme==='ruins'&&(x+2*y)%7===0)polygon(c,[[a+5,b+3],[a+8,b+10],[a+4,b+15],[a+13,b+27],[a+12,b+14]],t.dot);
 }
 c.strokeStyle=t.grid;c.lineWidth=.55;
 for(let x=0;x<=cols;x++){c.beginPath();c.moveTo(x*unit,0);c.lineTo(x*unit,H);c.stroke()}
 for(let y=0;y<=rows;y++){c.beginPath();c.moveTo(0,y*unit);c.lineTo(W,y*unit);c.stroke()}
 c.strokeStyle=t.edge;c.lineWidth=3;c.strokeRect(2,2,W-4,H-4);
 if(SERPENT_MAPS[theme].wrap){c.setLineDash([10,12]);c.strokeStyle='#dfffac';c.lineWidth=3;c.strokeRect(3,3,W-6,H-6);c.setLineDash([])}
}
function drawRock(c,k,theme){
 const [x,y]=xy(k),a=x*unit,b=y*unit;
 box(c,a+3,b+6,25,24,5,'#0005');
 if(theme==='neon'){box(c,a+1,b+1,28,27,5,'#53698f');polygon(c,[[a+3,b+4],[a+25,b+4],[a+23,b+12],[a+7,b+12]],'#abc6dc');box(c,a+6,b+15,18,8,2,'#354667');line(c,a+7,b+22,a+22,b+22,'#7cdfeb',2)}
 else if(theme==='oasis'){polygon(c,[[a+1,b+10],[a+9,b+2],[a+23,b+4],[a+28,b+13],[a+24,b+27],[a+4,b+26]],'#637f75','#9ec8a9');polygon(c,[[a+3,b+10],[a+10,b+4],[a+23,b+6],[a+20,b+14],[a+8,b+16]],'#b4d0ac');line(c,a+11,b+16,a+15,b+24,'#42635d',2)}
 else{box(c,a+2,b+1,26,27,3,'#8b766b');polygon(c,[[a+3,b+3],[a+25,b+3],[a+21,b+10],[a+9,b+12]],'#d2ba99');line(c,a+6,b+15,a+24,b+15,'#6e575e',2);line(c,a+17,b+15,a+17,b+26,'#6e575e',2)}
}
function drawFruit(c,k,gold,phase){
 const [x,y]=xy(k),a=x*unit+15,b=y*unit+15;
 circle(c,a+1,b+5,11,'#05102066');
 if(gold){
  circle(c,a,b,13,'#ffd34255');const pts=[];for(let i=0;i<10;i++){const t=-Math.PI/2+i*Math.PI/5,r=i%2?5.5:12;pts.push([a+Math.cos(t)*r,b+Math.sin(t)*r])}polygon(c,pts,'#ffd45a','#fff1a4');circle(c,a-3,b-4,2.2,'#fff8df');
  if(phase>0){line(c,a-12,b-9,a-15,b-12,'#fff2af',1.5);line(c,a+12,b+7,a+15,b+10,'#fff2af',1.5)}
 }else{
  circle(c,a-4,b,8.5,'#ef5347');circle(c,a+4,b,8.5,'#ff7351');circle(c,a-6,b-3,2.6,'#ffe3a4');line(c,a,b-7,a+1,b-12,'#694633',2.7);
  polygon(c,[[a+1,b-9],[a+8,b-13],[a+11,b-10],[a+5,b-7]],'#7de496');
 }
}
// Snap on respawn, skipped steps or wrap. Wrap never draws a diagonal across
// the arena. Adjacent interpolation is bounded to the current confirmed cell.
export function serpentInterpolatedCell(from,to,alpha,wrap){
 const [x,y]=xy(to);if(!Number.isInteger(from)||from<0||from>=cols*rows)return [x,y];
 let [a,b]=xy(from);const dx=x-a,dy=y-b;if(Math.abs(dx)+Math.abs(dy)===1)return[a+dx*clamp(alpha,0,1),b+dy*clamp(alpha,0,1)];
 if(wrap&&(Math.abs(dx)===cols-1||Math.abs(dy)===rows-1))return[x,y];
 return[x,y];
}
function drawSegment(c,x,y,head,dir,seat,tail=false){
 const p=pal[seat],a=x*unit,b=y*unit;
 c.save();c.translate(a+15,b+15);
 if(head){
  c.rotate((dir-1)*Math.PI/2);
  box(c,-13,-12,27,27,11,p.dark);box(c,-13,-13,26,24,10,p.body);box(c,-12,-12,23,14,7,p.light);
  circle(c,4,-5,4.3,'#f8ffff');circle(c,4,5,4.3,'#f8ffff');circle(c,5.7,-5,2.2,'#162636');circle(c,5.7,5,2.2,'#162636');
  circle(c,6.2,-5.8,.65,'#fff');circle(c,6.2,4.2,.65,'#fff');
  box(c,10,-3,4,6,2,p.face);line(c,9,6,12,5,p.dark,1.4);
 }else{
  const size=tail?22:28,half=size/2;box(c,-half,-half+3,size,size,tail?9:7,p.dark);box(c,-half,-half,size,size-2,tail?9:7,p.body);box(c,-half+2,-half+2,size-4,6,4,p.light);line(c,-half+5,-2,-half+8,3,p.band,1.6);line(c,half-8,-2,half-5,3,p.band,1.6);
 }
 c.restore();
}
export function paintSerpentBoard(c,m,{previous=null,alpha=1,phase=0,background=null,reduced=false}={}){
 const b=m.board,theme=serpentMap(m.theme),wrap=SERPENT_MAPS[theme].wrap;
 if(background)c.drawImage(background,0,0,W,H);else paintSerpentFloor(c,theme);
 for(const k of b.snakes[0].walls)drawRock(c,k,theme);
 for(const k of b.fruits)drawFruit(c,k,b.fruitKinds?.[k]==='gold',reduced?0:phase);
 if(m.warning)for(const k of m.warning.cells){const [x,y]=xy(k),a=x*unit,b=y*unit;box(c,a+1,b+1,28,28,5,reduced?'#ffdb7855':phase>.5?'#ffaa4677':'#ffc97844');for(let i=0;i<3;i++)line(c,a+4+i*8,b+6,a+8+i*8,b+2,'#ffe7a2',2);c.strokeStyle='#ffe390';c.lineWidth=2;c.strokeRect(a+3,b+3,24,24)}
 const canLerp=previous&&previous.epoch===m.epoch&&m.steps===previous.steps+1&&!m.hit.length&&!reduced;
 b.snakes.forEach((s,seat)=>{
  const prev=canLerp?previous.board.snakes[seat]:null,positions=s.body.map((k,j)=>serpentInterpolatedCell(prev?.body[j],k,alpha,wrap));
  for(let j=1;j<positions.length;j++){const [x,y]=positions[j-1],[a,b]=positions[j];if(Math.abs(x-a)+Math.abs(y-b)<=1.3){line(c,x*unit+15,y*unit+17,a*unit+15,b*unit+17,pal[seat].dark,23);line(c,x*unit+15,y*unit+14,a*unit+15,b*unit+14,pal[seat].body,21)}}
  for(let j=s.body.length-1;j>=0;j--)drawSegment(c,...positions[j],j===0,s.dir,seat,j===s.body.length-1);
 });
 if(m.hit.length)for(const k of m.impactCells||[]){const [x,y]=xy(k),a=x*unit+15,b=y*unit+15;circle(c,a,b,14,'#ff514a55');for(let i=0;i<5;i++){const t=i*2*Math.PI/5;line(c,a+5*Math.cos(t),b+5*Math.sin(t),a+14*Math.cos(t),b+14*Math.sin(t),'#fff3a6',2)}}
}
