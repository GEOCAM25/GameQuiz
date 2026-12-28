import {clamp} from './formula.mjs'
const paints=['#00dfbd','#fcb325','#4341eb','#f1f6ff','#fe4083']
const mod=(v,n)=>((v%n)+n)%n
export function miniMap(cv,track){
 const c=cv.getContext('2d')
 const layer=document.createElement('canvas')
 layer.width=260;layer.height=240
 const pen=layer.getContext('2d')
 pen.lineJoin=pen.lineCap='round'
 pen.beginPath()
 for(const p of track.points)pen.lineTo(p.x*.5+16,p.z*.5+15)
 pen.closePath()
 for(const [color,width] of [['#14172aaf',16],['#f3f8ff',7]]){
   pen.strokeStyle=color;pen.lineWidth=width;pen.stroke()
 }
 return g=>{
   c.clearRect(0,0,260,240)
   c.drawImage(layer,0,0)
   for(const car of [...g.rivals,g]){
     const p=track.at(car.d)
     c.beginPath();c.arc(p.x*.5+16,p.z*.5+15,car===g?12:7,0,Math.PI*2)
     c.fillStyle=car===g?'#ff364d':'#182349';c.fill();c.strokeStyle='white';c.lineWidth=3;c.stroke()
   }
 }
}
export function grandPrixScene(canvas,track){
 const c=canvas.getContext('2d',{alpha:false})
 let W,H,sky,horizon,f,view
 const rect=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 function poly(color,...p){
   c.beginPath();c.moveTo(p[0],p[1])
   for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
   c.closePath();c.fillStyle=color;c.fill()
 }
 function dot(col,x,y,r){
   c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
 }
 function car(x,y,k,id){
   c.save();c.translate(x,y);c.scale(k/100,k/100)
   const tone=paints[id]
   c.fillStyle='#15142a77';c.beginPath();c.ellipse(0,-1,58,8,0,0,7);c.fill()
   for(const s of [-1,1]){
     rect('#161b24',s*40-10,-33,20,33);rect('#484452',s*40-9,-31,18,4)
     rect('#252730',s*40-8,-25,3,22)
     rect('#252730',s*40+5,-25,3,22)
     rect('#111625',s*23-10,-14,20,5)
   }
   poly(tone,-35,-12,-23,-24,-9,-36,9,-36,23,-24,35,-12,23,-3,-23,-3)
   dot('#111425',0,-35,10);dot('#fffa92',0,-37,7)
   rect('#212027',-19,-17,38,17);rect('#fa293b',-5,-14,10,7);rect('#ffb678',-3,-13,6,2)
   rect('#0b101b',-31,-47,62,14);rect(tone,-33,-46,66,8)
   rect('#fff',-16,-44,32,2);rect('#171826',-4,-34,8,16)
   for(const s of [-1,1])rect(tone,s*32-2,-49,4,20)
   c.restore()
 }
 function scenery(x,y,k,i,s){
   if(k<.18||x< -k*22||x>W+k*22)return
   c.save();c.translate(x,y);c.scale(k*s,k)
   if(track.theme==='city'&&i%3===0){rect('#263247',0,-12,6,12);for(let r=0;r<5;r++)for(let q=0;q<3;q++)rect((i+r+q)%3?'#fdee9a':'#48c9ef',.5+q*1.7,-11+r*2,1.1,.8)}else if(track.theme==='desert'&&i%5!==0){rect('#326e45',0,-4,.6,4);rect('#326e45',-1,-3,1.2,.45);rect('#326e45',-1,-4,.45,1.4);rect('#326e45',.5,-2.6,1,.45);rect('#326e45',1,-3.4,.45,1.2)}else if(i%17===0){
     // Spectator tribunes, alternating shirt colours.
     poly('#2a385a',0,0,17,0,17,-8,1,-4)
     rect('#10203c',.6,-9,.38,9);rect('#f3f3f5',-.7,-9,18,.55)
     rect('#ef3855',-.7,-8.45,18,.3)
     for(let a=0;a<13;a++)for(let b=0;b<3;b++)
       rect(paints[(i+a*7+b*3)%5],1.5+a,-4.6-a*.17-b*.69,.76,.5)
   }else if(i%4===0){
     rect('#deddec',0,-3,.19,3)
     rect('#1d2550',-.5,-3.3,3.7,2.45)
     for(const n of [0,1.3])poly('#ffde55',n,-3,n+.93,-2.13,n,-1.18,n+.63,-1.18,n+1.55,-2.13,n+.63,-3)
   }else{
     const a=5+(i%7)*.65
     rect('#674439',-.24,-a,.5,a)
     poly('#104d53',-2.25,-2,0,-a-3,2.25,-2)
     poly('#0e7062',-2.25,-2,0,-a-3,.66,-2)
     poly('#439763',-1.8,-4.5,0,-a-3,1.7,-4.5)
   }
   c.restore()
 }
 return (g,reduced,{guide=false,camera='cockpit'}={})=>{
   const width=canvas.clientWidth,height=canvas.clientHeight
   if(!width||!height)return
   if(width!==W||height!==H||view!==camera){view=camera;
     W=width;H=height
     const scale=Math.min(window.devicePixelRatio||1,1.7,Math.sqrt(1700000/(W*H)))
     canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale)
     c.setTransform(scale,0,0,scale,0,0)
     horizon=H*(camera==='hood'?(W>H?.43:.47):(W>H?.37:.41));f=Math.min(W*.83,H*.96)
     sky=c.createLinearGradient(0,0,0,horizon)
     track.sky.forEach((col,i)=>sky.addColorStop(i/2,col))
   }
   const cam=track.sample(g.d),look=track.sample(g.d+8)
   const a=Math.atan2(look.z-cam.z,look.x-cam.x)+(reduced?0:g.steer*.028)
   const dx=Math.cos(a),dz=Math.sin(a)
   const X=cam.x-cam.dz*g.x,Z=cam.z+cam.dx*g.x
   rect(sky,0,0,W,horizon+3)
   const sun=mod(W*.6-a*W*.24,W*1.7)
   dot(track.theme==='city'?'#a6bdff33':'#ffefca55',sun,horizon*.59,H*.113);dot(track.theme==='city'?'#cfddff':'#fff6ce',sun,horizon*.59,H*.07)
   for(let row=0;row<2;row++){
     const step=Math.max(30,H*.092),shift=a*120*(row+1)
     for(let i=-2;i<W/step+2;i++){
       const n=i+Math.floor(shift/step),x=i*step-mod(shift,step)
       const peak=horizon-H*(.04+.1*(.52+.48*Math.sin(n*17)))/(row+1)
       if(track.theme==='city'){rect(row?'#292842':'#403a68',x,peak,step*.78,horizon-peak);for(let wy=peak+7;wy<horizon-5;wy+=12)for(let wx=x+5;wx<x+step*.7;wx+=10)if((n+Math.round(wy)+Math.round(wx))%3)rect('#ffdc9b99',wx,wy,3,5)}else poly(track.theme==='desert'?(row?'#a87557':'#cca48b'):(row?'#406580':'#7489a7'),x-step*1.4,horizon,x,peak,x+step*1.4,horizon)
       if(!row&&track.theme!=='city'&&track.theme!=='desert')poly('#ffefef88',x-step*.37,peak+(horizon-peak)*.27,x,peak,x+step*.28,peak+(horizon-peak)*.2,x,peak+(horizon-peak)*.14)
     }
   }
   rect(track.turf[0],0,horizon,W,H)
   const project=(p,side=0)=>{
     const x=p.x-p.dz*side-X,z=p.z+p.dx*side-Z,depth=x*dx+z*dz
     const k=f/Math.max(.2,depth)
     return {depth,x:W*.5+(-x*dz+z*dx)*k,y:horizon+k*(camera==='hood'?2.05:1.32),k}
   }
   const cars=g.rivals.map(r=>({...r,dist:mod(r.d-g.d,track.length)})).filter(r=>r.dist<176&&r.dist>1)
   function strip(a,b,x1,x2,color,h=0){
     const left=a.x+x1*a.k,right=a.x+x2*a.k,nearLeft=b.x+x1*b.k,nearRight=b.x+x2*b.k
     if(Math.max(left,right,nearLeft,nearRight)<0||Math.min(left,right,nearLeft,nearRight)>W)return
     const y=a.y-a.k*h,near=b.y-b.k*h+1
     poly(color,left,y,nearLeft,near,nearRight,near,right,y)
   }
   const first=Math.floor(g.d)
   const slices=[]
   for(let i=1;i<180;i++){
     const p=track.at(first+i),q=project(p)
     if(i>6&&(q.depth<1||p.dx*dx+p.dz*dz<.12))break
     // Preserve the exact positions of cars and landmarks. On the horizon
     // several metres of road project to a single pixel.
     const m=mod(first+i,track.length)
     if(i>30&&i%2&&m>2&&m%11&&m<track.length-1&&!cars.some(r=>Math.floor(g.d+r.dist)===first+i))continue
     q.meter=m;q.offset=i
     slices.push(q)
   }
   for(let i=slices.length-1;i>=1;i--){
     const b=slices[i-1],a=slices[i],meter=a.meter,stripe=meter%8<4
     if(i>2&&a.y< H)strip(a,b,-55,55,meter%16<8?track.turf[0]:track.turf[1])
     strip(a,b,-7.9,7.9,'#acb0b2')
     strip(a,b,-6.45,6.45,meter%16<8?'#424656':'#454955')
     if(guide&&meter%6<3){const limit=track.at(meter).brake;const tone=g.v>limit+5?'#ff526b':g.v>limit-5?'#fbcf59':'#65f5b1';strip(a,b,-.35,.35,tone)}
     for(const s of [-1,1]){
       strip(a,b,s*5.85,s*6.04,'#fcfff4')
       strip(a,b,s*6.04,s*7.03,stripe?'#ff3945':'#fff7df')
       if(a.offset<60&&meter%14<5)strip(a,b,s*4.66,s*4.79,'#e4e7e9')
       if(a.offset<60&&meter%11<9)strip(a,b,s*1.2,s*1.42,'#25263844')
       const ax=a.x+s*9*a.k,bx=b.x+s*9*b.k
       poly(meter%24<12?'#154383':'#159eaa',ax,a.y,bx,b.y,bx,b.y-b.k*1.15,ax,a.y-a.k*1.15)
       strip(a,b,s*9,s*9.25,'#f5faf5',1.16)
       if(meter%11===0&&ax>-W&&ax<2*W)scenery(ax+s*2*a.k,a.y,a.k,Math.floor(meter/11)+(s===1?3:0),s)
     }
     if(meter<2)for(let k=-6;k<6;k++)strip(a,b,k,k+1,(k+meter)%2?'white':'#11152a')
     if(meter===0||meter===track.length-1){
       rect('#1d223d',a.x-a.k*8,a.y-a.k*6,a.k*.43,a.k*6)
       rect('#1d223d',a.x+a.k*7.57,a.y-a.k*6,a.k*.43,a.k*6)
       rect('#191532',a.x-a.k*8,a.y-a.k*7.3,a.k*16,a.k*1.8)
       rect('#fe4659',a.x-a.k*8,a.y-a.k*7.3,a.k*16,a.k*.18)
       c.fillStyle='white';c.font='900 '+Math.max(1,a.k*1.13)+'px sans-serif';c.textAlign='center';c.fillText('G A M E Q U I Z',a.x,a.y-a.k*5.95)
     }
     for(const rival of cars)if(Math.floor(g.d+rival.dist)===first+a.offset){
       const p=project(track.sample(g.d+rival.dist),rival.x)
       if(p.depth>1)car(p.x,p.y,p.k*2.25,rival.id)
     }
   }
 }
}

