// Lightweight, bounded snapshots around whole strokes, not every pointer event.
export function artHistory(initial=[],limit=30){
 let lines=initial.slice(),past=Array.from({length:Math.min(limit,initial.length)},(_,i)=>initial.slice(0,Math.max(0,initial.length-limit)+i)),future=[],active=false
 const remember=()=>{
   past.push(lines.slice());if(past.length>limit)past.shift()
   future=[]
 }
 return {
   get lines(){return lines},
   get canUndo(){return !active&&past.length>0},
   get canRedo(){return !active&&future.length>0},
   begin(stroke){if(active)return false;remember();lines.push(stroke);active=true;return true},
   extend(point){if(active)lines[lines.length-1]+=point},
   end(){active=false},
   clear(){if(active||!lines.length)return false;remember();lines=[];return true},
   undo(){if(active||!past.length)return false;future.push(lines.slice());lines=past.pop();return true},
   redo(){if(active||!future.length)return false;past.push(lines.slice());lines=future.pop();return true}
 }
}
export function artPoint(x,y){
 const enc=n=>Math.max(0,Math.min(255,Math.round(n*255))).toString(16).padStart(2,'0')
 return enc(x)+enc(y)
}
