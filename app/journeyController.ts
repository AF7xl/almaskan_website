// Framework-free controller for the scroll-driven 3D journey.
// Owns the WebGL context, the render loop (adaptive resolution), smooth scroll progress and the
// caption fades. The React component only supplies DOM nodes.
import {FRAG,VERT} from './journeyShader';
import {cameraAt} from './journeyCamera';

export type JourneyMode='live'|'still'|'none';
export type JourneyOpts={
  section:HTMLElement;          // tall scroll track
  canvas:HTMLCanvasElement;
  fade?:HTMLElement|null;       // overlay that fades to the page colour at the very end
  bar?:HTMLElement|null;        // progress line
  onMode:(m:JourneyMode)=>void;
};

const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x));
const sm=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};

export function startJourney(o:JourneyOpts):()=>void{
  const {section,canvas}=o;
  const caps=Array.from(section.querySelectorAll<HTMLElement>('[data-cap]'));
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx=(canvas.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance'})||canvas.getContext('experimental-webgl')) as WebGLRenderingContext|null;
  if(!ctx){o.onMode('none');return()=>{}}
  const gl:WebGLRenderingContext=ctx;

  const compile=(type:number,src:string)=>{const s=gl.createShader(type)!;gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn('journey shader:',gl.getShaderInfoLog(s));return null}return s};
  const vs=compile(gl.VERTEX_SHADER,VERT),fs=compile(gl.FRAGMENT_SHADER,FRAG);
  const prog=gl.createProgram()!;
  if(!vs||!fs){o.onMode('none');return()=>{}}
  gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){console.warn('journey link:',gl.getProgramInfoLog(prog));o.onMode('none');return()=>{}}
  gl.useProgram(prog);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(prog,'aPos');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const U:Record<string,WebGLUniformLocation|null>={};
  ['uRes','uTime','uPos','uF','uR','uU','uFocal','uProg'].forEach(n=>{U[n]=gl.getUniformLocation(prog,n)});

  const small=Math.min(innerWidth,innerHeight)<700;
  const maxScale=small?0.5:0.75;     // internal resolution relative to CSS pixels
  let scale=maxScale;
  let w=0,h=0,dirty=true,lost=false;

  function resize(){
    const cw=Math.max(1,canvas.clientWidth),ch=Math.max(1,canvas.clientHeight);
    const nw=Math.max(2,Math.round(cw*scale)),nh=Math.max(2,Math.round(ch*scale));
    if(nw!==w||nh!==h){w=nw;h=nh;canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);dirty=true}
  }

  function draw(p:number,time:number){
    const c=cameraAt(p);
    gl.uniform2f(U.uRes,w,h);gl.uniform1f(U.uTime,time);
    gl.uniform3fv(U.uPos,c.pos);gl.uniform3fv(U.uF,c.f);gl.uniform3fv(U.uR,c.r);gl.uniform3fv(U.uU,c.u);
    gl.uniform1f(U.uFocal,w/h<1?0.8:0.95);gl.uniform1f(U.uProg,p);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }

  const onLost=(e:Event)=>{e.preventDefault();lost=true;o.onMode('none')};
  canvas.addEventListener('webglcontextlost',onLost);

  // ----- reduced motion: one still frame, no scroll linking -----
  if(reduced){
    o.onMode('still');
    resize();draw(0.06,0);
    const ro=new ResizeObserver(()=>{resize();draw(0.06,0)});ro.observe(canvas);
    return()=>{ro.disconnect();canvas.removeEventListener('webglcontextlost',onLost)};
  }
  o.onMode('live');

  // ----- live: scroll-linked loop -----
  let target=0,cur=0,running=false,raf=0,last=performance.now(),slow=0,fast=0;
  const readScroll=()=>{
    const r=section.getBoundingClientRect();
    const total=Math.max(1,r.height-innerHeight);
    target=clamp(-r.top/total);
  };

  function updateDom(p:number){
    for(const el of caps){
      const a=+(el.dataset.a??0),b=+(el.dataset.b??1),f=0.035;
      const op=sm(a,a+f,p)*(1-sm(b-f,b,p));
      el.style.opacity=String(op);
      el.style.transform=`translate3d(0,${((1-op)*26).toFixed(1)}px,0)`;
      el.style.visibility=op<0.01?'hidden':'visible';
      el.style.pointerEvents=op>0.6?'auto':'none';
    }
    if(o.fade)o.fade.style.opacity=String(sm(0.955,1,p));
    if(o.bar)o.bar.style.transform=`scaleY(${p.toFixed(4)})`;
  }

  function frame(now:number){
    raf=0;
    if(!running||lost)return;
    const dt=Math.min(0.1,(now-last)/1000);last=now;
    const k=1-Math.exp(-dt*7);
    const diff=target-cur;
    cur=Math.abs(diff)<0.0004?target:cur+diff*k;
    const moving=cur!==target;
    if(moving||dirty){
      resize();
      const t0=performance.now();
      draw(cur,now/1000);
      updateDom(cur);
      dirty=false;
      // adaptive quality: drop internal resolution if the device is struggling, restore if it has headroom
      const cost=dt*1000;
      if(moving){
        if(cost>30){slow++;fast=0}else if(cost<17){fast++;slow=0}else{slow=0;fast=0}
        if(slow>12&&scale>0.32){scale=Math.max(0.32,scale*0.82);slow=0;dirty=true}
        else if(fast>240&&scale<maxScale){scale=Math.min(maxScale,scale*1.1);fast=0;dirty=true}
      }
      void t0;
    }
    raf=requestAnimationFrame(frame);
  }
  const start=()=>{if(running||lost)return;running=true;last=performance.now();readScroll();raf=requestAnimationFrame(frame)};
  const stop=()=>{running=false;if(raf)cancelAnimationFrame(raf);raf=0};

  const onScroll=()=>{readScroll();if(running&&!raf)raf=requestAnimationFrame(frame)};
  const onResize=()=>{dirty=true;readScroll();if(running&&!raf)raf=requestAnimationFrame(frame)};
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',onResize);
  let inView=false;
  const io=new IntersectionObserver(es=>{es.forEach(e=>{inView=e.isIntersecting;if(inView&&!document.hidden)start();else stop()})},{rootMargin:'100px'});
  io.observe(section);
  const onVis=()=>{if(document.hidden||!inView)stop();else start()};
  document.addEventListener('visibilitychange',onVis);

  readScroll();cur=target;resize();draw(cur,0);updateDom(cur);

  return()=>{
    stop();io.disconnect();
    removeEventListener('scroll',onScroll);removeEventListener('resize',onResize);
    document.removeEventListener('visibilitychange',onVis);
    canvas.removeEventListener('webglcontextlost',onLost);
  };
}
