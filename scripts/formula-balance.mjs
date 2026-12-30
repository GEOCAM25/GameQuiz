import {tracks,circuit,clamp} from '../arcade/formula.mjs';import {createGP,driveGP,gpPosition} from '../arcade/formula-modern.mjs';
const seeds=10;
for(const difficulty of ['rookie','normal','pro'])for(const policy of ['assist','guided','manual']){
 let finish=0,wins=0,contacts=0,seconds=0,off=0;
 for(const [index,spec] of tracks.entries())for(let seed=1;seed<=seeds;seed++){
  const tr=circuit(spec),g=createGP(tr,{difficulty,mode:'sprint',seed:seed+index*100});
  for(let i=0;i<18000&&!g.finish;i++){const steer=policy==='assist'?0:clamp((tr.at(g.d+g.v*.07).curve-.011*g.x-.225*g.yaw)*Math.max(.007*g.v*g.v,13.34),-1,1);driveGP(tr,g,{gas:true,assist:policy!=='manual',steer,boost:policy==='guided'&&Math.abs(tr.at(g.d).curve)<.003});}
  if(g.finish){finish++;wins+=Number(gpPosition(g)===1);seconds+=g.time;}contacts+=g.contacts;off+=g.offTime;
 }
 console.log(JSON.stringify({difficulty,policy,runs:tracks.length*seeds,finish,wins,avgSeconds:+(seconds/Math.max(1,finish)).toFixed(2),avgContacts:+(contacts/(tracks.length*seeds)).toFixed(2),avgOff:+(off/(tracks.length*seeds)).toFixed(2)}))
}
