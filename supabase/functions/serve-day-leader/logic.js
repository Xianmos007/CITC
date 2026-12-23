// =====================================================================
// Serve Day: the shared rules.
//
// Used in two places, so it lives here once: the /serve-day app on the
// site (re-exported by src/pages/serve-day/logic.js) and the
// serve-day-leader edge function. No browser or Deno APIs beyond crypto.
//
// State (S) is plain data:
//   event, hh (families), people, teams, homes, photos, loans, buy, codes
// TABLES below says which database column each field lives in.
// =====================================================================

export const TOOLS = [
  ['mower', 'Lawn mower'], ['whacker', 'Weed whacker'], ['edger', 'Edger'], ['blower', 'Leaf blower'],
  ['hedge', 'Hedge clippers'], ['loppers', 'Loppers'], ['chainsaw', 'Chainsaw'], ['ladder', 'Ladder'],
  ['washer', 'Pressure washer'], ['rake', 'Rake'], ['shovel', 'Shovel'], ['trailer', 'Trailer or truck'],
];
export const TN = Object.fromEntries(TOOLS);
export const GOES = {
  mower: 'gas', chainsaw: 'one named adult to run it, gas, eye protection',
  washer: 'a hose and working outside water', trailer: 'straps and a tarp', ladder: 'someone to hold it',
};
export const JOBS = {
  mow: ['Mow and edge', { mower: 1, whacker: 1, edger: 1, blower: 1 }],
  hedges: ['Trim hedges', { hedge: 2, loppers: 1, rake: 2 }],
  limbs: ['Cut limbs', { chainsaw: 1, ladder: 1, loppers: 1, trailer: 1 }],
  haul: ['Haul debris', { trailer: 1, shovel: 2, rake: 2 }],
  wash: ['Pressure wash', { washer: 1, blower: 1 }],
  gutters: ['Clear gutters', { ladder: 1, blower: 1 }],
  beds: ['Build and fill beds', { shovel: 2, rake: 1 }],
};

export const SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL', 'Has shirt', 'Not given'];
export const CHURCHES = ['Trinity', 'Crosswalk', 'Redeemer', 'Miracle City', 'Other'];

export const newId = () => crypto.randomUUID();

// ---- Database mapping: field in the app -> column --------------------
export const TABLES = {
  event: ['sd_events', { id: 'id', name: 'name', date: 'event_date', place: 'meet_place', meet: 'meet_time', lunch: 'lunch_time', stop1: 'stop1_time', stop2: 'stop2_time', spots: 'spots', pcoId: 'pco_signup_id', pulledAt: 'last_pulled_at', fileAt: 'last_file_at', erasedAt: 'erased_at' }],
  teams: ['sd_teams', { id: 'id', name: 'name', kind: 'kind', leader: 'leader_id', sort: 'sort' }],
  hh: ['sd_households', { id: 'id', name: 'name', church: 'church', phone: 'phone', email: 'email', tools: 'tools', other: 'other_tools', confirmed: 'confirmed', answers: 'answers', raw: 'answers_raw', pcoId: 'pco_id' }],
  people: ['sd_people', { id: 'id', hh: 'household_id', first: 'first_name', last: 'last_name', size: 'size', sizeRaw: 'size_raw', team: 'team_id', here: 'here', away: 'away', pcoId: 'pco_id', sort: 'sort' }],
  homes: ['sd_homes', { id: 'id', name: 'name', phone: 'phone', addr: 'address', yes: 'said_yes', lunch: 'lunch', team: 'team_id', float: 'float_id', stop: 'stop', jobs: 'jobs', adj: 'tool_changes', want: 'want', note: 'note', saw: 'saw_id', done: 'done', requestId: 'help_request_id', sort: 'sort' }],
  photos: ['sd_photos', { id: 'id', home: 'home_id', path: 'path', sort: 'sort' }],
  loans: ['sd_loans', { id: 'id', tool: 'tool', from: 'from_team', home: 'home_id' }],
  buy: ['sd_asks', { id: 'id', tool: 'tool', home: 'home_id' }],
  codes: ['sd_leader_codes', { id: 'id', team: 'team_id', leader: 'leader_id', code: 'code' }],
};
export const LISTS = ['teams', 'hh', 'people', 'homes', 'photos', 'loans', 'buy', 'codes'];

