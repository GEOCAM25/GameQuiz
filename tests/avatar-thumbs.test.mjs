import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {CHARACTERS,avatarThumbnail,EMOTE_CHOICES,EMOTES} from '../arcade/characters.mjs'
import {AVATAR_EMOTES} from '../arcade/avatar-animation.mjs'
import {createMatch,addPlayer,gameAction} from '../arcade/engine.mjs'
test('40 true rendered avatar thumbnails present and available offline',()=>{
 const sw=readFileSync('sw.js','utf8');for(const c of CHARACTERS){const path=avatarThumbnail({character:c.id});const b=readFileSync(path);assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length>2000);assert.ok(sw.includes(path));}
 assert.equal(new Set(CHARACTERS.map(c=>avatarThumbnail({character:c.id}))).size,40);assert.equal(avatarThumbnail({character:'invalid'}),avatarThumbnail({character:'c0'}));
})
test('all fourteen lobby emotes agree with animation catalog and server allowlist',()=>{
 assert.deepEqual(EMOTES,AVATAR_EMOTES);assert.equal(EMOTE_CHOICES.length,14);
 const r=createMatch({code:'ABCDE'});const p=addPlayer(r,{id:'p',name:'Prueba'},0);
 EMOTES.forEach((kind,i)=>{gameAction(r,p,{type:'emote',kind},10000*(i+1));assert.equal(p.emote.kind,kind)});
 assert.throws(()=>gameAction(r,p,{type:'emote',kind:'inventado'},1e6),/inválido/);
})
