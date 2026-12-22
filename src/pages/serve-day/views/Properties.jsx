import { useEffect, useState } from 'react';
import { JOBS, TN, TOOLS, full, gap, need, newId, onTeam, person, pics, sources, stopName, stopTime, team } from '../logic.js';
import { fullAddress, go, mapFrame, mapLink, plural } from '../format.js';
import { AddTool, Field, Step } from '../parts.jsx';
import { usePhotoLinks } from '../usePhotoLinks.js';

const blank = (S, extra) => ({
  id: newId(), name: 'New property', phone: '', addr: '', yes: false, lunch: false, team: null, float: null, stop: 1,
  jobs: [], adj: {}, want: '', note: '', saw: null, done: false, requestId: null,
  sort: Math.max(0, ...S.homes.map((h) => h.sort)) + 1, ...extra,
});

export function Properties({ S, change, say, backend, at }) {
  const [asking, setAsking] = useState(false);
  const [requests, setRequests] = useState([]);
  const h = S.homes.find((x) => x.id === at) || S.homes[0];
  const links = usePhotoLinks(backend, h ? pics(S, h.id).map((p) => p.path) : []);

  useEffect(() => { backend.yardHelp().then(setRequests, () => {}); }, [backend]);
  const open = requests.filter((r) => !S.homes.some((x) => x.requestId === r.id));

  const add = (extra, msg) => {
    const rec = blank(S, extra);
    change(msg, (s) => s.homes.push(rec));
    go(`properties-${rec.id}`);
  };
  const fromRequest = (r) => {
    add({
      name: r.name, phone: r.phone || r.email || '', addr: r.address, requestId: r.id, want: r.details || '',
      jobs: Object.keys(JOBS).filter((j) => ({ mow: 'mowing', hedges: 'trimming', haul: 'debris' })[j] && r.help_types.includes({ mow: 'mowing', hedges: 'trimming', haul: 'debris' }[j])),
      note: r.best_time ? `Best time to reach them: ${r.best_time}` : '',
    }, `${r.name} added from the yard help list`);
    setAsking(false);
  };

  return (
    <main className="sd-wrap sd-main">
      <div className="sd-top">
        <h1>Properties</h1>
        <div className="sd-row">
          {open.length > 0 && <button type="button" className="sd-b" aria-expanded={asking} onClick={() => setAsking(!asking)}>Add from yard help requests ({open.length})</button>}
          <button type="button" className="sd-b" onClick={() => add({}, 'New property added')}>Add a property</button>
        </div>
      </div>
      {asking && open.length > 0 && (
        <div className="sd-card" style={{ marginBottom: 18 }}>
          <h2>Yard help requests</h2>
          <ul className="sd-list">
            {open.map((r) => <li key={r.id}><span><b>{r.name}</b><br /><span className="sd-soft">{r.address}{r.details ? `. ${r.details}` : ''}</span></span><button type="button" className="sd-b sd-s" onClick={() => fromRequest(r)}>Add</button></li>)}
          </ul>
        </div>
      )}
      {S.homes.length > 0 && (
        <nav className="sd-ptabs" aria-label="Properties">
          {S.homes.map((x) => (
            <a key={x.id} href={`#properties-${x.id}`} aria-current={x.id === h.id ? 'true' : undefined}>
              {x.name}<small>{x.team ? team(S, x.team).name : 'No team'}, stop {x.stop}</small>
            </a>
          ))}
        </nav>
      )}
      {h ? <Property key={h.id} S={S} h={h} change={change} say={say} backend={backend} links={links} />
        : <p style={{ padding: '24px 0' }}>No properties yet. Add one, and give it a name, an address and what they need.</p>}
    </main>
  );
}