export const cockpit=`<svg class="gp-nose" viewBox="0 0 440 284" preserveAspectRatio="none" aria-hidden="true">
 <defs>
 <linearGradient id="gp-red" x2="0.93" y2="0.25"><stop stop-color="#6a0414"/><stop offset=".31" stop-color="#ff2941"/><stop offset=".53" stop-color="#fc1127"/><stop offset="1" stop-color="#8a071b"/></linearGradient>
 <linearGradient id="gp-tire"><stop stop-color="#0e0f16"/><stop offset=".35" stop-color="#393b47"/><stop offset=".8" stop-color="#15151c"/><stop offset="1" stop-color="#05050b"/></linearGradient>
 <pattern id="gp-grain" width="6" height="6" patternUnits="userSpaceOnUse"><path fill="#101323" d="M0 0H6V6H0Z"/><path stroke="#202337" stroke-width="3" d="M-2 2L2-2M0 6L6 0M4 8L8 4"/></pattern></defs>
 ${[0,1].map(j=>`<g transform="translate(${j*440} 0) scale(${1-j*2} 1)">
 <path d="M45 64L190 96M33 103L185 77M49 70L160 138" stroke="#0d101a" stroke-width="8"/>
 <g class="gp-wheel"><path fill="url(#gp-tire)" d="M-18 164Q-14 25 15 22Q38 18 65 25Q94 36 99 156Z"/>
 <path d="M7 32Q-2 48 -7 122M60 31Q77 46 82 126" stroke="#555461" stroke-width="3" fill="none"/>
 <path fill="#ef1f39" d="M86 62L121 48L118 96L98 107Z"/></g></g>`).join('')}
 <path fill="url(#gp-red)" stroke="#710818" stroke-width="4" d="M69 284L134 86L186 27Q220 14 254 27L306 86L371 284Z"/>
 <path fill="#fffbe8" d="M103 141L184 28L190 26L130 130ZM337 141L256 28L250 26L310 130Z"/>
 <path fill="#ffa42f" d="M193 47L227 33L219 47L243 43L203 68L212 51Z"/>
 <path fill="url(#gp-grain)" stroke="#191824" stroke-width="7" d="M-15 288L-10 133Q220 43 450 133L455 288Z"/>
 <path fill="url(#gp-red)" d="M0 110L97 125L117 162L44 232L0 252ZM440 110L343 125L323 162L396 232L440 252Z"/>
 <path fill="#18192a" stroke="#070913" stroke-width="9" d="M55 115Q57 87 105 88L335 88Q383 87 385 115L350 213Q220 252 90 213Z"/>
 <rect x="116" y="96" width="208" height="99" rx="19" fill="#070911" stroke="#393743" stroke-width="4"/>
 ${[0,1].map(j=>`<g transform="translate(${j*440} 0) scale(${1-j*2} 1)"><path fill="url(#gp-red)" stroke="#9f071c" stroke-width="3" d="M-10 291L34 173L61 123Q67 113 84 114L105 138L77 207L64 291Z"/><path d="M28 256L56 182L84 144" fill="none" stroke="white" stroke-width="9"/><circle cx="98" cy="111" r="10" fill="#36d4fa"/><circle cx="95" cy="139" r="8" fill="#ffd038"/></g>`).join('')}
</svg>`
