import {bachCheck,bachNormalize,bachVocabularySize} from './bach-modern.mjs'
import {esc,toast} from './ui.mjs'
import {Audio} from './audio.mjs'
const icons=['👤','🌎','🍓','🎨','🐾','📺'],labels={known:'✓ Encontrada',unknown:'? No encontrada',invalid:'✕ Revisa la letra',empty:'— Sin respuesta'}
const name=(s,id)=>s.players.find(p=>p.id===id)?.name||'Jugador'
export function createModernBachView(root,initial,{send,onExit,now}){
 let s=initial,phase='',round='',draft=null,revision=0,dirty=false,busy=false,pending=null,debounce,timer,disposed=false,category=0,reviewKey='',scoreKey='',draftKey='',composing=false,lastStop=null,lastSendAt=0,retries=0
 const $=q=>root.querySelector(q),call=a=>send({type:'bach',roundId:s.bach.roundId,...a})
 const remaining=()=>Math.max(0,Math.ceil(((s.phase==='bach-review'?s.bach.reviewDeadline:s.deadline)-(s.pause?.at??now()))/1000))
 const cache=()=>{if(!draft||!draftKey)return;try{if(!dirty&&!busy){sessionStorage.removeItem(draftKey);return}sessionStorage.setItem(draftKey,JSON.stringify({values:draft.values,noSe:draft.noSe,revision,dirty:dirty||busy}))}catch{}}
 const clearCache=()=>{try{if(draftKey)sessionStorage.removeItem(draftKey)}catch{}draftKey='';draft=null}
 const getCache=()=>{try{return JSON.parse(sessionStorage.getItem(draftKey)||'null')}catch{return null}}
 const grade=()=>draft.values.map((v,i)=>draft.noSe[i]?{status:'empty',reason:'No sé.'}:bachCheck(i,v,s.bach.letter))
 function renderHead(title,subtitle){
  return `<header class="bs-top"><button class="back" data-bs="exit">← Salir</button><b>STOP · ${s.index+1}/${s.total}</b><button class="back" data-bs="pause" ${s.code==='SOLO'||!['bach-writing','bach-review'].includes(s.phase)?'hidden':''}>Ⅱ Pausa</button></header><section class="bs-hero"><div class="bs-orb" aria-label="Letra ${esc(s.bach.letter||'oculta')}">${esc(s.bach.letter||'?')}</div><div class="bs-title"><small>BACHILLERATO STOP</small><h1>${esc(title)}</h1><p id="bs-subtitle">${esc(subtitle)}</p></div>${['bach-writing','bach-review'].includes(s.phase)?'<div class="bs-time" id="bs-time" aria-live="off">—</div>':''}</section>`
 }
 function controls(){
  if(disposed||phase!=='bach-writing'||!draft||!$('#bs-stop'))return
  const checks=grade(),found=checks.filter(c=>c.status==='known').length,filled=draft.values.filter((v,i)=>!draft.noSe[i]&&v.trim()).length,submitted=!!s.bach.mine?.submitted,locked=submitted||!!s.pause||remaining()<=0
  $('#bs-checked').textContent=found+'/6 reconocidas';$('#bs-filled').textContent=filled+'/6 respondidas'
  $('#bs-stop').disabled=locked||(pending!==null&&pending!=='draft')||found!==6||!!s.bach.stopBy
  $('#bs-submit').disabled=locked||(pending!==null&&pending!=='draft')
  $('#bs-submit').textContent=submitted?'✓ Entregaste':'Entregar respuestas'
  for(let i=0;i<6;i++){
   const field=$('[data-bs-field="'+i+'"]'),input=$('[data-bs-input="'+i+'"]'),none=$('[data-bs-none="'+i+'"]'),hint=$('[data-bs-check="'+i+'"]')
   const c=checks[i],skip=draft.noSe[i]
   field.dataset.status=skip?'skip':c.status;input.disabled=locked||skip;none.disabled=locked
   none.setAttribute('aria-pressed',String(skip));none.textContent=skip?'↶ Responder':'No sé'
   hint.textContent=skip?'Omitida':labels[c.status]||'—';hint.title=c.reason||'';hint.setAttribute('aria-label',c.reason||hint.textContent)
  }
  $('#bs-subtitle').textContent=submitted?'Tus respuestas están entregadas. Espera a los demás.':s.bach.stopBy?'STOP de '+name(s,s.bach.stopBy)+' · últimos segundos':'Responde con '+s.bach.letter+'; tus respuestas son privadas.'
  const pkey=JSON.stringify(s.bach.progress)
  if($('#bs-players').dataset.key!==pkey){$('#bs-players').dataset.key=pkey;$('#bs-players').innerHTML=s.bach.progress.map(p=>`<span><b>${esc(name(s,p.id))}${p.id===s.me?' · tú':''}</b><small>${p.submitted?'✓ Entregó':p.count+'/6'} </small></span>`).join('')}
  $('#bs-progress').style.width=found/6*100+'%'
 }
 function schedule(){
  dirty=true;retries=0;cache();controls();$('#bs-saved').textContent='Guardando…';clearTimeout(debounce)
  if(remaining()<2)flush('draft');else debounce=setTimeout(()=>flush('draft'),220)
 }
 async function flush(kind='draft'){
  clearTimeout(debounce)
  if(disposed||phase!=='bach-writing'||!draft||s.bach.mine?.submitted||s.pause||remaining()<=0)return
  if(busy){if(kind!=='draft'||pending===null)pending=kind;controls();return}
  if(kind==='draft'&&remaining()>1&&Date.now()-lastSendAt<450){debounce=setTimeout(()=>flush('draft'),450-(Date.now()-lastSendAt));return}
  if(kind==='draft'&&!dirty)return
  const rev=++revision,payload={kind,values:draft.values.slice(),noSe:draft.noSe.slice(),revision:rev}
  dirty=false;busy=true;lastSendAt=Date.now();cache();controls()
  try{
   await call(payload);retries=0;if(!disposed&&phase==='bach-writing'&&$('#bs-saved'))$('#bs-saved').textContent=dirty?'Guardando…':'✓ Respuestas guardadas'
   if(kind==='submit')Audio.sfx('bach-submit')
  }catch(e){
   if(!disposed&&phase==='bach-writing'&&$('#bs-saved')){$('#bs-saved').textContent='Sin confirmar: '+e.message;dirty=true;retries++;cache();if(kind!=='draft')toast(e.message)}
  }finally{
   busy=false;if(!disposed&&phase==='bach-writing'){const type=pending;pending=null;cache();controls();if(type&&type!=='draft')flush(type);else if(dirty&&remaining()>1&&!s.pause&&retries<3)debounce=setTimeout(()=>flush('draft'),retries?600*retries:220)}
  }
 }
 function ready(){
  const b=s.bach,host=s.me===s.hostId
  root.innerHTML=`<div class="game-shell bach-shell bs-v2 bs-ready">${renderHead('Una letra, seis retos','Prepárate con calma. El reloj no empieza hasta sortear.')}`
    +`<section class="bs-panel"><div class="bs-kicker">EL DESAFÍO DE HOY</div><div class="bs-categories">${b.categories.map((c,i)=>`<article><span>${icons[i]}</span><div><b>${esc(c)}</b><small>${(b.vocabulary?.[i]||bachVocabularySize()[i]).toLocaleString('es-CL')} términos</small></div></article>`).join('')}</div><div class="bs-overview"><span>⏱ ${b.settings.bachSeconds} s</span><span>⚡ STOP + ${b.settings.bachGrace} s máx.</span><span>✓ ${b.settings.bachReview==='auto'?'Solo diccionario':'Diccionario + revisión'}</span></div><p class="bs-tip">Escribe seis respuestas con la letra. 100 puntos por válida, 50 si se repite, +10 si alguien no responde. Las respuestas no encontradas no suman sin validación.</p>${host?'<button class="bs-primary" data-bs="draw">Sortear letra →</button>':'<p class="bs-wait">Esperando al anfitrión…</p>'}</section></div>`
 }
 function writing(){
  const b=s.bach;draft=structuredClone(b.mine||{values:Array(6).fill(''),noSe:Array(6).fill(false),revision:0});revision=draft.revision||0
  draftKey='gq-bach-draft-v2:'+s.matchId+':'+s.me+':'+b.roundId;const saved=getCache()
  if(saved?.dirty===true&&Array.isArray(saved.values)&&saved.values.length===6&&Array.isArray(saved.noSe)&&saved.noSe.length===6&&saved.revision>=revision&&!b.mine?.submitted){draft.values=saved.values;draft.noSe=saved.noSe;revision=saved.revision;dirty=true}
  else dirty=false
  retries=0;lastSendAt=0
  root.innerHTML=`<div class="game-shell bach-shell bs-v2 bs-writing">${renderHead('¡A escribir!','Completa las seis categorías.')}`
  +`<div class="bs-round-progress"><span id="bs-filled"></span><strong id="bs-checked"></strong><div class="bs-progress"><i id="bs-progress"></i></div></div><div class="bs-fields">${b.categories.map((c,i)=>`<div class="bs-field" data-bs-field="${i}"><label for="bs-input-${i}"><b>${icons[i]}</b> ${esc(c)}</label><div class="bs-input-row"><input id="bs-input-${i}" data-bs-input="${i}" value="${esc(draft.values[i])}" placeholder="${esc(b.letter)}…" maxlength="60" enterkeyhint="${i<5?'next':'done'}" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false"><button class="bs-none" data-bs-none="${i}" type="button">No sé</button></div><small class="bs-check" data-bs-check="${i}"></small></div>`).join('')}</div><div class="bs-stopbar"><small id="bs-saved">✓ Respuestas guardadas</small><div><button class="bs-secondary" id="bs-submit" data-bs="submit">Entregar respuestas</button><button class="bs-stop" id="bs-stop" data-bs="stop">STOP</button></div><span>STOP requiere seis respuestas reconocidas; puedes entregar incompletas.</span></div><details class="bs-panel"><summary>Progreso del grupo</summary><div class="bs-players" id="bs-players"></div></details></div>`
  for(const input of root.querySelectorAll('[data-bs-input]')){
   input.addEventListener('compositionstart',()=>{composing=true})
   input.addEventListener('compositionend',()=>{composing=false;draft.values[+input.dataset.bsInput]=input.value;schedule()})
   input.addEventListener('input',()=>{draft.values[+input.dataset.bsInput]=input.value;if(!composing)schedule()})
   input.addEventListener('blur',()=>{if(dirty&&!composing)flush('draft')})
   input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();flush('draft');const next=[...root.querySelectorAll('[data-bs-input]')].find(el=>!el.disabled&&+el.dataset.bsInput>+input.dataset.bsInput);next?next.focus():input.blur()}})
  }
  if(dirty)debounce=setTimeout(()=>flush('draft'),100);controls()
 }
 function review(){
  const b=s.bach,check=b.reviews,key=JSON.stringify([category,check,b.reviewed,s.hostId,!!s.pause])
  if(key===reviewKey&&$('#bs-review'))return;reviewKey=key
  const unknown=b.categories.map((_,i)=>Object.values(check).filter(r=>r[i]?.status==='unknown').length)
  if(!$('#bs-review')&&unknown[category]===0){const first=unknown.findIndex(n=>n>0);if(first>=0)category=first}
  root.innerHTML=`<div class="game-shell bach-shell bs-v2 bs-review">${renderHead('Revisemos las dudas','Lo reconocido ya es válido. Solo vota lo que falta en el diccionario.')}`
   +`<section class="bs-panel" id="bs-review"><nav class="bs-tabs" aria-label="Categorías">${b.categories.map((c,i)=>`<button data-bs-cat="${i}" aria-pressed="${i===category}" class="${i===category?'active':''}">${icons[i]} ${esc(c)} ${unknown[i]?'<b>'+unknown[i]+'</b>':''}</button>`).join('')}</nav><h2>${esc(b.categories[category])}</h2><div class="bs-reviewrows">${s.players.map(p=>{const d=b.drafts[p.id],c=check[p.id]?.[category];if(!d||!c)return '';const value=d.noSe[category]?'No sé':d.values[category]||'Sin respuesta',own=p.id===s.me;return `<article class="bs-reviewrow" data-status="${c.status}"><div><b>${esc(p.name)}${own?' · tú':''}</b><strong>${esc(value)}</strong><small>${esc(labels[c.status])} · ${esc(c.reason)}</small></div>${c.status==='unknown'?'<div class="bs-votes"><span>'+c.yes+' sí · '+c.no+' no · necesita '+c.needed+' sí</span>'+(!own&&b.canReview?'<div><button data-bs-vote="'+esc(p.id)+'" data-value="true" aria-pressed="'+(c.mineVote===true)+'" '+(s.pause?'disabled':'')+'>✓ Válida</button><button data-bs-vote="'+esc(p.id)+'" data-value="false" aria-pressed="'+(c.mineVote===false)+'" '+(s.pause?'disabled':'')+'>✕ No válida</button></div>':'')+'</div>':''}</article>`}).join('')}</div><p class="bs-tip">Una respuesta desconocida necesita mayoría afirmativa de los demás. Abstenerse no se cuenta como aprobación. La revisión termina en ${b.settings.bachReviewSeconds} s como máximo.</p><div class="bs-actionrow"><button class="bs-primary" data-bs="reviewed" ${b.reviewed.includes(s.me)||!b.canReview?'disabled':''}>${b.reviewed.includes(s.me)?'✓ Revisaste':'Terminar revisión'}</button>${s.me===s.hostId?'<button class="bs-secondary" data-bs="finish">Calcular puntos</button>':''}</div><small>${b.reviewed.length}/${s.players.length} revisiones cerradas</small></section></div>`
  clock()
 }
 function scores(){
  const b=s.bach,rows=b.scoreRows||[],mine=rows.find(r=>r.id===s.me),key=JSON.stringify([rows,s.players.map(p=>[p.id,p.score]),s.hostId])
  if(key===scoreKey&&$('#bs-scores'))return;scoreKey=key
  root.innerHTML=`<div class="game-shell bach-shell bs-v2 bs-score">${renderHead('Cada palabra cuenta','Corrección automática de las seis categorías y revisión si corresponde.')}`
   +`<section class="bs-panel" id="bs-scores"><div class="bs-your-score"><small>TUS PUNTOS EN ESTA RONDA</small><strong>${mine?.total||0}</strong><span>${mine?.cells.filter(c=>c.accepted).length||0}/6 válidas</span></div><div class="bs-answers">${(mine?.cells||[]).map((c,i)=>`<article data-status="${c.accepted?'known':c.status}"><div><small>${icons[i]} ${esc(b.categories[i])}</small><strong>${esc(c.noSe?'No sé':c.value||'Sin respuesta')}</strong><span>${esc(c.reason)}${c.duplicates>1?' · Repetida':''}${c.bonus?' · +10 bono':''}</span>${!c.accepted&&b.examples?.[i]?.length?'<small class="bs-example">Ejemplos: '+esc(b.examples[i].join(' · '))+'</small>':''}</div><b>+${c.points}</b></article>`).join('')}</div></section><section class="bs-panel"><h2>Marcador de la mesa</h2><div class="bs-scorelist">${[...rows].sort((a,c)=>c.total-a.total).map(r=>`<div><b>${esc(r.name)}</b><span>Ronda +${r.total}</span><strong>${s.players.find(p=>p.id===r.id)?.score||0} pts</strong></div>`).join('')}</div>${s.me===s.hostId?'<button class="bs-primary" data-bs="next">'+(s.index+1===s.total?'Ver resultado final':'Siguiente letra')+' →</button>':'<p class="bs-wait">Esperando al anfitrión…</p>'}</section></div>`
 }
 function clock(){
  if(disposed)return;const el=$('#bs-time');if(el){const left=remaining();el.textContent=left+' s';el.classList.toggle('urgent',left<=10);if(phase==='bach-writing')controls()}
  const pauseBtn=$('[data-bs="pause"]');if(pauseBtn)pauseBtn.disabled=!s.canPause
 }
 function update(next){
  if(disposed)return;s=next;const b=s.bach;if(!b)return
  const previousPhase=phase,changed=phase!==s.phase||round!==b.roundId,hostChange=!changed&&s.phase==='bach-ready'&&!!$('[data-bs="draw"]')!==(s.me===s.hostId)
  if(changed){if(phase==='bach-writing'&&s.phase!=='bach-writing')clearCache();clearTimeout(debounce);pending=null;phase=s.phase;round=b.roundId;reviewKey='';scoreKey='';category=0;if(phase==='bach-ready'){lastStop=null;ready()}else if(phase==='bach-writing'){if(previousPhase==='bach-ready')Audio.sfx('bach-draw');writing()}else if(phase==='bach-review')review();else if(phase==='bach-score'){if(previousPhase==='bach-writing'||previousPhase==='bach-review')Audio.sfx('bach-result');scores()}}
  else if(hostChange)ready()
  else if(phase==='bach-writing'&&draft){if(b.mine?.revision>revision&&!dirty&&!busy){draft=structuredClone(b.mine);revision=draft.revision;for(const el of root.querySelectorAll('[data-bs-input]'))if(el!==document.activeElement)el.value=draft.values[+el.dataset.bsInput]}controls()}
  else if(phase==='bach-review')review();else if(phase==='bach-score')scores()
  if(b.stopBy&&b.stopBy!==lastStop&&phase==='bach-writing'){lastStop=b.stopBy;Audio.sfx('bach-stop')}
  clock()
 }
 async function fire(a,button){
  if(button?.disabled)return;if(button)button.disabled=true
  try{await call(a)}catch(e){toast(e.message)}finally{if(button?.isConnected)button.disabled=false}
 }
 function click(e){
  const btn=e.target.closest('button');if(disposed||!btn||btn.disabled)return
  if(btn.dataset.bsNone!==undefined){const i=+btn.dataset.bsNone;draft.noSe[i]=!draft.noSe[i];schedule();flush('draft');return}
  if(btn.dataset.bsCat!==undefined){category=+btn.dataset.bsCat;reviewKey='';review();return}
  if(btn.dataset.bsVote!==undefined){fire({kind:'vote',player:btn.dataset.bsVote,column:category,valid:btn.dataset.value==='true'},btn);return}
  const action=btn.dataset.bs
  if(action==='exit')onExit()
  else if(action==='pause')send({type:'pause'}).catch(e=>toast(e.message))
  else if(action==='draw')fire({kind:'draw'},btn)
  else if(action==='stop'||action==='submit')flush(action)
  else if(action==='reviewed'||action==='finish')fire({kind:action},btn)
  else if(action==='next'){btn.disabled=true;send({type:'next'}).catch(e=>{toast(e.message);btn.disabled=false})}
 }
 root.addEventListener('click',click);timer=setInterval(clock,220);update(initial)
 return {update,destroy(){disposed=true;clearTimeout(debounce);clearInterval(timer);root.removeEventListener('click',click);cache()}}
}
