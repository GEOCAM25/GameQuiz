import test from 'node:test'
import assert from 'node:assert/strict'
import {worldVitalStats,estimateLifeVitals,lifeHistoryResult,normalizeWikiFeed,fetchLifeHistory,calendarSource,lifeCategory} from '../arcade/life-data.mjs'
import {lifeHistoryAPI} from '../hosting/life-history.mjs'
import {WORLD_VITALS_1950_2100} from '../arcade/life-vitals-wpp2024.mjs'
const page=(text,year,url='https://es.wikipedia.org/wiki/Test')=>({text,year,pages:[{content_urls:{desktop:{page:url}}}]})
test('WPP data spans 1950–2100 with historical estimates and explicit projections',()=>{
 assert.equal(WORLD_VITALS_1950_2100.length,151)
 assert.equal(worldVitalStats(1949),null);assert.equal(worldVitalStats(2101),null)
 assert.equal(worldVitalStats(1950).births,91823940)
 assert.equal(worldVitalStats(2023).deaths,61651610)
 assert.equal(worldVitalStats(2023).projection,false)
 assert.equal(worldVitalStats(2024).projection,true)
 assert.equal(worldVitalStats(2026).births,132503470)
 assert.equal(worldVitalStats(2100).deaths,122922340)
 assert.match(worldVitalStats(2026).source.name,/Naciones Unidas/)
})
test('cumulative vital estimates prorate calendar years, account for leap years, never extrapolate',()=>{
 const a={year:2000,month:1,day:1},b={year:2001,month:1,day:1}
 const s=worldVitalStats(2000)
 assert.equal(s.days,366)
 assert.equal(estimateLifeVitals(a,b).births,s.births)
 assert.equal(estimateLifeVitals(a,{year:2000,month:1,day:2}).births,Math.round(s.births/366))
 assert.equal(estimateLifeVitals({year:1940,month:1,day:1},b),null)
 assert.equal(estimateLifeVitals(b,a),null)
 assert.equal(estimateLifeVitals({year:2001,month:2,day:29},b),null)
})
test('offline curated exact iPod introduction distinguishes introduction and retail availability',()=>{
 const r=lifeHistoryResult({year:2001,month:10,day:23})
 assert.equal(r.status,'offline');assert.equal(r.exact.length,1);assert.match(r.exact[0].text,/presentó el primer iPod/)
 assert.match(r.exact[0].url,/apple\.com\/la\/newsroom\/2001\/10\/23/)
 assert.equal(lifeHistoryResult({year:2004,month:10,day:23}).exact.length,0)
 assert.equal(lifeHistoryResult({year:2004,month:10,day:23}).sameDay[0].year,2001)
 assert.equal(lifeHistoryResult({year:2004,month:3,day:12}).sameDay.length,0)
 assert.equal(calendarSource(2,29),'https://es.wikipedia.org/wiki/29_de_febrero')
})
test('feed normalizes safe source, validates event year and removes violence and repeated content',()=>{
 const valid=page('Un avance científico',2004),mal=page('Un avance anterior',1990,'https://example.invalid/secret'),violent=page('Un tiroteo dejó varias víctimas',2004)
 const r=normalizeWikiFeed({selected:[valid],events:[valid,mal,violent,page('Invalid','2000')],births:[page('Persona famosa',2004)]},3,12)
 assert.equal(r.events.length,2);assert.equal(r.events[1].url,calendarSource(3,12))
 assert.equal(r.births[0].category,'Nacimiento')
 const h=lifeHistoryResult({year:2004,month:3,day:12},[r],'online')
 assert.equal(h.exact[0].year,2004);assert.equal(h.sameDay[0].year,1990);assert.equal(h.birthsExact[0].year,2004)
})
test('category labels derive from explicit terms rather than invented context',()=>{
 assert.equal(lifeCategory('Se presenta una película'),'Cine y TV')
 assert.equal(lifeCategory('Se descubre un nuevo satélite'),'Ciencia')
 assert.equal(lifeCategory('Introducción de un microprocesador'),'Tecnología')
 assert.equal(lifeCategory('Partido de fútbol'),'Deportes')
 assert.equal(lifeCategory('Se inaugura un museo'),'Cultura')
 assert.equal(lifeCategory('Elecciones nacionales'),'Historia')
})
test('language fallback remains labeled English and exact dates never conflate years',()=>{
 const es=normalizeWikiFeed({events:[page('Historia',1901)]},2,12,'es')
 const en=normalizeWikiFeed({events:[page('Another event',2001,'https://en.wikipedia.org/wiki/Other')]},2,12,'en')
 const h=lifeHistoryResult({year:2001,month:2,day:12},[es,en],'online')
 assert.equal(h.exact[0].lang,'en');assert.equal(h.sameDay[0].lang,'es')
 assert.equal(h.sameDay[0].year,1901)
})
test('proxy validates only month/day, calls fixed Wikipedia origin, and caches public data',async()=>{
 const calls=[],fetcher=async(url,options)=>{calls.push([url,options]);return Response.json({events:[page('Historia',2001)]})}
 const get=query=>lifeHistoryAPI(new Request('https://gamequiz.example/api/life-history?'+query),fetcher)
 assert.equal((await get('month=2&day=30')).status,400)
 assert.equal((await get('month=4&day=12&year=2001')).status,400)
 assert.equal(calls.length,0)
 const first=await get('month=4&day=12')
 assert.equal(first.status,200);assert.equal((await first.json()).feeds.length,2);assert.equal(calls.length,2)
 assert.deepEqual(calls.map(x=>x[0]),['https://es.wikipedia.org/api/rest_v1/feed/onthisday/all/04/12','https://en.wikipedia.org/api/rest_v1/feed/onthisday/all/04/12'])
 assert.ok(calls.every(x=>x[1].redirect==='error'))
 assert.equal((await get('month=4&day=12')).status,200);assert.equal(calls.length,2)
 assert.equal((await lifeHistoryAPI(new Request('https://gamequiz.example/api/life-history?month=4&day=12',{headers:{Origin:'https://unrelated.invalid'}}),fetcher)).status,403)
})
test('client does not transmit birth year, time or other fields; unavailable source quietly falls back',async()=>{
 let call
 const date={year:2001,month:10,day:23,name:'Private',time:'04:20'}
 const result=await fetchLifeHistory(date,{location:{origin:'https://geocam25.github.io',pathname:'/GameQuiz/'},fetcher:async(url,options)=>{call={url,options};return new Response(null,{status:503})}})
 assert.match(call.url,/api\/life-history\?month=10&day=23$/)
 assert.doesNotMatch(call.url,/2001|Private|04:20/)
 assert.equal(call.options.referrerPolicy,'no-referrer')
 assert.equal(result.exact[0].year,2001);assert.equal(result.status,'offline')
})
test('example date highlights institution-verified birthday matches even offline',()=>{
 const r=lifeHistoryResult({year:2001,month:10,day:23});
 assert.deepEqual(r.births.slice(0,3).map(x=>x.year),[1940,1976,1986]);
 assert.ok(r.births[0].url.startsWith('https://www.fifa.com/'));
 assert.equal(lifeHistoryResult({year:1940,month:10,day:23}).birthsExact[0].year,1940)
});
test('English fills absent topic categories with explicit source language',()=>{
 const es=normalizeWikiFeed({events:[page('Una efeméride histórica',1901)]},2,12,'es');
 const en=normalizeWikiFeed({events:[page('A scientist discovers an astronomical satellite',1960,'https://en.wikipedia.org/wiki/Satellite')]},2,12,'en');
 const h=lifeHistoryResult({year:2001,month:2,day:12},[es,en],'online');
 assert.ok(h.sameDay.some(x=>x.lang==='en'&&x.category==='Ciencia'));
});
