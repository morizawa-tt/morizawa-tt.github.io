// Little rigid bodies built from discs. Long controls have multiple contact points.
(()=>{
'use strict';
const box=document.querySelector('#box'),toggle=document.querySelector('.align');
if(!box)return;
const gapInput=document.querySelector('#kit-gap'),gapOut=document.querySelector('#kit-space');
const shapes=[...box.querySelectorAll('.toy')].map((el,i)=>({el,i,x:0,y:0,vx:0,vy:0,rot:0,omega:0,held:false}));
const low=()=>document.body.classList.contains('quiet');
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
let W=0,H=0,mode=low(),raf=0,visible=false,last=0,settle=0,drag=null;
const PI=Math.PI;
const distAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
function arrange(){
  const rows=W<=760?[[0,2,4],[1,5,7],[3,6,8,9]]:[[0,1,2,3,4],[5,6,7,8,9]];
  const wSum=row=>row.reduce((s,i)=>s+shapes[i].w,0);
  const maxGap=Math.max(0,Math.floor(Math.min(48,...rows.map(row=>(W-wSum(row)-12)/(row.length-1)))));
  gapInput.max=String(maxGap);
  const gap=Math.min(maxGap,Number(gapInput.value));
  gapOut.textContent=gap+' px';
  gapInput.setAttribute('aria-valuetext',gap+' px');
  const blockHeight=Math.max(...shapes.map(s=>s.h));
  const rowStep=Math.min(blockHeight+gap,(H-blockHeight-16)/(rows.length-1));
  rows.forEach((row,j)=>{
    const width=wSum(row);
    let x=(W-width-gap*(row.length-1))/2;
    for(const i of row){
      const b=shapes[i];b.tx=x+b.w/2;b.ty=H/2+rowStep*(j-(rows.length-1)/2);
      x+=b.w+gap;
    }
  });
}
function display(){
  for(const b of shapes){
    b.el.style.transform='translate3d('+(b.x-b.w*.5).toFixed(2)+'px,'+(b.y-b.h*.5).toFixed(2)+'px,0) rotate('+b.rot.toFixed(4)+'rad)';
  }
}
function flush(){
  for(const b of shapes){b.x=b.tx;b.y=b.ty;b.rot=b.omega=b.vx=b.vy=0}
  display();
}
function resize(){
  if(!box.clientWidth||!box.clientHeight)return;
  const first=!W,previous=W,oldH=H;
  W=box.clientWidth;H=box.clientHeight;
  for(const b of shapes){
    const w=b.w=b.el.offsetWidth,h=b.h=b.el.offsetHeight;
    b.r=h*.489;
    const margin=Math.max(0,(w-h)*.5);
    b.circles=margin>0?[{off:-margin},{off:0},{off:margin}]:[{off:0}];
    b.mass=w*h/(W*W*.01);
    b.inverse=1/b.mass;
    b.inertia=12/(b.mass*(w*w+h*h));
    if(!first){b.x*=W/previous;b.y*=H/oldH}
  }
  arrange();
  if(first||mode)flush();
  if(first&&!mode)releaseAll();
  box.classList.add('ready');display();start();
}
function releaseAll(){
  shapes.forEach((b,i)=>{
    b.vx=Math.cos(7.41*i+.6)*Math.min(W*.36,450);
    b.vy=-(.42+.56*Math.abs(Math.cos(i*3.88)))*H;
    b.omega=2.9*Math.sin(i*7.91+1.6);
  });
}
function setMode(next,kick=true){
  mode=next;
  toggle.setAttribute('aria-checked',String(mode));
  if(!mode&&kick)releaseAll();
  if(mode&&low())flush();
  start();
}
function contacts(b){
  const c=Math.cos(b.rot),s=Math.sin(b.rot);
  for(const p of b.circles){p.x=p.off*c;p.y=p.off*s}
}
function wall(b){
  if(b.held)return;
  const v=Math.abs(Math.sin(b.rot)),u=Math.abs(Math.cos(b.rot)),span=Math.max(0,b.w-b.h)*.5;
  const r=b.h*.5,dx=r+span*u,dy=r+span*v;
  if(b.x<dx||b.x>W-dx){
    b.x=clamp(b.x,dx,W-dx);b.vx*=-.6;b.omega=b.omega*.63+b.vy*.004;
  }
  if(b.y<dy){b.y=dy;b.vy=Math.abs(b.vy)*.49}
  if(b.y>H-dy){
    b.y=H-dy;b.vy=b.vy>50?-b.vy*.47:0;
    b.vx*=.936;b.omega=b.omega*.87+b.vx*.0015;
    if(span>0){b.omega-=Math.sin(b.rot*2)*.48}
  }
}
function collide(a,b){
  if(a.held&&b.held)return;
  if(Math.abs(a.x-b.x)>(a.w+b.w)*.5||Math.abs(a.y-b.y)>(a.w+b.w)*.5)return;
  const minDist=a.r+b.r;
  let best=minDist*minDist,p,q,X=0,Y=0;
  for(const s of a.circles)for(const t of b.circles){
    const dx=b.x+t.x-a.x-s.x,dy=b.y+t.y-a.y-s.y,d=dx*dx+dy*dy;
    if(d<best){best=d;p=s;q=t;X=dx;Y=dy}
  }
  if(!p)return;
  const d=Math.sqrt(best),nx=d?X/d:1,ny=d?Y/d:0;
  const wa=a.held?0:a.inverse,wb=b.held?0:b.inverse;
  const ia=a.held?0:a.inertia,ib=b.held?0:b.inertia;
  const resolve=Math.max(0,minDist-d-.06)*.86/(wa+wb);
  a.x-=resolve*nx*wa;a.y-=resolve*ny*wa;b.x+=resolve*nx*wb;b.y+=resolve*ny*wb;
  const vx=b.vx-q.y*b.omega-a.vx+p.y*a.omega,vy=b.vy+q.x*b.omega-a.vy-p.x*a.omega;
  const normal=vx*nx+vy*ny;
  if(normal>=0)return;
  const ca=p.x*ny-p.y*nx,cb=q.x*ny-q.y*nx;
  const force=-(normal<-55?1.55:1.03)*normal/(wa+wb+ca*ca*ia+cb*cb*ib);
  const friction=clamp((vy*nx-vx*ny-b.r*b.omega-a.r*a.omega)*.12/(wa+wb),-.17*force,.17*force);
  const fx=force*nx+friction*ny,fy=force*ny-friction*nx;
  a.vx-=fx*wa;a.vy-=fy*wa;b.vx+=fx*wb;b.vy+=fy*wb;
  a.omega=clamp(a.omega+(a.r*friction-ca*force)*ia,-6,6);
  b.omega=clamp(b.omega+(b.r*friction+cb*force)*ib,-6,6);
}
function simulate(dt){
  for(const b of shapes){
    if(!b.held){
      b.vy+=dt*H*2.5;b.vx*=.998;b.omega*=.991;
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot=distAngle(b.rot+b.omega*dt);
    }
    contacts(b);
  }
  for(let pass=0;pass<3;pass++){
    for(let i=0;i<shapes.length;i++){
      for(let j=i+1;j<shapes.length;j++)collide(shapes[i],shapes[j]);
      wall(shapes[i]);
    }
  }
}
function frame(now){
  raf=0;
  if(!visible||document.hidden||document.querySelector('dialog[open]'))return;
  const dt=Math.min(.045,(now-last)*.001||.016);last=now;settle+=dt;
  if(mode){
    for(const b of shapes){
      const rate=1-Math.exp(-dt*(8.5+.49*b.i));
      b.x+=(b.tx-b.x)*rate;b.y+=(b.ty-b.y)*rate;b.rot*=1-rate;
      b.vx=b.vy=b.omega=0;
    }
    if(settle>.96){flush();return}
  }else{
    const steps=Math.max(1,Math.ceil(dt*130));
    for(let i=0;i<steps;i++)simulate(dt/steps);
  }
  display();
  if(settle<7||drag)raf=requestAnimationFrame(frame);
}
function start(){
  settle=0;
  if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(frame);
}
function grab(e,b){
  if(drag||e.button!==0)return;
  if(mode)setMode(false,false);
  const bounds=box.getBoundingClientRect();
  drag={b,id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,deltaX:e.clientX-bounds.left-b.x,deltaY:e.clientY-bounds.top-b.y,d:0};
  b.held=true;b.vx=b.vy=b.omega=0;
  b.el.setPointerCapture(e.pointerId);b.el.classList.add('held');start();
}
function move(e){
  if(!drag||drag.id!==e.pointerId)return;
  const b=drag.b,d=Math.max(12,e.timeStamp-drag.t),bounds=box.getBoundingClientRect();
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  b.vx=clamp(760*dx/d,-1250,1250);b.vy=clamp(760*dy/d,-1300,1300);
  b.x=clamp(e.clientX-bounds.left-drag.deltaX,b.w*.5,W-b.w*.5);
  b.y=clamp(e.clientY-bounds.top-drag.deltaY,b.h*.5,H-b.h*.5);
  drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;drag.d+=Math.hypot(dx,dy);
}
function toss(b){
  if(mode)setMode(false,false);
  if(b.i===5)b.el.classList.toggle('off');
  b.vy=-H*1.68;b.vx=(W*.48-b.x)*.79+Math.cos(b.i)*92;b.omega=Math.sin(b.i*19+1)*5;
  start();
}
function drop(e){
  if(!drag||drag.id!==e.pointerId)return;
  let b=drag.b;b.held=false;b.el.classList.remove('held');
  if(e.timeStamp-drag.t>87)b.vx=b.vy=0;
  b.omega=b.vx*.006;
  if(drag.d<7&&e.type==='pointerup')toss(b);
  drag=null;start();
}
for(const b of shapes){
  b.el.addEventListener('pointerdown',e=>grab(e,b));
  b.el.addEventListener('pointermove',move);
  for(const key of ['pointerup','lostpointercapture','pointercancel'])b.el.addEventListener(key,drop);
  b.el.addEventListener('click',e=>{if(!e.detail)toss(b)});
}
toggle.addEventListener('click',()=>setMode(!mode));
gapInput.addEventListener('input',()=>{
  if(!W)return;
  arrange();setMode(true,false);
});
addEventListener('kitlayout',()=>{resize();start()});
addEventListener('kitreset',()=>{
  if(!W)return;
  gapInput.value=String(Math.min(20,Number(gapInput.max)));arrange();flush();setMode(low());
});
if('ResizeObserver' in window)new ResizeObserver(resize).observe(box);
else addEventListener('resize',resize);
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
  visible=entries[0].isIntersecting;
  if(visible)start();
},{threshold:.02}).observe(box);else visible=true;
document.addEventListener('visibilitychange',start);
addEventListener('resumehero',start);addEventListener('motionchange',()=>setMode(low()));
toggle.setAttribute('aria-checked',String(mode));resize();
})();
