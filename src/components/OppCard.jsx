import { Link } from 'react-router-dom';
import { shortTitle, whenLine } from '../lib/format.js';

// One way to help, as a row in the list on Home and on Ways to help. Also
// rendered by the admin editor's live preview (`preview` = not clickable).
export function OppCard({ o, preview = false }) {
  const full = !o.signupUrl && (Number(o.filled) || 0) >= (Number(o.total) || 1);
  const label = full ? 'Join the waitlist' : 'Sign up';
  const title = shortTitle(o);
  return (
    <div className="way">
      <h3>{title}</h3>
      <div>
        {o.desc && <p>{o.desc}</p>}
        <p className="way-when">{whenLine(o)}{full && ' All spots are filled.'}</p>
      </div>
      <div>
        {preview ? (
          <span className="tl">{label}</span>
        ) : (
          <Link className="tl" to={`/volunteer/${o.id}`} state={{ fromSite: true }} aria-label={`${label}: ${title}`}>
            {label}
          </Link>
        )}
      </div>
    </div>
  );
}
