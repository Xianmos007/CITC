import flameUrl from '../../assets/flame.png';
import { homesOf, pics } from './logic.js';

// Gathers the pictures, then builds the PDF (jsPDF is a separate download,
// so nobody waits for it until they print).

// Read the picture as a file first, so drawing it never locks the canvas.
async function open(url) {
  let src = url, blob = '';
  try { src = blob = URL.createObjectURL(await (await fetch(url)).blob()); } catch { /* load it directly below */ }
  const im = new Image();
  im.crossOrigin = 'anonymous';
  im.src = src;
  try { await im.decode(); return im; } finally { if (blob) URL.revokeObjectURL(blob); }
}

async function shrink(url, max, type = 'image/jpeg') {
  const im = await open(url);
  const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
  const x = c.getContext('2d');
  if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(im, 0, 0, c.width, c.height);
  return { data: c.toDataURL(type, 0.82), w: c.width, h: c.height };
}

const flame = () => shrink(flameUrl, 200, 'image/png').then((f) => f.data, () => null);

export async function teamSheets(S, ids, backend) {
  const paths = [...new Set(ids.flatMap((id) => homesOf(S, id)).flatMap((h) => pics(S, h.id).slice(0, 2)).map((p) => p.path))];
  const [{ sheets }, mark, links] = await Promise.all([import('./pdf.js'), flame(), backend.photoLinks(paths)]);
  const ready = {};
  // A picture that won't load is left off; the sheet still prints.
  await Promise.all(paths.map(async (p) => { try { ready[p] = await shrink(links[p], 640); } catch { /* skip it */ } }));
  return { doc: sheets.teams(S, ids, ready, mark), missing: paths.filter((p) => !ready[p]).length };
}

export async function rosterSheet(S, by) {
  const [{ sheets }, mark] = await Promise.all([import('./pdf.js'), flame()]);
  return { doc: sheets.roster(S, by, mark), missing: 0 };
}
