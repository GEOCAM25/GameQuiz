// Server-clock estimator used by Corta frutas, Torre imposible and Serpiente en línea. Timed requests contribute
// midpoint samples; unmeasured push events must not drag the estimate down
// on every incoming packet (which visibly jumps fruit on high-latency links).
export function fruitClockEstimate(previous,{serverNow,receivedAt,requestedAt}){
 if(!Number.isFinite(serverNow)||!Number.isFinite(receivedAt))return previous;
 const timed=Number.isFinite(requestedAt)&&requestedAt<=receivedAt,rtt=timed?receivedAt-requestedAt:null;
 const sample=serverNow-(timed?(requestedAt+receivedAt)/2:receivedAt);
 if(!previous||!Number.isFinite(previous.offset)||receivedAt<previous.at)return {offset:sample,at:receivedAt,rtt,measuredAt:timed?receivedAt:null};
 const measured=previous.measuredAt!==null&&receivedAt-previous.measuredAt<12000;
 if(!timed){
  if(measured)return {...previous,at:receivedAt};
  // A pushed server timestamp is a lower bound. Use the best recent lower
  // bound, not packet arrival jitter, with a large discontinuity reset.
  return {...previous,offset:Math.abs(sample-previous.offset)>1200?sample:Math.max(previous.offset,sample),at:receivedAt};
 }
 if(measured&&previous.rtt!==null&&rtt>previous.rtt+Math.max(75,previous.rtt*.75))return {...previous,at:receivedAt};
 const delta=sample-previous.offset;
 const offset=!measured||Math.abs(delta)>500?sample:previous.offset+Math.max(-55,Math.min(55,delta*.42));
 return {offset,at:receivedAt,rtt:measured?Math.min(previous.rtt??rtt,rtt):rtt,measuredAt:receivedAt};
}
