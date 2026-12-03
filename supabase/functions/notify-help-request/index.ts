// =====================================================================
// Supabase Edge Function: notify-help-request
//
// Called by the /help page right after a neighbor asks for yard help.
// Looks the request up with the service role, then, once per request:
//   1. Emails the admin (ADMIN_EMAIL) the details via Resend.
//   2. Copies the request to the "Yard help requests" Google Sheet,
//      through the sheet's Apps Script web app, if HELP_SHEET_URL is set.
//
// It never emails the neighbor. notified_at makes a repeat call a no-op,
// so nobody can use this function to send the admin the same mail twice.
//
// Environment variables:
//   RESEND_API_KEY, ADMIN_EMAIL, FROM_EMAIL, FROM_NAME (shared with
//   send-signup-emails)
//   HELP_SHEET_URL    — the Apps Script web app URL (optional)
//   HELP_SHEET_TOKEN  — shared secret the Apps Script checks (optional)
// =====================================================================
// @ts-nocheck — Deno types not available in Node tooling
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const HELP_LABELS = {
  mowing: 'Mowing and edging',
  trimming: 'Weeding and trimming',
  debris: 'Hauling brush and debris',
  other: 'Something else',
};

const HEARD_LABELS = {
  code_enforcement: 'City code enforcement',
  church: 'A church',
  neighbor: 'A friend or neighbor',
  other: 'Somewhere else',
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { id } = await req.json().catch(() => ({}));
    if (!id || !UUID_RE.test(String(id))) {
      return json({ error: 'Missing id' }, 400);
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL'),
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
      { auth: { persistSession: false } }
    );

    // Claim the request: only the first call for a fresh row gets it back.
    const { data: rows, error: claimErr } = await supabase
      .from('help_requests')
      .update({ notified_at: new Date().toISOString() })
      .eq('id', id)
      .is('notified_at', null)
      .select('*');

    if (claimErr) {
      console.error('Claim failed', claimErr);
      return json({ error: 'Lookup failed' }, 500);
    }
    const r = rows?.[0];
    if (!r) return json({ ok: true, skipped: 'already handled or not found' });

    const helpLabels = (r.help_types || []).map((k) => HELP_LABELS[k] || k);
    const heard = r.heard_from ? HEARD_LABELS[r.heard_from] || r.heard_from : '';
    const language = r.language === 'es' ? 'Spanish' : 'English';

    const [mail, sheet] = await Promise.all([
      emailAdmin(r, helpLabels, heard, language),
      copyToSheet(r, helpLabels, heard, language),
    ]);

    return json({ ok: true, mail, sheet });
  } catch (e) {
    console.error('notify-help-request failed', e);
    return json({ error: 'Something went wrong' }, 500);
  }
});

async function emailAdmin(r, helpLabels, heard, language) {
  const to = Deno.env.get('ADMIN_EMAIL');
  if (!to) {
    console.warn('ADMIN_EMAIL not set, skipping email');
    return { skipped: true };
  }
  const rowsHtml = [
    ['Name', r.name],
    ['Phone', r.phone],
    ['Email', r.email],
    ['Address', r.address],
    ['Help with', helpLabels.join(', ')],
    ['Details', r.details],
    ['Best time', r.best_time],
    ['Heard about us', heard],
    ['Language', language],
  ]
    .filter(([, v]) => v)
    .map(
      ([k, v]) => `<tr>
        <td style="padding:6px 12px 6px 0;vertical-align:top;font-size:13px;color:#777;white-space:nowrap;">${escapeHtml(k)}</td>
        <td style="padding:6px 0;vertical-align:top;font-size:15px;color:#1a1a1a;line-height:1.45;">${escapeHtml(v)}</td>
      </tr>`
    )
    .join('');

  const html = emailShell(`
    <tr><td style="padding:8px 32px 24px 32px;">
      <h1 style="font-family:Georgia,'Times New Roman',serif;font-weight:500;font-size:26px;line-height:1.2;margin:8px 0 12px 0;">New yard help request</h1>
      <p style="font-size:15px;line-height:1.55;margin:0 0 18px 0;color:#444;">Someone put their name on the list from the website. It's also on the Yard help requests sheet.</p>
      <table role="presentation" cellpadding="0" cellspacing="0">${rowsHtml}</table>
    </td></tr>`);

  return sendEmail({
    to,
    subject: `Yard help request: ${r.name}`,
    html,
  });
}

async function copyToSheet(r, helpLabels, heard, language) {
  const url = Deno.env.get('HELP_SHEET_URL');
  if (!url) return { skipped: true, reason: 'no sheet url' };
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        token: Deno.env.get('HELP_SHEET_TOKEN') || '',
        id: r.id,
        received: r.created_at,
        name: r.name,
        phone: r.phone || '',
        email: r.email || '',
        address: r.address,
        help: helpLabels.join(', '),
        details: r.details || '',
        best_time: r.best_time || '',
        heard,
        language,
      }),
      redirect: 'follow',
    });
    const text = await res.text();
    if (!res.ok || !text.includes('"ok":true')) {
      console.error('Sheet copy failed', res.status, text.slice(0, 300));
      return { ok: false, status: res.status };
    }
    return { ok: true };
  } catch (e) {
    console.error('Sheet copy unreachable', e);
    return { ok: false };
  }
}

async function sendEmail({ to, subject, html }) {
  const apiKey = Deno.env.get('RESEND_API_KEY');
  if (!apiKey) {
    console.warn('RESEND_API_KEY not set, skipping email');
    return { skipped: true, reason: 'no API key' };
  }
  const fromName = Deno.env.get('FROM_NAME') || 'Church in the City';
  const fromEmail =
    Deno.env.get('FROM_EMAIL') || 'volunteer@thechurchinthecity.org';

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `${fromName} <${fromEmail}>`,
      to: [to],
      subject,
      html,
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('Resend error', res.status, body);
    return { ok: false, status: res.status };
  }
  return { ok: true };
}

function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function emailShell(innerHTML) {
  return `<!doctype html>
<html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width" /></head>
<body style="margin:0;padding:0;background:#f4f1ec;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1a1a1a;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ec;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#fbfaf7;border:1px solid #e9e3d6;border-radius:2px;overflow:hidden;">
        <tr><td style="padding:32px 32px 8px 32px;">
          <div style="font-family:Georgia,'Times New Roman',serif;font-size:14px;letter-spacing:0.16em;text-transform:uppercase;color:#9a8a5e;">Church in the City</div>
        </td></tr>
        ${innerHTML}
        <tr><td style="padding:24px 32px 32px 32px;border-top:1px solid #ecd9d6;">
          <div style="font-family:-apple-system,sans-serif;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#aaa;">thechurchinthecity.org</div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

function escapeHtml(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
