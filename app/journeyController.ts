// Framework-free controller for the 3D house tour.
// Owns the WebGL context and render loop (adaptive resolution), the smoothed scroll progress,
// drag-to-look (free look on top of the guided path), projected hotspots, caption fades and
// jump-to-room. The React component only supplies DOM nodes and callbacks.
import {FRAG,VERT} from './journeyShader';
import {cameraAt,lookAtOffsets,project,roomT,NR} from './journeyCamera';
import type {Vec3} from './journeyCamera';

export type JourneyMode='live'|'still'|'none';
export type JourneyOpts={
  section:HTMLElement;          // tall scroll track
  stage:HTMLElement;            // sticky viewport (receives drag)
  canvas:HTMLCanvasElement;
  fade?:HTMLElement|null;       // overlay that fades to the page colour at the very end
  onMode:(m:JourneyMode)=>void;
  onRoom?:(i:number)=>void;     // active room changed
  onDrag?:()=>void;             // user started dragging (hide the hint)
};
export type JourneyApi={
  dispose:()=>void;
  focusOn:(p:Vec3)=>void;       // turn the camera towards a world point
  scrollToRoom:(i:number)=>void;
};

const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x));
const sm=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const NOOP:JourneyApi={dispose:()=>{},focusOn:()=>{},scrollToRoom:()=>{}};

