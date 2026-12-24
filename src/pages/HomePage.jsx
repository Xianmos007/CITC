import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { home } from '../data/home.js';
import { homeSections as show } from '../data/homeSections.js';
import { photoRow, serveDayPhoto } from '../data/homePhotos.js';
import { Seo } from '../components/Seo.jsx';
import { HeroScene } from '../components/HeroScene.jsx';
import { OppCard } from '../components/OppCard.jsx';
import { PartnerRow } from '../components/PartnerRow.jsx';
import { Scripture } from '../components/Scripture.jsx';
import { useReveal } from '../hooks/useReveal.js';
import { signupOwner } from '../lib/content.js';
import {
  compareOpportunities, isFeatured, isUpcoming, placeParts, shortTitle, todayLocalISO, whenParts,
} from '../lib/format.js';

/* Photos in the strip drift at slightly different speeds as you scroll. */
function useDrift(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const els = [...root.querySelectorAll('.shot-in[data-speed]')];
    let frame = 0;
    const run = () => {
      frame = 0;
      if (window.innerWidth <= 980) return;
      const vh = window.innerHeight;
      els.forEach((el) => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        const offset = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.speed);
        el.style.setProperty('--py', `${offset.toFixed(1)}px`);
      });
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(run); };
    window.addEventListener('scroll', onScroll, { passive: true });
    run();
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [rootRef]);
}

/* ============ Hero ============ */
function Hero({ opportunities }) {
  const { hero } = home;
  return (
    <section className="hero">
      <div className="hero-copy">
        <h1 className="hero-title" aria-label={hero.headlineWords.join(' ')}>
          {hero.headlineWords.map((w, i) => (
            <span key={i} aria-hidden="true">
              <span className="word" style={{ animationDelay: `${i * 0.08 + 0.12}s` }}>{w}</span>{' '}
            </span>
          ))}
        </h1>
        <p className="hero-sub fade-in" style={{ '--d': '.75s' }}>{hero.sub}</p>
        <div className="fade-in" style={{ '--d': '.9s' }}>
          <Link className="btn btn-primary" to="/volunteer">{hero.button}</Link>
        </div>
        <p className="hero-scripture fade-in" style={{ '--d': '1.05s' }}>
          <Scripture text={hero.scripture} /> <b>{hero.scriptureAttribution}</b>
        </p>
      </div>
      <HeroScene opportunities={opportunities} />
    </section>
  );
}

/* ============ Serve Day: the next featured date ============ */
function ServeDay({ o }) {
  const title = o ? shortTitle(o) : '';
  const { date, time } = whenParts(o);
  const place = placeParts(o);
  const button = `Sign up for ${title}`;
  return (
    <div className="vision-wrap">
      <section className={`vision ${o ? '' : 'waiting'}`} aria-hidden={!o}>
        <div className="vision-photo grain" aria-hidden="true">
          <img src={serveDayPhoto} alt="" />
        </div>
        {o && (
          <div className="vision-grid">
            <h2>{title}</h2>
            <div>
              <p className="when">{date}{time && <><br />{time}</>}</p>
              {place.name && (
                <p className="where">Meet at {place.name}{place.address && <><br />{place.address}</>}</p>
              )}
              {o.desc && <p>{o.desc}</p>}
              {o.signupUrl ? (
                <>
                  <a className="btn btn-gold" href={o.signupUrl}>{button}</a>
                  <p className="fine">Sign-up is on {signupOwner(o)}’s page.</p>
                </>
              ) : (
                <Link className="btn btn-gold" to={`/volunteer/${o.id}`} state={{ fromSite: true }}>{button}</Link>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function OtherWays({ list }) {
  const shown = list.slice(0, 4);
  return (
    <section className="sec">
      <div className="wrap">
        <h2 className="reveal">{home.otherWays.heading}</h2>
        <div className="ways">{shown.map((o) => <OppCard key={o.id} o={o} />)}</div>
        {list.length > shown.length && (
          <p className="after-list"><Link to="/volunteer">See all {list.length} ways to help</Link></p>
        )}
      </div>
    </section>
  );
}

/* ============ Photo row ============ */
function PhotoRow() {
  const { heading, body, link } = home.photoRow;
  return (
    <section className="sec sec-tight">
      <div className="wrap">
        <div className="row-head reveal">
          <h2>{heading}</h2>
          <p>{body} <Link to="/gallery">{link}</Link></p>
        </div>
        <div className="shots">
          {photoRow.map((p, i) => (
            <figure key={i} className="shot reveal" style={{ '--off': `${p.off}px`, '--rd': `${i * 0.06}s` }}>
              <div className="shot-in grain" data-speed={p.speed} style={{ '--ar': p.ar, '--pos': p.pos }}>
                <img src={p.src} alt={p.alt} loading="lazy" />
              </div>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function YardHelp() {
  const { heading, body, button, spanishLink } = home.yardHelp;
  return (
    <section className="sec yard-band">
      <div className="wrap">
        <h2 className="reveal">{heading}</h2>
        <p>{body}</p>
        <p className="yard-links">
          <Link className="btn btn-primary" to="/help">{button}</Link>
          <Link to="/help?lang=es" lang="es">{spanishLink}</Link>
        </p>
      </div>
    </section>
  );
}

function Partners({ partners }) {
  const churches = partners.filter((p) => p.kind === 'church');
  const ministries = partners.filter((p) => p.kind !== 'church' && p.status === 'Active');
  return (
    <section className="sec">
      <div className="wrap">
        <h2 className="reveal">{home.partners.heading}</h2>
        <div className="ways">{[...churches, ...ministries].map((p) => <PartnerRow key={p.id} p={p} />)}</div>
      </div>
    </section>
  );
}

/* ============ HomePage ============ */
export function HomePage({ opportunities = [], partners = [], loading = false }) {
  const rootRef = useRef(null);
  useReveal(rootRef);
  useDrift(rootRef);

  // Upcoming needs, featured first, then soonest.
  const today = todayLocalISO();
  const upcoming = opportunities.filter((o) => isUpcoming(o, today)).sort(compareOpportunities);
  const next = show.serveDay ? upcoming.find((o) => isFeatured(o) && !o.isOngoing && o.eventDate) : null;
  const others = upcoming.filter((o) => o !== next);

  return (
    <div className="page" ref={rootRef}>
      <Seo path="/" />
      <Hero opportunities={upcoming} />
      {show.serveDay && (next || loading) && <ServeDay o={next} />}
      {show.otherWays && others.length > 0 && <OtherWays list={others} />}
      {show.photoRow && <PhotoRow />}
      {show.yardHelp && <YardHelp />}
      {show.partners && partners.length > 0 && <Partners partners={partners} />}
    </div>
  );
}
