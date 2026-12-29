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
 {id:'disco',name:'Disco Pop',detail:'Estrellas brillantes',bg:'#31134b',end:'#6c287e',ink:'#fff5ff',accent:'#ff9ed5',secondary:'#f9da65',motif:'disco',font:'Arial'},
 {id:'rose',name:'Amor en flor',detail:'Rosas y detalles champagne',bg:'#fff1ef',end:'#ead7cf',ink:'#67444b',accent:'#ad5770',secondary:'#e8b3a9',motif:'rose',font:'Georgia'},
 {id:'linen',name:'Olivos y lino',detail:'Botánico, natural y elegante',bg:'#fffcf2',end:'#e6e9d2',ink:'#384d38',accent:'#7c9458',secondary:'#c2b18a',motif:'leaves',font:'Georgia'},
 {id:'baby',name:'Entre nubes',detail:'Estrellas, luna y tonos pastel',bg:'#edf5ff',end:'#fce4f1',ink:'#465b87',accent:'#847fc3',secondary:'#f1c995',motif:'cloud',font:'Arial'},
 {id:'grad',name:'Gran logro',detail:'Birretes y celebración dorada',bg:'#142a48',end:'#22395f',ink:'#fdf8e9',accent:'#ecc277',secondary:'#75b7c5',motif:'grad',font:'Georgia'},
 {id:'sunset',name:'Atardecer',detail:'Arcos cálidos y toque moderno',bg:'#ffe8d5',end:'#f8c4ad',ink:'#613b40',accent:'#b45f45',secondary:'#ecaa63',motif:'sunset',font:'Georgia'},
 {id:'minimal',name:'Editorial moderno',detail:'Diseño limpio, tipografía y formas',bg:'#f8f5ef',end:'#dce5ef',ink:'#252a44',accent:'#655bd1',secondary:'#a3b6e6',motif:'minimal',font:'Arial'},
 {id:'ticket',name:'Entrada VIP',detail:'Boleto de festival retro',bg:'#ffeacb',end:'#f6b46f',ink:'#332b42',accent:'#b43b45',secondary:'#1b777a',motif:'ticket',font:'Arial'},
 {id:'deco',name:'Gran gala',detail:'Art déco esmeralda y oro',bg:'#073832',end:'#102b35',ink:'#fdf2d3',accent:'#e6c786',secondary:'#8bc9a9',motif:'deco',font:'Georgia'},
 {id:'blue',name:'Acuarela azul',detail:'Flores suaves y porcelana',bg:'#f5faff',end:'#d5e8f7',ink:'#284c74',accent:'#3b719e',secondary:'#8ec2df',motif:'blue',font:'Georgia'},
 {id:'winter',name:'Navidad mágica',detail:'Pinos, frutos rojos y dorado',bg:'#123f37',end:'#245648',ink:'#fdf5e0',accent:'#f4c46a',secondary:'#ed7b84',motif:'winter',font:'Georgia'}

];
export const INVITE_EVENTS=[
 {id:'birthday',name:'Cumpleaños',heading:'Cumpleaños de',phrase:'al cumpleaños de',label:'Nombre del cumpleañero/a',example:'Sofía',accent:'¡Celebremos juntos!',templates:['fiesta','candy','space','gamer','disco','gold','ticket']},
 {id:'wedding',name:'Matrimonio',heading:'Matrimonio de',phrase:'al matrimonio de',label:'Nombres de la pareja',example:'Valentina y Daniel',accent:'¡Celebremos el amor!',templates:['rose','linen','gold','garden','sunset','minimal','deco']},
 {id:'baby',name:'Baby shower',heading:'Baby shower de',phrase:'al baby shower de',label:'Nombre del bebé o familia',example:'Emma',accent:'¡Una vida llena de amor!',templates:['baby','candy','garden','rose','linen','fiesta','blue']},
 {id:'graduation',name:'Graduación',heading:'Graduación de',phrase:'a la graduación de',label:'Nombre de quien se gradúa',example:'Nicolás',accent:'¡Lo lograste!',templates:['grad','gold','minimal','disco','sunset','fiesta']},
 {id:'anniversary',name:'Aniversario',heading:'Aniversario de',phrase:'al aniversario de',label:'Nombres o grupo',example:'Camila y José',accent:'¡Por más recuerdos juntos!',templates:['rose','gold','linen','garden','sunset','minimal','deco']},
 {id:'party',name:'Fiesta / reunión',heading:'Fiesta de',phrase:'a la fiesta de',label:'Anfitrión o grupo',example:'Amigos del club',accent:'¡Juntos la pasamos mejor!',templates:['disco','ocean','sunset','fiesta','gamer','minimal','ticket']},
 {id:'baptism',name:'Bautizo',heading:'Bautizo de',phrase:'al bautizo de',label:'Nombre del niño/a',example:'Mateo',accent:'¡Un día lleno de alegría!',templates:['baby','linen','garden','rose','gold','candy','blue']},
 {id:'christmas',name:'Navidad / Año Nuevo',heading:'Celebración de',phrase:'a la celebración de',label:'Familia o anfitrión',example:'Familia González',accent:'¡Felices fiestas!',templates:['winter','gold','linen','disco','grad','fiesta']},
 {id:'work',name:'Evento de trabajo',heading:'Encuentro de',phrase:'al encuentro de',label:'Equipo u organización',example:'Equipo de trabajo',accent:'¡Compartamos un gran momento!',templates:['minimal','grad','gold','linen','sunset','ocean']},
 {id:'custom',name:'Otro evento',heading:'Celebración de',phrase:'a la celebración de',label:'Anfitrión o persona',example:'Tu nombre',accent:'¡Te esperamos!',templates:['minimal','rose','garden','gold','sunset','fiesta']}
];
export const eventFor=id=>INVITE_EVENTS.find(e=>e.id===id)||INVITE_EVENTS[0];
export const invitePhrase=d=>{const e=eventFor(d.event);return d.event==='custom'&&d.title?'a '+d.title+' de '+d.name:e.phrase+' '+d.name;};
export const REVEALS=[{id:'letter',name:'Carta sorpresa',icon:'💌',desc:'Abre el sobre animado'},{id:'scratch',name:'Raspa y gana',icon:'✨',desc:'Raspa para descubrirla'},{id:'balloons',name:'Explota globos',icon:'🎈',desc:'Toca 6 globos'},{id:'memory',name:'Encuentra parejas',icon:'🎴',desc:'Une 3 pares de tarjetas'},{id:'gift',name:'Regalo sorpresa',icon:'🎁',desc:'Abre la caja y descubre la tarjeta'},{id:'direct',name:'Tarjeta directa',icon:'💌',desc:'Muestra la invitación al instante'}];
export const DEMO_INVITE={v:1,event:'birthday',title:'',name:'Sofía',age:'25',date:'2027-01-23',time:'18:00',address:'Av. Los Jardines 120, Santiago',message:'¡Celebremos juntos! Ven a compartir una tarde llena de risas, música y buenos momentos.',template:'fiesta',reveal:'letter'};
const cap=(x,n)=>String(x??'').trim().slice(0,n);
export function normalizeInvite(input,{strict=true}={}){
 if(!input||typeof input!=='object')throw Error('Invitación inválida.');
 const event=eventFor(input.event).id;
 const d={v:1,event,title:event==='custom'?cap(input.title,50):'',name:cap(input.name,60),age:cap(input.age,3),date:cap(input.date,10),time:cap(input.time,5),address:cap(input.address,115),message:cap(input.message,230),template:INVITE_TEMPLATES.some(x=>x.id===input.template)?input.template:'fiesta',reveal:REVEALS.some(x=>x.id===input.reveal)?input.reveal:'letter'};
 if(d.event!=='birthday')d.age='';
 if(d.age&&(!/^\d{1,3}$/.test(d.age)||+d.age>125||+d.age<1))d.age='';
 const dp=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d.date);
 if(!dp||+dp[1]<1900||+dp[1]>2200||Number.isNaN(Date.parse(d.date+'T12:00:00Z'))||new Date(d.date+'T12:00:00Z').toISOString().slice(0,10)!==d.date)d.date='';
 if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(d.time))d.time='';
 if(strict&&d.event==='custom'&&!d.title)throw Error('Escribe el nombre del evento.');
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
export function inviteDetails(d){return [`¡Estás invitado ${invitePhrase(d)}!`,d.event==='birthday'&&d.age?`Cumple ${d.age} años`:'',inviteDate(d),d.time+' h',d.address,d.message].filter(Boolean).join('\n');}
export const templateFor=id=>INVITE_TEMPLATES.find(t=>t.id===id)||INVITE_TEMPLATES[0];

