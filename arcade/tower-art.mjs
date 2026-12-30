// Original isometric construction artwork. Pure canvas helpers and a layout
// calculation keep perspective, collision guides, and touch targets aligned.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
export const TOWER_MATERIALS=Object.freeze({
 urban:{wall:'#587eaa',light:'#b4dce9',dark:'#254a6d',roof:'#a9e0e8',glass:['#1d4264','#74c9d7','#2d6a91'],trim:'#d6f6ee',window:'#ffdfa1',sky:['#69b7f3','#9dd7ed','#f7deb5']},
 sunset:{wall:'#b4796b',light:'#f4cb98',dark:'#71445b',roof:'#e9b688',glass:['#70485e','#ecb58e','#8e5e6e'],trim:'#ffdea9',window:'#ffe8b2',sky:['#7c69ac','#e6a7a3','#ffd1a1']},
 orbital:{wall:'#797db2',light:'#d7d9ff',dark:'#393e79',roof:'#c6c4fa',glass:['#363e80','#8faee7','#5657a0'],trim:'#eae9ff',window:'#adffef',sky:['#879cda','#b6cdf4','#e7dcf7']}
});
const mat=k=>TOWER_MATERIALS[k]||TOWER_MATERIALS.urban;
const polygon=(c,points,fill,stroke=null,width=1)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}};
const oval=(c,x,y,rx,ry,color)=>{c.beginPath();c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),0,0,TAU);c.fillStyle=color;c.fill()};
const rect=(c,x,y,w,h,color)=>{if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(x,y,w,h)};
function gradient(c,x,y,x1,y1,colors){const g=c.createLinearGradient(x,y,x1,y1);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function line(c,points,color,width=2,dash=[]){c.save();c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.restore()}
function glow(c,x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#0000');rect(c,x-r,y-r,r*2,r*2,g)}
export function towerLayout(w,h,floors,overview=false){
 const n=Math.max(1,Math.floor(floors)),top=clamp(h*.21,75,145),bottom=12;
 // Overview zooms to fit the actual completed tower, not merely a second
 // camera crop. The play camera retains comfortable floor thickness.
 const step=overview?clamp((h-top-bottom)/(n+1),2.5,39):clamp(h*.072,27,52);
 const cap=Math.max(2,Math.min(overview?n:13,Math.floor((h-top-bottom-step)/step+1e-9)));
 const first=Math.max(0,n-cap),base=h-step-bottom;
 return {step,first,base,cap,levelY:base-(n-first)*step,depth:clamp(step*.52,2.5,24),gap:clamp(step*.48,13,25)};
}
export const towerWorldX=(x,w)=>w*(.10+x*.78);
export const towerWorldWidth=(width,w)=>Math.max(1,width*w*.78);
// Roof, facade glass, mullions, bevels, architectural trim and side depth.
export function paintTowerBlock(c,x,y,w,h,style,floor,{perfect=false,active=false,ghost=false}={}){
 const p=mat(style),depth=clamp(h*.52,2.5,24),dx=depth*.72;
 c.save();c.lineJoin='round';
 if(ghost){polygon(c,[[x,y],[x+w,y],[x+w+dx,y-depth],[x+dx,y-depth]],'#7de8c866','#e2fff2',1.5);c.setLineDash([6,4]);c.strokeStyle='#b9f1e1';c.lineWidth=2;c.strokeRect(x,y,w,h);c.restore();return;}
 const front=gradient(c,x,y,x+w,y+h,[p.light,p.wall,p.dark]);
 if(active){c.shadowColor='#11284765';c.shadowBlur=12;c.shadowOffsetY=6}
 rect(c,x,y,w,h,front);c.shadowBlur=0;c.shadowOffsetY=0;
 polygon(c,[[x,y],[x+dx,y-depth],[x+w+dx,y-depth],[x+w,y]],gradient(c,x,y-depth,x+w,y,[p.roof,p.light,p.wall]),'#ffffff68',1.2);
 polygon(c,[[x+w,y],[x+w+dx,y-depth],[x+w+dx,y+h-depth],[x+w,y+h]],gradient(c,x+w,y-depth,x+w+dx,y+h,[p.wall,p.dark]),'#26395670',1);
 const edge=perfect?'#bafbd0':p.trim,band=Math.min(4,h*.11);
 rect(c,x,y,w,band,edge);rect(c,x,y+h-band,w,band,p.dark);
 if(w>17&&h>12){
  const inner=Math.max(3,w-8),paneCount=Math.max(1,Math.min(15,Math.floor(inner/(h*.66+6)))),paneW=inner/paneCount,top=y+band+2,bottom=y+h-band-2;
  rect(c,x+4,top,inner,bottom-top,gradient(c,x,top,x+w,bottom,p.glass));
  for(let j=0;j<paneCount;j++){
   const l=x+4+j*paneW,lit=(floor*17+j*7)%9<3||floor===0&&j%2===0;
   rect(c,l+2,top+1,paneW-4,bottom-top-2,lit?p.window+'aa':'#bbebff24');rect(c,l+2,top+2,paneW-4,Math.max(1,h*.067),'#f1ffff58');rect(c,l,top,Math.min(2.6,paneW*.16),bottom-top,p.dark);
   if(style==='sunset')rect(c,l+paneW*.53,top,1.5,bottom-top,'#f0bd8c75');
   if(style==='orbital'&&paneW>12)rect(c,l+3,bottom-3,paneW-5,1.6,'#b8f5ed8c')
  }
  if(floor===0&&w>75){const door=Math.min(48,w*.21);rect(c,x+w/2-door/2,y+band+1,door,h-band-2,'#203751');rect(c,x+w/2-1,y+band+1,2,h-band-2,p.window);rect(c,x+w/2-door/2,y+band+1,door,3,p.light)}
 }else if(w>24&&h>=4){
  // When zoomed out to 30–50 storeys, preserve window rhythm with small
  // lit panes rather than rendering dozens of featureless metal bands.
  const span=w-8,n=Math.max(2,Math.min(18,Math.floor(span/13))),pw=span/n;
  for(let j=0;j<n;j++){const l=x+4+j*pw;rect(c,l+1.4,y+band+1,Math.max(1,pw-2.6),Math.max(1,h-band*2-2),(floor*13+j*5)%7<2?p.window+'a6':p.glass[1]+'75');}
 }
 if(w>28&&h>=10){line(c,[[x+dx+3,y-depth+3],[x+w+dx-3,y-depth+3]],'#fff8d755',1.4);for(let j=0;j<Math.min(5,Math.floor(w/45));j++)rect(c,x+7+j*40,y-3,12,1.4,p.dark+'6b')}
 if(perfect){c.strokeStyle='#b4ffd28f';c.lineWidth=2;c.strokeRect(x+1,y+1,Math.max(0,w-2),Math.max(0,h-2))}
 c.restore();
}
export function makeTowerBlockAtlas(create,scale=1.5){
 const cache=new Map();
 return {draw(c,x,y,w,h,style,floor,opts={}){
  if(opts.active||opts.ghost||h<12){paintTowerBlock(c,x,y,w,h,style,floor,opts);return}
  const key=[Math.round(w*8)/8,Math.round(h*8)/8,style,floor,!!opts.perfect].join('|');
  if(!cache.has(key)){
   if(cache.size>=36)cache.delete(cache.keys().next().value);
   const margin=30,sw=w+margin*2,sh=h+margin*2,canvas=create(Math.ceil(sw*scale),Math.ceil(sh*scale)),ctx=canvas.getContext('2d');
   ctx.scale(canvas.width/sw,canvas.height/sh);paintTowerBlock(ctx,margin,margin,w,h,style,floor,opts);cache.set(key,{canvas,sw,sh,margin});
  }
  const item=cache.get(key);c.drawImage(item.canvas,x-item.margin,y-item.margin,item.sw,item.sh);
 },clear(){cache.clear()},get size(){return cache.size}}
}
export function paintTowerSky(c,w,h,style,stage){
 const p=mat(style),colors=stage===1?p.sky:stage===2?[p.sky[0],p.sky[1],'#edc4a6']:stage===3?['#4b508c','#9b8cb9','#f3bba7']:['#152344','#45518b','#91aacb'];
 rect(c,0,0,w,h,gradient(c,0,0,0,h,colors));
 const sunX=w*(stage%2?.72:.27),sunY=h*(stage===3?.25:.14),radius=Math.min(w,h)*.13;
 glow(c,sunX,sunY,radius*2.8,stage>=3?'#cfdbf752':'#ffe9ae68');oval(c,sunX,sunY,radius,radius,stage===4?'#e0e8f4a5':'#ffe7b6');
 if(stage===4){for(let i=0;i<85;i++){const x=(i*133.7)%w,y=(i*87.9)%(h*.78),r=i%7===0?1.8:.85;oval(c,x,y,r,r,'#f2f5fd84')}}
 if(stage<=2){
  for(let layer=0;layer<3;layer++)for(let i=0;i<18;i++){
   const bw=w/14,xx=i*bw-layer*13-33,top=h*(.39+layer*.13)+((i*67+layer*71)%127)*h/550;
   const dark=layer===0?'#527aa55f':layer===1?'#49688894':'#355371aa';
   rect(c,xx,top,bw-4,h-top,dark);rect(c,xx+5,top-8,bw-14,8,dark);
   if(i%3===0)line(c,[[xx+bw*.56,top-8],[xx+bw*.56,top-27]],dark,2);
   for(let j=top+12;j<h;j+=21)for(let k=0;k<3;k++)rect(c,xx+5+k*(bw-12)/3,j,Math.max(2,(bw-16)/3-2),9,(i+k+Math.floor(j/21))%5===0?'#fff0b470':'#c3eaff27')
  }
 }else if(stage===3){
  for(let i=0;i<12;i++){const x=i*w/11,y=h*(.68+(i%4)*.07);oval(c,x,y,w*.14,h*.047,'#e0d8ee66');oval(c,x-w*.04,y-h*.023,w*.08,h*.035,'#f7dfdf71')}
 }else{
  polygon(c,[[0,h*.91],[w*.22,h*.78],[w*.54,h*.85],[w*.79,h*.73],[w,h*.88],[w,h],[0,h]],'#38486c9c');
  // A distant civilian research satellite and its solar arrays.
  const x=w*.19,y=h*.19;
  rect(c,x-21,y-7,42,14,'#ced7e7aa');for(const side of [-1,1]){const sx=x+side*35-(side<0?20:0);rect(c,sx,y-11,20,22,'#7698cfb0');for(let i=0;i<4;i++)rect(c,sx+i*5,y-11,1,22,'#c7dcff66')}
 }
 // Foundation grid/landing ground, lighter in foreground.
 const y=h*.963;if(stage<=2){rect(c,0,y,w,h-y,gradient(c,0,y,0,h,[p.light,p.dark]));for(let x=-w;x<2*w;x+=55)line(c,[[w*.5+(x-w*.5)*.17,y],[x,h]],'#e4f3f755',1.5)}else rect(c,0,y,w,h-y,gradient(c,0,y,0,h,['#0000',p.dark+'7a']))
}
export function paintTowerAtmosphere(c,w,h,stage,t,reduced=false){
 if(reduced)return;const time=t*.001;
 for(let i=0;i<(stage===4?3:5);i++){
  const x=((time*(6+i*1.8)+i*w*.31)%(w+220))-110,y=h*(.16+i*.15);
  if(stage===4){oval(c,x,y,2,2,'#e5f7ff8f');line(c,[[x-6,y+1],[x+3,y]],'#a8e1ff65',1.1)}
  else {const color=stage===3?'#fff1d978':'#fff8e954';oval(c,x,y,w*.075,12,color);oval(c,x-21,y-8,w*.044,17,color);oval(c,x+23,y-9,w*.035,15,color)}
 }
}
export function paintTowerCrane(c,w,x,y,bw,depth,style,active=true){
 const p=mat(style),cx=x+bw/2,rail=10,hookY=Math.max(rail+14,y-depth-31);
 // A trussed overhead beam and movable trolley; cable always connects
 // exactly to the moving block rather than clipping out of the screen.
 rect(c,0,rail,w,9,'#293d59cc');rect(c,0,rail+1,w,3,p.roof+'aa');
 for(let i=0;i<w;i+=34)line(c,[[i,rail+2],[i+17,rail+8],[i+34,rail+2]],'#aabbd377',1.3);
 rect(c,cx-14,rail-4,28,19,'#e9ac47');rect(c,cx-11,rail,22,4,'#fff0ad');
 line(c,[[cx-5,rail+13],[cx-5,hookY],[x+bw*.15,y-depth-2]],'#30384b',2.4);
 line(c,[[cx+5,rail+13],[cx+5,hookY],[x+bw*.85,y-depth-2]],'#30384b',2.4);
 rect(c,cx-10,hookY-7,20,10,'#f1b954');rect(c,cx-7,hookY-5,14,3,'#72502e');
 rect(c,x+bw*.13,y-depth-4,bw*.74,4,active?'#f9cc70':'#c0c9d3')
}
