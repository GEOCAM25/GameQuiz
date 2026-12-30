import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseBirth,lifeStats} from '../arcade/life-core.mjs';
test('23 octubre 2001 fue martes, duración exacta en fecha de prueba',()=>{
 const b=parseBirth('2001-10-23',''),s=lifeStats(b,new Date(2026,9,23,0).getTime());
 assert.equal(s.weekday,'martes');assert.equal(s.years,25);assert.equal(s.totalMonths,300);assert.equal(s.months,0);assert.equal(s.remainingDays,0);assert.equal(s.hours,s.days*24);assert.equal(s.sleepHours,s.days*8);assert.equal(s.untilBirthdayDays,0);
});
test('validación de fechas y meses calendario',()=>{
 assert.equal(parseBirth('2001-02-29'),null);assert.equal(parseBirth('2020-13-01'),null);assert.equal(parseBirth('2020-01-01','25:00'),null);assert.equal(lifeStats(parseBirth('2030-01-01'),Date.now()),null);
 const s=lifeStats(parseBirth('2020-01-31','12:00'),new Date(2020,1,29,12).getTime());assert.equal(s.totalMonths,1);assert.equal(s.remainingDays,0);
});
test('bisiestos, cumpleaños y tasas editables',()=>{
 const s=lifeStats(parseBirth('2000-02-29'),new Date(2025,1,28,18).getTime(),{sleep:7,water:2,food:1,meals:4});
 assert.equal(s.untilBirthdayDays,0);assert.equal(s.years,25);assert.equal(s.rates.sleep,7);assert.ok(s.waterL>s.foodKg);assert.ok(s.minutes>s.hours);
});
