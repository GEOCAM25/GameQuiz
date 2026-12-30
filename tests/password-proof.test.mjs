import test from 'node:test';
import assert from 'node:assert/strict';
import {pbkdf2Sync} from 'node:crypto';
import {validatePassword,derivePasswordProof,makeClientSalt,checkPasswordChallenge,PASSWORD_PROOF_ITERATIONS} from '../arcade/password-proof.mjs';
test('validate new passwords by Unicode codepoint and reject predictable values',()=>{
 assert.throws(()=>validatePassword('123456789012345',{newPassword:true}),e=>e.code==='PASSWORD_WEAK');
 assert.throws(()=>validatePassword('RicardoSoto123456',{name:'Ricardo Soto',newPassword:true}),e=>e.code==='PASSWORD_WEAK');
 assert.throws(()=>validatePassword('passwordpassword123456',{newPassword:true}),e=>e.code==='PASSWORD_WEAK');
 assert.throws(()=>validatePassword('a'.repeat(15),{newPassword:true}),e=>e.code==='PASSWORD_WEAK');
 assert.throws(()=>validatePassword('😀'.repeat(14)),e=>e.code==='PASSWORD_LENGTH');
 assert.equal(validatePassword('😀'.repeat(15)),'😀'.repeat(15));
 assert.throws(()=>validatePassword('😀'.repeat(129)),e=>e.code==='PASSWORD_LENGTH');
 assert.equal(validatePassword('cafe\u0301 muy largo para casa'),'café muy largo para casa');
 assert.equal(validatePassword('hay un gato sobre la mesa',{newPassword:true}),'hay un gato sobre la mesa');
});
test('PBKDF2 client proof matches independent Node implementation with precise domain and NFC',async()=>{
 const password='cafe\u0301 muy largo para casa',clientSalt='0123456789abcdef'.repeat(4);
 const expected=pbkdf2Sync(Buffer.from(password.normalize('NFC')),Buffer.concat([Buffer.from('GameQuiz password proof v1\0'),Buffer.from(clientSalt,'hex')]),PASSWORD_PROOF_ITERATIONS,32,'sha256').toString('hex');
 assert.equal(PASSWORD_PROOF_ITERATIONS,600000);
 assert.equal(await derivePasswordProof(password,clientSalt),expected);
 assert.notEqual(await derivePasswordProof(password,'f'.repeat(64)),expected);
});
test('challenge and secure context checks fail closed',async()=>{
 assert.throws(()=>checkPasswordChallenge({clientSalt:'1'.repeat(64),proofVersion:2}),e=>e.code==='PASSWORD_UNAVAILABLE');
 assert.equal(checkPasswordChallenge({clientSalt:'1'.repeat(64),proofVersion:1}),'1'.repeat(64));
 await assert.rejects(derivePasswordProof('a long safe phrase','wrong'),e=>e.code==='PASSWORD_UNAVAILABLE');
 await assert.rejects(derivePasswordProof('a long safe phrase','1'.repeat(64),{webCrypto:{}}),e=>e.code==='PASSWORD_UNAVAILABLE');
 const salt=makeClientSalt();assert.match(salt,/^[a-f0-9]{64}$/);assert.notEqual(salt,makeClientSalt());
});
