import { useState } from 'react';
import { full, coming, homesOf, meals, members, newId, onTeam, team } from '../logic.js';
import { toolLine } from '../format.js';
import { Field, TeamOptions } from '../parts.jsx';

const KINDS = [['house', 'Stay with their own properties'], ['float', 'Float between properties'], ['lunch', 'Lunch']];

export function Teams({ S, change }) {
  const [adding, setAdding] = useState(false);
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);

  // Move the part of a family that's in one column to another.
  const move = (hid, from, to) => {
    const h = S.hh.find((x) => x.id === hid);
    change(`${h.name}: ${to ? team(S, to).name : 'back in the pool'}`, (s) => members(s, hid).forEach((p) => { if ((p.team || '') === from) p.team = to || null; }));
  };
  const drop = (to) => { if (drag && drag.from !== to) move(drag.hid, drag.from, to); setDrag(null); setOver(null); };
  const column = { S, change, move, setDrag, over, setOver, drop, drag };

  const add = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get('name')).trim();
    if (!name) return;
    change(`${name} added`, (s) => s.teams.push({ id: newId(), name, kind: f.get('kind'), leader: null, sort: Math.max(0, ...s.teams.map((t) => t.sort)) + 1 }));
    setAdding(false);
  };

  return (
    <main className="sd-wrap sd-main">
      <div className="sd-top">
        <div>
          <h1>Teams</h1>
          <p>Drag a family to a team, or use the menu on their card. Their tools go with them.</p>
        </div>
        <div className="sd-row">
          <button type="button" className="sd-b" onClick={() => setAdding(!adding)}>Add a team</button>
          <a className="sd-b sd-p" href="#print">Print team sheets</a>
        </div>
      </div>
      {adding && (
        <form className="sd-card sd-row" style={{ marginBottom: 18, alignItems: 'end' }} onSubmit={add}>
          <label className="sd-f" style={{ flex: '1 1 200px' }}>Team name<input type="text" name="name" required maxLength={80} autoFocus defaultValue={`Team ${S.teams.filter((t) => t.kind === 'house').length + 1}`} /></label>
          <label className="sd-f" style={{ flex: '1 1 220px' }}>What they do<select name="kind">{KINDS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
          <button className="sd-b sd-p">Add team</button>
          <button type="button" className="sd-b sd-q" onClick={() => setAdding(false)}>Cancel</button>
        </form>
      )}
      <div className="sd-board">
        {(coming(S).some((p) => !p.team) || !S.teams.length) && <Column {...column} />}
        {S.teams.map((t) => <Column key={t.id} t={t} {...column} />)}
      </div>
    </main>
  );
}

function Column({ S, t, change, move, drag, setDrag, over, setOver, drop }) {
  const id = t ? t.id : '';
  const ppl = coming(S).filter((p) => (p.team || '') === id);
  const fams = S.hh.filter((h) => ppl.some((p) => p.hh === h.id));
  const homes = t ? homesOf(S, id) : [];
  const edit = (msg, fn) => change(msg, (s) => fn(team(s, id)));
  return (
    <section
      className={`sd-col${t ? '' : ' sd-pool'}${over === id ? ' sd-over' : ''}`}
      onDragOver={(e) => { if (drag) { e.preventDefault(); if (over !== id) setOver(id); } }}
      onDrop={(e) => { e.preventDefault(); drop(id); }}
    >
      <header><h3>{t ? t.name : 'Not placed yet'}</h3><span className="sd-soft">{ppl.length}</span></header>
      {t && (
        <>
          <label className="sd-f" style={{ paddingInline: 4 }}>Leader
            <select value={t.leader || ''} onChange={(e) => edit('Leader saved', (x) => { x.leader = e.target.value || null; })}>
              <option value="">Choose a leader</option>
              {onTeam(S, id).map((p) => <option key={p.id} value={p.id}>{full(p)}</option>)}
            </select>
          </label>
          <div className="sd-t2">{t.kind === 'lunch' ? `${meals(S)} meals at ${S.event.lunch}` : homes.map((h) => h.name).join(', then ') || 'No property yet'}</div>
        </>
      )}
      {fams.map((h) => {
        const m = members(S, h.id).filter((p) => (p.team || '') === id);
        return (
          <div key={h.id} className="sd-tk" draggable
            onDragStart={(e) => { e.dataTransfer.setData('text/plain', h.id); e.dataTransfer.effectAllowed = 'move'; setDrag({ hid: h.id, from: id }); }}
            onDragEnd={() => { setDrag(null); setOver(null); }}
          >
            <div className="sd-n">{m.map((p) => p.first).join(', ')} {m[0].last}</div>
            {toolLine(h.tools) && <div className="sd-sm sd-soft">{toolLine(h.tools)}</div>}
            <select aria-label={`Move ${m.map((p) => p.first).join(', ')} ${m[0].last}`} value={id} onChange={(e) => move(h.id, id, e.target.value)}>
              <TeamOptions teams={S.teams} />
            </select>
          </div>
        );
      })}
      {!fams.length && <p className="sd-t2">{t || !S.teams.length ? 'Nobody here. Drag a family in, or use the menu on their card.' : ''}</p>}
      {t && (
        <details>
          <summary>Rename or change this team</summary>
          <div className="sd-facts" style={{ padding: '6px 4px' }}>
            <Field label="Team name" value={t.name} maxLength={80} onSave={(v) => v && edit('Name saved', (x) => { x.name = v; })} />
            <label className="sd-f">What they do
              <select value={t.kind} onChange={(e) => change('Saved', (s) => {
                const x = team(s, id); x.kind = e.target.value;
                // A property's main team is a house team, and its extra crew floats.
                s.homes.forEach((h) => { if (h.team === id && x.kind !== 'house') h.team = null; if (h.float === id && x.kind !== 'float') h.float = null; });
              })}>{KINDS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
            </label>
            <button type="button" className="sd-b sd-s" onClick={() => change(`${t.name} removed${ppl.length ? '. Its people are back in the pool' : ''}`, (s) => {
              s.people.forEach((p) => { if (p.team === id) p.team = null; });
              s.teams = s.teams.filter((x) => x.id !== id);
            })}>Remove this team</button>
          </div>
        </details>
      )}
    </section>
  );
}
