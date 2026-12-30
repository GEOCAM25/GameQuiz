import {esc,storage} from './ui.mjs'

const KEY='gq-expenses-v1', MAX_MONEY=999999999, MAX_PEOPLE=30, MAX_EXPENSES=100
const int=(value,max)=>Number.isSafeInteger(value)&&value>=0&&value<=max
const nameKey=s=>String(s).trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es-CL')
const money=new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0})
export const formatCLP=n=>money.format(n)
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)

export function parseCLP(value){
 const raw=String(value??'').trim().replace(/^\$\s*/,'')
 if(!/^\d+$/.test(raw)&&!/^\d{1,3}(?:\.\d{3})+$/.test(raw))throw Error('Escribe un monto entero en pesos chilenos, por ejemplo 12.500.')
 const n=Number(raw.replace(/\./g,''))
 if(!int(n,MAX_MONEY)||n===0)throw Error('El monto debe estar entre $1 y $999.999.999.')
 return n
}
export function expenseTotal(base,tipPercent=0){
 if(!int(base,MAX_MONEY)||!base||!int(tipPercent,100))throw Error('Monto o porcentaje de propina inválido.')
 return base+Math.floor((base*tipPercent+50)/100)
}
/** Apportion an integer total proportionately; extra pesos go to the largest
 * fractional remainder, tied by the original participant ordering. */
