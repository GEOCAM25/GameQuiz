import {artHistory,artPoint} from './art-history.mjs'
import {models,LIMIT,validArt,startGallery,galleryAction,galleryPublic} from './art-game.mjs'
import {esc,toast,storage} from './ui.mjs'
import {Audio} from './audio.mjs'

const colors=['#23223d','#eb4056','#ff9435','#ffd539','#2db674','#2298ec','#854cee','#ed65ad','#ffffff']
const widths=[3,8,20]
const board='<canvas class="paper" width="640" height="640" aria-label="Lienzo de dibujo"></canvas>'
const padHTML=()=>board+`<div class="pigments">${colors.map((c,i)=>`<button aria-label="${['Negro','Rojo','Naranja','Amarillo','Verde','Azul','Violeta','Rosa','Goma'][i]}" style="--pig:${c}" data-pig="${i}" aria-pressed="${i===0}">${i===8?'⌫':''}</button>`).join('')}</div><div class="pens"><button data-undo aria-label="Deshacer último trazo">↶</button><button data-redo aria-label="Rehacer último trazo">↷</button><button data-empty aria-label="Limpiar lienzo">Limpiar</button><button data-grid aria-pressed="false" aria-label="Mostrar cuadrícula">▦</button>${[6,11,17].map((d,i)=>`<button data-pen="${i}" aria-label="Grosor ${i+1}" aria-pressed="${i===1}"><i style="width:${d}px;height:${d}px"></i></button>`).join('')}</div><div class="art-budget"><small>Capacidad del lienzo</small><i><b></b></i><span>0%</span></div>`
function stroke(ctx,line){
 const c=+line[0],w=widths[+line[1]]
 ctx.globalCompositeOperation=c===8?'destination-out':'source-over'
 ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=colors[c];ctx.lineWidth=w
 const xy=i=>parseInt(line.slice(i,i+2),16)*640/255
 ctx.beginPath();ctx.moveTo(xy(2),xy(4));ctx.lineTo(xy(2)+.01,xy(4))
 for(let i=6;i<line.length;i+=4)ctx.lineTo(xy(i),xy(i+2))
 ctx.stroke();ctx.globalCompositeOperation='source-over'
}
function paint(canvas,lines){
 const ctx=canvas.getContext('2d')
 ctx.clearRect(0,0,640,640)
 for(const line of lines)stroke(ctx,line)
}
function editor(root,initial=[],save=()=>{}){
 const cv=root.querySelector('.paper'),ctx=cv.getContext('2d'),history=artHistory(initial)
 let pig=0,pen=1,pointer=null,last='',remaining=0,grid=storage.get('gq-art-grid',false)
 const undo=root.querySelector('[data-undo]'),redo=root.querySelector('[data-redo]'),empty=root.querySelector('[data-empty]'),gridBtn=root.querySelector('[data-grid]')
 const meter=root.querySelector('.art-budget')
 function budget(){
   const pc=Math.min(100,Math.round(JSON.stringify(history.lines).length/LIMIT*100))
   meter.querySelector('b').style.width=pc+'%';meter.querySelector('span').textContent=pc+'%';meter.classList.toggle('warning',pc>=90)
 }
 function sync(){
   paint(cv,history.lines)
   undo.disabled=!history.canUndo;redo.disabled=!history.canRedo;empty.disabled=!history.lines.length
   remaining=LIMIT-JSON.stringify(history.lines).length-7;budget()
   save(history.lines.slice())
 }
 function select(attr,value){
   for(const b of root.querySelectorAll('[data-'+attr+']'))b.setAttribute('aria-pressed',String(+b.dataset[attr]===value))
 }
 root.querySelectorAll('[data-pig]').forEach(b=>b.onclick=()=>{pig=+b.dataset.pig;select('pig',pig)})
 root.querySelectorAll('[data-pen]').forEach(b=>b.onclick=()=>{pen=+b.dataset.pen;select('pen',pen)})
 undo.onclick=()=>{if(history.undo())sync()}
 redo.onclick=()=>{if(history.redo())sync()}
 empty.onclick=()=>{if(history.clear())sync()}
 const showGrid=()=>{cv.classList.toggle('guide',grid);gridBtn.setAttribute('aria-pressed',String(grid))}
 gridBtn.onclick=()=>{grid=!grid;showGrid();storage.set('gq-art-grid',grid)}
 function point(e){
   const r=cv.getBoundingClientRect()
   return artPoint((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
 }
 cv.onpointerdown=e=>{
   if(pointer!==null||e.button!==0)return
   if(history.lines.length>=220||remaining<7){toast('Lienzo lleno. Deshaz un trazo o termina tu dibujo.');return}
   e.preventDefault();cv.setPointerCapture(e.pointerId);pointer=e.pointerId
   last=point(e);history.begin(''+pig+pen+last);remaining-=6;stroke(ctx,history.lines.at(-1));undo.disabled=redo.disabled=empty.disabled=true
 }
 cv.onpointermove=e=>{
   if(pointer!==e.pointerId||remaining<4)return
   // Coalesced pointer samples fill in fast, continuous strokes on touch and pen.
   const events=e.getCoalescedEvents?.()||[];const samples=events.length?events:[e]
   let segment=''+pig+pen+last
   for(const item of samples){
     if(remaining<4)break
     const p=point(item);if(p===last)continue
     segment+=p;last=p;history.extend(p);remaining-=4
   }
   if(segment.length>6)stroke(ctx,segment);budget()
 }
 cv.onlostpointercapture=cv.onpointerup=cv.onpointercancel=e=>{if(pointer===e.pointerId){pointer=null;history.end();sync()}}
 showGrid();sync()
 return ()=>history.lines.slice()
}
// Animate the real stroke sequence, keeping each eraser on its own layer.
function replayPaper(canvas,layers,duration,onFinish){
 const context=canvas.getContext('2d'),buffer=document.createElement('canvas')
 buffer.width=buffer.height=640
 const total=layers.flat().reduce((sum,line)=>sum+(line.length-2)/4,0)
 let frame,start,layer=0,consumed=0
 context.clearRect(0,0,640,640)
 const previous=document.createElement('canvas')
 previous.width=previous.height=640
 function render(now){
   if(!canvas.isConnected)return
   start??=now
   const target=duration?Math.min(total,Math.ceil((now-start)*total/duration)):total
   while(layer<layers.length){
     const part=[]
     let remaining=target-consumed,finished=true
     for(const line of layers[layer]){
       const size=(line.length-2)/4
       if(remaining<size){
         if(remaining>0)part.push(line.slice(0,2+remaining*4))
         finished=false;break
       }
       part.push(line);remaining-=size
     }
     paint(buffer,part)
     context.clearRect(0,0,640,640)
     context.drawImage(previous,0,0);context.drawImage(buffer,0,0)
     if(!finished)break
     consumed=target-remaining
     previous.getContext('2d').drawImage(canvas,0,0);layer++
   }
   if(layer<layers.length)frame=requestAnimationFrame(render)
   else onFinish()
 }
 render(performance.now())
 return ()=>cancelAnimationFrame(frame)
}
function downloadPaper(canvas){
 const out=document.createElement('canvas');out.width=out.height=640
 const ctx=out.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,640,640);ctx.drawImage(canvas,0,0)
 const a=document.createElement('a');a.download='Mi-dibujo-GameQuiz.png';a.href=out.toDataURL();a.click()
}
const lessons=[
 ['Gatito','🐱',['Dos ojos curiosos|Uno a cada lado, un poco más arriba del centro.','Una nariz pequeña|Un triángulo invertido en el centro.','Una boca feliz|Dos curvas justo debajo de la nariz.','La cabeza|Un óvalo grande que rodee todo el centro.','Las orejas|Dos triángulos arriba, uno a cada lado.','Los bigotes|Tres líneas a cada lado de la cara.','Un toque personal|Ponle rayas, un lazo o una corona.']],
 ['Robot','🤖',['Ojos luminosos|Dos cuadrados a media altura.','Boca de metal|Una rejilla ancha debajo del centro.','Cabeza|Un rectángulo grande con esquinas redondas.','Antena|Una línea arriba, rematada con una bolita.','Auriculares|Dos círculos en los extremos izquierdo y derecho.','Botones|Tres botones de colores en la frente.','Cuello|Un pequeño resorte en el borde de abajo.']],
 ['Paisaje','🌋',['Las montañas|Dibuja dos cumbres en el centro.','El sol|Un círculo en la esquina superior derecha.','Las nubes|Unas curvas en la parte alta.','El lago|Un óvalo que ocupe la parte de abajo.','Un velero|Un barquito pequeño en el tercio inferior.','El bosque|Tres pinos en la orilla izquierda.','El cielo|Añade aves o un arcoíris arriba.']],
 ['Perrito','🐶',['Dos ojos|Dos círculos arriba del centro.','Nariz|Un óvalo bajo los ojos.','Hocico|Dos curvas cerca de la nariz.','Cabeza|Una forma redonda alrededor.','Orejas|Dos formas largas a ambos lados.','Cuerpo|Un óvalo debajo de la cara.','Detalle|Agrega collar, manchas o una pelota.']],
 ['Cohete','🚀',['Ventana|Un círculo cerca del centro superior.','Cabina|Un cuerpo largo y puntiagudo.','Alas|Dos triángulos en la parte inferior.','Motor|Un rectángulo debajo del cohete.','Fuego|Llamas ondulantes que salen del motor.','Estrellas|Puntos y estrellas alrededor.','Planeta|Un planeta al fondo con anillos.']],
 ['Monstruo','👾',['Tres ojos|Alinea tres ojos grandes a media altura.','Una sonrisa|Un arco ancho en la mitad inferior.','Colmillos|Dientes puntiagudos bajo el centro.','Silueta|Un cuerpo peludo que ocupe casi todo el papel.','Cuernos|Dos espirales en la parte superior.','Patitas|Cuatro patas cortas en el borde inferior.','Manchas|Reparte manchas de colores por el cuerpo.']]
]
export function partsView(root,{exit,record,reduced}){
 let n=0,steps=[],index=0,read,stop
 const draftKey=i=>'gq-steps-v1-'+i
 function draft(i){
   const d=storage.get(draftKey(i),null)
   return Number.isInteger(d?.index)&&d.index>=0&&d.index<7&&Array.isArray(d.steps)&&d.steps.length===7&&d.steps.every(layer=>Array.isArray(layer)&&(!layer.length||validArt(layer)))&&d.steps.slice(0,d.index).every(validArt)?d:null
 }
 const $=s=>root.querySelector(s)
 function page(html){
   stop?.()
   root.innerHTML=`<section class="art-screen parts"><div class="atelier"><header><button data-out aria-label="Salir del dibujo">×</button><b>Dibujo sorpresa</b><span>${steps.length?lessons[n][1]:'✎'}</span></header>${html}</div></section>`
   $('[data-out]').onclick=exit
 }
 function menu(){
   steps=[];index=0
   page(`<div class="art-welcome"><h1>¿Qué dibujamos?</h1><p>Cada paso se oculta al avanzar. Juntamos las siete partes al final. Puedes salir y continuar en este dispositivo.</p></div><div class="lesson-grid">${lessons.map(([name,icon],i)=>`<button data-lesson="${i}"><span>${icon}</span>${name}${draft(i)?`<small>Seguir · paso ${draft(i).index+1}</small>`:''}</button>`).join('')}</div>`)
   root.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>{n=+b.dataset.lesson;const saved=draft(n);index=saved?.index||0;steps=saved?.steps||Array.from({length:7},()=>[]);step()})
 }
 function step(){
   const [title,help]=lessons[n][2][index].split('|')
   page(`<div class="step-meter">Paso ${index+1} de 7 <span>${steps.map((_,i)=>`<i class="${i<=index?'on':''}"></i>`).join('')}</span></div><h1>${title}</h1><p>${help}</p>${padHTML()}<div class="art-actions"><button id="back">Atrás</button><button class="art-go" id="more">${index===6?'Revelar dibujo':'Siguiente'}</button></div>`)
   read=editor($('.atelier'),steps[index],lines=>{steps[index]=lines;$('#more').disabled=!validArt(lines)
     if(steps.some(validArt)){
       const copy=steps.map(x=>validArt(x)?x:[])
       storage.set(draftKey(n),{index,steps:copy})
     }else storage.remove(draftKey(n))
   })
   $('#back').onclick=()=>{if(index===0)menu();else{index--;step()}}
   $('#more').onclick=()=>{steps[index]=read();if(++index<7)step();else finish()}
 }
 function finish(){
   storage.remove(draftKey(n))
   record(700,7,lessons[n][0]+' · 7 partes')
   page(`<h1>¡Tu obra completa!</h1><p>${lessons[n][0]} · Siete partes en un lienzo</p>${board}<div class="art-actions"><button id="again">Repetir montaje</button><button id="save">Guardar PNG</button><button data-dare="partes">Compartir juego</button></div><button class="art-go" id="another">Otro dibujo</button>`)
   const cv=$('.paper')
   function reveal(){
     stop?.();$('#save').disabled=true
     stop=replayPaper(cv,steps,reduced?0:3600,()=>{$('#save').disabled=false;Audio.sfx('win')})
   }
   $('#save').onclick=()=>downloadPaper(cv);$('#again').onclick=reveal;$('#another').onclick=menu;reveal()
 }
 menu()
 return {destroy(){stop?.()}}
}

