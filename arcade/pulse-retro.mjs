// Classic 64 × 32 CHIP-8 interpreter. ROMs and state live only in this tab.
const font='f0909090f02060202070f010f080f0f010f010f09090f01010f080f010f0f080f090f0f010204040f090f090f0f090f010f0f090f09090e090e090e0f0808080f0e0909090e0f080f080f0f080f08080'
export function machine(bytes){
 if(bytes.length<2||bytes.length>3584)throw Error('Usa un archivo CHIP-8 de 2 a 3584 bytes.')
 const mem=new Uint8Array(4096),v=new Uint8Array(16),keys=new Uint8Array(16),screen=new Uint8Array(2048),stack=[]
 mem.set(font.match(/../g).map(x=>parseInt(x,16)));mem.set(bytes,512)
 let pc=512,I=0,delay=0,sound=0,halt=false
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
   case 5:if(A===B)pc+=2;break
   case 6:v[x]=k;break
   case 7:v[x]+=k;break
   case 8:switch(n){
    case 0:v[x]=B;break
    case 1:v[x]|=B;break
    case 2:v[x]&=B;break
    case 3:v[x]^=B;break
    case 4:v[x]=A+B;v[15]=+(A+B>255);break
    case 5:v[x]=A-B;v[15]=+(A>=B);break
    case 6:v[x]=A>>1;v[15]=A&1;break
    case 7:v[x]=B-A;v[15]=+(B>=A);break
    case 14:v[x]=A<<1;v[15]=A>>7;break
    default:fail()
   }break
   case 9:if(A!==B)pc+=2;break
   case 10:I=a;break
   case 11:pc=a+v[0];break
   case 12:v[x]=Math.floor(Math.random()*256)&k;break
   case 13:
    v[15]=0
    for(let j=0;j<n;j++)for(let i=0;i<8;i++)if(mem[I+j]&(128>>i)){
     const pos=((A+i)&63)+64*((B+j)&31)
     v[15]|=screen[pos];screen[pos]^=1
    }
    break
   case 14:if(k===158?keys[A]:k===161?!keys[A]:fail())pc+=2;break
   case 15:switch(k){
    case 7:v[x]=delay;break
    case 10:{const key=keys.indexOf(1);if(key<0)pc-=2;else v[x]=key;break}
    case 21:delay=A;break
    case 24:sound=A;break
    case 30:I=(I+A)&4095;break
    case 41:I=(A&15)*5;break
    case 51:mem[I]=Math.floor(A/100);mem[I+1]=Math.floor(A/10)%10;mem[I+2]=A%10;break
    case 85:for(let i=0;i<=x;i++)mem[I+i]=v[i];break
    case 101:for(let i=0;i<=x;i++)v[i]=mem[I+i];break
    default:fail()
   }break
  }
 }
 return {v,keys,screen,tick,frame(){if(delay)delay--;if(sound)sound--;for(let j=0;j<14;j++)tick()},get halted(){return halt},get beep(){return sound>0}}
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
export function consoleView(root,ctx){
 root.innerHTML=`<div class="bit"><div class="bit-shell"><div class="bit-head"><strong>BIT <i>64</i></strong><label>Cargar .ch8<input type="file" accept=".ch8,.rom,.bin"></label></div>
 <div class="bit-frame"><canvas width="256" height="128"></canvas><div role="status"></div></div>
 <select aria-label="Cartucho"><option>Caza estrellas</option><option>Evita los meteoros</option></select>
 <div class="bit-pad" data-gesture></div>
 <div class="bit-row"><button>Reiniciar</button><button>Jugar</button></div><small>CHIP-8 · Solo archivos que tengas permiso de usar</small></div></div>`
 const q=s=>root.querySelector(s),c=q('canvas').getContext('2d'),info=q('[role=status]'),sel=q('select'),play=q('.bit-row button:last-child')
 let vm,running=false,last=0,file,frame,beep=false
 function paint(){
  c.fillStyle='#142530';c.fillRect(0,0,256,128);c.fillStyle='#9cf9a5'
  vm.screen.forEach((b,i)=>{if(b)c.fillRect(i%64*4,(i>>6)*4,4,4)})
  info.textContent=vm.halted?(sel.selectedIndex===2?'Fin':vm.v[8]===15?'¡Victoria!':'Fin · '+vm.v[8]+' puntos'):sel.selectedIndex===2?'CHIP-8 · 64 × 32':vm.v[8]+' / 15    '+'♥'.repeat(vm.v[9])
 }
 function pause(){running=false;vm?.keys.fill(0);play.textContent='Jugar'}
 function reset(){
  pause();const own=sel.selectedIndex===2
  vm=machine(own?file:cartridge(sel.selectedIndex===1))
  if(!own)vm.frame()
  paint()
  q('.bit-pad').innerHTML=(own?'123C456D789EA0BF':'46').split('').map(k=>`<button data-bit="${parseInt(k,16)}">${own?k:k==='4'?'Izquierda':'Derecha'}</button>`).join('')
  q('.bit-pad').classList.toggle('all',own)
  root.querySelectorAll('[data-bit]').forEach(b=>{
   let downAt,release
   b.onpointerdown=e=>{clearTimeout(release);downAt=performance.now();b.setPointerCapture(e.pointerId);vm.keys[+b.dataset.bit]=1}
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{
    clearTimeout(release)
    const current=vm
    release=setTimeout(()=>current.keys[+b.dataset.bit]=0,Math.max(0,90-(performance.now()-downAt)))
   }
  })
 }
 function draw(){
  frame=requestAnimationFrame(draw)
  if(ctx.paused()||!running)return
  const t=ctx.now()
  if(t-last<1000/60)return
  try{
   last=Math.max(t-85,last)
   while(t-last>=1000/60){vm.frame();last+=1000/60}
   if(!beep&&vm.beep)window.GameAudio?.sfx('bite')
   beep=vm.beep;paint()
   if(vm.halted)pause()
  }catch(e){pause();info.textContent=e.message}
 }
 q('input').onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  if(f.size<2||f.size>3584){pause();info.textContent='Usa un cartucho CHIP-8 de 2 a 3584 bytes';return}
  file=new Uint8Array(await f.arrayBuffer())
  if(ctx.signal.aborted)return
  sel.options[2]=new Option(f.name);sel.selectedIndex=2;reset()
 }
 sel.onchange=q('.bit-row button').onclick=reset
 play.onclick=()=>{if(running)return pause();if(vm.halted)reset();running=true;last=ctx.now();play.textContent='Pausa'}
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  if(ctx.paused())return
  const k=e.key==='ArrowLeft'?4:e.key==='ArrowRight'?6:/^[0-9a-f]$/i.test(e.key)?parseInt(e.key,16):-1
  if(k>=0)vm.keys[k]=+(type==='keydown')
 },{signal:ctx.signal})
 window.addEventListener('blur',pause,{signal:ctx.signal})
 reset();draw();return ()=>cancelAnimationFrame(frame)
}
