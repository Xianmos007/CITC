import { LISTS } from './logic.js';

// =====================================================================
// What changed between two versions of the plan, record by record.
//
// Every edit in the app makes a new copy of the plan. Comparing the two
// gives the few rows to save, and turning the same list around is Undo.
// So two admins working at once only ever touch the rows they changed.
// =====================================================================
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

function fieldsChanged(a, b) {
  return Object.keys(b).filter((f) => !same(a[f], b[f]));
}

export function diff(before, after) {
  const out = [];
  LISTS.forEach((key) => {
    const old = new Map(before[key].map((r) => [r.id, r]));
    after[key].forEach((r) => {
      const was = old.get(r.id);
      old.delete(r.id);
      if (!was) out.push({ key, type: 'add', rec: r });
      else {
        const f = fieldsChanged(was, r);
        if (f.length) out.push({ key, type: 'edit', id: r.id, from: pick(was, f), to: pick(r, f) });
      }
    });
    old.forEach((r) => out.push({ key, type: 'remove', rec: r }));
  });
  const f = fieldsChanged(before.event, after.event);
  if (f.length) out.push({ key: 'event', type: 'edit', id: after.event.id, from: pick(before.event, f), to: pick(after.event, f) });
  return out;
}
const pick = (o, fields) => Object.fromEntries(fields.map((f) => [f, o[f]]));

export function invert(changes) {
  return [...changes].reverse().map((c) =>
    c.type === 'add' ? { ...c, type: 'remove' } : c.type === 'remove' ? { ...c, type: 'add' } : { ...c, from: c.to, to: c.from }
  );
}

/** Apply a list of changes to the plan (in place). */
export function applyChanges(S, changes) {
  changes.forEach((c) => {
    if (c.key === 'event') { Object.assign(S.event, c.to); return; }
    if (c.type === 'add') { if (!S[c.key].some((r) => r.id === c.rec.id)) S[c.key].push(structuredClone(c.rec)); }
    else if (c.type === 'remove') S[c.key] = S[c.key].filter((r) => r.id !== c.rec.id);
    else { const r = S[c.key].find((x) => x.id === c.id); if (r) Object.assign(r, structuredClone(c.to)); }
  });
  ['teams', 'people', 'homes', 'photos'].forEach((k) => S[k].sort((a, b) => a.sort - b.sort || (a.id < b.id ? -1 : 1)));
  return S;
}
