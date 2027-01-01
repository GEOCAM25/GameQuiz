import {challengeTitles,challenge,upcoming,watching,echoIndex,falling,partyCount,looks,isMemory,activeSlot} from './franco-party.mjs'
import {steps} from './franco-core.mjs'

export const shirtIcon='<svg viewBox="0 0 36 34" aria-hidden="true"><path d="m12 3-10 5 3 10 5-2v15h16V16l5 2 3-10-10-5c-2 7-10 7-12 0Z" fill="currentColor" stroke="#fff" stroke-width="2.1" stroke-linejoin="round"/><path d="m11 21 14-7v5l-14 7Z" fill="#1d1149"/></svg>'
const hands='<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M10 33c-2-1-5-5-5-9l-1-9c-.3-3 3-4 4-1l2 5V7c0-3 4-3 4 0v9-12c0-3 4-3 4 0v12-11c0-3 4-3 4 0v12-8c0-3 4-3 4 0v13l4-4c3-3 5 0 3 3l-7 10q-1 2-4 2Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
const snow='<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round">'+[0,60,120].map(a=>`<path d="M20 2v36M14 6l6 6 6-6M14 34l6-6 6 6" transform="rotate(${a} 20 20)"/>`).join('')+'</svg>'
const stars=['✦','✦','✦','✦']
export function wardrobeHTML(info){
 return `<h2>Vestuario de Franco</h2>
  <div class="fz-fitting"><canvas aria-hidden="true"></canvas>
  <div>${looks.map((l,i)=>`<button data-look="${i}" style="color:${l.shirt}" ${l.goal>info.best?'disabled':''} aria-pressed="${info.chosen===i}">${shirtIcon}<span>${l.name}${l.goal>info.best?`<small>${l.goal} retos en una fiesta</small>`:''}</span></button>`).join('')}</div></div>
  <p>Termina Fiesta o Carnaval con 2 o 4 retos logrados para ganar trajes.</p>
  <button data-cmd="menu" class="fz-primary">Listo</button>`
}
export function ribbons(events){
 return `<div class="fz-ribbons">${events.map(b=>`<span class="${b.won?'won':''}"><b>${b.won?'✓':'–'}</b>${({rain:'Lluvia',freeze:'Estatua',echo:'Memoria',clap:'Palmas',spotlight:'Luces',traffic:'Semáforo',mirror:'Espejo',finale:'Final'})[b.kind]}</span>`).join('')}</div>`
}
export function createPartyView(app,game,icon,style,careIcon){
 const $=s=>app.querySelector(s)
 const box=$('.fz-game'),floor=$('.fz-floor'),track=$('.fz-beats')
 const add=(parent,tag,cls,html)=>{
  const el=document.createElement(tag);el.className=cls;el.innerHTML=html;parent.appendChild(el);return el
 }
 const badge=add(floor,'div','fz-progress',stars.map(s=>'<b>'+s+'</b>').join(''))
 const meter=add(box,'div','fz-tour','<i></i>'.repeat(4))
 const rain=game.events.find(b=>b.kind==='rain'),echo=game.events.find(isMemory)
 const drops=(rain?.drops||[]).map((d,i)=>{
  const btn=add(floor,'button','fz-drop '+d.kind,careIcon[d.kind])
  btn.type='button';btn.hidden=true;btn.style.left=(14+24*d.lane)+'%'
  btn.dataset.dir=String(d.lane);btn.setAttribute('aria-label','Atrapar '+(d.kind==='water'?'agua':'plátano')+' '+(i+1))
  return btn
 })
 const event=add(track,'div','fz-event',`<strong></strong><div class="fz-code">${echo.seq.map((d,i)=>`<i style="${style(d)}"><b>${i+1}</b>${icon(d)}</i>`).join('')}</div><span></span><u></u>`)
 const target=add(floor,'button','fz-spot','<span></span>')
 target.type='button';target.hidden=true;target.setAttribute('aria-label','Toca la luz')
 const signal=add(track,'div','fz-signal','<b></b><span></span>');signal.hidden=true
 const pads=add(box,'div','fz-palms',`<button data-dir="0">${hands}Izquierda</button><button data-dir="3">Derecha${hands}</button>`)
 box.insertBefore(pads,$('.fz-fuel'))
 const stop=add(floor,'div','fz-stop',snow+'<b>¡Estatua!</b>')
 const [title,code,info,bar]=event.children
 const str=(el,txt)=>{if(el.textContent!==txt)el.textContent=txt}
 let last='',score=-1,lastScene=-1
 function paint(g,reduce){
  const t=g.time,b=challenge(g),kind=b?.kind||'',warning=upcoming(g)
  if(kind!==last||lastScene!==g.scene){
   event.hidden=!b;pads.hidden=kind!=='clap';stop.hidden=kind!=='freeze'
   box.dataset.bonus=kind;last=kind;lastScene=g.scene
   badge.hidden=!!b;code.hidden=!isMemory(b)
   target.hidden=true;signal.hidden=true
   event.classList.toggle('mirror',kind==='mirror')
   if(kind!=='rain')drops.forEach(el=>{el.hidden=true})
   if(kind==='freeze')stop.lastElementChild.textContent='¡Estatua!'
  }
  const won=partyCount(g)
  if(won!==score){
   score=won
   g.events.forEach((e,i)=>badge.children[i].classList.toggle('won',e.won))
   badge.setAttribute('aria-label',won+' de 4 retos')
  }
  if(g.time>=0)for(let i=0;i<4;i++)meter.children[i].style.transform='scaleX('+Math.max(0,Math.min(1,(t-16000*i)/16000))+')'
  box.classList.toggle('fz-warning',!!warning)
  if(!b)return []
  const watch=watching(b,t),showEcho=isMemory(b),elapsed=t-b.start
  event.classList.toggle('won',b.won)
  bar.style.transform='scaleX('+((b.end-t)/(b.end-b.start))+')'
  str(title,showEcho?(watch?'Mira':kind==='mirror'?'Opuesto':'Repite'):b.won?'¡Reto logrado!':challengeTitles[kind])
  if(kind==='freeze')str(info,b.broken?'¡Ups!':Math.ceil((b.end-t)/1000)+' s')
  else if(showEcho)str(info,Math.ceil(((watch?b.start+3500:b.end)-t)/1000)+' s')
  else if(!b.won)str(info,b.count+' / '+b.goal)
  if(kind==='rain'){
   if(b.won)str(info,b.count+' premios')
   const fallingNow=falling(b,t)
   b.drops.forEach((d,i)=>{
    const el=drops[i],display=fallingNow.includes(d)
    if(el.hidden===display)el.hidden=!display
    if(display){
     const part=(t-d.start)/1760
     el.style.top=(reduce?48:18+part*64)+'%'
     el.style.transform='translate(-50%,-50%) rotate('+(reduce?0:Math.sin(6*part+i)*13)+'deg)'
    }
   })
   return fallingNow.map(d=>d.lane)
  }
  if(kind==='freeze'){
   str(stop.lastElementChild,b.broken?'¡Te pillé!':'¡Estatua!')
   return []
  }
  if(showEcho){
   const pos=echoIndex(b,t)
   for(let j=0;j<3;j++){
    const cell=code.children[j]
    cell.classList.toggle('revealed',watch?j<=pos:j<b.count)
    cell.classList.toggle('now',watch?j===pos:j===b.count)
    const dir=watch?b.seq[j]:(b.answers||b.seq)[j]
    if(cell.dataset.dir!==String(dir)){cell.dataset.dir=String(dir);cell.style.cssText=style(dir);cell.innerHTML='<b>'+(j+1)+'</b>'+icon(dir)}
   }
   if(watch&&pos>=0&&pos<3){str(title,steps[b.seq[pos]].label);return [b.seq[pos]]}
   if(kind==='echo'&&elapsed>5800&&b.count<3)return [b.seq[b.count]]
   if(kind==='mirror'&&!watch&&b.count<3&&elapsed>5800)return [b.answers[b.count]]
   return []
  }
  if(['spotlight','traffic','finale'].includes(kind)){
   const slot=activeSlot(b,t),valid=!!slot&&!slot.hit&&(kind!=='traffic'||slot.green)
   target.hidden=!valid||kind!=='spotlight'
   signal.hidden=false
   signal.classList.toggle('stop',kind==='traffic'&&!slot?.green)
   signal.classList.toggle('good',!!slot?.hit)
   signal.style.cssText=slot?style(slot.dir):''
   const word=kind==='traffic'&&!slot?.green?'ALTO':slot?.hit?'¡BIEN!':slot?'¡AHORA!':'LISTO'
   str(signal.firstElementChild,word)
   const signalDir=slot&&valid?String(slot.dir):''
   if(signal.lastElementChild.dataset.dir!==signalDir){signal.lastElementChild.dataset.dir=signalDir;signal.lastElementChild.innerHTML=signalDir?icon(+signalDir):''}
   str(info,b.count+' / '+b.goal)
   if(kind==='traffic'&&b.broken)str(title,'¡Ups, rojo!')
   if(valid&&kind==='spotlight'){
    target.dataset.dir=String(slot.dir)
    target.style.cssText=style(slot.dir)+';left:'+(14+24*slot.dir)+'%;top:'+(42+8*(slot.dir%2))+'%'
    if(target.firstElementChild.dataset.dir!==String(slot.dir)){target.firstElementChild.dataset.dir=String(slot.dir);target.firstElementChild.innerHTML=icon(slot.dir)}
    target.setAttribute('aria-label','Atrapar luz '+steps[slot.dir].label)
   }
   return valid?[slot.dir]:[]
  }
  if(kind==='clap'){
   for(let j=0;j<2;j++)pads.children[j].classList.toggle('active',j===b.count%2&&b.count<20)
   if(b.won)str(info,b.count>=20?'¡Máximo!':b.count+' palmas')
  }
  return []
 }
 return {paint}
}
