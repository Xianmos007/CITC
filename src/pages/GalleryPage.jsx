import { useState, useEffect } from 'react';
import { Seo } from '../components/Seo.jsx';
import { CantLoad, TeamEmail } from '../components/TeamEmail.jsx';
import { galleryPage, photoAlts } from '../data/gallery.js';
import { useDialog } from '../hooks/useDialog.js';

// 'JAN 24, 2026' or 'March 31, 2025' -> a date, or null for other labels.
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function parseLabel(label = '') {
  const m = /^\s*([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})\s*$/i.exec(label);
  const month = m ? MONTHS.indexOf(m[1].toLowerCase()) : -1;
  return month < 0 ? null : new Date(Date.UTC(+m[3], month, +m[2]));
}
const inWords = (d, opts) => d.toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
const dayOf = (p) => {
  const d = parseLabel(p.when);
  return d ? inWords(d, { year: 'numeric', month: 'long', day: 'numeric' }) : p.when;
};
const monthOf = (p) => {
  const d = parseLabel(p.when);
  return d ? inWords(d, { year: 'numeric', month: 'long' }) : '';
};

const describe = (p) => p.caption || photoAlts[p.image.split('/').pop()] || `Photo from ${dayOf(p) || 'a work day'}`;

export function GalleryPage({ photos: all = [], loading = false, offline = false }) {
  const [month, setMonth] = useState('');
  const [active, setActive] = useState(null);

  const photos = all.filter((p) => p.image);
  const months = [...new Set(photos.map(monthOf).filter(Boolean))].sort(
    (a, b) => new Date(`1 ${b} UTC`) - new Date(`1 ${a} UTC`)
  );
  const shown = month ? photos.filter((p) => monthOf(p) === month) : photos;

  useEffect(() => {
    if (!active) return undefined;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') setActive(null); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [active]);

  const { hero, submitLine } = galleryPage;

  return (
    <div className="page">
      <Seo path="/gallery" />
      <section className="page-hero">
        <div className="wrap">
          <h1>{hero.heading}</h1>
          <p className="sub">{hero.sub}</p>
        </div>
      </section>

      <section className="sec sec-tight">
        <div className="wrap">
          {loading && <p>Loading…</p>}
          {offline && <CantLoad />}
          {months.length > 1 && (
            <div className="months" role="group" aria-label="Show photos from">
              {['', ...months].map((m) => (
                <button key={m} type="button" aria-pressed={month === m} onClick={() => setMonth(m)}>
                  {m || 'All'}
                </button>
              ))}
            </div>
          )}

          <div className="mosaic">
            {shown.map((p) => (
              <figure key={p.id} className={`tile tile-${p.shape} has-card-link`}>
                <div className="tile-photo">
                  <img src={p.image} alt={describe(p)} loading="lazy" />
                </div>
                <figcaption>
                  <span className="cap-when">{[dayOf(p), p.place].filter(Boolean).join('. ')}</span>
                  {p.caption && <span className="cap-text">{p.caption}</span>}
                </figcaption>
                <button
                  type="button"
                  className="card-link"
                  aria-label={`Open photo: ${describe(p)}`}
                  onClick={() => setActive(p)}
                />
              </figure>
            ))}
          </div>

          <p className="after-list">{submitLine} <TeamEmail subject="Serve Day photos" /></p>
        </div>
      </section>

      {active && (
        <Lightbox
          photo={active}
          onClose={() => setActive(null)}
          onStep={(delta) => {
            const i = shown.findIndex((x) => x.id === active.id);
            setActive(shown[(i + delta + shown.length) % shown.length]);
          }}
        />
      )}
    </div>
  );
}

// Mounted only while a photo is open, so useDialog can move focus in on
// open and hand it back to the tile that opened it on close.
function Lightbox({ photo, onClose, onStep }) {
  const dialogRef = useDialog();
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') onStep(-1);
      if (e.key === 'ArrowRight') onStep(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStep]);

  return (
    <div className="modal-scrim" onClick={onClose}>
      <div
        className="modal lightbox"
        role="dialog"
        aria-modal="true"
        aria-label={describe(photo)}
        tabIndex={-1}
        ref={dialogRef}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lb-photo">
          <img src={photo.image} alt={describe(photo)} />
        </div>
        <div className="lb-foot">
          <div>
            {photo.caption && <p>{photo.caption}</p>}
            <p className="lb-meta">{[dayOf(photo), photo.place].filter(Boolean).join('. ')}</p>
          </div>
          <div className="lb-nav">
            <button type="button" className="tl" onClick={() => onStep(-1)}>Previous</button>
            <button type="button" className="tl" onClick={() => onStep(1)}>Next</button>
            <button type="button" className="tl" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}
