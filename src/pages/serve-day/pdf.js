// =====================================================================
// The printable team sheets and roster. Letter size, black ink on white
// so any church printer can do it. Loaded only when a PDF is asked for.
// =====================================================================
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import * as SD from './logic.js';
import { fullDay } from './format.js';
import { FONTS } from './pdfFonts.js';

const { TN, GOES } = SD;
const L = 42, R = 570, INK = [28, 26, 22], SOFT = [85, 80, 74], GOLD = [135, 104, 33], LINE = [214, 206, 190];
function open() {
  const d = new jsPDF({ unit: 'pt', format: 'letter' });
  for (const [n, b] of Object.entries(FONTS)) { d.addFileToVFS(n + '.ttf', b); d.addFont(n + '.ttf', n, 'normal'); }
  return d;
}
const put = (d, s, x, y, o = {}) => { d.setFont(o.f || 'Figtree', 'normal'); d.setFontSize(o.s || 10.5); d.setTextColor(...(o.c || INK)); d.text(s, x, y, o.o || {}); };
const lines = (d, s, w, size, f) => { d.setFont(f || 'Figtree', 'normal'); d.setFontSize(size); return d.splitTextToSize(s, w); };
function head(d, S, title, sub, flame) {
  if (flame) d.addImage(flame, 'PNG', L, 32, 19, 26);
  put(d, title, L + 28, 53, { f: 'Fraunces', s: 23 });
  put(d, `Church in the City ${S.event.name}`, R, 43, { f: 'FigtreeB', s: 10, o: { align: 'right' } });
  put(d, fullDay(S.event.date), R, 56, { s: 10, c: SOFT, o: { align: 'right' } });
  d.setDrawColor(...GOLD); d.setLineWidth(1.2); d.line(L, 68, R, 68);
  if (sub) put(d, sub, L, 86, { s: 11 });
}
const table = (d, y, headRow, body, columnStyles, box) => {
  autoTable(d, {
    startY: y, head: [headRow], body, theme: 'plain', margin: { left: L, right: 612 - R, top: 50, bottom: 56 }, rowPageBreak: 'avoid', showHead: 'everyPage',
    styles: { font: 'Figtree', fontSize: 10, textColor: INK, cellPadding: { top: 4.2, bottom: 4.2, left: 4, right: 4 }, lineColor: LINE, lineWidth: { bottom: 0.6 }, valign: 'middle' },
    headStyles: { font: 'FigtreeB', fontStyle: 'normal', fontSize: 9, textColor: SOFT, lineWidth: { bottom: 1 }, lineColor: INK }, columnStyles,
    didDrawCell: box ? (c) => { if (c.section === 'body' && c.column.index === 0 && c.cell.raw === '') { d.setDrawColor(...INK); d.setLineWidth(0.8); d.rect(c.cell.x + 4, c.cell.y + c.cell.height / 2 - 5, 10, 10); } } : undefined,
  });
  return d.lastAutoTable.finalY;
};
const room = (d, y, h) => (y + h > 730 ? (d.addPage(), 56) : y);
function foot(d, msg, from, name) {
  const last = d.getNumberOfPages(), n = last - from + 1;
  for (let i = 1; i <= n; i++) { d.setPage(from + i - 1); put(d, msg, L, 762, { s: 8.5, c: SOFT }); put(d, name + (n > 1 ? ', page ' + i + ' of ' + n : ''), R, 762, { s: 8.5, c: SOFT, o: { align: 'right' } }); }
}

