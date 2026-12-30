let ctx,bus,volume=.45,effects=true,music=true,haptics=true,scene="",playing="",source,mix,active=false;
try{const p=JSON.parse(localStorage.getItem('gq4-audio'));if(p){volume=Math.max(0,Math.min(1,Number(p.volume)||0));effects=p.effects!==false;music=p.music??effects;haptics=p.haptics!==false;}}catch{}
const save=()=>{try{localStorage.setItem('gq4-audio',JSON.stringify({volume,effects,music,haptics}));}catch{}};
async function unlock(){try{if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();bus.gain.value=effects?volume*.3:0;bus.connect(ctx.destination);}await ctx.resume();active=true;soundtrack()}catch{}}
function note(n,t,d,v=.32,type='sine'){if(!ctx||!bus)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=440*2**((n-69)/12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(bus);o.start(t);o.stop(t+d+.025);o.onended=()=>{o.disconnect();g.disconnect();};}
const buffers=new Map()
async function soundtrack(){
 const track=!music||!active||!volume||!scene||['karaoke','lobby'].includes(scene)?'':['hockey','formula','snake','snake-online','motor','race','bomb','crown','floor','fruit','football','cross','reaction','duel'].includes(scene)?'pulse':'breeze'
 if(playing===track)return
 playing=track
 if(source){source.stop();source.disconnect();source=null}
 if(!track)return
 try{
  if(!buffers.has(track))buffers.set(track,fetch('audio/'+track+'.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)))
  const buffer=await buffers.get(track)
  if(playing!==track||source)return
  if(!mix){mix=ctx.createGain();mix.connect(ctx.destination)}
  mix.gain.value=volume*.23
  source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(mix);source.start()
 }catch{buffers.delete(track);if(playing===track)playing=''}
}
function buzz(kind){
 const ms={land:16,stroke:20,bite:13,correct:18,wrong:50,go:24,win:[25,55,35],hole:28,finish:20,ludoCapture:32,dice:12,jump:13}[kind]
 if(haptics&&ms&&!document.hidden)try{navigator.vibrate?.(ms)}catch{}
}
function sfx(kind='tap'){buzz(kind);if(!effects||!ctx||ctx.state!=='running')return;const effectsFor={bowling:'roll',golf:'club',pool:'clack',hockey:'clack',domino:'clack',tower:'land',fruit:'slice',cross:'jump',floor:'jump'}
 if(kind==='stroke'||kind==='tap'&&['domino','tower','fruit','cross'].includes(scene))kind=effectsFor[scene]||kind
 const tunes={dice:[52,70,49,79,62],clack:[49,58],roll:[33,36,34,31,30],club:[53,80],bite:[83,89],jump:[62,74],slice:[87,76],land:[48,36],tap:[79],count:[67],go:[72,79],correct:[72,76,79,84],wrong:[52,48],join:[72,79],stroke:[46,58],ludoExit:[60,67,76],ludoCapture:[43,52,67,84],hole:[72,79,84,88],win:[60,64,67,72,76,79,84,88],finish:[72,76,79]};const melody=tunes[kind]||tunes.tap;melody.forEach((n,i)=>{const t=ctx.currentTime+i*(kind==='win'?.115:.065);note(n,t,kind==='tap'?.055:kind==='win'?.42:.18,.3,['stroke','ludoCapture'].includes(kind)?'triangle':'sine');if(kind==='win')note(n-12,t,.45,.13,'triangle');});}
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend();else ctx.resume().catch(()=>{});});
export const Audio={unlock,sfx,setMusic(v){music=!!v;save();soundtrack()},setHaptics(v){haptics=!!v;buzz('go');save()},get haptics(){return haptics},get enabled(){return music;},get effects(){return effects;},get volume(){return volume;},setEffects(v){effects=!!v;if(bus)bus.gain.setTargetAtTime(effects?volume*.3:0,ctx.currentTime,.015);save();},setScene(id){scene=id;soundtrack()},setVolume(v){volume=Math.min(1,Math.max(0,+v||0));if(bus)bus.gain.setTargetAtTime(effects?volume*.3:0,ctx.currentTime,.04);if(mix)mix.gain.value=volume*.23;soundtrack();save();},stop(){scene="";soundtrack()}};
window.GameAudio=Audio;
