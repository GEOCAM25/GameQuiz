const paints=['#00dfbd','#fcb325','#4341eb','#f1f6ff','#fe4083']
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
 for(const [i,d] of [0,track.length/3,track.length*2/3].entries()){const p=track.at(d);pen.beginPath();pen.arc(p.x*.5+16,p.z*.5+15,4.5,0,Math.PI*2);pen.fillStyle=['#ff4864','#42d8f2','#ffd75a'][i];pen.fill();pen.strokeStyle='#142339';pen.lineWidth=1.5;pen.stroke();}
 return g=>{
   c.clearRect(0,0,260,240)
   c.drawImage(layer,0,0)
   for(const car of [...g.rivals,g]){
     if(car!==g&&car.finishAt!=null)continue;
     const p=track.at(car.d)
     c.beginPath();c.arc(p.x*.5+16,p.z*.5+15,car===g?12:7,0,Math.PI*2)
     c.fillStyle=car===g?'#ff364d':paints[car.id]||'#182349';c.fill();c.strokeStyle='white';c.lineWidth=3;c.stroke()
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
