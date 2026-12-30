// Original silent short cartoons; captions are local and no video/music is borrowed.
const shows=[
 {name:'Nora y la zanahoria',captions:['Nora encuentra una zanahoria enorme.','La intenta levantar… ¡es más pesada que ella!','Pide ayuda. Entre los dos logran moverla.','¡Compartir hace la merienda más rica!']},
 {name:'Pipo y la semilla',captions:['Pipo descubre una semillita.','Busca agua y cuida el suelo.','Con paciencia, la planta comienza a crecer.','¡Una flor gigante le da las gracias!']},
 {name:'Cosmo y la estrella',captions:['Cosmo quiere alcanzar una estrella.','Salta muy alto, pero vuelve a la tierra.','Construye un pequeño cohete de cartón.','¡La estrella decide viajar con él!']}
];
export function cartoonFrame(seconds){const t=Math.max(0,Number(seconds)||0),index=Math.floor(t/18)%shows.length,local=t%18,beat=Math.min(3,Math.floor(local/4.5));return {index,local,beat,...shows[index],caption:shows[index].captions[beat]}}
export function localCartoons(root,{reduced=false,episode=0}={}){
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;canvas.setAttribute('aria-label','Dibujos animados originales de Pulso');
 const text=document.createElement('div');text.className='p-cartoon-caption';text.setAttribute('role','status');root.append(canvas,text);const c=canvas.getContext('2d');
 const start=performance.now()-episode*18000;let raf=0,last=-1,caption='',closed=false;
 const oval=(x,y,rx,ry,color)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill()};
 const box=(x,y,w,h,r,col)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill()};
 const star=(x,y,r,col)=>{c.beginPath();for(let i=0;i<10;i++){let a=i*Math.PI/5-Math.PI/2,v=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*v,y+Math.sin(a)*v)}c.closePath();c.fillStyle=col;c.fill()};
 function eyes(x,y,wide=false){oval(x-12,y,7,wide?10:8,'#fff');oval(x+12,y,7,wide?10:8,'#fff');oval(x-10,y+1,3,4,'#22313f');oval(x+14,y+1,3,4,'#22313f')}
 function bunny(x,y,col,hop=0){y-=hop;oval(x,y+56,38,9,'#243d5055');oval(x-16,y-40,10,32,col);oval(x+14,y-40,10,32,col);oval(x-16,y-42,5,23,'#ffb7c5');oval(x+14,y-42,5,23,'#ffb7c5');oval(x,y+27,37,39,col);oval(x,y-4,39,35,col);eyes(x,y-8);oval(x,y+8,5,4,'#a45d77');oval(x-28,y+51,15,8,col);oval(x+28,y+51,15,8,col)}
 function robot(x,y,col='#86cede'){oval(x,y+61,42,8,'#25384744');box(x-31,y-45,62,56,13,col);box(x-27,y+13,54,44,11,col);box(x-42,y+18,12,34,7,col);box(x+30,y+18,12,34,7,col);box(x-22,y+53,16,11,5,'#395f75');box(x+6,y+53,16,11,5,'#395f75');box(x-23,y-34,46,31,9,'#234f69');eyes(x,y-20);oval(x,y+32,9,9,'#ffdc76');c.strokeStyle='#395f75';c.lineWidth=4;c.beginPath();c.moveTo(x,y-45);c.lineTo(x,y-60);c.stroke();oval(x,y-63,6,6,'#f5b777')}
 function cat(x,y){oval(x,y+46,33,8,'#091d3570');oval(x,y+17,34,36,'#f3b35c');c.fillStyle='#f3b35c';c.beginPath();c.moveTo(x-30,y-16);c.lineTo(x-23,y-53);c.lineTo(x-7,y-32);c.lineTo(x+8,y-32);c.lineTo(x+25,y-53);c.lineTo(x+32,y-16);c.closePath();c.fill();oval(x,y-9,35,31,'#f3b35c');eyes(x,y-11);oval(x,y+3,5,4,'#ad6857')}
 function carrot(x,y,r=1){c.save();c.translate(x,y);c.scale(r,r);c.rotate(.2);c.fillStyle='#ef873c';c.beginPath();c.moveTo(-22,-16);c.quadraticCurveTo(-33,8,5,66);c.quadraticCurveTo(34,8,22,-16);c.closePath();c.fill();for(const a of [-.7,0,.7]){c.save();c.rotate(a);oval(0,-32,7,23,'#408b5e');c.restore()}c.restore()}
 function draw(t){
  if(closed)return;raf=requestAnimationFrame(draw);if(!reduced&&t-last<33||reduced&&t-last<350)return;last=t;
  const f=cartoonFrame((t-start)/1000),motion=reduced?0:Math.sin(f.local*4),p=f.local/18;
  const grad=c.createLinearGradient(0,0,0,360);if(f.index===2){grad.addColorStop(0,'#22315f');grad.addColorStop(1,'#6e5fa5')}else{grad.addColorStop(0,'#b4e4e1');grad.addColorStop(1,'#ffecc9')}c.fillStyle=grad;c.fillRect(0,0,640,360);
  if(f.index===0){oval(520,66,34,34,'#fae387');oval(130,112,60,20,'#fff7');oval(306,64,82,18,'#fff8');oval(80,306,330,72,'#79b77c');oval(520,316,320,100,'#83c790');const cx=f.beat<3?380-f.beat*27:310;carrot(cx,225,1.25);bunny(160+(f.beat>=1?70:0),235,'#fff1dc',Math.max(0,motion)*10);if(f.beat>=2)bunny(420,235,'#c9b3ea',Math.max(0,-motion)*9);if(f.beat===3){star(340,167,14,'#f5cd69');star(275,155,11,'#f5cd69')}}
  if(f.index===1){oval(320,324,380,78,'#80b878');robot(174+motion*8,194);box(358,241,78,46,8,'#ad7656');if(f.beat===0)oval(395,247,6,4,'#54413a');if(f.beat>=1){box(250,195,42,28,7,'#699fc8');for(let i=0;i<8;i++)oval(307+i*10,218+(f.local*30+i*13)%45,3,5,'#6bb7e3')}if(f.beat>=2){const height=48+f.beat*22;c.strokeStyle='#3d8b61';c.lineWidth=8;c.beginPath();c.moveTo(395,245);c.lineTo(395,245-height);c.stroke();oval(377,211-height*.35,19,9,'#63b67b');oval(414,203-height*.4,18,8,'#63b67b');if(f.beat===3){for(let i=0;i<8;i++)oval(395+Math.cos(i*Math.PI/4)*23,245-height+Math.sin(i*Math.PI/4)*23,15,15,'#f2b9d1');oval(395,245-height,13,13,'#f4d273')}}}
  if(f.index===2){for(let i=0;i<38;i++)star(i*103%640,i*i*37%230,2+i%3,'#fff3b4');oval(322,330,360,74,'#56648f');const jump=f.beat===1?Math.abs(motion)*55:0;cat(195+(f.beat>=2?65:0),240-jump);if(f.beat>=2){const y=235-(f.beat===3?(reduced?30:40+Math.sin(f.local*2)*30):0);box(368,y-60,55,115,23,'#e9d8f9');c.fillStyle='#d77b72';c.beginPath();c.moveTo(368,y-42);c.lineTo(395,y-88);c.lineTo(423,y-42);c.fill();oval(395,y-16,15,15,'#5787b5');if(f.beat===3)star(395,y+63,19,'#ffd47a')}star(500-(f.beat===3?170:0),70+(f.beat===3?78:0)+motion*5,23,'#fff09c')}
  if(caption!==f.caption){caption=f.caption;text.textContent=f.name+' · '+f.caption}
 }
 raf=requestAnimationFrame(draw);return()=>{closed=true;cancelAnimationFrame(raf);canvas.remove();text.remove()}
}
