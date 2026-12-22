import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/styles/site.css';
import '../src/styles/serve-day.css';
import { PlanApp } from '../src/pages/serve-day/PlanApp.jsx';
import { LeaderApp } from '../src/pages/serve-day/LeaderApp.jsx';
import { makeDemo } from './backend.js';

// eslint-disable-next-line react-refresh/only-export-components -- the entry file, not a module others import
function Demo() {
  const demo = useMemo(() => makeDemo(), []);
  const [phone, setPhone] = useState(false);
  return (
    <>
      <div style={{ background: 'var(--citc-ink)', color: 'var(--citc-paper)', fontSize: 14 }}>
        <div className="sd-wrap sd-row" style={{ justifyContent: 'space-between', paddingBlock: 8 }}>
          <span>{phone ? `To try it, sign in as ${demo.hint.name} with ${demo.hint.code}.` : 'Preview with made-up people. Changes last until you reload.'}</span>
          <button type="button" className="sd-b sd-s" style={{ color: 'var(--citc-ink)' }} onClick={() => setPhone(!phone)}>{phone ? 'Back to planning' : 'Try a leader’s sign-in'}</button>
        </div>
      </div>
      {phone ? <div className="sd"><LeaderApp backend={demo.leader} /></div> : <PlanApp backend={demo.admin} />}
    </>
  );
}

createRoot(document.getElementById('root')).render(<StrictMode><Demo /></StrictMode>);
