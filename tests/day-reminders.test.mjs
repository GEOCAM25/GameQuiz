import {test} from 'node:test'
import assert from 'node:assert/strict'
import {normalizeReminder,reminderAt,latestReminder,nextReminder,dueDayReminders,dayReminderICS} from '../arcade/day-reminders.mjs'
import {sanitizeDayEvent,encodeDayEvent,decodeDayEvent} from '../arcade/countdown-tool.mjs'
const local=(y,m,d,h=0,min=0)=>new Date(y,m-1,d,h,min)
const evt=(date,overrides={})=>({id:'birthday-abcd',name:'Cumpleaños de Sol 🌞',date,time:'',annual:false,reminder:{enabled:true,time:'09:00',since:+local(2024,1,1)},...overrides})
test('legacy defaults and clean sharing exclude reminder metadata',()=>{
 assert.deepEqual(normalizeReminder(null,'',123),{enabled:false,time:'09:00',since:123})
 assert.equal(normalizeReminder(null,'18:30',123).time,'18:30')
 assert.equal(normalizeReminder({time:'99:20'},'',123).time,'09:00')
 const e=sanitizeDayEvent(evt('2028-09-18'))
 assert.equal(e.reminder.enabled,true)
 const shared=encodeDayEvent(e);assert.ok(!shared.includes('reminder'));assert.equal(decodeDayEvent(shared).reminder.enabled,false)
 assert.equal(decodeDayEvent(JSON.stringify({...e,reminder:{enabled:true,time:'09:00',since:1}})).reminder.enabled,false)
})
test('app alerts once per occurrence and catches up after time in background',()=>{
 const e=evt('2028-09-18')
 assert.equal(dueDayReminders([e],{},+local(2028,9,18,8,59)).length,0)
 const due=dueDayReminders([e],{},+local(2028,9,18,17))
 assert.equal(due.length,1);assert.equal(due[0].key,'birthday-abcd@2028-09-18')
 assert.equal(dueDayReminders([e],{[due[0].key]:1},+local(2028,9,19)).length,0)
 assert.equal(dueDayReminders([{...e,reminder:{enabled:false,time:'09:00',since:0}}],{},+local(2028,9,19)).length,0)
 assert.equal(dueDayReminders([{...e,reminder:{enabled:true,time:'09:00',since:+local(2028,9,19)}}],{},+local(2028,9,19)).length,0)
})
test('annual recurrence respects first occurrence and Feb 29 becomes Feb 28',()=>{
 const e=evt('2024-02-29',{annual:true})
 assert.equal(+latestReminder(e,+local(2025,2,28,8)),+local(2024,2,29,9))
 assert.equal(+nextReminder(e,+local(2025,2,28,8)),+local(2025,2,28,9))
 assert.equal(+latestReminder(e,+local(2025,2,28,10)),+local(2025,2,28,9))
 assert.equal(+nextReminder(e,+local(2028,1,1)),+local(2028,2,29,9))
 assert.equal(latestReminder(e,+local(2023,12,30)),null)
 assert.equal(dueDayReminders([e],{'birthday-abcd@2025-02-28':1},+local(2026,2,28,12)).length,1)
})
test('calendar export contains actual DISPLAY VALARM, local date/time, stable UID, yearly and leap rule',()=>{
 const e=evt('2024-02-29',{annual:true})
 const now=+local(2027,1,1)
 const ics=dayReminderICS(e,now)
 assert.ok(ics.includes('BEGIN:VALARM\r\nTRIGGER:PT0M\r\nACTION:DISPLAY\r\nDESCRIPTION:Recordatorio: Cumpleaños de Sol 🌞\r\nEND:VALARM'))
 assert.ok(ics.includes('DTSTART:20270228T090000'))
 assert.ok(ics.includes('RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1'))
 assert.ok(ics.includes('UID:gq-days-birthday-abcd@gamequiz.local'))
 assert.ok(ics.endsWith('END:VCALENDAR\r\n'))
 assert.ok(dayReminderICS(evt('2028-09-18',{annual:true}),now).includes('RRULE:FREQ=YEARLY;BYMONTH=9;BYMONTHDAY=18'))
 assert.throws(()=>dayReminderICS(evt('2026-10-01'),now),/ya pasó/)
})
test('iCalendar escapes injection and folds UTF8 octets',()=>{
 const ics=dayReminderICS(evt('2028-09-18',{name:'🌈'.repeat(20)+',;\nBEGIN:VALARM'}),+local(2028,1,1))
 assert.ok(ics.replace(/\r\n /g,'').includes('\\,\\;\\nBEGIN:VALARM'))
 assert.equal(ics.split('\r\n').filter(line=>line==='BEGIN:VALARM').length,1)
 for(const line of ics.split('\r\n'))assert.ok(new TextEncoder().encode(line).length<=75)
})
test('local hour recurs across DST instead of using a fixed UTC interval',()=>{
 const old=process.env.TZ
 try{process.env.TZ='America/New_York'
  const e=evt('2026-03-08',{annual:true,reminder:{enabled:true,time:'09:00',since:0}})
  const first=reminderAt(e),second=reminderAt(e,2027)
  assert.equal(first.getHours(),9);assert.equal(second.getHours(),9)
  assert.notEqual(first.getTimezoneOffset(),second.getTimezoneOffset())
  assert.ok(dayReminderICS(e,+local(2026,1,1)).includes('DTSTART:20260308T090000'))
 }finally{if(old===undefined)delete process.env.TZ;else process.env.TZ=old}
})
