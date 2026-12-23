import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import '../../styles/serve-day.css';
import flameUrl from '../../assets/flame.png';
import { getSession, onAuthChange, signIn, signOut } from '../../lib/admin.js';
import { isSupabaseReady } from '../../lib/supabase.js';
import { adminBackend, leaderBackend } from './backend.js';
import { LeaderApp } from './LeaderApp.jsx';
import { PlanApp } from './PlanApp.jsx';

// =====================================================================
// /serve-day — private. Not in the menu, and search engines are asked to
// skip it. An admin signed in to this site gets the planning app; anyone
// else gets the leader sign-in. No names or addresses load before that.
// =====================================================================
export function ServeDayPage() {
  const [who, setWho] = useState('checking'); // checking | admin | other | leader
  const [planner, setPlanner] = useState(false);

  useEffect(() => {
    let live = true;
    const check = async (session) => {
      let next = 'leader';
      if (session) { try { next = (await adminBackend.isAdmin()) ? 'admin' : 'other'; } catch { next = 'offline'; } }
      // A dropped connection shouldn't close a plan that's already open.
      if (live) setWho((old) => (next === 'offline' && old === 'admin' ? old : next));
    };
    if (!isSupabaseReady) { Promise.resolve().then(() => check(null)); return () => { live = false; }; }
    getSession().then(check, () => check(null));
    // Not inside the callback itself: Supabase holds a lock while it runs.
    const stop = onAuthChange((session) => setTimeout(() => check(session), 0));
    return () => { live = false; stop(); };
  }, []);

  return (
    <>
      <Helmet><title>Serve Day · Church in the City</title><meta name="robots" content="noindex, nofollow" /></Helmet>
      {who === 'admin' ? <PlanApp backend={adminBackend} onSignOut={signOut} /> : (
        <div className="sd">
          {who === 'checking' && <Message title="One moment…" />}
          {who === 'offline' && <Message title="No connection"><button type="button" className="sd-b sd-p" onClick={() => window.location.reload()}>Try again</button></Message>}
          {who === 'other' && <Message title="This login isn’t on the planning team"><p style={{ marginBottom: 14 }}>Ask Cristian to add you, or sign out and use your leader code.</p><button type="button" className="sd-b" onClick={signOut}>Sign out</button></Message>}
          {who === 'leader' && (planner ? <PlannerSignIn onBack={() => setPlanner(false)} /> : <LeaderApp backend={leaderBackend} onPlanner={() => setPlanner(true)} />)}
        </div>
      )}
    </>
  );
}

function Message({ title, children }) {
  return <main className="sd-center"><div className="sd-phone"><h2 style={{ marginBottom: 12 }}>{title}</h2>{children}</div></main>;
}

function PlannerSignIn({ onBack }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    try { await signIn(String(f.get('email')), String(f.get('password'))); } catch (err) { setError(err.message || 'That didn’t work. Try again.'); setBusy(false); }
  };
  return (
    <main className="sd-center">
      <form className="sd-phone" onSubmit={submit}>
        <div className="sd-brand" style={{ marginBottom: 18 }}><img src={flameUrl} alt="" />Serve Day</div>
        <h1 style={{ fontSize: 30 }}>Planning team</h1>
        <p className="sd-soft" style={{ margin: '6px 0 16px' }}>Use the same login as the site’s admin.</p>
        <div className="sd-facts">
          <label className="sd-f">Email<input type="email" name="email" autoComplete="username" required /></label>
          <label className="sd-f">Password<input type="password" name="password" autoComplete="current-password" required /></label>
          {error && <p className="sd-err" role="alert">{error}</p>}
          <button className="sd-b sd-p" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          <button type="button" className="sd-linkb sd-sm" onClick={onBack}>I lead a team</button>
        </div>
      </form>
    </main>
  );
}
