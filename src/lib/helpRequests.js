// =====================================================================
// Yard help requests from the public /help page.
//
// Same RLS pattern as signups: the public can insert into
// help_requests but never read it, so we make the UUID here and
// insert with no .select(). Then we ask the notify-help-request edge
// function to email the admin. If that email fails, the request is
// still saved and shows in the admin panel.
// =====================================================================
import { supabase } from './supabase.js';

const clean = (v, max) => {
  const s = String(v ?? '').trim();
  return s ? s.slice(0, max) : null;
};

export async function submitHelpRequest(form) {
  if (!supabase) throw new Error('The site is not connected right now.');
  const id = crypto.randomUUID();
  const row = {
    id,
    name: clean(form.name, 120),
    phone: clean(form.phone, 40),
    email: clean(form.email, 160),
    address: clean(form.address, 240),
    help_types: (form.helpTypes || []).slice(0, 8),
    details: clean(form.details, 2000),
    best_time: clean(form.bestTime, 160),
    heard_from: clean(form.heardFrom, 80),
    language: form.language === 'es' ? 'es' : 'en',
  };
  const { error } = await supabase.from('help_requests').insert(row);
  if (error) throw error;
  notifyAdmin(id);
  return id;
}

// Fire and forget. Pass the publishable key explicitly (see signups.js).
async function notifyAdmin(id) {
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  try {
    const { error } = await supabase.functions.invoke('notify-help-request', {
      body: { id },
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (error) console.warn('[CITC] Help request email failed (request still saved):', error);
  } catch (e) {
    console.warn('[CITC] Help request email unreachable (request still saved):', e);
  }
}
