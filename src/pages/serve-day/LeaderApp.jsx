import { useCallback, useEffect, useState } from 'react';
import flameUrl from '../../assets/flame.png';
import { LeaderTeam } from './LeaderTeam.jsx';

// What a team leader gets at /serve-day: sign in once, then their team.
export function LeaderApp({ backend, onPlanner }) {
  const [view, setView] = useState(null);
  const [checking, setChecking] = useState(() => backend.signedIn());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try { setView(await backend.view()); setError(''); } catch (e) {
      if (e.code === 'signed_out') { backend.signOut(); setView(null); } else setError(e.message);
    }
  }, [backend]);

  useEffect(() => {
    if (!backend.signedIn()) return undefined;
    let live = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- refresh() sets state after the network answers
    refresh().finally(() => { if (live) setChecking(false); });
    return () => { live = false; };
  }, [backend, refresh]);

  // Plans change that morning: look again when the phone comes back to this page.
  const signedIn = Boolean(view);
  useEffect(() => {
    if (!signedIn) return undefined;
    const again = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', again);
    const every = setInterval(again, 120000);
    return () => { document.removeEventListener('visibilitychange', again); clearInterval(every); };
  }, [signedIn, refresh]);

  const signIn = async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    try { setView(await backend.signIn(f.get('name'), f.get('code'))); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const mark = async (kind, id, on) => {
    const before = view;
    const flip = (list, field) => list.map((x) => (x.id === id ? { ...x, [field]: on } : x));
    setView(kind === 'here' ? { ...view, people: flip(view.people, 'here') } : { ...view, homes: flip(view.homes, 'done') });
    setBusy(true);
    try { await backend.mark(kind, id, on); setError(''); } catch (e) {
      setView(before); setError(e.message);
      if (e.code === 'signed_out' || e.code === 'moved') refresh();
    } finally { setBusy(false); }
  };

  if (checking) return <div className="sd-center"><div className="sd-phone"><h2>One moment…</h2></div></div>;

  if (view) {
    return (
      <main className="sd-wrap sd-main">
        {error && <p className="sd-err" role="alert" style={{ maxWidth: 440, margin: '0 auto 12px' }}>{error}</p>}
        <LeaderTeam view={view} onMark={mark} busy={busy} onSignOut={() => { backend.signOut(); setView(null); }} />
      </main>
    );
  }

  return (
    <main className="sd-center">
      <form className="sd-phone" onSubmit={signIn}>
        <div className="sd-brand" style={{ marginBottom: 18 }}><img src={flameUrl} alt="" />Serve Day</div>
        <h1 style={{ fontSize: 30 }}>Team leaders</h1>
        <p className="sd-soft" style={{ margin: '6px 0 16px' }}>Enter your name and the code you were given. You’ll do this once on this phone.</p>
        <div className="sd-facts">
          <label className="sd-f">First and last name<input type="text" name="name" autoComplete="name" required maxLength={120} /></label>
          <label className="sd-f">Code<input type="text" name="code" inputMode="numeric" autoComplete="one-time-code" required placeholder="6 digits" maxLength={9} /></label>
          {error && <p className="sd-err" role="alert">{error}</p>}
          <button className="sd-b sd-p" disabled={busy}>{busy ? 'Checking…' : 'Open my team'}</button>
          {onPlanner && <button type="button" className="sd-linkb sd-sm" onClick={onPlanner}>On the planning team? Sign in here</button>}
        </div>
      </form>
    </main>
  );
}
