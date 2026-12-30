import {PARTS_LESSONS,PARTS_STEPS,PARTS_STROKE_LIMIT} from './parts-core.mjs'
export function normalizePartsStats(v){
 if(!v||v.rules!==2||v.completed!==true||v.parts!==PARTS_STEPS||!Number.isInteger(v.lesson)||!PARTS_LESSONS[v.lesson]||!Number.isInteger(v.strokes)||v.strokes<7||v.strokes>PARTS_STROKE_LIMIT*PARTS_STEPS||!Number.isInteger(v.colors)||v.colors<1||v.colors>12||v.colors>v.strokes||v.points!==700)return null
 return {rules:2,lesson:v.lesson,parts:7,strokes:v.strokes,colors:v.colors,points:700,completed:true,score:700,win:null}
}
export function partsProgressDetail(v){const s=normalizePartsStats(v);return s?PARTS_LESSONS[s.lesson].name+' · 7 partes · '+s.colors+' colores':''}
export function accumulatePartsStats(a,row){const s=row?.completed?normalizePartsStats(row.partsStats):null;if(!s)return a;a.partsWorks=(a.partsWorks||0)+1;a.partsStrokes=(a.partsStrokes||0)+s.strokes;a.partsPalette=Math.max(a.partsPalette||0,s.colors);a.partsLessons=[...new Set([...(a.partsLessons||[]),s.lesson])].sort((a,b)=>a-b);a.partsLessonCount=a.partsLessons.length;return a}
export function partsAchievementMedals(g,pending=false){if(g?.mode!=='partes')return[];return [{mark:'🎨',name:'Paleta creativa · 6 colores en una obra',earned:g.partsPalette>=6},{mark:'✏️',name:'Trazos pacientes · 100 trazos',earned:g.partsStrokes>=100},{mark:'🖼️',name:'Coleccionista · 6 modelos',earned:g.partsLessonCount>=6},{mark:'🏆',name:'Estudio completo · 12 modelos',earned:g.partsLessonCount>=12},{mark:'🌟',name:'Galería feliz · 10 obras',earned:g.partsWorks>=10}].filter(m=>pending||m.earned)}