export function toRow(key, obj, fields = Object.keys(TABLES[key][1])) {
  return Object.fromEntries(fields.map((f) => [TABLES[key][1][f], obj[f] ?? null]));
}
export function fromRow(key, row) {
  return Object.fromEntries(Object.entries(TABLES[key][1]).map(([f, col]) => [f, row[col] ?? null]));
}
const bySort = (a, b) => a.sort - b.sort || (a.id < b.id ? -1 : 1);
/** Rows from every table (keyed like TABLES) into one state object. */
export function toState(rows) {
  const S = { event: fromRow('event', rows.event) };
  LISTS.forEach((k) => { S[k] = (rows[k] || []).map((r) => fromRow(k, r)); });
  S.teams.sort(bySort); S.homes.sort(bySort); S.photos.sort(bySort); S.people.sort(bySort);
  S.hh.sort((a, b) => a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1));
  return S;
}

// ---- Looking things up ------------------------------------------------
export const team = (S, id) => S.teams.find((t) => t.id === id);
export const home = (S, id) => S.homes.find((h) => h.id === id);
export const person = (S, id) => S.people.find((p) => p.id === id);
export const full = (p) => (p ? `${p.first} ${p.last}`.trim() : '');
/** Everyone who is still coming. */
export const coming = (S) => S.people.filter((p) => !p.away);
export const members = (S, hid) => S.people.filter((p) => p.hh === hid && !p.away);
export const families = (S) => S.hh.filter((h) => S.people.some((p) => p.hh === h.id && !p.away));
export const onTeam = (S, tid) => S.people.filter((p) => p.team === tid && !p.away);
export const pics = (S, hid) => S.photos.filter((p) => p.home === hid);
export const stopName = (n) => (n === 2 ? 'Second stop' : 'First stop');
export const stopTime = (S, n) => (n === 2 ? S.event.stop2 : S.event.stop1);
// A family's tools travel with the first person on its registration.
export const hhTeam = (S, hid) => { const m = members(S, hid)[0]; return m ? m.team : null; };
export const signedUp = (S, tool) => families(S).reduce((a, h) => a + (h.tools[tool] || 0), 0);

