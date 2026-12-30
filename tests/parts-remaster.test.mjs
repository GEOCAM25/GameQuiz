import test from 'node:test';import assert from 'node:assert/strict'
import {PARTS_LESSONS,PARTS_LAYER_LIMIT,PARTS_STROKE_LIMIT,PARTS_ALBUM_LIMIT,PARTS_ALBUM_BYTES,partsPoint,partsDecode,partsValidStroke,partsValidLayer,partsLegacyLayer,partsDraft,partsHistory,partsStats,partsAlbum,partsAlbumMerge} from '../arcade/parts-core.mjs'
import {normalizePartsStats,partsAchievementMedals,accumulatePartsStats} from '../arcade/parts-progress.mjs'
import {mergeProfileRows,profileSummary} from '../hosting/profiles.mjs'
const line=(color='0',x=.1,y=.2)=>color+'20'+partsPoint(x,y)+partsPoint(.8,.9)
const layers=()=>Array.from({length:7},(_,i)=>[line((i%12).toString(16))])
test('twelve distinct lessons keep the original six and each has exactly seven instructions',()=>{
 assert.equal(PARTS_LESSONS.length,12);assert.deepEqual(PARTS_LESSONS.slice(0,6).map(l=>l.name),['Gatito','Robot','Paisaje','Perrito','Cohete','Monstruo']);assert.equal(new Set(PARTS_LESSONS.map(l=>l.name)).size,12);for(const l of PARTS_LESSONS)assert.ok(l.steps.length===7&&l.steps.every(s=>s.length===2&&s.every(Boolean)))
})
test('12-bit normalized coordinates round-trip to within one pixel and clamp invalid edges',()=>{
 const p=partsPoint(.12345,.98765);assert.equal(p.length,6);const [[x,y]]=partsDecode('010'+p);assert.ok(Math.abs(x-.12345)<1/4095&&Math.abs(y-.98765)<1/4095);assert.equal(partsPoint(-1,2),'000fff');assert.equal(partsPoint(NaN,Infinity),'000000');assert.equal(partsValidStroke('f22'+p),true);assert.equal(partsValidStroke('f20'+p),false);assert.equal(partsValidStroke('022'+p),false)
})
test('legacy strokes convert with eraser and correct brush widths; maximum valid legacy layer fits',()=>{
 const old=['000000ffff','181234abcd','820000ffff'];const first=partsLegacyLayer([old[0],old[2]]);assert.equal(first[0].slice(0,3),'000');assert.equal(first[1].slice(0,3),'f32');assert.deepEqual(partsDecode(first[0]),[[0,0],[1,1]]);
 const large=['020000'+'abcd'.repeat(3296)];const converted=partsLegacyLayer(large);assert.ok(converted.length===1&&partsValidLayer(converted));assert.ok(JSON.stringify(converted).length<=PARTS_LAYER_LIMIT)
})
test('history bounds whole-stroke undo/redo, clear can be undone, and restored strokes can be undone',()=>{
 const h=partsHistory([line()]);assert.equal(h.canUndo,true);assert.ok(h.undo());assert.equal(h.lines.length,0);assert.ok(h.redo());assert.equal(h.lines.length,1);
 assert.ok(h.begin('120',partsPoint(.2,.2)));assert.equal(h.canUndo,false);assert.equal(h.extend(partsPoint(.2,.2)),false);assert.ok(h.extend(partsPoint(.3,.3)));assert.equal(h.clear(),false);h.end();assert.equal(h.lines.length,2);assert.ok(h.undo());assert.equal(h.lines.length,1);assert.ok(h.redo());assert.equal(h.lines.length,2);assert.ok(h.clear());assert.equal(h.lines.length,0);assert.ok(h.undo());assert.equal(h.lines.length,2)
})
test('byte and stroke limits never overshoot, no invalid points accepted midstroke',()=>{
 const h=partsHistory();assert.ok(h.begin('020',partsPoint(0,0)));let n=0;while(h.extend(partsPoint((n%4095)/4095,(n++%4095)/4095))&&n<10000){} // duplicate zero stops first; use alternate points below
 for(let i=1;i<5000;i++)h.extend(partsPoint((i%4095)/4095,(i%4095)/4095));assert.ok(h.remaining>=0&&JSON.stringify(h.lines).length<=PARTS_LAYER_LIMIT);assert.equal(h.extend('bad'),false);h.end();
 const b=partsHistory();for(let i=0;i<PARTS_STROKE_LIMIT;i++){assert.ok(b.begin('020',partsPoint(.1,.1)));b.end()}assert.equal(b.begin('020',partsPoint(.1,.1)),false);assert.ok(partsValidLayer(b.lines))
})
test('draft migration keeps valid layers and returns to earliest missing step without losing later art',()=>{
 const raw={index:3,steps:Array.from({length:7},(_,i)=>i===1?['oops']:i<4?['010000ffff']:[])},d=partsDraft(raw,0);
 assert.equal(d.rules,2);assert.equal(d.index,1);assert.equal(d.layers[1].length,0);assert.equal(d.layers[2].length,1);assert.equal(d.layers[3].length,1);assert.equal(partsDraft(raw,99),null);
 const fresh=partsDraft({rules:2,index:6,layers:layers()},5);assert.equal(fresh.index,6);assert.deepEqual(fresh.layers,layers())
})
test('album is private bounded list, deduplicated and newest first',()=>{
 const rows=Array.from({length:PARTS_ALBUM_LIMIT+4},(_,i)=>({id:'work-'+String(i).padStart(4,'0'),date:i,lesson:i%12,layers:layers(),secret:'not stored'}));rows.push({...rows.at(-1),date:100});rows.push({id:'bad',date:30,lesson:0,layers:[[]]});
 const saved=partsAlbum(rows);assert.equal(saved.length,PARTS_ALBUM_LIMIT);assert.equal(saved[0].id,rows[PARTS_ALBUM_LIMIT+3].id);assert.equal(new Set(saved.map(a=>a.id)).size,PARTS_ALBUM_LIMIT);assert.ok(saved.every(a=>!Object.hasOwn(a,'secret')))
})
test('completing all seven non-empty layers yields fixed points and safe profile metadata only',()=>{
 const s=partsStats(3,layers());assert.equal(s.parts,7);assert.equal(s.strokes,7);assert.equal(s.colors,7);assert.equal(s.points,700);assert.equal(partsStats(3,[[]]),null);assert.equal(normalizePartsStats({...s,strokes:1}),null);assert.equal(normalizePartsStats({...s,points:99999}),null);
 const rows=mergeProfileRows([],[{id:'art-qa',mode:'partes',date:1000,kind:'solo',completed:true,final:true,score:999,total:99,win:true,partsStats:{...s,layers:layers(), image:'private'}}],2000);
 assert.equal(rows[0].score,700);assert.equal(rows[0].total,7);assert.equal(rows[0].win,null);assert.equal(rows[0].partsStats.layers,undefined);assert.equal(rows[0].partsStats.image,undefined);
 const pub=profileSummary(rows,true).bestGames[0];assert.equal(pub.partsWorks,1);assert.equal(pub.partsLessonCount,1);assert.equal(pub.partsLessons,undefined);assert.equal(partsAchievementMedals(pub,true).length,5);assert.ok(partsAchievementMedals(pub).some(m=>m.name.includes('Paleta')))
})

