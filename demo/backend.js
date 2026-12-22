import { applyChanges } from '../src/pages/serve-day/changes.js';
import { full, homesOf, leaderView, person } from '../src/pages/serve-day/logic.js';
import { seed } from './seed.js';

// Stands in for backend.js: same calls, nothing leaves the page.
const photos = import.meta.glob('./photos/*.jpg', { eager: true, import: 'default' });
const added = {};
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const link = (path) => added[path] || photos[`./photos/${path}`];

export function makeDemo() {
  const S = seed();
  let pulled = false;
  const admin = {
    noMap: true,
    load: async () => structuredClone(S),
    save: async (changes) => { await wait(150); applyChanges(S, changes); },
    async upload(file) { const path = `new-${crypto.randomUUID()}`; added[path] = URL.createObjectURL(file); return path; },
    photoLinks: async (paths) => Object.fromEntries(paths.map((p) => [p, link(p)])),
    erasePhotos: async () => {},
    async pull() {
      await wait(400);
      const people = S.people.map((p) => ({ id: p.pcoId, reg: S.hh.find((h) => h.id === p.hh).pcoId, first: p.first, last: p.last, gone: p.away })).filter((p) => p.id && p.reg);
      if (!pulled) { pulled = true; people.push({ id: 'n1', reg: 'r90', first: 'Will', last: 'Grant', phone: '(321) 555-0128' }, { id: 'n2', reg: 'r90', first: 'Abby', last: 'Grant' }); }
      return { people };
    },
    yardHelp: async () => [{ id: 'yh1', name: 'Mr. Gene Tolliver', phone: '(321) 555-0147', address: '62 Egret Lane', help_types: ['mowing'], details: 'His mower broke in the fall.', best_time: 'Mornings' }],
    // Previews on claude.ai save files through the page's own download permission.
    ...(window.claude ? {
      async savePdf(blob, filename) {
        const d = await window.claude.use('downloads');
        if (!d) throw Object.assign(new Error('no downloads'), { plain: 'This view can’t save files. Open the preview in your own browser, signed in to Claude, and try again.' });
        await d.save({ filename, data: blob });
      },
    } : {}),
  };

  let team = null;
  const view = () => {
    const v = leaderView(S, team);
    v.homes.forEach((h) => { h.pics = h.pics.map(link); });
    return v;
  };
  const lead = S.teams.find((t) => t.leader);
  const leader = {
    signedIn: () => Boolean(team),
    async signIn(name, code) {
      await wait(300);
      const c = S.codes.find((x) => x.code === String(code).replace(/\D/g, '') && full(person(S, x.leader)).toLowerCase() === String(name).trim().toLowerCase());
      if (!c) throw new Error('That name and code don’t match. Use your first and last name.');
      team = c.team;
      return view();
    },
    view: async () => view(),
    async mark(kind, id, value) {
      if (kind === 'here') person(S, id).here = value; else homesOf(S, team).find((h) => h.id === id).done = value;
    },
    signOut() { team = null; },
  };
  const c = S.codes.find((x) => x.team === lead.id).code;
  return { admin, leader, hint: { name: full(person(S, lead.leader)), code: `${c.slice(0, 3)} ${c.slice(3)}` } };
}