// ---- Matching tools to properties --------------------------------------
export function need(h) {
  const n = {};
  h.jobs.filter((j) => JOBS[j]).forEach((j) => Object.entries(JOBS[j][1]).forEach(([t, q]) => { n[t] = Math.max(n[t] || 0, q); })); // same tool, two jobs: carry one
  Object.entries(h.adj).forEach(([t, d]) => { n[t] = Math.max(0, (n[t] || 0) + d); if (!n[t]) delete n[t]; });
  return n;
}
export const owned = (S, tid, tool) => S.hh.reduce((a, h) => a + (hhTeam(S, h.id) === tid ? h.tools[tool] || 0 : 0), 0);
const lentOut = (S, tid, stop, tool) => S.loans.filter((l) => l.from === tid && l.tool === tool && home(S, l.home) && home(S, l.home).stop === stop).length;
const supply = (S, tid, stop, tool) => (tid ? owned(S, tid, tool) - lentOut(S, tid, stop, tool) : 0);
const borrowed = (S, h, tool) => S.loans.filter((l) => l.home === h.id && l.tool === tool).length;
const bought = (S, h, tool) => S.buy.filter((b) => b.home === h.id && b.tool === tool).length;
export const have = (S, h, tool) => supply(S, h.team, h.stop, tool) + supply(S, h.float, h.stop, tool) + borrowed(S, h, tool);
export const gap = (S, h, tool) => Math.max(0, (need(h)[tool] || 0) - have(S, h, tool) - bought(S, h, tool));
// What a team could lend at a given stop without going short itself.
export function spare(S, tid, stop, tool) {
  const mine = supply(S, tid, stop, tool);
  if (mine <= 0) return 0;
  const at = S.homes.filter((h) => h.stop === stop && (h.team === tid || h.float === tid));
  const left = at.reduce((a, h) => a - Math.max(0, (need(h)[tool] || 0) - (have(S, h, tool) - mine)), mine);
  return Math.max(0, left);
}
export function gaps(S) {
  const out = [];
  S.homes.forEach((h) => Object.keys(need(h)).forEach((t) => { const g = gap(S, h, t); if (g) out.push({ home: h.id, tool: t, qty: g }); }));
  const slack = {};
  TOOLS.forEach(([t]) => {
    const total = signedUp(S, t);
    const want = Math.max(...[1, 2].map((s) => S.homes.filter((h) => h.stop === s).reduce((a, h) => a + (need(h)[t] || 0), 0)));
    slack[t] = total - want;
  });
  return out.sort((a, b) => slack[a.tool] - slack[b.tool]); // hardest to find goes first
}
export function suggest(S, g) {
  const h = home(S, g.home), T = h.team && team(S, h.team);
  if (T) {
    const all = gaps(S).filter((x) => home(S, x.home).team === h.team);
    const pool = families(S).filter((x) => (x.tools[g.tool] || 0) > 0 && members(S, x.id).every((p) => !p.team))
      .map((x) => ({ x, fills: all.reduce((a, y) => a + Math.min(y.qty, x.tools[y.tool] || 0), 0) })).sort((a, b) => b.fills - a.fills)[0];
    if (pool) {
      const n = members(S, pool.x.id).length;
      return { kind: 'place', hh: pool.x.id, team: h.team, label: `Put ${n === 1 ? full(members(S, pool.x.id)[0]) : `the ${pool.x.name} family`} on ${T.name}`, why: `${n} ${n === 1 ? 'person' : 'people'}, not placed yet, bringing what’s missing.` };
    }
  }
  const lender = S.teams.filter((t) => t.id !== h.team && t.id !== h.float && t.kind !== 'lunch').map((t) => ({ t, n: spare(S, t.id, h.stop, g.tool) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)[0];
  if (lender) {
    const needsLater = S.homes.some((x) => x.stop !== h.stop && (x.team === lender.t.id || x.float === lender.t.id) && need(x)[g.tool]);
    const why = h.stop === 2 && needsLater ? 'They use it at the first stop and are done with it by then.' : h.stop === 1 && needsLater ? 'They don’t need it until the second stop. Trade back between stops.' : 'They have one to spare. Hand it over when everyone meets.';
    return { kind: 'loan', from: lender.t.id, label: `Borrow from ${lender.t.name}`, why };
  }
  return { kind: 'buy', label: 'Put it on the ask list', why: 'Nobody signed up has a spare. Ask around, or buy or rent one.' };
}
export function apply(S, g, s) {
  if (s.kind === 'place') S.people.forEach((p) => { if (p.hh === s.hh && !p.away) p.team = s.team; });
  if (s.kind === 'loan') S.loans.push({ id: newId(), tool: g.tool, from: s.from, home: g.home });
  if (s.kind === 'buy') S.buy.push({ id: newId(), tool: g.tool, home: g.home });
}
export function fillAll(S) { let i = 0, g; while (i++ < 80 && (g = gaps(S)[0])) apply(S, g, suggest(S, g)); return i - 1; }
// Loans can go stale when people move. Drop the ones the lender can no longer cover.
export function tidy(S) {
  S.people.forEach((p) => { if (p.away) { p.team = null; p.here = false; } });
  S.homes.forEach((h) => { if (h.team && !team(S, h.team)) h.team = null; if (h.float && !team(S, h.float)) h.float = null; });
  S.loans = S.loans.filter((l) => home(S, l.home) && team(S, l.from) && need(home(S, l.home))[l.tool]);
  S.loans = S.loans.filter((l, i, a) => a.slice(0, i + 1).filter((m) => m.from === l.from && m.tool === l.tool && home(S, m.home).stop === home(S, l.home).stop).length <= owned(S, l.from, l.tool));
  S.buy = S.buy.filter((b) => home(S, b.home) && need(home(S, b.home))[b.tool]);
  S.homes.forEach((h) => { const p = h.saw && person(S, h.saw); if (h.saw && (!p || (p.team !== h.team && p.team !== h.float))) h.saw = null; });
  S.teams.forEach((t) => { if (t.leader && (!person(S, t.leader) || person(S, t.leader).team !== t.id)) t.leader = null; });
  // A code belongs to one leader. Change the leader and the old code stops working.
  S.codes = S.codes.filter((c) => team(S, c.team) && team(S, c.team).leader === c.leader);
  S.photos = S.photos.filter((p) => home(S, p.home));
}
export function sources(S, h, tool) {
  const out = [], from = (tid, tag) => S.hh.forEach((x) => { if (hhTeam(S, x.id) === tid && x.tools[tool]) out.push({ who: full(members(S, x.id)[0]), qty: x.tools[tool], tag, ok: x.confirmed }); });
  if (h.team) from(h.team, '');
  if (h.float) from(h.float, team(S, h.float).name);
  S.loans.filter((l) => l.home === h.id && l.tool === tool).forEach((l) => out.push({ who: team(S, l.from).name, qty: 1, tag: 'borrowed' }));
  S.buy.filter((b) => b.home === h.id && b.tool === tool).forEach(() => out.push({ who: 'Ask list', qty: 1, tag: 'not found yet' }));
  return out;
}

// ---- Totals -------------------------------------------------------------
export const homesOf = (S, tid) => S.homes.filter((h) => h.team === tid || h.float === tid).sort((a, b) => a.stop - b.stop);
export const shirts = (S) => SIZES.map((z) => [z, coming(S).filter((p) => p.size === z).length]);
export const toHandOut = (S) => shirts(S).slice(0, 6).reduce((a, x) => a + x[1], 0);
export const meals = (S) => coming(S).length + S.homes.filter((h) => h.lunch).length;
export const needList = (h) => { const n = need(h); return TOOLS.filter(([t]) => n[t]).map(([t]) => t); };
export const jobText = (h) => h.jobs.filter((j) => JOBS[j]).map((j, i) => (i ? JOBS[j][0].toLowerCase() : JOBS[j][0])).join(', ');

/**
 * What one team leader may see: their own people and properties, and only
 * the names of other teams that are helping or lending. The edge function
 * sends exactly this and nothing else.
 */
export function leaderView(S, tid) {
  const T = team(S, tid);
  if (!T) return null;
  const lead = person(S, T.leader);
  return {
    team: { id: T.id, name: T.name, kind: T.kind },
    leader: lead ? lead.first : '',
    event: { date: S.event.date, place: S.event.place, meet: S.event.meet, lunch: S.event.lunch },
    meals: T.kind === 'lunch' ? { total: meals(S), volunteers: coming(S).length, neighbors: S.homes.filter((h) => h.lunch).length } : null,
    homes: homesOf(S, tid).map((h) => {
      const other = h.team !== tid ? h.team : h.float;
      return {
        id: h.id, name: h.name, addr: h.addr, phone: h.phone, yes: h.yes, done: h.done,
        stop: stopName(h.stop), time: stopTime(S, h.stop), jobs: jobText(h), want: h.want, note: h.note,
        pics: pics(S, h.id).map((p) => p.path), withTeam: other ? team(S, other)?.name || '' : '',
        saw: need(h).chainsaw && h.saw ? full(person(S, h.saw)) : '',
        tools: needList(h).map((t) => ({ tool: t, qty: need(h)[t], who: sources(S, h, t).map((s) => s.who + (s.tag ? `, ${s.tag}` : '')), short: gap(S, h, t) })),
      };
    }),
    people: onTeam(S, tid).sort((a, b) => a.last.localeCompare(b.last) || a.first.localeCompare(b.first)).map((p) => ({ id: p.id, name: full(p), size: p.size, here: p.here, phone: S.hh.find((h) => h.id === p.hh)?.phone || '' })),
  };
}