test('adding artwork never replaces or evicts an existing local artwork at either storage limit',()=>{
 const make=i=>({id:'work-'+String(i).padStart(4,'0'),date:i,lesson:i%12,layers:layers()});
 const full=Array.from({length:PARTS_ALBUM_LIMIT},(_,i)=>make(i));const over=partsAlbumMerge(full,[make(999)]);assert.equal(over.ok,false);assert.deepEqual(over.items,partsAlbum(full));assert.equal(partsAlbumMerge(full,[full[0]]).ok,true);
 const old=[make(0),make(1)],next=partsAlbumMerge(old,[make(2)]);assert.equal(next.ok,true);assert.equal(next.items.length,3);
 const h=partsHistory();h.begin('020',partsPoint(0,0));for(let i=1;i<4095;i++)h.extend(partsPoint(i/4095,i/4095));h.end();
 const dense=Array.from({length:PARTS_ALBUM_LIMIT},(_,i)=>({...make(i),layers:Array.from({length:7},()=>h.lines.slice())}));
 const fits=partsAlbum(dense);assert.ok(fits.length<PARTS_ALBUM_LIMIT);assert.ok(fits.reduce((sum,x)=>sum+JSON.stringify(x).length,0)<=PARTS_ALBUM_BYTES);
 const failed=partsAlbumMerge(fits,[{...make(1000),layers:dense[0].layers}]);assert.equal(failed.ok,false);assert.deepEqual(failed.items,fits)
})
test('pending completed draft survives reopening, invalid marker is ignored and collisions preserve original',()=>{
 const raw={rules:2,index:6,layers:layers(),complete:{id:'obra-123456',date:1234}};
 const draft=partsDraft(raw,2);assert.deepEqual(draft.complete,{id:'obra-123456',date:1234});
 assert.equal(partsDraft({...raw,layers:[...layers().slice(0,6),[]]},2).complete,undefined);
 assert.equal(partsDraft({...raw,complete:{id:'bad',date:123}},2).complete,undefined);
 const old={id:'obra-123456',date:1,lesson:0,layers:layers()},other={...old,date:2,lesson:1};
 const m=partsAlbumMerge([old],[other]);assert.ok(m.ok);assert.equal(m.items.length,1);assert.equal(m.items[0].lesson,0)
})
test('vector headers accept precisely twelve colors and eraser; malformed types never throw',()=>{
 const point=partsPoint(.5,.5),allowed='0123456789ab';for(let code=32;code<127;code++){const c=String.fromCharCode(code);assert.equal(partsValidStroke(c+'20'+point),allowed.includes(c),'color '+c);assert.equal(partsValidStroke(c+'22'+point),c==='f')}
 for(const value of [null,undefined,0,1n,{},[],()=>{},Symbol('bad'),[1n]]){assert.doesNotThrow(()=>partsValidLayer(value));assert.doesNotThrow(()=>partsDraft({rules:2,layers:value,steps:{length:7}},0));assert.doesNotThrow(()=>partsStats(0,value))}
 const h=partsHistory([],0);assert.equal(h.begin(null,point),false);assert.equal(h.begin('020',null),false);assert.equal(h.begin('020',point+point),false);assert.ok(h.begin('020',point))
})
test('1,000 deterministic histories preserve byte limits and undo/redo across random gestures',()=>{
 let seed=1234567;const rnd=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n;
 for(let i=0;i<1000;i++){const h=partsHistory([],1+rnd(32));for(let j=0;j<100;j++){const op=rnd(6);if(op<=2){const head=rnd(12).toString(16)+rnd(5)+rnd(2);if(h.begin(head,partsPoint(rnd(4096)/4095,rnd(4096)/4095))){for(let k=0;k<rnd(8);k++)h.extend(partsPoint(rnd(4096)/4095,rnd(4096)/4095));h.end()}}else if(op===3)h.undo();else if(op===4)h.redo();else h.clear();assert.ok(partsValidLayer(h.lines,true));assert.ok(h.remaining>=0)}}
})
test('modern drawing stats dominate stale legacy rows; invalid or duplicated submissions cannot inflate aggregate',()=>{
 const make=(overrides={})=>({id:'partes:1',mode:'partes',date:1000,kind:'solo',completed:true,final:true,score:700,total:7,win:null,partsStats:partsStats(2,layers()),...overrides});
 const legacy=make({score:100000,total:900,win:true,partsStats:undefined,date:900});
 const forged=make({id:'forged',partsStats:{...partsStats(2,layers()),points:100000}});
 const merged=mergeProfileRows([legacy],[make(),make(),forged],2000);assert.equal(merged.length,1);assert.equal(merged[0].score,700);assert.equal(merged[0].win,null);assert.equal(merged[0].date,900);assert.equal(profileSummary(merged,true).bestGames[0].partsWorks,1)
})
test('twelve original vector illustrations are distinct, self-contained and have no external resources',async()=>{
 const {partsIcon}=await import('../arcade/parts-icons.mjs');const svgs=PARTS_LESSONS.map((_,i)=>partsIcon(i));assert.equal(new Set(svgs).size,12);for(const svg of svgs){assert.match(svg,/^<svg viewBox="0 0 64 64"/);assert.match(svg,/<\/svg>$/);assert.doesNotMatch(svg,/<image|<script|href=|url\(/i)}
})
test('stable work IDs persist through draft recovery and repeated completion remains one ledger entry',async()=>{
 const {partsRecordKey}=await import('../arcade/parts-core.mjs'),{upsertProgress,readProgress}=await import('../arcade/progress.mjs');
 const workId='abc00000-0000-0000-0000-000000000001',raw={rules:2,index:6,workId,layers:layers()};assert.equal(partsDraft(raw,1).workId,workId);assert.equal(partsRecordKey(workId),'partes:'+workId);assert.equal(partsRecordKey('x'),null);
 const data=new Map(),store={get:(k,d)=>data.get(k)??d,set:(k,v)=>data.set(k,v)};const base={id:partsRecordKey(workId),mode:'partes',date:1234,kind:'solo',score:700,total:7,completed:true,final:true,win:null,accuracy:false,partsStats:partsStats(1,layers())};
 assert.equal(upsertProgress({...base},store).firstCompletion,true);assert.equal(upsertProgress({...base,date:5678},store).firstCompletion,false);assert.equal(readProgress(store).length,1);assert.equal(readProgress(store)[0].date,1234)
})
