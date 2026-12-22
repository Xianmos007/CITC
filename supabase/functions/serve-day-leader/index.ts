// =====================================================================
// Supabase Edge Function: serve-day-leader
//
// The phone view for team leaders. They have no database login: they
// type their name and the six digit code an admin gave them, and this
// function hands back their own team and nothing else (leaderView in
// logic.js decides exactly what).
//
// Actions (POST body.action):
//   sign-in  {name, code}             -> {token, view}
//   view     {token}                  -> {view}
//   mark     {token, kind, id, value} -> here (a person) or done (a property)
//   sign-out {token}
//
// Wrong codes are counted in the database (sd_leader_login): five locks
// that leader's code for 15 minutes. Only a hash of the token is kept.
// Deploy with JWT checking off: leaders have no login to send.
// =====================================================================
// @ts-nocheck — Deno types not available in Node tooling
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { handle } from './handler.js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  let status = 500;
  let body = { error: 'Something went wrong. Try again in a moment.' };
  try {
    const db = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
    [status, body] = await handle(await req.json().catch(() => ({})), db);
  } catch (e) {
    console.error('serve-day-leader failed', e.message);
  }
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
});
