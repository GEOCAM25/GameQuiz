// Reproducible offline balance audit, not a claim about human skill.
// Usage: node scripts/fruit-balance.mjs [number of seeds]
import {createSkill,actionSkill,tickSkill,fruitVisible,fruitPosition,fruitKeySlot,fruitWindow} from '../arcade/rush-skill.mjs';
import {fruitSegmentTargets} from '../arcade/fruit-input.mjs';
const count=Math.max(1,Math.min(1000,Number(process.argv[2])||300)),duration=30000,W=720,H=520;
function rand(seed){let s=seed>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
const policies={
 random:{interval:350,choose:(f,t,r)=>{const key=1+Math.floor(r()*9);return f.find(x=>fruitKeySlot(x.item)===key)}},
 careful:{interval:370,choose:(f,t)=>f.filter(x=>x.item.kind!=='bomb'&&x.y<.86&&x.y>.17).sort((a,b)=>fruitWindow(a.item).end-fruitWindow(b.item).end)[0]},
 expert:{interval:175,choose:(f,t)=>f.filter(x=>x.item.kind!=='bomb').sort((a,b)=>fruitWindow(a.item).end-fruitWindow(b.item).end)[0]}
};
for(const version of [1,2])for(const [name,policy] of Object.entries(policies)){
 const rows=[];
 for(let seed=0;seed<count;seed++){
  const start=100000,rng=rand(seed+2719),g=createSkill('fruit',[{id:'p',name:'P'}],seed,start,start+duration,true,version);
  let actions=0;
  for(let t=start+180;t<g.endAt;t+=policy.interval+Math.round((rng()-.5)*60)){
   const available=g.items.filter(i=>!g.lanes.p.cuts.includes(i.id)&&fruitVisible(i,t,version===2)).map(item=>({item,...fruitPosition(item,t)}));
   const target=policy.choose(available,t,rng);if(!target)continue;
   const point={x:target.x*W,y:target.y*H};const hits=name==='random'?[target]:fruitSegmentTargets(point,point,available,W,H);
   if(name!=='random'&&hits.some(x=>x.item.kind==='bomb'))continue;
   const ids=hits.slice(0,6).map(x=>x.item.id);
   if(ids.length){actions++;actionSkill(g,'p',{op:'slice',targets:ids,...(version===2?{stamps:ids.map(()=>t)}:{})},t);}
  }
  tickSkill(g,g.endAt);const l=g.lanes.p,total=g.items.filter(i=>i.kind!=='bomb').length;
  rows.push({score:g.players[0].score,cut:l.fruit,coverage:100*l.fruit/total,bombs:l.bombs,combo:l.bestCombo,actions});
 }
 const avg=k=>+(rows.reduce((n,r)=>n+r[k],0)/count).toFixed(2);
 console.log(JSON.stringify({version,policy:name,seeds:count,meanScore:avg('score'),meanFruit:avg('cut'),meanCoverage:avg('coverage'),meanBombs:avg('bombs'),meanCombo:avg('combo'),meanActions:avg('actions'),scoreMin:Math.min(...rows.map(x=>x.score)),scoreMax:Math.max(...rows.map(x=>x.score))}));
}
