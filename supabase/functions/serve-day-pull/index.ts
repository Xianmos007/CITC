// =====================================================================
// Supabase Edge Function: serve-day-pull
//
// Reads who signed up for Serve Day from Planning Center Registrations
// and hands the list to the Serve Day app, which merges it into the plan.
// Saves nothing here, and changes nobody's details in Planning Center. The
// one thing it asks of Planning Center is to refresh our own answer lists.
//
// Admins only: the caller's own login is checked with is_admin().
//
// Answers to sign-up questions (tools, shirt size, church) come from
// People lists, see answers.js. Without those lists this still brings
// names, and the answers come from the CSV the app can load.
//
// Secrets (Supabase dashboard > Edge Functions > Secrets):
//   PCO_APP_ID, PCO_SECRET: a Planning Center personal access token
// =====================================================================
// @ts-nocheck — Deno types not available in Node tooling
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { readAnswers } from './answers.js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const API = 'https://api.planningcenteronline.com';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    // The caller's session, so is_admin() and row level security apply.
    const supabase = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_ANON_KEY'), {
      auth: { persistSession: false },
      global: { headers: { Authorization: req.headers.get('Authorization') || '' } },
    });
    const { data: admin } = await supabase.rpc('is_admin');
    if (admin !== true) return json({ error: 'Admins only.', code: 'not_admin' }, 403);

    const id = Deno.env.get('PCO_APP_ID');
    const secret = Deno.env.get('PCO_SECRET');
    if (!id || !secret) {
      return json({ error: 'Planning Center isn’t connected yet. Loading the file still works.', code: 'not_connected' }, 409);
    }

    const { data: event } = await supabase.from('sd_events').select('pco_signup_id, event_date')
      .order('event_date', { ascending: false }).limit(1).maybeSingle();
    if (!/^\d+$/.test(event?.pco_signup_id || '')) {
      return json({ error: 'Add the Planning Center sign-up number in Settings first.', code: 'no_signup' }, 409);
    }

    const pco = async (path, method = 'GET') => {
      for (let tries = 0; ; tries++) {
        const res = await fetch(API + path, { method, headers: { Authorization: 'Basic ' + btoa(`${id}:${secret}`) } });
        if (res.status === 429 && tries < 3) {
          await new Promise((ok) => setTimeout(ok, Math.min(Number(res.headers.get('Retry-After')) || 5, 20) * 1000));
          continue;
        }
        if (!res.ok) throw Object.assign(new Error(`Planning Center answered ${res.status}`), { status: res.status });
        return method === 'GET' ? res.json() : null;
      }
    };

    const list = [];
    for (let offset = 0; offset < 5000; offset += 100) {
      const page = await pco(`/registrations/v2/signups/${event.pco_signup_id}/attendees?include=person,registration&per_page=100&offset=${offset}`);
      const people = new Map((page.included || []).filter((x) => x.type === 'Person').map((x) => [x.id, x.attributes]));
      for (const a of page.data) {
        const pid = a.relationships?.person?.data?.id;
        const who = people.get(pid) || {};
        list.push({
          id: a.id,
          reg: a.relationships?.registration?.data?.id || '',
          person: pid || '',
          created: a.attributes.created_at,
          first: who.first_name || who.name || '',
          last: who.last_name || '',
          gone: a.attributes.canceled === true || a.attributes.active === false,
        });
      }
      if (page.data.length < 100) break;
    }
    // Without a registration we can't tell who came together, and without
    // a name there's nobody to add.
    const usable = list.filter((a) => a.reg && (a.first || a.last));

    // One phone and email per registration, from the first person's profile.
    const seen = new Set();
    const contacts = usable.filter((a) => !a.gone && a.person && !seen.has(a.reg) && seen.add(a.reg));
    for (let i = 0; i < contacts.length; i += 5) {
      await Promise.all(contacts.slice(i, i + 5).map(async (a) => {
        try {
          const p = await pco(`/people/v2/people/${a.person}?include=phone_numbers,emails`);
          const pickOne = (type) => {
            const all = (p.included || []).filter((x) => x.type === type).map((x) => x.attributes);
            return all.find((x) => x.primary) || all[0];
          };
          a.phone = pickOne('PhoneNumber')?.number || '';
          a.email = pickOne('Email')?.address || '';
        } catch (e) {
          console.warn('No contact details for one person', e.status || e.message);
        }
      }));
    }

    // Tools, sizes and churches. Names still arrive if this part fails.
    let answers = { on: false, missing: [], of: () => null };
    try {
      answers = await readAnswers({ get: pco, run: (path) => pco(path, 'POST'), eventDate: event.event_date });
    } catch (e) {
      console.error('Answer lists failed', e.status || e.message);
    }

    const people = usable.map(({ person, created, ...a }) => ({ ...a, answers: a.gone ? null : answers.of({ person, created }) }));
    // Counts only, never names.
    console.log('Pulled', JSON.stringify({
      people: people.length, lists: answers.on, missing: answers.missing.length,
      knownSize: people.filter((a) => a.answers?.knows.size).length, knownTools: people.filter((a) => a.answers?.knows.tools).length,
    }));

    return json({
      people,
      skipped: list.length - usable.length,
      lists: { on: answers.on, missing: answers.missing },
    });
  } catch (e) {
    console.error('serve-day-pull failed', e.status || e.message);
    if (e.status === 401) return json({ error: 'Planning Center didn’t accept the access token.', code: 'bad_token' }, 502);
    if (e.status === 404) return json({ error: 'Planning Center can’t find that sign-up.', code: 'no_signup' }, 502);
    return json({ error: 'Planning Center didn’t answer. Try again in a minute.' }, 502);
  }
});