function teamPages(d, S, tid, pics, flame) {
  const T = SD.team(S, tid), ppl = SD.onTeam(S, tid), hs = SD.homesOf(S, tid);
  const lead = SD.person(S, T.leader), lh = lead && S.hh.find((h) => h.id === lead.hh);
  head(d, S, T.name, null, flame);
  put(d, 'Leader', L, 88, { f: 'FigtreeB', s: 10, c: SOFT }); put(d, lead ? SD.full(lead) + (lh ? '   ' + lh.phone : '') : 'Not chosen yet', L + 44, 88, { s: 11 });
  put(d, ppl.length + ' people', R, 88, { s: 11, o: { align: 'right' } });
  let y = 108;
  if (T.kind === 'lunch') {
    put(d, 'Plan for ' + SD.meals(S) + ' meals', L, y + 8, { f: 'Fraunces', s: 17 });
    put(d, SD.coming(S).length + ' volunteers and ' + S.homes.filter((h) => h.lunch).length + ' neighbors who said they’re coming. Ready at ' + S.event.lunch + '.', L, y + 26, { s: 10.5, c: SOFT }); y += 44;
  }
  hs.forEach((h) => {
    const im = SD.pics(S, h.id).slice(0, 2).map((p) => pics[p.path]).filter(Boolean), tw = im.length ? 320 : 528;
    const want = lines(d, h.want || '', tw, 10.5), note = lines(d, h.note || '', tw, 10.5);
    const need = SD.needList(h);
    const top = Math.max(76 + 13.5 * (want.length + note.length) + (!h.yes ? 14 : 0), im.length ? 86 : 0);
    y = room(d, y, top + 26 + 19 * Math.min(need.length, 5));
    put(d, SD.stopName(h.stop) + ', ' + SD.stopTime(S, h.stop), L, y + 6, { f: 'FigtreeB', s: 9.5, c: GOLD });
    put(d, h.name, L, y + 25, { f: 'Fraunces', s: 16 });
    put(d, [/titusville/i.test(h.addr) || !h.addr ? h.addr : h.addr + ', Titusville', h.phone].filter(Boolean).join('     '), L, y + 41, { s: 11 });
    let yy = y + 57;
    if (!h.yes) { put(d, 'Has not said yes yet. Call before you go.', L, yy, { f: 'FigtreeB', s: 10.5 }); yy += 14; }
    put(d, SD.jobText(h) + (h.team !== tid ? ' (with ' + (SD.team(S, h.team) || { name: 'no house team yet' }).name + ')' : ''), L, yy, { f: 'FigtreeB', s: 10.5 }); yy += 14;
    want.forEach((s) => { put(d, s, L, yy); yy += 13.5; }); note.forEach((s) => { put(d, s, L, yy); yy += 13.5; });
    let x = R; [...im].reverse().forEach((p) => { const w = 100, hgt = Math.min(75, w * p.h / p.w); x -= w; d.addImage(p.data, 'JPEG', x, y, w, hgt); x -= 8; });
    y = Math.max(yy + 2, y + (im.length ? 86 : 0));
    const rows = need.map((t) => {
      const src = SD.sources(S, h, t), miss = SD.gap(S, h, t);
      const who = src.map((s) => s.who + (s.qty > 1 ? ' (' + s.qty + ')' : '') + (s.tag ? ', ' + s.tag : '')); if (miss) who.push('need ' + miss + ' more');
      return ['', TN[t], String(SD.need(h)[t]), who.join('; ').replace(/^n/, 'N'), t === 'chainsaw' && h.saw ? 'run by ' + SD.full(SD.person(S, h.saw)) + ', gas, eye protection' : GOES[t] || ''];
    });
    if (rows.length) y = table(d, y, ['', 'Tool', 'Need', 'Who has it', 'Goes with it'], rows, { 0: { cellWidth: 20 }, 1: { cellWidth: 92 }, 2: { cellWidth: 34, halign: 'center' }, 3: { cellWidth: 222 }, 4: { textColor: SOFT, fontSize: 9 } }, true);
    y += 20;
  });
  y = room(d, y, 90);
  put(d, 'People', L, y + 8, { f: 'Fraunces', s: 16 });
  const rows = [...ppl].sort((a, b) => (b.id === T.leader) - (a.id === T.leader) || a.last.localeCompare(b.last) || a.first.localeCompare(b.first)).map((p) => {
    const h = S.hh.find((x) => x.id === p.hh), firstOf = SD.members(S, p.hh)[0].id === p.id;
    return ['', SD.full(p) + (p.id === T.leader ? ' (leader)' : ''), p.size, firstOf ? h.phone : '', firstOf ? Object.entries(h.tools).map(([t, q]) => TN[t].toLowerCase() + (q > 1 ? ' x' + q : '')).join(', ') : 'with ' + SD.members(S, p.hh)[0].first];
  });
  table(d, y + 16, ['Here', 'Name', 'Shirt', 'Phone', 'Bringing'], rows, { 0: { cellWidth: 30 }, 1: { cellWidth: 140 }, 2: { cellWidth: 62 }, 3: { cellWidth: 86 } }, true);
}
export const sheets = {
  teams(S, ids, pics, flame) {
    const d = open(); d.setProperties({ title: `${S.event.name} team sheets` });
    ids.forEach((id, i) => {
      if (i) d.addPage();
      const from = d.getNumberOfPages(); teamPages(d, S, id, pics, flame);
      foot(d, SD.homesOf(S, id).length ? 'This sheet has our neighbors’ phone numbers and addresses. Please hand it back at lunch.' : 'Printed from the Serve Day app', from, SD.team(S, id).name);
    });
    return d;
  },
  roster(S, by, flame) {
    const d = open(); d.setProperties({ title: `${S.event.name} roster` });
    const name = (id) => (id ? SD.team(S, id).name : 'Not placed'), ord = (id) => (id ? S.teams.findIndex((t) => t.id === id) : 99);
    const alpha = (a, b) => a.last.localeCompare(b.last) || a.first.localeCompare(b.first);
    const everyone = SD.coming(S);
    const ppl = [...everyone].sort(by === 'team' ? (a, b) => ord(a.team) - ord(b.team) || alpha(a, b) : alpha);
    head(d, S, 'Roster', everyone.length + ' people, ' + (by === 'team' ? 'by team' : 'by last name'), flame);
    let y = table(d, 98, ['Here', 'Last name', 'First name', 'Shirt', 'Team', 'Church'], ppl.map((p) => ['', p.last, p.first, p.size, name(p.team), S.hh.find((h) => h.id === p.hh).church]), { 0: { cellWidth: 34 }, 1: { cellWidth: 110 }, 2: { cellWidth: 100 }, 3: { cellWidth: 74 }, 4: { cellWidth: 90 } }, true);
    y = room(d, y + 22, 92);
    put(d, 'Shirts', L, y + 8, { f: 'Fraunces', s: 16 });
    const c = SD.shirts(S), real = c.slice(0, 6);
    put(d, real.reduce((a, x) => a + x[1], 0) + ' to hand out. ' + c[6][1] + ' already have one. ' + c[7][1] + ' haven’t given a size.', L, y + 24, { s: 10.5, c: SOFT });
    table(d, y + 32, real.map((x) => x[0]), [real.map((x) => String(x[1]))], {}, false);
    foot(d, 'Printed from the Serve Day app', 1, 'Roster');
    return d;
  },
};
