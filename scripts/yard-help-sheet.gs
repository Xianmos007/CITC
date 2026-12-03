/**
 * Yard help requests: Apps Script for the "Yard help requests" Google Sheet.
 *
 * The site's notify-help-request edge function posts each new request
 * here, and this adds it as a row on the Requests tab. Rows typed in by
 * hand live in the same tab, so everything is in one place.
 *
 * Setup (done once, by the sheet's owner): Extensions > Apps Script,
 * paste this file, put the shared token below, then Deploy > New
 * deployment > Web app, execute as me, access anyone. The web app URL
 * and the token go in the edge function's HELP_SHEET_URL and
 * HELP_SHEET_TOKEN secrets.
 */
const TOKEN = 'PASTE_TOKEN_HERE';
const TAB = 'Requests';
const ID_COLUMN = 17; // Q, "Request ID"

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: 'bad json' });
  }
  if (!data || data.token !== TOKEN) return reply({ ok: false, error: 'not allowed' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB);
    const id = String(data.id || '');
    const last = sheet.getLastRow();
    if (id && last > 1) {
      const ids = sheet.getRange(2, ID_COLUMN, last - 1, 1).getValues().flat().map(String);
      if (ids.indexOf(id) !== -1) return reply({ ok: true, duplicate: true });
    }
    const received = data.received ? new Date(data.received) : new Date();
    sheet.appendRow([
      received,
      safe(data.name),
      safe(data.phone),
      safe(data.email),
      safe(data.address),
      safe(data.help),
      safe(data.details),
      safe(data.best_time),
      safe(data.heard),
      safe(data.language),
      'New',
      '',
      '',
      '',
      '',
      'Website',
      id,
    ]);
    return reply({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// Keep what people type as plain text, never a formula.
function safe(v) {
  const s = String(v == null ? '' : v).slice(0, 2000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
