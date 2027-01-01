import {opposite} from './franco-party.mjs'
// Short accessible rehearsal for each Carnaval challenge. Untimed and
// disconnected from scores, resources, leaderboards and the live dance clock.
export const demos=[
 {kind:'spotlight',name:'Atrapa la luz',hint:'Toca la misma flecha que ves iluminada.',moves:[{shown:0,answer:0},{shown:3,answer:3}]},
 {kind:'traffic',name:'Semáforo musical',hint:'Verde: toca la flecha. Rojo: usa Esperar, sin tocar flechas.',moves:[{shown:1,answer:1,green:true},{shown:2,answer:'wait',green:false},{shown:3,answer:3,green:true}]},
 {kind:'mirror',name:'Espejo de Franco',hint:'Haz lo contrario: izquierda ↔ derecha, arriba ↔ abajo.',moves:[{shown:0,answer:opposite(0)},{shown:1,answer:opposite(1)},{shown:3,answer:opposite(3)}]},
 {kind:'finale',name:'Gran coreografía',hint:'Sigue los pasos uno por uno. En la fiesta irán al ritmo de la música.',moves:[{shown:2,answer:2},{shown:1,answer:1},{shown:0,answer:0},{shown:3,answer:3}]}
]
export const training=()=>({lesson:0,step:0,done:false,feedback:'',attempts:0,hits:0})
export function demoCurrent(g){
 if(!g||g.done)return null
 const lesson=demos[g.lesson],move=lesson?.moves[g.step]
 return lesson&&move?{lesson,move}:null
}
export function demoAction(g,value){
 const cur=demoCurrent(g)
 if(!cur||!(value==='wait'||Number.isInteger(value)&&value>=0&&value<4))return false
 g.attempts++
 if(value!==cur.move.answer){
  g.feedback=cur.lesson.kind==='traffic'&&cur.move.green===false?'Rojo: espera, no toques la flecha.':cur.lesson.kind==='mirror'?'Observa la flecha y elige la contraria.':'Prueba la misma flecha.'
  return false
 }
 g.hits++;g.feedback='¡Eso es!'
 if(++g.step>=cur.lesson.moves.length){
  g.step=0
  if(++g.lesson>=demos.length){g.done=true;g.feedback='¡Ya estás listo para el Carnaval!'}
  else g.feedback='¡Reto aprendido! Sigue con el siguiente.'
 }
 return true
}