export function startJourney(o:JourneyOpts):JourneyApi{
  const {section,stage,canvas}=o;
  const caps=Array.from(section.querySelectorAll<HTMLElement>('[data-cap]'));
  const spots=Array.from(section.querySelectorAll<HTMLElement>('[data-hs]')).map(el=>({
    el,room:+(el.dataset.room||0),p:[+(el.dataset.x||0),+(el.dataset.y||0),+(el.dataset.z||0)] as Vec3,
  }));
  const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx=(canvas.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance'})||canvas.getContext('experimental-webgl')) as WebGLRenderingContext|null;
  if(!ctx){o.onMode('none');return NOOP}
  const gl:WebGLRenderingContext=ctx;

  const compile=(type:number,src:string)=>{const s=gl.createShader(type)!;gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn('journey shader:',gl.getShaderInfoLog(s));return null}return s};
  const vs=compile(gl.VERTEX_SHADER,VERT),fs=compile(gl.FRAGMENT_SHADER,FRAG);
  if(!vs||!fs){o.onMode('none');return NOOP}
  const prog=gl.createProgram()!;
  gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){console.warn('journey link:',gl.getProgramInfoLog(prog));o.onMode('none');return NOOP}
  gl.useProgram(prog);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(prog,'aPos');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const U:Record<string,WebGLUniformLocation|null>={};
  ['uRes','uTime','uPos','uF','uR','uU','uFocal','uProg'].forEach(n=>{U[n]=gl.getUniformLocation(prog,n)});

  const small=Math.min(innerWidth,innerHeight)<700;
  const dpr=Math.min(devicePixelRatio||1,2);
  const maxScale=small?Math.min(0.9,Math.max(0.6,0.35*dpr)):Math.min(1.25,Math.max(1,0.65*dpr)); // internal resolution relative to CSS pixels
  const stillScale=small?Math.min(1.3,Math.max(1,dpr*0.6)):Math.min(1.75,Math.max(1.35,dpr)); // one crisp frame whenever the view comes to rest
  let scale=small?0.6:Math.min(maxScale,0.85);
  let refined=false,idle=0;
  let w=0,h=0,dirty=true,lost=false;
  let yawOff=0,pitchOff=0;           // free-look offsets on top of the guided path
  let tYaw:number|null=null,tPitch=0; // animated turn towards a hotspot
  let dragging=false,touchDrag=false,lx=0,ly=0;

  const focalFor=()=>canvas.clientWidth/Math.max(1,canvas.clientHeight)<1?0.8:0.95;

  function resize(){
    const cw=Math.max(1,canvas.clientWidth),ch=Math.max(1,canvas.clientHeight);
    const nw=Math.max(2,Math.round(cw*scale)),nh=Math.max(2,Math.round(ch*scale));
    if(nw!==w||nh!==h){w=nw;h=nh;canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);dirty=true}
  }

  function draw(p:number,time:number){
    const c=cameraAt(p,yawOff,pitchOff);
    gl.uniform2f(U.uRes,w,h);gl.uniform1f(U.uTime,time);
    gl.uniform3fv(U.uPos,c.pos);gl.uniform3fv(U.uF,c.f);gl.uniform3fv(U.uR,c.r);gl.uniform3fv(U.uU,c.u);
    gl.uniform1f(U.uFocal,focalFor());gl.uniform1f(U.uProg,p);
    gl.drawArrays(gl.TRIANGLES,0,3);
    return c;
  }

  const onLost=(e:Event)=>{e.preventDefault();lost=true;o.onMode('none')};
  canvas.addEventListener('webglcontextlost',onLost);

  // ----- reduced motion: one still frame, no scroll linking -----
  if(reduced){
    o.onMode('still');
    resize();draw(0.06,0);
    const ro=new ResizeObserver(()=>{resize();draw(0.06,0)});ro.observe(canvas);
    return {dispose:()=>{ro.disconnect();canvas.removeEventListener('webglcontextlost',onLost)},focusOn:()=>{},scrollToRoom:()=>{}};
  }
  o.onMode('live');

  // ----- live: scroll-linked loop -----
  let target=0,cur=0,running=false,raf=0,last=performance.now(),slow=0,fast=0,room=-1;
  const readScroll=()=>{
    const r=section.getBoundingClientRect();
    const total=Math.max(1,r.height-innerHeight);
    target=clamp(-r.top/total);
  };

  function updateDom(p:number,cam:ReturnType<typeof cameraAt>){
    for(const el of caps){
      const a=+(el.dataset.a??0),b=+(el.dataset.b??1),f=0.03;
      const op=sm(a,a+f,p)*(1-sm(b-f,b,p));
      el.style.opacity=String(op);
      el.style.transform=`translate3d(0,${((1-op)*26).toFixed(1)}px,0)`;
      el.style.visibility=op<0.01?'hidden':'visible';
      el.style.pointerEvents=op>0.6?'auto':'none';
    }
    if(o.fade)o.fade.style.opacity=String(sm(0.96,1,p));
    const cw=canvas.clientWidth,ch=canvas.clientHeight,focal=focalFor();
    for(const s of spots){
      const win=sm((s.room+0.22)/NR,(s.room+0.34)/NR,p)*(1-sm((s.room+0.9)/NR,(s.room+0.99)/NR,p));
      const pr=win>0.01?project(cam,s.p,focal,cw,ch):null;
      const on=pr&&pr.x>-30&&pr.x<cw+30&&pr.y>-30&&pr.y<ch+30;
      if(on&&pr){
        const sc=clamp(9/pr.z,0.7,1.25);
        s.el.style.transform=`translate3d(${pr.x.toFixed(1)}px,${pr.y.toFixed(1)}px,0) scale(${sc.toFixed(2)})`;
        s.el.style.opacity=String(win);
        s.el.classList.toggle('flip',pr.x>cw*0.58);
        s.el.style.visibility='visible';
        s.el.style.pointerEvents=win>0.6?'auto':'none';
      }else{
        s.el.style.visibility='hidden';s.el.style.pointerEvents='none';
      }
    }
    const r=clamp(Math.floor(p*NR),0,NR-1);
    if(r!==room){room=r;o.onRoom?.(r)}
  }

  function frame(now:number){
    raf=0;
    if(!running||lost)return;
    const dt=Math.min(0.1,(now-last)/1000);last=now;
    const diff=target-cur;
    cur=Math.abs(diff)<0.0004?target:cur+diff*(1-Math.exp(-dt*7));
    const moving=cur!==target;
    let looking=dragging;
    if(tYaw!==null){
      const k=1-Math.exp(-dt*5);
      yawOff+=(tYaw-yawOff)*k;pitchOff+=(tPitch-pitchOff)*k;
      if(Math.abs(tYaw-yawOff)<0.002&&Math.abs(tPitch-pitchOff)<0.002)tYaw=null;
      looking=true;
    }else if(moving&&!dragging&&(yawOff!==0||pitchOff!==0)){
      // while the visitor scrolls on, ease the view back onto the guided path
      const k=Math.exp(-dt*2.4);
      yawOff*=k;pitchOff*=k;
      if(Math.abs(yawOff)<0.002)yawOff=0;
      if(Math.abs(pitchOff)<0.002)pitchOff=0;
      looking=true;
    }
    if(moving||looking||dirty){
      refined=false;idle=0;
      resize();
      const cam=draw(cur,now/1000);
      updateDom(cur,cam);
      dirty=false;
      // adaptive quality: drop internal resolution if the device is struggling, restore if it has headroom
      const cost=dt*1000;
      if(moving||looking){
        if(cost>30){slow++;fast=0}else if(cost<17){fast++;slow=0}else{slow=0;fast=0}
        if(slow>12&&scale>0.3){scale=Math.max(0.3,scale*0.82);slow=0;dirty=true}
        else if(fast>240&&scale<maxScale){scale=Math.min(maxScale,scale*1.1);fast=0;dirty=true}
      }
    }
    else if(!refined){
      idle+=dt;
      if(idle>0.3){
        // the view has come to rest: render one sharper, super-sampled frame
        const keep=scale;scale=stillScale;resize();dirty=false;draw(cur,now/1000);scale=keep;refined=true;
      }
    }
    raf=requestAnimationFrame(frame);
  }
  const kick=()=>{if(running&&!raf)raf=requestAnimationFrame(frame)};
  const start=()=>{if(running||lost)return;running=true;last=performance.now();readScroll();raf=requestAnimationFrame(frame)};
  const stop=()=>{running=false;if(raf)cancelAnimationFrame(raf);raf=0};

  const onScroll=()=>{readScroll();kick()};
  const onResize=()=>{dirty=true;readScroll();kick()};
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',onResize);
  let inView=false;
  const io=new IntersectionObserver(es=>{es.forEach(e=>{inView=e.isIntersecting;if(inView&&!document.hidden)start();else stop()})},{rootMargin:'100px'});
  io.observe(section);
  const onVis=()=>{if(document.hidden||!inView)stop();else start()};
  document.addEventListener('visibilitychange',onVis);

  // ----- drag to look around (mouse: both axes; touch: sideways only so vertical scroll keeps working) -----
  const onDown=(e:PointerEvent)=>{
    if(e.button!==0)return;
    if((e.target as HTMLElement).closest('button,a,input,select,textarea,.hs-card,.tour-nav'))return;
    dragging=true;touchDrag=e.pointerType==='touch';lx=e.clientX;ly=e.clientY;tYaw=null;
    try{stage.setPointerCapture(e.pointerId)}catch{/* ignore */}
    stage.classList.add('is-dragging');
    o.onDrag?.();kick();
  };
  const onMove=(e:PointerEvent)=>{
    if(!dragging)return;
    const dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;
    yawOff=clamp(yawOff+dx*0.0045,-Math.PI,Math.PI);
    if(!touchDrag)pitchOff=clamp(pitchOff+dy*0.004,-1.1,1.1);
    dirty=true;kick();
  };
  const onUp=()=>{dragging=false;stage.classList.remove('is-dragging')};
  stage.addEventListener('pointerdown',onDown);
  stage.addEventListener('pointermove',onMove);
  stage.addEventListener('pointerup',onUp);
  stage.addEventListener('pointercancel',onUp);

  readScroll();cur=target;resize();{const cam=draw(cur,0);updateDom(cur,cam)}

  return {
    dispose(){
      stop();io.disconnect();
      removeEventListener('scroll',onScroll);removeEventListener('resize',onResize);
      document.removeEventListener('visibilitychange',onVis);
      canvas.removeEventListener('webglcontextlost',onLost);
      stage.removeEventListener('pointerdown',onDown);stage.removeEventListener('pointermove',onMove);
      stage.removeEventListener('pointerup',onUp);stage.removeEventListener('pointercancel',onUp);
    },
    focusOn(p:Vec3){
      const t=lookAtOffsets(cur,p);
      tYaw=t.yaw;tPitch=clamp(t.pitch,-1.1,1.1);kick();
    },
    scrollToRoom(i:number){
      const r=section.getBoundingClientRect();
      const top=r.top+scrollY+roomT(clamp(i,0,NR-1),'dwell')*Math.max(1,r.height-innerHeight);
      scrollTo({top,behavior:reduced?'auto':'smooth'});
    },
  };
}
