// Original orchard artwork: cached Canvas vector layers, no image/network
// dependencies. Sprite sizes are independent of the screen's pixel ratio.
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const FRUIT_ART={
 watermelon:['#143d39','#4ec776','#f4dec0','#fa657c','#432436'],
 orange:['#aa4112','#ff9e2c','#ffe4a3','#ffbe58','#fff5d3'],
 apple:['#8b203d','#ef4d53','#ffcaca','#fff1c3','#6b3e25'],
 berry:['#a32658','#ff527c','#ffd2da','#ff9dba','#ffefc0'],
 lemon:['#c98e14','#ffe34d','#fff8cc','#fff3a5','#e3bf46'],
 pineapple:['#99621c','#f4bd46','#ffe8a0','#ffe29a','#d8ad53'],
 kiwi:['#6a482c','#a98141','#e9d294','#80d853','#3b302c'],
 peach:['#c35f48','#fa9a76','#ffe1a1','#ffd59b','#9a5234'],
 starfruit:['#bc8b1b','#f8d854','#fff8c5','#ffe467','#a97e20'],
 bomb:['#101c35','#34466d','#c9e6f8','#ff8a5f','#fbc48c']
};
const ell=(c,x,y,rx,ry,fill,angle=0)=>{c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fillStyle=fill;c.fill()};
const poly=(c,p,fill,stroke=null,w=1)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}};
const rnd=(c,x,y,w,h,r,fill)=>{c.beginPath();const q=Math.min(r,w/2,h/2);if(typeof c.roundRect==='function')c.roundRect(x,y,w,h,q);else{c.moveTo(x+q,y);c.arcTo(x+w,y,x+w,y+h,q);c.arcTo(x+w,y+h,x,y+h,q);c.arcTo(x,y+h,x,y,q);c.arcTo(x,y,x+w,y,q);c.closePath()}c.fillStyle=fill;c.fill()};
function glow(c,x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function gradient(c,kind,r){const [dark,base,light]=FRUIT_ART[kind];const g=c.createRadialGradient(-r*.29,-r*.45,r*.04,0,0,r*1.12);g.addColorStop(0,light);g.addColorStop(.32,base);g.addColorStop(.74,base);g.addColorStop(1,dark);return g}
function leaf(c,x,y,size,angle=0,dark=false){c.save();c.translate(x,y);c.rotate(angle);const g=c.createLinearGradient(0,-size*.26,0,size*.27);g.addColorStop(0,dark?'#408966':'#b6e37b');g.addColorStop(1,dark?'#185745':'#238663');c.beginPath();c.moveTo(-size*.5,0);c.quadraticCurveTo(0,-size*.65,size*.5,0);c.quadraticCurveTo(0,size*.65,-size*.5,0);c.fillStyle=g;c.fill();c.beginPath();c.moveTo(-size*.34,0);c.lineTo(size*.4,0);c.strokeStyle='#d3f3ab80';c.lineWidth=Math.max(.6,size*.035);c.stroke();c.restore()}
function stem(c,r){c.beginPath();c.moveTo(0,-r*.66);c.quadraticCurveTo(-r*.08,-r*.91,r*.1,-r*1.12);c.strokeStyle='#865337';c.lineWidth=r*.11;c.lineCap='round';c.stroke();leaf(c,r*.29,-r*.88,r*.65,-.38)}
function star(c,r){const p=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,d=r*(i%2?.57:1);p.push([Math.cos(a)*d,Math.sin(a)*d])}return p}
// Canvas atlas includes shape and shadow so per-frame work is just drawImage.
export function paintFruitBody(c,kind,r){
 const p=FRUIT_ART[kind]||FRUIT_ART.orange,g=gradient(c,kind,r);
 c.save();c.lineJoin='round';c.shadowColor='#07131b65';c.shadowBlur=r*.22;c.shadowOffsetY=r*.17;
 if(kind==='watermelon'){
  c.save();ell(c,0,0,r*1.02,r, '#184e42');c.shadowBlur=0;c.beginPath();c.ellipse(0,0,r*.97,r*.97,0,0,TAU);c.clip();
  const gg=c.createRadialGradient(-r*.3,-r*.4,0,0,0,r*1.15);gg.addColorStop(0,'#89dc89');gg.addColorStop(.48,'#36a76c');gg.addColorStop(1,'#184d43');ell(c,0,0,r,r,gg);
  for(let j=-3;j<=3;j++){c.beginPath();c.moveTo(j*r*.23,-r*1.02);c.bezierCurveTo(j*r*.54-r*.13,-r*.36,j*r*.48+r*.17,r*.38,j*r*.23,r*1.02);c.strokeStyle=j%2?'#155b4bdd':'#1d7554b8';c.lineWidth=r*.13;c.stroke()}
  ell(c,-r*.32,-r*.41,r*.31,r*.13,'#def6d567',-.5);c.restore();
 }else if(kind==='apple'||kind==='peach'||kind==='berry'){
  c.beginPath();c.moveTo(0,-r*.67);c.bezierCurveTo(-r*.8,-r*1.19,-r*1.15,-r*.24,-r*.86,r*.32);
  if(kind==='berry'){c.bezierCurveTo(-r*.55,r*.76,-r*.18,r*.93,0,r*1.02);c.bezierCurveTo(r*.18,r*.93,r*.55,r*.76,r*.86,r*.32)}else{
   c.bezierCurveTo(-r*.73,r*.92,-r*.27,r*1.03,0,r*.82);c.bezierCurveTo(r*.27,r*1.03,r*.73,r*.92,r*.86,r*.32)}
  c.bezierCurveTo(r*1.15,-r*.24,r*.8,-r*1.19,0,-r*.67);c.fillStyle=g;c.fill();c.shadowBlur=0;c.shadowOffsetY=0;
  if(kind==='berry'){
   for(let j=0;j<4;j++)for(let i=0;i<4-j;i++){let x=(i-(3-j)/2)*r*.39,y=(j-1.35)*r*.39;ell(c,x,y,r*.06,r*.09,'#a0365090',-.2);ell(c,x-r*.012,y-r*.02,r*.038,r*.061,'#ffedb1',-.2)}
   for(let j=-2;j<=2;j++)leaf(c,j*r*.20,-r*.75,r*.66,j*.48-1.4);
  }else{
   if(kind==='peach'){c.beginPath();c.moveTo(r*.20,-r*.56);c.bezierCurveTo(r*.55,-r*.05,r*.25,r*.52,r*.06,r*.82);c.strokeStyle='#a64e4965';c.lineWidth=r*.07;c.stroke()}
   stem(c,r);
  }
  ell(c,-r*.40,-r*.33,r*.22,r*.31,'#fff6dc55',-.34);
 }else if(kind==='pineapple'){
  ell(c,0,r*.12,r*.73,r*.90,g);c.shadowBlur=0;c.save();c.beginPath();c.ellipse(0,r*.12,r*.70,r*.86,0,0,TAU);c.clip();
  for(let j=-3;j<=3;j++)for(let i=-2;i<=2;i++){let x=(i+(j%2)*.5)*r*.36,y=j*r*.30;poly(c,[[x,y-r*.18],[x+r*.20,y],[x,y+r*.18],[x-r*.20,y]],'#ffa83828','#98612d90',r*.04);ell(c,x,y,r*.04,r*.047,'#8a603c8f')}
  c.restore();for(let j=-2;j<=2;j++)leaf(c,j*r*.14,-r*.98,r*(.74+(.22*(2-Math.abs(j)))),-Math.PI/2+j*.30,j%2===0);ell(c,-r*.28,-r*.32,r*.11,r*.28,'#fff4bd75',-.2)
 }else if(kind==='starfruit'){
  poly(c,star(c,r),g,'#a97b32',r*.06);c.shadowBlur=0;
  for(let i=0;i<5;i++){const a=-Math.PI/2+i*TAU/5;poly(c,[[0,0],[Math.cos(a-.42)*r*.65,Math.sin(a-.42)*r*.65],[Math.cos(a)*r*.9,Math.sin(a)*r*.9]],'#fff4ae75');}
  ell(c,-r*.12,-r*.38,r*.13,r*.24,'#ffffe7c0',-.42)
 }else if(kind==='bomb'){
  ell(c,0,0,r*.91,r*.91,g);c.shadowBlur=0;
  ell(c,-r*.29,-r*.32,r*.24,r*.16,'#d8f6ff79',-.45);rnd(c,-r*.27,-r*1.07,r*.54,r*.33,r*.09,'#78889c');
  c.beginPath();c.moveTo(0,-r*1.05);c.quadraticCurveTo(r*.28,-r*1.38,r*.57,-r*1.10);c.strokeStyle='#e1b576';c.lineCap='round';c.lineWidth=r*.10;c.stroke();
  glow(c,r*.59,-r*1.12,r*.40,'#ffbe5ace');poly(c,star(c,r*.22).map(([x,y])=>[x+r*.59,y-r*1.12]),'#fff2ac');
  c.beginPath();c.arc(0,r*.06,r*.52,0,TAU);c.fillStyle='#15243b';c.fill();c.strokeStyle='#ffad87';c.lineWidth=r*.045;c.stroke();
  c.fillStyle='#fff9e8';c.font='900 '+Math.round(r*.85)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('!',0,r*.11);
 }else{
  const kiwi=kind==='kiwi',lemon=kind==='lemon';
  ell(c,0,0,r*(lemon?1.03:kiwi?.83:.94),r*(lemon?.78:kiwi?1.0:.94),g);c.shadowBlur=0;
  if(lemon){ell(c,-r*.94,0,r*.17,r*.20,'#e4b525');ell(c,r*.94,0,r*.17,r*.20,'#e4b525')}
  if(kind==='orange')leaf(c,r*.17,-r*.89,r*.59,-.38);
  for(let j=0;j<(kiwi?35:21);j++){const a=j*2.399963,d=r*(.21+(j%9)*.07);let x=Math.cos(a)*d,y=Math.sin(a)*d;
   if(lemon&&Math.abs(y)>r*.6)continue;ell(c,x,y,r*(kiwi?.025:.018),r*(kiwi?.055:.021),kiwi?'#69452ba0':'#9c642c54',a)}
  ell(c,-r*.33,-r*.31,r*.29,r*.13,'#fff7d669',-.43);
 }
 c.restore()
}
// Cross-section of each fruit (rather than a generic yellow oval).
export function paintFruitFace(c,kind,r){
 const p=FRUIT_ART[kind]||FRUIT_ART.orange;c.save();
 const oval=kind==='pineapple'?1.08:.86;
 ell(c,0,0,r*.83,r*oval,p[0]);ell(c,0,0,r*.75,r*(oval-.08),p[2]);ell(c,0,0,r*.66,r*(oval-.18),p[3]);
 if(['orange','lemon'].includes(kind)){
  for(let i=0;i<9;i++){const a=i*TAU/9;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*r*.66,Math.sin(a)*r*(oval-.18));c.strokeStyle='#fff5d4bd';c.lineWidth=r*.035;c.stroke()}
 }else if(kind==='watermelon'||kind==='kiwi'){
  if(kind==='kiwi')ell(c,0,0,r*.23,r*.35,'#f4f4b9');
  for(let i=0;i<12;i++){const a=i*TAU/12,d=kind==='kiwi'?.38:.43;ell(c,Math.cos(a)*r*d,Math.sin(a)*r*d,r*.035,r*.072,p[4],a-Math.PI/2)}
 }else if(kind==='peach'||kind==='apple'){
  ell(c,0,0,r*.13,r*.3,kind==='peach'?'#ae643a':'#e8cb9f');if(kind==='apple'){ell(c,-r*.11,-r*.02,r*.04,r*.1,p[4],.3);ell(c,r*.11,-r*.02,r*.04,r*.1,p[4],-.3)}
 }else if(kind==='starfruit'){poly(c,star(c,r*.57),'#ffe986','#fff5b0',r*.035);ell(c,0,0,r*.08,r*.18,p[4])}
 else{for(let i=0;i<6;i++){const a=i*TAU/6;ell(c,Math.cos(a)*r*.41,Math.sin(a)*r*.41,r*.026,r*.04,p[4],a)}}
 c.restore();
}
export function makeFruitAtlas(create,scale=1.5){
 const cache=new Map(),size=160,bodyR=46;
 return {draw(c,kind,x,y,r,angle=0){
   if(!cache.has(kind)){const s=create(Math.ceil(size*scale),Math.ceil(size*scale)),a=s.getContext('2d');a.scale(scale,scale);a.translate(size/2,size/2+5);paintFruitBody(a,kind,bodyR);cache.set(kind,s)}
   c.save();c.translate(x,y);c.rotate(angle);const side=size*r/bodyR;c.drawImage(cache.get(kind),-side/2,-side/2-5*r/bodyR,side,side);c.restore();
  },clear(){cache.clear()},get size(){return cache.size}}
}
export const FRUIT_SCENES=[
 {name:'Invernadero del Alba',top:'#1a453b',mid:'#59876d',floor:'#253f35',accent:'#e5e7a1',dark:'#193d33',leaf:'#38684e'},
 {name:'Huerto del Atardecer',top:'#4a295c',mid:'#9b5d79',floor:'#4c2a45',accent:'#ffca81',dark:'#452e54',leaf:'#6e486e'},
 {name:'Festival de la Luna',top:'#152544',mid:'#40537d',floor:'#24334d',accent:'#83dfed',dark:'#15273f',leaf:'#30536e'}
];
export function paintOrchardBackdrop(c,w,h,stage){
 const s=FRUIT_SCENES[clamp(stage-1,0,2)],g=c.createLinearGradient(0,0,0,h);
 g.addColorStop(0,s.top);g.addColorStop(.56,s.mid);g.addColorStop(1,s.floor);c.fillStyle=g;c.fillRect(0,0,w,h);
 // Layered sky and curved canopy. All decor stays lower contrast than targets.
 glow(c,w*.55,h*.24,Math.max(w,h)*.62,s.accent+'38');
 for(let j=0;j<3;j++){
  c.beginPath();c.moveTo(0,h*(.62+j*.09));
  for(let i=0;i<=8;i++){const x=i*w/8,y=h*(.62+j*.09)+Math.sin(i*1.36+j*2)*h*.06; c.lineTo(x,y)}
  c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.fillStyle=j===0?s.dark+'50':j===1?s.dark+'78':s.dark+'99';c.fill()
 }
 // The three phases have different scenery as well as colour. Decorative
 // elements stay around the edges or low-contrast behind moving fruit.
 if(stage===1){
  c.strokeStyle=s.accent+'24';c.lineWidth=5;
  for(let i=0;i<5;i++){const x=i*w/4;c.beginPath();c.moveTo(x,h*.91);c.lineTo(x,h*.23);c.quadraticCurveTo(x,h*.07,w*.5,-h*.04);c.stroke()}
  for(let i=0;i<3;i++){const y=h*(.14+i*.18);c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(w*.5,y-h*.041,w,y);c.stroke()}
  for(let side of [0,1]){
   let xx=side?w:0;c.save();c.translate(xx,0);c.scale(side?-1:1,1);
   c.beginPath();c.moveTo(0,h*.88);c.quadraticCurveTo(55,h*.46,9,h*.08);c.strokeStyle=s.dark;c.lineWidth=20;c.stroke();
   for(let i=0;i<10;i++){const y=h*(.06+i*.08),x=12+(i%3)*12;leaf(c,x,y,42+i%3*9,Math.sin(i*1.5)*.8-.25,true)}c.restore()
  }
  for(let j=0;j<3;j++){const x=w*(.19+j*.31),y=h*(.07+(j%2)*.034);c.strokeStyle=s.accent+'44';c.lineWidth=2;c.beginPath();c.moveTo(x,0);c.lineTo(x,y);c.stroke();glow(c,x,y+14,100,s.accent+'39');rnd(c,x-12,y,24,29,8,s.accent+'74');c.strokeStyle='#172d3544';c.strokeRect(x-9,y+4,18,20)}
 }else if(stage===2){
  // Orchard at sunset: layered distant trees, hand-built wooden fence and
  // softly glowing sun. Keep center free of high-contrast detail.
  glow(c,w*.72,h*.19,Math.max(w,h)*.35,'#ffc88942');ell(c,w*.72,h*.19,58,58,'#ffdc9e80');
  for(let i=0;i<10;i++){const x=i*w/9,y=h*.72,scale=.6+.4*Math.sin(i*1.2)**2;c.save();c.translate(x,y);c.scale(scale,scale);rnd(c,-6,-h*.20,12,h*.25,5,'#3e294a70');for(let k=0;k<4;k++)ell(c,(k-1.5)*21,-h*.22+(k%2)*18,36,30,'#58365368');c.restore()}
  for(let side of [0,1]){
   const x=side?w:0;c.save();c.translate(x,0);c.scale(side?-1:1,1);
   c.beginPath();c.moveTo(-12,h*.86);c.quadraticCurveTo(46,h*.43,20,h*.12);c.strokeStyle='#412e4d';c.lineWidth=27;c.stroke();
   for(let i=0;i<7;i++){const y=h*(.09+i*.085),x2=18+(i%3)*25;ell(c,x2,y,47+(i%2)*12,33,'#533b5d');leaf(c,x2+15,y-9,64,-.4,true);if(i%2===0)ell(c,x2+34,y+11,8,8,'#d8867960')}c.restore()
  }
  for(let i=0;i<12;i++){const x=i*w/11;c.fillStyle='#56384d87';c.fillRect(x,h*.82,8,h*.11);poly(c,[[x,h*.82],[x+4,h*.80],[x+8,h*.82]],'#aa6d7890')}
  c.fillStyle='#65454d80';c.fillRect(0,h*.85,w,6);c.fillRect(0,h*.90,w,6)
 }else{
  // Night festival with lantern ropes and silhouettes of stalls.
  ell(c,w*.76,h*.15,42,42,'#a7d8e4a4');glow(c,w*.76,h*.15,120,'#a4dcef24');
  for(let i=0;i<32;i++)ell(c,((i*139.9)%w),h*(.03+((i*37)%31)/100),i%5===0?1.8:1.1,i%5===0?1.8:1.1,'#e5eec16b');
  c.beginPath();c.moveTo(0,h*.03);c.quadraticCurveTo(w*.5,h*.18,w,h*.03);c.strokeStyle='#e3d7aa60';c.lineWidth=2.5;c.stroke();
  for(let j=0;j<9;j++){const a=(j+.5)/9,x=w*a,y=h*(.03+.30*a*(1-a));c.strokeStyle='#eee4b870';c.beginPath();c.moveTo(x,y);c.lineTo(x,y+12);c.stroke();glow(c,x,y+28,65,'#ffc27d28');ell(c,x,y+27,12,18,'#d69a6ea6');c.fillStyle='#eed4a666';c.fillRect(x-10,y+26,20,2);}
  for(let side of [0,1]){
   const x=side?w-76:76,y=h*.79;poly(c,[[x-82,y-45],[x+82,y-45],[x+102,y],[x-102,y]],'#293b61c0');c.fillStyle='#20334bba';c.fillRect(x-75,y,150,h*.16);
   for(let k=-3;k<=3;k++){const xx=x+k*22;c.fillStyle='#7699ad46';c.fillRect(xx,y+8,6,h*.13)}ell(c,x,y+13,18,5,'#e6ca9990')
  }
 }
 // Carved counter and perspective wood slats read as an arcade stall.
 const floor=h*.945;const fg=c.createLinearGradient(0,floor,0,h);fg.addColorStop(0,s.accent+'75');fg.addColorStop(.12,'#704e3b');fg.addColorStop(.3,'#4e3832');fg.addColorStop(1,'#201f31');c.fillStyle=fg;c.fillRect(0,floor,w,h-floor);
 c.strokeStyle='#f3d3a640';c.lineWidth=2;for(let x=-w;x<2*w;x+=64){c.beginPath();c.moveTo(w*.5+(x-w*.5)*.35,floor);c.lineTo(x,h);c.stroke()}
 c.fillStyle='#e2c38c55';c.fillRect(0,floor,w,3);
 const vignette=c.createRadialGradient(w*.5,h*.48,Math.min(w,h)*.17,w*.5,h*.48,Math.max(w,h)*.66);
 vignette.addColorStop(0,'#0000');vignette.addColorStop(1,'#09152169');c.fillStyle=vignette;c.fillRect(0,0,w,h)
}
