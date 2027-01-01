import {keeperAt,targetAt} from './pulse-pair-core.mjs'

const TAU=Math.PI*2
const kits=[
 ['#3b4699','#f38a96','#ffc586','#56367c','#301f57','#ff695e','#ffcd52'],
 ['#0a5798','#53dcfa','#fff2b1','#3986a6','#183e77','#1fafe9','#fa582e'],
 ['#171357','#6338a7','#fd6399','#312063','#1d1449','#bd67ff','#59eafb']
]
export function pitchGeometry(w,h){
 const gw=Math.min(w*.848,h*1.15),gh=gw*.413
 const base=Math.max(h*.49,gh+Math.max(61,h*.18))
 return {w,h,cx:w/2,gw,gh,base,top:base-gh,by:base+(h-base)*.54,r:Math.min(39,w*.085,h*.072)}
}
export function pitchPoint(g,x,y){
 return {x:(x-g.cx)*2/g.gw,y:(y-g.top)/g.gh}
}
function pen(c){
 function box(x,y,w,h,fill,r=0){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()}
 function oval(x,y,w,h,fill,a=0){c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fillStyle=fill;c.fill()}
 function path(points,fill){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill()
 }
 function line(x,y,X,Y,width,stroke){c.beginPath();c.lineCap='round';c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
 function sky(y,h,...colors){
  const g=c.createLinearGradient(0,y,0,y+h)
  colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
 }
 return {box,oval,path,line,sky}
}
function scenery(c,g,level){
 const {w,h,cx,gw,gh,top,base}=g,{box,oval,line,path,sky}=pen(c)
 const [blue,pink,light,far,near,accent]=kits[level],left=cx-gw/2,unit=gw/360
 const horizon=top+gh*.29
 box(0,0,w,h,sky(0,horizon,blue,pink,light))
 const sun=Math.min(h*.063,w*.11)
 oval(w*.72,top*.69,sun*1.45,sun*1.45,'#ffeca233')
 oval(w*.72,top*.69,sun,sun,level===2?'#fff5dd':'#fff3c9')
 if(level===2)for(let i=0;i<70;i++)oval((i*157.4)%w,(19*i*i)%horizon,1,1,'#ffefdcab')
 else for(let i=0;i<9;i++){
  const x=w*((.371*i)%1),y=horizon*(.42+(i%4)*.115)
  oval(x,y,w*.061,3,'#fffbef59');oval(x+w*.028,y-3,w*.029,5,'#fffbef59')
 }
 for(let i=0;i<9;i++){
  const x=w*i*.154
  path([[x-.26*w,horizon],[x,horizon*(.63+.14*Math.cos(i*4))],[x+.21*w,horizon]],far+'a6')
 }
 for(let i=0;i<26;i++){
  const x=i*w/25,bh=horizon*(.09+.22*Math.cos(i*26)**2)
  box(x,horizon-bh,w*.046,bh,near)
  for(let j=1;j<bh/7;j++)box(x+2+j%2*4,horizon-j*7,3,3,j%2?'#ffc481':'#777fba')
 }
 const turf=base-gh*.16
 for(const side of [-1,1]){
  const x=cx+side*gw*.45,y=top*.65
  line(x,y,x+side*gw*.06,horizon,5,near)
  c.save();c.translate(x,y);c.rotate(.2*side)
  box(-gw*.078,-gw*.033,gw*.156,gw*.066,near,3)
  for(let j=-2;j<3;j++)for(const k of [-1,1])oval(j*gw*.029,k*gw*.014,gw*.011,gw*.01,'#fffff4')
  c.restore()
  const glow=c.createRadialGradient(x,y,0,x,y,gw*.17)
  glow.addColorStop(0,'#fffdcd7d');glow.addColorStop(1,'#fffdcd00')
  oval(x,y,gw*.17,gw*.17,glow)
 }
 box(0,horizon,w,turf-horizon,near)
 for(let i=0;i<8;i++){
  const y=horizon+(turf-horizon)*i/8
  if(i===3)box(0,y,w,3,accent)
  for(let j=0;j<56;j++){
   const x=w*(j+.5*(i%2))/55
   const col=[pink,light,accent,'#f4e4ee','#5378b8',far][(i*13+j*7+(i*j)%17)%6]
   oval(x,y+Math.cos(i*4+j)*1.8,2.8*unit,3.8*unit,col)
  }
 }
 box(0,turf-13*unit,w,13*unit,near)
 for(let x=0;x<w;x+=35*unit)box(x,turf-10*unit,23*unit,6*unit,x%2<1?accent:light,2)
 box(0,turf,w,h-turf,sky(turf,h-turf,'#59dc81','#18a964','#007550','#075445'))
 for(let i=0;i<5;i++){
  const y=turf+(h-turf)*(i/5)**1.42
  box(0,y,w,(h-turf)*(.035+i*.018),'#0539701d')
 }
 for(let i=0;i<230;i++){
  const x=(w*43.1*i/107)%w,y=base+(i*131.4)%(h-base)
  line(x,y,x+2,y-1,1,'#daff9e4a')
 }
 line(0,base,w,base,3,'#fffce1b0')
 for(const d of [-1,1])line(cx+d*gw*.65,base,cx+d*gw*.9,h,3,'#fffce190')
 line(0,base+(h-base)*.21,w,base+(h-base)*.21,2,'#edfff4aa')
 c.beginPath();c.ellipse(cx,h*1.17,gw*.91,(h-base)*.46,0,0,TAU)
 c.strokeStyle='#edfff4af';c.lineWidth=3;c.stroke()
 oval(cx,g.by+g.r*.86,g.r*.54,g.r*.17,'#f7ffde')
 // The back and sloping sides of the net are drawn separately from the posts.
 const pad=gw*.05,back=top+gh*.13
 path([[left,top],[left+gw,top],[left+gw,base],[left,base]],'#121c48a1')
 for(let i=0;i<26;i++){
  const f=i/25,x=left+pad+f*(gw-2*pad)
  line(x,back,x,turf,1,'#f3ffff55')
  line(left+gw*f,top,x,back,1,'#ffffff70')
  line(x,turf,left+gw*f,base,1,'#ffffff3d')
 }
 for(let i=0;i<10;i++){
  const f=i/9,y=back+f*(turf-back)
  line(left+pad,y,left+gw-pad,y,1,'#ffffff59')
  for(let d of [-1,1])line(cx+d*gw*.5,top+f*gh,cx+d*(gw*.5-pad),y,1,'#ffffff80')
 }
 for(const color of ['#246887','#fff']){
  const z=color==='#fff'?0:3
  for(let x of [left,left+gw])line(x+z,top+z,x+z,base+z,Math.max(4,6*unit),color)
  line(left,top+z,left+gw,top+z,Math.max(4,6*unit),color)
 }
}
function keeper(c,x,y,size,dive,hop,kit){
 const {oval,box,line,path}=pen(c)
 c.save();c.translate(x,y)
 oval(0,1,31*size,5*size,'#06363c66')
 c.scale(size,size);c.translate(0,-38-hop);c.rotate(dive*.72)
 const dark='#181e46',skin='#c46b4c'
 for(const d of [-1,1]){
  line(d*7,11,d*16,20,11,dark)
  line(d*16,20,d*17-5*dive,34,8,'#faf3e1')
  line(d*18-5*dive,34,d*25-5*dive,34,8,dark)
  const hand=d*(27+Math.abs(dive)*6),high=-8-dive*d*15
  line(d*12,-10,d*21,-2,11,kit);line(d*21,-2,hand,high,8,dark)
  box(hand-7,high-9,14,17,'#eefdff',6)
  box(hand-6,high+4,12,4,'#57efdb',2)
 }
 box(-16,-17,32,35,kit,10);box(-15,6,30,12,dark,4)
 path([[-14,-12],[0,-4],[14,-12],[11,-4],[0,1],[-11,-4]],'#fff9')
 oval(0,-27,16,16,skin);oval(0,-31,16,14,dark)
 box(-14,-32,28,18,'#ed9963',8)
 for(let i=-2;i<3;i++)oval(i*6,-36+(i%2)*2,6,6,dark)
 for(let d of [-1,1]){
  oval(d*6,-25,2.2,3,dark)
  line(d*9,-31,d*4,-29,2,dark)
 }
 line(-2,-19,2,-19,1.8,dark)
 c.restore()
}
function ball(c,x,y,r,rotation){
 const {oval,path,line}=pen(c)
 c.save();c.translate(x,y);c.rotate(rotation);c.scale(r,r)
 const shade=c.createRadialGradient(-.32,-.55,.1,0,0,1)
 shade.addColorStop(0,'white');shade.addColorStop(.75,'#e6f2ff');shade.addColorStop(1,'#a5c6e3')
 oval(0,0,1,1,shade);c.clip()
 const poly=(x,y,r,a)=>Array.from({length:5},(_,i)=>[x+r*Math.cos(a+TAU*i/5),y+r*Math.sin(a+TAU*i/5)])
 path(poly(0,0,.39,0),'#172244')
 for(let i=0;i<5;i++){
  const a=TAU*i/5,x=Math.cos(a),y=Math.sin(a)
  line(x*.34,y*.34,x*.77,y*.77,.036,'#465775')
  path(poly(x,y,.32,a+Math.PI),'#172244')
 }
 oval(-.32,-.56,.32,.12,'#ffffff80',-.42);c.restore()
}
export function penaltyArt(canvas){
 const c=canvas.getContext('2d'),layer=document.createElement('canvas')
 const {oval,line,box,path}=pen(c)
 let g,dpr,theme=-1
 function resize(){
  const {clientWidth:w,clientHeight:h}=canvas
  if(!w||!h)return
  g=pitchGeometry(w,h);dpr=Math.min(2,window.devicePixelRatio||1)
  layer.width=canvas.width=Math.round(w*dpr);layer.height=canvas.height=Math.round(h*dpr)
  c.setTransform(dpr,0,0,dpr,0,0);theme=-1
 }
 function paint(state,t,shot,progress,aim,reduced){
  if(!g)return
  const {w,h,cx,gw,gh,base,top,by,r}=g
  if(theme!==state.level){
   theme=state.level
   const back=layer.getContext('2d');back.setTransform(dpr,0,0,dpr,0,0)
   scenery(back,g,theme)
  }
  c.drawImage(layer,0,0,w,h)
  const px=x=>cx+x*gw*.5,py=y=>top+y*gh
  if(!shot){
   const mark=targetAt(state),x=px(mark.x),y=py(mark.y),size=gh*.145
   oval(x,y,size,size,'#ffb50f4d');c.lineWidth=2;c.strokeStyle='#ffeb85';c.stroke()
   path(Array.from({length:10},(_,i)=>{
    const a=i*Math.PI/5,rad=size*(i%2?.37:.79)
    return [x+Math.sin(a)*rad,y-Math.cos(a)*rad]
   }),'#ffdc43')
  }
  const recovery=shot&&!reduced?Math.min(1,Math.max(0,(progress-1.58)/1.25)):0
  const home=recovery*recovery*(3-2*recovery)
  const d=shot?Math.min(1,progress*progress*1.15)*(1-home):0
  const kx=shot?shot.start+(shot.end-shot.start)*d+(keeperAt(state,t)-shot.start)*home:keeperAt(state,t)
  const jump=shot?Math.max(0,Math.min(1,(.65-shot.y)*2))*.23*gh*d:reduced?0:Math.sin(10*t)*1.4
  keeper(c,px(kx),base,gh*.0092,shot?Math.sign(shot.x-shot.start)*d:0,jump,kits[theme][6])
  if(aim&&!shot){
   const x=px(aim.x),y=py(aim.y)
   c.setLineDash([4,9]);line(cx,by,x,y,3,'#fffd');c.setLineDash([])
   oval(x,y,gh*.106,'#0a193866');c.lineWidth=3;c.strokeStyle='white';c.stroke()
   oval(x,y,3,'white')
  }
  const p=shot?Math.min(1,progress):0
  const endX=shot?px(shot.x):cx,endY=shot?py(shot.y):by
  const rebound=shot&&!shot.goal&&!reduced?Math.min(1,Math.max(0,progress-1)):0
  const x=cx+(endX-cx)*p-(endX-cx)*rebound*.15
  const y=by+(endY-by)*p-Math.sin(Math.PI*p)*gh*.42+rebound*(base-endY+gh*.15)-Math.sin(Math.PI*rebound)*gh*.22
  const rad=r+(gh*.072-r)*p
  oval(x,by+r*.9+(base-by-r*.9)*p,rad*1.05,rad*.28,'#0235356e')
  if(!reduced&&shot&&p<1)line(x,y,x+(cx-x)*.24,y+rad*1.5,rad*1.15,'#fffacd80')
  ball(c,x,y,rad,shot?p*5.3:0)
  if(shot?.goal&&progress>=1&&!reduced){
   const dt=progress-1
   for(let i=0;i<46;i++){
    const angle=i*2.4,dist=Math.min(1.8,dt)*(.18+.54*Math.sin(i*7)**2)
    box(endX+Math.sin(angle)*dist*gw,endY-Math.cos(angle)*dist*gw*.7+45*dt*dt,5,8,['#fff','#ffed68','#ff6381','#64edff'][i%4],1)
   }
  }
 }
 resize()
 const observer=new ResizeObserver(resize);observer.observe(canvas)
 return {point(e){const b=canvas.getBoundingClientRect();return g&&pitchPoint(g,e.clientX-b.left,e.clientY-b.top)},
  paint,stop(){observer.disconnect();layer.width=layer.height=0}}
}
