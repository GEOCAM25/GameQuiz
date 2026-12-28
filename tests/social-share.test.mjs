import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {MODES} from '../arcade/catalog.mjs'
import {challengeURL,parseChallenge} from '../arcade/challenge.mjs'
import {cleanShareURL,roomInvitationURL,shareDestinations,tryNativeShare} from '../arcade/share.mjs'

const roots=['https://geocam25.github.io/GameQuiz/','https://gamequiz-copa-relampago-rs25.drysong32.chatgpt.site/']
test('Cada juego del catálogo conserva un enlace directo válido desde ambos sitios',()=>{
 for(const root of roots)for(const {id} of MODES){
   const generated=challengeURL(root+'?room=ABCDE&token=PRIVATE#home',id)
   assert.equal(new URL(generated).pathname,new URL(root).pathname)
   assert.equal(parseChallenge(generated).id,id)
   assert.deepEqual([...new URL(generated).searchParams.entries()],[['juego',id]])
   assert.equal(new URL(generated).hash,'')
 }
})
test('Compartir sala elimina cualquier otro parámetro e incluye únicamente el código',()=>{
 const url=roomInvitationURL('https://example.org/GameQuiz/?token=PRIVATE&juego=trivia&secret=xyz#home','abcde')
 assert.equal(url,'https://example.org/GameQuiz/?room=ABCDE')
 assert.equal(cleanShareURL('https://user:pass@example.org/?token=secret').href,'https://example.org/')
 assert.throws(()=>roomInvitationURL(roots[0],'ABC'))
 assert.throws(()=>cleanShareURL('javascript:alert(1)'))
})
test('Los enlaces de redes conservan palabras españolas, emojis, signos y la URL completa',()=>{
 const url=challengeURL(roots[0],'trivia'),text='¡Juguemos! ¿Quién gana? 🎮 1+1&2'
 const entries=shareDestinations({text,url})
 assert.deepEqual(entries.map(x=>x.id),['whatsapp','telegram','facebook','x'])
 const links=Object.fromEntries(entries.map(x=>[x.id,new URL(x.url)]))
 assert.equal(links.whatsapp.searchParams.get('text'),text+'\n'+url)
 assert.equal(links.telegram.searchParams.get('text'),text)
 assert.equal(links.telegram.searchParams.get('url'),url)
 assert.equal(links.facebook.searchParams.get('u'),url)
 assert.equal(links.x.searchParams.get('text'),text)
 assert.equal(links.x.searchParams.get('url'),url)
 assert.ok(entries.every(x=>x.url.startsWith('https://')))
 assert.throws(()=>shareDestinations({text,url:'javascript:alert(1)'}))
})
test('Compartir nativo: respeta cancelar, y ofrece alternativas si el dispositivo no lo soporta',async()=>{
 const payload={title:'GameQuiz',text:'¡Juega!',url:roots[0]}
 let received
 assert.equal(await tryNativeShare(payload,{share:async p=>received=p}),'shared')
 assert.deepEqual(received,payload)
 assert.equal(await tryNativeShare(payload,{share:async()=>{throw Object.assign(Error(),{name:'AbortError'})}}),'cancelled')
 assert.equal(await tryNativeShare(payload,{share:async()=>{throw Error('No disponible')}}),'fallback')
 assert.equal(await tryNativeShare(payload,{}),'fallback')
 assert.equal(await tryNativeShare(payload,{canShare:()=>false,share:()=>assert.fail('No debe llamar share')}),'fallback')
})

test('Las pantallas de resultados especiales ofrecen compartir sin salir del juego',()=>{
 for(const [file,id] of Object.entries({'pool-view':'pool','bowling-view':'bowling','football-view':'football','ludo-view':'ludo','duel-online-view':'duel-online','duel':'duel','pass-impostor':'impostor','crossword-club':'cruci'})){
  const code=readFileSync(new URL('../arcade/'+file+'.mjs',import.meta.url),'utf8')
  assert.ok(code.includes('data-dare="'+id+'"'),file)
 }
})

test('los clásicos tienen enlaces específicos sin códigos de salas ni tokens',async()=>{
 const {CLASSIC_GAMES,classicGameURL}=await import('../arcade/classic-share.mjs')
 for(const [id] of CLASSIC_GAMES){
  const u=new URL(classicGameURL('https://geocam25.github.io/GameQuiz/classic.html?sala=AAAA&token=private#here',id))
  assert.equal(u.pathname,'/GameQuiz/classic.html');assert.equal(u.search,'?clasico='+id);assert.equal(u.hash,'')
 }
})
