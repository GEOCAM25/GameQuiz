import {cleanShareURL,shareDestinations,tryNativeShare} from './share.mjs'
import {esc} from './ui.mjs'
export const CLASSIC_GAMES=[
 ['trivia','btnGoCreate','Súper Trivia','multi-menu'],['impostor','btnImpostor','Incógnito','multi-menu'],
 ['karaoke','btnKaraoke','Karaoke','multi-menu'],['draw','btnDraw','Dibuja y Adivina','multi-menu'],
 ['mojate','btnMojate','¿Quién será?','multi-menu'],['mundo','btnMundo','Mundo Quiz 3D','multi-menu'],
 ['cruci','soloCruci','Cruci-Quiz','solo-menu'],['minis','soloMinis','Mini-juegos sueltos','solo-menu'],['quiz','soloQuizTime','Trivia-Quiz','solo-menu']
];
export function classicGameURL(url,id){if(!CLASSIC_GAMES.some(g=>g[0]===id))throw Error('Juego clásico no válido.');const u=cleanShareURL(url);u.searchParams.set('clasico',id);return u.href;}
function sheet(payload){let d=document.getElementById('classic-share-dialog');if(!d){d=document.createElement('dialog');d.id='classic-share-dialog';document.body.append(d);}
 d.innerHTML=`<h2>Compartir juego</h2><p>${esc(payload.text)}</p><div class="classic-share-grid">${shareDestinations(payload).map(o=>`<a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">${esc(o.name)}</a>`).join('')}</div><input readonly aria-label="Enlace directo" value="${esc(payload.url)}"><button type="button" class="btn big btn-purple" id="classic-copy">Copiar enlace</button><p id="classic-share-status" role="status">También puedes pegar el enlace en Instagram.</p><button type="button" class="btn ghost" id="classic-share-close">Cerrar</button>`;
 d.querySelector('#classic-share-close').onclick=()=>d.close();
 d.querySelector('#classic-copy').onclick=async()=>{try{await navigator.clipboard.writeText(payload.url);d.querySelector('#classic-share-status').textContent='¡Copiado!'}catch{d.querySelector('input').select();d.querySelector('#classic-share-status').textContent='Selecciona y copia el enlace.'}};
 if(!d.open)d.showModal();
}
if(typeof document!=='undefined'){
 for(const [id,control,name] of CLASSIC_GAMES){
  const button=document.getElementById(control);if(!button)continue;
  const row=document.createElement('div');row.className='classic-share-row';button.before(row);row.append(button);
  const share=document.createElement('button');share.className='classic-share-game';share.type='button';share.setAttribute('aria-label','Compartir '+name);share.textContent='↗';row.append(share);
  share.onclick=async()=>{const payload={title:name+' · GameQuiz',text:'¿Jugamos '+name+'? 🎮',url:classicGameURL(location.href,id)};if(await tryNativeShare(payload)==='fallback')sheet(payload)};
 }
 const id=new URL(location.href).searchParams.get('clasico'),game=CLASSIC_GAMES.find(g=>g[0]===id);
 if(game&&document.querySelector('#scr-home.active')&&!new URL(location.href).searchParams.has('sala')){
   // Open the appropriate menu and highlight the exact game without starting audio or a session.
   if(typeof window.show==='function')window.show(game[3]);
   else{document.querySelector('#scr-home').classList.remove('active');document.getElementById('scr-'+game[3])?.classList.add('active');}
   const button=document.getElementById(game[1]);button?.classList.add('classic-share-target');button?.scrollIntoView({block:'center'});
 }
}
