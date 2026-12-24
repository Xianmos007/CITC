import { useState } from 'react';
import { OppCard } from '../../components/OppCard.jsx';
import { CantLoad, TeamEmail } from '../../components/TeamEmail.jsx';
import { volunteerPage } from '../../data/opportunities.js';

// A search box only earns its place once the list is long.
const SEARCH_FROM = 10;

export function BrowseTab({ opportunities = [], loading = false, offline = false }) {
  const [search, setSearch] = useState('');
  if (loading) return <p>Loading…</p>;
  if (offline) return <CantLoad />;
  if (opportunities.length === 0) return <p>{volunteerPage.emptyLine} <TeamEmail subject="I’d like to help" /></p>;

  const s = search.trim().toLowerCase();
  const shown = s
    ? opportunities.filter((o) => `${o.title} ${o.partner} ${o.desc || ''}`.toLowerCase().includes(s))
    : opportunities;

  return (
    <>
      {opportunities.length >= SEARCH_FROM && (
        <div className="field ways-search">
          <label htmlFor="ways-search">Search</label>
          <input id="ways-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      )}
      <div className="ways">{shown.map((o) => <OppCard key={o.id} o={o} />)}</div>
      {shown.length === 0 && <p>Nothing matches “{search}”.</p>}
    </>
  );
}
