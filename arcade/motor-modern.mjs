// Costa Nitro v2 extended control encoding. Legacy 0–8 replay identically.
export const MOTOR_RULES=2;
export const MOTOR_DIFFICULTIES=Object.freeze({easy:'Paseo',normal:'Carrera',hard:'Experto'});
export const MOTOR_WEATHER=Object.freeze({clear:{name:'Soleado',icon:'☀️'},rain:{name:'Lluvia',icon:'🌧️'},sunset:{name:'Atardecer',icon:'🌅'}});
export function motorRules(v){return v===MOTOR_RULES?MOTOR_RULES:1}
export function motorDifficulty(v){return Object.hasOwn(MOTOR_DIFFICULTIES,v)?v:'normal'}
export function motorWeather(v){return Object.hasOwn(MOTOR_WEATHER,v)?v:'clear'}
export function motorControl({direction=0,nitro=false,power=false,brake=false,drift=false}={},rules=MOTOR_RULES){
 const steer=Math.max(-1,Math.min(1,Math.round(Number(direction)||0)))+1;
 return (steer+(power?6:rules===MOTOR_RULES&&brake?9:rules===MOTOR_RULES&&drift?12:nitro?3:0)).toString(36)
}
export function motorDecode(value){return typeof value==='string'?parseInt(value,36):Number(value)}
export function motorKeysValid(keys,rules=1){return typeof keys==='string'&&(rules===MOTOR_RULES?/^[0-9a-e]+$/:/^[0-8]+$/).test(keys)}
export function motorSector(length,index){return Math.floor(length*(index+1)/3)}
// Live rankings compare both drivers at the frame the relay actually verified.
// Rendering interpolation intentionally lags and must never decide race position.
export function motorLiveOrder(run,remote,zByFrame){
 let place=1,gap=Infinity,known=0;
 for(const r of remote.values()){
  if(!r||!Number.isInteger(r.f)||r.f<0||!Number.isFinite(r.z))continue;known++;
  if(run.finish){if(r.finish&&r.finish<run.finish)place++;continue}
  if(r.finish){place++;continue}
  const local=r.f<=run.f?(zByFrame[Math.min(r.f,zByFrame.length-1)]??run.z):run.z;
  const rival=r.f>run.f?Math.max(0,r.z-Math.min(12,r.f-run.f)*(r.speed||0)*Math.cos(r.yaw||0)):r.z;
  const delta=rival-local;if(delta>.15){place++;gap=Math.min(gap,delta)}
 }
 return {place,gap:Number.isFinite(gap)?gap:null,known}
}
// Scale the real road centerline into a compact schematic, preserving aspect.
export function motorRouteMap(track,width=132,height=96){
 const pts=track?.points;if(!Array.isArray(pts)||pts.length<2)return null;
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 for(const p of pts){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z)}
 const scale=Math.min((width-16)/Math.max(1,maxX-minX),(height-16)/Math.max(1,maxZ-minZ)),ox=(width-(maxX-minX)*scale)/2-minX*scale,oy=(height-(maxZ-minZ)*scale)/2-minZ*scale
 const pointAt=distance=>{const p=pts[Math.max(0,Math.min(pts.length-1,Math.round(distance)||0))];return {x:+(p.x*scale+ox).toFixed(2),y:+(p.z*scale+oy).toFixed(2)}};
 const indices=[];for(let i=0;i<pts.length-1;i+=9)indices.push(i);indices.push(pts.length-1)
 const path=indices.map((k,i)=>{const p=pointAt(k);return (i?'L':'M')+p.x+' '+p.y}).join(' ')
 return {path,pointAt,width,height}
}
