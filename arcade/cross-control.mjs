// Cardinal joystick: small drift is neutral, diagonal jitter retains its last axis.
export function crossStickDirection(x,y,previous=null){
 if(!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)<.19)return null;
 const ax=Math.abs(x),ay=Math.abs(y);
 if(Math.abs(ax-ay)<.15&&previous){if((previous==='left'&&x<0)||(previous==='right'&&x>0)||(previous==='up'&&y<0)||(previous==='down'&&y>0))return previous;}
 return ax>ay?(x>0?'right':'left'):(y>0?'down':'up');
}
// Clearing a steering hold at neutral also clears its buffered jump. A
// second thumb using buttons keeps its own hold.
export function crossStickTransition(x,y,held,queued,cancel=false){
 const dir=cancel?null:crossStickDirection(x,y,held?.dir);
 if(dir)return {dir,held,queued};
 return {dir:null,held:held?.id==='stick'?null:held,queued:cancel||held?.id==='stick'?null:queued};
}
export function crossRenderProfile({width=720,dpr=1,memory=null,cores=null,reduced=false}={}){
 const low=(Number.isFinite(memory)&&memory>0&&memory<=2)||(Number.isFinite(cores)&&cores>0&&cores<=2);
 const logical=Number.isFinite(width)&&width>0?width:720,ratio=Number.isFinite(dpr)&&dpr>0?dpr:1;
 const scale=Math.max(1,Math.min(low?1.15:1.85,logical*ratio/720));
 return {scale:Math.round(scale*100)/100,interval:low||reduced?32:16};
}
// A map swipe corresponds to one cardinal jump. A held joystick, not repeated
// pointer movement during a swipe, is the explicit continuous input.
export function crossSwipeDirection(dx,dy,threshold=22){if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.max(Math.abs(dx),Math.abs(dy))<threshold)return null;return Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up'}
export function crossMoveCue(preview,ready=true){return !ready?'wait':!preview?'blocked':preview.safe?'safe':'danger'}
