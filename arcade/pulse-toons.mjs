// Nube TV. Original shorts with their own timelines and a continuous programme.
export const episodes=['El ladrón de estrellas','La nube con hipo','Viaje en burbuja']
const tau=2*Math.PI,pi=Math.PI
const say=[
 ['¡Una estrella fugaz!','¡La atrapé!','¿Un ladrón espacial?','¡Es su mamá!','Buenas noches, estrellita.'],
 ['Hoy toca regar.','¿Una gotita, por favor?','¡HIP!','¡Eso fue un estornudo!','¿Quién pidió una ensalada?'],
 ['¡Una burbuja gigante!','¿Dónde está el freno?','¡Cuidado con el pez!','¡Pop!','Un taxi hasta la orilla.']
]
export function cartoons(display,{episode=0,reduced=false}={}){
 const cv=document.createElement('canvas')
 cv.width=960;cv.height=540;cv.setAttribute('aria-label','Nube TV · Las aventuras de Pipa')
 display.append(cv)
 const c=cv.getContext('2d')
 c.scale(1.5,1.5)
 const fill=color=>{c.fillStyle=color;c.fill()}
 function oval(x,y,w,h,color,r=0){c.beginPath();c.ellipse(x,y,w,h,r,0,tau);fill(color)}
 function box(x,y,w,h,color,r=0){c.beginPath();c.roundRect(x,y,w,h,r);fill(color)}
 function line(x,y,X,Y,color,width){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke()}
 function word(msg,x,y,size,col='white'){c.fillStyle=col;c.font='800 '+size+'px system-ui';c.textAlign='center';c.fillText(msg,x,y)}
 function star(x,y,r,a=0){
  c.save();c.translate(x,y);c.rotate(a);c.beginPath()
  for(let i=0;i<10;i++){const k=(i%2?.54:1)*r;c.lineTo(k*Math.sin(i*pi/5),-k*Math.cos(i*pi/5))}
  fill('#ffda57')
  if(r>15)for(const s of [-1,1])oval(s*r*.19,0,r*.065,r*.12,'#603a42')
  c.restore()
 }
 function pipa(x,y,t,angle,surprise){
  c.save();c.translate(x,y);c.rotate(angle)
  const ink='#342452',fur='#fff4d5',hop=Math.sin(10*t)
  for(const s of [-1,1]){
   const ear=s*.24+hop*.075
   oval(21*s,-75,17,47,ink,ear);oval(21*s,-75,13,43,fur,ear);oval(21*s,-78,7,32,'#fa9a9c',ear)
   oval(23*s,53+hop*s*5,17,12,ink);oval(23*s,52+hop*s*5,14,9,fur)
   const h=surprise?-12:27+s*hop*9
   line(s*24,15,s*53,h,ink,21);line(s*24,15,s*53,h,fur,14)
  }
  oval(0,24,39,32,ink);oval(0,25,35,28,'#ff7959')
  star(0,33,12)
  oval(0,-21,58,50,ink);oval(0,-21,54,46,fur)
  for(const s of [-1,1]){
   oval(s*22,-24,8,Math.sin(t*4)>.98?1:13,ink)
   oval(s*22+3,-29,3,4,'white');oval(s*34,-4,10,6,'#ffaca1')
  }
  oval(0,-5,9,surprise?13:6,ink);oval(0,surprise?2:-3,5,3,'#ff7594')
  c.restore()
 }
 function cloud(x,y,r,face=false){
  c.save();c.translate(x,y);c.scale(r,r)
  for(const [u,v,a] of [[0,-16,43],[-45,0,30],[45,2,28]])oval(u,v,a,a,'#fffaf2')
  box(-56,0,111,30,'#fffaf2',15)
  if(face){for(const s of [-1,1])oval(s*21,-9,6,10,'#363362');oval(0,9,9,6,'#ed7399')}
  c.restore()
 }
 let frame=0,last=performance.now()
 const start=last
 function draw(now){
  frame=requestAnimationFrame(draw)
  if(now-last<(reduced?350:32))return
  last=now
  const ep=episode,t=Math.min(17.999,(now-start)/1000),part=Math.min(4,Math.floor(t/3.6))
  const ease=(a,d)=>{const k=Math.max(0,Math.min(1,(t-a)/d));return k*k*(3-2*k)}
  const sky=c.createLinearGradient(0,0,0,360)
  sky.addColorStop(0,['#191345','#72cdfa','#046aaf'][ep]);sky.addColorStop(1,['#bf75c8','#fff4aa','#19d4c7'][ep])
  box(0,0,640,360,sky)
  if(ep===0){
   oval(544,64,40,40,'#ffedaa');oval(557,51,35,35,'#35205f')
   for(let i=0;i<65;i++)star(i*187%640,i*73%254,2.5+Math.sin(t*3+i)*2)
  }else if(ep===1){
   oval(90,90,52,52,'#fff2ad')
   cloud(104+t*4,132,.75);cloud(570-t*3,65,.62)
  }else{
   for(let i=0;i<34;i++)oval(i*73%640,375-(i*53+t*34)%400,4+i%6,4+i%6,'#ffffff52')
   for(let i=0;i<18;i++)line(i*42,360,i*42+Math.sin(i+t)*17,290+30*Math.sin(i),'#13609a',14)
  }
  for(const [x,y] of [[0,320],[601,345],[332,391]])oval(x,y,329,111,ep===0?'#34265c':ep===1?'#7bbd68':'#077ca3')
  oval(300,373,410,100,['#49347e','#57974d','#fac286'][ep])
  let x=180,y=226,ang=Math.sin(t*5)*.05
  if(ep===0){
   x=106+175*ease(0,3.8);y-=Math.abs(Math.sin(t*4))*15*(1-ease(3,1))
   const u=ease(0,3.7),v=ease(9,3.8),w=ease(14,4)
   const X=570-235*u+112*v+284*w,Y=-15+201*u-77*v-144*w
   for(let j=1;j<11;j++)oval(X+j*7,Y-j*6,7-j*.6,6-j*.5,'#ffea9b59')
   star(X,Y,33,Math.sin(t*3)*.3)
   const ship=735-275*ease(5,3)+275*w
   oval(ship,71,66,43,'#abe8ffba');star(ship,64,46,-.14)
   oval(ship,94,96,21,'#6ef2d2')
   for(let i=0;i<6;i++)oval(ship-64+i*25,95,6,6,'#6254bd')
   if(part===2)for(let i=0;i<4;i++)oval(398+i*6,119+i*18,40-i*6,6,'#91fff887')
  }else if(ep===1){
   const grow=ease(10,2.4)
   cloud(440+Math.sin(t*2)*15,108-45*Math.sin(pi*ease(6,2)),1.3+Math.sin(pi*ease(5,3))*.5,true)
   if(t>7&&t<11)for(let j=0;j<40;j++){const u=120+j*59%428,v=140+(j*41+t*290)%144;line(u,v,u-4,v+13,'#3194ee',5)}
   if(grow){const sy=302-123*grow;line(396,300,396,sy,'#147945',16);for(const d of [-1,1])oval(396+26*d,sy+23,36*grow,16*grow,'#80e366',.48*d)
    oval(396,sy,69*grow,58*grow,'#f34a52')
    for(const d of [-1,1]){oval(396+d*17,sy,5*grow,9*grow,'#4b2436');oval(396+d*22,sy-53*grow,30*grow,11*grow,'#2b8343',d*-.4)}
    oval(396,sy+19*grow,10*grow,6*grow,'#641c47')
   }
   ang+=Math.sin(pi*ease(7,2))*.38
  }else{
   const pop=ease(10,1),run=ease(14,4)
   x=139+209*ease(0,8)+run*440;y=225-74*ease(0,4)+Math.sin(t*3)*14+pop*9
   if(t<10)oval(x,y-29,105,105,'#b2f8ffc2')
   else if(t<11)for(let j=0;j<14;j++)star(x+125*Math.sin(j*2.4),y-29+125*Math.cos(j*2.4),16*(1-pop))
   const fx=748-398*ease(6,4)+run*440,fy=249+Math.sin(t*3)*14
   oval(fx-116,fy,40,51,'#ff7567',Math.cos(t*11)*.26);oval(fx,fy,109,51,'#ffac48')
   oval(fx,fy+26,79,24,'#ffe5af');oval(fx+66,fy-9,16,19,'white');oval(fx+72,fy-9,9,12,'#431d52')
  }
  pipa(x,y,t,ang,part===2||part===3)
  box(16,14,131,34,'#201738bb',14);word('NUBE TV',81,38,21,'#fff99e')
  const msg=say[ep][part]
  c.font='800 24px system-ui'
  const width=c.measureText(msg).width+40
  box(320-width/2,301,width,48,'#161331e6',21);word(msg,320,333,24)
 }
 frame=requestAnimationFrame(draw)
 return ()=>{cancelAnimationFrame(frame);cv.remove()}
}
