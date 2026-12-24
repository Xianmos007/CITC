import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router-dom';
import { cardPlace, cardWhen, isFeatured, shortTitle } from '../lib/format.js';

// =====================================================================
// Ways to help as a loose stack of cards. The front card sits straight;
// the next one leans out on the right and the last one on the left, each
// with its work and organization on the edge. Swipe, drag, the names on
// top, Previous/Next and the arrow keys all turn the stack.
// Styles: src/styles/deck.css
// =====================================================================

// Every card keeps its own tilt (degrees), so the stack looks set down by hand.
const TILTS = [1.9, 1.5, 2.2, 1.7, 2];

// Where a card lies, by how many cards are in front of it.
function pose(i, at, n) {
  const depth = (i - at + n) % n;
  const tilt = TILTS[i % TILTS.length];
  if (depth === 0) return { side: 'front', z: n, x: 0, y: 0, a: 0 };
  if (depth === 1) return { side: 'right', z: n - 1, x: 1, y: 3, a: tilt };
  if (depth === n - 1) return { side: 'left', z: 1, x: -1, y: -2, a: -tilt };
  const odd = depth % 2;
  return { side: 'mid', z: n - depth, x: odd ? -0.2 : 0.25, y: odd ? 5 : -3, a: (odd ? 1 : -1) * (tilt + 1.3) };
}

