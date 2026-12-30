// Calendar arithmetic uses the local civil birth date. Lifetime estimates are
// hypothetical rates chosen by the user, not health recommendations.
const DAY=86400000;
export const LIFE_ASSUMPTIONS=Object.freeze({sleep:8,meals:3,food:1.5,water:1.5});
const pad=n=>String(n).padStart(2,'0');
const daysMonth=(y,m)=>new Date(y,m,0).getDate();
export function parseBirth(value,time=''){
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
 const t=time? /^(\d{2}):(\d{2})$/.exec(String(time)):null;
 if(!match||time&&!t)return null;
 const y=+match[1],m=+match[2],d=+match[3],h=t?+t[1]:0,min=t?+t[2]:0;
 if(y<1900||y>2199||m<1||m>12||d<1||d>daysMonth(y,m)||h>23||min>59)return null;
 const date=new Date(y,m-1,d,h,min,0);
 if(date.getFullYear()!==y||date.getMonth()!==m-1||date.getDate()!==d||date.getHours()!==h||date.getMinutes()!==min)return null;
 return {date,y,m,d,h,min,knownTime:!!time,iso:value};
}
function atMonth(base,months){
 const index=base.y*12+base.m-1+months,y=Math.floor(index/12),m=index%12+1;
 return new Date(y,m-1,Math.min(base.d,daysMonth(y,m)),base.h,base.min);
}
const ordinal=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY;
export function lifeStats(birth,now=Date.now(),inputs=LIFE_ASSUMPTIONS){
 const current=new Date(now);
 if(!birth||!Number.isFinite(+current)||+birth.date>+current)return null;
 const ms=+current-(+birth.date),days=ms/DAY;
 let months=(current.getFullYear()-birth.y)*12+current.getMonth()+1-birth.m;
 if(+atMonth(birth,months)>+current)months--;
 const anniversary=atMonth(birth,months);
 let remainderDays=ordinal(current)-ordinal(anniversary);
 const pivot=new Date(anniversary);pivot.setDate(pivot.getDate()+remainderDays);
 if(+pivot>+current)remainderDays--;
 let next=atMonth(birth,(current.getFullYear()-birth.y)*12);
 // A birthday without a supplied hour lasts the entire civil date.
 if(!birth.knownTime&&ordinal(next)===ordinal(current))next=new Date(current);
 else if(+next<+current)next=atMonth(birth,(current.getFullYear()-birth.y+1)*12);
 const safe=(key,def,max)=>Number.isFinite(+inputs[key])?Math.min(max,Math.max(0,+inputs[key])):def;
 const rates={sleep:safe('sleep',8,24),meals:safe('meals',3,12),food:safe('food',1.5,10),water:safe('water',1.5,10)};
 return {years:Math.floor(months/12),months:months%12,totalMonths:months,remainingDays:remainderDays,days:Math.floor(days),hours:Math.floor(ms/3600000),minutes:Math.floor(ms/60000),seconds:Math.floor(ms/1000),weeks:Math.floor(days/7),calendarDays:ordinal(current)-ordinal(birth.date),nextBirthday:next,untilBirthdayDays:Math.max(0,ordinal(next)-ordinal(current)),weekday:new Intl.DateTimeFormat('es-CL',{weekday:'long'}).format(birth.date),sleepHours:Math.round(days*rates.sleep),sleepYears:days*rates.sleep/24/365.2425,meals:Math.round(days*rates.meals),foodKg:Math.round(days*rates.food),waterL:Math.round(days*rates.water),moonCycles:Math.floor(days/29.53059),rates};
}
export const localISO=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
export function formatLife(n,digits=0){return new Intl.NumberFormat('es-CL',{maximumFractionDigits:digits,minimumFractionDigits:digits}).format(n)}
