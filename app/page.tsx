'use client';
import {useState,useEffect,useRef} from 'react';
import type {FormEvent,CSSProperties} from 'react';
import {initial,loadSite} from './cms';
import './showcase.css';

const SECTION_IDS=['about','expertise','projects','contact'];
const CATEGORIES=['all','villa','office','other'];
// Per-item index used by CSS to stagger the reveal animation.
const stagger=(i:number)=>({'--i':i} as CSSProperties);

export default function Home(){
  const [lang,setLang]=useState<'en'|'ar'>('en');
  const [menu,setMenu]=useState(false);
  const [filter,setFilter]=useState('all');
  const [site,setSite]=useState(initial);
  const [selected,setSelected]=useState<number|null>(null);
  const [scrolled,setScrolled]=useState(false);
  const [ready,setReady]=useState(false);
  const modal=useRef<HTMLDialogElement>(null);

  // Load published content from the CMS (unchanged behaviour).
  useEffect(()=>{loadSite().then(setSite).catch(console.error)},[]);

  const {company,copy,projects}=site;
  const t=copy[lang];
  const gallery=projects.filter(p=>p.image&&(filter==='all'||p.category===filter));
  const active=selected===null?undefined:gallery[selected];

  // Photo viewer dialog.
  useEffect(()=>{
    const d=modal.current;
    if(selected!==null&&d&&!d.open)d.showModal();
    if(selected===null&&d?.open)d.close();
  },[selected]);

  // Language: update <html lang/dir>.
  useEffect(()=>{
    document.documentElement.lang=lang;
    document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  },[lang]);

  // Header turns solid after scrolling past the top.
  useEffect(()=>{
    const onScroll=()=>setScrolled(window.scrollY>40);
    onScroll();
    window.addEventListener('scroll',onScroll,{passive:true});
    return()=>window.removeEventListener('scroll',onScroll);
  },[]);

  // Enable reveal animations only once JS is running, so content is never hidden without it.
  useEffect(()=>{setReady(true)},[]);
  useEffect(()=>{
    const els=Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]:not(.in)'));
    if(!('IntersectionObserver' in window)){els.forEach(e=>e.classList.add('in'));return}
    const io=new IntersectionObserver(entries=>{
      entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
    },{threshold:.12,rootMargin:'0px 0px -6% 0px'});
    els.forEach(e=>io.observe(e));
    return()=>io.disconnect();
  },[site,filter,lang,ready]);

  function enquiry(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const d=new FormData(e.currentTarget);
    const msg=t.fields.map((x,i)=>`${x}: ${d.get(['name','reply','type','details'][i])}`).join('\n');
    window.open(`https://wa.me/${company.whatsapp}?text=${encodeURIComponent(msg)}`,'_blank','noopener,noreferrer');
  }

  const [heroA,heroB]=t.hero.split('\n');
  const serviceNames=t.services.map(s=>s[0]);
  const heroGradient=`linear-gradient(${lang==='ar'?270:90}deg,rgba(14,13,12,.92),rgba(14,13,12,.4))`;

  return (
    <div className={'showcase'+(ready?' js':'')}>
      <header className={scrolled||menu?'scrolled':''}>
        <a href="#home" className="brand">
          <img className="brand-logo" src={site.logo||'/al-maskan-logo.png'} alt=""/>
          <span>AL MASKAN<small>{lang==='en'?'GYPSUM SPECIALISTS · EST. 2006':'أعمال الجبس · منذ 2006'}</small></span>
        </a>
        <nav className={menu?'open':''} aria-label="Main navigation">
          {t.nav.map((x,i)=>(i===2&&!site.showProjects)?null:<a key={x} href={'#'+SECTION_IDS[i]} onClick={()=>setMenu(false)}>{x}</a>)}
        </nav>
        <div className="header-actions">
          <button className="lang" onClick={()=>setLang(lang==='en'?'ar':'en')}>{lang==='en'?'العربية':'English'}</button>
          <button className="mobile" onClick={()=>setMenu(!menu)} aria-expanded={menu}>{t.menu}</button>
        </div>
      </header>

      <main id="home">
        <section className="hero">
          <div className="hero-art" style={site.heroImage?{backgroundImage:`${heroGradient},url(${JSON.stringify(site.heroImage)})`}:undefined}/>
          <div className="hero-cove" aria-hidden="true"/>
          <div className="hero-display" aria-hidden="true">{lang==='en'?<>LOOK<span>UP.</span></>:<>انظر<span>للأعلى.</span></>}</div>
          <div className="hero-index" aria-hidden="true">AM / 001</div>
          <div className="hero-content">
            <p className="eyebrow">{t.tag}</p>
            <h1><span>{heroA}</span>{heroB&&<span className="accent">{heroB}</span>}</h1>
            <p className="lead">{t.intro}</p>
            <div className="actions">
              <a className="btn" href="#contact">{t.cta} ↗</a>
              <a className="outline" href="#expertise">{t.explore} ↓</a>
            </div>
          </div>
          <a className="scroll-cue" href="#about" aria-label={t.nav[0]}><span aria-hidden="true">↓</span></a>
          {!site.heroImage&&<span className="art-note">{t.concept}</span>}
        </section>

        <div className="stats">
          {site.stats.map((n,i)=><div key={i} data-reveal style={stagger(i)}><strong>{n}</strong><span>{t.stats[i]}</span></div>)}
        </div>

        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {[0,1].map(g=><div className="marquee-group" key={g}>{[...serviceNames,...serviceNames].map((n,i)=><span key={i}>{n}</span>)}</div>)}
          </div>
        </div>

        <section id="about" className="section split">
          <div data-reveal>
            <p className="eyebrow">{t.aboutTag}</p>
            <h2>{t.about}</h2>
          </div>
          <p className="bodycopy" data-reveal style={stagger(1)}>{t.aboutText}</p>
        </section>

        <section id="expertise" className="section services">
          <span className="section-coordinate" aria-hidden="true">AM / 002</span>
          <div data-reveal>
            <p className="eyebrow">{t.expertTag}</p>
            <h2>{t.expert}</h2>
          </div>
          <div className="cards">
            {t.services.map(([title,desc],i)=>(
              <article key={title} data-reveal style={stagger(i)}>
                <div className={'detail detail-'+i}><span>0{i+1}</span></div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </section>

        {site.showProjects&&(
          <section id="projects" className="section">
            <div data-reveal>
              <p className="eyebrow">{t.workTag}</p>
              <h2>{t.work}</h2>
              <p className="gallery-intro">{lang==='en'?'A closer look at our gypsum craftsmanship.':'نظرة عن قرب على حرفيتنا في أعمال الجبس.'}</p>
            </div>
            {projects.length===0?(
              <div className="gallery-await" data-reveal>
                <div className="gallery-drawing" aria-hidden="true"/>
                <div>
                  <p className="eyebrow">{lang==='en'?'PORTFOLIO / 001':'معرض المشاريع / 001'}</p>
                  <h3>{lang==='en'?'Our gallery is taking shape.':'معرض مشاريعنا قيد الإعداد.'}</h3>
                  <p>{t.workText}</p>
                  <a href="#contact">{t.cta} ↗</a>
                </div>
              </div>
            ):(
              <>
                <div className="filters">
                  {CATEGORIES.map((f,i)=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{t.filters[i]}</button>)}
                </div>
                <div className="cards">
                  {gallery.map((p,i)=>(
                    <article key={i} data-reveal style={stagger(i%2)}>
                      <button className="gallery-photo" onClick={()=>setSelected(i)} aria-label={(lang==='en'?'View ':'عرض ')+(lang==='en'?p.title:p.titleAr)}>
                        <img loading="lazy" src={p.image} alt={lang==='en'?p.title:p.titleAr}/>
                        <span aria-hidden="true">↗</span>
                      </button>
                      <div className="gallery-caption">
                        <span className="eyebrow">{String(i+1).padStart(2,'0')} / {t.filters[CATEGORIES.indexOf(p.category)]}</span>
                        <h3>{lang==='en'?p.title:p.titleAr}</h3>
                      </div>
                    </article>
                  ))}
                </div>
                {gallery.length===0&&<p>{lang==='en'?'No photographs in this category yet.':'لا توجد صور في هذه الفئة حالياً.'}</p>}
              </>
            )}
          </section>
        )}

        <section id="contact" className="section contact split">
          <div data-reveal>
            <p className="eyebrow">{t.contactTag}</p>
            <h2>{t.contact}</h2>
            <p>{t.contactText}</p>
            <address>
              <a dir="ltr" href={'tel:'+company.phone}>{company.phone}</a>
              <a href={'mailto:'+company.email}>{company.email}</a>
              <span>{company.address}</span>
              <a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(company.address)} target="_blank" rel="noreferrer">{t.map} ↗</a>
            </address>
          </div>
          <form onSubmit={enquiry} data-reveal style={stagger(1)}>
            <label>{t.fields[0]}<input name="name" required maxLength={100}/></label>
            <label>{t.fields[1]}<input name="reply" required maxLength={150}/></label>
            <label>{t.fields[2]}<select name="type">{t.types.map(x=><option key={x}>{x}</option>)}</select></label>
            <label>{t.fields[3]}<textarea name="details" required rows={4} maxLength={2000}/></label>
            <button className="btn" type="submit">{t.send} ↗</button>
            <small>{t.note}</small>
          </form>
        </section>
      </main>

      <dialog
        ref={modal}
        className="gallery-modal"
        aria-label={lang==='en'?'Project photograph':'صورة المشروع'}
        onClose={()=>setSelected(null)}
        onClick={e=>{if(e.target===e.currentTarget)setSelected(null)}}
        onKeyDown={e=>{
          if(selected===null||!gallery.length)return;
          if(e.key==='ArrowRight')setSelected((selected+1)%gallery.length);
          if(e.key==='ArrowLeft')setSelected((selected-1+gallery.length)%gallery.length);
        }}
      >
        {active&&(
          <div className="gallery-modal-inner">
            <button autoFocus className="modal-close" onClick={()=>setSelected(null)} aria-label={lang==='en'?'Close':'إغلاق'}>×</button>
            <img src={active.image} alt={lang==='en'?active.title:active.titleAr}/>
            <div className="modal-bar">
              <button onClick={()=>setSelected((selected!-1+gallery.length)%gallery.length)} aria-label={lang==='en'?'Previous':'السابق'}>←</button>
              <span>{lang==='en'?active.title:active.titleAr} · {selected!+1}/{gallery.length}</span>
              <button onClick={()=>setSelected((selected!+1)%gallery.length)} aria-label={lang==='en'?'Next':'التالي'}>→</button>
            </div>
          </div>
        )}
      </dialog>

      <footer>
        <span>{company.name}</span>
        <span>© {new Date().getFullYear()} · {t.rights}</span>
        {company.socials.map(s=><a key={s.url} href={s.url} rel="noreferrer" target="_blank">{s.label}</a>)}
      </footer>
      <a className="floating" href={'https://wa.me/'+company.whatsapp} target="_blank" rel="noreferrer" aria-label="WhatsApp">WhatsApp ↗</a>
    </div>
  );
}
