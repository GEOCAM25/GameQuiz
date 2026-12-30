// Cardinal joystick: small drift is neutral, diagonal jitter retains its last axis.
export function crossStickDirection(x,y,previous=null){
 if(!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)<.19)return null;
 const ax=Math.abs(x),ay=Math.abs(y);
 if(Math.abs(ax-ay)<.15&&previous){if((previous==='left'&&x<0)||(previous==='right'&&x>0)||(previous==='up'&&y<0)||(previous==='down'&&y>0))return previous;}
 return ax>ay?(x>0?'right':'left'):(y>0?'down':'up');
}
