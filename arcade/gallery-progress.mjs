import {GALLERY_RULES} from './gallery-rules.mjs'
export const galleryNameKey=name=>String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase('es-CL')
export function galleryLocalOwner(players,profileName){
 const key=galleryNameKey(profileName);if(!key||key==='jugador')return null;const matches=(Array.isArray(players)?players:[]).filter(p=>galleryNameKey(p.name)===key);return matches.length===1?matches[0]:null
}
export function normalizeGalleryStats(v){
 if(!v||v.rules!==GALLERY_RULES||v.completed!==true||!Number.isInteger(v.model)||v.model<0||v.model>=18||!Number.isInteger(v.artists)||v.artists<2||v.artists>30||!Number.isInteger(v.ballots)||v.ballots<2||v.ballots>v.artists||!Number.isInteger(v.count)||v.count<1||v.count>=v.artists||v.count>v.ballots||!Number.isInteger(v.sum)||v.sum<v.count||v.sum>v.count*5||!Number.isInteger(v.strokes)||v.strokes<1||v.strokes>220||typeof v.voted!=='boolean'||![true,false,null].includes(v.win)||v.points!==Math.round(v.sum*200/v.count))return null;
 return {rules:GALLERY_RULES,model:v.model,artists:v.artists,ballots:v.ballots,count:v.count,sum:v.sum,strokes:v.strokes,voted:v.voted,win:v.win,points:v.points,completed:true}
}
export function galleryStatsOf(state){
 const g=state?.gallery;if(g?.rules!==GALLERY_RULES||state.phase!=='results'||g.outcome!=='voted'||!g.submitted)return null;
 const my=g.rank?.find(r=>r.id===state.me);if(!my)return null;
 const winners=Array.isArray(g.winners)?g.winners:[],win=winners.includes(state.me)?winners.length===1?true:null:false;
 return normalizeGalleryStats({rules:GALLERY_RULES,model:g.model,artists:g.artists,ballots:g.ballots,count:my.count,sum:my.sum,strokes:my.strokes,voted:g.voted,win,points:Math.round(my.mean*200),completed:true})
}
export function galleryProgressDetail(v){const s=normalizeGalleryStats(v);return s?(s.sum/s.count).toFixed(2).replace('.',',')+' / 5 · '+s.count+' '+(s.count===1?'voto':'votos')+' · '+s.strokes+(s.strokes===1?' trazo':' trazos'):''}
export function accumulateGalleryStats(a,row){const s=row?.completed?normalizeGalleryStats(row.galleryStats):null;if(!s)return a;a.galleryWorks=(a.galleryWorks||0)+1;a.galleryStrokes=(a.galleryStrokes||0)+s.strokes;a.galleryBest=Math.max(a.galleryBest||0,Math.round(s.sum*100/s.count));a.galleryVotes=(a.galleryVotes||0)+Number(s.voted);a.galleryModels=[...new Set([...(a.galleryModels||[]),s.model])];a.galleryModelCount=a.galleryModels.length;return a}
export function galleryAchievementMedals(g,pending=false){if(g?.mode!=='galeria')return[];return [{mark:'🎨',name:'Primera galería · 1 concurso',earned:g.galleryWorks>=1},{mark:'🌟',name:'Obra destacada · 4,50 de nota',earned:g.galleryBest>=450},{mark:'🖌️',name:'Pincel paciente · 100 trazos',earned:g.galleryStrokes>=100},{mark:'🖼️',name:'Coleccionista · 6 modelos',earned:g.galleryModelCount>=6},{mark:'🏆',name:'Jurado comprometido · 10 votos',earned:g.galleryVotes>=10}].filter(m=>pending||m.earned)}
