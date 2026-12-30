import {cols,rows} from './snake.mjs'
import {retroTheme} from './snake-retro-core.mjs'
const cell=30,W=cols*cell,H=rows*cell;
const palettes={
 lcd:{bg:'#a9b681',grid:'#a3af78',dark:'#43512d',head:'#263d21',body:'#35502e',shine:'#709254',wall:'#495535',brick:'#8a9766',eyes:'#d3e1ad',fruit:'#384f2a',gold:'#77500b',star:'#415b2c',ice:'#285b58',warning:'#6f4721'},
 light:{bg:'#b2f5d0',grid:'#a7e9c7',dark:'#174439',head:'#105b40',body:'#237356',shine:'#79c795',wall:'#457867',brick:'#79ac91',eyes:'#efffbe',fruit:'#255339',gold:'#9b6500',star:'#608530',ice:'#287c8d',warning:'#b85b37'},
 neon:{bg:'#0c1a31',grid:'#122541',dark:'#06142b',head:'#76fce9',body:'#33b7b5',shine:'#cbfff2',wall:'#7866aa',brick:'#a489d2',eyes:'#143049',fruit:'#ff6d83',gold:'#ffcb52',star:'#f4a1fc',ice:'#83dbff',warning:'#ff9968'},
 candy:{bg:'#fff0dd',grid:'#f8e4cf',dark:'#5a4d72',head:'#266c4c',body:'#39875e',shine:'#d5f7c7',wall:'#71679a',brick:'#d4c9ee',eyes:'#fef0bf',fruit:'#b74054',gold:'#a46b17',star:'#9748a5',ice:'#247f9b',warning:'#a64c3e'}
}
export function retroPalette(theme='lcd',light=false){const key=retroTheme(theme)==='lcd'&&light?'light':retroTheme(theme);return {...palettes[key]}}
const rounded=(c,x,y,w,h,r,fill)=>{c.fillStyle=fill;c.beginPath();if(typeof c.roundRect==='function')c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fill()}
function xy(k){return[k%cols*cell,Math.floor(k/cols)*cell]}
export function retroRenderPosition(old,k,t,wrap){const [a,b]=xy(old??k),[x,y]=xy(k);let dx=x-a,dy=y-b;if(wrap){if(Math.abs(dx)>W/2)dx-=Math.sign(dx)*W;if(Math.abs(dy)>H/2)dy-=Math.sign(dy)*H}return[a+dx*t,b+dy*t]}
function drawFruit(c,f,p,pulse=0){
 if(!f)return;const [x,y]=xy(f.cell),cx=x+15,cy=y+15
 c.save();c.translate(cx,cy-pulse)
 c.fillStyle=p.dark;c.globalAlpha=.20;c.beginPath();c.ellipse(1,10,10,3,0,0,Math.PI*2);c.fill();c.globalAlpha=1
 if(f.kind==='star'){
  c.fillStyle=p.star;c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?5.2:12;c[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.fill()
  rounded(c,-3,-4,4,4,1,p.eyes)
 }else if(f.kind==='ice'){
  rounded(c,-11,-10,22,22,4,p.ice);c.strokeStyle=p.eyes;c.lineWidth=2;c.beginPath();c.moveTo(-7,0);c.lineTo(7,0);c.moveTo(0,-7);c.lineTo(0,7);c.moveTo(-5,-5);c.lineTo(5,5);c.moveTo(-5,5);c.lineTo(5,-5);c.stroke()
 }else{
  const shade=f.kind==='gold'?p.gold:p.fruit
  c.fillStyle=shade;c.beginPath();c.moveTo(0,-7);c.bezierCurveTo(-13,-15,-15,7,-4,12);c.quadraticCurveTo(0,10,4,12);c.bezierCurveTo(15,7,13,-15,0,-7);c.fill();c.strokeStyle=p.dark;c.lineWidth=1.15;c.stroke();
  rounded(c,-1,-14,3,7,1,p.dark);c.fillStyle=p.shine;c.beginPath();c.ellipse(5,-12,5,2.4,-.44,0,Math.PI*2);c.fill()
  rounded(c,-7,-4,5,3,1,p.eyes)
  if(f.kind==='gold'){c.strokeStyle=p.dark;c.lineWidth=1.6;c.beginPath();c.arc(0,0,13,0,Math.PI*2);c.stroke();c.strokeStyle=p.eyes;c.lineWidth=1.3;c.beginPath();c.moveTo(10,-10);c.lineTo(15,-10);c.moveTo(12.5,-12.5);c.lineTo(12.5,-7.5);c.stroke()}
 }
 c.restore()
}
export function retroRenderer(canvas){
 const ctx=canvas.getContext('2d'),layer=document.createElement('canvas');layer.width=W;layer.height=H;const bg=layer.getContext('2d');let lastKey=''
 function draw(s,{theme='lcd',light=false,previous=null,fraction=1,reduced=false}={}){
  theme=retroTheme(theme);const key=theme==='lcd'&&light?'light':theme,p=palettes[key]
  const ck=key+':'+s.mode+':'+s.walls.join(',')
  if(ck!==lastKey){lastKey=ck;bg.fillStyle=p.bg;bg.fillRect(0,0,W,H);bg.fillStyle=p.grid;for(let k=0;k<cols*rows;k++)if((k+Math.floor(k/cols))%2){const[x,y]=xy(k);bg.fillRect(x,y,cell,cell)}
   for(const k of s.walls){const[x,y]=xy(k);rounded(bg,x+1,y+1,28,28,4,p.wall);rounded(bg,x+3,y+4,24,7,2,p.brick);rounded(bg,x+3,y+16,10,7,2,p.brick);rounded(bg,x+16,y+16,11,7,2,p.brick)}
   bg.save();bg.strokeStyle=s.mode==='wrap'?p.shine:p.dark;bg.globalAlpha=s.mode==='wrap'?.8:.32;bg.lineWidth=2.5;if(s.mode==='wrap')bg.setLineDash([11,6]);bg.strokeRect(1.5,1.5,W-3,H-3);bg.restore();
  }
  ctx.clearRect(0,0,W,H);ctx.drawImage(layer,0,0)
  ctx.save();ctx.strokeStyle=p.warning;ctx.lineWidth=3.4;for(const k of s.warning){const[x,y]=xy(k);ctx.globalAlpha=reduced?1:.90+.1*Math.sin((s.steps+fraction)*Math.PI);ctx.setLineDash([6,3]);ctx.strokeRect(x+2,y+2,26,26);ctx.fillStyle=p.warning;ctx.globalAlpha=.28;ctx.fillRect(x+3,y+3,24,24);ctx.globalAlpha=.98;ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(x+8,y+8);ctx.lineTo(x+22,y+22);ctx.moveTo(x+22,y+8);ctx.lineTo(x+8,y+22);ctx.stroke()}ctx.restore()
  const t=reduced?1:Math.max(0,Math.min(1,fraction))
  drawFruit(ctx,s.food,p,reduced?0:Math.sin((s.steps+t)*Math.PI/2)*1.6)
  const positions=s.body.map((k,i)=>retroRenderPosition(previous?.[Math.min(i,previous.length-1)],k,t,s.mode==='wrap'));
  // Modern themes connect the scales into one continuous snake. The LCD
  // theme retains individual pixel blocks for the nostalgic original look.
  if(key==='neon'||key==='candy'){
   ctx.save();ctx.lineJoin=ctx.lineCap='round';ctx.beginPath();
   for(let i=1;i<positions.length;i++){
    const ax=positions[i-1][0]+15,ay=positions[i-1][1]+14;let bx=positions[i][0]+15,by=positions[i][1]+14;
    if(s.mode==='wrap'){if(Math.abs(bx-ax)>W/2)bx-=Math.sign(bx-ax)*W;if(Math.abs(by-ay)>H/2)by-=Math.sign(by-ay)*H}
    const offsets=s.mode==='wrap'?[-W,0,W]:[0],vertical=s.mode==='wrap'?[-H,0,H]:[0];
    for(const dx of offsets)for(const dy of vertical){if(Math.max(ax,bx)+dx< -15||Math.min(ax,bx)+dx>W+15||Math.max(ay,by)+dy< -15||Math.min(ay,by)+dy>H+15)continue;ctx.moveTo(ax+dx,ay+dy);ctx.lineTo(bx+dx,by+dy)}
   }
   ctx.strokeStyle=p.dark;ctx.lineWidth=22;ctx.stroke();ctx.strokeStyle=p.body;ctx.lineWidth=18;ctx.stroke();ctx.restore()
  }
  function segment(x,y,i){
   const isHead=i===0
   rounded(ctx,x+2,y+3,26,25,isHead?10:7,p.dark);rounded(ctx,x+2,y+1,26,25,isHead?10:7,isHead?p.head:p.body)
   rounded(ctx,x+6,y+4,17,4,2,p.shine)
   if(isHead){
    const front=[[0,-1],[1,0],[0,1],[-1,0]][s.dir],side=[-front[1],front[0]]
    for(const j of [-1,1]){rounded(ctx,x+13+front[0]*5+side[0]*j*6,y+11+front[1]*5+side[1]*j*6,5,6,2,p.eyes);rounded(ctx,x+14+front[0]*6+side[0]*j*6,y+12+front[1]*6+side[1]*j*6,2,3,1,p.dark)}
   }else if(i%2===0){rounded(ctx,x+10,y+13,11,7,3,p.shine)}
  }
  for(let i=s.body.length-1;i>=0;i--){
   const [x,y]=positions[i]
   if(s.mode==='wrap'){for(const dx of [-W,0,W])for(const dy of [-H,0,H]){const px=x+dx,py=y+dy;if(px>-cell&&px<W&&py>-cell&&py<H)segment(px,py,i)}}else segment(x,y,i)
  }
  if(s.over&&!s.won&&s.crashCell!=null){const[x,y]=xy(s.crashCell);ctx.strokeStyle=p.warning;ctx.lineWidth=3;ctx.strokeRect(x+2,y+2,26,26);ctx.strokeStyle=p.eyes;ctx.lineWidth=1;ctx.strokeRect(x+5,y+5,20,20)}
  if(!reduced&&s.lastGain&&t<.8){const[x,y]=xy(s.body[0]);ctx.strokeStyle=s.lastGain>=30?p.gold:p.shine;ctx.globalAlpha=1-t;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+15,y+15,12+t*18,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}
 }
 return {draw}
}
