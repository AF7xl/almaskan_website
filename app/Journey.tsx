'use client';
import {useEffect,useRef,useState} from 'react';
import type {CSSProperties} from 'react';
import {startJourney} from './journeyController';
import type {JourneyApi,JourneyMode} from './journeyController';
import {NR} from './journeyCamera';
import {ROOMS,HOTSPOTS,UI,worldPos} from './tourContent';

type Copy={tag:string;hero:string;intro:string;cta:string;explore:string;about:string};
type Props={lang:'en'|'ar';t:Copy;heroImage?:string};

// Scroll windows (0..1 of the whole tour) in which each caption is visible.
const HERO_WIN=[-1,0.06];
const roomWin=(i:number)=>[(i+0.42)/NR,i===NR-1?0.975:(i+0.92)/NR];
const win=(w:number[]):{[k:string]:string}=>({'data-a':String(w[0]),'data-b':String(w[1])});

export default function Journey({lang,t,heroImage}:Props){
  const section=useRef<HTMLElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const fade=useRef<HTMLDivElement>(null);
  const api=useRef<JourneyApi|null>(null);
  const [mode,setMode]=useState<JourneyMode>('live');
  const [room,setRoom]=useState(0);
  const [card,setCard]=useState<string|null>(null);
  const [hint,setHint]=useState(true);
  const [coarse,setCoarse]=useState(false);

  useEffect(()=>{
    if(!section.current||!stage.current||!canvas.current)return;
    setCoarse(matchMedia('(pointer: coarse)').matches);
    const a=startJourney({
      section:section.current,stage:stage.current,canvas:canvas.current,fade:fade.current,
      onMode:setMode,
      onRoom:i=>{setRoom(i);setCard(null)},
      onDrag:()=>setHint(false),
    });
    api.current=a;
    return()=>{a.dispose();api.current=null};
  },[]);

  const en=lang==='en';
  const [heroA,heroB]=t.hero.split('\n');
  const open=HOTSPOTS.find(h=>h.id===card)||null;
  const fallbackBg:CSSProperties|undefined=heroImage?{backgroundImage:`linear-gradient(${en?90:270}deg,rgba(14,13,12,.92),rgba(14,13,12,.4)),url(${JSON.stringify(heroImage)})`}:undefined;

  function pick(id:string){
    const h=HOTSPOTS.find(x=>x.id===id);
    if(!h)return;
    setCard(id);setHint(false);
    api.current?.focusOn(worldPos(h));
  }
  function next(){
    setCard(null);
    if(room>=NR-1){document.getElementById('contact')?.scrollIntoView({behavior:'smooth'});return}
    api.current?.scrollToRoom(room+1);
  }

  return (
    <section ref={section} className={'journey j-'+mode} aria-label={en?'Al Maskan — a walk through our ceilings':'المسكن — جولة بين أسقفنا'}>
      <div ref={stage} className={'journey-stage'+(card?' has-card':'')}>
        {/* Fallback backdrop (no WebGL): the original architectural illustration or the uploaded hero photo */}
        <div className="hero-art journey-fallback" style={fallbackBg}/>
        <canvas ref={canvas} className="journey-canvas" aria-hidden="true"/>
        <div className="journey-scrim" aria-hidden="true"/>

        <div className="caps">
          <div className="cap cap-hero" data-cap {...win(HERO_WIN)}>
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

          {ROOMS.map((r,i)=>(
            <div key={i} className="cap cap-low" data-cap {...win(roomWin(i))}>
              <p className="eyebrow">{r.kicker[lang]}</p>
              <h2>{r.title[lang]}</h2>
              <p className="cap-text">{r.text[lang]}</p>
              {i===NR-1&&<div className="actions"><a className="btn" href="#contact">{t.cta} ↗</a><a className="outline" href="#about">{UI.story[lang]} ↓</a></div>}
            </div>
          ))}
        </div>

        {/* Clickable hotspots, positioned in 3D by the controller */}
        {HOTSPOTS.map(h=>{
          const p=worldPos(h);
          return (
            <button key={h.id} type="button" className={'hs'+(card===h.id?' on':'')} data-hs data-room={h.room} data-x={p[0]} data-y={p[1]} data-z={p[2]} aria-label={h.title[lang]} onClick={()=>pick(h.id)}>
              <span className="hs-dot"/><span className="hs-label">{h.title[lang]}</span>
            </button>
          );
        })}

        {open&&(
          <aside className="hs-card" role="dialog" aria-label={open.title[lang]}>
            <button type="button" className="hs-close" onClick={()=>setCard(null)} aria-label={UI.close[lang]}>×</button>
            <p className="eyebrow">{ROOMS[open.room].title[lang]}</p>
            <h3>{open.title[lang]}</h3>
            <p>{open.text[lang]}</p>
            <button type="button" className="btn" onClick={next}>{UI.next[lang]} {en?'→':'←'}</button>
          </aside>
        )}

        <nav className="tour-nav" aria-label={UI.rooms[lang]}>
          {ROOMS.map((r,i)=>(
            <button key={i} type="button" className={i===room?'on':''} onClick={()=>api.current?.scrollToRoom(i)} aria-label={r.title[lang]} aria-current={i===room?'true':undefined}>
              <i/><span>{r.title[lang]}</span>
            </button>
          ))}
        </nav>

        <p className={'tour-hint'+(hint?'':' gone')} aria-hidden="true">{(coarse?UI.dragTouch:UI.drag)[lang]}</p>
        <div ref={fade} className="journey-fade" aria-hidden="true"/>
      </div>
    </section>
  );
}
