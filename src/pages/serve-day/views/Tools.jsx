import { TN, TOOLS, apply, families, fillAll, full, gap, gaps, hhTeam, home, members, need, signedUp, stopName, suggest, team } from '../logic.js';
import { plural } from '../format.js';
import { ToolChips } from '../parts.jsx';

export function Tools({ S, change }) {
  const missing = gaps(S);
  const homes = [...S.homes].sort((a, b) => a.stop - b.stop);
  const bringing = families(S).filter((h) => Object.keys(h.tools).length);
  return (
    <main className="sd-wrap sd-main">
      <div className="sd-top">
        <div>
          <h1>Tools</h1>
          <p>{missing.length ? `${plural(missing.reduce((a, g) => a + g.qty, 0), 'tool')} still missing. Hardest to find comes first.` : S.homes.length ? 'Every property has what it needs.' : 'Add a property and tick what it needs. Its tools show up here.'}</p>
        </div>
        {missing.length > 0 && <button type="button" className="sd-b sd-p" onClick={() => change('Every gap has a plan', fillAll)}>Use every suggestion</button>}
      </div>

      {missing.map((g) => {
        const h = home(S, g.home), s = suggest(S, g);
        return (
          <div key={g.home + g.tool} className="sd-gap">
            <div><b>{g.qty > 1 ? `${g.qty} × ` : ''}{TN[g.tool]}</b><div className="sd-soft sd-sm">{h.name}, {stopName(h.stop).toLowerCase()}</div></div>
            <div>{s.label}<div className="sd-soft sd-sm">{s.why}</div></div>
            <button type="button" className="sd-b sd-s" onClick={() => change(`${s.label}: done`, (x) => apply(x, g, s))}>Do it</button>
          </div>
        );
      })}

      {(S.loans.length > 0 || S.buy.length > 0) && (
        <section className="sd-blk">
          <h2>Hand-offs and asks</h2>
          {S.loans.map((l) => (
            <div key={l.id} className="sd-gap">
              <b>{TN[l.tool]}</b>
              <span>{team(S, l.from).name} lends it to {home(S, l.home).name}, {stopName(home(S, l.home).stop).toLowerCase()}</span>
              <button type="button" className="sd-b sd-s sd-q" onClick={() => change('Hand-off removed', (x) => { x.loans = x.loans.filter((y) => y.id !== l.id); })}>Take back</button>
            </div>
          ))}
          {S.buy.map((b) => (
            <div key={b.id} className="sd-gap">
              <b>{TN[b.tool]}</b>
              <span>Ask around, buy or rent, for {home(S, b.home).name}</span>
              <button type="button" className="sd-b sd-s sd-q" onClick={() => change('Removed from the ask list', (x) => { x.buy = x.buy.filter((y) => y.id !== b.id); })}>Remove</button>
            </div>
          ))}
        </section>
      )}

      {homes.length > 0 && (
        <section className="sd-blk">
          <h2>What each property needs</h2>
          <p className="sd-soft" style={{ margin: '-4px 0 10px' }}>Each box shows what the team has, out of what the property needs.</p>
          <div className="sd-scroll" tabIndex={0} role="region" aria-label="Tools by property">
            <table className="sd-mx">
              <thead><tr><th />{homes.map((h) => <th key={h.id}>{h.name}<br /><span className="sd-mute">stop {h.stop}</span></th>)}<th>All signed up</th></tr></thead>
              <tbody>
                {TOOLS.map(([t, name]) => (
                  <tr key={t}>
                    <th scope="row">{name}</th>
                    {homes.map((h) => {
                      const q = need(h)[t];
                      if (!q) return <td key={h.id} />;
                      const b = gap(S, h, t);
                      return <td key={h.id}><span className={`sd-cell ${b ? 'sd-no' : 'sd-ok'}`}>{q - b} of {q}</span></td>;
                    })}
                    <td>{signedUp(S, t)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="sd-blk">
        <h2>Who’s bringing what</h2>
        {bringing.length ? (
          <table className="sd-stack">
            <thead><tr><th>Family</th><th>Tools</th><th>Team</th><th>Coming?</th></tr></thead>
            <tbody>
              {bringing.map((h) => {
                const t = hhTeam(S, h.id);
                return (
                  <tr key={h.id}>
                    <td>{full(members(S, h.id)[0])}</td>
                    <td><div className="sd-tools"><ToolChips h={h} /></div></td>
                    <td>{t ? team(S, t).name : <span className="sd-chip sd-no">Not placed</span>}</td>
                    <td><label className="sd-row" style={{ flexWrap: 'nowrap', minHeight: 44 }}><input type="checkbox" checked={h.confirmed} onChange={(e) => { const on = e.target.checked; change('', (x) => { x.hh.find((y) => y.id === h.id).confirmed = on; }); }} />Confirmed</label></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <p className="sd-soft">Nobody has listed tools yet.</p>}
      </section>
    </main>
  );
}
