import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {INVITE_TEMPLATES,INVITE_EVENTS,REVEALS,DEMO_INVITE,normalizeInvite,inviteLink,decodeInvitation,inviteDate,inviteDetails,invitePhrase,inviteCalendar} from '../arcade/invite-card.mjs';

test('las 18 plantillas y seis experiencias funcionan con enlaces autocontenidos',()=>{
 assert.equal(INVITE_TEMPLATES.length,18);assert.equal(REVEALS.length,6);
 for(const template of INVITE_TEMPLATES)for(const reveal of REVEALS){
  const d={...DEMO_INVITE,name:'Ángela 👑',address:'Calle Ñandú 42, La Florida',message:'¡Ven! 🥳\nCon cariño & alegría',template:template.id,reveal:reveal.id};
  for(const base of ['https://geocam25.github.io/GameQuiz/?herramienta=invitacion','https://gamequiz-copa-relampago-rs25.drysong32.chatgpt.site/']){
   const u=new URL(inviteLink(d,base));
   assert.equal(u.pathname.endsWith('/invitacion.html'),true);assert.equal(u.search,'');assert.match(u.hash,/^#i=[A-Za-z0-9_-]+$/);
   assert.deepEqual(decodeInvitation(u.hash),d);
  }
 }
});
test('validación de fechas, datos obligatorios y enlaces incompletos',()=>{
 for(const date of ['2027-02-30','2027-19-10','9999-01-01',''])assert.throws(()=>normalizeInvite({...DEMO_INVITE,date}),/Completa/);
 assert.throws(()=>normalizeInvite({...DEMO_INVITE,address:''}),/Completa/);
 assert.throws(()=>normalizeInvite({...DEMO_INVITE,time:'26:00'}),/Completa/);
 assert.throws(()=>decodeInvitation('#i=oops!'),/no es válido/);
 assert.throws(()=>decodeInvitation('#i=abcd'),/no es válido/);
 assert.equal(normalizeInvite({...DEMO_INVITE,template:'bogus',reveal:'evil'}).template,'fiesta');
 assert.equal(normalizeInvite({...DEMO_INVITE,template:'bogus',reveal:'evil'}).reveal,'letter');
 const huge={...DEMO_INVITE,name:'👑'.repeat(21),address:'x'.repeat(115),message:'🎁'.repeat(115)};
 const u=new URL(inviteLink(huge,'https://example.com/'));
 assert.deepEqual(decodeInvitation(u.hash),normalizeInvite(huge));
 assert.ok(inviteDetails(DEMO_INVITE).includes(DEMO_INVITE.address));
 assert.match(inviteDate(DEMO_INVITE),/enero/);
});
test('la página de invitado es independiente y se sirve y cachea con la misma versión',()=>{
 const page=readFileSync('invitacion.html','utf8'),sw=readFileSync('sw.js','utf8'),server=readFileSync('server.mjs','utf8');
 const version=JSON.parse(readFileSync('package.json','utf8')).version;assert.ok(page.includes('arcade/invite-recipient.mjs?v='+version));
 assert.match(page,/no-referrer/);
 assert.doesNotMatch(page,/<script type="module" src="arcade\/app\.mjs/); // standalone entry, not a game/profile page
 for(const path of ['invitacion.html','arcade/invite-card.mjs','arcade/invite-recipient.mjs','arcade/invite-editor.mjs','arcade/invitaciones.css'])assert.ok(sw.includes(path));
 if(existsSync('scripts/build.mjs'))assert.match(readFileSync('scripts/build.mjs','utf8'),/invitacion\.html/);assert.match(server,/invitacion\.html/);
});

test('las diez ocasiones comparten tarjeta y experiencia sin pedir edad salvo cumpleaños',()=>{
 assert.equal(INVITE_EVENTS.length,10);
 for(const event of INVITE_EVENTS){
  const data={...DEMO_INVITE,event:event.id,title:event.id==='custom'?'Inauguración':'',name:event.example,template:event.templates[0]};
  const url=new URL(inviteLink(data,'https://example.com/GameQuiz/'));
  const decoded=decodeInvitation(url.hash);
  assert.equal(decoded.event,event.id);
  assert.equal(decoded.age,event.id==='birthday'?'25':'');
  assert.equal(decoded.template,event.templates[0]);
  assert.ok(inviteDetails(decoded).includes(invitePhrase(decoded)));
  assert.ok(event.templates.every(id=>INVITE_TEMPLATES.some(t=>t.id===id)));
 }
 assert.throws(()=>normalizeInvite({...DEMO_INVITE,event:'custom',title:''}),/nombre del evento/);
});
test('los enlaces de cumpleaños de la versión anterior siguen funcionando',()=>{
 const {event,title,...old}=DEMO_INVITE;
 const token=Buffer.from(JSON.stringify(old)).toString('base64url');
 const decoded=decodeInvitation('#i='+token);
 assert.equal(decoded.event,'birthday');assert.equal(decoded.age,'25');assert.equal(decoded.name,old.name);
 assert.match(invitePhrase(decoded),/al cumpleaños de/);
});

test('el calendario local mantiene fecha y hora y escapa valores de forma segura',()=>{
 const d={...DEMO_INVITE,name:'Ana, José; equipo',address:'Calle Ñandú 8, Santiago',message:'Hola\nBEGIN:VEVENT\n'+('🎈'.repeat(50))};
 const ics=inviteCalendar(d,new Date('2026-12-29T12:30:00Z'));
 assert.ok(ics.includes('DTSTART:20270123T180000\r\n'));
 assert.ok(ics.includes('DTSTAMP:20261229T123000Z'));
 assert.equal(ics.split('\r\n').filter(l=>l==='BEGIN:VEVENT').length,1);
 assert.ok(ics.includes('SUMMARY:Cumpleaños · Ana\\, José\\; equipo'));
 assert.ok(ics.includes('LOCATION:Calle Ñandú 8\\, Santiago'));
 assert.ok(ics.includes('Hola\\nBEGIN:VEVENT\\n'));
 for(const l of ics.split('\r\n'))assert.ok(Buffer.byteLength(l)<=75);
 assert.equal(ics.split('\r\n').find(l=>l.startsWith('UID:')),inviteCalendar(d).split('\r\n').find(l=>l.startsWith('UID:')));
});
test('QR de invitación genera una matriz escaneable con el enlace completo',async()=>{
 const {encodeQR,qrGeometry}=await import('../arcade/qr-tool.mjs');
 const link=inviteLink({...DEMO_INVITE,reveal:'gift',template:'deco'},'https://example.com/GameQuiz/');
 const qr=encodeQR(link);assert.ok(qr.size>21);assert.equal(qrGeometry(qr).border,4);
 assert.equal(decodeInvitation(new URL(link).hash).reveal,'gift');
});
