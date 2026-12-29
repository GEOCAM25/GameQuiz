export const $=s=>document.querySelector(s);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
 tools:'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h4v4h-6z"/>',
 home:'<path d="M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
 cup:'<path d="M6 4h12v6a6 6 0 0 1-12 0ZM6 6H2q0 7 5 7M18 6h4q0 7-5 7M12 16v5m-5 0h10"/>',
 ticket:'<path d="M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6ZM15 6v2m0 3v2m0 3v2"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 star:'<path d="m12 2 3 6.4 7 1-5 5 1.2 7L12 18l-6.2 3.4 1.2-7-5-5 7-1Z"/>',
 muted:'<path d="m11 4-5 4H3v8h3l5 4V4Zm5 5 6 6m0-6-6 6"/>',
 heart:'<path d="M12 21 3.5 12a5.5 5.5 0 0 1 8.5-7 5.5 5.5 0 0 1 8.5 7Z"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
 flame:'<path d="M13 2c1 6-6 7-4 12-3-1-3-4-3-4-7 12 12 16 14 5 1-6-4-10-7-13Z"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',gamepad:'<path d="M7 7h10c3 0 4 4 4 8s-3 5-5 1H8c-2 4-5 3-5-1S4 7 7 7Z"/><path d="M6 11h4m-2-2v4m7-1h.1m3-2h.1"/>',users:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M17 5a3 3 0 0 1 0 6m1 4a5 5 0 0 1 3 5"/>',mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>',chart:'<path d="M3 3v18h18M7 16v-4m5 4V7m5 9V4"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1.5 1-1.5 1-1.5 3m0 3h.01"/>',volume:'<path d="m11 4-5 4H3v8h3l5 4V4Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',sparkles:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3ZM20 1v4m-2-2h4"/>',arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',play:'<path d="m8 4 12 8-12 8V4Z"/>',brain:'<path d="M12 4c-5-4-9 2-6 5-5 3-2 10 3 9 0 4 3 3 3 0V4Zm0 0c5-4 9 2 6 5 5 3 2 10-3 9 0 4-3 3-3 0M7 10l2 2m8-2-2 2"/>',orbit:'<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-35 12 12)"/>',layers:'<path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',letters:'<path d="m3 20 6-16 6 16M5 14h8m5-4h4m-2-3v13"/>',puzzle:'<path d="M3 3h6v3a3 3 0 0 0 6 0V3h6v6h-3a3 3 0 0 0 0 6h3v6h-6v-3a3 3 0 0 0-6 0v3H3V3Z"/>',zap:'<path d="m13 2-9 12h7l-1 8 10-13h-7l1-7Z"/>'};
export const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name]||paths.sparkles}</svg>`;
export function icons(root=document){root.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));}
let toastTimer;export function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4200);}
export function modal(title,body){const d=$('#dialog');$('#dialog-content').innerHTML=`<div class="modal-body"><div class="modal-top"><h2 id="modal-title">${esc(title)}</h2><button id="close-dialog" aria-label="Cerrar">×</button></div>${body}</div>`;$('#close-dialog').onclick=()=>d.close();if(!d.open)d.showModal();return d;}
export const storage={get(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}},set(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}},remove(key){try{localStorage.removeItem(key);}catch{}}};
export function download(name,text,type='text/plain'){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
