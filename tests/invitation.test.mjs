import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {INVITE_TEMPLATES,REVEALS,DEMO_INVITE,normalizeInvite,inviteLink,decodeInvitation,inviteDate,inviteDetails} from '../arcade/invite-card.mjs';

test('las ocho plantillas y las cuatro experiencias funcionan con enlaces autocontenidos',()=>{
 assert.equal(INVITE_TEMPLATES.length,8);assert.equal(REVEALS.length,4);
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