// The reference never contains player input. A common square composition is
// used for the selection cards, enlarged preview, drawing and judging.
function reference(i){
 return `<span class="model-art${i>=9?' trip':''}" style="--x:${i%3*50}%;--y:${Math.floor(i%9/3)*50}%" role="img" aria-label="${models[i]}"></span>`
}
export function galleryView(root,initial,{send,onExit,now}){
 let s=initial,signature='',timer,read,draftKey,auto=false,busy=false,notes=[],stopReplay
 const $=q=>root.querySelector(q)
 const local=s.code==='SOLO'
 function page(html){
   root.innerHTML=`<section class="art-screen gallery"><div class="atelier"><header><button id="art-out" aria-label="Salir del concurso">×</button><b>Duelo de pinceles</b><span id="art-time"></span></header>${html}</div></section>`
   $('#art-out').onclick=onExit
 }
 async function submit(kind,data){
   if(busy)return
   busy=true
   const key=draftKey
   try{await send({type:'art',kind,roundId:s.gallery.roundId,...data});if(kind==='draw'&&key)storage.set(key,null)}
   catch(e){toast(e.message)}finally{busy=false}
 }
 function clock(){
   const el=$('#art-time')
   if(!el||!s.gallery)return
   const time=Math.max(0,Math.ceil((s.deadline-now())/1000))
   el.textContent=s.deadline?Math.floor(time/60)+':'+String(time%60).padStart(2,'0'):'✎'
   if(s.phase==='art-draw'&&!s.gallery.submitted&&s.deadline&&time<=5&&time>0&&read&&!auto&&validArt(read())){
     auto=true;submit('draw',{lines:read()})
   }
 }
 function update(next){
   s=next
   const g=s.gallery
   if(!g)return
   const key=[g.roundId,s.phase,s.me,s.phase==='art-pick'||s.phase==='results'?s.hostId:'',g.submitted,g.voted].join('/')
   if(key!==signature){
     signature=key;read=null;auto=false;stopReplay?.()
     const host=s.hostId===s.me
     if(s.phase==='art-pick'){
       page(host?`<h1>Elige el modelo</h1><p>Dibujen la misma imagen y voten sin ver los nombres.</p>
         ${local?'':`<label class="art-limit">Tiempo para dibujar<select id="art-seconds"><option value="90">90 segundos</option><option selected value="180">3 minutos</option><option value="300">5 minutos</option></select></label>`}
         <div class="art-pack"><button data-pack="0" aria-pressed="true">Fantasía</button><button data-pack="1" aria-pressed="false">De paseo</button></div>
         <div class="models"></div>`:'<h1>Preparando los pinceles</h1><p>El anfitrión está eligiendo un dibujo.</p>')
       if(host){
         function choosePack(pack){
           root.querySelectorAll('[data-pack]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.pack===pack)))
           $('.models').innerHTML=models.map((name,i)=>Math.floor(i/9)===pack?`<button data-model="${i}" aria-label="${name}">${reference(i)}${name}</button>`:'').join('')
           root.querySelectorAll('[data-model]').forEach(b=>b.onclick=()=>submit('pick',{model:+b.dataset.model,seconds:local?0:+$('#art-seconds').value}))
         }
         root.querySelectorAll('[data-pack]').forEach(b=>b.onclick=()=>choosePack(+b.dataset.pack))
         choosePack(0)
       }
     }else if(s.phase==='art-draw'&&!g.submitted){
       page(`<button class="model-strip">${reference(g.model)}<span>${models[g.model]}<small>Toca para ampliar el modelo</small></span></button><dialog class="model-pop">${reference(g.model)}<button class="art-go">Volver al lienzo</button></dialog>${padHTML()}<button class="art-go" id="deliver">Entregar dibujo</button>${local?'':'<small>Envío automático a falta de 5 segundos.</small>'}`)
       $('.model-strip').onclick=()=>$('.model-pop').showModal()
       $('.model-pop button').onclick=()=>$('.model-pop').close()
       draftKey='gq-art-'+s.code+'-'+g.roundId+'-'+s.me
       const saved=storage.get(draftKey,[])
       read=editor($('.atelier'),validArt(saved)?saved:[],lines=>{
         $('#deliver').disabled=!validArt(lines)
         if(!local)storage.set(draftKey,lines)
       })
       $('#deliver').onclick=()=>submit('draw',{lines:read()})
     }else if(s.phase==='art-draw'){
       page(`<h1>¡Dibujo entregado!</h1><p id="art-count"></p><p>Las obras se revelan juntas cuando todos terminen o se acabe el tiempo.</p>${reference(g.model)}`)
     }else if(s.phase==='art-vote'||s.phase==='results'&&g.rank.length){
       const final=s.phase==='results'
       const high=g.rank[0]?.mean
       const winners=g.rank.filter(x=>x.mean===high&&high).map(x=>esc(x.name))
       const ranks=final?g.rank:g.art.map((_,index)=>({index}))
       notes=g.art.map(()=>0)
       page(`<h1>${final?winners.length?(winners.length===1?'🏆 Ganó ':'🏆 Empate · ')+winners.join(' y '):'Sin votos':g.voted?'¡Voto registrado!':'Galería de obras'}</h1>
          <p>${final?'Toca una obra para ver sus trazos · '+models[g.model]:g.voted?'Las notas se revelarán al final.':'Mira todas las obras y pon una nota de 1 a 5 a cada dibujo ajeno.'}</p>
          <div class="art-grid">${ranks.map(({index:i,name,mean,count},j)=>`<article><b>${final?(mean===high&&high?'★ ':'')+esc(name):i===g.own?'Tu obra':'Obra '+(i+1)}</b>
          <button class="inspect" data-big="${i}" aria-label="Ampliar obra ${i+1}">${board}</button>
          ${final?`<strong>${count?mean.toFixed(2).replace('.',',')+' / 5':'Sin notas'}</strong>`:i===g.own?'<small>Sin voto propio</small>':g.voted?'':`<div class="marks" role="group" aria-label="Nota de obra ${i+1}">${[1,2,3,4,5].map(m=>`<button data-rate="${i}" data-val="${m}" aria-pressed="false">${m}</button>`).join('')}</div>`}</article>`).join('')}</div>
          <dialog class="model-pop">${board}${final?'<div class="art-actions"><button id="timelapse">Ver trazos</button><button id="art-png">Guardar PNG</button></div>':''}<button class="art-go" id="close-art">Cerrar</button></dialog>
          ${final?'<button class="art-go" data-dare="galeria">Compartir juego</button>':''}${final?host?'<button class="art-go" id="rematch">Otra partida</button>':'<p>Esperando al anfitrión</p>':g.voted?'<p id="art-count"></p>':'<button class="art-go" id="ballot" disabled>Enviar notas</button>'}`)
       root.querySelectorAll('[data-big]').forEach(b=>{
         paint(b.querySelector('canvas'),g.art[+b.dataset.big])
         b.onclick=()=>{
           const cv=$('.model-pop canvas'),lines=g.art[+b.dataset.big]
           paint(cv,lines);$('.model-pop').showModal()
           if(final){
             $('#art-png').disabled=false
             $('#art-png').onclick=()=>downloadPaper(cv)
             $('#timelapse').onclick=()=>{
               stopReplay?.();$('#art-png').disabled=true
               stopReplay=replayPaper(cv,[lines],2800,()=>{$('#art-png').disabled=false})
             }
           }
         }
       })
       $('#close-art').onclick=()=>$('.model-pop').close()
       $('.model-pop').onclose=()=>stopReplay?.()
       root.querySelectorAll('[data-rate]').forEach(b=>b.onclick=()=>{
         const i=+b.dataset.rate;notes[i]=+b.dataset.val
         b.parentElement.querySelectorAll('button').forEach(k=>k.setAttribute('aria-pressed',String(k===b)))
         const missing=notes.filter((v,i)=>i!==g.own&&!v).length
         $('#ballot').disabled=missing>0
         $('#ballot').textContent=missing?'Faltan '+missing+' de '+(notes.length-Number(g.own>=0))+' notas':'Enviar notas'
       })
       if($('#ballot'))$('#ballot').onclick=()=>submit('vote',{notes})
       if($('#rematch'))$('#rematch').onclick=()=>send({type:'replay'}).catch(e=>toast(e.message))
       if(final)Audio.sfx('win')
     }else{
       page(`<h1>Ronda cerrada</h1><p>Se necesitan dos dibujos para votar.</p>${host?'<button id="rematch" class="art-go">Otra partida</button>':''}`)
       if($('#rematch'))$('#rematch').onclick=()=>send({type:'replay'}).catch(e=>toast(e.message))
     }
     $('.art-screen').scrollTop=0
   }
   if($('#art-count'))$('#art-count').textContent=(g.voted?g.ballots:g.sent)+' de '+s.players.length+(g.voted?' votos recibidos':' dibujos entregados')
   clock()
 }
 update(initial);timer=setInterval(clock,350)
 return {update,destroy(){clearInterval(timer);stopReplay?.();if(draftKey&&s.gallery?.submitted)storage.set(draftKey,null)}}
}

export function passGallery(root,{exit,record}){
 let inner,room,actor,names
 function setup(){
   inner?.destroy()
   root.innerHTML=`<section class="art-screen gallery"><div class="atelier"><header><button id="out">×</button><b>Un teléfono para todos</b></header><h1>¿Quiénes dibujan?</h1><p>Escribe de 2 a 8 nombres, uno por línea. El primero elige el modelo.</p><textarea rows="6" aria-label="Nombres">Jugador 1
Jugador 2</textarea><button class="art-go">Comenzar</button></div></section>`
   root.querySelector('#out').onclick=exit
   root.querySelector('.art-go').onclick=()=>{
     names=root.querySelector('textarea').value.split('\n').map(x=>x.trim().slice(0,20)).filter(Boolean)
     if(names.length<2||names.length>8||new Set(names.map(x=>x.toLowerCase())).size!==names.length)return toast('Usa entre 2 y 8 nombres diferentes.')
     room={code:'SOLO',hostId:'p0',settings:{mode:'galeria'},players:names.map((name,i)=>({name,id:'p'+i,connected:true}))}
     startGallery(room,Date.now());show(0)
   }
 }
 function show(i){
   inner?.destroy();actor=room.players[i]
   inner=galleryView(root,{...room,me:actor.id,gallery:galleryPublic(room,actor.id)},{send,onExit:exit,now:Date.now})
 }
 async function send(a){
   if(a.type==='replay'){setup();return}
   galleryAction(room,actor,a,Date.now())
   if(a.kind==='pick'){show(0);return}
   if(room.phase==='results'){
     if(room.gallery.rank.length)record(0,1,'Concurso compartido · '+names.length+' artistas','shared')
     show(0);return
   }
   inner.destroy()
   const next=(names.indexOf(actor.name)+1)%names.length
   root.innerHTML=`<section class="art-screen gallery"><div class="atelier"><h1>Pásale el teléfono a ${esc(names[next])}</h1><p>${room.phase==='art-draw'?'Dibuja sin mostrar tu obra.':'¡Hora de votar! Las notas son privadas.'}</p><button class="art-go">Estoy listo</button><button id="leave">Salir del concurso</button></div></section>`
   root.querySelector('#leave').onclick=exit;root.querySelector('.art-go').onclick=()=>show(next)
 }
 setup()
 return {destroy(){inner?.destroy()}}
}
