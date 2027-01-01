import {avatarThumbnail} from './characters.mjs'
import {pulseCreator} from './pulse-list.mjs'
// Each editorial profile keeps its portrait when the order of the feed changes.
const portraits={
 hoops:0,tv:10,reef:32,cake:20,cross:3,gems:24,meadow:16,fireflies:7,neon:31,aurora:8,
 retro:9,odd:18,radio:11,fruit:2,casefile:23,road:17,tower:28,luck:13,central:1,crown:5,
 floor:15,bomb:26,'maestro-frio':25,'party-quick':21,'balance-quick':4,'impostor-quick':34,
 'duel-online':38,trivia:37,numbers:29,sequence:6,stroop:33,words:36,memory:19,snake:35,
 'sliding-puzzle':22,'eco-sort':12,reaction:14,calculator:27,converter:39,'date-counter':30
}
export function channelFor(id){
 return {...pulseCreator(id),image:id==='zumba'?'arcade/media/franco-cara.webp':id==='penales'?'arcade/media/pulso-penales.svg':id==='pizza'?'arcade/media/pulso-pizza.svg':id==='reaction'?'arcade/media/orbita-logo.webp':id==='impostor-quick'?'arcade/media/lupa-badge.webp':id==='words'?'arcade/media/words-flash-icon-logo.webp':id==='sequence'?'arcade/media/patterns-icon-logo.webp':id==='stroop'?'arcade/media/chroma-icon-logo.webp':id==='balance-quick'?'arcade/media/scale-icon-logo.webp':avatarThumbnail({character:'c'+portraits[id]})}
}
