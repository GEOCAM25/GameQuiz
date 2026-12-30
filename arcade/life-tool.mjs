import {esc} from './ui.mjs'
import {sharePayload} from './share.mjs'
import {parseBirth,lifeStats,formatLife,localISO,LIFE_ASSUMPTIONS} from './life-core.mjs'
import {fetchLifeHistory,worldVitalStats,estimateLifeVitals} from './life-data.mjs'
const fmt=formatLife;
const dateLabel=d=>new Intl.DateTimeFormat('es-CL',{dateStyle:'full'}).format(d);
const tile=(emoji,label,key,unit='')=>`<article class="life-stat"><span aria-hidden="true">${emoji}</span><small>${label}</small><strong data-value="${key}">—</strong>${unit?'<em>'+unit+'</em>':''}</article>`;
const legend={history:'Historia',science:'Ciencia y tecnología',culture:'Cultura',politics:'Noticias y política',film:'Cine y TV',sports:'Deportes',news:'Noticias',music:'Música',technology:'Tecnología',other:'Historia'};
function safeLink(url){try{const u=new URL(url);return u.protocol==='https:'?u.href:''}catch{return ''}}
const row=x=>{const link=safeLink(x.url);return `<article class="life-timeline-item"><span class="life-year">${esc(x.year??'')}</span><div><span class="life-tag">${esc(legend[x.category]||x.category||'Efeméride')}${x.lang==='en'?' · EN':''}${x.source?' · '+esc(x.source):''}</span><p>${esc(x.text)}</p>${link?`<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Consultar fuente</a>`:''}</div></article>`};
export function renderLifeTool(root){
 let birth=null,alive=true,seq=0,timer=null,story=null,musicOn=false,historyFilter='Todos',historyLimit=8,birthLimit=10;
 root.innerHTML=`<section class="life-shell">
 <header class="life-hero"><div class="life-constellation" aria-hidden="true"><i></i><i></i><i></i><span>✦</span><b>🌎</b><span>✧</span></div><div><small>UN VIAJE POR EL TIEMPO</small><h2>Tu historia de vida</h2><p>Descubre lo increíble que ha pasado desde el día que llegaste al mundo.</p></div><div class="life-hero-badge">✨ Una fecha, millones de historias</div></header>
 <form class="life-setup" id="life-form"><h3>¿Cuándo naciste?</h3><p>Tu fecha se usa en el dispositivo. Solo consultamos el mes y día para las efemérides.</p><div class="life-fields"><label>Fecha de nacimiento<input type="date" name="birth" min="1900-01-01" max="${localISO(new Date())}" required></label><label>Hora de nacimiento <small>Opcional</small><input type="time" name="time"></label></div><button type="submit" class="btn btn-primary full life-start">✨ Descubrir mi historia</button><button type="button" class="life-example" id="life-example">Probar con 23/10/2001</button><p role="alert" id="life-error" hidden></p></form>
 <div id="life-results" hidden>
 <div class="life-today"><div><small>EL DÍA QUE TODO COMENZÓ</small><h3 id="life-date"></h3><p id="life-time-note"></p></div><button type="button" id="life-music" aria-pressed="false" class="btn btn-outline">♫ Música</button></div>
 <section class="life-age"><div class="life-orbit"><div><span id="life-year">0</span><small>años de historias</small></div></div><div><small>Tu edad, en el calendario</small><h3 id="life-age-detail"></h3><p id="life-birthday"></p></div></section>
 <section class="life-section" aria-label="Tu tiempo de vida"><h3>⏳ Cada instante cuenta</h3><p>Estos números se actualizan automáticamente.</p><div class="life-grid">${tile('🗓️','Meses completos','totalMonths')}${tile('📅','Semanas','weeks')}${tile('☀️','Días','days')}${tile('🕒','Horas','hours')}${tile('⏱️','Minutos','minutes')}${tile('⚡','Segundos','seconds')}</div></section>
 <section class="life-section life-habits"><h3>🌙 Lo que tu cuerpo ha vivido</h3><p>Estimas orientativas suponiendo los mismos promedios cada día desde que naciste. No son mediciones ni recomendaciones de salud.</p><div class="life-grid">${tile('🛌','Horas dormidas','sleepHours','horas')}${tile('🌙','Equivalente de sueño','sleepYears','años')}${tile('🍽️','Comidas','meals','veces')}${tile('🥗','Alimentos consumidos','foodKg','kg aprox.')}${tile('💧','Agua bebida','waterL','litros aprox.')}${tile('🌕','Ciclos lunares transcurridos','moonCycles','aprox.')}</div><details class="life-assumptions"><summary>Ajustar mis promedios</summary><div class="life-fields life-rates"><label>Sueño (horas/día)<input name="sleep" type="number" min="0" max="24" step=".5" value="8"></label><label>Comidas al día<input name="meals" type="number" min="0" max="12" step="1" value="3"></label><label>Alimentos (kg/día)<input name="food" type="number" min="0" max="10" step=".1" value="1.5"></label><label>Agua (L/día)<input name="water" type="number" min="0" max="10" step=".1" value="1.5"></label></div></details></section>
 <section class="life-section life-world"><h3>🌍 El mundo desde que naciste</h3><p id="life-world-note">Calculando estimaciones demográficas…</p><div id="life-world-grid" class="life-grid"></div><div id="life-world-source" class="life-source"></div></section>
 <section class="life-section"><h3>📰 El día de tu nacimiento</h3><div id="life-exact" class="life-timeline" aria-live="polite"><p>Buscando noticias y acontecimientos…</p></div><h4 class="life-subheading">Otros años, este mismo día</h4><div id="life-filters" class="life-filters" aria-label="Categoría histórica"></div><div id="life-other" class="life-timeline"></div><button type="button" class="btn btn-outline" id="life-more" hidden>Ver más acontecimientos</button><h4 class="life-subheading">🎂 Comparten tu cumpleaños</h4><div id="life-births" class="life-timeline"></div><button type="button" class="btn btn-outline" id="life-more-births" hidden>Ver más personas</button><div id="life-history-source" class="life-source"></div><button type="button" id="life-retry" class="btn btn-outline" hidden>Volver a buscar efemérides</button></section>
 <section class="life-section life-end"><h3>¡Tu historia sigue!</h3><p>Descubre las historias de tus amigos, compara días y celebra tus recuerdos.</p><button class="btn btn-primary full" type="button" id="life-share">Compartir mi resumen</button><button class="btn btn-outline full" type="button" id="life-again">Consultar otra fecha</button><small>Compartir incluye tus días, horas y minutos vividos, que permiten inferir tu edad; no incluye el campo de fecha ni las otras preferencias.</small></section></div></section>`;
 const q=s=>root.querySelector(s),form=q('#life-form'),result=q('#life-results'),error=q('#life-error');
 function status(msg){error.textContent=msg;error.hidden=!msg}
 function rates(){return Object.fromEntries(Object.keys(LIFE_ASSUMPTIONS).map(k=>{const input=root.querySelector('[name='+k+']');return [k,input.validity.valid&&input.value!==''?Number(input.value):LIFE_ASSUMPTIONS[k]]}))}
 function refresh(){
  if(!alive||!birth)return;
  const s=lifeStats(birth,Date.now(),rates());if(!s)return;
  q('#life-year').textContent=fmt(s.years);
  q('#life-date').textContent=dateLabel(birth.date);
  q('#life-age-detail').textContent=`${fmt(s.years)} años, ${s.months} meses y ${s.remainingDays} días`;
  q('#life-time-note').textContent=birth.knownTime?'Calculado desde la hora que elegiste.':'Sin hora exacta: se calcula desde las 00:00 locales.';
  q('#life-birthday').textContent=s.untilBirthdayDays===0?'🎉 ¡Hoy es tu cumpleaños!':`🎂 Tu próximo cumpleaños es en ${fmt(s.untilBirthdayDays)} días de calendario.`;
  root.querySelectorAll('[data-value]').forEach(el=>{const k=el.dataset.value;if(s[k]!=null)el.textContent=fmt(s[k],k==='sleepYears'?1:0)});
 }
 function setMusic(on){
  musicOn=on;const audio=window.GameAudio;
  if(audio){if(on){audio.unlock();audio.setScene('life');}else audio.stop();}
  q('#life-music').setAttribute('aria-pressed',String(on));q('#life-music').textContent=on?'♫ Música activa':'♫ Música';
  if(on&&audio&&!audio.enabled)q('#life-music').textContent='♫ Música desactivada en ajustes';
 }
 function showWorld(b){
  let x;
  try{x=estimateLifeVitals({year:b.y,month:b.m,day:b.d},new Date())}catch{}
  const grid=q('#life-world-grid'),note=q('#life-world-note'),source=q('#life-world-source');
  if(!x){note.textContent='No disponemos de una estimación demográfica fiable para todo ese período.';grid.innerHTML='';source.innerHTML='';return}
  const births=x.births??x.totalBirths,deaths=x.deaths??x.totalDeaths;
  if(!Number.isFinite(births)||!Number.isFinite(deaths)){note.textContent='No hay estimación completa para el período seleccionado.';return}
  const boxes=[['👶','Personas que nacieron después de ti',births],['🕯️','Personas que fallecieron desde entonces',deaths],['🌐','Diferencia entre nacimientos y muertes',births-deaths]];
  grid.innerHTML=boxes.map(([e,l,n])=>`<article class="life-stat"><span aria-hidden="true">${e}</span><small>${l}</small><strong>${fmt(Math.round(n))}</strong><em>aprox.</em></article>`).join('');
  note.textContent='Estimaciones mundiales a partir de totales anuales, prorrateadas en los años parciales. No son conteos en tiempo real.';
  const projection=x.projected||x.hasProjection||x.projection;
  const byYear=worldVitalStats(b.y);
  if(byYear?.births!=null&&byYear?.deaths!=null){grid.insertAdjacentHTML('beforeend',`<article class="life-stat"><span>📍</span><small>Nacimientos en el año ${b.y}</small><strong>${fmt(Math.round(byYear.births))}</strong><em>estimación anual mundial</em></article>`)}
  const sourceURL=safeLink(x.source?.url||x.sourceUrl||byYear?.source?.url||byYear?.sourceUrl||'https://population.un.org/wpp/');
  source.innerHTML=`${projection?'Incluye proyecciones demográficas; ':''}Datos: Naciones Unidas, World Population Prospects 2024, procesados por Our World in Data. Los años 2024 en adelante corresponden a proyecciones. <a href="${esc(sourceURL||'https://population.un.org/wpp/')}" target="_blank" rel="noopener noreferrer">Ver fuente</a>`;
 }
 function drawHistory(){
  if(!story||!birth)return;
  const exact=Array.isArray(story.exact)?story.exact:[],other=Array.isArray(story.sameDay)?story.sameDay:[],birthdays=Array.isArray(story.births)?story.births:[],sameBirth=Array.isArray(story.birthsExact)?story.birthsExact:[];
  const block=(arr,empty,limit)=>arr.length?arr.slice(0,limit).map(row).join(''):`<p class="life-empty">${empty}</p>`;
  q('#life-exact').innerHTML=block(exact,'No encontramos una efeméride verificada de esa fecha exacta. No significa que ese día no haya ocurrido nada importante.',12);
  if(sameBirth.length)q('#life-exact').insertAdjacentHTML('beforeend','<h4>También nacieron ese día y año</h4>'+block(sameBirth,'',6));
  const cats=['Todos',...new Set(other.map(x=>x.category||'Historia'))];
  if(!cats.includes(historyFilter))historyFilter='Todos';
  q('#life-filters').innerHTML=cats.length>2?cats.map(c=>`<button type="button" data-life-category="${esc(c)}" aria-pressed="${c===historyFilter}">${esc(legend[c]||c)}</button>`).join(''):'';
  q('#life-filters').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{historyFilter=btn.dataset.lifeCategory;historyLimit=8;drawHistory()});
  const matching=historyFilter==='Todos'?other:other.filter(x=>(x.category||'Historia')===historyFilter);
  q('#life-other').innerHTML=block(matching,'No hay otras efemérides disponibles por ahora.',historyLimit);
  q('#life-more').hidden=matching.length<=historyLimit;
  q('#life-births').innerHTML=block(birthdays,'No encontramos coincidencias de nacimientos en la fuente consultada.',birthLimit);
  q('#life-more-births').hidden=birthdays.length<=birthLimit;
  const src=safeLink(story.sourceUrl);
  q('#life-history-source').innerHTML=`Datos de efemérides de Wikipedia, CC BY-SA 4.0 (<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">licencia</a>), y fuentes oficiales cuando están disponibles. Cada artículo tiene su propio enlace.${story.status!=='online'?' Resultados parciales sin conexión.':''}${src?` <a href="${esc(src)}" target="_blank" rel="noopener noreferrer">Explorar más acontecimientos de ese día</a>`:''}`;
  q('#life-retry').hidden=story.status==='online';
 }
 async function showHistory(b){
  const current=++seq;
  q('#life-exact').innerHTML='<p>Buscando noticias y acontecimientos…</p>';q('#life-other').innerHTML='';q('#life-births').innerHTML='';q('#life-history-source').innerHTML='';q('#life-filters').innerHTML='';q('#life-retry').hidden=q('#life-more').hidden=q('#life-more-births').hidden=true;
  try{
   const h=await fetchLifeHistory({year:b.y,month:b.m,day:b.d});
   if(!alive||current!==seq)return;
   story=h;
   historyFilter='Todos';historyLimit=8;birthLimit=10;drawHistory();
  }catch{
   if(!alive||current!==seq)return;
   q('#life-exact').innerHTML='<p class="life-empty">No pudimos consultar las efemérides. Tus estadísticas siguen funcionando sin conexión.</p>';
   q('#life-retry').hidden=false;
  }
 }
 form.onsubmit=e=>{
  e.preventDefault();const fields=new FormData(form),b=parseBirth(fields.get('birth'),fields.get('time')||'');
  if(!b||!lifeStats(b)){status('Elige una fecha y hora válidas, no posteriores a hoy.');return}
  birth=b;status('');result.hidden=false;refresh();showWorld(b);showHistory(b);if(!musicOn)setMusic(true);
  result.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 };
 q('#life-example').onclick=()=>{form.elements.birth.value='2001-10-23';form.elements.time.value='';form.requestSubmit()};
 q('#life-more').onclick=()=>{historyLimit+=8;drawHistory()};q('#life-more-births').onclick=()=>{birthLimit+=10;drawHistory()};q('#life-music').onclick=()=>setMusic(!musicOn);q('#life-retry').onclick=()=>{if(birth)showHistory(birth)};
 root.querySelectorAll('.life-rates input').forEach(el=>el.oninput=refresh);
 q('#life-again').onclick=()=>{++seq;birth=null;story=null;result.hidden=true;setMusic(false);form.scrollIntoView({block:'start',behavior:'smooth'});form.elements.birth.focus({preventScroll:true})};
 q('#life-share').onclick=()=>{if(!birth)return;const s=lifeStats(birth,Date.now(),rates());const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('herramienta','vida');sharePayload({title:'Mi historia de vida',text:`He vivido ${fmt(s.days)} días, ${fmt(s.hours)} horas y ${fmt(s.minutes)} minutos. ¿Cuánto has vivido tú?`,url:u.href},'Comparte tu historia de vida')};
 timer=setInterval(()=>{if(!document.hidden)refresh()},1000);
 return {destroy(){alive=false;++seq;clearInterval(timer);if(musicOn)window.GameAudio?.stop?.()}};
}
