// Classic 64 × 32 CHIP-8 interpreter. ROMs and state live only in this tab.
const font='f0909090f02060202070f010f080f0f010f010f09090f01010f080f010f0f080f090f0f010204040f090f090f0f090f010f0f090f09090e090e090e0f0808080f0e0909090e0f080f080f0f080f08080'
export function machine(bytes,{rng=Math.random,quirks='modern'}={}){
 if(!(Array.isArray(bytes)||bytes instanceof Uint8Array)||bytes.length<2||bytes.length>3584||Array.from(bytes).some(x=>!Number.isInteger(x)||x<0||x>255))throw Error('Usa un archivo CHIP-8 de 2 a 3584 bytes.')
 const mem=new Uint8Array(4096),v=new Uint8Array(16),keys=new Uint8Array(16),screen=new Uint8Array(2048),stack=[]
 mem.set(font.match(/../g).map(x=>parseInt(x,16)));mem.set(bytes,512)
 let pc=512,I=0,delay=0,sound=0,halt=false
 const vip=quirks==='vip'
 const bounds=(start,length)=>{if(!Number.isInteger(start)||start<0||start+length>mem.length)fail()}
 const fail=()=>{throw Error('Cartucho incompatible con CHIP-8 clásico.')}
 function tick(){
  if(halt)return
  if(pc<512||pc>=4095)fail()
  const code=mem[pc]<<8|mem[pc+1],x=code>>8&15,y=code>>4&15,n=code&15,k=code&255,a=code&4095,A=v[x],B=v[y]
  pc+=2
  switch(code>>12){
   case 0:if(code===0xe0)screen.fill(0);else if(code===0xee&&stack.length)pc=stack.pop();else if(code===0xfd)halt=true;else fail();break
   case 1:pc=a;break
   case 2:if(stack.length>=16)fail();stack.push(pc);pc=a;break
   case 3:if(A===k)pc+=2;break
   case 4:if(A!==k)pc+=2;break
   case 5:if(n!==0)fail();if(A===B)pc+=2;break
   case 6:v[x]=k;break
   case 7:v[x]+=k;break
   case 8:switch(n){
    case 0:v[x]=B;break
    case 1:v[x]|=B;break
    case 2:v[x]&=B;break
    case 3:v[x]^=B;break
    case 4:v[x]=A+B;v[15]=+(A+B>255);break
    case 5:v[x]=A-B;v[15]=+(A>=B);break
    case 6:{const val=vip?B:A;v[x]=val>>1;v[15]=val&1;break}
    case 7:v[x]=B-A;v[15]=+(B>=A);break
    case 14:{const val=vip?B:A;v[x]=val<<1;v[15]=val>>7;break}
    default:fail()
   }break
   case 9:if(n!==0)fail();if(A!==B)pc+=2;break
   case 10:I=a;break
   case 11:pc=a+v[0];break
   case 12:v[x]=Math.floor(Math.min(.999999999,Math.max(0,rng()))*256)&k;break
   case 13:
    if(n===0)fail();bounds(I,n);v[15]=0
    for(let j=0;j<n;j++)for(let i=0;i<8;i++)if(mem[I+j]&(128>>i)){
     const pos=((A+i)&63)+64*((B+j)&31)
     v[15]|=screen[pos];screen[pos]^=1
    }
    break
   case 14:if(k!==158&&k!==161)fail();if(k===158?!!keys[A]:!keys[A])pc+=2;break
   case 15:switch(k){
    case 7:v[x]=delay;break
    case 10:{const key=keys.indexOf(1);if(key<0)pc-=2;else v[x]=key;break}
    case 21:delay=A;break
    case 24:sound=A;break
    case 30:I=(I+A)&4095;break
    case 41:I=(A&15)*5;break
    case 51:bounds(I,3);mem[I]=Math.floor(A/100);mem[I+1]=Math.floor(A/10)%10;mem[I+2]=A%10;break
    case 85:bounds(I,x+1);for(let i=0;i<=x;i++)mem[I+i]=v[i];if(vip)I=(I+x+1)&4095;break
    case 101:bounds(I,x+1);for(let i=0;i<=x;i++)v[i]=mem[I+i];if(vip)I=(I+x+1)&4095;break
    default:fail()
   }break
  }
 }
 return {v,keys,screen,tick,frame(steps=14){if(delay)delay--;if(sound)sound--;const n=Number.isFinite(steps)?Math.min(60,Math.max(1,Math.floor(steps))):14;for(let j=0;j<n&&!halt;j++)tick()},get halted(){return halt},get beep(){return sound>0},get delay(){return delay},get pc(){return pc}}
}
// Hand-assembled programs. V0 is the player, V2 the target, V8 the score and V9 the lives.
export function cartridge(avoid){
 const rom=[],labels={},fix=[]
 const put=(...a)=>rom.push(...a.flatMap(x=>[x>>8,x&255]))
 const mark=id=>labels[id]=512+rom.length
 const j=id=>{fix.push([rom.length,id]);put(0x1000)}
 put(0x601c,0x611c,0x6404,0x6506,0x6800,0x6903)
 mark('spawn');put(0xc238,0x6300)
 mark('draw');put(0x00e0,0xa300,0xd013,0xa303,0xd233,0x3f01);j('miss')
 j(avoid?'hurt':'score')
 mark('miss');put(0x331d);j('timer');j(avoid?'score':'hurt')
 mark('score');put(0x7801,0x6604,0xf618,0x480f,0x00fd);j('spawn')
 mark('hurt');put(0x79ff,0x4900,0x00fd);j('spawn')
 mark('timer');put(avoid?0x6603:0x6604,0xf615)
 mark('wait');put(0xf707,0x3700);j('wait')
 put(0xe4a1,0x70fe,0xe5a1,0x7002,0x40fe,0x6038,0x403a,0x6000,0x7301);j('draw')
 for(const [at,id] of fix){rom[at]|=labels[id]>>8;rom[at+1]=labels[id]&255}
 while(rom.length<256)rom.push(0)
 return Uint8Array.from([...rom,0x81,0x7e,0x3c,...(avoid?[0xe0,0xa0,0xe0]:[0x40,0xe0,0x40])])
}
import {mazeCartridge,radarCartridge,bit64Games} from './bit64-cartridges.mjs'
export const bit64Themes=Object.freeze([
 {id:'mint',name:'Menta',dark:'#14352e',light:'#c5ffb0'},
 {id:'nova',name:'Nova',dark:'#241e43',light:'#e8cbff'},
 {id:'sunset',name:'Coral',dark:'#422329',light:'#ffe8a6'},
])
export function bit64Rom(id){
 if(id==='stars'||id==='meteors')return cartridge(id==='meteors')
 if(id==='maze')return mazeCartridge()
 if(id==='radar')return radarCartridge()
 throw Error('Cartucho desconocido')
}
export function bit64Key(key,own=false){
 if(!own){const directional={ArrowLeft:4,ArrowRight:6,ArrowUp:2,ArrowDown:8,a:4,d:6,w:2,s:8};if(directional[key]!==undefined)return directional[key];if(directional[key.toLowerCase()]!==undefined)return directional[key.toLowerCase()]}
 return /^[0-9a-f]$/i.test(key)?parseInt(key,16):-1
}
// Records are intentionally local and limited to the four built-in cartridges.
export function bit64Record(storage,scope,id,value){
 const game=bit64Games.find(g=>g.id===id);if(!game)return 0
 const key='pulso-bit64-best-v1-'+encodeURIComponent(String(scope||'guest'))+'-'+id
 try{const raw=Number(storage.getItem(key));const previous=Number.isInteger(raw)&&raw>=0&&raw<=game.goal?raw:0;const best=Number.isInteger(value)&&value>=0&&value<=game.goal?Math.max(previous,value):previous;if(best>previous)storage.setItem(key,String(best));return best}catch{return 0}
}
export function consoleView(root,ctx){
 const optionHTML=bit64Games.map(g=>`<option value="${g.id}">${g.icon} ${g.name}</option>`).join('')
 root.innerHTML=`<section class="bit64-remaster p-scroll" data-bit-theme="mint"><div class="bit64-header"><div><small>MICRO ARCADE · CHIP-8</small><strong>BIT <i>64</i></strong></div><img class="bit64-model" src="arcade/media/bit64-mint.webp" alt="Carcasa Menta"><button type="button" data-bit-settings aria-expanded="false">⚙ Ajustes</button></div>
 <div class="bit64-top"><div class="bit64-cartridge"><label>Cartucho<select data-bit-game aria-label="Cartucho">${optionHTML}</select></label><label class="bit64-load">＋ Mi ROM<input type="file" accept=".ch8,.rom,.bin" aria-label="Cargar cartucho local"></label></div><div class="bit64-shell">
 <div class="bit64-brand"><span>● POWER</span><span>POCKET SYSTEM</span></div><div class="bit64-screen"><canvas width="256" height="128" aria-label="Pantalla de juego CHIP-8"></canvas><div class="bit64-scan"></div></div>
 <div class="bit64-status"><span data-bit-score>0 / 15</span><span data-bit-best>Mejor 0</span><span data-bit-lives>♥♥♥</span></div><p aria-live="polite" data-bit-message>Elige y juega</p>
 </div></div><div class="bit64-bottom"><p data-bit-guide></p><div class="bit64-pad" data-gesture aria-label="Controles"></div><div class="bit64-actions"><button type="button" data-bit-reset>↻ Reiniciar</button><button type="button" data-bit-play>▶ Jugar</button></div>
 <div class="bit64-settings" hidden><h3>Personaliza tu consola</h3><div class="bit64-themes">${bit64Themes.map(t=>`<button type="button" data-bit-theme-choice="${t.id}" aria-pressed="${t.id==='mint'}"><img src="arcade/media/bit64-${t.id}.webp" alt=""><span>${t.name}</span></button>`).join('')}</div>
 <label>Velocidad CPU (temporizador fijo)<select data-bit-speed><option value="8">Tranquila</option><option value="14" selected>Normal</option><option value="24">Turbo</option></select></label><label>Compatibilidad ROM<select data-bit-quirks><option value="modern">CHIP-8 moderno</option><option value="vip">Compatibilidad VIP</option></select></label><button type="button" data-bit-scan aria-pressed="true">Líneas CRT: sí</button><small>Las ROM personales se ejecutan únicamente aquí, no se guardan ni se suben. CHIP-8 64 × 32; no incluye consolas comerciales.</small></div></div></section>`
 const q=s=>root.querySelector(s),shell=q('.bit64-remaster'),c=q('canvas').getContext('2d'),sel=q('[data-bit-game]'),play=q('[data-bit-play]'),msg=q('[data-bit-message]'),score=q('[data-bit-score]'),best=q('[data-bit-best]'),lives=q('[data-bit-lives]'),pad=q('.bit64-pad'),setting=q('.bit64-settings')
 let vm,running=false,last=0,file,frame,beep=false,token=0,disposed=false,theme=bit64Themes[0],speed=14,releaseTimers=new Map(),keysPressed=new Set(),keyDownAt=new Map(),lastScore=-1,lastLives=-1
 const own=()=>sel.value==='own',game=()=>bit64Games.find(g=>g.id===sel.value),scope=()=>ctx.profileScope?.()||'guest',localBest=value=>{try{return bit64Record(localStorage,scope(),sel.value,value)}catch{return 0}},status=t=>{if(msg.textContent!==t)msg.textContent=t}
 function releaseAll(){for(const timer of releaseTimers.values())clearTimeout(timer);releaseTimers.clear();keysPressed.clear();keyDownAt.clear();vm?.keys.fill(0);pad.querySelectorAll('button').forEach(b=>b.classList.remove('pressed'))}
 function paint(){
  if(!vm)return;c.fillStyle=theme.dark;c.fillRect(0,0,256,128);c.fillStyle=theme.light
  vm.screen.forEach((b,i)=>{if(b)c.fillRect(i%64*4,(i>>6)*4,4,4)})
  if(own()){score.textContent='64 × 32';lives.textContent='ROM local';return}
  if(vm.v[8]!==lastScore){lastScore=vm.v[8];score.textContent=sel.value==='maze'?`Circuito ${Math.min(3,vm.v[8]+1)} · ${vm.v[8]}/3`:`${vm.v[8]} / ${game().goal}`}
  if(vm.v[9]!==lastLives){lastLives=vm.v[9];lives.textContent=sel.value==='maze'?'SIN RELOJ':'♥'.repeat(Math.min(3,vm.v[9]))+'♡'.repeat(Math.max(0,3-vm.v[9]))}
  if(running&&sel.value==='radar'&&!vm.halted){const count=Math.min(6,Math.max(1,vm.v[10]));status((vm.v[14]===1?'Repite':'Observa')+' · '+Math.min(count,vm.v[11]+1)+' de '+count)}
 }
 function pause(label='En pausa'){running=false;shell.classList.remove('is-playing');releaseAll();play.textContent='▶ Jugar';if(label)status(label)}
 function pressed(k){if(!running||ctx.paused()||!vm)return;clearTimeout(releaseTimers.get(k));releaseTimers.delete(k);keysPressed.add(k);keyDownAt.set(k,performance.now());vm.keys[k]=1;pad.querySelector(`[data-bit-key="${k}"]`)?.classList.add('pressed')}
 function released(k,hold=0){keysPressed.delete(k);clearTimeout(releaseTimers.get(k));const current=vm;if(!current)return;const done=()=>{releaseTimers.delete(k);if(current!==vm||keysPressed.has(k))return;current.keys[k]=0;pad.querySelector(`[data-bit-key="${k}"]`)?.classList.remove('pressed')};if(hold>0)releaseTimers.set(k,setTimeout(done,hold));else done()}
 function controls(){
  const all=own(),id=sel.value,layout=all?'123C456D789EA0BF'.split('').map(x=>parseInt(x,16)):game().keys
  const names=id==='maze'?{2:'↑',4:'←',6:'→',8:'↓'}:id==='radar'?{1:'1',2:'2',3:'3',4:'4'}:{4:'← Izq.',6:'Der. →'}
  pad.dataset.layout=all?'hex':id==='maze'?'dpad':id==='radar'?'digits':'pair'
  pad.innerHTML=layout.map(k=>`<button type="button" aria-label="Tecla ${k.toString(16).toUpperCase()}" data-bit-key="${k}">${all?k.toString(16).toUpperCase():names[k]}</button>`).join('')
  for(const b of pad.querySelectorAll('button')){let start=0,pointer=-1;const k=Number(b.dataset.bitKey)
   b.onpointerdown=e=>{if(!e.isPrimary&&id==='radar')return;e.preventDefault();start=performance.now();pointer=e.pointerId;try{b.setPointerCapture(pointer)}catch{}pressed(k)}
   b.onpointerup=e=>{if(e.pointerId!==pointer)return;pointer=-1;released(k,Math.max(0,100-(performance.now()-start)))}
   b.onpointercancel=b.onlostpointercapture=e=>{if(e.pointerId!==pointer)return;pointer=-1;released(k)}
   b.onclick=e=>{if(e.detail===0){pressed(k);released(k,100)}}
  }
 }
 function reset(){
  pause('Listo para jugar');lastScore=lastLives=-1;beep=false;vm=machine(own()?file:bit64Rom(sel.value),{quirks:own()?q('[data-bit-quirks]').value:'modern'})
  // Don't advance timers or consume the first memory prompt before pressing Play.
  if(!own()&&sel.value!=='radar')vm.frame(45);else if(sel.value==='radar')for(let i=0;i<3;i++)vm.tick()
  q('[data-bit-guide]').textContent=own()?'Teclado hexadecimal. Consulta los controles del cartucho.':game().description
  controls();best.textContent=own()?'Privado':'Mejor '+localBest();paint()
 }
 function draw(){
  if(disposed||ctx.signal.aborted)return;frame=requestAnimationFrame(draw)
  if(ctx.paused()){if(running)pause();return}if(!running)return
  const t=ctx.now();if(t-last<1000/60)return
  try{last=Math.max(t-85,last);while(t-last>=1000/60){vm.frame(speed);last+=1000/60;if(vm.halted)break}
   if(!beep&&vm.beep)window.GameAudio?.sfx('bite');beep=vm.beep;paint()
   if(vm.halted){if(!own())best.textContent='Mejor '+localBest(vm.v[8]);const won=!own()&&vm.v[8]>=game().goal;pause(own()?'Fin de cartucho':won?'¡Misión completada!':'Fin de partida · Inténtalo otra vez');if(won)window.GameAudio?.sfx('correct')}
  }catch(e){pause(e.message)}
 }
 q('input').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;const generation=++token;pause('Cargando cartucho…')
  if(f.size<2||f.size>3584){status('Usa un archivo CHIP-8 de 2 a 3584 bytes.');return}
  try{const bytes=new Uint8Array(await f.arrayBuffer());if(disposed||ctx.signal.aborted||generation!==token)return
   if(bytes.length!==f.size)throw Error('Archivo incompleto');file=bytes;const prior=sel.querySelector('option[value=own]');prior?.remove();sel.add(new Option('ROM: '+f.name.slice(0,70),'own'));sel.value='own';reset()
  }catch{if(!disposed&&generation===token)status('No se pudo leer el cartucho.')}
 }
 sel.onchange=()=>{token++;reset()};q('[data-bit-reset]').onclick=()=>{token++;reset()}
 play.onclick=()=>{if(running)return pause();if(vm.halted)reset();running=true;shell.classList.add('is-playing');last=ctx.now();play.textContent='Ⅱ Pausa';status(own()?'ROM local en ejecución':game().name+' · Jugando')}
 q('[data-bit-settings]').onclick=()=>{setting.hidden=!setting.hidden;shell.classList.toggle('settings-open',!setting.hidden);q('[data-bit-settings]').setAttribute('aria-expanded',String(!setting.hidden));if(!setting.hidden){pause('Ajustes');shell.scrollTop=0}}
 q('[data-bit-speed]').onchange=e=>{speed=Number(e.target.value)}
 q('[data-bit-quirks]').onchange=()=>{if(own())reset()}
 q('[data-bit-scan]').onclick=e=>{const on=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',String(on));e.currentTarget.textContent='Líneas CRT: '+(on?'sí':'no');shell.classList.toggle('no-scan',!on)}
 for(const b of setting.querySelectorAll('[data-bit-theme-choice]'))b.onclick=()=>{theme=bit64Themes.find(t=>t.id===b.dataset.bitThemeChoice)||bit64Themes[0];shell.dataset.bitTheme=theme.id;q('.bit64-model').src='arcade/media/bit64-'+theme.id+'.webp';q('.bit64-model').alt='Carcasa '+theme.name;setting.querySelectorAll('[data-bit-theme-choice]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));paint()}
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target?.matches?.('input,select,textarea'))return
  const k=bit64Key(e.key,own());if(k<0||(!own()&&!game().keys.includes(k)))return
  if(running)e.preventDefault();if(type==='keydown'){if(!e.repeat)pressed(k)}else{const down=keyDownAt.get(k);keyDownAt.delete(k);released(k,down===undefined?0:Math.max(0,100-(performance.now()-down)))}
 },{signal:ctx.signal})
 window.addEventListener('blur',()=>pause('En pausa'),{signal:ctx.signal});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause('En pausa')},{signal:ctx.signal})
 reset();draw();return ()=>{disposed=true;token++;releaseAll();cancelAnimationFrame(frame)}
}
