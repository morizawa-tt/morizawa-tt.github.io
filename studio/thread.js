/* Momo Li — one continuous surface with three centre lines. */
(()=>{
'use strict';
const {PI,sin,cos,hypot,sqrt,exp,min,max,floor,abs}=Math,TAU=PI*2;
const ease=(a,b,t)=>a+(b-a)*t;
const unit=a=>{const r=hypot(...a)||1;return a.map(x=>x/r)};
const cross=([a,b,c],[u,v,w])=>[b*w-c*v,c*u-a*w,a*v-b*u];
const clip=a=>max(0,min(1,a));
const curve=(t,k)=>{
  if(k===0){
    return [.75*(sin(t)+1.73*sin(2*t)),-.75*(cos(t)-1.73*cos(2*t)),.75*sin(3*t)];
  }
  if(k===1){
    const r=1.445+.35*cos(4*t);
    return [r*cos(t+.67),r*sin(t+.67),.48*sin(4*t)];
  }
  return [1.865*sin(t),1.08*sin(2*t),.87*cos(t)];
};
function mesh(k,N,K){
  const out=new Float32Array((N+1)*(K+1)*10);
  const centres=Array.from({length:48},(_,i)=>curve(i*TAU/48,k));
  let z=0;
  for(let i=0;i<=N;i++){
    const t=i*TAU/N,p=curve(t,k),l=curve(t-.001,k);
    const T=unit(curve(t+.001,k).map((v,a)=>v-l[a]));
    const U=unit(cross(T,[0,0,1])),V=unit(cross(T,U));
    const r=[.495,.43,.51][k]*(1+.025*cos(6*t));
    for(let j=0;j<=K;j++){
      const s=TAU*j/K,n=U.map((v,a)=>v*cos(s)+V[a]*sin(s));
      const x=p[0]+r*n[0],y=p[1]+r*n[1],w=p[2]+r*n[2];
      let shadow=0;
      for(let h=0;h<48;h++){
        const q=centres[h],a=q[0]-x,b=q[1]-y,c=q[2]-w,L=.035+a*a+b*b+c*c;
        shadow+=max(0,(a*n[0]+b*n[1]+c*n[2])/(L*sqrt(L)));
      }
      out[z++]=x;out[z++]=y;out[z++]=w;
      out[z++]=n[0];out[z++]=n[1];out[z++]=n[2];
      out[z++]=T[0];out[z++]=T[1];out[z++]=T[2];out[z++]=max(.095,exp(-.16*shadow));
    }
  }
  return out;
}
function topology(N,K){
  const f=new Uint16Array(N*K*6);let m=0;
  for(let i=0;i<N;i++)for(let j=0;j<K;j++){
    const a=i*(K+1)+j,b=a+K+1;
    f[m++]=a;f[m++]=b;f[m++]=b+1;f[m++]=a;f[m++]=b+1;f[m++]=a+1;
  }
  return f;
}
function rotation(x,y,z){
  const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);
  return [c*e-b*d*f,-a*f,e*d+c*b*f,f*c+b*d*e,a*e,f*d-c*b*e,-a*d,b,a*c];
}
// Analytic strip lights and colour gels reflected in a polished surface.
function studioLight(size){
  const map=new Uint8ClampedArray(size*size*4),G=x=>exp(-x*x);
  const band=(n,w,s)=>G(max(0,abs(n)-w)/s);
  for(let j=0,m=0;j<size;j++)for(let i=0;i<size;i++){
    const nx=(2*i+1)/size-1,ny=(2*j+1)/size-1,nz=sqrt(max(0,1-nx*nx-ny*ny));
    const rx=nx*2*nz,ry=ny*2*nz,rz=2*nz*nz-1;
    const y=ry+.24*rx-.13*rz,x=rx-.21*ry+.16*rz;
    let lum=.028+.19*clip(y+.4)+1.2*band(y-.57,.082,.157)+.64*G(13*(y-.172));
    lum+=.85*G((y+.61)*6.5)+.85*band(rz+.74,.032,.095);
    lum+=(1.17*band(x-.52,.034,.089)+.92*band(x+.76,.025,.11))*clip(rz+.48);
    lum*=1-.88*band(x+.13,.066,.112);
    const a=ry-.53*rx+.28*rz,b=rx+.22*ry-.31*rz;
    const v=clip(band(a+.37,.14,.155)*clip(1.25+rz)+band(b-.32,.066,.12)*clip(-rz+.22));
    const l=clip(band(b+.63,.079,.13)*clip(.47-rz)+band(a-.73,.063,.09)*clip(1.3*rz));
    const w=lum*(1-v)*(1-l),rim=(1-nz)**4*.78;
    const glint=.65*G(33*(a+.48))*v+.82*G(35*(b+.65))*l;
    map[m++]=248*(.99*w+.44*v+.79*l+rim+glint);
    map[m++]=248*(w+.155*v+1.08*l+rim+glint);
    map[m++]=248*(1.07*w+1.19*v+.053*l+rim*1.08+glint);map[m++]=255;
  }
  return new Uint8Array(map.buffer);
}
function software(canvas){
  const ctx=canvas.getContext('2d'),N=168,K=42,indices=topology(N,K),S=512;
  const light=studioLight(S),forms=[],verts=new Float32Array((N+1)*(K+1)*10);
  const wave=new Float32Array(512),shade=new Float32Array(512),shine=new Float32Array(512);
  for(let i=0;i<512;i++){
    let a=TAU*i/512;
    wave[i]=.028*sin(a)+.017*sin(2*a);
    shade[i]=1-.64*max(0,-cos(a))**2;
    shine[i]=27*max(0,cos(a))**4;
  }
  let img,depth;
  return (a,b,k,M,d)=>{
    const L=canvas.width;
    if(!img||img.width!==L){img=ctx.createImageData(L,L);depth=new Float32Array(L*L)}
    const pix=img.data;pix.fill(0);depth.fill(-50);
    for(const f of [a,b])if(!forms[f])forms[f]=mesh(f,N,K);
    const A=forms[a],B=forms[b],v=verts;
    for(let i=0,l=0;i<A.length;i+=10,l++){
      let x=ease(A[i],B[i],k),y=ease(A[i+1],B[i+1],k),z=ease(A[i+2],B[i+2],k);
      v[i]=(1+(M[0]*x+M[1]*y+M[2]*z)*d)*L*.5;
      v[i+1]=(1-(M[3]*x+M[4]*y+M[5]*z)*d)*L*.5;
      v[i+2]=M[6]*x+M[7]*y+M[8]*z;
      x=ease(A[i+3],B[i+3],k);y=ease(A[i+4],B[i+4],k);z=ease(A[i+5],B[i+5],k);
      v[i+3]=M[0]*x+M[1]*y+M[2]*z;v[i+4]=M[3]*x+M[4]*y+M[5]*z;
      v[i+5]=M[6]*x+M[7]*y+M[8]*z;
      const p=ease(A[i+6],B[i+6],k),q=ease(A[i+7],B[i+7],k),r=ease(A[i+8],B[i+8],k);
      const X=y*r-z*q,Y=z*p-x*r,Z=x*q-y*p;
      v[i+6]=M[0]*X+M[1]*Y+M[2]*Z;v[i+7]=M[3]*X+M[4]*Y+M[5]*Z;
      v[i+8]=ease(A[i+9],B[i+9],k);
      v[i+9]=512*(floor(l/(K+1))*3/N+(l%(K+1))*34/K);
    }
    for(let j=0;j<indices.length;j+=3){
      const i=indices[j]*10,t=indices[j+1]*10,h=indices[j+2]*10;
      const x0=v[i],y0=v[i+1],x1=v[t],y1=v[t+1],x2=v[h],y2=v[h+1];
      const det=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);
      if(abs(det)<.00001||(v[i+5]<-.14&&v[t+5]<-.14&&v[h+5]<-.14))continue;
      const bx=max(0,Math.ceil(min(x0,x1,x2))),ex=min(L-1,max(x0,x1,x2));
      const by=max(0,Math.ceil(min(y0,y1,y2))),ey=min(L-1,max(y0,y1,y2));
      for(let y=by;y<=ey;y++)for(let x=bx;x<=ex;x++){
        const w=((x-x0)*(y2-y0)-(y-y0)*(x2-x0))/det;
        if(w<-.0001)continue;
        const z=((x1-x0)*(y-y0)-(y1-y0)*(x-x0))/det,u=1-z-w;
        if(z<-.0001||u<-.0001)continue;
        const p=x+y*L,dz=u*v[i+2]+w*v[t+2]+z*v[h+2];
        if(depth[p]>dz)continue;
        depth[p]=dz;
        const q=(u*v[i+9]+w*v[t+9]+z*v[h+9])&511;
        const s=clip((u*v[i+5]+w*v[t+5]+z*v[h+5]) * 3.6);
        const nx=u*v[i+3]+w*v[t+3]+z*v[h+3]+wave[q]*s*(u*v[i+6]+w*v[t+6]+z*v[h+6]);
        const ny=u*v[i+4]+w*v[t+4]+z*v[h+4]+wave[q]*s*(u*v[i+7]+w*v[t+7]+z*v[h+7]);
        const ptr=(floor(clip(nx*.5+.5)*(S-1))+S*floor(clip(ny*.5+.5)*(S-1)))*4;
        const l=(.815+.126*dz)*(.045+v[i+8]*u+v[t+8]*w+v[h+8]*z),sh=l*(1+s*(shade[q]-1)),g=shine[q]*l*s+2;
        pix[p*4]=light[ptr]*sh+g;pix[p*4+1]=light[ptr+1]*sh+g;pix[p*4+2]=light[ptr+2]*sh+g;pix[p*4+3]=255;
      }
    }
    ctx.putImageData(img,0,0);
  }
}
// DEVICE
function gpu(gl,canvas){
  const vertex='precision highp float; attribute vec3 aP,bP,aN,bN; attribute vec4 aD,bD; attribute float rib; uniform mat3 M;uniform float k,sz; varying vec3 n,t; varying float light,f; void main(){vec3 p=M*mix(aP,bP,k); n=M*mix(aN,bN,k); t=M*mix(aD.xyz,bD.xyz,k); light=(.815+.126*p.z)*(.045+mix(aD.w,bD.w,k));f=rib; gl_Position=vec4(p.xy*sz,-p.z*.24,1.);}';
  const pixel='precision highp float;uniform sampler2D env;varying vec3 n,t;varying float light,f;void main(){vec3 N=normalize(n);float s=smoothstep(.09,.38,abs(N.z));vec3 side=cross(N,normalize(t));float wave=.028*sin(f)+.017*sin(2.*f);vec3 perturbed=normalize(N+s*wave*side);vec3 c=texture2D(env,perturbed.xy*.5+.5).rgb;float cs=cos(f);float shine=.107*pow(max(0.,cs),4.);float shadow=.64*pow(max(0.,-cs),2.);gl_FragColor=vec4(light*(c*(1.-s*shadow)+vec3(shine*s))+.008,1.);}';
  const prog=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,pixel]]){
    const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(prog,sh);
  }
  gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);
  const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,studioLight(512));
  for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
  for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  const [um,uk,us,ue]=['M','k','sz','env'].map(n=>gl.getUniformLocation(prog,n));
  gl.uniform1i(ue,0);
  function buffer(a,type=gl.ARRAY_BUFFER){
    const b=gl.createBuffer();gl.bindBuffer(type,b);gl.bufferData(type,a,gl.STATIC_DRAW);return b;
  }
  function attribute(name,n,stride=0,offset=0){
    const loc=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,stride*4,offset*4);
  }
  const N=256,K=96,ribs=new Float32Array((N+1)*(K+1)),idx=topology(N,K);
  for(let i=0,m=0;i<=N;i++)for(let j=0;j<=K;j++)ribs[m++]=TAU*(3*i/N+34*j/K);
  buffer(ribs);attribute('rib',1);buffer(idx,gl.ELEMENT_ARRAY_BUFFER);
  const forms=[];let last=-1;
  return(a,b,k,V,d)=>{
    if(last!==a*10+b){
      for(const [s,prefix] of [[a,'a'],[b,'b']]){
        if(!forms[s])forms[s]=buffer(mesh(s,N,K));gl.bindBuffer(gl.ARRAY_BUFFER,forms[s]);
        attribute(prefix+'P',3,10,0);attribute(prefix+'N',3,10,3);attribute(prefix+'D',4,10,6);
      }
      last=a*10+b;
    }
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uk,k);gl.uniform1f(us,d);
    gl.uniformMatrix3fv(um,false,[V[0],V[3],V[6],V[1],V[4],V[7],V[2],V[5],V[8]]);
    gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);
  };
}
const hero=document.querySelector('.cover'),knob=document.querySelector('.sculpture'),forms=[...document.querySelectorAll('[data-form]')];
let canvas=knob.querySelector('canvas'),draw,gl;
try{
  gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(gl)draw=gpu(gl,canvas);
}catch(e){
  const clone=canvas.cloneNode();canvas.replaceWith(clone);canvas=clone;gl=null;
}
if(!draw)draw=software(canvas);
let frame=0,time=0,last=0,from=0,target=0,blend=1,drag=null,x=0,y=0,vx=0,vy=0,mx=0,my=0,px=0,py=0;
let scroll=0,visible=true,dirty=true;
const motion=()=>!document.body.classList.contains('quiet');
function schedule(){
  if(!frame&&visible&&!document.hidden&&!document.body.classList.contains('locked'))frame=requestAnimationFrame(tick);
}
function tick(now){
  frame=0;
  if(!visible||document.hidden||document.body.classList.contains('locked'))return;
  const moving=motion();
  if(!dirty&&!drag&&now-last<(gl?20:44)){schedule();return}
  const dt=min(.052,max(.001,(now-last)*.001));last=now;
  if(moving)time+=dt;
  if(!drag){
    x+=vx*dt;y+=vy*dt;vx*=exp(-dt*5.7);vy*=exp(-dt*5.7);
  }
  blend=moving?min(1,blend+dt*1.22):1;
  const k=blend*blend*(3-2*blend);
  const rate=1-exp(-dt*5);
  px=ease(px,moving?mx:0,rate);py=ease(py,moving?my:0,rate);
  const z=.24+.21*sin(time*.43)+.33*sin(PI*k)-scroll*.62;
  const matrix=rotation(.11+x+.226*sin(time*.4)+py*.32+scroll*.82,.19+y+.27*sin(time*.33)+px*.38,z);
  draw(from,target,k,matrix,.37-.038*sin(PI*k));
  if(!hero.classList.contains('rendered'))hero.classList.add('rendered');
  dirty=false;
  if(moving||blend<1||abs(vx)+abs(vy)+abs(px)+abs(py)>.004)schedule();
}
function resize(){
  const s=Math.round(min(canvas.clientWidth*min(2,devicePixelRatio||1),gl?1320:650));
  if(s&&canvas.width!==s)canvas.width=canvas.height=s;
  dirty=true;schedule();
}
function change(index){
  if(index===target)return;
  from=target;target=index;blend=0;
  x%=TAU;y%=TAU;vx=vy=0;
  if(abs(x)>1.5||abs(y)>1.5){x=0;y=0}
  forms.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===target)));
  dirty=true;schedule();
}
forms.forEach((btn,i)=>btn.addEventListener('click',()=>change(i)));
hero.addEventListener('pointermove',e=>{
  if(drag||!motion()||e.pointerType==='touch')return;
  const b=hero.getBoundingClientRect();
  mx=e.clientX/b.width*2-1;my=(e.clientY-b.top)/b.height*2-1;
  hero.style.setProperty('--mx',mx.toFixed(3));hero.style.setProperty('--my',my.toFixed(3));
});
hero.addEventListener('pointerleave',()=>{mx=my=0});
knob.addEventListener('pointerdown',e=>{
  if(drag||e.button!==0)return;
  drag={x:e.clientX,y:e.clientY,t:e.timeStamp,id:e.pointerId,dist:0};vx=vy=0;
  knob.setPointerCapture(e.pointerId);knob.classList.add('turning');
});
knob.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  const dt=max(12,e.timeStamp-drag.t),dx=e.clientX-drag.x,dy=e.clientY-drag.y,r=4.8/max(260,knob.clientWidth);
  x+=dy*r;y+=dx*r;drag.dist+=hypot(dx,dy);
  if(motion()){vx=max(-6,min(6,dy*r*640/dt));vy=max(-6,min(6,dx*r*640/dt))}
  drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;dirty=true;schedule();
});
function end(e){
  if(drag?.id!==e.pointerId)return;
  if(e.type==='pointerup'&&drag.dist<7)change((target+1)%forms.length);
  if(e.timeStamp-drag.t>100)vx=vy=0;
  drag=null;knob.classList.remove('turning');
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])knob.addEventListener(name,end);
knob.addEventListener('click',e=>{if(e.detail===0)change((target+1)%forms.length)});
knob.addEventListener('keydown',e=>{
  const v=({ArrowLeft:-1,ArrowRight:1,ArrowDown:1,ArrowUp:-1})[e.key];if(!v)return;
  e.preventDefault();if(e.key==='ArrowUp'||e.key==='ArrowDown')x+=v*.23;else y+=v*.23;dirty=true;schedule();
});
function watch(){
  const p=clip(window.scrollY/max(1,hero.offsetHeight));visible=p<1;
  scroll=motion()?p:0;
  if(visible){hero.style.setProperty('--s',scroll.toFixed(4));dirty=true;schedule()}
}
if('ResizeObserver' in window)new ResizeObserver(resize).observe(canvas);else addEventListener('resize',resize);
addEventListener('scroll',watch,{passive:true});
addEventListener('pageshow',watch);document.addEventListener('visibilitychange',schedule);
addEventListener('motionchange',()=>{mx=my=px=py=vx=vy=0;watch()});
addEventListener('overlaychange',watch);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();hero.classList.remove('rendered');visible=false});
canvas.addEventListener('webglcontextrestored',()=>{draw=gpu(gl,canvas);watch()});
watch();resize();
})();
