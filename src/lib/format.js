// =====================================================================
// Display formatting for opportunities.
//
// An opportunity stores structured fields (event_date, start_time,
// location, is_virtual, is_ongoing). The older free-text labels
// (date_label, time_label) still win when set, as custom overrides such
// as "Every Tuesday".
//
// Works on both mapped DB rows and the static fallback rows in
// src/data/opportunities.js (which only have `date` / `time` text).
// =====================================================================

const DEFAULT_PLACE = 'Titusville, FL';
const TZ = 'America/New_York';

// Today's date in Titusville as YYYY-MM-DD, whatever the visitor's own
// time zone is. en-CA formats as ISO.
export function todayLocalISO(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

// '2026-11-14' -> 'SAT · NOV 14'. Parsed as a calendar date (no time
// zone), so it never shifts a day.
export function formatEventDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  if (!m) return '';
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  const day = d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  const mon = d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  return `${day} · ${mon} ${d.getUTCDate()}`.toUpperCase();
}

// '08:00:00' -> '8:00 AM'
export function formatStartTime(t) {
  const m = /^(\d{1,2}):(\d{2})/.exec(t || '');
  if (!m) return '';
  const h = +m[1];
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${m[2]} ${suffix}`;
}

/**
 * formatWhen(opp) -> { date, time, place }
 *   date:  date label override, else event date, else "Ongoing"
 *   time:  time label override, else start time
 *   place: "Online", else location, else the partner's default location,
 *          else Titusville, FL
 */
export function formatWhen(o = {}) {
  const dateLabel = o.dateLabel ?? o.date ?? '';
  const timeLabel = o.timeLabel ?? o.time ?? '';

  let date = dateLabel || formatEventDate(o.eventDate);
  if (!date && o.isOngoing) date = 'Ongoing';

  const time = timeLabel || formatStartTime(o.startTime);

  const place = o.isVirtual
    ? 'Online'
    : o.location || o.partnerLocation || DEFAULT_PLACE;

  return { date, time, place };
}

// ---- Plain sentences: "Saturday, January 23, 8 AM to noon" ----------

const DAYS = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
const fullDays = (s) => s.replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b\.?/g, (_, d) => DAYS[d]);

// '2027-01-23' -> 'Saturday, January 23'
export function longDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  if (!m) return '';
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC',
  });
}

// Minutes after midnight -> '8 AM', '1:30 PM', 'noon'
function clock(minutes) {
  const t = ((minutes % 1440) + 1440) % 1440;
  if (t === 720) return 'noon';
  if (t === 0) return 'midnight';
  const h = Math.floor(t / 60);
  const min = t % 60;
  return `${h % 12 || 12}${min ? `:${String(min).padStart(2, '0')}` : ''} ${h >= 12 ? 'PM' : 'AM'}`;
}

// '6:00PM' -> '6 PM'
const tidyTime = (s) => s.replace(/(\d{1,2})(?::(\d{2}))?\s*([AP])\.?M\.?/gi, (_, h, m, x) => `${h}${m && m !== '00' ? `:${m}` : ''} ${x.toUpperCase()}M`);

// Hours from a duration label: "2 hours", "2.5 hours", "90 minutes",
// "Half day", "Full day". 2 when it can't tell.
export function durationHours(label) {
  const s = String(label || '').toLowerCase();
  if (s.includes('half day')) return 4;
  if (s.includes('full day')) return 8;
  const n = parseFloat(s);
  if (!Number.isFinite(n) || n <= 0) return 2;
  return /min/.test(s) ? n / 60 : n;
}
const hasLength = (label) => /\d|half day|full day/i.test(label || '') && !/more|\+/i.test(label);

/**
 * whenParts(opp) -> { date, time }, written out in full:
 *   { date: 'Saturday, January 23', time: '8 AM to noon' }
 * The free-text labels still win, as in formatWhen().
 */
export function whenParts(o = {}) {
  const date = o.dateLabel ? fullDays(o.dateLabel) : longDate(o.eventDate) || (o.isOngoing ? 'Ongoing' : '');
  if (o.timeLabel) return { date, time: tidyTime(o.timeLabel) };
  const m = /^(\d{1,2}):(\d{2})/.exec(o.startTime || '');
  if (!m) return { date, time: '' };
  const start = +m[1] * 60 + +m[2];
  const time = hasLength(o.dur) ? `${clock(start)} to ${clock(start + durationHours(o.dur) * 60)}` : clock(start);
  return { date, time };
}

// "Trinity Community Church, 6750 S. Washington Avenue, Titusville"
//   -> { name: 'Trinity Community Church', address: '6750 S. Washington Avenue, Titusville' }
export function placeParts(o = {}) {
  const [name = '', ...rest] = String(o.location || '').split(',').map((s) => s.trim());
  return { name, address: rest.join(', ') };
}

/** One line for a list: when it is, and where to meet if there's a set day. */
export function whenLine(o = {}) {
  const { date, time } = whenParts(o);
  if (o.isVirtual) {
    const length = hasLength(o.dur) && !/ to /.test(time) ? `, ${String(o.dur).toLowerCase()}` : '';
    return `${date ? `${date}. ` : ''}Online${time ? ` at ${time}` : ''}${length}.`;
  }
  const line = [date, time].filter(Boolean).join(', ');
  if (o.isOngoing || !o.eventDate || !o.location) return line;
  return `${line}. Meet at ${o.location.replace(/, Titusville.*$/i, '')}.`;
}

// "Saturday, January 23" -> "Saturday, Jan 23", with a hard space so a day
// or an "8 AM" never breaks across two lines.
const MONTHS = /\b(January|February|August|September|October|November|December) (\d)/g;
const keepTogether = (s) => s.replace(MONTHS, (_, m, d) => `${m.slice(0, 3)} ${d}`)
  .replace(/([A-Z][a-z]+) (\d{1,2})(?=,|$)/g, '$1\u00a0$2')
  .replace(/(\d) ([AP]M)\b/g, '$1\u00a0$2');

/** When it is, short enough for a card: "Saturday, Jan 23, 8 AM to noon". */
export function cardWhen(o = {}) {
  const { date: full, time } = whenParts(o);
  const date = o.dateLabel || full;
  if (!o.isVirtual) return keepTogether([date, time].filter(Boolean).join(', '));
  const length = hasLength(o.dur) && !/ to /.test(time) ? String(o.dur).toLowerCase() : '';
  if (date && date !== 'Ongoing') return keepTogether(`${[date, time].filter(Boolean).join(', ')}. Online.`);
  return keepTogether(`${['Online', time, length].filter(Boolean).join(', ')}.${date ? ' Ongoing.' : ''}`);
}

/** Where to meet, on a card: only when there's a set day and place. */
export const cardPlace = (o = {}) =>
  o.isVirtual || o.isOngoing || !o.eventDate || !o.location ? '' : `At ${placeParts(o).name}`;

// "Church in the City Serve Day" -> "Serve Day": the site's own name in
// front of a title says nothing on the site itself.
export const shortTitle = (o = {}) => String(o.title || '').replace(/^Church in the City\s+/i, '');

// Public visibility rule: ongoing, undated, or today and later.
export function isUpcoming(o, today = todayLocalISO()) {
  if (o.isOngoing || !o.eventDate) return true;
  return o.eventDate >= today;
}

// Featured needs first, even when their date is later. Within each group:
// dated needs first (soonest first), then ongoing / undated ones.
export const isFeatured = (o) => Boolean(o.is_featured ?? o.isFeatured);

export function compareOpportunities(a, b) {
  const af = isFeatured(a);
  const bf = isFeatured(b);
  if (af !== bf) return af ? -1 : 1;
  const ad = a.isOngoing ? null : a.eventDate;
  const bd = b.isOngoing ? null : b.eventDate;
  if (ad && bd) return ad < bd ? -1 : ad > bd ? 1 : 0;
  if (ad) return -1;
  if (bd) return 1;
  return 0;
}
