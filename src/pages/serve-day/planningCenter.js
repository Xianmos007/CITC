import { TOOLS, members, newId } from './logic.js';

// =====================================================================
// Planning Center into the plan.
//
// Names, new sign-ups and cancellations come from the serve-day-pull
// edge function (mergePull). So do the answers to the sign-up questions
// (tools, shirt size, church) once the answer lists exist in Planning
// Center; see supabase/functions/serve-day-pull/answers.js. The attendee
// CSV (readFile, then mergeFile) gives the same answers by hand, plus the
// exact words people typed.
//
// The CSV also has birthdates, medical notes and home addresses. Only
// the columns named in COLUMNS are ever looked at, in the browser.
//
// Both merges can run again and again: they add what's new, update what
// changed in Planning Center, and leave edits made in the app alone.
// =====================================================================

/** Small CSV reader: quotes, commas and line breaks inside quotes. */
export function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

const COLUMNS = {
  reg: /^registration id$/i, first: /^first name$/i, last: /^last name$/i, status: /^status$/i,
  size: /shirt/i, church: /name of your church|^church/i, tools: /^tools/i, other: /other tools/i,
  contactPhone: /^registration contact phone/i, mobile: /^mobile phone/i,
  contactEmail: /^registration contact.*email/i, email: /^home email/i,
};

const cleanPhone = (s) => s.replace(/\s*\([a-z][^)]*\)\s*$/i, '').split(',')[0].trim();

export function toSize(raw) {
  const s = raw.trim();
  if (/already have/i.test(s) && !/don.?t already/i.test(s)) return 'Has shirt';
  const m = s.toUpperCase().replace(/\s/g, '');
  const known = { S: 'S', SMALL: 'S', M: 'M', MEDIUM: 'M', L: 'L', LARGE: 'L', XL: 'XL', '2XL': '2XL', XXL: '2XL', '3XL': '3XL', XXXL: '3XL' };
  return known[m] || 'Not given';
}

export function toChurch(raw) {
  const s = raw.trim();
  if (!s) return '';
  return [['trinity', 'Trinity'], ['crosswalk', 'Crosswalk'], ['redeemer', 'Redeemer'], ['miracle', 'Miracle City']].find(([k]) => s.toLowerCase().includes(k))?.[1] || 'Other';
}

const LISTED = { mower: /mower/i, whacker: /weed\s*(whack|eat)|string trimmer/i, edger: /edger/i, blower: /blower/i, hedge: /hedge/i, chainsaw: /chain\s*saw/i, ladder: /ladder/i, washer: /pressure\s*wash|power\s*wash/i };
const TYPED = { ...LISTED, loppers: /lopper/i, rake: /\brakes?\b/i, shovel: /shovel/i, trailer: /trailer|truck/i };
const WORDS = { a: 1, one: 1, two: 2, three: 3, four: 4, couple: 2 };

/** Ticked tools, plus any we recognize in what they typed ("2 rakes, a shovel"). */
export function toTools(ticked, typed) {
  const out = {};
  Object.entries(LISTED).forEach(([t, re]) => { if (re.test(ticked)) out[t] = 1; });
  typed.split(/[,;.\n&]|\band\b/i).forEach((part) => {
    Object.entries(TYPED).forEach(([t, re]) => {
      const m = part.match(re);
      if (!m || /\b(no|don.?t|not)\b/i.test(part)) return;
      const n = part.slice(0, m.index).match(/(\d+|\b(?:a|one|two|three|four|couple)\b)[^\d]*$/i)?.[1].toLowerCase();
      out[t] = Math.max(out[t] || 0, Math.min(WORDS[n] || Number(n) || 1, 9));
    });
  });
  return out;
}

