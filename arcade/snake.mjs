const vectors=[[0,-1],[1,0],[0,1],[-1,0]]
export const cols=24,rows=16
function spawn(s,rng){
 const free=[]
 for(let i=0;i<cols*rows;i++)if(!s.body.includes(i))free.push(i)
 if(!free.length){s.over=true;s.won=true;return -1}
 return free[Math.floor(rng()*free.length)]
}
export function freshSnake(){
 return {body:[202,201,200,199],food:208,dir:1,queue:[],points:0,over:false,won:false}
}
export function turnSnake(s,dir){
 const last=s.queue.at(-1)??s.dir
 if(s.queue.length<2&&vectors[dir]&&(last+dir)%2!==0)s.queue.push(dir)
}
export function advanceSnake(s,rng=Math.random){
 if(s.over)return
 s.dir=s.queue.shift()??s.dir
 const [dx,dy]=vectors[s.dir],h=s.body[0]
 const x=h%cols+dx,y=Math.floor(h/cols)+dy,cell=y*cols+x,ate=cell===s.food
 if(x<0||x>=cols||y<0||y>=rows||s.body.slice(0,ate?undefined:-1).includes(cell)){s.over=true;return}
 if(!ate)s.body.pop()
 s.body.unshift(cell)
 if(ate){s.points+=10;s.food=spawn(s,rng)}
}
