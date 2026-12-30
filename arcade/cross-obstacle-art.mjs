// Original vector illustrations in lane-local coordinates. Footprints match the
// collision geometry: road objects are dangerous; every floating deck is safe.
export const CROSS_OBSTACLE_LABELS=Object.freeze({
 car:'AUTO',taxi:'TAXI',bus:'MICRO',truck:'CAMIÓN',motorbike:'MOTO',van:'FURGÓN',tractor:'TRACTOR',
 log:'TRONCO',raft:'BALSA',ferry:'LANCHA',turtle:'TORTUGAS',lily:'NENÚFARES',pontoon:'FLOTADOR'
});
export function crossObstacleArt(ctx,lane,x,y,w){
 const kind=lane.vehicle,river=lane.type==='river',label=CROSS_OBSTACLE_LABELS[kind]|| (river?'PLATAFORMA':'VEHÍCULO');
 const R=(x,y,w,h,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,Math.max(.1,w),Math.max(.1,h),Math.min(r,w/2,h/2));ctx.fill()};
 const O=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()};
 const L=(x,y,x2,y2,c,weight=2)=>{ctx.strokeStyle=c;ctx.lineWidth=weight;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()};
 const P=(pts,c)=>{ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.fillStyle=c;ctx.fill()};
 const labelAt=(a,b,txt,bg,fg='#fff',size=14)=>{ctx.font='900 '+size+'px system-ui';ctx.textAlign='center';const lw=Math.min(w-4,ctx.measureText(txt).width+11);R(a-lw/2,b-size*.8,lw,size+5,5,bg);ctx.fillStyle=fg;ctx.fillText(txt,a,b+1)};
 ctx.save();ctx.translate(x,y);ctx.scale(lane.dir<0?-1:1,1);if(lane.dir<0)ctx.translate(-w,0);
 O(w/2,19,w*.49,8,river?'#003a5877':'#131826bb');
 if(river){
  if(kind==='log'){
   R(1,-24,w-2,48,22,'#402216');R(4,-22,w-8,43,20,'#754222');R(13,-18,w-25,34,15,'#92552e');
   for(let i=0;i<4;i++){const a=14+i*10;L(a,-17,w-21,-17+i*10,'#4b291b',3)}
   O(16,0,15,21,'#d8ad78');O(16,0,10,16,'#946034');O(16,0,6,10,'#e7bd84');O(16,0,2,5,'#754222');
   for(const at of [w*.27,w*.63,w*.84]){R(at-7,-19,22,9,4,'#326d3e');O(at+4,-14,8,4,'#6e9a47')}
  }else if(kind==='raft'){
   R(1,-25,w-2,50,5,'#55351d');for(let i=0;i<6;i++){R(5,-22+i*7.3,w-10,6.4,1,i%2?'#bf7840':'#d39a59')}
   for(const a of [w*.17,w*.83]){R(a-5,-24,10,48,2,'#f1e1b7');L(a-3,-22,a-3,22,'#946d37',2);L(a+3,-22,a+3,22,'#946d37',2)}
   for(const a of [w*.08,w*.92])O(a,0,5,5,'#503721');
  }else if(kind==='ferry'){
   P([[1,-15],[w*.84,-27],[w-1,0],[w*.84,27],[1,15]],'#143e61');P([[5,-12],[w*.82,-23],[w-8,0],[w*.82,23],[5,12]],'#f4f7f5');
   R(17,-17,w*.62,34,5,'#f1eee1');R(w*.72,-12,w*.13,24,4,'#2397b6');R(w*.77,-9,w*.035,18,2,'#103749');
   R(w*.16,-25,13,12,3,'#f05f5c');R(w*.16,13,13,12,3,'#f05f5c');
  }else if(kind==='turtle'){
   R(1,-16,w-2,32,15,'#226049');for(let i=0;i<3;i++){const a=(i+.5)*w/3;O(a,-19,9,7,'#74bb60');O(a,19,9,7,'#74bb60');O(a+w/7,0,11,9,'#b1de65');O(a+w/7+4,-3,2,2,'#182e26');O(a,0,w/6,23,'#163f30');O(a,0,w/6-3,20,'#599f4a');P([[a-w*.08,0],[a-w*.04,-11],[a+w*.04,-11],[a+w*.08,0],[a+w*.04,11],[a-w*.04,11]],'#9fc75c');}
  }else if(kind==='lily'){
   R(1,-14,w-2,28,13,'#26683c');for(let i=0;i<3;i++){const a=(i+.5)*w/3;O(a,0,w/6,25,'#276e3d');O(a,-1,w/6-2,22,'#8cc84b');P([[a,0],[a+w/6,-12],[a+w/6,10]],'#39764a');L(a,0,a-w/9,-12,'#e3ef8b',2);L(a,0,a-w/9,14,'#d5e87a',2);if(i===1){for(let j=0;j<6;j++)O(a+Math.cos(j*Math.PI/3)*10,-8+Math.sin(j*Math.PI/3)*9,7,5,'#f6a8d2');O(a,-8,6,6,'#ffe97d')}}
  }else{
   R(1,-27,w-2,54,10,'#54316d');R(5,-23,w-10,46,9,'#f48fa8');R(10,-18,w-20,36,8,'#f9d8d9');for(let j=0;j<5;j++)L(12+(w-24)*j/4,-16,12+(w-24)*j/4,16,'#c65a8b',2);R(8,-26,22,51,6,'#fff1dc');R(w-30,-26,22,51,6,'#fff1dc');
  }
 }else{
  if(kind==='motorbike'){
   O(w*.15,0,w*.15,9,'#111827');O(w*.85,0,w*.14,9,'#111827');R(w*.12,-13,w*.78,26,9,'#c63a77');R(w*.38,-8,w*.22,16,7,'#24263a');O(w*.58,0,12,12,'#f2f6ff');R(w*.80,-15,8,30,3,'#292d3a');O(w*.94,0,5,6,'#fff7ac');
  }else if(kind==='tractor'){
   R(w*.12,-19,w*.78,38,10,'#cd4a24');for(const a of [w*.23,w*.78]){const v=a<w*.5?15:10;R(a-v,-30,2*v,15,4,'#161922');R(a-v,15,2*v,15,4,'#161922');L(a-v+4,-23,a+v-4,-23,'#626676',3);L(a-v+4,23,a+v-4,23,'#626676',3)}R(w*.24,-14,w*.28,28,5,'#f0e8c9');R(w*.29,-10,w*.18,20,4,'#1d4862');R(w*.58,-6,w*.22,12,4,'#9b2d21');
  }else{
   const heavy=['bus','truck','van'].includes(kind),h=heavy?52:42;
   const color={car:'#e74757',taxi:'#ebbe27',bus:'#7654d2',truck:'#e8eef4',van:'#1c9ab3'}[kind]||'#e74757';
   R(1,-h/2,w-2,h,heavy?7:16,'#162536');R(4,-h/2+3,w-8,h-6,heavy?6:13,color);
   for(const a of [w*.22,w*.76]){R(a-9,-h/2-3,18,8,3,'#111827');R(a-9,h/2-5,18,8,3,'#111827')}
   if(kind==='truck'){R(5,-h/2+4,w*.58,h-8,4,'#f6f8fb');for(let j=0;j<5;j++)L(12+j*w*.085,-h/2+7,12+j*w*.085,h/2-7,'#838d9c',2);R(w*.63,-h/2+3,w*.32,h-6,5,'#db4947')}
   if(kind==='bus'){for(let i=0;i<4;i++){const a=8+i*w*.15;R(a,-h/2+7,w*.115,12,3,'#b9e7ff');R(a,h/2-19,w*.115,12,3,'#b9e7ff')}}
   if(kind==='van')R(w*.07,-h/2+6,w*.53,h-12,4,'#d9f4ff');
   R(w*.68,-h/2+6,w*.22,h-12,5,'#bde8ff');R(w*.72,-h/2+10,w*.14,h-20,3,'#223f5d');
   if(!heavy){R(w*.18,-h/2+6,w*.13,h-12,6,'#263f5f');R(w*.36,-h/2+7,w*.28,h-14,5,kind==='taxi'?'#fae253':'#ff8c9b')}
   for(const dy of [-h/2+7,h/2-16]){R(w-10,dy,7,10,2,'#fff3a1');R(3,dy,6,10,2,'#ff3749')}
  }
 }
 ctx.restore();ctx.save();ctx.translate(x,y);labelAt(w/2,5,label,river?'#153b2ddd':'#2a1839eb',river?'#edffc5':'#fff',kind==='motorbike'?15:kind==='car'||kind==='taxi'||kind==='tractor'?17:20);ctx.restore();
}
