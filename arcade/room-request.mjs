// GitHub Pages only serves files. Use the published room service for this
// specific deployment, leaving local Node and other deployments independent.
export const gameSite='https://gamequiz-copa-relampago-rs25.drysong32.chatgpt.site'
export function onPages(location=globalThis.location){
 return location?.origin==='https://geocam25.github.io'&&/^\/GameQuiz(?:\/|$)/i.test(location.pathname)
}
export function roomEndpoint(path,location=globalThis.location){
 return (onPages(location)?gameSite+'/':'')+'api/'+path
}
// A room request is its own availability check. Avoid a separate health
// gate and use AbortController instead of Safari-version-dependent timeout().
export async function roomRequest(path,data,auth,{fetcher=globalThis.fetch,timeoutMs=12000,location=globalThis.location}={}){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),timeoutMs);
 try{
  let response;
  try{
   response=await fetcher(roomEndpoint(path,location),{credentials:'omit',redirect:'error',method:data?'POST':'GET',headers:{...(data?{'Content-Type':'application/json'}:{}),...(auth?{Authorization:'Bearer '+auth}:{})},body:data?JSON.stringify(data):undefined,signal:controller.signal,cache:'no-store'});
  }catch(e){
   throw Object.assign(new Error(controller.signal.aborted?'La conexión demoró demasiado. Vuelve a intentarlo.':'No pudimos conectar con la sala. Revisa tu conexión e inténtalo de nuevo.'),{transport:true});
  }
  let result;
  try{result=await response.json();}catch{
   throw Object.assign(new Error(controller.signal.aborted?'La conexión demoró demasiado. Vuelve a intentarlo.':'El servidor no respondió correctamente. Vuelve a intentarlo.'),{status:response.status,transport:true});
  }
  if(!response.ok)throw Object.assign(new Error(result?.error||'No se pudo completar la acción.'),{status:response.status,code:result?.code,data:result});
  if(!result||typeof result!=='object')throw new Error('El servidor no respondió correctamente. Vuelve a intentarlo.');
  if((path==='create'||path==='join')&&(!result.token||!result.state?.code))throw new Error('La sala no se confirmó. Vuelve a intentarlo.');
  return result;
 }finally{clearTimeout(timer);}
}

// A copied invitation is intentional navigation, not a request to silently
// reconnect to an unrelated previous room. Normalize the codes before comparing.
export function roomInviteChoice(saved,invite,online=true){
 const code=value=>String(value??'').trim().toUpperCase();
 const next=code(invite),previous=code(saved?.code);
 if(!online)return 'offline';
 if(!saved?.token)return next?'join':'home';
 return /^[A-Z0-9]{5}$/.test(next)&&next!==previous?'choose':'restore';
}