function Property({ S, h, change, say, backend, links }) {
  const [busy, setBusy] = useState(false);
  const edit = (msg, fn) => change(msg, (s) => fn(s.homes.find((x) => x.id === h.id)));
  const set = (field) => (v) => edit('Saved', (x) => { x[field] = v; });
  const T = h.team && team(S, h.team), F = h.float && team(S, h.float);
  const lead = T && person(S, T.leader);
  const n = need(h);
  const going = [...(h.team ? onTeam(S, h.team) : []), ...(h.float ? onTeam(S, h.float) : [])];
  const photos = pics(S, h.id);

  const upload = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    const paths = [];
    let bad = 0;
    for (const f of files) { try { paths.push(await backend.upload(f, S.event.id)); } catch (err) { console.warn('[CITC] picture not added', err); bad++; } }
    setBusy(false);
    if (paths.length) change(`${plural(paths.length, 'picture')} added${bad ? `, ${bad} didn’t work` : ''}`, (s) => {
      const last = Math.max(0, ...s.photos.map((p) => p.sort));
      paths.forEach((path, i) => s.photos.push({ id: newId(), home: h.id, path, sort: last + 1 + i }));
    });
    else say(`${plural(bad, 'file')} couldn’t be added as a picture`);
  };

  return (
    <div className="sd-prop">
      <div>
        <div className="sd-pics">
          {photos.map((p, i) => (
            <figure key={p.id}>
              <img src={links[p.path]} alt={`Picture ${i + 1} of ${h.name}’s place`} />
              <button type="button" onClick={() => change('Picture removed', (s) => { s.photos = s.photos.filter((x) => x.id !== p.id); })}>Remove</button>
            </figure>
          ))}
        </div>
        <label className="sd-up" style={{ marginTop: 10 }}>
          <input type="file" accept="image/*" multiple onChange={upload} disabled={busy} />{busy ? 'Adding…' : 'Add pictures'}
        </label>

        <section className="sd-blk">
          <h2>What they need</h2>
          <div className="sd-jobs">
            {Object.entries(JOBS).map(([k, j]) => (
              <label key={k}>
                <input type="checkbox" checked={h.jobs.includes(k)} onChange={(e) => { const on = e.target.checked; edit('', (x) => { x.jobs = Object.keys(JOBS).filter((y) => (y === k ? on : x.jobs.includes(y))); }); }} />{j[0]}
              </label>
            ))}
          </div>
          <div className="sd-facts" style={{ marginTop: 14 }}>
            <Field area label="In their words" value={h.want} onSave={set('want')} />
            <Field area label="Good to know before you knock" value={h.note} onSave={set('note')} />
          </div>
        </section>

        <section className="sd-blk">
          <h2>Tools for this property</h2>
          {TOOLS.filter(([t]) => n[t]).map(([t, name]) => {
            const short = gap(S, h, t);
            const from = sources(S, h, t);
            return (
              <div key={t} className="sd-need">
                <span>{name}</span>
                <Step name={name} n={n[t]} onStep={(by) => edit('', (x) => { x.adj[t] = (x.adj[t] || 0) + by; })} />
                <span className="sd-sm">
                  {from.map((s, i) => <span key={i}>{i > 0 && ', '}{s.who}{s.qty > 1 ? ` × ${s.qty}` : ''}{s.tag && <span className="sd-mute"> ({s.tag})</span>}</span>)}{' '}
                  {short > 0 && <a className="sd-chip sd-no" href="#tools">Need {short} more</a>}
                </span>
              </div>
            );
          })}
          {!Object.keys(n).length && <p className="sd-soft">Tick a job above and its tools show up here.</p>}
          <AddTool have={n} onAdd={(t) => edit(`${TN[t]} added`, (x) => { delete x.adj[t]; x.adj[t] = 1 - (need(x)[t] || 0); })} />
          {n.chainsaw && (
            <label className="sd-f" style={{ marginTop: 14, maxWidth: 280 }}>Who runs the chainsaw?
              <select value={h.saw || ''} onChange={(e) => set('saw')(e.target.value || null)}>
                <option value="">Choose one adult</option>
                {going.map((p) => <option key={p.id} value={p.id}>{full(p)}</option>)}
              </select>
            </label>
          )}
        </section>
      </div>

      <div>
        <div className="sd-facts">
          <div className="sd-row">
            {h.yes ? <span className="sd-chip sd-ok">Said yes</span> : <span className="sd-chip sd-no">Waiting on a yes</span>}
            {h.lunch && <span className="sd-chip sd-g">Coming to lunch</span>}
            {h.done && <span className="sd-chip sd-ok">Finished</span>}
          </div>
          <Field label="Name" value={h.name} onSave={(v) => v && set('name')(v)} />
          <Field label="Phone" type="tel" value={h.phone} onSave={set('phone')} />
          <Field label="Address" value={h.addr} onSave={set('addr')} />
          {h.addr && (backend.noMap
            ? <div className="sd-map"><b>The Google map goes here</b><div className="sd-sm sd-soft">This address is made up, so there’s no house to show.</div></div>
            : <div className="sd-frame"><iframe title={`Map of ${fullAddress(h.addr)}`} src={mapFrame(h.addr)} loading="lazy" referrerPolicy="no-referrer" /></div>)}
          {h.addr && <a className="sd-b" href={mapLink(h.addr)} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>}
          <div className="sd-g2">
            <label className="sd-f">Did they say yes?
              <select value={h.yes ? '1' : ''} onChange={(e) => set('yes')(e.target.value === '1')}><option value="1">Said yes</option><option value="">Waiting</option></select>
            </label>
            <label className="sd-f">Lunch with us?
              <select value={h.lunch ? '1' : ''} onChange={(e) => set('lunch')(e.target.value === '1')}><option value="1">Coming</option><option value="">Not yet</option></select>
            </label>
            <label className="sd-f">Team
              <select value={h.team || ''} onChange={(e) => set('team')(e.target.value || null)}><option value="">No team</option>{S.teams.filter((t) => t.kind === 'house').map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
            </label>
            <label className="sd-f">Extra crew
              <select value={h.float || ''} onChange={(e) => set('float')(e.target.value || null)}><option value="">None</option>{S.teams.filter((t) => t.kind === 'float').map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
            </label>
            <label className="sd-f">When
              <select value={h.stop} onChange={(e) => set('stop')(Number(e.target.value))}>{[1, 2].map((s) => <option key={s} value={s}>{stopName(s)}</option>)}</select>
            </label>
          </div>
        </div>
        <section className="sd-blk">
          <h2>Who’s going</h2>
          <p>{T ? <><b>{T.name}</b>, led by {lead ? full(lead) : 'nobody yet'}</> : 'No team yet'}{F ? `, with the ${F.name.toLowerCase()}` : ''}. {stopTime(S, h.stop)}.</p>
          <div className="sd-tools" style={{ marginTop: 12 }}>{going.map((p) => <span key={p.id} className="sd-chip">{full(p)}</span>)}</div>
        </section>
        <button type="button" className="sd-linkb sd-danger" style={{ marginTop: 20 }} onClick={() => { change(`${h.name} removed`, (s) => { s.homes = s.homes.filter((x) => x.id !== h.id); }); go('properties'); }}>Remove this property</button>
      </div>
    </div>
  );
}