/** The file's text into families. Throws a plain message if it's the wrong file. */
export function readFile(text) {
  const [head, ...rows] = parseCsv(text);
  const at = Object.fromEntries(Object.entries(COLUMNS).map(([k, re]) => [k, (head || []).findIndex((h) => re.test(h.trim()))]));
  // "Please list any other tools" also starts a "tools" match in some exports.
  if (at.tools === at.other) at.tools = head.findIndex((h, i) => i !== at.other && COLUMNS.tools.test(h.trim()));
  if (at.reg < 0 || at.first < 0 || at.last < 0) {
    throw new Error('That isn’t the attendee file from Planning Center. It should have a column for Registration ID, First Name and Last Name.');
  }
  const get = (r, k) => (at[k] < 0 ? '' : (r[at[k]] || '').trim());
  const regs = new Map();
  rows.forEach((r) => {
    const id = get(r, 'reg'), first = get(r, 'first'), last = get(r, 'last');
    if (!id || !(first || last)) return;
    if (!regs.has(id)) regs.set(id, { pcoId: id, church: '', phone: '', email: '', ticked: '', typed: '', people: [] });
    const f = regs.get(id);
    f.church ||= get(r, 'church'); f.ticked ||= get(r, 'tools'); f.typed ||= get(r, 'other');
    f.phone ||= cleanPhone(get(r, 'contactPhone') || get(r, 'mobile'));
    f.email ||= (get(r, 'contactEmail') || get(r, 'email')).split(',')[0].trim();
    const status = get(r, 'status');
    f.people.push({ first, last, sizeRaw: get(r, 'size'), gone: Boolean(status) && !/^(active|complete)/i.test(status) });
  });
  return { families: [...regs.values()], hasSizes: at.size >= 0, hasTools: at.tools >= 0 };
}

const key = (p) => `${p.first} ${p.last}`.toLowerCase().replace(/\s+/g, ' ').trim();

/** Is this the file for the sign-up already in the plan? */
export function looksWrong(S, file) {
  const known = new Set(S.hh.filter((h) => h.pcoId).map((h) => h.pcoId));
  return known.size > 0 && file.families.length > 0 && !file.families.some((f) => known.has(f.pcoId));
}

// The family with this registration, or one added by hand for the same person.
function findFamily(S, pcoId, people) {
  const names = new Set(people.map(key));
  return S.hh.find((h) => h.pcoId === pcoId)
    || S.hh.find((h) => !h.pcoId && members(S, h.id).some((p) => names.has(key(p))));
}
function newFamily(S, pcoId, first) {
  const h = { id: newId(), name: first.last || first.first, church: '', phone: '', email: '', tools: {}, other: '', confirmed: false, answers: false, raw: '', pcoId };
  S.hh.push(h);
  return h;
}
function newPerson(S, h, p) {
  const mates = S.people.filter((x) => x.hh === h.id);
  const last = Math.max(0, ...S.people.map((x) => x.sort));
  const rec = { id: newId(), hh: h.id, first: p.first, last: p.last, size: 'Not given', sizeRaw: '', team: mates.find((m) => !m.away)?.team || null, here: false, away: false, pcoId: null, sort: last + 1 };
  S.people.push(rec);
  return rec;
}

// What a family answered last time, from the file or from the lists, in
// one shape so the two can be compared.
function lastAnswers(raw) {
  if (!raw) return null;
  const a = JSON.parse(raw);
  if (!Array.isArray(a)) return { ...a, lists: true };
  const [church, ticked, typed] = a;
  return { church: toChurch(church), tools: Object.keys(toTools(ticked, '')).sort(), other: Boolean(typed), wrote: Object.keys(toTools('', typed)), lists: false };
}
const sameAnswers = (a, b) => Boolean(a && b) && a.church === b.church && a.other === b.other && a.tools.join() === b.tools.join();

/** They typed something the lists can't tell us word for word. */
export function wroteMore(h) {
  const a = lastAnswers(h.raw);
  return Boolean(a?.lists && a.other && !h.other);
}
/** Do answers come over by themselves? */
export const usesLists = (S) => S.hh.some((h) => lastAnswers(h.raw)?.lists);

function setSize(rec, raw) {
  if (raw === rec.sizeRaw) return;
  const before = toSize(rec.sizeRaw), size = toSize(raw);
  rec.sizeRaw = raw;
  if (size !== 'Not given' && size !== before) rec.size = size;
}

