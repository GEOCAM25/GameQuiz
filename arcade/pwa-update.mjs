// Activating a complete service worker and reloading the current view are
// distinct operations: never throw a player out of an active round or editor.
const idleViews=new Set(['home','games','multi','progress','help']);
export function canAutoApplyUpdate({view,room=false,localRoom=false,dialogOpen=false,hidden=false,pulsePhase=null,editing=false}={}){
 if(room||localRoom||dialogOpen||hidden||editing)return false;
 if(idleViews.has(view))return true;
 return view==='feel'&&pulsePhase==='intro';
}
export function updateMessage({view}={}){return view==='feel'?'Actualización lista. Abre Menú → Actualizar GameQuiz cuando acabes.':'Actualización lista. Se aplicará al volver al inicio.'}
