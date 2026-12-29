import {renderSecretSantaRecipient} from './secret-santa.mjs'
const host=document.getElementById('secret-santa-root')
const render=()=>{
 const page=document.createElement('div')
 host.replaceChildren(page)
 renderSecretSantaRecipient(page)
}
window.addEventListener('hashchange',render)
window.addEventListener('pagehide',()=>{host.replaceChildren()})
window.addEventListener('pageshow',event=>{if(event.persisted)render()})
render()
