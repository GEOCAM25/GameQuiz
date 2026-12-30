import {SPY_WORDS,spyWords} from './impostor-words.mjs';
const names=['Luna','Max','Nico','Mila'],avatars=['🦊','🐼','🐸','🐱'];
const pick=(a,r)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
function shuffle(a,r){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function quickSpyCase(round,r=Math.random,used=[]){
 const word=pick(SPY_WORDS.filter(w=>!used.includes(w.id)),r)||pick(SPY_WORDS,r),alternatives=spyWords(word.category).filter(w=>w.id!==word.id),suspect=Math.floor(r()*4),role=round%2===0?'detective':'impostor';
 const foreign=pick(alternatives.filter(w=>w.hints.some(h=>!word.hints.includes(h))),r);
 const hints=shuffle(word.hints,r),bad=pick(foreign.hints.filter(h=>!word.hints.includes(h)),r);
 const seats=names.map((name,i)=>({name,avatar:avatars[i],clue:role==='detective'&&i===suspect?bad:role==='impostor'?hints[i%2]:hints[i%3]}));
 const valid=role==='impostor'?hints[2]:pick(word.hints,r),otherHints=[...new Set(alternatives.flatMap(w=>w.hints))].filter(h=>!word.hints.includes(h));
 return {word,role,seats,suspect,clueOptions:shuffle([valid,...shuffle(otherHints,r).slice(0,3)],r),valid,wordOptions:shuffle([word,...shuffle(alternatives,r).slice(0,3)],r)};
}
