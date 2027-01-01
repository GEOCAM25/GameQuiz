import {challenge,echoIndex,watching,looks,isParty,isMemory,activeSlot} from './franco-party.mjs'
import {BEAT,steps} from './franco-core.mjs'
const TAU=2*Math.PI,cos=Math.cos,sin=Math.sin
const colors=[
 ['#ff648f','#f7b17c','#351942','#f35383'],['#ac73ff','#af5536','#211038','#b179ff'],
 ['#ffbf27','#d48150','#441533','#ffad36'],['#7de73c','#f7bd8c','#97322c','#bcee3a'],
 ['#55a8ff','#c66e49','#431335','#68caff'],['#eb479f','#ffbf88','#38142b','#ff60b4']
]
const skies=[

 ['#372087','#f5378c','#ffae57','#6e236c','#40175e','#ffc654'],
 ['#092782','#197bc7','#5ce4e3','#173495','#261460','#00f3d5'],
 ['#20104c','#7313b3','#fa4da3','#481088','#25114f','#ff5fb7'],['#611757','#fc5379','#ffb85a','#702563','#40113d','#fff274']
]
export function danceStudio(cv){
 const c=cv.getContext('2d'),face=new Image(),bg=document.createElement('canvas')
 let previewLook=null
 face.onload=()=>{if(previewLook!==null)preview(previewLook)}
 face.src=new URL('./media/franco-cara.webp',import.meta.url).href
 let pen=c,w=0,h=0,d=1,scene=-1,fx=[],kit=looks[0],lastParty=-1e5
 const stages=new Image(),carnival=new Image()
 stages.onload=()=>{scene=-1}
 stages.src=new URL('./media/franco-gira.webp',import.meta.url).href
 carnival.onload=()=>{scene=-1}

 const ink='#1b123d'
 function path(points,fill,stroke='',size=1,close=true){
  pen.beginPath()
  for(let i=0;i<points.length;i+=2)i?pen.lineTo(points[i],points[i+1]):pen.moveTo(points[0],points[1])
  if(close)pen.closePath()
  if(fill){pen.fillStyle=fill;pen.fill()}
  if(stroke){pen.strokeStyle=stroke;pen.lineWidth=size;pen.stroke()}
 }
 function line(ax,ay,bx,by,width,color){path([ax,ay,bx,by],null,color,width,false)}
 function oval(x,y,a,b,color,rot=0){
  pen.beginPath();pen.ellipse(x,y,a,b,rot,0,TAU);pen.fillStyle=color;pen.fill()
 }
 function grad(y,H,stops){const v=pen.createLinearGradient(0,y,0,y+H);stops.forEach((s,i)=>v.addColorStop(i/(stops.length-1),s));return v}
 function palm(x,y,k,flip){
  pen.save();pen.translate(x,y);pen.scale(k*flip,k)
  path([-10,108,0,22,6,-2,4,33,2,108], '#291755')
  for(let j=0;j<8;j++){
   pen.save();pen.rotate(-2.77+j*.57)
   const l=38+(j%3)*7
   path([3,3,5,-l*.6,18,-l*.99,36,-l,22,-l*.86,22,-l*.73,18,-l*.78,14,-l*.50,10,-l*.55], '#291755')
   pen.restore()
  }
  pen.restore()
 }
 function backdrop(s,festival){
  scene=s+(festival?10:0);bg.width=cv.width;bg.height=cv.height
  pen=bg.getContext('2d');pen.scale(d,d);pen.lineJoin='round'
  const [top,mid,low,back,floor,accent]=skies[s],base=h*.63
  const image=festival?carnival:stages
  if(image.complete&&image.naturalWidth){
   const W=image.naturalWidth/2,H=image.naturalHeight/2
   const full=Math.min(W-6,(H-6)*w/h*1.12),left=(s%2)*W+(W-full)/2
   const height=Math.min(H-6,full*h/w*1.24),top=Math.floor(s/2)*H+(H-height)*.55
   pen.drawImage(image,left,top,full,height,0,0,w,h)
   pen.fillStyle=grad(0,h,['#210a3b6e','#1f082214','#18053b52']);pen.fillRect(0,0,w,h)
   pen=c;return
  }
  pen.fillStyle=grad(0,base,[top,mid,low]);pen.fillRect(0,0,w,h)
  for(let i=0;i<46;i++)oval(((31+i*97)%337)/337*w,((42+i*157)%139)/139*base,1.15,.85,'#ffffff92')
  const r=Math.min(w*.18,h*.22),sx=w*.5,sy=base*.7
  const halo=pen.createRadialGradient(sx,sy,3,sx,sy,r*1.9)
  halo.addColorStop(0,'#fffcdc');halo.addColorStop(.48,'#ffef9277');halo.addColorStop(1,'#ffc2a800')
  oval(sx,sy,r*1.9,r*1.9,halo)
  oval(sx,sy,r,r,grad(sy-r,r*2,['#fff9a3',accent]))
  for(let i=0;i<7;i++)line(sx-r,sy+i*r*.14,sx+r,sy+i*r*.14,i*.48+.6,mid+'bc')
  for(let sign of [-1,1]){
   pen.save();pen.translate(sign===1?0:w,0);pen.scale(sign,1)
   path([0,base,0,h*.37,w*.18,h*.47,w*.24,h*.41,w*.49,base],back+'9c')
   for(let j=0;j<12;j++){
    const x=j*w*.037,b=base-h*(.06+(j*19%13)*.012)
    pen.fillStyle=j%2?back:floor;pen.fillRect(x,b,w*.04,base-b)
    for(let a=0;a<3;a++)if(a!==j%3){pen.fillStyle=accent+'91';pen.fillRect(x+w*.009,b+4+a*h*.017,w*.017,h*.006)}
   }
   palm(w*.088,h*.245,Math.min(w*.0031,h*.0048),1)
   for(let j=0;j<2;j++){
    const x=j*w*.19
    line(x,0,x,base,5,ink);line(x,0,x,base,1,'#f5bbf9')
   }
   path([0,0,w*.41,0,0,h*.12],ink+'db')
   line(0,h*.12,w*.41,0,3,'#f1ceff')
   pen.restore()
  }
  pen.fillStyle=grad(base,h-base,[back,floor,'#130e33']);pen.fillRect(0,base,w,h-base)
  for(let i=-10;i<=10;i++)line(w*.5+i*w*.068,base,w*.5+i*w*.18,h,1.2,'#edacfc60')
  for(const t of [0,.15,.34,.58,.85])line(0,base+t*(h-base),w,base+t*(h-base),1.2,'#fface760')
  line(0,base,w,base,4,accent);line(0,base-1,w,base-1,1.25,'#fff8e8')
  oval(w*.5,h*.91,Math.min(w*.28,h*.4),h*.07,'#ff94ef51')
  pen=c
 }
 function shoe(x,y,side,color){
  oval(x+side*3,y,11,5,ink)
  oval(x+side*3,y-1,9.8,4.1,color)
  line(x-5*side,y+1.8,x+12*side,y+1.8,2.9,'#f9f8ff')
  line(x,y-3,x+side*4,y-2,1.6,ink)
 }
 function limb(ax,ay,bx,by,cx,cy,size,base,shine){
  path([ax,ay,bx,by,cx,cy],null,ink,size+2.8,false)
  path([ax,ay,bx,by,cx,cy],null,base,size,false)
  path([ax-2.4,ay-1,bx-2.4,by,cx-2.4,cy],null,shine,size*.2,false)
 }
 function studentHead(index,skin,hair,active,excited){
  const girl=index%2===0
  if(girl){oval(0,0,23,23,hair);oval(-17,-15,10,10,hair);oval(-14,-15,7,4,'#ffffff28')}
  oval(0,-1,21,22,ink);oval(0,0,19.5,20,skin)
  oval(0,-14,20,11,hair);oval(-11,-11,11,6,hair,-.55)
  if(index===1||index===4)for(let j=-2;j<=2;j++)oval(j*7,-19+Math.abs(j)*2,7,9,hair)
  if(index===1){line(-18,-12,18,-13,5,'#f0fa65');line(-15,-11,14,-12,1.3,'#fa5b97')}
  if(index===0){line(-15,-14,16,-13,4,'#ffad36');oval(17,-13,5,4,'#ffde58')}
  if(index===3){oval(0,-18,20,12,'#248b8c');oval(12,-14,17,4,'#8cfadd',-.10)}
  if(index===5){oval(0,-15,20,10,'#43153d');oval(-10,-13,13,6,hair,-.25)}
  for(const side of [-1,1]){
   oval(side*19,2,3.5,5,skin)
   if(girl)oval(side*20,7,2.5,3.5,'#ffe078')
   if(!active){line(6*side,1,11*side,1,2.2,ink)}
   else if(excited){path([4*side,2,8*side,-2,12*side,2],null,ink,2.3,false)}
   else {oval(8*side,0,2.8,3.8,ink);oval(8*side-1,-1,1,1,'white')}
   line(6*side,-6,11*side,-7,1.8,hair)
   oval(12*side,6,3.5,2,'#fa557983')
  }
  if(!active){oval(0,10,3.3,3.7,'#702641');return}
  if(index===3){line(-15,0,15,0,3,ink);oval(-9,1,8,6,ink);oval(9,1,8,6,ink);line(-12,-2,-9,1,1.7,'#fff');line(6,-2,9,1,1.7,'#fff')}
  c.beginPath();c.arc(0,7,excited?8:6.6,0,Math.PI);c.fillStyle='#782746';c.fill()
  line(-4,8,4,8,1.75,'#fff')
 }
 function prop(kind,x,y){
  c.save();c.translate(x,y)
  if(kind===4){
   c.rotate(-1.17)
   path([-4,1,-5,-4,-6,-21,-4,-24,-3,-28,3,-28,4,-24,6,-21,5,-2,4,1],'#6ff6ff',ink,1.6)
   line(-4,-14,4,-14,8,'#1480cc');line(-3,-28,3,-28,4,'#2350af');line(-3,-5,-3,-22,1.7,'white')
  }else{
   c.rotate(-1.5);c.beginPath();c.moveTo(-6,7);c.quadraticCurveTo(-9,-8,5,-20);c.quadraticCurveTo(-1,-5,1,2);c.lineTo(9,10);c.lineTo(0,8);c.lineTo(-5,16);c.closePath()
   c.fillStyle='#ffde41';c.strokeStyle=ink;c.lineWidth=1.5;c.fill();c.stroke()
   line(-3,-2,1,-12,4,'#fff1a4')
  }
  c.restore()
 }
 function dancer(index,X,Y,scale,t,dir,amt,active,spent,cheer=0,style=0){
  const boss=index===-1,[shirt,skin,hair,shoeColor]=boss?[kit.shirt,'#ee9d72','#40222c',kit.accent]:colors[index]
  const clap=dir===6?amt:0
  const side=dir===0?-amt:dir===3?amt:0,hi=dir===1?amt:cheer*.76,low=dir===2?amt:0
  const care=dir===4||dir===5?amt:0,beat=t*TAU,move=active?1:.22
  const sway=sin(beat/2)*move*(style===1?10:7),bend=(1-cos(beat))*move*(style===2?3.4:2.5)
  const jump=Math.max(hi*6,cheer*9)
  const kick=style===1?1.3:style===3?1.7:1
  const hipX=side*15+sway,hipY=-63+bend+low*20-jump+(spent?9:0)
  const lean=side*.22-cos(beat/2)*.085*move+care*.11
  c.save();c.translate(X,Y);c.scale(scale,scale)
  oval(0,2,43-jump*.7,6,'#16052b78')
  if(active)oval(0,2,32,3.6,shirt+'49')
  if(!active)c.globalAlpha=.76
  for(const s of [-1,1]){
   const rise=Math.max(0,s*sin(beat/2))*move*(style===2?12:6)+Math.max(0,-s*side)*17*kick+jump
   const fx=s*(21+low*9)+side*14+rise*.55*s,fy=-3-rise
   const kx=(fx+hipX)/2+s*(5+low*10+rise*.27)
   limb(hipX+s*8,hipY,kx,(hipY+fy)/2,fx,fy-3,boss?16:15,'#272244','#474963')
   line(kx+s*5,(hipY+fy)/2,fx+4*s,fy-6,2.8,shirt)
   shoe(fx,fy,s,shoeColor)
  }
  c.translate(hipX,hipY);c.rotate(lean)
  if(boss&&kit===looks[3])path([-18,-38,-32,10,-9,5,0,12,13,6,32,9,18,-38],'#c51c57',ink,2)
  const hands=[]
  for(const s of [-1,1]){
   const reach=Math.max(0,s*side),opposite=Math.max(0,-s*side),pump=sin(beat/2+s)*move
   let ex=s*(31+4*pump+reach*10+hi*3+low*4),ey=-20+4*pump-24*hi-17*reach+low*10
   let hx=s*(20+6*pump+reach*40+hi*20-opposite*12+low*2),hy=-36-6*pump-27*hi+low*39+opposite*13+(spent?27:0)
   // Alternate open salsa arms with a cross-body pump on the off-beat.
   const swing=(1+sin(beat/2)*s)*.5*(1-amt)*move
   hx+=s*(11+19*swing)*(1-amt);hy+=(-12*swing+5*pump)*(1-amt)
   ex+=s*7*swing;ey-=swing*14
   if(clap){
    hx+=(5.2*s-hx)*clap;hy+=(-23-hy)*clap
    ex+=(s*25-ex)*clap;ey+=(-13-ey)*clap
   }
   if(style===2&&reach){hy-=12*reach;hx-=s*7*reach}
   if(style===3){hx+=5*s*hi;hy-=10*hi}
   if(s===1&&care){hx+=(25-hx)*care;hy+=(-42-hy)*care;ex+=8*care;ey-=4*care}
   limb(19*s,-37,ex,ey,hx,hy,11,skin,'#ffc4a15a')
   const len=Math.max(1,Math.hypot(ex-hx,ey-hy))
   line(hx+(ex-hx)*5/len,hy+(ey-hy)*5/len,hx+(ex-hx)*10/len,hy+(ey-hy)*10/len,11.4,boss?kit.accent:shirt)
   hands.push([hx,hy,s])
  }
  const width=boss?21:17
  path([-width,-1,-width-2,-27,-18,-42,-8,-45,8,-45,18,-42,width+2,-27,width,-1,0,3],grad(-46,49,[shirt,shirt,boss?kit.shade:'#331545']),ink,2)
  path([-width,-13,width-1,-36,width+1,-26,-width,-4],boss?kit.accent:'#fffcf4b5')
  line(-width+3,-25,-width+3,-7,2,'#ffffff50')
  if(boss){
   line(-width+2,-4,width-2,-4,3,'#150f35')
   if(kit===looks[2])path([-11,-38,6,-38,-3,-26,13,-26,-9,-7,-3,-22,-17,-22],kit.accent,ink,1.3)
   if(kit===looks[3])path([-16,-38,-8,-29,0,-26,8,-29,16,-38],null,'#fff59d',2,false)
   c.font='italic 1000 12px system-ui';c.fillStyle=ink;c.fillText('FA',0,-16)
  }
  oval(0,-44,10,7,ink);oval(0,-46,8,7,skin)
  c.save();c.translate(0,-65+(spent?4:0)+sin(beat)*move);c.rotate(-lean*.5+.05*sin(beat/2)+care*.17)
  if(boss&&face.complete&&face.naturalWidth){
   c.save();c.beginPath();c.roundRect(-24,-32,49,66,8);c.clip();c.drawImage(face,-32,-32,64,64);c.restore()
   path([-20,0,-22,10,-12,16,-7,16],null,ink,1.6,false);oval(-7,16,3.4,2.4,ink)
   if(kit===looks[1]){line(-18,-13,18,-13,5,'#fe3b90');oval(-18,-14,4,5,'#97ffd9')}
   if(kit===looks[2]){
    c.beginPath();c.arc(0,-4,23,Math.PI,TAU);c.strokeStyle='#4023bd';c.lineWidth=4;c.stroke()
    for(const s of [-1,1]){oval(22*s,-2,5,10,ink);oval(22*s,-2,3.5,8,kit.accent)}
   }
   if(kit===looks[3]){
    path([-16,-20,-21,-36,-8,-30,0,-40,9,-30,21,-36,16,-20],'#ffcf27',ink,1.9)
    line(-15,-23,15,-23,2.4,'#fff4a9');oval(0,-28,3.5,4,'#ee2963')
   }
  }else studentHead(Math.max(0,index),skin,hair,active,cheer>.05)
  c.restore()
  for(const [hx,hy,s] of hands){
   if(s===1&&care>.35){c.save();c.translate(hx,hy);c.scale(1.08,1.08);prop(dir,0,0);c.restore()}
   if(clap>.1)line(s*21,-20,hx,hy,10,skin)
   if(active&&care<.3&&clap<.1&&(side*s>.5||hi>.5||Math.sin(beat/2)*s>.55)){
    const ax=hx+6*s,ay=hy-10
    line(hx,hy,ax,ay,5.7,ink);line(hx,hy,ax,ay,3.6,skin)
   }
   oval(hx,hy,6.7,6.9,ink);oval(hx,hy,5.6,5.7,skin);oval(hx-3*s,hy-3,3,2.2,skin)
  }
  c.restore()
 }
 function burst(color){
  for(let i=0;i<14&&fx.length<160;i++)fx.push({x:w/2,y:h*.33,vx:(Math.random()-.5)*w*1.4,vy:-Math.random()*h*.9,color:i%2?color:'#fffab6',life:0})
 }
 function heart(x,y,scale){
  c.save();c.translate(x,y);c.scale(scale,scale)
  c.beginPath();c.moveTo(0,9);c.bezierCurveTo(-22,-4,-6,-14,0,-6);c.bezierCurveTo(6,-14,22,-4,0,9)
  c.lineWidth=2;c.strokeStyle='#fff7be';c.fillStyle='#ff276d';c.fill();c.stroke();c.restore()
 }
 function draw(g,ms,reduced=false){
  const W=cv.clientWidth,H=cv.clientHeight
  if(!W||!H)return
  const ratio=Math.min(2,window.devicePixelRatio||1)
  if(W!==w||H!==h||ratio!==d){
   w=W;h=H;d=ratio;cv.width=Math.round(w*d);cv.height=Math.round(h*d)
   c.setTransform(d,0,0,d,0,0);c.lineJoin='round';c.lineCap='round';c.textAlign='center';scene=-1
  }
  const festival=g.mode==='carnaval'
  if(festival&&!carnival.getAttribute('src'))carnival.src=new URL('./media/franco-carnaval.webp',import.meta.url).href
  if(scene!==g.scene+(festival?10:0))backdrop(g.scene,festival)
  c.drawImage(bg,0,0,w,h)
  kit=looks[g.look]||looks[0]
  const b=challenge(g),freeze=b?.kind==='freeze',echo=isMemory(b)&&watching(b,g.time)
  const t=(freeze?b.start:g.time)/BEAT,age=g.time-g.poseAt,care=g.pose===4||g.pose===5
  const party=g.time-g.celebrateAt
  if(!reduced&&party>=0&&party<750&&lastParty!==g.celebrateAt){
   lastParty=g.celebrateAt
   for(let i=0;i<42&&fx.length<160;i++)fx.push({x:w*(i%2),y:h*.83,vx:(i%2?-1:1)*w*(.2+Math.random()*.68),vy:-h*(1.3+Math.random()*.8),color:steps[i%4].color,life:0})
  }
  const intensity=age>=0?Math.min(1,age/105)*Math.max(0,Math.min(1,((care?900:g.pose===6?320:620)-age)/(g.pose===6?130:245))):0
  const p=reduced?.4:t
  for(let s of [-1,1]){
   const x=w*(s>0?.94:.06),u=w*(.5+s*.24+sin(p*.47)*.09)
   path([x-5,0,x+5,0,u+w*.09,h*.8,u-w*.09,h*.8],'#fffec617')
   oval(x,3,8,3,'#fffde8')
  }
  if(festival){
   const palette=['#2affbd','#ffda54','#ff68a7','#a17aff'],accent=palette[g.scene]
   const beatPulse=reduced?.2:.15+.15*Math.max(0,cos(p*TAU))
   for(let j=0;j<6;j++){
    const xx=w*(.08+j*.168),light=palette[(j+g.scene)%4]
    c.globalAlpha=.40+beatPulse
    oval(xx,h*.93,w*.058,h*.024,light)
    c.globalAlpha=1
   }
   const slot=activeSlot(b,g.time)
   if(b?.kind==='traffic'){
    c.fillStyle=slot?.green?'#2beaa025':'#ff32582b';c.fillRect(0,0,w,h)
   }else if(b?.kind==='finale'&&slot&&!slot.hit){
    const xx=w*(.14+.24*slot.dir)
    path([xx-w*.024,0,xx+w*.024,0,xx+w*.16,h*.98,xx-w*.16,h*.98],steps[slot.dir].color+'2b')
   }
   if(g.students===6&&!reduced){
    for(let j=0;j<3;j++){
     const pp=((p*.5+j/3)%1+1)%1
     c.save();c.globalAlpha=(1-pp)*.75
     heart(w*(.06+j*.44),h*(.33-pp*.23),.4+pp*.25);c.restore()
    }
   }
   // Corner LEDs change with the current tempo; shapes remain readable without color.
   for(const x of [w*.036,w*.964]){
    for(let j=0;j<4;j++)oval(x,h*(.08+j*.045),2.3,2.3,j<=Math.floor((g.time/BEAT)%4)?accent:'#5e487c')
   }
  }
  const k=Math.min(h/190,w/310)
  const formation=[[.125,.865,.69],[.875,.865,.69],[.25,.76,.61],[.75,.76,.61],[.358,.65,.55],[.642,.65,.55]]
  const showFreeze=freeze&&(!care||age>850)
  if(freeze){c.fillStyle='#189cff68';c.fillRect(0,0,w,h)}
  if(echo){c.fillStyle='#140b3291';c.fillRect(0,0,w,h)}
  const wave=j=>reduced||b?.kind==='freeze'?0:Math.sin(Math.PI*Math.max(0,Math.min(1,(party-105*j)/530)))
  const dance=isParty(g.mode)?g.scene:0
  const pupil=j=>{
   const [x,y,s]=formation[j],lead=echo&&j===b.leader,on=j<g.students||lead
   const step=lead?echoIndex(b,g.time):-1,show=step>=0&&step<3
   const move=show?b.seq[step]:freeze?1:on&&!care?g.pose:-1
   const strength=show?Math.min(1,Math.max(0,(1000-(g.time-b.start-300-step*1000))/350)):freeze?1:on?intensity:0
   const amp=wave([0,5,1,4,2,3][j])
   const xx=w*(lead?(j===0?.19:.81):x)
   if(lead){
    path([xx-w*.05,0,xx+w*.05,0,xx+w*.17,h*y,xx-w*.17,h*y],'#fffeb34e')
    oval(xx,y*h,w*.16,h*.04,'#ffed69ad')
   }
   dancer(j,xx,h*y,k*(lead?.86:s),p-j*.024,move,strength,on,false,amp,dance)
   if(amp>.03&&on)heart(xx,h*y-k*s*(166+amp*17),amp*Math.min(k,1.5))
  }
  for(let j=5;j>=0;j--)if(!echo||j!==b.leader)pupil(j)
  if(echo)pupil(b.leader)
  const tired=g.mode!=='ensayo'&&(!g.energy||!g.water)
  if(g.combo>=5&&!echo&&!freeze){
   c.beginPath();c.ellipse(w*.5,h*.941,k*(43+2*sin(p*TAU)),k*6,0,0,TAU)
   c.strokeStyle=g.combo>=10?'#ffea43':'#67ffff';c.lineWidth=2.2;c.stroke()
  }
  dancer(-1,w*.5,h*.935,k,p,showFreeze?3:g.pose,showFreeze?1:intensity,true,tired,wave(2.5),dance)
  if(care&&age<900){
   const u=age/900,xx=w*.81,yy=h*(.36-(reduced?0:u*.13)),z=Math.min(w/310,h/200)
   c.save();c.globalAlpha=Math.min(1,5*(1-u));c.translate(xx,yy);c.scale(z,z)
   oval(0,0,21,21,ink);oval(0,0,19,19,g.pose===4?'#2ab9f7':'#ff9543')
   c.rotate(g.pose===4?1.35:1.5);prop(g.pose,0,g.pose===4?13:5);c.restore()
  }
  if(reduced||freeze){fx=[];return}
  for(const f of fx){
   f.life+=ms/1000;f.x+=f.vx*ms/1000;f.vy+=ms*h*.0025;f.y+=f.vy*ms/1000
   c.save();c.translate(f.x,f.y);c.rotate(f.life*11);c.fillStyle=f.color;c.fillRect(-2,-3,4,6);c.restore()
  }
  fx=fx.filter(f=>f.life<.85)
 }
 function preview(index){
  previewLook=index
  kit=looks[index]||looks[0]
  const W=cv.clientWidth,H=cv.clientHeight
  cv.width=W*2;cv.height=H*2;c.setTransform(2,0,0,2,0,0)
  c.lineJoin='round';c.lineCap='round';c.textAlign='center'
  const size=Math.min(H/187,W/172)
  oval(W/2,H*.53,67*size,67*size,grad(0,H,[kit.shirt+'74','#2d0d51']))
  dancer(-1,W*.458,H*.50+size*79,size,.34,3,.73,true,false)
 }
 return {draw,burst,preview}
}
