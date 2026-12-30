import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {COURSES,simulateShot} from '../arcade/golf.mjs';
import {golfView,configureGolfCamera,pickGolfAngle,orbitGolf,zoomGolf,selectGolfView,recenterGolf,normalizeAngle} from '../arcade/golf-camera.mjs';
const context={console:{warn(){},log(){}}};
vm.createContext(context);
vm.runInContext(readFileSync(new URL('../js/vendor/three.min.js',import.meta.url),'utf8'),context);
const T=context.THREE;
const make=()=>[new T.PerspectiveCamera(54,1,1,5200),new T.OrthographicCamera(-1,1,1,-1,.1,4000)];
const world=(x,y)=>new T.Vector3(y-210,0,400-x);
function project(camera,x,y,rect){
 const p=world(x,y).project(camera);
 return [rect.left+(p.x+1)*rect.width/2,rect.top+(1-p.y)*rect.height/2,p];
}
test('Golf: picking points back to the same world direction in all camera modes and aspect ratios',()=>{
 let checked=0;
 for(const c of COURSES)for(const mode of ['ball','field','top'])for(const aspect of [.56,1,1.78,2.8])for(const yaw of [0,1.2,-2.6]){
   const [low,wide]=make(),view=golfView(c);
   selectGolfView(view,mode);view.yaw=yaw;
   const b={x:c.start[0],y:c.start[1]},v=world(b.x,b.y);
   const camera=configureGolfCamera(T,view,low,wide,aspect,v);
   const r={left:12,top:84,width:600*aspect,height:600};
   for(const [x,y] of [[b.x+22,b.y],[b.x,b.y-20],[b.x+40,b.y-26],c.hole]){
     const [cx,cy,p]=project(camera,x,y,r);
     if(Math.abs(p.x)>.99||Math.abs(p.y)>.99||Math.abs(p.z)>1)continue;
     const actual=pickGolfAngle(T,camera,r,cx,cy,b);
     assert.notEqual(actual,null,mode);
     assert.ok(Math.abs(normalizeAngle(actual-Math.atan2(y-b.y,x-b.x)))<1e-6,mode);checked++;
   }
   if(mode!=='ball')for(const x of [30,770])for(const y of [30,390]){
     const p=world(x,y).project(camera);assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1,mode);
   }
 }
 assert.ok(checked>700);
});
test('Golf: orbit and zoom do not alter a shot, reset centers on hole, invalid taps ignored',()=>{
 const c=COURSES[0],b={x:100,y:320,strokes:0},view=golfView(c),a=.45,power=.24;
 const expected=simulateShot(c,b,a,power);
 orbitGolf(view,999,10000);zoomGolf(view,100);
 assert.ok(Math.abs(view.yaw)<=Math.PI&&view.tilt<=.45&&view.zoom===1.65);
 selectGolfView(view,'top');recenterGolf(view,c,b);
 assert.equal(view.yaw,Math.atan2(c.hole[1]-b.y,c.hole[0]-b.x));
 assert.equal(view.zoom,1);
 const [low,wide]=make(),camera=configureGolfCamera(T,view,low,wide,1,world(b.x,b.y));
 const r={left:0,top:0,width:400,height:400};
 assert.equal(pickGolfAngle(T,camera,r,-1,0,b),null);
 const [x,y]=project(camera,b.x,b.y,r);assert.equal(pickGolfAngle(T,camera,r,x,y,b),null);
 assert.deepEqual(simulateShot(c,b,a,power),expected);
});

import {modernGolfRoute} from '../arcade/golf-modern.mjs';
test('Modern Golf overview adapts orientation; 12 courses and all 4 viewports preserve exact world picking',()=>{
 let picks=0;for(const c of modernGolfRoute({golfHoles:12}))for(const mode of ['ball','field','top'])for(const aspect of [.56,.8,1.7,2.8]){
  const [low,wide]=make(),v=golfView(c);selectGolfView(v,mode);const b={x:c.start[0],y:c.start[1]},cam=configureGolfCamera(T,v,low,wide,aspect,world(b.x,b.y)),r={left:8,top:10,width:600*aspect,height:600};
  if(mode!=='ball')for(const x of [30,770])for(const y of [30,390]){const p=world(x,y).project(cam);assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1)}
  for(const [x,y] of [[b.x+30,b.y-12],[b.x,b.y+20],c.hole]){const [cx,cy,p]=project(cam,x,y,r);if(Math.abs(p.x)>=.99||Math.abs(p.y)>=.99||Math.abs(p.z)>1)continue;const a=pickGolfAngle(T,cam,r,cx,cy,b);assert.notEqual(a,null);assert.ok(Math.abs(normalizeAngle(a-Math.atan2(y-b.y,x-b.x)))<1e-6);picks++}
 }assert.ok(picks>250)
});
