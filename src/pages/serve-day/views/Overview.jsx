import { coming, families, gaps, homesOf, meals, need, pics, stopName, stopTime } from '../logic.js';
import { daysUntil, longDay, plural } from '../format.js';
import { usesLists } from '../planningCenter.js';
import hero from '../../../assets/serve-day-hero.svg';

export function Overview({ S }) {
  const people = coming(S);
  const pool = people.filter((p) => !p.team);
  const missing = gaps(S);
  const yes = S.homes.filter((h) => h.yes).length;
  const left = daysUntil(S.event.date);
  const here = people.filter((p) => p.here).length;
  const todo = toDo(S, missing);

  const slot = (t, n) => {
    const hs = homesOf(S, t.id).filter((h) => h.stop === n);
    if (!hs.length) return <span className="sd-slot sd-none">Nothing yet</span>;
    return hs.map((h) => {
      const bad = missing.some((g) => g.home === h.id);
      return (
        <a key={h.id} className={`sd-slot${bad ? ' sd-bad' : ''}`} href={`#properties-${h.id}`}>
          {h.name}<small>{h.done ? 'Finished' : bad ? 'Tools missing' : 'Tools covered'}</small>
        </a>
      );
    });
  };

  return (
    <>
      <div className="sd-hero">
        <img src={hero} alt="" />
        <div className="sd-wrap">
          <div className="sd-days">{left > 0 ? `${plural(left, 'day')} to go` : left === 0 ? 'Today' : 'Done for this year'}</div>
          <h1>{longDay(S.event.date)}</h1>
          <p>Meet at {S.event.place} at {S.event.meet}, serve {plural(S.homes.length, 'property', 'properties')}, and be back for lunch at {S.event.lunch}.</p>
        </div>
      </div>
      <main className="sd-wrap sd-main">
        <div className="sd-figs">
          <a href="#people"><strong>{people.length}</strong>signed up, of {S.event.spots} spots</a>
          <a href="#teams" className={pool.length ? 'sd-bad' : ''}><strong>{pool.length}</strong>not on a team yet</a>
          <a href="#properties" className={yes < S.homes.length ? 'sd-bad' : ''}><strong>{yes} of {S.homes.length}</strong>properties said yes</a>
          <a href="#tools" className={missing.length ? 'sd-bad' : ''}><strong>{missing.reduce((a, g) => a + g.qty, 0)}</strong>tools still missing</a>
        </div>
        <div className="sd-two">
          <section>
            <h2>What’s left to do</h2>
            <ul className="sd-todo">
              {todo.map(([href, text]) => <li key={href + text}><a href={href}><span>{text}</span><span className="sd-arr">Open</span></a></li>)}
              {!todo.length && <li>Nothing. You’re ready.</li>}
            </ul>
          </section>
          <section>
            <h2>The morning</h2>
            <div className="sd-day">
              <div><span className="sd-h" />{[1, 2].map((n) => <span key={n} className="sd-h">{stopName(n)}, {stopTime(S, n)}</span>)}</div>
              {S.teams.filter((t) => t.kind !== 'lunch').map((t) => (
                <div key={t.id}><b>{t.name}</b><div className="sd-row">{slot(t, 1)}</div><div className="sd-row">{slot(t, 2)}</div></div>
              ))}
            </div>
            <p className="sd-soft" style={{ marginTop: 14 }}>
              Lunch is for {meals(S)}: {plural(people.length, 'volunteer')} and {plural(S.homes.filter((h) => h.lunch).length, 'neighbor')}.
              {here > 0 && ` ${here} of ${people.length} are checked in.`}
            </p>
          </section>
        </div>
      </main>
    </>
  );
}

function toDo(S, missing) {
  const out = [];
  const pool = coming(S).filter((p) => !p.team).length;
  if (!S.homes.length) out.push(['#properties', 'Add the first property']);
  if (!S.teams.length) out.push(['#teams', 'Make the first team']);
  if (pool) out.push(['#teams', `Place ${plural(pool, 'person', 'people')} on a team`]);
  S.teams.forEach((t) => {
    if (!t.leader) out.push(['#teams', `Choose a leader for ${t.name}`]);
    else if (!S.codes.some((c) => c.team === t.id)) out.push(['#leaders', `Make a sign-in code for ${t.name}’s leader`]);
  });
  S.homes.forEach((h) => {
    const at = `#properties-${h.id}`;
    if (!h.yes) out.push([at, `Get a yes from ${h.name}`]);
    if (!h.team) out.push([at, `Give ${h.name} a team`]);
    if (!pics(S, h.id).length) out.push([at, `Add pictures of ${h.name}’s place`]);
    if (need(h).chainsaw && !h.saw) out.push([at, `Say who runs the chainsaw at ${h.name}’s place`]);
  });
  if (missing.length) out.push(['#tools', `Find tools for ${plural(new Set(missing.map((g) => g.home)).size, 'property', 'properties')}`]);
  const size = coming(S).filter((p) => p.size === 'Not given').length;
  if (size) out.push(['#people', `Ask ${plural(size, 'person', 'people')} for a shirt size`]);
  const fam = families(S);
  const wait = fam.filter((h) => !h.answers).length;
  if (wait) out.push(['#people', `${usesLists(S) ? 'Pull tools and sizes' : 'Load the Planning Center file'} for ${plural(wait, 'new family', 'new families')}`]);
  const unsure = fam.filter((h) => Object.keys(h.tools).length && !h.confirmed).length;
  if (unsure) out.push(['#tools', `Confirm tools with ${plural(unsure, 'family', 'families')}`]);
  return out;
}
