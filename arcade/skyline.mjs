// Parallax layers use floor height as the world coordinate.
export function skyline(ctx,w,h,floor,time){
 const phase=Math.min(3,Math.floor(floor/6)),t=time*.001
 const colors=[['#378af8','#8ee8ff','#fff2b0'],['#6754be','#f29698','#ffe1a0'],['#171c5a','#71469c','#f2899b'],['#080c35','#282474','#156898']][phase]
 const box=(x,y,width,height,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,width,height)}
 function oval(x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fillStyle=color;ctx.fill()}
 const grad=ctx.createLinearGradient(0,0,0,h)
 colors.forEach((c,i)=>grad.addColorStop(i/2,c));box(0,0,w,h,grad)
 if(phase>=2)for(let j=0;j<90;j++)oval(j*117%w,j*199%h,1.6,1.6,'#ffffffad')
 const sunY=phase===1?h*.53:h*.2
 oval(556,sunY,102,102,'#fff2b32b');oval(556,sunY,75,75,phase>1?'#e4e6ff':'#ffe898')
 if(phase===3){ctx.save();ctx.translate(556,sunY);ctx.rotate(-.3);oval(0,0,140,15,'#edcfffad');ctx.restore()}
 for(let j=0;j<6;j++){
  const x=(j*293+t*(7+j*2))%(w+320)-160,y=90+j*111+floor*7
  oval(x,y,97,18,'#ffffff77');oval(x-20,y-14,39,23,'#ffffff7d');oval(x+22,y-22,32,31,'#ffffff79')
 }
 for(let layer=0;layer<2;layer++)for(let i=0;i<13;i++){
  const x=i*65-25+layer*18,top=h*(.31+.18*layer)+((i+4*layer)*113%278)+floor*(19+layer*16)
  if(top>h)continue
  box(x,top,67,h-top,layer?'#385680':'#5b84b4aa')
  box(x+13,top-17,34,17,'#405881')
  box(x+42,top-44,3,44,'#3e4f74')
  for(let j=top+13;j<h;j+=24)for(let k=0;k<3;k++)box(x+6+k*19,j,12,14,(i+k+Math.floor(j/24))%3?'#ffffff3d':'#ffe699')
 }
 if(phase<3){
  const x=(t*27)%1020-145,y=136+Math.sin(t*.7)*15
  box(x-32,y+12,64,4,'#483968');box(x-14,y-4,28,28,'#7c4d28')
  oval(x,y-58,50,57,'#f45159');oval(x,y-58,32,57,'#ffcd56');oval(x,y-58,14,57,'#f45159')
 }else{
  const x=(t*50)%1020-130;box(x,154,144,26,'#74a8ea');box(x+54,140,39,51,'#e2eeff')
  for(let j=0;j<7;j++)box(x+j*23,154,3,26,'#292959')
 }
}
export function facade(ctx,x,y,w,h,floor){
 if(w<20)return
 const glass=ctx.createLinearGradient(x,0,x+w,0)
 glass.addColorStop(0,'#14294e');glass.addColorStop(.38,'#4896c3');glass.addColorStop(1,'#14315e')
 ctx.fillStyle=glass;ctx.fillRect(x+4,y+5,w-8,h-9)
 const n=Math.floor((w-8)/29)
 for(let j=0;j<n;j++){
  const width=(w-8)/n,l=x+4+j*width
  ctx.fillStyle=(j*7+floor*3)%5<2?'#ffdc81':'#b1ffff33'
  ctx.fillRect(l+2,y+6,width-5,h-12)
  ctx.fillStyle='#112043';ctx.fillRect(l,y+4,3,h-8)
  ctx.fillStyle='#ffffff66';ctx.fillRect(l+3,y+6,width-5,3)
 }
 ctx.fillStyle='#fdf3d6';ctx.fillRect(x,y,w,4)
 ctx.fillStyle='#10214297';ctx.fillRect(x,y+h-4,w,4)
 if(floor===0&&w>80){ctx.fillStyle='#152b4d';ctx.fillRect(x+w/2-26,y+3,52,h-3);ctx.fillStyle='#edcb79';ctx.fillRect(x+w/2-1,y+3,2,h-3)}
}
export function crane(ctx,x,y,w){
 const c='#f9b727'
 ctx.strokeStyle='#294262';ctx.lineWidth=3
 ctx.beginPath();ctx.moveTo(x+w/2,-10);ctx.lineTo(x+w/2,y-90);ctx.lineTo(x+w*.14,y-22);ctx.moveTo(x+w/2,y-90);ctx.lineTo(x+w*.85,y-22);ctx.stroke()
 ctx.fillStyle=c;ctx.fillRect(x+w/2-11,y-108,22,26)
 ctx.fillStyle='#302035';ctx.fillRect(x+w/2-10,y-99,20,5)
 ctx.fillStyle=c;ctx.fillRect(x,y-26,w,8)
}
