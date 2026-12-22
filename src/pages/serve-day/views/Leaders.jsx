import { useState } from 'react';
import { full, leaderView, newId, person, pics, homesOf } from '../logic.js';
import { longDay } from '../format.js';
import { LeaderTeam } from '../LeaderTeam.jsx';
import { usePhotoLinks } from '../usePhotoLinks.js';

const sixDigits = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');

export function Leaders({ S, change, say, backend }) {
  const [at, setAt] = useState('');
  const [open, setOpen] = useState('');
  const T = S.teams.find((t) => t.id === at) || S.teams.find((t) => t.leader && t.kind === 'house') || S.teams[0];
  const links = usePhotoLinks(backend, T ? homesOf(S, T.id).flatMap((h) => pics(S, h.id)).map((p) => p.path) : []);

  const view = T && leaderView(S, T.id);
  view?.homes.forEach((h) => { h.pics = h.pics.map((p) => links[p]).filter(Boolean); });

  const make = (t, msg) => change(msg, (s) => {
    s.codes = s.codes.filter((c) => c.team !== t.id);
    s.codes.push({ id: newId(), team: t.id, leader: t.leader, code: sixDigits() });
  });
  const note = (t, code) => `Hi ${person(S, t.leader).first}, here’s your team for ${S.event.name} on ${longDay(S.event.date)}: ${window.location.origin}/serve-day\n\nSign in with your name, ${full(person(S, t.leader))}, and this code: ${code}`;
  const copy = async (t, code) => {
    try { await navigator.clipboard.writeText(note(t, code)); say('Message copied. Paste it into a text.'); } catch { setOpen(open === t.id ? '' : t.id); }
  };

  return (
    <main className="sd-wrap sd-main">
      <div className="sd-top">
        <div>
          <h1>Leaders</h1>
          <p>Each leader signs in on their phone with their name and a code. They see their own team and nothing else. Codes stop working when the day is over.</p>
        </div>
      </div>
      <div className="sd-prop">
        <section>
          <h2>Sign-in codes</h2>
          <div>
            {S.teams.map((t) => {
              const c = S.codes.find((x) => x.team === t.id);
              return (
                <div key={t.id}>
                  <div className="sd-coderow">
                    <div><b>{t.leader ? full(person(S, t.leader)) : 'No leader yet'}</b><div className="sd-soft sd-sm">{t.name}</div></div>
                    <span className="sd-code">{c ? `${c.code.slice(0, 3)} ${c.code.slice(3)}` : ''}</span>
                    <div className="sd-row">
                      {!t.leader && <a className="sd-b sd-s" href="#teams">Choose a leader</a>}
                      {t.leader && !c && <button type="button" className="sd-b sd-s" onClick={() => make(t, `Code ready for ${full(person(S, t.leader))}`)}>Make a code</button>}
                      {c && <button type="button" className="sd-b sd-s" onClick={() => copy(t, c.code)}>Copy message</button>}
                      {c && <button type="button" className="sd-b sd-s sd-q" onClick={() => make(t, 'New code made. The old one and any phone using it are signed out')}>New code</button>}
                    </div>
                  </div>
                  {open === t.id && c && <textarea readOnly rows={5} style={{ marginTop: 10 }} aria-label="Message to send" value={note(t, c.code)} onFocus={(e) => e.target.select()} />}
                </div>
              );
            })}
            {!S.teams.length && <p className="sd-soft">Make a team first, and choose who leads it.</p>}
          </div>
        </section>
        {view && (
          <section>
            <div className="sd-row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
              <h2>What they see</h2>
              <select aria-label="Team to look at" style={{ width: 'auto' }} value={T.id} onChange={(e) => setAt(e.target.value)}>{S.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
            </div>
            <LeaderTeam key={T.id} view={{ ...view, leader: view.leader || 'there' }} onMark={(kind, id, on) => change('', (s) => {
              if (kind === 'here') s.people.find((p) => p.id === id).here = on; else s.homes.find((h) => h.id === id).done = on;
            })} />
          </section>
        )}
      </div>
    </main>
  );
}
