// Shared validation and cryptographically uniform permutation. No cards or
// assignment data ever leave the server except the winning single reveal.
export const SANTA_MIN=2
export const SANTA_MAX=48
export const SANTA_PIN_ALPHABET='23456789ABCDEFGHJKLMNPQRSTUVWXYZ' // 32 unambiguous characters
const encoder=new TextEncoder()
export function santaClean(value,max=80){
 if(typeof value!=='string')return ''
 return Array.from(value.normalize('NFC').replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/gu,'').trim().replace(/\s+/gu,' ')).slice(0,max).join('')
}
export function santaNameKey(name){return santaClean(name,48).normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('es-CL')}
export function normalizeSantaDraw(input){
 if(!input||typeof input!=='object'||!Array.isArray(input.names))throw Error('Añade los nombres de los participantes.')
 const names=input.names.map(n=>santaClean(n,48)).filter(Boolean)
 if(names.length<SANTA_MIN||names.length>SANTA_MAX)throw Error('Participan entre '+SANTA_MIN+' y '+SANTA_MAX+' personas.')
 if(names.length!==new Set(names.map(santaNameKey)).size)throw Error('Hay nombres repetidos. Añade un apellido o apodo para distinguirlos.')
 const title=santaClean(input.title,80)||'Amigo secreto'
 const date=typeof input.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(input.date)&&Number.isFinite(Date.parse(input.date))&&new Date(Date.parse(input.date)).toISOString().slice(0,10)===input.date?input.date:''
 return {names,title,date,budget:santaClean(input.budget,70),note:santaClean(input.note,250)}
}
export function santaRandomInt(limit,rng=crypto){
 if(!Number.isInteger(limit)||limit<1||limit>0x100000000)throw RangeError('Límite fuera de rango.')
 const buf=new Uint32Array(1),max=0x100000000-(0x100000000%limit)
 do{rng.getRandomValues(buf)}while(buf[0]>=max)
 return buf[0]%limit
}
export function santaDerangement(length,rng=crypto){
 if(!Number.isInteger(length)||length<SANTA_MIN||length>SANTA_MAX)throw RangeError('Número de participantes no admitido.')
 // Rejection sampling from uniform permutations: every permitted permutation
 // has exactly equal probability, unlike a random cyclic shift.
 for(;;){
  const perm=Array.from({length},(_,i)=>i)
  for(let i=length-1;i>0;i--){const j=santaRandomInt(i+1,rng);[perm[i],perm[j]]=[perm[j],perm[i]]}
  if(perm.every((recipient,i)=>recipient!==i))return perm
 }
}
export function santaRandomHex(bytes,rng=crypto){return Array.from(rng.getRandomValues(new Uint8Array(bytes)),n=>n.toString(16).padStart(2,'0')).join('')}
export function santaNewPin(rng=crypto){return Array.from({length:8},()=>SANTA_PIN_ALPHABET[santaRandomInt(SANTA_PIN_ALPHABET.length,rng)]).join('')}
export function santaNormalizePin(value){return typeof value==='string'?value.toUpperCase().replace(/[\s-]/g,''):''}
export function santaPinValid(pin){return pin.length===8&&Array.from(pin).every(c=>SANTA_PIN_ALPHABET.includes(c))}
export async function santaPinDigest(groupId,personId,pin){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode('amigo-secreto-v1\0'+groupId+'\0'+personId+'\0'+pin))),n=>n.toString(16).padStart(2,'0')).join('')
}
export function santaEqual(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0}
export function santaFormatPin(pin){return pin.slice(0,4)+'-'+pin.slice(4)}
