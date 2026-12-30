import {esc} from './ui.mjs';
import {balanceResult,sumMasses} from './balance-modern.mjs';
const n=v=>Number.isFinite(v)?v:0;
function weightsSVG(weights,side,unknown=false){
 const masses=[...weights.map(x=>({value:x,unknown:false})),...(unknown?[{value:null,unknown:true}]:[])],cx=side==='left'?62:298,w=Math.min(34,100/Math.max(1,masses.length)),gap=3.8,total=masses.length*(w+gap)-gap;
 return masses.map((m,i)=>{const x=cx-total/2+i*(w+gap),h=m.unknown?32:Math.min(39,23+Math.sqrt(Math.max(1,m.value))*1.7),y=125-h;
 return `<g class="balance-weight ${m.unknown?'unknown-weight':side+'-weight'}"><rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="6"/><path d="M${(x+4).toFixed(2)} ${(y+8).toFixed(2)}H${(x+w-4).toFixed(2)}" class="weight-highlight"/><text x="${(x+w/2).toFixed(2)}" y="${(y+h/2+4).toFixed(2)}">${m.unknown?'?':esc(m.value)}</text></g>`
 }).join('')
}
function panSVG(side,masses,unknown,drop){
 const cx=side==='left'?62:298;
 return `<g class="balance-pan balance-pan-${side}" style="--pan-shift:${drop.toFixed(2)}px"><path class="balance-chain" d="M${cx} 61L${cx-52} 123M${cx} 61L${cx+52} 123"/><circle cx="${cx}" cy="62" r="4.1" class="balance-joint"/>${weightsSVG(masses,side,unknown)}<path class="pan-top" d="M${cx-58} 125H${cx+58}Q${cx+44} 139 ${cx} 140Q${cx-44} 139 ${cx-58} 125Z"/><path class="pan-edge" d="M${cx-58} 125H${cx+58}"/></g>`
}
export function balanceStage(q,mine=null,revealing=false){
 const chosen=mine?.value,solved=revealing&&q.balanceChoices?balanceResult(q,Number.isInteger(chosen)?chosen:q.answer):null;
 const timeout=revealing&&!Number.isInteger(chosen),left=q.balanceLeft||[],fixed=q.balanceFixed||[],right=solved?.right||fixed,angle=solved?.angle||0,shift=Math.sin(angle*Math.PI/180)*118,chosenLabel=Number.isInteger(chosen)?q.options[chosen]:null;
 const feedback=solved?(timeout?'Solución equilibrada':solved.delta===0?'Equilibrio perfecto':solved.delta>0?'Sobran '+solved.delta+' u':'Faltan '+(-solved.delta)+' u'):'Coloca la pesa que iguala ambos lados';
 const status=solved?(solved.delta===0?'balanced':solved.delta>0?'heavy':'light'):mine?'waiting':'neutral',theme=['wood','lab','orbit'].includes(q.balanceTheme)?q.balanceTheme:'wood';
 const targetText=revealing||q.balanceDifficulty==='easy'||q.balanceMode==='operations'?sumMasses(left)+' u':left.join(' + ')+' u',fixedText=fixed.length?fixed.join(' + ')+' u':'Sin peso fijo';
 return `<div class="balance-lab" data-balance-theme="${theme}" data-balance-state="${status}"><div class="balance-task"><span aria-hidden="true">${q.balanceMode==='unknown'?'?':q.balanceMode==='operations'?'×':'='}</span><b>${q.balanceMode==='unknown'?'PESO DESCONOCIDO':q.balanceMode==='operations'?'OPERACIÓN':'PESO EQUIVALENTE'}</b></div><div class="balance-machine"><svg viewBox="0 0 360 205" role="img" aria-label="Balanza: izquierdo ${esc(left.join(' más '))} unidades; derecho ${solved?esc(solved.rightTotal)+' unidades':fixed.length?esc(fixed.join(' más '))+' más peso desconocido':'peso desconocido'}">
 <ellipse cx="180" cy="190" rx="140" ry="9" class="balance-shadow"/><rect x="125" y="179" width="110" height="15" rx="8" class="balance-base"/><path d="M180 63L154 179H206Z" class="balance-support"/><path d="M180 82V170" class="balance-support-line"/><g class="balance-beam" style="--beam-angle:${angle.toFixed(2)}deg"><rect x="56" y="55" width="248" height="12" rx="6" class="balance-bar"/><rect x="72" y="57" width="216" height="3" rx="1.5" class="balance-bar-shine"/></g><circle cx="180" cy="61" r="14" class="balance-pivot"/><circle cx="180" cy="61" r="6" class="balance-pin"/>${panSVG('left',left,false,-shift)}${panSVG('right',right,!solved,shift)}</svg></div><div class="balance-readout"><span><small>IZQUIERDA</small><b>${esc(solved?solved.leftTotal+' u':targetText)}</b></span><strong class="balance-sign" aria-hidden="true">${solved?solved.delta===0?'=':solved.delta>0?'&lt;':'&gt;':'?'}</strong><span><small>DERECHA</small><b>${esc(solved?solved.rightTotal+' u':chosenLabel||fixedText)}</b></span></div><p class="balance-cue">${esc(mine&&!revealing?'Elección guardada. Espera al grupo.':feedback)}</p></div>`
}
