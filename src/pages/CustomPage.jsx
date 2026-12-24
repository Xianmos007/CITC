import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo.jsx';
import { PhotoBand } from '../components/PhotoCollage.jsx';
import { useReveal } from '../hooks/useReveal.js';
import { safeLink, safeImage } from '../data/pageTemplates.js';

// A page made in the admin panel (Pages tab → New page), drawn from one
// of the templates in src/data/pageTemplates.js.

function ButtonLink({ link, label, primary }) {
  const to = safeLink(link);
  if (!to || !label) return null;
  const cls = `btn ${primary ? 'btn-primary' : 'btn-ghost'}`;
  return to.startsWith('/') ? (
    <Link className={cls} to={to}>{label}</Link>
  ) : (
    <a className={cls} href={to} {...(to.startsWith('https') ? { target: '_blank', rel: 'noreferrer' } : {})}>
      {label}
    </a>
  );
}

function Cta({ cta }) {
  if (!cta || !cta.heading) return null;
  return (
    <section className="sec sec-tight">
      <div className="wrap">
        <h2>{cta.heading}</h2>
        {cta.body && <p>{cta.body}</p>}
        <p><ButtonLink link={cta.buttonLink} label={cta.buttonLabel} primary /></p>
      </div>
    </section>
  );
}

export function CustomPage({ page }) {
  const c = page.content || {};
  const rootRef = useRef(null);
  useReveal(rootRef);
  const heroPhoto = safeImage(c.photo?.src);

  return (
    <div className="page" ref={rootRef}>
      <Seo path={`/${page.slug}`} title={`${page.title} · Church in the City`} description={c.sub || undefined} />
      <section className="page-hero">
        <div className="wrap">
          <div className="page-hero-text">
            <h1>
              {[c.headingLine1, c.headingEm, c.headingLine2].filter(Boolean).join(' ')}
            </h1>
            {c.sub && <p className="sub">{c.sub}</p>}
          </div>
        </div>
      </section>

      {page.template === 'simple' && (
        <>
          {heroPhoto && <PhotoBand photo={{ src: heroPhoto, alt: c.photo.alt || '', caption: c.photo.caption }} />}
          {(c.paragraphs || []).some(Boolean) && (
            <section className="sec sec-tight">
              <div className="wrap">
                <div className="custom-prose reveal">
                  {c.paragraphs.filter(Boolean).map((p, i) => (
                    <p key={i} className="who-body">{p}</p>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {page.template === 'sections' &&
        (c.blocks || []).map((b, i) => {
          const img = safeImage(b.photo?.src);
          return (
            <section key={i} className="sec sec-tight">
              <div className="wrap">
                <div className={`custom-block reveal ${img ? 'has-photo' : ''} ${i % 2 ? 'flip' : ''}`}>
                  <div>
                    {b.heading && <h2>{b.heading}</h2>}
                    {(b.text || '').split(/\n{2,}/).filter(Boolean).map((t, j) => (
                      <p key={j} className="who-body">{t}</p>
                    ))}
                  </div>
                  {img && <img className="custom-block-photo" src={img} alt={b.photo.alt || ''} loading="lazy" />}
                </div>
              </div>
            </section>
          );
        })}

      <Cta cta={c.cta} />
    </div>
  );
}
