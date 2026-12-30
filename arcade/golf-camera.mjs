// The rendered camera is also the camera used for screen-to-ground picking.
// View state is local, independent of the shot angle and multiplayer physics.
export const GOLF_VIEWS=['ball','field','top'];
export const GOLF_VIEW_LABELS={ball:'Bola',field:'Campo',top:'Cenital'};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const normalizeAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function golfView(course){
 return {mode:'ball',yaw:Math.atan2(course.hole[1]-course.start[1],course.hole[0]-course.start[0]),zoom:1,tilt:0,...(course.rules===2?{modern:true,overviewYaw:0}: {})};
}
export function orbitGolf(view,dx,dy=0){
 if(view.modern&&view.mode!=='ball')view.overviewYaw=normalizeAngle(view.overviewYaw-dx*.009);else view.yaw=normalizeAngle(view.yaw-dx*.009);
 if(view.mode!=='top')view.tilt=clamp(view.tilt+dy*.005,-.18,.45);
}
export function zoomGolf(view,factor){view.zoom=clamp(view.zoom*factor,.72,1.65);}
export function selectGolfView(view,mode){
 if(!GOLF_VIEWS.includes(mode))return false;
 view.mode=mode;view.zoom=1;view.tilt=0;return true;
}
export function recenterGolf(view,course,ball){
 view.yaw=Math.atan2(course.hole[1]-ball.y,course.hole[0]-ball.x);
 view.zoom=1;view.tilt=0;if(view.modern)view.overviewYaw=0;
}
// World X = course Y - 210; world Z = 400 - course X.
export function configureGolfCamera(T,view,low,wide,aspect,ball){
 aspect=clamp(aspect,.25,5);
 const yaw=view.modern&&view.mode!=='ball'?(view.overviewYaw||0)+(aspect>1.15?Math.PI/2:0):view.yaw,dx=Math.sin(yaw),dz=-Math.cos(yaw);
 let active;
 if(view.mode==='ball'){
   const height=170+view.tilt*220,dist=236/view.zoom;
   low.aspect=aspect;low.fov=aspect<.95?65:53;
   low.up.set(0,1,0);low.position.set(ball.x-dist*dx,height/view.zoom,ball.z-dist*dz);
   low.lookAt(ball.x+55*dx,0,ball.z+55*dz);
   active=low;
 }else{
   // Fit the actual four corners, taking orbit and aspect into account.
   const x=0,z=0,top=view.mode==='top';
   wide.up.set(top?dx:0,top?0:1,top?dz:0);
   wide.position.set(top?x:x-600*dx,top?1100:790+view.tilt*350,top?z:z-600*dz);
   wide.lookAt(x,0,z);wide.updateMatrixWorld(true);
   let halfW=0,halfH=0;
   for(const xx of [-217,217])for(const zz of [-394,394])for(const yy of [0,45]){
     const p=new T.Vector3(xx,yy,zz).applyMatrix4(wide.matrixWorldInverse);
     halfW=Math.max(halfW,Math.abs(p.x));halfH=Math.max(halfH,Math.abs(p.y));
   }
   const h=Math.max(halfH,halfW/aspect)*1.10/view.zoom;
   wide.left=-h*aspect;wide.right=h*aspect;wide.bottom=-h;wide.top=h;
   active=wide;
 }
 active.updateProjectionMatrix();active.updateMatrixWorld(true);
 return active;
}
export function pickGolfAngle(T,camera,rect,clientX,clientY,ball){
 if(!camera||rect.width<=0||rect.height<=0||clientX<rect.left||clientY<rect.top||clientX>rect.left+rect.width||clientY>rect.top+rect.height)return null;
 const ray=new T.Raycaster(),point=new T.Vector3();
 camera.updateMatrixWorld(true);
 ray.setFromCamera({x:2*(clientX-rect.left)/rect.width-1,y:1-2*(clientY-rect.top)/rect.height},camera);
 if(ray.ray.direction.y>=-.0001||!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),point))return null;
 const x=400-point.z,y=point.x+210;
 if(x<28||x>772||y<28||y>392||Math.hypot(x-ball.x,y-ball.y)<6)return null;
 return Math.atan2(y-ball.y,x-ball.x);
}
