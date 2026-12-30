import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseCivilDate,parseLocalTime,eventDate,eventTarget,calendarDuration,dayCounter,sanitizeDayEvent,encodeDayEvent,decodeDayEvent,sortDayEvents} from '../arcade/countdown-tool.mjs'
const evt=(date,overrides={})=>({id:'example',name:'Celebración',date,time:'',category:'birthday',mode:'countdown',annual:false,...overrides})
const local=(y,m,d,h=0,min=0,s=0)=>new Date(y,m-1,d,h,min,s)
test('strict dates, leap years and optional time',()=>{
 assert.deepEqual(parseCivilDate('2024-02-29'),{year:2024,month:2,day:29})
 for(const bad of ['2025-02-29','1900-02-29','2026-04-31','2026-13-01','3/4/2026','2026-00-00'])assert.equal(parseCivilDate(bad),null)
 assert.ok(parseCivilDate('2000-02-29'))
 assert.deepEqual(parseLocalTime('23:59'),{hours:23,minutes:59});assert.equal(parseLocalTime('24:00'),null)
 assert.equal(+eventDate(evt('2026-06-01',{time:'07:20'})),+local(2026,6,1,7,20))
})
test('future and past preserve calendar-day and clock components',()=>{
 const e=evt('2026-07-02',{time:'12:30'})
 let c=dayCounter(e,+local(2026,6,30,9,20,10))
 assert.deepEqual([c.days,c.hours,c.minutes,c.seconds,c.past],[2,3,9,50,false])
 c=dayCounter(e,+local(2026,7,4,13,35,5))
 assert.deepEqual([c.days,c.hours,c.minutes,c.seconds,c.past],[2,1,5,5,true])
})
test('a day-only countdown shows zero on the whole event day',()=>{
 const e=evt('2026-12-30')
 assert.equal(dayCounter(e,+local(2026,12,30,13)).delta,0)
 assert.equal(dayCounter(e,+local(2026,12,31,13)).days,1)
})
test('annual birthdays and anniversary: Feb 29 maps to Feb 28 outside leap years',()=>{
 const e=evt('2024-02-29',{annual:true})
 assert.equal(+eventTarget(e,+local(2025,1,1)),+local(2025,2,28))
 assert.equal(dayCounter(e,+local(2025,2,28,13)).delta,0)
 assert.equal(+eventTarget(e,+local(2025,3,1)),+local(2026,2,28))
 assert.equal(+eventTarget(e,+local(2028,1,1)),+local(2028,2,29))
 assert.equal(+eventTarget({...e,mode:'elapsed'},+local(2025,1,1)),+local(2024,2,29))
 assert.equal(+eventTarget({...e,mode:'elapsed'},+local(2025,3,1)),+local(2025,2,28))
})
test('calendar duration across a DST shift is one civil day, not a fixed 24-hour unit',()=>{
 const old=process.env.TZ
 try{process.env.TZ='America/New_York'
  for(const [m,d] of [[3,7],[10,31]]){
   const a=local(2026,m,d,12),b=new Date(+a);b.setDate(b.getDate()+1)
   assert.notEqual((+b-+a)/3600000,24)
   assert.deepEqual(calendarDuration(a,b),{days:1,hours:0,minutes:0,seconds:0})
   const later=new Date(+b+7200000)
   assert.deepEqual(calendarDuration(a,later),{days:1,hours:2,minutes:0,seconds:0})
  }
 }finally{if(old===undefined)delete process.env.TZ;else process.env.TZ=old}
})
test('share round trip contains only the selected event and sanitizes input',()=>{
 const e=sanitizeDayEvent(evt('2026-09-18',{name:' Fiestas 🇨🇱 ',color:'#7954ce',emoji:'🎉',annual:true,otherEvents:['secreto'],time:'11:00'}))
 const encoded=encodeDayEvent(e),decoded=decodeDayEvent(encoded)
 assert.ok(decoded);assert.equal(decoded.name,'Fiestas 🇨🇱');assert.notEqual(decoded.id,e.id);assert.equal(decoded.annual,true);assert.ok(!encoded.includes('secreto'));assert.ok(!encoded.includes('"id"'))
 assert.equal(decodeDayEvent('{"name":"X","date":"2026-02-31"}'),null)
 assert.equal(decodeDayEvent('x'.repeat(1500)),null)
 assert.equal(sanitizeDayEvent(evt('2026-02-05',{time:'x'})),null)
})
test('distance and name sort leave original list untouched',()=>{
 const events=[evt('2026-02-02',{name:'Z'}),evt('2026-01-02',{name:'Y'}),evt('2026-01-04',{name:'A'})]
 assert.deepEqual(sortDayEvents(events,+local(2026,1,1)).map(e=>e.name),['Y','A','Z'])
 assert.deepEqual(sortDayEvents(events,+local(2026,1,1),'name').map(e=>e.name),['A','Y','Z'])
 assert.deepEqual(events.map(e=>e.name),['Z','Y','A'])
})
