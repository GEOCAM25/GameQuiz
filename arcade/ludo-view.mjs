import {square,safeSquares,moves,goal} from './ludo.mjs'
import {esc,toast} from './ui.mjs'
const colors=['#e94260','#009c75','#f6a51c','#2c79ee']
const labels=['Rojo','Verde','Amarillo','Azul']
const quarters=[[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0]]
function turn([x,y],n){for(let i=0;i<n;i++)[x,y]=[14-y,x];return [x,y]}
const path=Array.from({length:52},(_,i)=>turn(quarters[i%13],Math.floor(i/13)))
function point(s,d,i){
 if(d<0)return turn([1.45+(i%2)*2.1,1.45+Math.floor(i/2)*2.1],s.color)
 if(d===goal)return turn([6.12,7],s.color)
 if(d>50)return turn([d-50,7],s.color)
 return path[square(s,d)]
}
function board(){
 return `<svg aria-hidden="true" viewBox="0 0 600 600" width="100%" height="100%">
 <defs><path id="safe7" d="M0 -13 L4 -4 L14 -4 L6 3 L9 13 L0 7 L-9 13 L-6 3 L-14 -4 L-4 -4Z"/></defs>
 ${colors.map((c,j)=>`<g transform="rotate(${j*90} 300 300)">
  <rect x="1" y="1" width="238" height="238" rx="21" fill="${c}"/>
  <rect x="30" y="30" width="180" height="180" rx="28" fill="white" opacity=".96"/>
  ${[0,1,2,3].map(i=>`<circle cx="${78+i%2*84}" cy="${78+Math.floor(i/2)*84}" r="28" fill="${c}" opacity=".2" stroke="${c}" stroke-width="5"/>`).join('')}
  ${Array.from({length:5},(_,i)=>`<rect x="${41+i*40}" y="281" width="38" height="38" rx="6" fill="${c}" opacity=".76"/>`).join('')}
  <path d="M9 300 H30 M22 291 L31 300 L22 309" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M240 240 L300 300 L240 360Z" fill="${c}"/>
 </g>`).join('')}
 <circle cx="300" cy="300" r="19" fill="white"/><use href="#safe7" x="300" y="300" fill="#f4ae21"/>
 ${path.map(([x,y],i)=>`<g transform="translate(${x*40+20} ${y*40+20})">
 <rect x="-18" y="-18" width="36" height="36" rx="6" fill="${i%13===0?colors[i/13]:'#edf0fa'}" stroke="#c7cce1"/>
 ${safeSquares.includes(i)?`<use href="#safe7" fill="${i%13===0?'white':'#8189ad'}"/>`:''}</g>`).join('')}</svg>`
}
const die=n=>`<span class="die-face" aria-label="Dado ${n}">${Array.from({length:9},(_,i)=>`<i style="opacity:${['','4','26','246','0268','02468','023568'][n].includes(String(i))?1:0}"></i>`).join('')}</span>`
export function ludoView(root,first,{send,onExit,now,reduced}){
 let state=first,busy=false,key='',prior=new Map(),disposed=false
 const $=q=>root.querySelector(q)
 root.innerHTML=`<section class="ludo-shell">
  <div class="ludo-title"><button class="sport-out" aria-label="Salir del Ludo">×</button><h1>Ludo <em>${first.ludo.quick?'Exprés':'Clásico'}</em></h1><button class="ludo-rules">Reglas</button></div>
  <div class="ludo-players"></div>
  <div class="ludo-board">${board()}<div class="pieces"></div></div>
  <div class="ludo-turn" aria-live="polite"></div>
  <dialog class="rules7"><h2>Cómo jugar</h2><p>${first.ludo.quick?'Partes con una ficha fuera. Gana quien llegue primero con una de las dos.':'Lleva tus cuatro fichas al centro para ganar.'}</p>
  <p>Saca un 6 para salir de casa. Avanza en sentido horario hasta tu pasillo de color. Para entrar al centro necesitas el número exacto.</p>
  <p>Si caes sobre un rival lo devuelves a casa. Las estrellas y los pasillos protegen tus fichas. Con un 6 o una captura vuelves a tirar.</p>
  ${first.code==='SOLO'?'':'<p>Tras 25 segundos de espera la mesa tira o mueve por ti.</p>'}
  <button class="btn btn-primary full">Entendido</button></dialog>
 </section>`
 $('.sport-out').onclick=onExit;$('.ludo-rules').onclick=()=>$('.rules7').showModal()
 $('.rules7 button').onclick=()=>$('.rules7').close()
 function clock(){const el=$('.ludo-clock');if(el)el.textContent=state.deadline?Math.max(0,Math.ceil((state.deadline-now())/1000))+' s':''}
 function update(s){
   state=s
   const g=s.ludo,active=g.seats[g.turn],mine=active.id===s.me||s.code==='SOLO'&&!active.cpu
   if(key===g.seq&&prior.size===g.seats.filter(p=>!p.left).reduce((n,p)=>n+p.pieces.length,0))return
   key=g.seq
   const legal=mine?moves(g):[],c=colors[active.color]
   $('.ludo-players').innerHTML=g.seats.filter(p=>!p.left).map(p=>`<div class="${p===active?'active':''}" style="--seat:${colors[p.color]}"><i></i><b>${esc(p.name)}${p.id===s.me&&!s.settings.pass?' · tú':''}</b><strong>${p.pieces.filter(d=>d===goal).length}/${g.quick?1:4}</strong></div>`).join('')
   const pieces=[],targets=new Map()
   g.seats.forEach(p=>{if(!p.left)p.pieces.forEach((d,i)=>{
     const xy=point(p,d,i),cell=xy.join(),list=targets.get(cell)||[]
     targets.set(cell,list);const piece={p,d,i,xy,list,j:list.length,id:p.color+'-'+i}
     list.push(piece);pieces.push(piece)
   })})
   const next=new Map()
   $('.pieces').innerHTML=pieces.map(({p,d,i,xy,list,j,id})=>{
     const lit=p===active&&legal.includes(i),multi=list.length>1,cols=Math.ceil(Math.sqrt(list.length))
     const x=xy[0]+.5+(multi?(j%cols-(cols-1)/2)*.93/cols:0)
     const y=xy[1]+.5+(multi?(Math.floor(j/cols)-(Math.ceil(list.length/cols)-1)/2)*.96/cols:0)
     next.set(id,[x,y])
     return `<button data-id="${id}" ${lit?'data-piece="'+i+'"':'disabled'} aria-label="${labels[p.color]}, ficha ${i+1}" class="pawn ${lit?'lit':''}" style="--seat:${colors[p.color]};left:${x/15*100}%;top:${y/15*100}%;--size:${multi?6.7/cols:d<0?9:6.35}%">${i+1}</button>`
   }).join('')
   if(!reduced){
     const width=$('.pieces').clientWidth
     root.querySelectorAll('.pawn').forEach(el=>{
       const id=el.dataset.id,a=prior.get(id),b=next.get(id)
       if(!a||String(a)===String(b))return
       const x=(a[0]-b[0])*width/15,y=(a[1]-b[1])*width/15
       el.animate([{translate:x+'px '+y+'px'},{translate:x/2+'px '+(y/2-16)+'px'},{translate:'0 0'}],{duration:360,easing:'ease-out'})
     })
   }
   prior=next
   const turn=$('.ludo-turn')
   turn.style.setProperty('--seat',c)
   turn.innerHTML=`<div class="ludo-info"><b>${mine&&!s.settings.pass?'Tu turno':esc(active.name)} · ${labels[active.color]}</b><small class="ludo-clock"></small></div>
   <div class="dice-line">${die(g.die||g.last||6)}
   ${!mine?`<b>${active.cpu?'Pensando…':g.die?'Eligiendo ficha…':'Esperando tirada…'}</b>`:!g.die?' <button class="roll7" data-roll>Tirar dado</button>':legal.map(i=>`<button class="move7" data-piece="${i}">Ficha ${i+1}</button>`).join('')}</div>
   <p>${g.die&&!mine?esc(active.name)+' sacó '+g.die:esc(g.note)}</p>`
   if(g.die&&!reduced)$( '.die-face').animate([{transform:'rotate(-130deg) scale(.7)'},{transform:'rotate(12deg)'},{transform:'none'}],{duration:280})
   clock()
 }
 $('.ludo-shell').onclick=async e=>{
   const b=e.target.closest('[data-piece],[data-roll]')
   if(!b||busy||disposed)return
   busy=true
   try{await send({type:'ludo',kind:b.hasAttribute('data-roll')?'roll':'move',piece:+b.dataset.piece,seq:key,roundId:state.ludo.roundId})}
   catch(err){toast(err.message)}finally{busy=false}
 }
 const timer=setInterval(clock,300)
 update(first)
 return {update,destroy(){disposed=true;clearInterval(timer)}}
}