// One family's answers from the lists. True if they changed.
function setAnswers(h, group) {
  const got = group.map((a) => a.answers);
  if (!got.length || !got.every((a) => a?.knows.church && a.knows.tools)) return false;
  const all = (k) => [...new Set(got.flatMap((a) => a[k]))].sort();
  const now = { church: got.find((a) => a.church)?.church || '', tools: all('tools'), other: all('wrote').length > 0, wrote: all('wrote').filter((t) => t !== 'anything') };
  const was = lastAnswers(h.raw);
  if (sameAnswers(was, now) && (!was.lists || was.wrote.join() === now.wrote.join())) return false;
  h.raw = JSON.stringify(now);
  h.church = now.church || h.church;
  h.other = '';
  const keys = [...now.tools, ...now.wrote];
  // The first answers add to tools someone put in by hand. Later ones replace.
  if (keys.length || was) h.tools = { ...(was ? {} : h.tools), ...Object.fromEntries(keys.map((t) => [t, h.tools[t] || 1])) };
  return true;
}

/** Tools, sizes and churches from the file. Returns what it did. */
export function mergeFile(S, file) {
  const did = { people: 0, families: 0, gone: 0 };
  file.families.forEach((f) => {
    const active = f.people.filter((p) => !p.gone);
    let h = findFamily(S, f.pcoId, f.people);
    if (!h && !active.length) return;
    if (!h) h = newFamily(S, f.pcoId, active[0]);
    h.pcoId = f.pcoId;
    h.phone ||= f.phone; h.email ||= f.email;
    f.people.forEach((p) => {
      let rec = S.people.find((x) => x.hh === h.id && key(x) === key(p));
      if (p.gone) { if (rec && !rec.away) { rec.away = true; did.gone++; } return; }
      if (!rec) { rec = newPerson(S, h, p); did.people++; }
      if (file.hasSizes) setSize(rec, p.sizeRaw);
    });
    // Only touch tools and church when their answers changed since last time.
    const raw = JSON.stringify([f.church, f.ticked, f.typed]);
    const was = lastAnswers(h.raw), same = was?.lists && sameAnswers(was, lastAnswers(raw));
    if (raw !== h.raw && same) {
      // Already here from the lists. Take their exact words, and only what those add.
      Object.entries(toTools('', f.typed)).forEach(([t, n]) => { if (!was.wrote.includes(t) && !h.tools[t]) h.tools[t] = n; });
      h.raw = raw; h.other = f.typed;
      did.families++;
    } else if (raw !== h.raw) {
      h.raw = raw; h.other = f.typed;
      h.church = toChurch(f.church) || h.church;
      const tools = toTools(f.ticked, f.typed);
      if (Object.keys(tools).length || h.answers) h.tools = tools;
      did.families++;
    }
    h.answers = true;
  });
  S.event.fileAt = new Date().toISOString();
  return did;
}

/** Names from Planning Center: [{id, reg, first, last, gone, phone, email, answers}] */
export function mergePull(S, list) {
  const did = { people: 0, gone: 0, families: 0 };
  const byReg = Map.groupBy ? Map.groupBy(list, (a) => a.reg) : list.reduce((m, a) => m.set(a.reg, [...(m.get(a.reg) || []), a]), new Map());
  byReg.forEach((group, reg) => {
    const active = group.filter((a) => !a.gone);
    let h = findFamily(S, reg, group);
    if (!h && !active.length) return;
    if (!h) h = newFamily(S, reg, active[0]);
    h.pcoId = reg;
    let sized = false;
    group.forEach((a) => {
      let rec = S.people.find((x) => x.pcoId === a.id) || S.people.find((x) => x.hh === h.id && !x.pcoId && key(x) === key(a));
      if (a.gone) { if (rec && !rec.away) { rec.away = true; rec.pcoId = a.id; did.gone++; } return; }
      if (!rec) { rec = newPerson(S, h, a); did.people++; }
      rec.pcoId = a.id;
      h.phone ||= a.phone || ''; h.email ||= a.email || '';
      if (a.answers?.size) { const old = rec.size; setSize(rec, a.answers.size); sized ||= rec.size !== old; }
    });
    const changed = setAnswers(h, active);
    if (active.length && active.every((a) => a.answers?.knows.size && a.answers.knows.church && a.answers.knows.tools)) h.answers = true;
    if (changed || sized) did.families++;
  });
  S.event.pulledAt = new Date().toISOString();
  return did;
}

export const toolNames = (tools) => TOOLS.filter(([t]) => tools[t]).map(([t, n]) => n + (tools[t] > 1 ? ` × ${tools[t]}` : ''));
