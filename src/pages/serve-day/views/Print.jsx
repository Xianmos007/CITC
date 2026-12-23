import { useState } from 'react';
import { full, gaps, homesOf, onTeam, person, shirts, team, toHandOut } from '../logic.js';
import { plural } from '../format.js';
import { rosterSheet, teamSheets } from '../makePdf.js';

export function Print({ S, backend }) {
  const [by, setBy] = useState('team');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const missing = gaps(S);

  const make = async (what) => {
    setBusy(true); setNote('Making the PDF…');
    try {
      const ids = what === 'all' ? S.teams.map((t) => t.id) : [what];
      const name = what === 'roster' ? `${S.event.name} roster.pdf` : what === 'all' ? `${S.event.name} team sheets.pdf` : `${S.event.name} ${team(S, what).name}.pdf`;
      const { doc, missing: lost } = what === 'roster' ? await rosterSheet(S, by) : await teamSheets(S, ids, backend);
      if (backend.savePdf) await backend.savePdf(doc.output('blob'), name); else doc.save(name);
      setNote(`${name} is ready. Open it and print.${lost ? ` ${plural(lost, 'picture')} didn’t load and ${lost === 1 ? 'was' : 'were'} left off.` : ''}`);
    } catch (e) {
      console.error('[CITC] PDF failed', e);
      setNote(e.plain || 'The PDF didn’t save. Try once more.');
    } finally { setBusy(false); }
  };

  return (
    <main className="sd-wrap sd-main">
      <div className="sd-top">
        <div>
          <h1>Print</h1>
          <p>Letter size, ready for any printer. Each sheet has the properties, the tools to load and a box to check people in.</p>
        </div>
        <button type="button" className="sd-b sd-p" disabled={busy || !S.teams.length} onClick={() => make('all')}>All team sheets in one PDF</button>
      </div>
      <p className="sd-soft" role="status">{note}</p>
      <section className="sd-blk" style={{ marginTop: 8 }}>
        <h2>Team sheets</h2>
        <div className="sd-sheets">
          {S.teams.map((t) => {
            const homes = homesOf(S, t.id);
            return (
              <div key={t.id} className="sd-card sd-sheet">
                <div>
                  <h3>{t.name}</h3>
                  <p className="sd-soft sd-sm" style={{ marginTop: 4 }}>
                    {t.leader ? `For ${full(person(S, t.leader))}` : 'No leader yet'}. {plural(onTeam(S, t.id).length, 'person', 'people')}{homes.length ? `, ${plural(homes.length, 'property', 'properties')}` : ''}.
                  </p>
                  {missing.some((g) => homes.some((h) => h.id === g.home)) && <span className="sd-chip sd-no" style={{ marginTop: 8 }}>Tools still missing</span>}
                </div>
                <button type="button" className="sd-b sd-s" disabled={busy} onClick={() => make(t.id)}>Get the PDF</button>
              </div>
            );
          })}
          {!S.teams.length && <p>No teams yet.</p>}
        </div>
      </section>
      <section className="sd-blk">
        <h2>Roster</h2>
        <div className="sd-card">
          <div className="sd-top" style={{ marginBottom: 14 }}>
            <p style={{ margin: 0 }}>Everyone, with t-shirt size, team and church.</p>
            <div className="sd-row">
              <label className="sd-f">Sort by<select value={by} onChange={(e) => setBy(e.target.value)}><option value="team">Team</option><option value="last">Last name</option></select></label>
              <button type="button" className="sd-b sd-p" style={{ alignSelf: 'end' }} disabled={busy} onClick={() => make('roster')}>Get the roster PDF</button>
            </div>
          </div>
          <div className="sd-tools">{shirts(S).map(([z, n]) => <span key={z} className="sd-chip">{z} <b>{n}</b></span>)}</div>
          <p className="sd-soft" style={{ marginTop: 12 }}>{plural(toHandOut(S), 'shirt')} to hand out.</p>
        </div>
      </section>
    </main>
  );
}
