import { useRef, useState } from 'react';
import { CHURCHES, SIZES, TN, coming, families, full, members, newId, team } from '../logic.js';
import { looksWrong, mergeFile, readFile, toolNames, usesLists, wroteMore } from '../planningCenter.js';
import { ago, plural } from '../format.js';
import { AddTool, Field, Step, TeamOptions, ToolChips } from '../parts.jsx';

export function People({ S, change, say, pull, pulling, pcNote }) {
  const [q, setQ] = useState('');
  const [show, setShow] = useState('all');
  const [adding, setAdding] = useState(false);
  const [file, setFile] = useState(null);
  const picker = useRef(null);

  const all = families(S);
  const words = q.trim().toLowerCase();
  const list = all.filter((h) => {
    const m = members(S, h.id);
    if (show === 'pool' && !m.some((p) => !p.team)) return false;
    if (show === 'size' && !m.some((p) => p.size === 'Not given')) return false;
    if (S.teams.some((t) => t.id === show) && !m.some((p) => p.team === show)) return false;
    return !words || `${m.map(full).join(' ')} ${h.church} ${toolNames(h.tools).join(' ')}`.toLowerCase().includes(words);
  });
  const waiting = all.filter((h) => !h.answers).length;
  const auto = usesLists(S);
  const gone = S.people.filter((p) => p.away);

  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const got = readFile(await f.text());
      if (!got.families.length) throw new Error('That file has no sign-ups in it.');
      setFile({ ...got, name: f.name });
    } catch (err) { setFile(null); say(err.message); }
  };
  const load = () => {
    let did;
    change('', (s) => { did = mergeFile(s, file); });
    setFile(null);
    const bits = [];
    if (did.people) bits.push(`${plural(did.people, 'person', 'people')} added`);
    if (did.families) bits.push(`answers updated for ${plural(did.families, 'family', 'families')}`);
    if (did.gone) bits.push(`${did.gone} cancelled`);
    say(bits.length ? bits.join(', ') : 'Nothing new in that file', Boolean(bits.length));
  };

  return (
    <main className="sd-wrap sd-main">
      <div className="sd-top">
        <div>
          <h1>People</h1>
          <p>{plural(coming(S).length, 'person', 'people')} in {plural(all.length, 'family', 'families')}. Families stay together unless you split them.</p>
        </div>
        <button type="button" className="sd-b" onClick={() => setAdding(!adding)}>Add someone by hand</button>
      </div>

      <div className="sd-pull">
        <div>
          <b>Planning Center</b>
          <div className="sd-soft sd-sm">
            {pcNote || (S.event.pulledAt ? `${auto ? 'Names, tools and shirt sizes' : 'Names'} last pulled ${ago(S.event.pulledAt)}.` : 'Names haven’t been pulled yet.')}{' '}
            {waiting ? `${plural(waiting, 'family is', 'families are')} waiting on tools and shirt sizes.` : S.event.fileAt ? `Answers file last loaded ${ago(S.event.fileAt)}.` : ''}
          </div>
        </div>
        <div className="sd-row">
          <button type="button" className="sd-b sd-s" onClick={pull} disabled={pulling}>{pulling ? 'Pulling…' : 'Pull now'}</button>
          <button type="button" className={`sd-b sd-s${!auto && (waiting || !all.length) ? ' sd-p' : ''}`} onClick={() => picker.current.click()}>Load answers file</button>
          <input ref={picker} type="file" accept=".csv,text/csv" onChange={pick} hidden aria-label="Planning Center attendee file" />
        </div>
      </div>

      {file && <FileCheck S={S} file={file} onLoad={load} onCancel={() => setFile(null)} />}
      {adding && <AddPerson onClose={() => setAdding(false)} change={change} />}

      <div className="sd-filters">
        <input type="search" placeholder="Search by name, church or tool" aria-label="Search people" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Show" value={show} onChange={(e) => setShow(e.target.value)}>
          <option value="all">Everyone</option>
          <option value="pool">Not placed</option>
          <option value="size">Needs a shirt size</option>
          {S.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>

      <div>
        {list.map((h) => <Family key={h.id} S={S} h={h} change={change} />)}
        {!list.length && <p style={{ padding: '24px 0' }}>{all.length ? 'Nobody matches that.' : 'Nobody yet. Load the Planning Center file or pull the names to start.'}</p>}
      </div>

      {gone.length > 0 && (
        <section className="sd-blk">
          <h2>Not coming</h2>
          <ul className="sd-list sd-gone">
            {gone.map((p) => (
              <li key={p.id}>{full(p)}
                <button type="button" className="sd-b sd-s" onClick={() => change(`${full(p)} is back in the pool`, (s) => { s.people.find((x) => x.id === p.id).away = false; })}>Coming after all</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

function FileCheck({ S, file, onLoad, onCancel }) {
  const people = file.families.reduce((a, f) => a + f.people.filter((p) => !p.gone).length, 0);
  const wrong = looksWrong(S, file);
  return (
    <div className="sd-card" style={{ marginBottom: 18 }}>
      <h2>{wrong ? 'Is this the right file?' : 'Load this file?'}</h2>
      <p style={{ margin: '8px 0 14px' }}>
        {file.name} has {plural(people, 'person', 'people')} in {plural(file.families.length, 'family', 'families')}.
        {wrong && ' None of them match the sign-ups already here, so it may be from another serve day.'}
        {!file.hasTools && ' It has no tools question.'}{!file.hasSizes && ' It has no shirt size question.'}
        {' '}Teams and changes you made here stay as they are.
      </p>
      <div className="sd-row">
        <button type="button" className={`sd-b${wrong ? '' : ' sd-p'}`} onClick={onLoad}>{wrong ? 'Load it anyway' : 'Load it'}</button>
        <button type="button" className={`sd-b${wrong ? ' sd-p' : ' sd-q'}`} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

function Family({ S, h, change }) {
  const m = members(S, h.id);
  const split = new Set(m.map((p) => p.team)).size > 1;
  const editH = (msg, fn) => change(msg, (s) => fn(s.hh.find((x) => x.id === h.id)));
  const editP = (id, msg, fn) => change(msg, (s) => fn(s.people.find((x) => x.id === id)));
  const place = (to) => change(`${h.name}: ${to ? team(S, to).name : 'back in the pool'}`, (s) => members(s, h.id).forEach((p) => { p.team = to || null; }));
  return (
    <div className="sd-hh">
      <div>
        <div className="sd-n">{m.length > 1 ? `${h.name} family` : full(m[0])}</div>
        <div className="sd-mem">
          {m.length > 1 && <span>{m.map((p) => p.first).join(', ')}</span>}
          {h.church && <span>{h.church === 'Other' ? 'Another church' : `From ${h.church}`}</span>}
        </div>
      </div>
      <div className="sd-tools"><ToolChips h={h} /></div>
      <select aria-label={`Team for ${h.name}`} value={split ? 'split' : m[0].team || ''} onChange={(e) => place(e.target.value)}>
        {split && <option value="split" disabled>Split up</option>}
        <TeamOptions teams={S.teams} />
      </select>
      <details>
        <summary>Shirts, tools, phone and splitting up</summary>
        <div className="sd-edit">
          {m.map((p) => (
            <div key={p.id} className="sd-pp">
              <span>{full(p)} <button type="button" className="sd-linkb sd-sm" style={{ minHeight: 32, marginInlineStart: 8 }} onClick={() => editP(p.id, `${full(p)} marked not coming`, (x) => { x.away = true; })}>Not coming</button></span>
              <select aria-label={`Shirt size for ${full(p)}`} value={p.size} onChange={(e) => editP(p.id, 'Shirt size saved', (x) => { x.size = e.target.value; })}>
                {SIZES.map((z) => <option key={z}>{z}</option>)}
              </select>
              <select aria-label={`Team for ${full(p)}`} value={p.team || ''} onChange={(e) => editP(p.id, 'Moved', (x) => { x.team = e.target.value || null; })}>
                <TeamOptions teams={S.teams} />
              </select>
            </div>
          ))}
          <Field label="Phone" type="tel" value={h.phone} onSave={(v) => editH('Phone saved', (x) => { x.phone = v; })} />
          <label className="sd-f">Church
            <select value={h.church} onChange={(e) => editH('Church saved', (x) => { x.church = e.target.value; })}>
              <option value="">Not given</option>
              {CHURCHES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <div style={{ flex: '1 1 100%' }}>
            {h.other && <p className="sd-sm sd-soft" style={{ marginBottom: 8 }}>They wrote: “{h.other}”</p>}
            {wroteMore(h) && <p className="sd-sm sd-soft" style={{ marginBottom: 8 }}>They typed other tools on the form. Their exact words are on their sign-up in Planning Center.</p>}
            {Object.keys(h.tools).filter((t) => h.tools[t]).map((t) => (
              <div key={t} className="sd-row" style={{ justifyContent: 'space-between', maxWidth: 360, paddingBlock: 4 }}>
                <span>{TN[t] || t}</span>
                <Step name={TN[t] || t} n={h.tools[t]} onStep={(by) => editH('', (x) => { x.tools[t] += by; if (x.tools[t] < 1) delete x.tools[t]; })} />
              </div>
            ))}
            <AddTool label="Bringing something else?" have={h.tools} onAdd={(t) => editH(`${TN[t]} added`, (x) => { x.tools[t] = 1; x.answers = true; })} />
          </div>
        </div>
      </details>
    </div>
  );
}

function AddPerson({ onClose, change }) {
  const submit = (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k) => String(f.get(k) || '').trim();
    const tools = Object.fromEntries(f.getAll('tools').map((t) => [t, 1]));
    change(`${get('first')} added to the pool`, (s) => {
      const id = newId();
      s.hh.push({ id, name: get('last') || get('first'), church: get('church'), phone: get('phone'), email: '', tools, other: '', confirmed: false, answers: true, raw: '', pcoId: null });
      s.people.push({ id: newId(), hh: id, first: get('first'), last: get('last'), size: get('size'), sizeRaw: '', team: null, here: false, away: false, pcoId: null, sort: Math.max(0, ...s.people.map((p) => p.sort)) + 1 });
    });
    onClose();
  };
  return (
    <form className="sd-card" style={{ marginBottom: 18 }} onSubmit={submit}>
      <h2>Add someone</h2>
      <div className="sd-edit">
        <label className="sd-f">First name<input type="text" name="first" required autoFocus /></label>
        <label className="sd-f">Last name<input type="text" name="last" required /></label>
        <label className="sd-f">Phone<input type="tel" name="phone" /></label>
        <label className="sd-f">Church<select name="church">{CHURCHES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="sd-f">Shirt size<select name="size" defaultValue="Not given">{SIZES.map((z) => <option key={z}>{z}</option>)}</select></label>
      </div>
      <div className="sd-jobs" style={{ margin: '8px 0 14px' }}>
        {Object.entries(TN).map(([t, n]) => <label key={t}><input type="checkbox" name="tools" value={t} />{n}</label>)}
      </div>
      <div className="sd-row">
        <button className="sd-b sd-p">Add to the pool</button>
        <button type="button" className="sd-b sd-q" onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}
