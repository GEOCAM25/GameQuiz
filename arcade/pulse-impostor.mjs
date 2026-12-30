import {quickSpyCase} from './pulse-impostor-core.mjs';
import {esc,storage} from './ui.mjs';
import {Audio} from './audio.mjs';
export function pulseImpostor(root){
 let round=0,points=0,used=[],c,phase='intro',note='',clueOK=false,lastOK=false;
 const portrait=p=>'<img class="spy-portrait" src="arcade/media/spy-'+p.name.toLowerCase()+'.webp" alt=""><span class="spy-avatar" aria-hidden="true">'+p.avatar+'</span>';
 function next(){c=quickSpyCase(round,Math.random,used);used.push(c.word.id);phase=c.role;note='';render();}
 function answer(ok,explanation){lastOK=ok;points+=ok?100:0;note=(ok?'✓ ¡Acertaste! ':'✗ No era esa opción. ')+explanation;Audio.sfx(ok?'correct':'wrong');phase='feedback';render();}
 function render(){
 const title=phase==='intro'?'Agencia Lupa':phase==='end'?'Casos cerrados':phase==='feedback'?'Informe del caso':c.role==='detective'?'¿Quién está fingiendo?':phase==='impostor'?'Disimula tu identidad':'¿Cuál era la palabra?';
 let body='';
 if(phase==='intro')body='<img class="spy-mini-cover" src="arcade/media/impostor.webp" alt="Agencia de misterios"><p>Resuelve cinco casos. A veces conoces la palabra y otras debes deducirla. Los cuatro personajes son CPU.</p><button data-go>Investigar ahora</button>';
 else if(phase==='detective')body='<small>TU PALABRA</small><strong class="spy-mini-word">'+esc(c.word.word)+'</strong><p>Una pista no encaja. Toca al sospechoso.</p><div class="spy-mini-grid">'+c.seats.map((p,i)=>'<button data-answer="'+i+'">'+portrait(p)+'<b>'+p.name+'</b><small>'+esc(p.clue)+'</small></button>').join('')+'</div>';
 else if(phase==='impostor'||phase==='guess')body='<small>🕶️ ERES EL IMPOSTOR · '+esc(c.word.category)+'</small><div class="spy-mini-grid">'+c.seats.slice(0,3).map(p=>'<div>'+portrait(p)+'<b>'+p.name+'</b><small>'+esc(p.clue)+'</small></div>').join('')+'</div><p>'+(phase==='impostor'?'Da una pista distinta que combine con las demás.':'Adivina la palabra de los detectives.')+'</p><div class="spy-mini-options">'+(phase==='impostor'?c.clueOptions:c.wordOptions.map(w=>w.word)).map((x,i)=>'<button data-answer="'+i+'">'+esc(x)+'</button>').join('')+'</div>';
 else if(phase==='feedback')body='<div class="spy-stamp '+(lastOK?'solved':'retry')+'">'+(lastOK?'✓ CASO RESUELTO':'↻ SIGUE INVESTIGANDO')+'</div><strong class="spy-mini-word">'+esc(c.word.word)+'</strong><p>'+esc(note)+'</p><button data-go>Siguiente caso →</button>';
 else body='<strong class="spy-mini-word">'+points+' / 500</strong><p>Récord local: '+Math.max(points,+storage.get('pulse-impostor-best',0)||0)+' puntos</p><button data-go>Otra investigación</button>';
 root.innerHTML='<div class="p-scroll spy-mini" data-phase="'+phase+'"><div class="spy-mini-head"><span>🔎 AGENCIA LUPA</span><b>'+Math.min(round+1,5)+'/5 · '+points+' pts</b></div><div class="spy-case-dots" aria-label="Progreso">'+Array.from({length:5},(_,i)=>'<i class="'+(i<round?'done':i===round?'current':'')+'"></i>').join('')+'</div><h2>'+title+'</h2>'+body+'</div>';
 root.querySelector('[data-go]')?.addEventListener('click',()=>{if(phase==='intro'||phase==='end'){round=points=0;used=[];next()}else if(++round>=5){phase='end';storage.set('pulse-impostor-best',Math.max(points,+storage.get('pulse-impostor-best',0)||0));render()}else next()});
 root.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{const i=+b.dataset.answer;if(phase==='detective')answer(i===c.suspect,c.seats[c.suspect].name+' dijo «'+c.seats[c.suspect].clue+'», que no pertenecía a las pistas del caso.');else if(phase==='impostor'){clueOK=c.clueOptions[i]===c.valid;phase='guess';Audio.sfx('tap');render()}else if(phase==='guess')answer(c.wordOptions[i].id===c.word.id&&clueOK,c.wordOptions[i].id===c.word.id?(clueOK?'La pista y la palabra encajaron.':'La palabra era correcta, pero tu pista no encajó.'):'La palabra correcta era '+c.word.word+'.')});
 }
 render();
}
