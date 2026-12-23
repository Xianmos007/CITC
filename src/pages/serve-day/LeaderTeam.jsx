import { useState } from 'react';
import { TN } from './logic.js';
import { mapLink, plural, telLink } from './format.js';

// One team on a leader's phone. `view` is what leaderView() allows them
// to see. Ticking a loaded tool stays on this phone; checking people in
// and finishing a property are saved for everyone.

const KEY = 'citc-serve-day-loaded';
const readLoaded = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

export function LeaderTeam({ view, onMark, onSignOut, busy }) {
  const [loaded, setLoaded] = useState(readLoaded);
  const load = (k, on) => {
    const next = { ...loaded, [k]: on };
    setLoaded(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private window: ticks last until it closes */ }
  };
  const { team, event, homes, people } = view;
  return (
    <div className="sd-phone">
      <div className="sd-row" style={{ justifyContent: 'space-between' }}>
        <h2>{team.name}</h2>
        {onSignOut && <button type="button" className="sd-b sd-s sd-q" onClick={onSignOut}>Sign out</button>}
      </div>
      <p className="sd-soft">Hi {view.leader}. Meet at {event.place} at {event.meet}.</p>

      {view.meals && (
        <><hr /><h2>Plan for {view.meals.total} meals</h2>
          <p>{plural(view.meals.volunteers, 'volunteer')} and {plural(view.meals.neighbors, 'neighbor')}. Ready at {event.lunch}.</p></>
      )}

      {homes.map((h) => (
        <section key={h.id}>
          <hr />
          <div className="sd-soft sd-sm">{h.stop}, {h.time}{h.withTeam && `, with ${h.withTeam}`}</div>
          <h2>{h.name}</h2>
          <p>{h.addr}{h.addr && h.phone && <br />}{h.phone}</p>
          {!h.yes && <p className="sd-err">Hasn’t said yes yet. Call before you go.</p>}
          {h.pics.length > 0 && <div className="sd-pics">{h.pics.map((p, i) => <figure key={p}><img src={p} alt={`Picture ${i + 1} of ${h.name}’s place`} loading="lazy" /></figure>)}</div>}
          <div className="sd-row" style={{ marginTop: 10 }}>
            {h.addr && <a className="sd-b sd-s" href={mapLink(h.addr)} target="_blank" rel="noopener noreferrer">Directions</a>}
            {/\d{7}/.test(h.phone.replace(/\D/g, '')) && <a className="sd-b sd-s" href={telLink(h.phone)}>Call</a>}
          </div>
          {h.jobs && <p style={{ marginTop: 14 }}><b>{h.jobs}</b></p>}
          {h.want && <p style={{ whiteSpace: 'pre-line' }}>{h.want}</p>}
          {h.note && <p className="sd-soft" style={{ marginTop: 8, whiteSpace: 'pre-line' }}>{h.note}</p>}
          {h.saw && <p style={{ marginTop: 8 }}>{h.saw} runs the chainsaw. Nobody else.</p>}
          {h.tools.length > 0 && <h3 style={{ marginTop: 18 }}>Load these tools</h3>}
          {h.tools.map((t) => (
            <label key={t.tool} className="sd-tick">
              <input type="checkbox" checked={Boolean(loaded[h.id + t.tool])} onChange={(e) => load(h.id + t.tool, e.target.checked)} />
              <span>{TN[t.tool]}{t.qty > 1 ? ` × ${t.qty}` : ''}</span>
              <span className="sd-e">{t.who.join('; ')} {t.short > 0 && <span className="sd-chip sd-no">Need {t.short}</span>}</span>
            </label>
          ))}
          <div className={h.done ? 'sd-done' : ''}>
            <label className="sd-tick" style={{ borderBottom: 0 }}>
              <input type="checkbox" checked={h.done} disabled={busy} onChange={(e) => onMark('done', h.id, e.target.checked)} />
              <span style={{ maxWidth: 'none' }}>We finished here</span>
            </label>
          </div>
        </section>
      ))}
      {!homes.length && !view.meals && <><hr /><p>No property yet. Check back closer to the day.</p></>}

      <hr />
      <h2>Your people</h2>
      <p className="sd-soft">{people.filter((p) => p.here).length} of {people.length} here</p>
      {people.map((p) => (
        <div key={p.id} className="sd-tick">
          <label className="sd-row" style={{ flex: '1 1 auto', flexWrap: 'nowrap', minHeight: 44, cursor: 'pointer' }}>
            <input type="checkbox" checked={p.here} disabled={busy} onChange={(e) => onMark('here', p.id, e.target.checked)} />{p.name}
          </label>
          <span className="sd-e">{p.size === 'Not given' ? 'No size' : p.size}</span>
          {p.phone && <a className="sd-b sd-s" href={telLink(p.phone)} aria-label={`Call ${p.name}`}>Call</a>}
        </div>
      ))}
    </div>
  );
}
