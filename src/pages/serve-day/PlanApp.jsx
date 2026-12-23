import { useCallback, useEffect, useRef, useState } from 'react';
import '../../styles/serve-day.css';
import flameUrl from '../../assets/flame.png';
import { coming, gaps } from './logic.js';
import { mergePull } from './planningCenter.js';
import { daysUntil, plural } from './format.js';
import { useServeDay } from './useServeDay.js';
import { Toast } from './parts.jsx';
import { Overview } from './views/Overview.jsx';
import { People } from './views/People.jsx';
import { Teams } from './views/Teams.jsx';
import { Properties } from './views/Properties.jsx';
import { Tools } from './views/Tools.jsx';
import { Print } from './views/Print.jsx';
import { Leaders } from './views/Leaders.jsx';
import { Settings } from './views/Settings.jsx';

// =====================================================================
// The planning side of the Serve Day app, for admins.
// Screens live in the address (#people, #properties-<id>), so Back works
// and a link opens the right one. `backend` does the reading and saving:
// the real one is backend.js, and demo/ has one with made-up people.
// =====================================================================
const VIEWS = { overview: Overview, people: People, teams: Teams, properties: Properties, tools: Tools, print: Print, leaders: Leaders, setup: Settings };
const TABS = [['overview', 'Overview'], ['people', 'People'], ['teams', 'Teams'], ['properties', 'Properties'], ['tools', 'Tools']];
const MORE = [['print', 'Print'], ['leaders', 'Leaders'], ['setup', 'Settings']];

const where = () => {
  const [, v = '', id = ''] = window.location.hash.match(/^#([a-z]+)-?(.*)$/) || [];
  return { view: Object.hasOwn(VIEWS, v) ? v : 'overview', id };
};

export function PlanApp({ backend, onSignOut }) {
  const { S, error, saving, toast, say, change, undo, latest } = useServeDay(backend);
  const [at, setAt] = useState(where);
  const [pulling, setPulling] = useState(false);
  const [pcNote, setPcNote] = useState('');
  const tried = useRef(false);

  useEffect(() => {
    const onHash = () => setAt((old) => { const next = where(); if (next.view !== old.view) window.scrollTo(0, 0); return next; });
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const pull = useCallback(async (quiet) => {
    setPulling(true);
    try {
      const got = await backend.pull();
      let did;
      change('', (s) => { did = mergePull(s, got.people); }, { undo: !quiet });
      setPcNote('');
      const bits = [did.people && `${plural(did.people, 'new person', 'new people')} added to the pool`, did.gone && `${did.gone} cancelled`, did.families && `answers in for ${plural(did.families, 'family', 'families')}`].filter(Boolean);
      if (got.lists?.missing.length) setPcNote(`Planning Center is missing ${plural(got.lists.missing.length, 'answer list', 'answer lists')}: ${got.lists.missing.join(', ')}.`);
      if (bits.length || !quiet) say(bits.join(', ') || 'No new sign-ups', Boolean(bits.length) && !quiet);
    } catch (e) {
      if (e.code === 'not_connected') setPcNote(e.message);
      if (!quiet) say(e.message);
    } finally { setPulling(false); }
  }, [backend, change, say]);

  // Pull names when the app opens, if it's been more than an hour.
  const ready = Boolean(S);
  useEffect(() => {
    if (!ready || tried.current) return;
    tried.current = true;
    const e = latest().event;
    if (e.pcoId && daysUntil(e.date) >= 0 && Date.now() - new Date(e.pulledAt || 0) > 36e5) setTimeout(() => pull(true), 0);
  }, [ready, latest, pull]);

  if (!S) {
    return (
      <div className="sd"><div className="sd-center"><div className="sd-phone">
        <h2>{error ? 'The plan didn’t load' : 'One moment…'}</h2>
        {error && <><p style={{ margin: '10px 0 16px' }}>{error}</p><button type="button" className="sd-b sd-p" onClick={() => window.location.reload()}>Try again</button></>}
      </div></div></div>
    );
  }

  const pool = coming(S).filter((p) => !p.team).length;
  const missing = gaps(S).length;
  const View = VIEWS[at.view];
  const link = ([k, n], cls) => (
    <a key={k} href={`#${k}`} className={cls} aria-current={k === at.view ? 'page' : undefined}>
      {n}
      {k === 'teams' && pool > 0 && <> <b aria-label={`${pool} not placed`}>{pool}</b></>}
      {k === 'tools' && missing > 0 && <> <b aria-label={`${missing} missing`}>{missing}</b></>}
    </a>
  );
  const erasable = daysUntil(S.event.date) <= -30 && !S.event.erasedAt && S.homes.length > 0;

  return (
    <div className="sd">
      <header className="sd-bar">
        <div className="sd-wrap">
          <a className="sd-brand" href="#overview" style={{ textDecoration: 'none' }}><img src={flameUrl} alt="" /><span>{S.event.name}</span></a>
          <span className="sd-saving" role="status">{saving ? 'Saving…' : ''}</span>
          <div className="sd-extra sd-row">{MORE.map((t) => link(t, 'sd-b sd-s'))}</div>
          <nav className="sd-tabs" aria-label="Serve Day">{TABS.map((t) => link(t))}{MORE.map((t) => link(t, 'sd-wide'))}</nav>
        </div>
      </header>
      {erasable && (
        <div className="sd-wrap" style={{ paddingTop: 18 }}>
          <div className="sd-warn" style={{ marginBottom: 0 }}><span>It’s been 30 days. Time to erase the neighbors’ phones, addresses and pictures.</span><a className="sd-b sd-s" href="#setup">Open Settings</a></div>
        </div>
      )}
      <View S={S} change={change} say={say} backend={backend} at={at.id} pull={() => pull(false)} pulling={pulling} pcNote={pcNote} onSignOut={onSignOut} />
      <Toast toast={toast} onUndo={undo} />
    </div>
  );
}
