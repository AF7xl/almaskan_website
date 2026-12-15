'use client';
import {useEffect,useRef,useState} from 'react';
import type {TourStop} from './cms';
import {UI} from './tourContent';

type Copy={tag:string;hero:string;intro:string;cta:string;explore:string;about:string};
type Props={lang:'en'|'ar';t:Copy;stops:TourStop[]};

const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
const sm=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};

// A scroll-driven walk through the company's own project photographs (uploaded in the admin "Tour" tab).
// Each photo slowly pushes in; the next one meets it as the first fades away, so it feels like moving
// from room to room. Pointer movement adds a little parallax.
export default function PhotoTour({lang,t,stops}:Props){
  const N=stops.length;
  const section=useRef<HTMLElement>(null);
  const imgs=useRef<(HTMLImageElement|null)[]>([]);
  const caps=useRef<(HTMLDivElement|null)[]>([]);
  const heroCap=useRef<HTMLDivElement>(null);
  const fade=useRef<HTMLDivElement>(null);
  const [room,setRoom]=useState(0);
  const en=lang==='en';
  const [heroA,heroB]=t.hero.split('\n');

  useEffect(()=>{
    const sec=section.current;
    if(!sec)return;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine=matchMedia('(pointer: fine)').matches;
    let target=0,cur=0,px=0,py=0,tx=0,ty=0,raf=0,last=0,idx=-1;

    const read=()=>{
      const r=sec.getBoundingClientRect();
      target=clamp(-r.top/Math.max(1,sec.offsetHeight-innerHeight));
    };
    const show=(el:HTMLElement|null,op:number,rise=26)=>{
      if(!el)return;
      el.style.opacity=String(op);
      el.style.transform=`translate3d(0,${((1-op)*rise).toFixed(1)}px,0)`;
      el.style.visibility=op<0.01?'hidden':'visible';
      el.style.pointerEvents=op>0.6?'auto':'none';
    };
    const paint=()=>{
      const tt=cur*N;
      for(let i=0;i<N;i++){
        const el=imgs.current[i];
        if(!el)continue;
        const k=tt-i;
        const inn=i===0?1:sm(-0.32,0,k);
        const out=i===N-1||k<1?1:0; // the next photo fades in on top, so the old one stays solid underneath
        const op=inn*out;
        el.style.opacity=String(op);
        el.style.visibility=op<0.005?'hidden':'visible';
        if(op>=0.005){
          const grow=reduce?1:1+0.2*clamp((k+0.32)/1.64);
          const pan=reduce?0:(i%2?-1:1)*(k-0.5)*2.2;
          const mx=reduce?0:px*-14,my=reduce?0:py*-9;
          el.style.transform=`translate3d(${(pan+0).toFixed(2)}%,0,0) translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0) scale(${grow.toFixed(4)})`;
        }
        const appear=i===0?sm(0.4,0.56,tt):sm(0.16,0.32,k);
        show(caps.current[i],appear*(i===N-1?1:1-sm(0.72,0.9,k)));
      }
      show(heroCap.current,1-sm(0.18,0.34,tt),20);
      if(fade.current)fade.current.style.opacity=String(sm(0.97,1,cur));
      const now=clamp(Math.floor(tt),0,N-1);
      if(now!==idx){idx=now;setRoom(now)}
    };
    const frame=(now:number)=>{
      raf=0;
      const dt=Math.min(0.1,(now-last)/1000||0.016);last=now;
      cur+=(target-cur)*(1-Math.exp(-dt*7));
      if(Math.abs(target-cur)<0.0003)cur=target;
      px+=(tx-px)*(1-Math.exp(-dt*5));py+=(ty-py)*(1-Math.exp(-dt*5));
      paint();
      if(cur!==target||Math.abs(tx-px)>0.003||Math.abs(ty-py)>0.003)raf=requestAnimationFrame(frame);
    };
    const kick=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}};
    const onScroll=()=>{read();kick()};
    const onMove=(e:PointerEvent)=>{if(!fine)return;tx=(e.clientX/innerWidth-0.5)*2;ty=(e.clientY/innerHeight-0.5)*2;kick()};
    read();cur=target;paint();kick();
    addEventListener('scroll',onScroll,{passive:true});
    addEventListener('resize',onScroll);
    sec.addEventListener('pointermove',onMove);
    return()=>{
      removeEventListener('scroll',onScroll);removeEventListener('resize',onScroll);
      sec.removeEventListener('pointermove',onMove);
      if(raf)cancelAnimationFrame(raf);
    };
  },[N]);

  function go(i:number){
    const sec=section.current;
    if(!sec)return;
    const span=sec.offsetHeight-innerHeight;
    const top=sec.getBoundingClientRect().top+scrollY;
    scrollTo({top:top+((i+0.62)/N)*span,behavior:'smooth'});
  }

  return (
    <section ref={section} className="journey photo-tour j-live" style={{height:`${(N+1)*115}svh`}} aria-label={en?'Al Maskan — a walk through our projects':'المسكن — جولة بين مشاريعنا'}>
      <div className="journey-stage">
        {stops.map((s,i)=>(
          <img key={i} ref={el=>{imgs.current[i]=el}} className="photo-layer" src={s.image} alt={en?s.title:s.titleAr}
            loading={i<2?'eager':'lazy'} decoding="async" draggable={false}/>
        ))}
        <div className="journey-scrim" aria-hidden="true"/>

        <div className="caps">
          <div ref={heroCap} className="cap cap-hero">
            <div className="hero-content">
              <p className="eyebrow">{t.tag}</p>
              <h1><span>{heroA}</span>{heroB&&<span className="accent">{heroB}</span>}</h1>
              <p className="lead">{t.intro}</p>
              <div className="actions">
                <a className="btn" href="#contact">{t.cta} ↗</a>
                <a className="outline" href="#expertise">{t.explore} ↓</a>
              </div>
            </div>
            <div className="scroll-hint" aria-hidden="true"><span>{UI.scroll[lang]}</span><i/></div>
          </div>

          {stops.map((s,i)=>(
            <div key={i} ref={el=>{caps.current[i]=el}} className="cap cap-low">
              <p className="eyebrow">{String(i+1).padStart(2,'0')} / {en?s.title:s.titleAr}</p>
              <h2>{en?s.title:s.titleAr}</h2>
              {(en?s.text:s.textAr)&&<p className="cap-text">{en?s.text:s.textAr}</p>}
              {i===N-1&&<div className="actions"><a className="btn" href="#contact">{t.cta} ↗</a><a className="outline" href="#about">{UI.story[lang]} ↓</a></div>}
            </div>
          ))}
        </div>

        <nav className="tour-nav" aria-label={UI.rooms[lang]}>
          {stops.map((s,i)=>(
            <button key={i} type="button" className={i===room?'on':''} onClick={()=>go(i)} aria-label={en?s.title:s.titleAr} aria-current={i===room?'true':undefined}>
              <i/><span>{en?s.title:s.titleAr}</span>
            </button>
          ))}
        </nav>
        <div ref={fade} className="journey-fade" aria-hidden="true"/>
      </div>
    </section>
  );
}
