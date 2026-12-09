'use client';
import {useEffect,useRef,useState} from 'react';
import type {CSSProperties} from 'react';
import {startJourney} from './journeyController';
import type {JourneyMode} from './journeyController';

type Copy={tag:string;hero:string;intro:string;cta:string;explore:string;about:string;services:string[][]};
type Props={lang:'en'|'ar';t:Copy;heroImage?:string};

// Scroll windows (0..1 of the journey) in which each caption is visible.
const W={hero:[-1,0.14],look:[0.17,0.32],s0:[0.35,0.5],s1:[0.52,0.67],s2:[0.69,0.84],end:[0.87,0.975]} as const;
const win=(k:keyof typeof W):{[k:string]:string}=>({'data-a':String(W[k][0]),'data-b':String(W[k][1])});

export default function Journey({lang,t,heroImage}:Props){
  const section=useRef<HTMLElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const fade=useRef<HTMLDivElement>(null);
  const bar=useRef<HTMLElement>(null);
  const [mode,setMode]=useState<JourneyMode>('live');

  useEffect(()=>{
    if(!section.current||!canvas.current)return;
    return startJourney({section:section.current,canvas:canvas.current,fade:fade.current,bar:bar.current,onMode:setMode});
  },[]);

  const [heroA,heroB]=t.hero.split('\n');
  const en=lang==='en';
  const svc=(i:number)=>t.services[i]||['',''];
  const fallbackBg:CSSProperties|undefined=heroImage?{backgroundImage:`linear-gradient(${en?90:270}deg,rgba(14,13,12,.92),rgba(14,13,12,.4)),url(${JSON.stringify(heroImage)})`}:undefined;

  return (
    <section ref={section} className={'journey j-'+mode} aria-label={en?'Al Maskan — a journey through our ceilings':'المسكن — رحلة عبر أسقفنا'}>
      <div className="journey-stage">
        {/* Fallback backdrop (no WebGL): the original architectural illustration or the uploaded hero photo */}
        <div className="hero-art journey-fallback" style={fallbackBg}/>
        <canvas ref={canvas} className="journey-canvas" aria-hidden="true"/>
        <div className="journey-scrim" aria-hidden="true"/>

        <div className="cap cap-hero" data-cap {...win('hero')}>
          <div className="hero-content">
            <p className="eyebrow">{t.tag}</p>
            <h1><span>{heroA}</span>{heroB&&<span className="accent">{heroB}</span>}</h1>
            <p className="lead">{t.intro}</p>
            <div className="actions">
              <a className="btn" href="#contact">{t.cta} ↗</a>
              <a className="outline" href="#expertise">{t.explore} ↓</a>
            </div>
          </div>
          <div className="scroll-hint" aria-hidden="true"><span>{en?'Scroll to enter':'مرّر للدخول'}</span><i/></div>
        </div>

        <div className="cap cap-low" data-cap {...win('look')}>
          <p className="eyebrow">{en?'01 / ENTER':'01 / ادخل'}</p>
          <h2>{en?'Look up.':'انظر للأعلى.'}</h2>
          <p className="cap-text">{en?'Every ceiling begins as a line on a drawing and ends as light.':'كل سقف يبدأ خطاً على لوحة وينتهي ضوءاً.'}</p>
        </div>

        {[0,1,2].map(i=>(
          <div key={i} className="cap cap-low" data-cap {...win((['s0','s1','s2'] as const)[i])}>
            <p className="eyebrow">{`0${i+2} / ${en?'CRAFT':'حرفة'}`}</p>
            <h2>{svc(i)[0]}</h2>
            <p className="cap-text">{svc(i)[1]}</p>
          </div>
        ))}

        <div className="cap cap-low" data-cap {...win('end')}>
          <p className="eyebrow">{en?'05 / AL MASKAN':'05 / المسكن'}</p>
          <h2>{t.about}</h2>
          <div className="actions"><a className="btn" href="#contact">{t.cta} ↗</a><a className="outline" href="#about">{en?'Our story':'قصتنا'} ↓</a></div>
        </div>

        <i ref={bar} className="journey-progress" aria-hidden="true"/>
        <div ref={fade} className="journey-fade" aria-hidden="true"/>
      </div>
    </section>
  );
}
