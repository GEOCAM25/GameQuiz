const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function launch(dx,dy){
 const pull=clamp(108/Math.max(1,Math.hypot(dx,dy)),0,1)
 return {vx:-dx*5*pull,vy:-Math.max(0,dy)*8.25*pull}
}
export function cluster(board,i,width=6){
 const color=board[i],seen=new Set()
 if(color==null)return []
 function add(j){
  if(j<0||j>=board.length||board[j]!==color||seen.has(j))return
  seen.add(j);add(j-width);add(j+width)
  if(j%width)add(j-1)
  if(j%width!==width-1)add(j+1)
 }
 add(i);return [...seen]
}
