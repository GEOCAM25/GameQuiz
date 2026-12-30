// The password never leaves the device. This first KDF uses the public,
// account-specific salt; the server applies its own independent salted KDF.
// Keep these domain/iteration constants in sync with the authentication API.
export const PASSWORD_PROOF_VERSION=1;
export const PASSWORD_PROOF_ITERATIONS=600000;
const DOMAIN='GameQuiz password proof v1\0';
const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
const validSalt=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
export const passwordError=(code,message,status=400)=>Object.assign(new Error(message),{code,status});
const fold=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const common=['password','contrasena','contraseña','passwordpassword','contrasenacontrasena','123456789012345','qwertyuiopasdfgh','qwerty','asdfghjkl','abcdef','abcdefghijklmnop','123456789','0123456789','iloveyou','tequiero','gamequiz','letmein','admin','administrador','bienvenido','password123','contrasena123'];
function repeated(value){const points=Array.from(value);for(let n=1;n<=4&&n<=points.length/2;n++)if(points.every((c,i)=>c===points[i%n]))return true;return false}
function obviousPassword(password,name){
 const compact=fold(password),user=fold(String(name||''));
 if(!compact||repeated(compact))return true;
 const base=compact.replace(/\d+$/,'');
 if(user.length>=2&&(compact===user||base===user||base===user+user||compact===user+user+user))return true;
 for(const entry of common){const word=fold(entry);if(compact===word||base===word||base===word+word||base===word+word+word)return true}
 // Numeric-only or simple sequential-key runs are easy to guess.
 if(/^\d+$/.test(compact))return true;
 return false;
}
export function validatePassword(password,{name='',newPassword=false}={}){
 if(typeof password!=='string')throw passwordError('PASSWORD_LENGTH','Usa una contraseña de 15 a 128 caracteres.');
 const normalized=password.normalize('NFC'),count=Array.from(normalized).length;
 if(count<15||count>128)throw passwordError('PASSWORD_LENGTH','Usa una contraseña de 15 a 128 caracteres.');
 if(newPassword&&obviousPassword(normalized,name))throw passwordError('PASSWORD_WEAK','Elige una frase menos predecible. No uses tu nombre, solo números, patrones repetidos ni contraseñas comunes.');
 return normalized;
}
function getCrypto(webCrypto=globalThis.crypto){
 if(!webCrypto?.subtle||typeof webCrypto?.getRandomValues!=='function')throw passwordError('PASSWORD_UNAVAILABLE','Este navegador no puede proteger la contraseña. Actualízalo y abre GameQuiz mediante HTTPS.',503);
 return webCrypto;
}
export function makeClientSalt(webCrypto=globalThis.crypto){return hex(getCrypto(webCrypto).getRandomValues(new Uint8Array(32)))}
export function checkPasswordChallenge(data){
 if(data?.proofVersion!==PASSWORD_PROOF_VERSION||!validSalt(data?.clientSalt))throw passwordError('PASSWORD_UNAVAILABLE','No se pudo verificar el método de contraseña. Actualiza la app y vuelve a intentarlo.',503);
 return data.clientSalt;
}
export async function derivePasswordProof(password,clientSalt,{name='',newPassword=false,webCrypto=globalThis.crypto}={}){
 const cr=getCrypto(webCrypto),normalized=validatePassword(password,{name,newPassword});
 if(!validSalt(clientSalt))throw passwordError('PASSWORD_UNAVAILABLE','No se pudo verificar el método de contraseña. Actualiza la app y vuelve a intentarlo.',503);
 const encoder=new TextEncoder(),bytes=encoder.encode(normalized),domain=encoder.encode(DOMAIN),salt=new Uint8Array(domain.length+32);
 salt.set(domain);salt.set(Uint8Array.from(clientSalt.match(/../g),x=>parseInt(x,16)),domain.length);
 try{
  const key=await cr.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveBits']);
  bytes.fill(0);
  const proof=new Uint8Array(await cr.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:PASSWORD_PROOF_ITERATIONS},key,256));
  try{return hex(proof)}finally{proof.fill(0)}
 }catch{throw passwordError('PASSWORD_UNAVAILABLE','No se pudo proteger la contraseña en este navegador. Vuelve a intentarlo.',503)}
 finally{bytes.fill(0);salt.fill(0)}
}
