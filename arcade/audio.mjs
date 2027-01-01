let ctx,bus,volume=.45,effects=true,music=true,haptics=true,scene="",playing="",source,mix,prizeSource,prizeGain,prizeEpoch=0,active=false,bombUrgent=false,crownUrgent=false,floorUrgent=false,fruitUrgent=false,fruitNoise,fruitSoundAt=-Infinity,towerUrgent=false,oddUrgent=false;
try{const p=JSON.parse(localStorage.getItem('gq4-audio'));if(p){volume=Math.max(0,Math.min(1,Number(p.volume)||0));effects=p.effects!==false;music=p.music??effects;haptics=p.haptics!==false;}}catch{}
const save=()=>{try{localStorage.setItem('gq4-audio',JSON.stringify({volume,effects,music,haptics}));}catch{}};
async function unlock(){try{if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();bus.gain.value=effects?volume*.3:0;bus.connect(ctx.destination);}await ctx.resume();active=true;soundtrack()}catch{}}
function note(n,t,d,v=.32,type='sine'){if(!ctx||!bus)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=440*2**((n-69)/12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(bus);o.start(t);o.stop(t+d+.025);o.onended=()=>{o.disconnect();g.disconnect();};}
// Continuous, non-musical motor/road sound for Fórmula and Costa Nitro. Two oscillators
// and a low-pass filter are retained during the race and disposed on exit.
let gpMotor=null;
function stopGPMotor(){
 if(!gpMotor)return;
 const old=gpMotor;gpMotor=null;
 try{old.gain.gain.setTargetAtTime(0,ctx.currentTime,.025);for(const o of old.osc)o.stop(ctx.currentTime+.15)}catch{}
 old.osc[0].onended=()=>{for(const o of old.osc)o.disconnect();old.filter.disconnect();old.gain.disconnect()};
}
function gpEngine(v){
 if(!v||!['formula','motor'].includes(scene)||!effects||!volume||!ctx||!bus||ctx.state!=='running'||document.hidden){stopGPMotor();return}
 const speed=Math.min(380,Math.max(0,Number(v.speed)||0)),gear=Math.min(8,Math.max(1,Number(v.gear)||1));
 const rev=Math.min(1,Math.max(0,(speed-(gear-1)*42)/42)),load=v.braking ? .45 : v.gas ? .86 : .58;
 const hz=78+rev*84+gear*8,boost=v.boosting===true;
 if(!gpMotor){
  const gain=ctx.createGain(),filter=ctx.createBiquadFilter(),a=ctx.createOscillator(),b=ctx.createOscillator();
  a.type='sawtooth';b.type='triangle';filter.type='lowpass';filter.Q.value=.55;gain.gain.value=0;
  a.connect(filter);b.connect(filter);filter.connect(gain).connect(bus);
  a.frequency.value=hz;b.frequency.value=hz*.52;filter.frequency.value=340;
  a.start();b.start();gpMotor={osc:[a,b],filter,gain};
 }
 const at=ctx.currentTime;
 gpMotor.osc[0].frequency.setTargetAtTime(hz*(boost?1.11:1),at,.065);
 gpMotor.osc[1].frequency.setTargetAtTime(hz*.52,at,.08);
 gpMotor.filter.frequency.setTargetAtTime((v.off?310:410+speed*1.55)+(boost?170:0),at,.10);
 gpMotor.gain.gain.setTargetAtTime((.045+speed*.00027)*load*(boost?1.18:1),at,.10);
}
const buffers=new Map()
const musicGain=()=>volume*.23*(scene==='bomb'&&bombUrgent?.55:scene==='crown'&&crownUrgent?.73:scene==='floor'&&floorUrgent?.63:scene==='fruit'&&fruitUrgent?.68:scene==='tower'&&towerUrgent?.71:scene==='odd'&&oddUrgent?.72:1)
function updateMix(){if(mix&&ctx)mix.gain.setTargetAtTime(musicGain(),ctx.currentTime,.10)}
async function soundtrack(){
 const track=!music||!active||!volume||!scene||['karaoke','lobby'].includes(scene)?'':scene==='life'?'life':['wheel-show','raffle-show'].includes(scene)?'show-suspense':['hockey','formula','snake','snake-online','motor','race','bomb','crown','floor','fruit','football','cross','reaction','duel'].includes(scene)?'pulse':'breeze'
 if(playing===track)return
 playing=track
 if(source){source.stop();source.disconnect();source=null}
 if(!track)return
 try{
  if(!buffers.has(track))buffers.set(track,fetch('audio/'+track+'.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)))
  const buffer=await buffers.get(track)
  if(playing!==track||source)return
  if(!mix){mix=ctx.createGain();mix.connect(ctx.destination)}
  mix.gain.value=musicGain()
  source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(mix);source.start()
 }catch{buffers.delete(track);if(playing===track)playing=''}
}
function stopPrize(){prizeEpoch++;if(prizeSource){try{prizeSource.stop();prizeSource.disconnect()}catch{}prizeSource=null}}
async function prize(){
 if(!music||!active||!ctx||!volume)return;
 stopPrize();const epoch=prizeEpoch;
 try{
  if(!buffers.has('show-prize'))buffers.set('show-prize',fetch('audio/show-prize.mp3').then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)))
  const buffer=await buffers.get('show-prize');if(epoch!==prizeEpoch||!music||!volume)return;
  if(!prizeGain){prizeGain=ctx.createGain();prizeGain.connect(ctx.destination)}
  prizeGain.gain.value=volume*.3;const cue=ctx.createBufferSource();prizeSource=cue;cue.buffer=buffer;cue.connect(prizeGain);cue.onended=()=>{try{cue.disconnect()}catch{}if(prizeSource===cue)prizeSource=null};cue.start();
 }catch{buffers.delete('show-prize')}
}
function buzz(kind){
 const ms={'orchard-start':[8,15,10],'orchard-go':[12,18,10],'orchard-turn':5,'orchard-eat':12,'orchard-gold':[10,23,18],'orchard-recipe':[14,25,19],'orchard-crash':[24,18,28],'orchard-finish':[14,24,20],'oracle-start':[10,20,14],'oracle-draw':9,'oracle-select':7,'oracle-hint':[9,16,9],'oracle-ok':[12,20,17],'oracle-miss':[15,12,10],'oracle-finish':[14,24,20],'central-start':[12,20,12],'central-step':8,'central-hint':[8,15,10],'central-ok':[12,20,15],'central-miss':[15,12,10],'central-finish':[14,24,22],'train-open':[8,16,10],'train-clue':8,'train-select':7,'train-hint':[8,18,11],'train-correct':[10,18,16],'train-miss':[16,12,14],'train-finish':[14,22,20,24],'aurora-stroke':8,'aurora-save':[8,18,12],'aurora-hit':[10,18,16],'aurora-miss':[15,12,14],'aurora-star':7,'aurora-finish':[14,20,28],'night-turn':8,'night-package':[8,16,12],'night-delivery':[16,22,22],'night-star':[9,15,9],'night-impact':[24,18,27],'night-boost':[12,18,26],'night-go':14,'night-finish':[15,22,20,26,29],'trivia-arena-go':9,'trivia-arena-gold':[10,20,16],'trivia-arena-half':12,'trivia-arena-time':[8,16,8],'trivia-arena-hint':[8,20,10],'trivia-arena-hit':[12,20,16],'trivia-arena-miss':[18,13,18],'trivia-arena-finish':[14,22,18,26,30],'fiesta-go':[8,16,10],'fiesta-tile':8,'fiesta-remove':6,'fiesta-hint':[8,20,10],'fiesta-hit':[10,20,18],'fiesta-miss':[18,12,16],'fiesta-finish':[14,20,18,25,28],'scale-ready':9,'scale-place':11,'scale-remove':8,'scale-hint':[8,18,10],'scale-correct':[12,20,16],'scale-miss':[20,12,18],'scale-finish':[15,22,20,27,29],'chroma-ready':9,'chroma-switch':[8,15,8],'chroma-hint':[8,20,10],'chroma-correct':[12,20,16],'chroma-miss':[18,12,18],'chroma-finish':[15,22,20,27,29],'patterns-piece':9,'patterns-hint':[8,20,10],'patterns-correct':[12,18,16],'patterns-miss':[16,12,17],'patterns-finish':[15,22,18,25,28],'words-letter':6,'words-erase':8,'words-hint':[8,18,10],'words-correct':[12,20,16],'words-miss':[16,12,17],'words-page':10,'words-book':[12,25,20,28,28],'lupa-scan':[8,16,10],'lupa-stamp':[15,20,12],'lupa-reject':[18,12,12],'lupa-ready':9,'lupa-finish':[14,24,20,24,26],'neon-slide':12,'neon-crystal':9,'neon-shield':[10,20,12],'golf-bank':7,'golf-water':[18,26,15],'golf-portal':[10,12,10],'golf-hole':[12,22,24],'golf-strike':9,'pool-hit':8,'pool-rail':5,'pool-drop':[10,20,12],'pool-foul':[22,20,24],'pool-pocket':[12,24,15],'domino-play':13,'domino-draw':7,'domino-pass':6,'domino-round':[12,24,10],'domino-win':[13,24,29],'domino-start':[8,14,8],'bowl-roll':8,'bowl-pins':[10,8,10],'bowl-strike':[18,22,40],'bowl-spare':[13,22,25],'bowl-gutter':26,'bowl-split':[12,22,12],'bowl-miss':9,'race-jump':7,'race-land':9,'race-pad':[10,15,12],'race-fall':[32,20,30],'race-checkpoint':[10,18,10],'race-finish':[20,33,26],'race-out':23,'bach-draw':[10,20,12],'bach-stop':[20,25,25],'bach-submit':9,'bach-result':[15,25,15],'bingo-mark':9,'bingo-line':[12,24,18],'bingo-win':[20,35,26,30,40],'cruci-letter':6,'cruci-hint':[10,22,10],'cruci-check':[18,12,18],'cruci-word':[12,20,15],'cruci-finish':[25,35,40],'ludo-roll':[8,20,8],'ludo-step':7,'ludo-goal':[14,25,20],'ludo-block':[17,23],'ludo-finish':[25,45,35],ludoExit:[30,25,30],'motor-impact':[36,24,36],'motor-nitro':[12,18,28],'motor-drift':[9,14,9],'motor-jump':[10,22,14],'motor-crystal':9,'motor-power':[14,20,14],'motor-near':7,'motor-sector':[8,18,8],'motor-finish':[22,34,38],'football-shoot':[14,9,22],'football-pass':8,'football-tackle':[24,17,25],'football-lob':[9,12],'football-save':[15,12,18],'football-goal':[25,45,40],'football-whistle':10,'football-sub':8,'blind-key':5,'blind-back':7,'blind-success':[8,15,9],'blind-miss':18,'blind-finish':[14,25,20],'blind-done':8,'gallery-rate':7,'gallery-submit':[8,18,10],'gallery-vote-confirm':12,'gallery-award':[14,30,20],'art-step':10,'art-reveal':[12,24,14],'art-export':8,'retro-turn':5,'retro-fruit':10,'retro-gold':[9,25,16],'retro-star':[12,22,12],'retro-ice':[12,30,10],'retro-warning':[8,28,8],'retro-wall':18,'retro-wrap':7,'retro-crash':[34,30,42],'retro-level':[14,22,20],'retro-combo':[12,20,12,24,15],'gp-wall':[35,22,42],'gp-contact':17,'gp-pass':[10,20,10],'gp-sector-best':[9,17,9],'hockey-hit':10,'hockey-wall':5,'hockey-goal':[20,22,36],'hockey-bank':[15,22,15,28],'hockey-serve':12,'hockey-win':[22,40,35],'hockey-rally':[9,18,9],'cross-hop':8,'cross-crash':[44,28,45],'cross-splash':[24,18,30],'cross-checkpoint':[12,24,15],'cross-finish':[22,45,24],'cross-return':11,'serpent-turn':6,'serpent-fruit':12,'serpent-gold':[10,22,18],'serpent-hit':[42,28,48],'serpent-rival-hit':16,'serpent-warning':12,'serpent-wall':20,'vote-select':8,'vote-confirm':[12,22,12],'vote-reveal':[18,24,28],'vote-tie':[15,28,15],'vote-empty':9,'odd-hit':9,'odd-pick':5,'odd-gold':[11,27,15],'odd-combo':[10,22,10],'odd-miss':[30,20,35],'odd-level':16,land:16,stroke:20,bite:13,correct:18,wrong:50,go:24,win:[25,55,35],hole:28,finish:20,ludoCapture:32,dice:12,jump:13,'bomb-blast':[65,35,70],'bomb-pass':[12,25,18],'bomb-held-tick':12,'crown-steal':[25,35,45],'crown-lost':40,'crown-milestone':[20,35,20],'crown-countdown':12,'floor-warning':15,'floor-land':18,'floor-fall':[45,35,60],'floor-collapse':[24,35,24],'fruit-cut':7,'fruit-double':[8,24,10],'fruit-combo':[13,28,15],'fruit-bomb':[42,30,50],'fruit-stage':18,'fruit-star':[11,24,11],'tower-align':6,'tower-land':18,'tower-perfect':[12,24,15],'tower-milestone':[18,25,18],'tower-fall':[46,28,52]}[kind]
 if(haptics&&ms&&!document.hidden)try{navigator.vibrate?.(ms)}catch{}
}
function skillTransient(kind){
 if(!ctx||!bus)return;const at=ctx.currentTime;
 if(kind==='fruit-cut'&&at-fruitSoundAt<.065)return;fruitSoundAt=at;
 if(!fruitNoise){fruitNoise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.18),ctx.sampleRate);const samples=fruitNoise.getChannelData(0);let prior=0;for(let i=0;i<samples.length;i++){prior=prior*.58+(Math.random()*2-1)*.42;samples[i]=prior}}
 const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();src.buffer=fruitNoise;
 const tower=kind.startsWith('tower-'),bomb=kind==='fruit-bomb'||kind==='tower-fall';filter.type=bomb||tower?'lowpass':'bandpass';filter.frequency.value=bomb?430:tower?720:2100;filter.Q.value=(bomb||tower)?.75:1.8;
 gain.gain.setValueAtTime(bomb?.55:tower?.40:.29,at);gain.gain.exponentialRampToValueAtTime(.001,at+(bomb?.17:tower?.12:.08));src.connect(filter).connect(gain).connect(bus);src.start(at);src.stop(at+(bomb?.18:tower?.13:.09));src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect()};
}
function sfx(kind='tap'){buzz(kind);if(!effects||!ctx||ctx.state!=='running')return;
 // Original short orchard UI sounds, not musical passages.
 if(kind.startsWith('orchard-')){
  const cue={'orchard-start':[230,680,.13,'triangle',.06],'orchard-go':[390,820,.10,'sine',.07],'orchard-turn':[400,310,.045,'triangle',.035],'orchard-eat':[520,900,.10,'sine',.07],'orchard-gold':[700,1450,.16,'sine',.08],'orchard-recipe':[450,1280,.20,'triangle',.075],'orchard-crash':[180,88,.14,'triangle',.06],'orchard-finish':[420,1400,.24,'sine',.08]}[kind];if(!cue)return;
  const [f,end,dur,wave,vol]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.009);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return
 }
 // Original brief laboratory effects; non-musical UI transients.
 if(kind.startsWith('oracle-')){
  const cue={'oracle-start':[240,790,.15,'triangle',.06],'oracle-draw':[330,680,.09,'sine',.07],'oracle-select':[450,390,.06,'triangle',.045],'oracle-hint':[620,980,.12,'sine',.065],'oracle-ok':[520,1450,.17,'sine',.08],'oracle-miss':[240,170,.13,'triangle',.055],'oracle-finish':[400,1600,.23,'sine',.08]}[kind];if(!cue)return;
  const [f,end,dur,wave,vol]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.009);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return
 }
 // Non-musical, original interface effects for Central.
 if(kind.startsWith('central-')){
  const cue={'central-start':[330,720,.14,'triangle',.065],'central-step':[420,530,.065,'sine',.045],'central-hint':[550,880,.11,'sine',.065],'central-ok':[480,1200,.17,'triangle',.06],'central-miss':[250,155,.14,'sine',.055],'central-finish':[410,1400,.23,'sine',.085]}[kind];if(!cue)return;
  const [f,end,dur,wave,vol]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.009);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return
 }
 // Original brief railway archive effects, no musical passage.
 if(kind.startsWith('train-')){
  const cue={'train-open':[190,620,.15,'triangle',.065],'train-clue':[290,790,.11,'sine',.06],'train-select':[490,360,.06,'triangle',.045],'train-hint':[590,1000,.12,'sine',.075],'train-correct':[430,1120,.17,'sine',.085],'train-miss':[230,130,.13,'triangle',.055],'train-finish':[390,1300,.23,'sine',.09]}[kind];if(!cue)return;
  const [f,end,dur,wave,vol]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.009);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return
 }
 // Quiet original workshop UI effects, not music.
 if(kind.startsWith('aurora-')){
  const cue={'aurora-stroke':[400,600,.07,'sine',.045],'aurora-save':[550,1150,.18,'sine',.085],'aurora-hit':[460,960,.14,'sine',.08],'aurora-miss':[200,120,.14,'triangle',.045],'aurora-star':[700,900,.075,'sine',.055],'aurora-finish':[440,1350,.24,'sine',.09]}[kind];if(!cue)return;
  const [f,end,dur,wave,vol]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.009);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return
 }
 // Distinct, non-musical UI transients for Turno de noche; honor effects and haptic settings.
 if(kind.startsWith('night-')){
  const cue={'night-turn':[450,300,.065,'triangle',.07],'night-package':[320,710,.10,'sine',.10],'night-delivery':[420,1150,.19,'sine',.12],'night-star':[880,1450,.10,'sine',.08],'night-impact':[170,75,.18,'triangle',.11],'night-boost':[190,800,.20,'sawtooth',.055],'night-go':[360,680,.10,'triangle',.09],'night-finish':[520,1420,.25,'sine',.11]}[kind];if(!cue)return;
  const [f,end,dur,wave,vol]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.009);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return
 }
 // Short original page/letter transients, separate from music.
 if(kind.startsWith('trivia-arena-')){
  const cue={'trivia-arena-go':[500,330,.08,'triangle',.08],'trivia-arena-gold':[540,1400,.16,'sine',.10],'trivia-arena-half':[630,300,.09,'triangle',.09],'trivia-arena-time':[700,1070,.12,'triangle',.08],'trivia-arena-hint':[580,1250,.12,'sine',.09],'trivia-arena-hit':[410,960,.15,'sine',.10],'trivia-arena-miss':[170,90,.15,'triangle',.07],'trivia-arena-finish':[580,1450,.23,'sine',.10]}[kind];if(!cue)return;
  const [f,end,dur,wave,vol]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.008);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return
 }
 if(kind.startsWith('fiesta-')){
  const cue={'fiesta-go':[420,1260,.13,'triangle',.10],'fiesta-tile':[650,430,.065,'triangle',.08],'fiesta-remove':[340,220,.06,'triangle',.07],'fiesta-hint':[550,1100,.12,'sine',.09],'fiesta-hit':[480,980,.16,'sine',.10],'fiesta-miss':[150,82,.15,'triangle',.07],'fiesta-finish':[480,1450,.23,'sine',.10]}[kind];if(!cue)return;
  const [f,end,dur,wave,vol]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.008);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return
 }
 if(kind.startsWith('scale-')){
  const cue={'scale-ready':[470,290,.08,'triangle',.10],'scale-place':[180,94,.08,'triangle',.11],'scale-remove':[350,210,.065,'triangle',.07],'scale-hint':[610,910,.13,'sine',.09],'scale-correct':[410,960,.15,'sine',.10],'scale-miss':[150,88,.15,'triangle',.07],'scale-finish':[470,1250,.23,'sine',.10]}[kind];if(!cue)return;
  const [f,end,dur,wave,vol]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.008);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return
 }
 if(kind.startsWith('chroma-')){
  const cue={'chroma-ready':[540,380,.08,'triangle',.08],'chroma-switch':[880,1100,.09,'triangle',.08],'chroma-hint':[570,1010,.13,'sine',.09],'chroma-correct':[390,880,.15,'sine',.10],'chroma-miss':[160,92,.15,'triangle',.07],'chroma-finish':[460,1190,.23,'sine',.10]}[kind];if(!cue)return;
  const [f,end,dur,wave,vol]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.008);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return
 }
 if(kind.startsWith('patterns-')){
  const cue={'patterns-piece':[480,390,.075,'triangle',.09],'patterns-hint':[510,840,.13,'sine',.09],'patterns-correct':[355,790,.14,'sine',.10],'patterns-miss':[155,90,.15,'triangle',.07],'patterns-finish':[430,1160,.23,'sine',.10]}[kind];if(!cue)return;
  const [f,end,dur,wave,vol]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.008);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return;
 }
 if(kind.startsWith('words-')){
  const cue={'words-letter':[920,550,.055,'triangle',.08],'words-erase':[440,230,.07,'triangle',.06],'words-hint':[650,1180,.11,'sine',.09],'words-correct':[410,960,.13,'sine',.11],'words-miss':[185,85,.15,'triangle',.07],'words-page':[480,320,.085,'triangle',.09],'words-book':[540,1320,.24,'sine',.10]}[kind];if(!cue)return;
  const [f,end,dur,wave,vol]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.008);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return;
 }
 // Original short non-musical investigation cues: scan, stamp, file latch and soft error.
 if(kind.startsWith('lupa-')){
  const cue={'lupa-scan':[1250,760,.13,'sine',.09],'lupa-stamp':[310,110,.11,'triangle',.12],'lupa-reject':[190,85,.14,'triangle',.07],'lupa-ready':[580,360,.075,'triangle',.10],'lupa-finish':[540,1080,.23,'sine',.10]}[kind];if(!cue)return;
  const [f,end,dur,wave,vol]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(vol,at+.008);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return;
 }

 if(['neon-slide','neon-crystal','neon-shield'].includes(kind)){
  const spec={'neon-slide':[410,160,.15,'triangle'],'neon-crystal':[980,1600,.12,'sine'],'neon-shield':[390,870,.22,'sine']}[kind],at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=spec[3];o.frequency.setValueAtTime(spec[0],at);o.frequency.exponentialRampToValueAtTime(spec[1],at+spec[2]*.88);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(.13,at+.009);g.gain.exponentialRampToValueAtTime(.001,at+spec[2]);o.connect(g).connect(bus);o.start(at);o.stop(at+spec[2]+.01);o.onended=()=>{o.disconnect();g.disconnect()};return;
 }
 // Individual, short non-musical light cues support auditory as well as visual memory.
 if(/^forest-light-[0-7]$/.test(kind)||kind==='forest-group'){
  const i=kind==='forest-group'?-1:Number(kind.at(-1)),at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain(),f=i<0?920:[310,460,610,760,1030,1250,1450,1750][i],dur=i<0?.18:.11;
  o.type=i%2===0?'sine':'triangle';o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(f*(i%2===0?1.14:.83),at+dur*.8);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(.16,at+.009);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.01);o.onended=()=>{o.disconnect();g.disconnect()};return;
 }
 if(kind.startsWith('bingo-')||kind.startsWith('bach-')||kind.startsWith('race-')||kind.startsWith('bowl-')||kind.startsWith('domino-')||kind.startsWith('pool-')||kind.startsWith('golf-')){
  // Short wooden/enamel taps, not musical notes; independent of the music mixer.
  const spec={'golf-strike':[.07,1500,.21,1],'golf-bank':[.045,620,.12,1],'golf-water':[.19,430,.22,3],'golf-portal':[.11,2600,.14,2],'golf-hole':[.16,1050,.23,3],'pool-hit':[.06,2200,.16,1],'pool-rail':[.04,670,.10,1],'pool-drop':[.13,980,.20,2],'pool-foul':[.11,360,.20,2],'pool-pocket':[.18,1700,.24,3],'domino-rival':[.045,1000,.10,1],'domino-play':[.10,1300,.28,2],'domino-draw':[.07,820,.18,1],'domino-pass':[.06,450,.13,1],'domino-round':[.16,1100,.24,3],'domino-win':[.22,1800,.27,4],'domino-start':[.15,900,.19,3],'bowl-roll':[.14,500,.18,1],'bowl-pins':[.19,1200,.29,3],'bowl-strike':[.26,1800,.32,4],'bowl-spare':[.20,1600,.25,3],'bowl-gutter':[.16,280,.22,1],'bowl-split':[.14,840,.22,2],'bowl-miss':[.07,450,.16,1],'bingo-ball':[.15,1050,.24,3],'bingo-mark':[.07,2200,.20,1],'bingo-line':[.16,1550,.24,2],'bingo-win':[.24,1800,.28,3],'bach-draw':[.13,1100,.22,2],'bach-stop':[.16,700,.26,3],'bach-submit':[.05,2500,.16,1],'bach-result':[.18,1550,.24,3],'race-jump':[.08,860,.14,1],'race-land':[.09,410,.22,1],'race-pad':[.13,1700,.25,2],'race-fall':[.19,310,.26,2],'race-checkpoint':[.13,2100,.19,2],'race-finish':[.20,1500,.28,3],'race-out':[.13,420,.19,1]}[kind];if(!spec)return;
  const [dur,hz,volume,count]=spec;
  for(let k=0;k<count;k++){const len=Math.ceil(ctx.sampleRate*dur/count),buffer=ctx.createBuffer(1,len,ctx.sampleRate),samples=buffer.getChannelData(0);for(let i=0;i<len;i++)samples[i]=(Math.random()*2-1)*Math.exp(-i/(len*.17));const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=buffer;f.type='bandpass';f.frequency.value=hz/(1+k*.14);f.Q.value=1.8;g.gain.value=volume/(1+k*.25);src.connect(f).connect(g).connect(bus);src.start(ctx.currentTime+k*.045);src.onended=()=>{src.disconnect();f.disconnect();g.disconnect()};}
  return;
 }

 if(kind.startsWith('cruci-')){
  const cues={'cruci-letter':[480,390,.055,'triangle'],'cruci-hint':[650,880,.13,'sine'],'cruci-check':[240,145,.12,'triangle'],'cruci-word':[540,900,.17,'sine'],'cruci-finish':[700,1100,.24,'triangle']},cue=cues[kind];if(!cue)return;const [f,end,dur,wave]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.85);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(.10,at+.006);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return;
 }
 if(kind.startsWith('ludo-')){
  const cues={'ludo-roll':[265,110,.16,'triangle'],'ludo-step':[480,320,.08,'triangle'],'ludo-goal':[640,1000,.20,'sine'],'ludo-block':[230,125,.13,'sine'],'ludo-finish':[580,1040,.28,'triangle']},cue=cues[kind];if(!cue)return;const [f,end,dur,wave]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.9);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(.11,at+.008);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return;
 }
 if(kind.startsWith('motor-')){
  const cues={'motor-impact':[145,48,.19,'triangle'],'motor-nitro':[96,380,.24,'sawtooth'],'motor-drift':[248,120,.16,'triangle'],'motor-jump':[180,440,.16,'sine'],'motor-crystal':[680,1120,.12,'sine'],'motor-power':[410,725,.18,'triangle'],'motor-near':[390,730,.1,'sine'],'motor-sector':[540,920,.15,'sine'],'motor-finish':[650,1140,.28,'triangle']},cue=cues[kind];if(!cue)return;
  const [f,end,dur,wave]=cue,at=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.9);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(kind==='motor-nitro'?.07:.115,at+.009);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return;
 }
 if(kind.startsWith('football-')){
  const cues={'football-shoot':[125,48,.16,'triangle'],'football-pass':[230,95,.09,'triangle'],'football-tackle':[175,70,.12,'square'],'football-lob':[280,520,.14,'sine'],'football-save':[420,170,.13,'triangle'],'football-goal':[580,880,.21,'triangle'],'football-whistle':[1800,1620,.18,'sine'],'football-sub':[650,460,.11,'sine']},cue=cues[kind];if(!cue)return;
  const [f,end,dur,wave]=cue,at=ctx.currentTime,g=ctx.createGain(),o=ctx.createOscillator();o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+dur*.9);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(kind==='football-whistle'?.055:kind==='football-tackle'?.075:.12,at+.008);g.gain.exponentialRampToValueAtTime(.001,at+dur);o.connect(g).connect(bus);o.start(at);o.stop(at+dur+.005);o.onended=()=>{o.disconnect();g.disconnect()};return;
 }

 if(kind.startsWith('art-')||kind.startsWith('gallery-')||kind.startsWith('blind-')){
  const f={'art-stroke':940,'art-erase':380,'art-step':720,'art-reveal':1120,'art-export':620,'gallery-rate':840,'gallery-submit':540,'gallery-vote-confirm':720,'gallery-award':1040,'blind-key':820,'blind-back':450,'blind-success':1180,'blind-miss':270,'blind-finish':1260,'blind-done':630}[kind];if(!f)return;
  const at=ctx.currentTime,g=ctx.createGain(),o=ctx.createOscillator();o.type='sine';o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(f*(['art-reveal','gallery-award','blind-success','blind-finish'].includes(kind)?1.7:kind==='gallery-submit'?1.25:.6),at+.09);g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(['art-stroke','blind-key'].includes(kind)?.035:.12,at+.006);g.gain.exponentialRampToValueAtTime(.001,at+.10);o.connect(g).connect(bus);o.start(at);o.stop(at+.105);o.onended=()=>{o.disconnect();g.disconnect()};return
 }
 const effectsFor={bowling:'roll',golf:'club',pool:'clack',hockey:'clack',domino:'clack',tower:'land',fruit:'slice',cross:'jump',floor:'jump'}
 if(['fruit-cut','fruit-double','fruit-combo','fruit-bomb','tower-land','tower-perfect','tower-milestone','tower-fall'].includes(kind))skillTransient(kind);
 if(kind==='stroke'||kind==='tap'&&['domino','tower','fruit','cross'].includes(scene))kind=effectsFor[scene]||kind
 const tunes={'retro-turn':[80],'retro-fruit':[76,83],'retro-gold':[72,79,88,95],'retro-star':[77,84,91],'retro-ice':[83,79,75],'retro-warning':[58,65,58],'retro-wall':[48,55],'retro-wrap':[70,82],'retro-crash':[52,43,34],'retro-level':[72,76,84,91],'retro-combo':[69,76,81,88,93],'gp-wall':[49,38,31],'gp-contact':[53,61],'gp-pass':[72,79,86],'gp-sector':[70],'gp-sector-best':[74,82],'hockey-hit':[47,69],'hockey-wall':[58],'hockey-goal':[72,81,86],'hockey-bank':[70,76,82,89],'hockey-serve':[67,80],'hockey-count':[64],'hockey-win':[72,76,83,91],'hockey-end':[63,58],'hockey-rally':[78,84,90],'cross-hop':[80,86],'cross-crash':[52,41,35],'cross-splash':[68,55,48],'cross-checkpoint':[72,79,88],'cross-finish':[74,81,90,98],'cross-return':[66,73],'serpent-turn':[82],'serpent-fruit':[76,84],'serpent-gold':[72,79,88,96],'serpent-hit':[53,44,36],'serpent-rival-hit':[69,77],'serpent-warning':[61,65,61],'serpent-wall':[50,57],'serpent-other':[73],'vote-select':[79],'vote-confirm':[72,79,84],'vote-reveal':[72,76,84,91],'vote-tie':[74,79,74,84],'vote-empty':[67,64],'odd-pick':[82],'odd-hit':[81,88],'odd-gold':[76,84,91,96],'odd-combo':[76,83,88],'odd-miss':[55,47],'odd-level':[69,76,84],'tower-align':[83],'tower-land':[43,57],'tower-perfect':[67,76,82],'tower-milestone':[72,79,84,91],'tower-fall':[52,43,31],'fruit-cut':[88,79],'fruit-double':[79,84,91],'fruit-combo':[74,81,86,91],'fruit-bomb':[49,38,30],'fruit-stage':[72,77,84],'fruit-star':[84,91,96],'crown-steal':[67,74,79,86],'crown-lost':[62,54,50],'crown-shift':[72,76],'crown-milestone':[72,76,81,84],'crown-countdown':[76,79],'floor-warning':[64,67],'floor-land':[55,72],'floor-fall':[57,45,33],'floor-distant':[45,38],'floor-collapse':[48,55,62,55],'floor-crack':[56,62],'bomb-tick':[76,88],'bomb-held-tick':[76,88],'bomb-blast':[46,36,28],'bomb-distant':[36,29],'bomb-pass':[74,81,69],dice:[52,70,49,79,62],clack:[49,58],roll:[33,36,34,31,30],club:[53,80],bite:[83,89],jump:[62,74],slice:[87,76],land:[48,36],tap:[79],count:[67],go:[72,79],correct:[72,76,79,84],wrong:[52,48],join:[72,79],stroke:[46,58],ludoExit:[60,67,76],ludoCapture:[43,52,67,84],hole:[72,79,84,88],win:[60,64,67,72,76,79,84,88],finish:[72,76,79]};const melody=tunes[kind]||tunes.tap;melody.forEach((n,i)=>{const t=ctx.currentTime+i*(kind==='win'?.115:.065);note(n,t,kind==='retro-turn'?.04:kind==='retro-wrap'?.065:kind==='retro-fruit'?.085:kind==='tap'?.055:kind==='cross-hop'?.06:kind==='serpent-turn'?.045:kind==='serpent-other'?.06:kind==='vote-select'?.065:kind==='odd-pick'?.045:kind==='odd-hit'?.085:kind==='fruit-cut'?.07:kind==='tower-align'?.045:kind==='win'?.42:.18,kind==='retro-turn'?.09:kind==='retro-wrap'?.12:kind==='serpent-turn'?.12:kind==='serpent-other'?.09:kind==='odd-pick'?.13:kind==='odd-hit'?.21:kind==='fruit-cut'?.16:kind==='tower-align'?.11:.3,['stroke','ludoCapture'].includes(kind)?'triangle':'sine');if(kind==='win')note(n-12,t,.45,.13,'triangle');});}
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden){stopGPMotor();ctx.suspend();}else ctx.resume().catch(()=>{});});
export const Audio={get gameContext(){return ctx},unlock,sfx,prize,gpEngine,setMusic(v){music=!!v;if(!music)stopPrize();save();soundtrack()},setHaptics(v){haptics=!!v;buzz('go');save()},get haptics(){return haptics},get enabled(){return music;},get effects(){return effects;},get volume(){return volume;},setEffects(v){effects=!!v;if(!effects)stopGPMotor();if(bus)bus.gain.setTargetAtTime(effects?volume*.3:0,ctx.currentTime,.015);save();},setScene(id){stopPrize();if(scene!==id)stopGPMotor();if(scene!==id){bombUrgent=false;crownUrgent=false;floorUrgent=false;fruitUrgent=false;towerUrgent=false;oddUrgent=false;}scene=id;updateMix();soundtrack()},setBombUrgency(v){const next=scene==='bomb'&&!!v;if(next===bombUrgent)return;bombUrgent=next;updateMix()},setCrownUrgency(v){const next=scene==='crown'&&!!v;if(next===crownUrgent)return;crownUrgent=next;updateMix()},setFloorUrgency(v){const next=scene==='floor'&&!!v;if(next===floorUrgent)return;floorUrgent=next;updateMix()},setFruitUrgency(v){const next=scene==='fruit'&&!!v;if(next===fruitUrgent)return;fruitUrgent=next;updateMix()},setTowerUrgency(v){const next=scene==='tower'&&!!v;if(next===towerUrgent)return;towerUrgent=next;updateMix()},setOddUrgency(v){const next=scene==='odd'&&!!v;if(next===oddUrgent)return;oddUrgent=next;updateMix()},setVolume(v){volume=Math.min(1,Math.max(0,+v||0));if(!volume)stopGPMotor();if(bus)bus.gain.setTargetAtTime(effects?volume*.3:0,ctx.currentTime,.04);updateMix();if(prizeGain)prizeGain.gain.value=volume*.3;soundtrack();save();},stop(){stopPrize();stopGPMotor();bombUrgent=false;crownUrgent=false;floorUrgent=false;fruitUrgent=false;towerUrgent=false;oddUrgent=false;scene="";updateMix();soundtrack()}};
window.GameAudio=Audio;
