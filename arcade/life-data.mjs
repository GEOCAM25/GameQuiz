import {roomEndpoint} from './room-request.mjs'
import {WORLD_VITALS_1950_2100} from './life-vitals-wpp2024.mjs'

export const LIFE_WPP_SOURCE=Object.freeze({
 name:'Naciones Unidas, World Population Prospects 2024, Online Edition; procesado por Our World in Data',
 url:'https://population.un.org/wpp/',
 chartUrl:'https://ourworldindata.org/grapher/births-and-deaths-projected-to-2100',
 dataUrl:'https://ourworldindata.org/grapher/births-and-deaths-projected-to-2100.csv?tab=chart',
 coverage:'1950–2023: estimaciones; 2024–2100: proyección media de la ONU',
 methodology:'Las cifras diarias se aproximan dividiendo los totales anuales entre los días del año. No son registros exactos de nacimientos o muertes de una fecha concreta.'
})
export const WIKI_HISTORY_SOURCE=Object.freeze({name:'Wikipedia · efemérides (Wikifeeds)',url:'https://www.mediawiki.org/wiki/Wikifeeds_API',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/'})
const ES_MONTHS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']
const EN_MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December']
const leap=y=>y%4===0&&(y%100!==0||y%400===0)
const daysInMonth=(y,m)=>[31,leap(y)?29:28,31,30,31,30,31,31,30,31,30,31][m-1]
export function validLifeDay(month,day){return Number.isInteger(month)&&month>=1&&month<=12&&Number.isInteger(day)&&day>=1&&day<=daysInMonth(2000,month)}
export function calendarSource(month,day,lang='es'){
 if(!validLifeDay(month,day))return null
 return lang==='en'?'https://en.wikipedia.org/wiki/'+EN_MONTHS[month-1]+'_'+day:'https://es.wikipedia.org/wiki/'+day+'_de_'+ES_MONTHS[month-1]
}
function birthValid({year,month,day}={}){return Number.isInteger(year)&&year>=1&&year<=9999&&validLifeDay(month,day)&&day<=daysInMonth(year,month)}
function dateParts(date){return date instanceof Date?{year:date.getFullYear(),month:date.getMonth()+1,day:date.getDate()}:date}
function dayIndex(y,m,d){return d-1+Array.from({length:m-1},(_,i)=>daysInMonth(y,i+1)).reduce((a,b)=>a+b,0)}
export function worldVitalStats(year){
 if(!Number.isInteger(year)||year<1950||year>2100)return null
 const [births,deaths]=WORLD_VITALS_1950_2100[year-1950],days=leap(year)?366:365
 return {year,births,deaths,annualBirths:births,annualDeaths:deaths,birthsPerDay:Math.round(births/days),deathsPerDay:Math.round(deaths/days),days,projection:year>=2024,source:LIFE_WPP_SOURCE}
}
// Uses a uniform annual flow, not exact dates or live counters; interval excludes end day.
export function estimateLifeVitals(start,end=new Date()){
 end=dateParts(end)
 if(!birthValid(start)||!birthValid(end))return null
 const a=start.year*400+dayIndex(start.year,start.month,start.day),b=end.year*400+dayIndex(end.year,end.month,end.day)
 if(a>b||start.year<1950||end.year>2100)return null
 let births=0,deaths=0
 for(let y=start.year;y<=end.year;y++){
  const s=worldVitalStats(y),from=y===start.year?dayIndex(y,start.month,start.day):0,to=y===end.year?dayIndex(y,end.month,end.day):s.days
  births+=s.births*(to-from)/s.days;deaths+=s.deaths*(to-from)/s.days
 }
 return {births:Math.round(births),deaths:Math.round(deaths),projection:end.year>2024||(end.year===2024&&dayIndex(2024,end.month,end.day)>0),source:LIFE_WPP_SOURCE,method:'prorate-uniform-calendar-year'}
}
const apple=Object.freeze({year:2001,text:'Apple presentó el primer iPod, un reproductor de música digital portátil. Su venta comenzó el 10 de noviembre de ese año.',url:'https://www.apple.com/la/newsroom/2001/10/23Apple-Presents-iPod/',lang:'es',category:'Tecnología',source:'Apple · comunicado oficial'})
export function curatedLifeHistory(month,day){return month===10&&day===23?[{...apple}]:[]}
export function curatedLifeBirths(month,day){
 if(month!==10||day!==23)return [];
 return [
  {year:1940,text:'Pelé, futbolista brasileño que ganó tres Copas del Mundo.',url:'https://www.fifa.com/pt/articles/morre-pele-recordes-causos-historia-homenagem-fifa',lang:'es',category:'Nacimiento',source:'FIFA'},
  {year:1976,text:'Ryan Reynolds, actor canadiense conocido por sus películas de comedia y acción.',url:'https://www.canadaswalkoffame.com/inductees/ryan-reynolds/',lang:'es',category:'Nacimiento',source:"Canada’s Walk of Fame"},
  {year:1986,text:'Emilia Clarke, actriz británica reconocida por interpretar a Daenerys en Game of Thrones.',url:'https://catalogue.royalalberthall.com/Record.aspx?id=DS%2FUK%2F23176&src=CalmView.Persons',lang:'es',category:'Nacimiento',source:'Royal Albert Hall · archivo'}
 ]
}
const cleanText=value=>typeof value==='string'?value.trim().slice(0,600):''
// Do not return raw descriptions of violent acts. The date feature is not a catalog of attacks.
const sensitive=/\b(?:masacre|matanza|atentado|asesin(?:ato|ó|an|ados?|adas?)|terroris(?:ta|mo)|tiroteo|fusilamiento|ejecuci[oó]n|bombardeo|secuestro|guerra|bomb(?:a|as)|ataque|massacre|shooting|assassinat\w*|terror(?:ist|ism)|bomb\w*|airstrikes?|kill(?:ed|ing|s)?|murder\w*|gunfire|firearm\w*|attack\w*|war|execut\w*|hostage\w*)\b/i
// Labels are based only on explicit words in the published event. No inference about an exact premiere or invention.
export function lifeCategory(text){
 if(/\b(?:cine|pel[ií]cula|largometraje|film|movie|televisi[oó]n|television|televisiv[oa]|serie de (?:tv|televisi[oó]n)|tv series|c[oó]mics?|comic books?)\b/i.test(text))return 'Cine y TV'
 if(/\b(?:tecnolog[ií]a|technology|computador[ae]s?|computers?|software|internet|smartphone|tel[eé]fono(?:s)? m[oó]vil(?:es)?|mobile phones?|videojuegos?|video games?|microprocesador(?:es)?|microprocessors?|iPod)\b/i.test(text))return 'Tecnología'
 if(/\b(?:ciencia|science|cient[ií]fic[oa]s?|scientists?|descubri(?:miento|mientos|eron|ó)|discover(?:y|ed|ies)|astronom[ií]a|astronomy|astronomers?|astr[oó]nom[oa]s?|sat[eé]lites?|satellites?|observatorios?|observator(?:y|ies)|nasa)\b/i.test(text))return 'Ciencia'
 if(/\b(?:deportes?|sports?|f[uú]tbol|football|soccer|basketball|baloncesto|tenis|tennis|ol[ií]mpic[oa]s?|olympics?|marat[oó]n|marathon|baseball|b[eé]isbol)\b/i.test(text))return 'Deportes'
 if(/\b(?:museos?|museums?|teatro|theat(?:er|re)|literatura|literature|poetas?|poets?|novelas?|novels?|m[uú]sica|music|orquestas?|orchestras?|[oó]peras?|opera|pinturas?|paintings?)\b/i.test(text))return 'Cultura'
 return 'Historia'
}
function wikipediaUrl(raw,lang){try{const u=new URL(raw);return u.protocol==='https:'&&u.hostname===lang+'.wikipedia.org'&&u.pathname.startsWith('/wiki/')&&!u.username&&!u.password?u.href:null}catch{return null}}
function validYear(n){return Number.isInteger(n)&&n!==0&&n>=-10000&&n<=9999}
export function normalizeWikiFeed(data,month,day,lang='es'){
 if(!validLifeDay(month,day)||!['es','en'].includes(lang)||!data||typeof data!=='object')return null
 const sourceUrl=calendarSource(month,day,lang)
 const entries=(arr,category)=>Array.isArray(arr)?arr.slice(0,800).flatMap(item=>{
  const text=cleanText(item?.text),year=item?.year
  if(!text||!validYear(year)||sensitive.test(text))return []
  const url=(Array.isArray(item.pages)?item.pages.slice(0,10):[]).map(p=>wikipediaUrl(p?.content_urls?.desktop?.page,lang)).find(Boolean)||sourceUrl
  return [{year,text,url,lang,category:category==='Historia'?lifeCategory(text):category,source:'Wikipedia · '+(lang==='es'?'español':'inglés')}]
 }):[]
 const dedupe=list=>[...new Map(list.map(x=>[x.year+':'+x.text.toLocaleLowerCase(),x])).values()]
 const events=dedupe([...entries(data.selected,'Historia'),...entries(data.events,'Historia')]),births=dedupe(entries(data.births,'Nacimiento'))
 // Some feeds supply a selected birth in their selected event list.
 const birthTexts=new Set(births.map(x=>x.year+':'+x.text.toLocaleLowerCase()))
 const filtered=events.filter(x=>!birthTexts.has(x.year+':'+x.text.toLocaleLowerCase())&&!/^(?:nace\b|birth of\b|born\b)/i.test(x.text))
 return (filtered.length||births.length)?{events:filtered,births,lang,sourceUrl}:null
}
function safeEntries(value,lang,kind,month,day){
 if(!Array.isArray(value)||!['es','en'].includes(lang))return []
 return value.slice(0,1200).flatMap(item=>{
  const text=cleanText(item?.text)
  if(!text||!validYear(item?.year)||sensitive.test(text))return []
  return [{year:item.year,text,url:wikipediaUrl(item.url,lang)||calendarSource(month,day,lang),lang,category:kind==='Historia'?lifeCategory(text):kind,source:'Wikipedia · '+(lang==='es'?'español':'inglés')}]
 })
}
export function lifeHistoryResult(date,feeds=[],status='offline'){
 if(!birthValid(date))throw Error('Fecha inválida.')
 const {year,month,day}=date,curated=curatedLifeHistory(month,day),valid=Array.isArray(feeds)?feeds.slice(0,2).filter(x=>x&&['es','en'].includes(x.lang)):[]
 const es=valid.find(x=>x.lang==='es'),en=valid.find(x=>x.lang==='en')
 const lists=(feed,key,kind)=>safeEntries(feed?.[key],feed?.lang,kind,month,day)
 const esEvents=lists(es,'events','Historia'),enEvents=lists(en,'events','Historia'),esBirths=lists(es,'births','Nacimiento'),enBirths=lists(en,'births','Nacimiento')
 const dedupe=list=>[...new Map(list.map(x=>[x.year+':'+x.text.toLocaleLowerCase(),x])).values()]
 const fromES=esEvents.filter(x=>x.year===year),fromEN=enEvents.filter(x=>x.year===year)
 const exactCats=new Set(fromES.map(x=>x.category));const exactMatches=fromES.length?[...fromES,...fromEN.filter(x=>!exactCats.has(x.category))]:fromEN
 const exact=dedupe([...curated.filter(x=>x.year===year),...exactMatches.filter(x=>!(year===2001&&month===10&&day===23&&/\bipod\b/i.test(x.text)))])
 const esCats=new Set(esEvents.filter(x=>x.year!==year).map(x=>x.category));
 const same=esEvents.length?[...esEvents,...enEvents.filter(x=>x.year!==year&&!esCats.has(x.category))]:enEvents
 const sameDay=dedupe([...curated.filter(x=>x.year!==year),...same.filter(x=>x.year!==year&&!(month===10&&day===23&&x.year===2001&&/\bipod\b/i.test(x.text)))])
 const curatedBirths=curatedLifeBirths(month,day);
 const others=(esBirths.length?esBirths:enBirths).filter(x=>!curatedBirths.some(y=>y.year===x.year&&(/pel[eé]|edson arantes|ryan(?: rodney)? reynolds|emilia(?: [a-z]+)* clarke/i.test(x.text))));
 const births=dedupe([...curatedBirths,...others])
 const birthsExact=dedupe([...curatedBirths.filter(x=>x.year===year),...(esBirths.some(x=>x.year===year)?esBirths:enBirths).filter(x=>x.year===year&&!curatedBirths.some(y=>y.year===x.year&&(/pel[eé]|edson arantes|ryan(?: rodney)? reynolds|emilia(?: [a-z]+)* clarke/i.test(x.text))))])
 return {exact,sameDay,births,birthsExact,sourceUrl:calendarSource(month,day),sourceUrlEN:calendarSource(month,day,'en'),status:valid.length?status:'offline',lang:es?'es':en?'en':'es',attribution:WIKI_HISTORY_SOURCE}
}
export async function fetchLifeHistory(date,{fetcher=globalThis.fetch,location=globalThis.location,timeoutMs=17000}={}){
 if(!birthValid(date))throw Error('Fecha inválida.')
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs)
 try{
  // No birth year, name, or birth time leaves the device.
  const query=new URLSearchParams({month:String(date.month),day:String(date.day)})
  const response=await fetcher(roomEndpoint('life-history',location)+'?'+query,{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,headers:{Accept:'application/json'},cache:'no-store',redirect:'error'})
  if(!response.ok)throw Error('Fuentes no disponibles')
  const data=await response.json()
  if(!Array.isArray(data?.feeds))throw Error('Respuesta inválida')
  return lifeHistoryResult(date,data.feeds,'online')
 }catch{return lifeHistoryResult(date)}
 finally{clearTimeout(timer)}
}