function ellipse(ctx,x,y,rx,ry,color){ctx.beginPath();ctx.fillStyle=color;ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function star(ctx,x,y,r,color,n=5){ctx.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,k=i%2?r*.45:r;const px=x+Math.cos(a)*k,py=y+Math.sin(a)*k;i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.closePath();ctx.fillStyle=color;ctx.fill();}
function balloon(ctx,x,y,r,c){ctx.save();ctx.strokeStyle=c;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y+r*1.14);ctx.bezierCurveTo(x-22,y+r+44,x+24,y+r+74,x-3,y+r+118);ctx.stroke();ellipse(ctx,x,y,r*.83,r,c);ellipse(ctx,x-r*.25,y-r*.31,r*.13,r*.21,'#ffffff65');star(ctx,x,y+r*.97,11,c,3);ctx.restore();}
function flower(ctx,x,y,r,c,center){ctx.save();ctx.translate(x,y);for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);ellipse(ctx,r*.65,0,r*.62,r*.31,c)}ellipse(ctx,0,0,r*.34,r*.34,center);ctx.restore();}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function capsule(ctx,x,y,w,h,r,fill){ctx.fillStyle=fill;roundRect(ctx,x,y,w,h,r);ctx.fill();}
function leaf(ctx,x,y,len,rot,color){
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-len*.45,-len*.15,-len*.38,-len*.7,0,-len);ctx.bezierCurveTo(len*.38,-len*.7,len*.45,-len*.15,0,0);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#ffffff40';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(0,-len*.9);ctx.stroke();ctx.restore()
}
function branch(ctx,x,y,rot,color,secondary){
 ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.strokeStyle=color;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,16);ctx.bezierCurveTo(-8,-60,34,-125,15,-214);ctx.stroke();
 for(let j=0;j<6;j++){const yy=-26-j*29,xx=j<4?j*3:12;leaf(ctx,xx,yy,42+j*2,-.85,color);leaf(ctx,xx,yy-6,49,.85,secondary)}ctx.restore()
}
function roses(ctx,x,y,r,c,b){ctx.save();ctx.translate(x,y);for(let i=0;i<9;i++){ctx.rotate(Math.PI*2/9);ellipse(ctx,r*.39,0,r*.64,r*.37,i%2?c:b)}for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);ellipse(ctx,r*.2,0,r*.43,r*.21,c)}ellipse(ctx,0,0,r*.22,r*.22,b);ctx.restore()}
function cloud(ctx,x,y,r,c){ellipse(ctx,x-r*.65,y+r*.10,r*.70,r*.42,c);ellipse(ctx,x+r*.6,y+r*.1,r*.72,r*.42,c);ellipse(ctx,x,y-r*.12,r*.78,r*.57,c);ellipse(ctx,x,y+r*.26,r*1.1,r*.31,c)}
function capIcon(ctx,x,y,scale,c,b){
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-84,-8);ctx.lineTo(0,-44);ctx.lineTo(84,-8);ctx.lineTo(0,30);ctx.closePath();ctx.fill();ctx.fillStyle=b;ctx.beginPath();ctx.moveTo(-43,15);ctx.lineTo(-43,43);ctx.quadraticCurveTo(0,67,43,43);ctx.lineTo(43,15);ctx.lineTo(0,36);ctx.closePath();ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(82,-8);ctx.lineTo(82,51);ctx.stroke();ctx.fillStyle=c;ctx.fillRect(78,46,8,20);ctx.restore();
}
function decor(ctx,t){
 const dark=['gold','space','game','disco','grad','winter','deco'].includes(t.motif),c=t.accent,b=t.secondary;
 // Seeded decorations are deterministic so preview and exported invitation match.
 let seed=1137;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<(['rose','leaves','minimal','sunset'].includes(t.motif)?24:66);i++){const x=20+rnd()*860,y=25+rnd()*1300;if(x>115&&x<785&&y>230&&y<1140)continue;ctx.save();ctx.globalAlpha=.25+rnd()*.5;ctx.translate(x,y);ctx.rotate(rnd()*Math.PI);if(dark||t.motif==='disco')star(ctx,0,0,5+rnd()*10,i%2?b:c,4);else{ctx.fillStyle=i%2?b:c;ctx.fillRect(-3,-7,6,16)}ctx.restore();}
 const corners=[[75,135],[825,145],[75,1220],[825,1210]];
 if(t.motif==='balloons'){balloon(ctx,86,100,57,c);balloon(ctx,150,76,39,b);balloon(ctx,810,102,60,b);balloon(ctx,752,51,38,c);balloon(ctx,80,1170,50,b);balloon(ctx,820,1170,50,c);}
 else if(t.motif==='flowers'){for(const [x,y] of corners){ctx.save();ctx.translate(x,y);ctx.rotate(x<450?.4:-.4);for(let j=0;j<5;j++)ellipse(ctx,0,j*24-50,18,34,'#75b790');ctx.restore();flower(ctx,x,y,48,c,b);flower(ctx,x+(x<450?50:-50),y-39,30,b,'#fff0b3');}}
 else if(t.motif==='space'){for(const [x,y] of [[100,125],[790,1185]]){ellipse(ctx,x,y,56,56,b);ctx.save();ctx.translate(x,y);ctx.rotate(-.35);ctx.strokeStyle=c;ctx.lineWidth=8;ctx.beginPath();ctx.ellipse(0,0,83,21,0,0,Math.PI*2);ctx.stroke();ctx.restore()}star(ctx,795,120,52,c,4);star(ctx,95,1204,49,c,4);}
 else if(t.motif==='candy'){for(const [x,y] of corners){ellipse(ctx,x,y,48,48,c);ctx.save();ctx.translate(x,y);ctx.rotate(.35);ctx.strokeStyle='#ffffffaa';ctx.lineWidth=7;for(let i=-27;i<35;i+=17){ctx.beginPath();ctx.moveTo(i,-34);ctx.lineTo(i+22,34);ctx.stroke()}ctx.restore();star(ctx,x-47,y,23,b,3);star(ctx,x+47,y,23,b,3);}}
 else if(t.motif==='waves'){for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(0,1200+i*35);ctx.bezierCurveTo(220,1110+i*35,480,1300+i*30,900,1180+i*45);ctx.lineTo(900,1350);ctx.lineTo(0,1350);ctx.closePath();ctx.fillStyle=[c,'#82dfe0','#f6cd8f'][i];ctx.fill()}ellipse(ctx,790,120,65,65,b);for(let i=0;i<10;i++){let a=i*Math.PI/5;ctx.strokeStyle=b;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(790+Math.cos(a)*75,120+Math.sin(a)*75);ctx.lineTo(790+Math.cos(a)*92,120+Math.sin(a)*92);ctx.stroke()}}
 else if(t.motif==='game'){for(const [x,y] of corners){ctx.fillStyle=c;ctx.fillRect(x-26,y-38,52,76);ctx.fillStyle=b;ctx.fillRect(x-38,y-26,76,52);ctx.fillStyle=t.bg;ctx.fillRect(x-10,y-10,20,20);}for(let j=0;j<6;j++){ctx.fillStyle=j%2?c:b;ctx.fillRect(165+j*28,62,12,12);ctx.fillRect(565+j*28,1260,12,12)}}
 else if(t.motif==='rose'){
  for(const [x,y] of [[110,138],[790,1215]]){const rot=x<450?1.1:-2;branch(ctx,x,y,rot,'#879879','#b8bfa8');branch(ctx,x+25,y+20,rot+.5,'#6e896e','#c9cdb6');roses(ctx,x,y,62,c,b);roses(ctx,x+(x<450?63:-63),y+36,36,'#d98e99','#f1c8bf');roses(ctx,x+(x<450?-22:22),y+65,26,'#eab1b8','#fff1e6')}
  ctx.strokeStyle='#bd8a72';ctx.lineWidth=2.5;roundRect(ctx,30,30,840,1290,56);ctx.stroke();ctx.strokeStyle='#bd8a7260';roundRect(ctx,44,44,812,1262,44);ctx.stroke()
 }
 else if(t.motif==='leaves'){
  for(const [x,y,rot] of [[52,196,.36],[150,89,1.15],[848,195,-.36],[750,89,-1.15],[50,1160,2.5],[850,1160,-2.5]])branch(ctx,x,y,rot,c,b);
  ctx.strokeStyle='#9c9f7550';ctx.lineWidth=3;roundRect(ctx,38,40,824,1270,14);ctx.stroke()
 }
 else if(t.motif==='cloud'){
  cloud(ctx,95,130,91,'#ffffffea');cloud(ctx,805,165,84,'#ffffffda');cloud(ctx,130,1200,100,'#ffffffea');cloud(ctx,790,1180,92,'#ffffffda');
  ellipse(ctx,735,95,53,53,b);ellipse(ctx,755,80,46,46,t.bg);for(const [x,y,r] of [[145,67,20],[260,144,18],[660,155,22],[760,1230,27]])star(ctx,x,y,r,c,4)
 }
 else if(t.motif==='grad'){
  capIcon(ctx,145,132,.98,c,b);capIcon(ctx,756,1198,.9,c,b);ctx.strokeStyle=c;ctx.lineWidth=3;roundRect(ctx,34,35,832,1280,22);ctx.stroke();ctx.save();ctx.translate(745,118);ctx.rotate(-.35);capsule(ctx,-75,-37,150,74,15,'#f4e9cc');capsule(ctx,-7,-38,16,76,5,'#c25361');ctx.restore();star(ctx,136,1200,46,c,4);
 }
 else if(t.motif==='sunset'){
  for(let i=0;i<4;i++){ctx.strokeStyle=[c,b,'#fff3dc','#be6f62'][i];ctx.lineWidth=22;ctx.beginPath();ctx.arc(99,138,47+i*27,Math.PI,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(800,1200,47+i*27,0,Math.PI);ctx.stroke()}branch(ctx,820,202,-.65,'#93825c','#bc9c6c');branch(ctx,85,1192,2.4,'#a87b60','#e0a07a');
 }
 else if(t.motif==='minimal'){
  ellipse(ctx,110,125,180,152,'#aebcec60');ellipse(ctx,20,0,108,120,'#ddd2f0');ellipse(ctx,820,1220,170,142,'#b7a1ed50');ellipse(ctx,865,1130,80,100,'#d6bbd950');ctx.strokeStyle=c;ctx.lineWidth=4;ctx.beginPath();ctx.arc(83,120,116,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(784,1208,101,0,Math.PI*2);ctx.stroke();ctx.fillStyle=c;ctx.fillRect(55,42,8,128);ctx.fillRect(837,1180,8,128);
 }
 else if(t.motif==='ticket'){
  ctx.strokeStyle=c;ctx.lineWidth=5;roundRect(ctx,28,28,844,1294,20);ctx.stroke();
  ctx.setLineDash([14,14]);ctx.beginPath();ctx.moveTo(35,180);ctx.lineTo(865,180);ctx.moveTo(35,1170);ctx.lineTo(865,1170);ctx.stroke();ctx.setLineDash([]);
  for(const x of [72,828])for(const y of [180,1170])ellipse(ctx,x,y,24,24,t.bg);
  for(let i=0;i<38;i++){ctx.fillStyle=i%3?b:c;ctx.fillRect(224+i*12,1250,i%3?5:9,52)}
  ctx.fillStyle=c;ctx.font='bold 44px Arial';ctx.textAlign='center';ctx.fillText('★  ENTRADA ESPECIAL  ★',450,115);
 }
 else if(t.motif==='deco'){
  ctx.strokeStyle=c;ctx.lineWidth=4;for(let i=0;i<4;i++){ctx.strokeRect(24+i*13,24+i*13,852-i*26,1302-i*26)}
  for(const [x,y,sign] of [[450,180,1],[450,1220,-1]]){ctx.save();ctx.translate(x,y);ctx.scale(1,sign);for(let i=0;i<9;i++){const a=(i-4)*.23;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.sin(a)*270,-Math.cos(a)*(sign===1?120:75));ctx.stroke()}ctx.restore()}
  for(const x of [54,846])for(let y=300;y<1100;y+=160){ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.strokeRect(-14,-14,28,28);ctx.restore()}
 }
 else if(t.motif==='blue'){
  for(const [x,y,rot] of [[80,120,1.0],[820,120,-1.0],[80,1220,2.5],[820,1220,-2.5]]){
   branch(ctx,x,y,rot,'#709caa','#a5c7cd');for(let j=0;j<3;j++){ctx.globalAlpha=.21;ellipse(ctx,x+(j-1)*32,y+(j-1)*25,79-j*15,73-j*12,b);ctx.globalAlpha=1}
   flower(ctx,x,y,45,c,'#f7e9cc');flower(ctx,x+(x<450?62:-62),y+40,30,b,'#fff');
  }
  ctx.strokeStyle='#799dbb';ctx.lineWidth=2;roundRect(ctx,35,35,830,1280,74);ctx.stroke();
 }
 else if(t.motif==='winter'){
  for(const [x,y,rot] of [[70,175,.3],[160,98,1.25],[830,178,-.4],[740,98,-1.1],[65,1170,2.6],[835,1170,-2.7]])branch(ctx,x,y,rot,'#75ad83','#418566');
  for(const [x,y] of [[85,133],[815,143],[85,1210],[815,1210]]){ellipse(ctx,x,y,18,18,b);ellipse(ctx,x+22,y+13,16,16,'#c94654');star(ctx,x+30,y-28,18,c,4)}
  ctx.strokeStyle=c;ctx.lineWidth=2;roundRect(ctx,38,40,824,1270,26);ctx.stroke()
 }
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
 const d=normalizeInvite(input,{strict:false}),t=templateFor(d.template),event=eventFor(d.event);
 canvas.width=width;canvas.height=Math.round(width*1.5);
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo crear la imagen.');
 ctx.scale(width/900,width/900);const grad=ctx.createLinearGradient(0,0,900,1350);grad.addColorStop(0,t.bg);grad.addColorStop(1,t.end);ctx.fillStyle=grad;ctx.fillRect(0,0,900,1350);decor(ctx,t);
 const dark=['gold','space','game','disco','grad','winter','deco'].includes(t.motif);
 ctx.save();ctx.shadowColor=dark?'#05051655':'#56384222';ctx.shadowBlur=28;ctx.shadowOffsetY=10;if(t.motif==='deco'){ctx.fillStyle='#0a2929';ctx.beginPath();ctx.moveTo(450,204);ctx.lineTo(824,284);ctx.lineTo(824,1040);ctx.lineTo(450,1130);ctx.lineTo(76,1040);ctx.lineTo(76,284);ctx.closePath();ctx.fill();}
 else if(t.motif==='ticket'){capsule(ctx,70,205,760,930,14,'#fff9e7');for(let i=0;i<8;i++){ellipse(ctx,70,270+i*112,14,14,t.end);ellipse(ctx,830,270+i*112,14,14,t.end)}}
 else if(t.motif==='blue'){capsule(ctx,78,207,744,923,100,'#ffffffed')}
 else capsule(ctx,78,207,744,923,t.motif==='minimal'?9:44,dark?'#080d2ab0':'#ffffffdc');ctx.restore();
 const line=dark?'#ffffff30':'#6b496725';ctx.strokeStyle=line;ctx.lineWidth=2;if(t.motif!=='deco'){roundRect(ctx,94,223,712,891,t.motif==='minimal'||t.motif==='ticket'?8:t.motif==='blue'?84:36);ctx.stroke();}
 const font=t.font;
 fitText(ctx,'¡ESTÁS INVITADO!',{y:298,width:630,maxLines:1,size:32,min:24,color:t.accent,font:'Arial',weight:'800'});
 fitText(ctx,d.event==='custom'&&d.title?d.title:event.heading,{y:355,width:654,maxLines:2,size:48,min:27,color:t.ink,font,weight:'400',lineHeight:1.02});
 fitText(ctx,d.name.replace(/\s+/g,' ')||event.example,{y:476,width:660,maxLines:2,size:84,min:28,color:t.ink,font,weight:'800',lineHeight:1.03});
 fitText(ctx,d.event==='birthday'&&d.age?'¡'+d.age+' vueltas al sol!':event.accent,{y:582,width:655,maxLines:2,size:38,min:23,color:t.accent,font,weight:'700'});
 ctx.strokeStyle=line;ctx.beginPath();ctx.moveTo(180,632);ctx.lineTo(720,632);ctx.stroke();
 fitText(ctx,inviteDate(d),{y:684,width:665,maxLines:2,size:41,min:26,color:t.ink,font:'Arial'});
 fitText(ctx,d.time?d.time+' h':'Hora por definir',{y:744,width:665,maxLines:1,size:42,min:26,color:t.ink,font:'Arial',weight:'800'});
 fitText(ctx,'DÓNDE NOS VEMOS',{y:806,width:610,maxLines:1,size:24,color:t.accent,font:'Arial',weight:'800'});
 fitText(ctx,d.address.replace(/\s+/g,' ')||'Dirección de la fiesta',{y:870,width:656,maxLines:4,size:36,min:18,color:t.ink,font:'Arial',lineHeight:1.14});
 fitText(ctx,d.message.replace(/\s+/g,' ')||'¡No faltes! Te esperamos para celebrar.',{y:1008,width:655,maxLines:6,size:33,min:18,color:t.ink,font,lineHeight:1.15,weight:'400'});
 fitText(ctx,'¡NOS VEMOS!',{y:t.motif==='ticket'?1210:1170,width:640,maxLines:1,size:35,min:26,color:t.ink,font:'Arial',weight:'800'});
 return canvas;
}
export function pngBlob(canvas){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('No se pudo crear el PNG.')),'image/png'))}
export function downloadInvite(blob){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='GameQuiz-invitacion.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
export async function copyInvite(text){if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(text);return true}catch{}}return false;}