export function splitExpense(amount,participants){
 if(!int(amount,MAX_MONEY*2)||amount<=0||!Array.isArray(participants)||!participants.length||participants.length>MAX_PEOPLE)throw Error('Monto o participantes inválidos.')
 const ids=new Set(),valid=participants.map(p=>{
  if(typeof p?.id!=='string'||!p.id||ids.has(p.id)||!int(p.weight,100)||p.weight===0)throw Error('Cada parte debe tener un participante distinto y entre 1 y 100 partes.')
  ids.add(p.id);return {id:p.id,weight:p.weight}
 })
 const weightSum=valid.reduce((a,p)=>a+p.weight,0)
 const shares=valid.map((p,i)=>({id:p.id,amount:Math.floor(amount*p.weight/weightSum),remainder:(amount*p.weight)%weightSum,i}))
 const left=amount-shares.reduce((a,s)=>a+s.amount,0)
 const priority=[...shares].sort((a,b)=>b.remainder-a.remainder||a.i-b.i)
 for(let i=0;i<left;i++)priority[i].amount++
 return shares.map(({id,amount})=>({id,amount}))
}
export function settleBalances(balances){
 if(!Array.isArray(balances)||!balances.every(b=>typeof b?.id==='string'&&Number.isSafeInteger(b.balance))||balances.reduce((s,b)=>s+b.balance,0)!==0||new Set(balances.map(b=>b.id)).size!==balances.length)throw Error('Los saldos no están equilibrados.')
 const debt=balances.filter(b=>b.balance<0).map(b=>({id:b.id,remaining:-b.balance})).sort((a,b)=>b.remaining-a.remaining)
 const credit=balances.filter(b=>b.balance>0).map(b=>({id:b.id,remaining:b.balance})).sort((a,b)=>b.remaining-a.remaining)
 const transfers=[];let i=0,j=0
 while(i<debt.length&&j<credit.length){
  const d=debt[i],c=credit[j],amount=Math.min(d.remaining,c.remaining)
  transfers.push({from:d.id,to:c.id,amount});d.remaining-=amount;c.remaining-=amount
  if(!d.remaining)i++;if(!c.remaining)j++
 }
 return transfers
}
export function calculateExpenses(people,expenses){
 if(!Array.isArray(people)||people.length>MAX_PEOPLE||!Array.isArray(expenses)||expenses.length>MAX_EXPENSES)throw Error('Lista de gastos o personas no válida.')
 const ids=new Set(),names=new Set()
 const balances=people.map(p=>{
  const k=nameKey(p?.name??'')
  if(!p||typeof p.id!=='string'||!p.id||ids.has(p.id)||typeof p.name!=='string'||!k||p.name.length>40||names.has(k))throw Error('Revisa las personas: no puede haber nombres duplicados.')
  ids.add(p.id);names.add(k);return {id:p.id,name:p.name,paid:0,owed:0,balance:0}
 })
 const byId=new Map(balances.map(p=>[p.id,p]));let total=0
 const expenseIds=new Set()
 for(const e of expenses){
  if(!e||typeof e.id!=='string'||!e.id||expenseIds.has(e.id)||!byId.has(e.payer)||typeof e.label!=='string'||!e.label.trim()||e.label.length>80||!Array.isArray(e.participants)||e.participants.some(p=>!byId.has(p?.id)))throw Error('Hay un gasto con datos inválidos.')
  expenseIds.add(e.id)
  const amount=expenseTotal(e.amount,e.tipPercent??0),shares=splitExpense(amount,e.participants)
  byId.get(e.payer).paid+=amount;total+=amount
  for(const p of shares)byId.get(p.id).owed+=p.amount
 }
 for(const p of balances)p.balance=p.paid-p.owed
 return {total,balances,transfers:settleBalances(balances),expenseCount:expenses.length}
}
export function settlementSummary(people,expenses){
 const result=calculateExpenses(people,expenses),names=new Map(people.map(p=>[p.id,p.name]))
 return ['División de gastos · GameQuiz','Total: '+formatCLP(result.total)+' ('+expenses.length+' '+(expenses.length===1?'gasto':'gastos')+')','', 'Detalle por persona:',...result.balances.map(p=>p.name+': pagó '+formatCLP(p.paid)+' · le corresponde '+formatCLP(p.owed)),'','Para quedar a mano:',...(result.transfers.length?result.transfers.map(t=>names.get(t.from)+' → '+names.get(t.to)+': '+formatCLP(t.amount)):['Nadie debe transferir.']),'','Montos en pesos chilenos. Calculado con reparto de pesos enteros.'].join('\n')
}
function load(){
 const raw=storage.get(KEY,{people:[],expenses:[]})
 try{calculateExpenses(raw.people,raw.expenses);return {people:raw.people,expenses:raw.expenses}}catch{return {people:[],expenses:[]}}
}
export function renderExpensesTool(root){
 let data=load(),editId=null,destroyed=false,statusTimer=null
 const resetData=()=>{data={people:[],expenses:[]};save();editId=null}
 const save=()=>storage.set(KEY,data)
 const name=id=>data.people.find(p=>p.id===id)?.name||'Persona'
 const get=s=>root.querySelector(s)
 const status=(text,bad=false)=>{const s=get('#expenses-status');if(!s)return;clearTimeout(statusTimer);s.textContent=text;s.classList.toggle('error',bad);statusTimer=setTimeout(()=>{if(!destroyed&&root.contains(s))s.textContent=''},bad?6500:3600)}
 const margin=(n)=>n===0?'—':formatCLP(Math.abs(n))
 const participantList=(selected,weights)=>data.people.map((p,i)=>`<div class="expenses-member-select" style="--avatar:${i%5}"><label><input class="expenses-participates" type="checkbox" data-id="${esc(p.id)}" ${selected.has(p.id)?'checked':''}><span class="expenses-avatar">${esc(p.name.slice(0,1).toUpperCase())}</span><span class="expenses-check-name">${esc(p.name)}</span></label><label class="expenses-weight" hidden><span>Partes</span><input aria-label="Partes de ${esc(p.name)}" inputmode="numeric" type="number" data-weight="${esc(p.id)}" min="1" max="100" step="1" value="${weights.get(p.id)||1}"></label></div>`).join('')
 const balanceHTML=b=>`<li><span class="expenses-avatar">${esc(b.name[0].toUpperCase())}</span><div><b>${esc(b.name)}</b><small>Pagó ${formatCLP(b.paid)} · Parte ${formatCLP(b.owed)}</small></div><span class="expenses-balance ${b.balance<0?'negative':b.balance>0?'positive':'neutral'}"><b>${margin(b.balance)}</b><small>${b.balance<0?'Debe':b.balance>0?'Recibe':'Al día'}</small></span></li>`
 function render(){
  const current=data.expenses.find(e=>e.id===editId),selected=new Set(current?.participants.map(p=>p.id)||data.people.map(p=>p.id)),weights=new Map(current?.participants.map(p=>[p.id,p.weight])||[]),unequal=current?.participants.some(p=>p.weight!==1)||false
  const calc=calculateExpenses(data.people,data.expenses)
  root.innerHTML=`<section class="expenses-tool">
   <header class="expenses-hero"><div class="expenses-hero-art" aria-hidden="true">🪙</div><div><span class="expenses-kicker">ENTRE AMIGOS · CLP</span><h2>Dividir gastos</h2><p>Registra quién pagó, reparte al peso y descubre cómo quedar a mano.</p></div><span class="expenses-privacy">🔒 En tu dispositivo</span></header>
   <div class="expenses-overview"><div><span>Total compartido</span><strong>${formatCLP(calc.total)}</strong></div><div><span>Personas</span><strong>${data.people.length}</strong></div><div><span>Gastos</span><strong>${data.expenses.length}</strong></div></div>
   <div class="expenses-layout"><div class="expenses-main">
    <section class="expenses-card"><div class="expenses-heading"><span>1</span><div><h3>¿Quiénes participan?</h3><p>Agrega a tus amigos, uno por uno o separados por coma.</p></div></div>
    <form id="expenses-people-form" class="expenses-inline"><label class="expenses-grow"><span>Nombres</span><input id="expenses-person" class="input" placeholder="Ej. Ricardo, Vale, Nico" maxlength="1200" autocomplete="off" required></label><button class="btn btn-primary" type="submit">Agregar</button></form>
    <ul class="expenses-people">${data.people.map((p,i)=>`<li style="--avatar:${i%5}"><span class="expenses-avatar">${esc(p.name[0].toUpperCase())}</span><b>${esc(p.name)}</b><button type="button" class="expenses-remove" data-person-remove="${esc(p.id)}" aria-label="Quitar a ${esc(p.name)}">×</button></li>`).join('')}</ul>
    ${data.people.length?'': '<p class="expenses-empty">Agrega las personas que compartirán los gastos para comenzar.</p>'}</section>
    <section class="expenses-card"><div class="expenses-heading"><span>2</span><div><h3>${current?'Editar gasto':'Registrar un gasto'}</h3><p>${data.people.length?'Selecciona quién pagó y quiénes deben compartirlo.':'Primero agrega las personas.'}</p></div></div>
    <form id="expenses-form"><fieldset ${data.people.length?'':'disabled'}>
    <div class="expenses-field"><label for="expenses-label">Descripción</label><input id="expenses-label" class="input" placeholder="Ej. Comida, bencina, entradas…" maxlength="80" value="${esc(current?.label||'')}" required></div>
    <div class="expenses-grid"><div class="expenses-field"><label for="expenses-amount">Monto (CLP)</label><input id="expenses-amount" class="input" inputmode="numeric" placeholder="Ej. 24.990" value="${esc(current?.amount||'')}" required></div>
    <div class="expenses-field"><label for="expenses-tip">Propina (%)</label><input id="expenses-tip" class="input" inputmode="numeric" type="number" min="0" max="100" step="1" value="${current?.tipPercent??0}"></div></div>
    <div class="expenses-total-preview"><span>Total con propina</span><b id="expenses-preview">—</b></div>
    <div class="expenses-field"><label for="expenses-payer">¿Quién pagó?</label><select id="expenses-payer" class="input" required>${data.people.map(p=>`<option value="${esc(p.id)}" ${current?.payer===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div>
    <div class="expenses-participation"><b>¿Entre quiénes se reparte?</b><div class="expenses-select-actions"><button class="expenses-text" id="expenses-select-all" type="button">Todos</button><button class="expenses-text" id="expenses-select-none" type="button">Ninguno</button></div></div>
    <div class="expenses-members">${participantList(selected,weights)}</div>
    <label class="expenses-switch"><input type="checkbox" id="expenses-unequal" ${unequal?'checked':''}> Repartir en partes distintas</label>
    <p class="expenses-hint" id="expenses-weight-hint" hidden>Ej. 2 partes para quien pidió el doble y 1 parte para los demás.</p>
    <button class="btn btn-primary full" type="submit">${current?'Guardar cambios':'Agregar gasto'}</button>
    ${current?'<button class="btn btn-outline full" id="expenses-cancel-edit" type="button">Cancelar edición</button>':''}
    </fieldset></form></section>
    <section class="expenses-card expenses-history"><div class="expenses-heading"><span>3</span><div><h3>Gastos anotados</h3><p>${calc.expenseCount} ${calc.expenseCount===1?'registro':'registros'} guardados en este dispositivo</p></div></div>
    ${data.expenses.length?'<ul>'+data.expenses.map(e=>`<li><div><b>${esc(e.label)}</b><small>Pagó ${esc(name(e.payer))} · ${e.participants.length} ${e.participants.length===1?'persona':'personas'}${e.tipPercent?' · '+e.tipPercent+'% propina':''}</small><div class="expenses-expense-actions"><button class="expenses-text" type="button" data-edit-expense="${esc(e.id)}">Editar</button><button class="expenses-text" type="button" data-delete-expense="${esc(e.id)}">Quitar</button></div></div><strong>${formatCLP(expenseTotal(e.amount,e.tipPercent))}</strong></li>`).join('')+'</ul>':'<p class="expenses-empty">Todavía no has registrado ningún gasto.</p>'}
    </section></div>
    <aside class="expenses-side"><section class="expenses-card expenses-result"><div class="expenses-heading"><span>✓</span><div><h3>Cómo quedar a mano</h3><p>El cálculo se actualiza automáticamente.</p></div></div>
     ${!data.expenses.length?'<div class="expenses-state"><span aria-hidden="true">🧾</span><b>Todo al día</b><p>Agrega un gasto y verás a quién le corresponde transferir.</p></div>':calc.transfers.length?`<ul class="expenses-transfers">${calc.transfers.map(t=>`<li><span class="expenses-path"><b>${esc(name(t.from))}</b><span aria-hidden="true">→</span><b>${esc(name(t.to))}</b></span><strong>${formatCLP(t.amount)}</strong></li>`).join('')}</ul>`:'<div class="expenses-state"><span aria-hidden="true">🎉</span><b>¡Están a mano!</b><p>No hace falta transferir.</p></div>'}
     <p class="expenses-hint">Las transferencias son solo sugerencias: GameQuiz no mueve dinero.</p>
     <h4>Saldo por persona</h4><ul class="expenses-balances">${calc.balances.map(balanceHTML).join('')}</ul>
     <div class="expenses-actions"><button class="btn btn-primary" id="expenses-copy" type="button" ${data.expenses.length?'':'disabled'}>Copiar resumen</button><button class="btn btn-outline" id="expenses-share" type="button" ${data.expenses.length?'':'disabled'}>Compartir</button></div>
     <textarea id="expenses-fallback" class="input expenses-fallback" rows="5" readonly hidden aria-label="Resumen para copiar manualmente"></textarea>
     <p class="expenses-hint">Los pesos sobrantes por redondeo se asignan a las partes con mayor resto; en empate, por orden de la lista.</p>
    </section><div class="expenses-reset"><button class="expenses-text" id="expenses-reset" type="button" ${data.people.length?'':'disabled'}>🗑️ Borrar todos los gastos y personas</button></div></aside>
   </div><div id="expenses-status" class="expenses-status" role="status" aria-live="polite"></div></section>`
  bind()
 }
 function bind(){
  const form=get('#expenses-form'),tip=get('#expenses-tip'),amount=get('#expenses-amount'),unequal=get('#expenses-unequal')
  function preview(){
   try{const p=Number(tip.value||0);get('#expenses-preview').textContent=formatCLP(expenseTotal(parseCLP(amount.value),p))}
   catch{get('#expenses-preview').textContent='—'}
  }
  function updateMembers(){
   const show=unequal.checked
   get('#expenses-weight-hint').hidden=!show
   for(const row of root.querySelectorAll('.expenses-member-select')){
    const member=row.querySelector('.expenses-participates'),w=row.querySelector('.expenses-weight')
    w.hidden=!show||!member.checked;w.querySelector('input').disabled=!show||!member.checked
    row.classList.toggle('selected',member.checked)
   }
  }
  amount.oninput=tip.oninput=preview;preview()
  unequal.onchange=updateMembers;root.querySelectorAll('.expenses-participates').forEach(el=>el.onchange=updateMembers);updateMembers()
  for(const [id,checked] of [['expenses-select-all',true],['expenses-select-none',false]])get('#'+id).onclick=()=>{root.querySelectorAll('.expenses-participates').forEach(el=>el.checked=checked);updateMembers()}
  get('#expenses-people-form').onsubmit=e=>{
   e.preventDefault()
   try{
    const incoming=get('#expenses-person').value.split(/[,\n;]/).map(n=>n.trim()).filter(Boolean)
    if(!incoming.length)throw Error('Escribe al menos un nombre.')
    if(data.people.length+incoming.length>MAX_PEOPLE)throw Error('Puedes agregar hasta 30 personas.')
    const keys=new Set(data.people.map(p=>nameKey(p.name)))
    for(const text of incoming){
     if(text.length>40)throw Error('Usa nombres de hasta 40 caracteres.')
     if(keys.has(nameKey(text)))throw Error('El nombre '+text+' ya está en la lista.')
     keys.add(nameKey(text))
    }
    data.people.push(...incoming.map(n=>({id:uid(),name:n})));save();render();status('Personas agregadas.');get('#expenses-person').focus()
   }catch(err){status(err.message,true)}
  }
  form.onsubmit=e=>{
   e.preventDefault()
   try{
    if(!editId&&data.expenses.length>=MAX_EXPENSES)throw Error('Puedes guardar hasta 100 gastos.')
    const label=get('#expenses-label').value.trim(),payer=get('#expenses-payer').value
    if(!label||label.length>80)throw Error('Escribe una descripción del gasto.')
    const n=parseCLP(amount.value),p=Number(tip.value||0);expenseTotal(n,p)
    const members=Array.from(root.querySelectorAll('.expenses-participates:checked')).map(el=>{
     const weight=unequal.checked?Number(el.closest('.expenses-member-select').querySelector('[data-weight]').value):1
     return {id:el.dataset.id,weight}
    })
    if(!members.length)throw Error('Selecciona al menos una persona para repartir.')
    const expense={id:editId||uid(),label,amount:n,tipPercent:p,payer,participants:members}
    const next=editId?data.expenses.map(x=>x.id===editId?expense:x):[...data.expenses,expense]
    calculateExpenses(data.people,next);data.expenses=next;save();editId=null;render();status('Gasto guardado. El saldo se actualizó.')
   }catch(err){status(err.message,true)}
  }
  get('#expenses-cancel-edit')?.addEventListener('click',()=>{editId=null;render()})
  root.querySelectorAll('[data-person-remove]').forEach(b=>b.onclick=()=>{
   const id=b.dataset.personRemove
   if(data.expenses.some(e=>e.payer===id||e.participants.some(p=>p.id===id)))return status('La persona está en un gasto. Edita o quita primero ese registro.',true)
   data.people=data.people.filter(p=>p.id!==id);save();render();status('Persona quitada.')
  })
  root.querySelectorAll('[data-edit-expense]').forEach(b=>b.onclick=()=>{editId=b.dataset.editExpense;render();get('#expenses-label').focus();get('#expenses-form').scrollIntoView({block:'center',behavior:'instant'})})
  root.querySelectorAll('[data-delete-expense]').forEach(b=>b.onclick=()=>{
   if(!confirm('¿Quitar este gasto? Los saldos se volverán a calcular.'))return
   data.expenses=data.expenses.filter(e=>e.id!==b.dataset.deleteExpense);if(editId===b.dataset.deleteExpense)editId=null;save();render();status('Gasto quitado.')
  })
  async function copy(){
   if(!data.expenses.length)return
   const summary=settlementSummary(data.people,data.expenses)
   try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(summary);if(!destroyed)status('✓ Resumen copiado.')}catch{
    if(destroyed)return
    const field=get('#expenses-fallback');if(!field)return;field.hidden=false;field.value=summary;field.focus();field.select()
    status('Selecciona y copia el resumen manualmente.')
   }
  }
  get('#expenses-copy').onclick=copy
  get('#expenses-share').onclick=async()=>{
   if(!data.expenses.length)return
   try{if(typeof navigator.share==='function')await navigator.share({title:'División de gastos',text:settlementSummary(data.people,data.expenses)});else await copy()}
   catch(err){if(err?.name!=='AbortError')await copy()}
  }
  get('#expenses-reset').onclick=()=>{
   if(!confirm('¿Borrar todos los gastos y personas guardados en este dispositivo?'))return
   resetData();render();status('La lista está vacía.')
  }
 }
 render()
 return {destroy(){destroyed=true;clearTimeout(statusTimer)}}
}