/** What a card says. Also the admin editor's preview (`preview` = not clickable). */
export function DeckCard({ o, preview = false }) {
  const [badImage, setBadImage] = useState(null);
  const full = !o.signupUrl && (Number(o.filled) || 0) >= (Number(o.total) || 1);
  const title = shortTitle(o);
  const place = cardPlace(o);
  const text = o.cardText || o.desc;
  const hasPhoto = o.cardImage && o.cardImage !== badImage;
  const label = full ? 'Join the waitlist' : isFeatured(o) && title.length < 16 ? `Sign up for ${title}` : 'Sign up';
  const btn = `btn ${full ? 'deck-btn-line' : 'deck-btn'}`;
  return (
    <div className={`deck-in${hasPhoto ? ' has-photo' : ''}`}>
      {o.partner && <p className="deck-org">{o.partner}</p>}
      {hasPhoto && (
        <div className="deck-photo grain">
          <img src={o.cardImage} alt="" draggable="false" onError={() => setBadImage(o.cardImage)} />
        </div>
      )}
      <div className="deck-txt">
        <h2 className={title.length > 30 ? 'long' : undefined}>{title}</h2>
        <p className="deck-when">{cardWhen(o)}{full && <><br />All spots are filled.</>}</p>
        {place && <p>{place}</p>}
        {text && <p className={`deck-desc${o.cardText ? '' : ' clamp'}`}>{text}</p>}
        {preview ? (
          <span className={btn}>{label}</span>
        ) : (
          <Link className={btn} to={`/volunteer/${o.id}`} state={{ fromSite: true }} aria-label={`${full ? label : 'Sign up'}: ${title}`}>
            {label}
          </Link>
        )}
      </div>
    </div>
  );
}

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function OppDeck({ list }) {
  const n = list.length;
  const [picked, setAt] = useState(0);
  const at = Math.min(picked, n - 1);
  const cards = useRef([]);
  const tabs = useRef(null);
  const busy = useRef(false);
  const queued = useRef(null);
  const grab = useRef(null);
  const dragged = useRef(false);

  // Keep the current name in view in its row.
  useEffect(() => {
    const row = tabs.current;
    const tab = row?.children[at];
    if (tab) row.scrollTo({ left: tab.offsetLeft - 24, behavior: still() ? 'instant' : 'smooth' });
  }, [at]);

  // The front card goes out to the side and under the stack, or another
  // card comes out from under it and lands on top.
  async function go(to, focusCard = false) {
    const k = (to + n) % n;
    const from = Math.min(picked, n - 1);
    // A press during a turn waits for it to finish.
    if (busy.current) {
      queued.current = () => latest.current(k, focusCard);
      return;
    }
    if (k === from || n < 2) return;
    const next = k === (from + 1) % n;
    const el = cards.current[next ? from : k];
    const start = getComputedStyle(el).transform;
    el.style.transform = '';
    delete el.dataset.drag;
    if (still() || !el.animate) {
      flushSync(() => setAt(k));
    } else {
      busy.current = true;
      const dir = next || pose(k, from, n).side !== 'right' ? -1 : 1;
      const out = `translate(${el.offsetWidth * 1.04 * dir}px, -6px) rotate(${dir * 5}deg)`;
      el.style.transition = 'none';
      try {
        const leave = el.animate([{ transform: start }, { transform: out }], { duration: 230, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' });
        await leave.finished;
        flushSync(() => setAt(k));
        const rest = getComputedStyle(el).getPropertyValue('--rest') || 'none';
        const land = el.animate([{ transform: out }, { transform: rest }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' });
        leave.cancel();
        await land.finished;
      } catch {
        setAt(k); // the page moved on mid-turn
      }
      el.style.transition = '';
      busy.current = false;
    }
    if (focusCard) cards.current[k]?.querySelector('.btn')?.focus({ preventScroll: true });
    const waiting = queued.current;
    queued.current = null;
    waiting?.(k);
  }
  const latest = useRef(go);
  useEffect(() => { latest.current = go; });

  const turn = (step) => {
    if (busy.current) queued.current = (k) => latest.current(k + step);
    else go(at + step);
  };

  const onPointerDown = (e) => {
    dragged.current = false;
    const el = cards.current[at];
    if (busy.current || n < 2 || e.button !== 0 || !el?.contains(e.target)) return;
    grab.current = { el, id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
  };
  const onPointerMove = (e) => {
    const g = grab.current;
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x;
    if (!dragged.current) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - g.y)) return;
      dragged.current = true;
      g.el.setPointerCapture(e.pointerId);
      g.el.dataset.drag = '';
    }
    const x = dx < 0 ? dx : dx * 0.35;
    g.el.style.transform = `translate(${x}px, 0) rotate(${x / 45}deg)`;
  };
  const onPointerEnd = (e) => {
    const g = grab.current;
    if (!g || e.pointerId !== g.id) return;
    grab.current = null;
    if (!dragged.current) return;
    const dx = e.clientX - g.x;
    const fast = Math.abs(dx) / Math.max(1, e.timeStamp - g.t) > 0.45;
    if (e.type === 'pointerup' && dx < 0 && (dx < -80 || (fast && dx < -24))) {
      go(at + 1);
      return;
    }
    delete g.el.dataset.drag;
    g.el.style.transform = '';
    if (e.type === 'pointerup' && (dx > 80 || (fast && dx > 24))) go(at - 1);
  };
  // A drag that ends on the button isn't a press of the button.
  const onClickCapture = (e) => {
    if (!dragged.current) return;
    dragged.current = false;
    e.preventDefault();
    e.stopPropagation();
  };
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step || n < 2) return;
    e.preventDefault();
    turn(step);
  };

  return (
    <div className={`deck${n === 1 ? ' one' : ''}`}>
      {n > 1 && (
        <div className="deck-tabs" role="group" aria-label="Ways to help" ref={tabs}>
          {list.map((o, i) => (
            <button key={o.id} type="button" aria-current={i === at} onClick={() => go(i)}>{shortTitle(o)}</button>
          ))}
        </div>
      )}
      <div
        className="deck-pile"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
        onKeyDown={onKeyDown}
        onDragStart={(e) => e.preventDefault()}
      >
        {list.map((o, i) => {
          const p = pose(i, at, n);
          const front = p.side === 'front';
          return (
            <article
              key={o.id}
              ref={(el) => { cards.current[i] = el; }}
              className="deck-card"
              data-side={p.side}
              data-color={o.cardColor}
              style={{ '--x': p.x, '--y': `${p.y}px`, '--a': p.a, zIndex: p.z }}
            >
              <div className="deck-front" inert={!front}><DeckCard o={o} /></div>
              {!front && (
                <button type="button" className="deck-edge" aria-label={`Show ${shortTitle(o)}${o.partner ? `, ${o.partner}` : ''}`} onClick={() => go(i, true)}>
                  <b>{shortTitle(o)}</b><span>{o.partner}</span>
                </button>
              )}
            </article>
          );
        })}
      </div>
      {n > 1 && (
        <div className="deck-step">
          <button type="button" onClick={() => turn(-1)}>Previous</button>
          <button type="button" onClick={() => turn(1)}>Next</button>
        </div>
      )}
      <p className="deck-live" role="status">{n > 1 ? `${shortTitle(list[at])}, ${at + 1} of ${n}` : ''}</p>
    </div>
  );
}
