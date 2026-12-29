// Invitations are self-contained. The details are carried in the link fragment,
// not a public database or server request. A shared link is not a secret.
export const INVITE_TEMPLATES=[
 {id:'fiesta',name:'Fiesta de colores',detail:'Globos y confeti',bg:'#fff5ea',end:'#fce0ef',ink:'#523148',accent:'#ef477b',secondary:'#ffbf39',motif:'balloons',font:'Arial'},
 {id:'gold',name:'Noche de oro',detail:'Elegante y dorada',bg:'#15182c',end:'#312446',ink:'#fdf0d0',accent:'#e9b96a',secondary:'#b99aff',motif:'gold',font:'Georgia'},
 {id:'garden',name:'Jardín de sueños',detail:'Flores y hojas',bg:'#effbea',end:'#d8f0dd',ink:'#294f43',accent:'#3b946f',secondary:'#ef91b4',motif:'flowers',font:'Georgia'},
 {id:'space',name:'Aventura espacial',detail:'Planetas y estrellas',bg:'#101940',end:'#3c2579',ink:'#fff5e9',accent:'#89c8ff',secondary:'#ffce7b',motif:'space',font:'Arial'},
 {id:'candy',name:'Dulce cumpleaños',detail:'Pastel y caramelos',bg:'#fff2fb',end:'#e9dbff',ink:'#542c75',accent:'#a45de5',secondary:'#ff8ca1',motif:'candy',font:'Arial'},
 {id:'gamer',name:'Nivel completado',detail:'Arcade y neón',bg:'#10243b',end:'#213168',ink:'#f4fffd',accent:'#54ebd0',secondary:'#ffb860',motif:'game',font:'Arial'},
 {id:'ocean',name:'Sol y mar',detail:'Fiesta tropical',bg:'#ddfcff',end:'#fbf2c9',ink:'#1b5264',accent:'#13a9b2',secondary:'#ff9256',motif:'waves',font:'Georgia'},
 {id:'disco',name:'Disco Pop',detail:'Estrellas brillantes',bg:'#31134b',end:'#6c287e',ink:'#fff5ff',accent:'#ff9ed5',secondary:'#f9da65',motif:'disco',font:'Arial'}
];
export const REVEALS=[{id:'letter',name:'Carta sorpresa',icon:'💌',desc:'Abre el sobre animado'},{id:'scratch',name:'Raspa y gana',icon:'✨',desc:'Raspa para descubrirla'},{id:'balloons',name:'Explota globos',icon:'🎈',desc:'Toca 6 globos'},{id:'memory',name:'Encuentra parejas',icon:'🎁',desc:'Une 3 pares de tarjetas'}];
export const DEMO_INVITE={v:1,name:'Sofía',age:'25',date:'2027-01-23',time:'18:00',address:'Av. Los Jardines 120, Santiago',message:'¡Celebremos juntos! Ven a compartir una tarde llena de risas, música y buenos momentos.',template:'fiesta',reveal:'letter'};
const cap=(x,n)=>String(x??'').trim().slice(0,n);
export function normalizeInvite(input,{strict=true}={}){
 if(!input||typeof input!=='object')throw Error('Invitación inválida.');
 const d={v:1,name:cap(input.name,42),age:cap(input.age,3),date:cap(input.date,10),time:cap(input.time,5),address:cap(input.address,115),message:cap(input.message,230),template:INVITE_TEMPLATES.some(x=>x.id===input.template)?input.template:'fiesta',reveal:REVEALS.some(x=>x.id===input.reveal)?input.reveal:'letter'};
 if(d.age&&(!/^\d{1,3}$/.test(d.age)||+d.age>125||+d.age<1))d.age='';
 const dp=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d.date);
 if(!dp||+dp[1]<1900||+dp[1]>2200||Number.isNaN(Date.parse(d.date+'T12:00:00Z'))||new Date(d.date+'T12:00:00Z').toISOString().slice(0,10)!==d.date)d.date='';
 if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(d.time))d.time='';
 if(strict&&(!d.name||!d.date||!d.time||!d.address))throw Error('Completa el nombre, la fecha, la hora y la dirección.');
 return d;
}
export function inviteLink(data,base){
 const clean=normalizeInvite(data),bytes=new TextEncoder().encode(JSON.stringify(clean));
 const token=btoa(Array.from(bytes,b=>String.fromCharCode(b)).join('')).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 const url=new URL('invitacion.html',base);url.hash='i='+token;return url.href;
}
export function decodeInvitation(fragment){
 const token=String(fragment??'').replace(/^#?i=/,'');
 if(!token||token.length>5000||!/^[A-Za-z0-9_-]+$/.test(token))throw Error('El enlace de invitación no es válido o está incompleto.');
 try{
  const bytes=Uint8Array.from(atob(token.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  const d=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(d.v!==1)throw Error('version');
  return normalizeInvite(d);
 }catch{throw Error('El enlace de invitación no es válido o está incompleto.')}
}
export function inviteDate(d){
 const date=new Date(d.date+'T12:00:00');
 return Number.isNaN(date.getTime())?'Fecha por definir':new Intl.DateTimeFormat('es-CL',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(date);
}
export function inviteDetails(d){return [`¡Estás invitado al cumpleaños de ${d.name}!`,d.age?`Cumple ${d.age} años`:'',inviteDate(d),d.time+' h',d.address,d.message].filter(Boolean).join('\n');}
export const templateFor=id=>INVITE_TEMPLATES.find(t=>t.id===id)||INVITE_TEMPLATES[0];

function ellipse(ctx,x,y,rx,ry,color){ctx.beginPath();ctx.fillStyle=color;ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function star(ctx,x,y,r,color,n=5){ctx.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,k=i%2?r*.45:r;const px=x+Math.cos(a)*k,py=y+Math.sin(a)*k;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();ctx.fillStyle=color;ctx.fill();}
function balloon(ctx,x,y,r,c){ctx.save();ctx.strokeStyle=c;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y+r*1.14);ctx.bezierCurveTo(x-22,y+r+44,x+24,y+r+74,x-3,y+r+118);ctx.stroke();ellipse(ctx,x,y,r*.83,r,c);ellipse(ctx,x-r*.25,y-r*.31,r*.13,r*.21,'#ffffff65');star(ctx,x,y+r*.97,11,c,3);ctx.restore();}
function flower(ctx,x,y,r,c,center){ctx.save();ctx.translate(x,y);for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);ellipse(ctx,r*.65,0,r*.62,r*.31,c)}ellipse(ctx,0,0,r*.34,r*.34,center);ctx.restore();}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function capsule(ctx,x,y,w,h,r,fill){ctx.fillStyle=fill;roundRect(ctx,x,y,w,h,r);ctx.fill();}
function decor(ctx,t){
 const dark=['gold','space','game','disco'].includes(t.motif),c=t.accent,b=t.secondary;
 // Seeded decorations are deterministic so preview and exported invitation match.
 let seed=1137;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<66;i++){const x=20+rnd()*860,y=25+rnd()*1300;if(x>115&&x<785&&y>230&&y<1140)continue;ctx.save();ctx.globalAlpha=.25+rnd()*.5;ctx.translate(x,y);ctx.rotate(rnd()*Math.PI);if(dark||t.motif==='disco')star(ctx,0,0,5+rnd()*10,i%2?b:c,4);else{ctx.fillStyle=i%2?b:c;ctx.fillRect(-3,-7,6,16)}ctx.restore();}
 const corners=[[75,135],[825,145],[75,1220],[825,1210]];
 if(t.motif==='balloons'){balloon(ctx,86,100,57,c);balloon(ctx,150,76,39,b);balloon(ctx,810,102,60,b);balloon(ctx,752,51,38,c);balloon(ctx,80,1170,50,b);balloon(ctx,820,1170,50,c);}
 else if(t.motif==='flowers'){for(const [x,y] of corners){ctx.save();ctx.translate(x,y);ctx.rotate(x<450?.4:-.4);for(let j=0;j<5;j++)ellipse(ctx,0,j*24-50,18,34,'#75b790');ctx.restore();flower(ctx,x,y,48,c,b);flower(ctx,x+(x<450?50:-50),y-39,30,b,'#fff0b3');}}
 else if(t.motif==='space'){for(const [x,y] of [[100,125],[790,1185]]){ellipse(ctx,x,y,56,56,b);ctx.save();ctx.translate(x,y);ctx.rotate(-.35);ctx.strokeStyle=c;ctx.lineWidth=8;ctx.beginPath();ctx.ellipse(0,0,83,21,0,0,Math.PI*2);ctx.stroke();ctx.restore()}star(ctx,795,120,52,c,4);star(ctx,95,1204,49,c,4);}
 else if(t.motif==='candy'){for(const [x,y] of corners){ellipse(ctx,x,y,48,48,c);ctx.save();ctx.translate(x,y);ctx.rotate(.35);ctx.strokeStyle='#ffffffaa';ctx.lineWidth=7;for(let i=-27;i<35;i+=17){ctx.beginPath();ctx.moveTo(i,-34);ctx.lineTo(i+22,34);ctx.stroke()}ctx.restore();star(ctx,x-47,y,23,b,3);star(ctx,x+47,y,23,b,3);}}
 else if(t.motif==='waves'){for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(0,1200+i*35);ctx.bezierCurveTo(220,1110+i*35,480,1300+i*30,900,1180+i*45);ctx.lineTo(900,1350);ctx.lineTo(0,1350);ctx.closePath();ctx.fillStyle=[c,'#82dfe0','#f6cd8f'][i];ctx.fill()}ellipse(ctx,790,120,65,65,b);for(let i=0;i<10;i++){let a=i*Math.PI/5;ctx.strokeStyle=b;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(790+Math.cos(a)*75,120+Math.sin(a)*75);ctx.lineTo(790+Math.cos(a)*92,120+Math.sin(a)*92);ctx.stroke()}}
 else if(t.motif==='game'){for(const [x,y] of corners){ctx.fillStyle=c;ctx.fillRect(x-26,y-38,52,76);ctx.fillStyle=b;ctx.fillRect(x-38,y-26,76,52);ctx.fillStyle=t.bg;ctx.fillRect(x-10,y-10,20,20);}for(let j=0;j<6;j++){ctx.fillStyle=j%2?c:b;ctx.fillRect(165+j*28,62,12,12);ctx.fillRect(565+j*28,1260,12,12)}}
 else {for(const [x,y] of corners){star(ctx,x,y,50,c,t.motif==='gold'?4:5);star(ctx,x+(x<450?55:-55),y+45,22,b,4)}ctx.strokeStyle=c;ctx.lineWidth=2;roundRect(ctx,33,33,834,1284,38);ctx.stroke();ctx.globalAlpha=.45;roundRect(ctx,45,45,810,1260,32);ctx.stroke();ctx.globalAlpha=1;}
}
function wrap(ctx,text,maxWidth){
 const rows=[];for(const paragraph of String(text).split(/\n/)){let line='';for(const word of paragraph.split(/\s+/)){if(!word)continue;let candidate=line?line+' '+word:word;if(ctx.measureText(candidate).width<=maxWidth){line=candidate;continue}if(line){rows.push(line);line='';}for(const ch of Array.from(word)){if(line&&ctx.measureText(line+ch).width>maxWidth){rows.push(line);line=ch}else line+=ch}}rows.push(line);}return rows.filter((l,i,a)=>l||i<a.length-1);
}
function fitText(ctx,text,{x=450,y,width,maxLines,size,min=24,lineHeight=1.22,color,font='Arial',weight='600'}){
 let rows;for(;size>=min;size-=2){ctx.font=weight+' '+size+'px '+font;rows=wrap(ctx,text,width);if(rows.length<=maxLines)break}
 if(rows.length>maxLines){rows=rows.slice(0,maxLines);let last=rows.at(-1);while(ctx.measureText(last+'…').width>width&&last.length)last=last.slice(0,-1);rows[rows.length-1]=last+'…'}
 ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
 const step=Math.max(min,size)*lineHeight;rows.forEach((row,i)=>ctx.fillText(row,x,y+(i-(rows.length-1)/2)*step));return rows;
}
export function drawInvitation(canvas,input,width=900){
 const d=normalizeInvite(input,{strict:false}),t=templateFor(d.template);
 canvas.width=width;canvas.height=Math.round(width*1.5);
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo crear la imagen.');
 ctx.scale(width/900,width/900);const grad=ctx.createLinearGradient(0,0,900,1350);grad.addColorStop(0,t.bg);grad.addColorStop(1,t.end);ctx.fillStyle=grad;ctx.fillRect(0,0,900,1350);decor(ctx,t);
 const dark=['gold','space','game','disco'].includes(t.motif);
 capsule(ctx,97,222,706,900,43,dark?'#080d2a9c':'#ffffffb5');
 const line=dark?'#ffffff30':'#6b496725';ctx.strokeStyle=line;ctx.lineWidth=2;roundRect(ctx,112,237,676,870,36);ctx.stroke();
 const font=t.font;
 fitText(ctx,'¡ESTÁS INVITADO!',{y:298,width:630,maxLines:1,size:32,min:24,color:t.accent,font:'Arial',weight:'800'});
 fitText(ctx,'Cumpleaños de',{y:377,width:615,maxLines:1,size:45,min:30,color:t.ink,font,weight:'400'});
 fitText(ctx,d.name.replace(/\s+/g,' ')||'Tu nombre',{y:482,width:618,maxLines:2,size:86,min:28,color:t.ink,font,weight:'800',lineHeight:1.03});
 fitText(ctx,d.age?'¡'+d.age+' vueltas al sol!':'¡Celebremos juntos!',{y:585,width:610,maxLines:1,size:36,min:24,color:t.accent,font,weight:'700'});
 ctx.strokeStyle=line;ctx.beginPath();ctx.moveTo(180,632);ctx.lineTo(720,632);ctx.stroke();
 fitText(ctx,inviteDate(d),{y:685,width:620,maxLines:2,size:37,min:26,color:t.ink,font:'Arial'});
 fitText(ctx,d.time?d.time+' h':'Hora por definir',{y:742,width:620,maxLines:1,size:38,min:26,color:t.ink,font:'Arial',weight:'800'});
 fitText(ctx,'DÓNDE NOS VEMOS',{y:806,width:610,maxLines:1,size:24,color:t.accent,font:'Arial',weight:'800'});
 fitText(ctx,d.address.replace(/\s+/g,' ')||'Dirección de la fiesta',{y:872,width:616,maxLines:4,size:32,min:18,color:t.ink,font:'Arial',lineHeight:1.14});
 fitText(ctx,d.message.replace(/\s+/g,' ')||'¡No faltes! Te esperamos para celebrar.',{y:1006,width:618,maxLines:6,size:30,min:18,color:t.ink,font,lineHeight:1.15,weight:'400'});
 fitText(ctx,'¡NOS VEMOS!',{y:1170,width:640,maxLines:1,size:35,min:26,color:t.ink,font:'Arial',weight:'800'});
 return canvas;
}
export function pngBlob(canvas){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('No se pudo crear el PNG.')),'image/png'))}
export function downloadInvite(blob){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='GameQuiz-invitacion.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
export async function copyInvite(text){if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(text);return true}catch{}}return false;}
