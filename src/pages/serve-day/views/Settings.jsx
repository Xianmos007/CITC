import { useState } from 'react';
import { ago, daysUntil } from '../format.js';
import { Field } from '../parts.jsx';

export function Settings({ S, change, say, backend, onSignOut }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const e = S.event;
  const set = (f, clean = (v) => v) => (v) => { const x = clean(v); if (x !== null) change('Saved', (s) => { s.event[f] = x; }); };
  const text = (v) => v || null;

  const erase = async () => {
    setBusy(true);
    try {
      await backend.erasePhotos(e.id);
      change('Neighbors’ names, phones, addresses and pictures are erased', (s) => {
        s.photos = [];
        s.homes.forEach((h, i) => Object.assign(h, { name: `Property ${i + 1}`, phone: '', addr: '', want: '', note: '', requestId: null }));
        s.event.erasedAt = new Date().toISOString();
      }, { undo: false });
      setSure(false);
    } catch (err) { console.error('[CITC] erase failed', err); say('That didn’t finish. Try once more.'); } finally { setBusy(false); }
  };

  return (
    <main className="sd-wrap sd-main">
      <div className="sd-top"><h1>Settings</h1></div>
      <div className="sd-prop">
        <section>
          <h2>The day</h2>
          <div className="sd-facts" style={{ marginTop: 12 }}>
            <Field label="Name" value={e.name} onSave={set('name', text)} />
            <Field label="Date" type="date" value={e.date} onSave={set('date', text)} />
            <div className="sd-g2">
              <Field label="Meet at" value={e.place} onSave={set('place', text)} />
              <Field label="Meet time" value={e.meet} onSave={set('meet', text)} />
              <Field label="First stop" value={e.stop1} onSave={set('stop1', text)} />
              <Field label="Second stop" value={e.stop2} onSave={set('stop2', text)} />
              <Field label="Lunch" value={e.lunch} onSave={set('lunch', text)} />
              <Field label="Volunteer spots" type="number" min={0} max={5000} value={String(e.spots)} onSave={set('spots', (v) => (/^\d{1,4}$/.test(v) ? Number(v) : null))} />
            </div>
            <Field label="Planning Center sign-up number" inputMode="numeric" value={e.pcoId || ''} onSave={set('pcoId', (v) => (/^\d*$/.test(v) ? v || null : null))} />
          </div>
        </section>
        <section>
          <h2>After Serve Day</h2>
          <p style={{ margin: '12px 0' }}>
            Erase every neighbor’s name, phone, address, notes and pictures. Teams, volunteers and tools stay, so you can look back at how the day was set up.
          </p>
          {e.erasedAt && <p className="sd-soft" style={{ marginBottom: 12 }}>Last erased {ago(e.erasedAt)}.</p>}
          {!sure ? <button type="button" className="sd-b" disabled={!S.homes.length} onClick={() => setSure(true)}>Erase neighbors’ details</button> : (
            <div className="sd-warn">
              <span>This can’t be undone.{daysUntil(e.date) >= 0 && ' Serve Day hasn’t happened yet, and the team sheets need these details.'}</span>
              <span className="sd-row">
                <button type="button" className="sd-b sd-s" disabled={busy} onClick={erase}>{busy ? 'Erasing…' : 'Erase them'}</button>
                <button type="button" className="sd-b sd-s sd-p" disabled={busy} onClick={() => setSure(false)}>Keep them</button>
              </span>
            </div>
          )}
          {onSignOut && <div className="sd-blk"><h2>Your sign-in</h2><button type="button" className="sd-b" onClick={onSignOut}>Sign out</button></div>}
        </section>
      </div>
    </main>
  );
}
