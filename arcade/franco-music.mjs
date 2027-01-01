import {Audio} from './audio.mjs'

// Reuse the unlocked context. Track position follows the game, including
// when an interruption, pause, or freeze cuts the sound for a few beats.
const cache=new Map()
function load(ctx,name){
 if(!cache.has(name)){
  const clip=fetch('audio/franco-'+name+'.mp3').then(r=>{
   if(!r.ok)throw Error('audio')
   return r.arrayBuffer()
  }).then(bytes=>ctx.decodeAudioData(bytes)).catch(err=>{cache.delete(name);throw err})
  cache.set(name,clip)
 }
 return cache.get(name)
}
export function danceMusic(){
 let gain,node,started=0,buffer,silent=false,dead=false,context,song,applause,crowd,crowdGain
 function stopSong(){
  if(!node)return
  node.stop();node.disconnect();node=null
 }
 function stopCrowd(){
  if(!crowd)return
  crowd.stop();crowd.disconnect();crowd=null
 }
 function stop(){stopSong();stopCrowd()}
 function unlock(mode){
  Audio.setScene('');Audio.unlock()
  context=Audio.gameContext
  if(!context)return
  if(!gain){
   gain=context.createGain();gain.connect(context.destination)
   crowdGain=context.createGain();crowdGain.connect(context.destination)
   load(context,'publico').then(b=>{if(!dead)applause=b}).catch(()=>{})
  }
  const name=mode==='fiesta'||mode==='carnaval'?'fiesta':'pulso'
  if(song===name&&buffer)return
  stop();song=name;buffer=null;silent=false
  load(context,name).then(b=>{if(!dead&&song===name)buffer=b}).catch(()=>{if(song===name)silent=true})
 }
 function cheer(){
  if(dead||!applause||!Audio.effects||!Audio.volume||context.state!=='running')return
  stopCrowd()
  crowd=context.createBufferSource();crowd.buffer=applause
  crowdGain.gain.value=Audio.volume*.53
  crowd.connect(crowdGain);crowd.start()
 }
 function sync(elapsed,active){
  if(!gain||dead)return
  if(!Audio.effects||!Audio.volume||!active)stopCrowd()
  if(!active||!Audio.enabled||!Audio.volume||!buffer||context.state!=='running'){stopSong();return}
  const seconds=elapsed/1000
  if(node&&Math.abs((context.currentTime-started)-seconds)>.16)stopSong()
  if(!node){
   node=context.createBufferSource()
   node.buffer=buffer;node.loop=true;node.loopEnd=Math.min(buffer.duration,song==='fiesta'?66:32)
   node.connect(gain)
   started=context.currentTime-seconds
   node.start(0,seconds%node.loopEnd)
   gain.gain.value=0
  }
  const target=Audio.volume*.81
  if(Math.abs(gain.gain.value-target)>.006)gain.gain.setTargetAtTime(target,context.currentTime,.018)
 }
 return {unlock,sync,stop,cheer,get unavailable(){return silent},destroy(){dead=true;stop();gain?.disconnect();crowdGain?.disconnect()}}
}
