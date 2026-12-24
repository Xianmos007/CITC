// One ministry or church in a list: what it does, and its own website.
export function PartnerRow({ p, since = false }) {
  const year = since && /\b20\d\d\b/.exec(p.since || '')?.[0];
  return (
    <div className="way">
      <h3>{p.name}</h3>
      <div>
        <p>
          {p.mission}
          {p.status && p.status !== 'Active' && ` ${p.status}.`}
          {year && ` Part of this since ${year}.`}
        </p>
      </div>
      {p.website && (
        <div>
          <a className="tl" href={p.website} aria-label={`Visit their site: ${p.name}`}>Visit their site</a>
        </div>
      )}
    </div>
  );
}
