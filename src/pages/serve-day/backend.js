import { supabaseAdmin as supabase } from '../../lib/supabaseAdmin.js';
import { supabase as publicClient } from '../../lib/supabase.js';
import { compressImage } from '../../lib/galleryUpload.js';
import { LISTS, TABLES, toRow, toState } from './logic.js';

// =====================================================================
// Reads and writes for the Serve Day app.
//
// Admin side: straight to the sd_ tables with the admin session; row
// level security lets only admins through. Photos sit in the private
// `serve-day` bucket and are shown through links that expire.
//
// Leader side: only the serve-day-leader edge function.
// =====================================================================
const BUCKET = 'serve-day';
const LINK_SECONDS = 6 * 60 * 60;
const PAGE = 1000; // Supabase returns at most 1,000 rows at a time

const check = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

async function readAll(table, eventId) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const part = check(await supabase.from(table).select('*').eq('event_id', eventId).order('id').range(from, from + PAGE - 1));
    rows.push(...part);
    if (part.length < PAGE) return rows;
  }
}

// Adds go in this order so a row never points at one that isn't there yet.
const ORDER = ['teams', 'hh', 'people', 'homes', 'photos', 'loans', 'buy', 'codes'];

export const adminBackend = {
  isAdmin: async () => check(await supabase.rpc('is_admin')) === true,

  async load() {
    const events = check(await supabase.from('sd_events').select('*').order('event_date', { ascending: false }).limit(1));
    if (!events.length) throw new Error('There’s no serve day set up yet.');
    const lists = await Promise.all(LISTS.map((k) => readAll(TABLES[k][0], events[0].id)));
    return toState({ event: events[0], ...Object.fromEntries(LISTS.map((k, i) => [k, lists[i]])) });
  },

  async save(changes) {
    const eventId = this.eventId || (this.eventId = (await this.load()).event.id);
    for (const key of ORDER) {
      const adds = changes.filter((c) => c.key === key && c.type === 'add');
      if (!adds.length) continue;
      // A new team's leader is a person who may not be saved yet: set it after.
      const rows = adds.map((c) => ({ ...toRow(key, c.rec), event_id: eventId, ...(key === 'teams' ? { leader_id: null } : {}) }));
      check(await supabase.from(TABLES[key][0]).upsert(rows));
    }
    const edits = changes.filter((c) => c.type === 'edit').map((c) => [c.key, c.id, toRow(c.key, c.to, Object.keys(c.to))]);
    changes.forEach((c) => { if (c.key === 'teams' && c.type === 'add' && c.rec.leader) edits.push(['teams', c.rec.id, { leader_id: c.rec.leader }]); });
    for (let i = 0; i < edits.length; i += 8) {
      await Promise.all(edits.slice(i, i + 8).map(async ([key, id, row]) => check(await supabase.from(TABLES[key][0]).update(row).eq('id', id))));
    }
    for (const key of [...ORDER].reverse()) {
      const ids = changes.filter((c) => c.key === key && c.type === 'remove').map((c) => c.rec.id);
      if (ids.length) check(await supabase.from(TABLES[key][0]).delete().in('id', ids));
    }
  },

  // ---- Photos ----
  async upload(file, eventId) {
    const body = await compressImage(file);
    if (body.type && !/^image\/(jpeg|png|webp)$/.test(body.type)) throw new Error('That file isn’t a picture this app can keep.');
    const path = `${eventId}/${crypto.randomUUID()}.jpg`;
    check(await supabase.storage.from(BUCKET).upload(path, body, { contentType: body.type || 'image/jpeg', cacheControl: '3600' }));
    return path;
  },
  async photoLinks(paths) {
    if (!paths.length) return {};
    const data = check(await supabase.storage.from(BUCKET).createSignedUrls(paths, LINK_SECONDS));
    return Object.fromEntries(data.filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
  },
  /** Every picture kept for this serve day, including ones taken off a page. */
  async erasePhotos(eventId) {
    for (;;) {
      const files = check(await supabase.storage.from(BUCKET).list(eventId, { limit: 100 }));
      if (!files.length) return;
      const gone = check(await supabase.storage.from(BUCKET).remove(files.map((f) => `${eventId}/${f.name}`)));
      if (!gone.length) throw new Error('The pictures couldn’t be erased.');
    }
  },

  // ---- Planning Center and the yard help list ----
  async pull() {
    const { data, error } = await supabase.functions.invoke('serve-day-pull', { body: {} });
    if (error) {
      const said = await error.context?.json?.().catch(() => null);
      throw Object.assign(new Error(said?.error || 'Planning Center didn’t answer. Try again in a minute.'), { code: said?.code });
    }
    return data;
  },
  async yardHelp() {
    return check(await supabase.from('help_requests').select('id, name, phone, email, address, help_types, details, best_time, status, created_at')
      .in('status', ['new', 'contacted', 'scheduled']).order('created_at'));
  },
};

// ---- Leader sign-in and phone view -----------------------------------
const KEY = 'citc-serve-day-leader';
const token = {
  get() { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } },
  set(v) { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch { /* private window */ } },
};

async function callLeader(body) {
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const { data, error } = await publicClient.functions.invoke('serve-day-leader', {
    body, headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (error) {
    const said = await error.context?.json?.().catch(() => null);
    throw Object.assign(new Error(said?.error || 'No connection. Try again in a moment.'), { code: said?.code });
  }
  return data;
}

let held = ''; // used when the phone won't keep storage
export const leaderBackend = {
  signedIn: () => Boolean(token.get() || held),
  async signIn(name, code) {
    const out = await callLeader({ action: 'sign-in', name, code });
    held = out.token; token.set(out.token);
    return out.view;
  },
  view: async () => (await callLeader({ action: 'view', token: token.get() || held })).view,
  mark: async (kind, id, value) => { await callLeader({ action: 'mark', token: token.get() || held, kind, id, value }); },
  signOut() { const t = token.get() || held; held = ''; token.set(''); if (t) callLeader({ action: 'sign-out', token: t }).catch(() => {}); },
};
