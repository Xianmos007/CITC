// What the leader function does, kept apart from Deno so it can be tested.
import { LISTS, TABLES, homesOf, leaderView, person, team, toState } from './logic.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LINK_SECONDS = 6 * 60 * 60;

const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
const hash = async (text) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
const signedOut = [401, { error: 'Please sign in again.', code: 'signed_out' }];

export async function handle(body, db) {
  const { action } = body;

  if (action === 'sign-in') {
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    const tokenHash = await hash(token);
    const said = ok(await db.rpc('sd_leader_login', {
      p_name: String(body.name || '').slice(0, 120), p_code: String(body.code || '').slice(0, 20), p_token_hash: tokenHash,
    }));
    if (said === 'locked') return [429, { error: 'Too many tries. Wait 15 minutes, or ask for a new code.', code: 'locked' }];
    if (said === 'closed') return [403, { error: 'This serve day is over, so the codes have stopped working.', code: 'closed' }];
    if (said !== 'ok') return [401, { error: 'That name and code don’t match. Use your first and last name.', code: 'no' }];
    const S = await signedIn(tokenHash, db);
    return S ? [200, { token, view: await withPhotos(S, db) }] : signedOut;
  }

  const token = String(body.token || '');
  if (!/^[0-9a-f]{64}$/.test(token)) return signedOut;
  const tokenHash = await hash(token);

  if (action === 'sign-out') {
    ok(await db.from('sd_leader_sessions').delete().eq('token_hash', tokenHash));
    return [200, { ok: true }];
  }

  const found = await signedIn(tokenHash, db);
  if (!found) return signedOut;
  if (action === 'view') return [200, { view: await withPhotos(found, db) }];

  if (action === 'mark') {
    const { S, teamId } = found;
    const { kind, id, value } = body;
    if (!UUID.test(String(id)) || typeof value !== 'boolean') return [400, { error: 'That didn’t save.' }];
    // Only their own people and their own properties.
    if (kind === 'here' && person(S, id)?.team === teamId && !person(S, id).away) {
      ok(await db.from('sd_people').update({ here: value }).eq('id', id));
      return [200, { ok: true }];
    }
    if (kind === 'done' && homesOf(S, teamId).some((h) => h.id === id)) {
      ok(await db.from('sd_homes').update({ done: value }).eq('id', id));
      return [200, { ok: true }];
    }
    return [404, { error: 'That isn’t on your team any more. Pull down to refresh.', code: 'moved' }];
  }
  return [400, { error: 'Unknown request.' }];
}

// The plan and this leader's team, if the token is good and they still lead it.
async function signedIn(tokenHash, db) {
  const session = ok(await db.from('sd_leader_sessions').select('code_id, expires_at').eq('token_hash', tokenHash).maybeSingle());
  if (!session || new Date(session.expires_at) <= new Date()) return null;
  const code = ok(await db.from('sd_leader_codes').select('event_id, team_id, leader_id').eq('id', session.code_id).maybeSingle());
  if (!code) return null;
  const event = ok(await db.from('sd_events').select('*').eq('id', code.event_id).single());
  // Codes stay out of memory here: this view never needs them.
  const keys = LISTS.filter((k) => k !== 'codes');
  const lists = await Promise.all(keys.map(async (k) => ok(await db.from(TABLES[k][0]).select('*').eq('event_id', code.event_id).order('id'))));
  const S = toState({ event, ...Object.fromEntries(keys.map((k, i) => [k, lists[i]])) });
  const T = team(S, code.team_id);
  return T && T.leader === code.leader_id ? { S, teamId: T.id } : null;
}

async function withPhotos({ S, teamId }, db) {
  const view = leaderView(S, teamId);
  const paths = view.homes.flatMap((h) => h.pics);
  const links = paths.length ? ok(await db.storage.from('serve-day').createSignedUrls(paths, LINK_SECONDS)) : [];
  const url = Object.fromEntries(links.map((l) => [l.path, l.signedUrl]));
  view.homes.forEach((h) => { h.pics = h.pics.map((p) => url[p]).filter(Boolean); });
  return view;
}