// Floating local time follows the date/hour entered by the host without
// silently shifting it into the recipient's timezone.
export function inviteCalendar(data,now=new Date()){
 const d=normalizeInvite(data),date=d.date.replaceAll('-',''),time=d.time.replace(':','')+'00';
 const escape=v=>String(v).replaceAll('\\','\\\\').replace(/\r\n|\r|\n/g,'\\n').replaceAll(';','\\;').replaceAll(',','\\,');
 const summary=(d.event==='custom'?d.title:eventFor(d.event).name)+' · '+d.name;
 const uid=new TextEncoder().encode(JSON.stringify(d)).reduce((hash,b)=>Math.imul(hash^b,16777619)>>>0,2166136261).toString(16)+'-'+date+'@gamequiz.local';
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//GameQuiz//Invitaciones//ES','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z'),'DTSTART:'+date+'T'+time,'SUMMARY:'+escape(summary),'LOCATION:'+escape(d.address),'DESCRIPTION:'+escape(inviteDetails(d)),'END:VEVENT','END:VCALENDAR'];
 function fold(line){let out='',count=0;for(const ch of line){const n=new TextEncoder().encode(ch).length;if(count+n>75){out+='\r\n ';count=1}out+=ch;count+=n}return out}
 return lines.map(fold).join('\r\n')+'\r\n';
}
export function downloadCalendar(data){
 const url=URL.createObjectURL(new Blob([inviteCalendar(data)],{type:'text/calendar;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='GameQuiz-evento.ics';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
