// Dibujo sorpresa: normalized anatomy/storyboard anchors. The source vectors
// are always retained exactly. Smart placement crops only transparent margins;
// no generated replacement drawing, and no changes to saved work identity.
const box=(x,y,w,h)=>[x,y,w,h];
const one=(b,motion='rest')=>({targets:[b],motion});
const pair=(a,b,motion='pair',symmetry=false)=>({targets:[a,b],motion,split:'x',symmetry});
const details=(b,motion='detail')=>({targets:[b],motion,flex:true});
const scatter=(targets,motion='twinkle')=>({targets,motion,scatter:true,flex:true});
export const PARTS_LAYOUTS=[
 // Gatito: ears behind outline, then eyes, nose, mouth and whiskers.
 {name:'Gatito',order:[4,3,0,1,2,5,6],parts:[
  pair(box(.29,.38,.18,.17),box(.53,.38,.18,.17),'eyes',true),
  one(box(.44,.53,.12,.11),'nose'),
  one(box(.35,.61,.30,.16),'mouth'),
  one(box(.19,.25,.62,.62),'body'),
  pair(box(.18,.08,.26,.29),box(.56,.08,.26,.29),'ears',true),
  pair(box(.05,.52,.34,.23),box(.61,.52,.34,.23),'whiskers',true),
  details(box(.35,.045,.30,.22),'detail')]},
 // Robot
 {name:'Robot',order:[6,4,2,3,0,1,5],parts:[
  pair(box(.30,.34,.16,.16),box(.54,.34,.16,.16),'eyes',true),
  one(box(.32,.57,.36,.14),'mouth'),
  one(box(.20,.24,.60,.54),'body'),
  one(box(.43,.06,.14,.24),'antenna'),
  pair(box(.10,.34,.13,.31),box(.77,.34,.13,.31),'ears',true),
  one(box(.37,.26,.26,.08),'detail'),
  one(box(.39,.74,.22,.18),'body')]},
 // Paisaje: background/sky before foreground.
 {name:'Paisaje',order:[6,1,2,0,3,5,4],parts:[
  one(box(.06,.21,.88,.46),'rest'),
  one(box(.69,.06,.19,.18),'sun'),
  one(box(.10,.075,.53,.20),'cloud'),
  one(box(.08,.62,.84,.30),'waves'),
  one(box(.47,.65,.21,.20),'boat'),
  one(box(.08,.39,.26,.40),'tree'),
  details(box(.08,.05,.85,.24),'cloud')]},
 // Perrito
 {name:'Perrito',order:[5,4,3,0,1,2,6],parts:[
  pair(box(.32,.31,.16,.14),box(.52,.31,.16,.14),'eyes',true),
  one(box(.43,.45,.14,.12),'nose'),
  one(box(.35,.51,.30,.17),'mouth'),
  one(box(.24,.20,.52,.50),'body'),
  pair(box(.10,.14,.22,.49),box(.68,.14,.22,.49),'ears',true),
  one(box(.27,.64,.46,.29),'body'),
  details(box(.29,.68,.42,.17),'detail')]},
 // Cohete
 {name:'Cohete',order:[6,5,2,3,1,0,4],parts:[
  one(box(.40,.25,.20,.20),'body'),
  one(box(.35,.10,.30,.55),'body'),
  pair(box(.19,.44,.22,.26),box(.59,.44,.22,.26),'wings',true),
  one(box(.39,.61,.22,.12),'body'),
  one(box(.35,.70,.30,.24),'flame'),
  scatter([box(.075,.12,.16,.17),box(.77,.39,.15,.16),box(.10,.72,.16,.16),box(.77,.73,.16,.16),box(.05,.41,.13,.13)],'twinkle'),
  one(box(.70,.07,.24,.25),'planet')]},
 // Monstruo
 {name:'Monstruo',order:[5,4,3,0,1,2,6],parts:[
  one(box(.26,.30,.48,.16),'eyes'),
  one(box(.29,.52,.42,.18),'mouth'),
  one(box(.36,.58,.28,.13),'mouth'),
  one(box(.15,.22,.70,.59),'body'),
  pair(box(.16,.06,.25,.25),box(.59,.06,.25,.25),'ears',true),
  one(box(.20,.76,.60,.18),'feet'),
  scatter([box(.17,.42,.12,.13),box(.71,.43,.11,.13),box(.21,.64,.13,.11),box(.66,.65,.13,.11),box(.43,.73,.10,.09)],'detail')]},
 // Dinosaurio
 {name:'Dinosaurio',order:[6,3,4,2,0,1,5],parts:[
  one(box(.56,.19,.19,.52),'neck'),
  one(box(.62,.11,.31,.21),'head'),
  one(box(.26,.43,.52,.40),'body'),
  one(box(.04,.38,.33,.27),'tail'),
  one(box(.28,.77,.47,.16),'feet'),
  one(box(.75,.15,.14,.14),'eyes'),
  details(box(.26,.46,.49,.31),'detail')]},
 // Helado
 {name:'Helado',order:[0,5,1,2,3,4,6],parts:[
  one(box(.32,.54,.36,.40),'body'),
  one(box(.25,.32,.50,.33),'body'),
  one(box(.30,.13,.40,.30),'bounce'),
  one(box(.28,.14,.44,.36),'twinkle'),
  one(box(.43,.035,.14,.16),'detail'),
  one(box(.36,.60,.28,.22),'body'),
  scatter([box(.055,.23,.18,.20),box(.765,.27,.18,.20),box(.08,.68,.13,.14),box(.78,.69,.14,.14)],'twinkle')]},
 // Pulpo
 {name:'Pulpo',order:[6,3,4,0,1,2,5],parts:[
  one(box(.21,.12,.58,.53),'body'),
  pair(box(.32,.31,.16,.18),box(.52,.31,.16,.18),'eyes',true),
  one(box(.38,.46,.24,.14),'mouth'),
  one(box(.10,.53,.44,.39),'tentacles'),
  one(box(.46,.53,.44,.39),'tentacles'),
  one(box(.13,.65,.74,.23),'tentacles'),
  scatter([box(.035,.12,.14,.15),box(.82,.17,.14,.15),box(.03,.42,.12,.12),box(.85,.43,.12,.12),box(.05,.77,.14,.14)],'waves')]},
 // Búho
 {name:'Búho',order:[6,5,4,2,3,0,1],parts:[
  pair(box(.27,.33,.20,.22),box(.53,.33,.20,.22),'eyes',true),
  one(box(.44,.49,.12,.15),'nose'),
  one(box(.23,.22,.54,.64),'body'),
  pair(box(.09,.41,.20,.42),box(.71,.41,.20,.42),'wings',true),
  pair(box(.20,.07,.23,.26),box(.57,.07,.23,.26),'ears',true),
  pair(box(.32,.80,.15,.13),box(.53,.80,.15,.13),'feet',false),
  details(box(.05,.06,.90,.89),'twinkle')]},
 // Barco
 {name:'Barco',order:[6,5,0,1,2,3,4],parts:[
  one(box(.20,.65,.60,.24),'boat'),
  one(box(.47,.13,.06,.58),'boat'),
  one(box(.18,.25,.33,.43),'sail'),
  one(box(.53,.31,.28,.37),'sail'),
  one(box(.48,.09,.20,.14),'flag'),
  one(box(.03,.82,.94,.14),'waves'),
  scatter([box(.04,.055,.25,.16),box(.72,.06,.23,.15),box(.08,.28,.19,.13),box(.74,.28,.22,.13)],'cloud')]},
 // Casita
 {name:'Casita',order:[6,5,4,0,1,2,3],parts:[
  one(box(.25,.39,.50,.45),'body'),
  one(box(.16,.14,.68,.32),'body'),
  one(box(.43,.62,.14,.22),'door'),
  pair(box(.29,.48,.15,.14),box(.56,.48,.15,.14),'eyes',true),
  one(box(.64,.11,.12,.25),'chimney'),
  one(box(.05,.81,.90,.15),'tree'),
  scatter([box(.04,.05,.23,.14),box(.73,.05,.23,.14),box(.38,.025,.24,.10)],'cloud')]}
];
const finite=(x)=>Number.isFinite(x);
export function inkMaskBounds(alpha,width,height,{x0=0,x1=width,y0=0,y1=height,minAlpha=12}={}){
 if(!alpha||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||alpha.length!==width*height)return null;
 x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));x1=Math.min(width,Math.ceil(x1));y1=Math.min(height,Math.ceil(y1));
 let l=x1,t=y1,r=x0-1,b=y0-1,ink=0;
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(alpha[y*width+x]>minAlpha){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);ink++;}
 return ink?{x:l,y:t,w:r-l+1,h:b-t+1,ink}:null;
}
// Tiny, remote ink specks should not stretch a large face across the canvas.
// Limit trimming to at most 1% of ink, only when the outlier expands a bound
// by more than 18%; the original layers are always retained.
export function trimRemoteInk(alpha,width,height,b){
 if(!b||b.ink<800)return b;
 const xs=new Uint32Array(b.w),ys=new Uint32Array(b.h);
 for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++)if(alpha[(b.y+y)*width+b.x+x]>12){xs[x]++;ys[y]++}
 const budget=Math.max(1,Math.floor(b.ink*.004));
 function cut(counts){let lo=0,hi=counts.length-1,l=0,r=0;while(lo<hi&&l+counts[lo]<=budget){l+=counts[lo++]};while(hi>lo&&r+counts[hi]<=budget){r+=counts[hi--]};return [lo,hi]}
 let [l,r]=cut(xs),[t,z]=cut(ys);
 let w=r-l+1,h=z-t+1;const padX=Math.max(2,Math.round(w*.025)),padY=Math.max(2,Math.round(h*.025));
 l=Math.max(0,l-padX);r=Math.min(b.w-1,r+padX);t=Math.max(0,t-padY);z=Math.min(b.h-1,z+padY);w=r-l+1;h=z-t+1;
 if(w>=b.w*.82&&h>=b.h*.82)return b;
 const core=inkMaskBounds(alpha,width,height,{x0:b.x+l,x1:b.x+r+1,y0:b.y+t,y1:b.y+z+1});
 if(!core||core.ink<b.ink*.99)return b;
 return {...core,trimmed:true};
}
export function inkPair(alpha,width,height,bounds){
 if(!bounds||bounds.w<5)return null;
 const {x,y,w,h,ink}=bounds,profile=new Array(w).fill(0);
 for(let row=y;row<y+h;row++)for(let col=0;col<w;col++)if(alpha[row*width+x+col]>12)profile[col]++;
 const prefix=[0];for(const n of profile)prefix.push(prefix.at(-1)+n);
 let best=-1,cost=Infinity;const max=Math.max(1,...profile);
 for(let i=Math.floor(w*.28);i<=Math.ceil(w*.72);i++){if(i<=0||i>=w||prefix[i]<ink*.15||ink-prefix[i]<ink*.15)continue;const density=(profile[i-1]+profile[i]+(profile[i+1]||0))/3/max;const c=density+Math.abs(i/w-.5)*.22;if(c<cost){cost=c;best=i}}
 if(best<0||cost>.37&&w/h<1.45)return null;
 const split=x+best,left=inkMaskBounds(alpha,width,height,{x0:x,x1:split,y0:y,y1:y+h}),right=inkMaskBounds(alpha,width,height,{x0:split,x1:x+w,y0:y,y1:y+h});
 if(!left||!right||Math.min(left.ink,right.ink)<ink*.13)return null;
 return [left,right];
}
// Fit keeps proportions; bounded anisotropy helps extremely narrow/tall gestures
// without distorting the user's individual strokes into unrecognizable shapes.
export function fitPartBounds(source,target,{stretch=false}={}){
 if(!source||!Array.isArray(target)||target.length!==4||!target.every(finite)||!finite(source.w)||!finite(source.h)||source.w<=0||source.h<=0)return null;
 const [x,y,w,h]=target;if(w<=0||h<=0)return null;
 const fit=Math.min(w/source.w,h/source.h),maxStretch=stretch?1.28:1,sx=Math.min(w/source.w,fit*maxStretch),sy=Math.min(h/source.h,fit*maxStretch),dw=source.w*sx,dh=source.h*sy;
 return {x:x+(w-dw)/2,y:y+(h-dh)/2,w:dw,h:dh};
}
const unionTargets=t=>{const l=Math.min(...t.map(x=>x[0])),r=Math.max(...t.map(x=>x[0]+x[2])),top=Math.min(...t.map(x=>x[1])),b=Math.max(...t.map(x=>x[1]+x[3]));return [l,top,r-l,b-top]};
// Decorations such as stars are independent pieces. Connected-component
// clustering keeps their individual hand-drawn shapes and moves them out of
// the main character's way. If clusters remain ambiguous, fit them together.
export function inkClusters(alpha,width,height,bounds){
 if(!bounds)return [];
 const {x,y,w,h,ink}=bounds,seen=new Uint8Array(w*h),queue=new Int32Array(w*h),list=[];
 for(let i=0;i<w*h;i++){
  if(seen[i]||alpha[(y+Math.floor(i/w))*width+x+i%w]<=12)continue;
  let head=0,tail=1,loX=w,loY=h,hiX=-1,hiY=-1;queue[0]=i;seen[i]=1;
  while(head<tail){const a=queue[head++],ax=a%w,ay=Math.floor(a/w);loX=Math.min(loX,ax);hiX=Math.max(hiX,ax);loY=Math.min(loY,ay);hiY=Math.max(hiY,ay);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=ax+dx,ny=ay+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const n=ny*w+nx;if(seen[n]||alpha[(y+ny)*width+x+nx]<=12)continue;seen[n]=1;queue[tail++]=n;}
  }
  list.push({x:x+loX,y:y+loY,w:hiX-loX+1,h:hiY-loY+1,ink:tail});
  if(list.length>64)return [];
 }
 const gap=Math.max(2,Math.round(Math.min(width,height)*.017));
 function near(a,b){return a.x<=b.x+b.w+gap&&b.x<=a.x+a.w+gap&&a.y<=b.y+b.h+gap&&b.y<=a.y+a.h+gap}
 function merge(a,b){const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);return {x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y,ink:a.ink+b.ink}}
 let changed=true;
 while(changed){changed=false;outer:for(let a=0;a<list.length;a++)for(let b=a+1;b<list.length;b++)if(near(list[a],list[b])){list[a]=merge(list[a],list[b]);list.splice(b,1);changed=true;break outer}}
 if(list.some(a=>a.ink<Math.max(4,ink*.006)))return [];
 return list.sort((a,b)=>a.x-b.x||a.y-b.y);
}
export function arrangeMask(alpha,width,height,lesson,step,{symmetry=true}={}){
 const model=PARTS_LAYOUTS[lesson],spec=model?.parts[step];if(!spec)return [];
 const raw=inkMaskBounds(alpha,width,height);if(!raw)return [];const b=spec.flex?raw:trimRemoteInk(alpha,width,height,raw);
 if(spec.scatter){const pieces=inkClusters(alpha,width,height,b);if(pieces.length>0&&pieces.length<=spec.targets.length)return pieces.map((source,i)=>({source,target:fitPartBounds(source,spec.targets[i]),motion:spec.motion,mirror:false,satellite:i}));return [{source:b,target:fitPartBounds(b,unionTargets(spec.targets)),motion:spec.motion,mirror:false}];}
 if(spec.targets.length===1)return [{source:b,target:fitPartBounds(b,spec.targets[0],{stretch:!spec.flex}),motion:spec.motion,mirror:false,trimmed:!!b.trimmed}];
 const p=inkPair(alpha,width,height,b);
 if(p)return p.map((source,i)=>({source,target:fitPartBounds(source,spec.targets[i],{stretch:true}),motion:spec.motion,mirror:false,side:i,trimmed:!!b.trimmed}));
 // When only one compact piece was drawn, offer a symmetric placement. Its
 // original is untouched, and the user can switch off symmetry or smart fit.
 if(symmetry&&spec.symmetry&&b.w/b.h<1.45)return spec.targets.map((target,i)=>({source:b,target:fitPartBounds(b,target,{stretch:true}),motion:spec.motion,mirror:i===1,side:i,duplicate:i===1,trimmed:!!b.trimmed}));
 return [{source:b,target:fitPartBounds(b,unionTargets(spec.targets),{stretch:true}),motion:spec.motion,mirror:false,trimmed:!!b.trimmed}];
}
export const validLayout=(spec)=>spec?.parts?.length===7&&spec.order.length===7&&new Set(spec.order).size===7&&spec.order.every(n=>Number.isInteger(n)&&n>=0&&n<7)&&spec.parts.every(p=>p.targets.length>=1&&p.targets.every(b=>b.length===4&&b.every(finite)&&b[0]>=0&&b[1]>=0&&b[2]>0&&b[3]>0&&b[0]+b[2]<=1.001&&b[1]+b[3]<=1.001));
