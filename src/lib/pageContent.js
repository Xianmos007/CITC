// =====================================================================
// Page content — the text and options Cristian edits in the admin
// "Pages" tab.
//
// The words live in src/data/*.js. The database table `page_content`
// holds only the fields that were changed in the admin panel, keyed by
// path ("hero.scripture"). On load we copy those changes into the data
// objects before the site renders, so every page keeps importing its
// data file as before. If the table is missing, empty or unreachable,
// the site simply shows the wording in the code.
// =====================================================================
import { supabase, isSupabaseReady } from './supabase.js';
import { home } from '../data/home.js';
import { homeSections } from '../data/homeSections.js';
import { who } from '../data/who.js';
import { site } from '../data/site.js';
import { partnersPage } from '../data/partners.js';
import { volunteerPage } from '../data/opportunities.js';
import { galleryPage } from '../data/gallery.js';
import { blogPage } from '../data/blog.js';
import { pagePhotos } from '../data/pagePhotos.js';

// Each editable page: its row key in page_content, the name shown in the
// admin panel, the live data object, and where it shows on the site.
export const EDITABLE_PAGES = [
  { key: 'home_sections', label: 'Home: sections', obj: homeSections, path: '/' },
  { key: 'home', label: 'Home: text', obj: home, path: '/' },
  { key: 'who', label: 'Who we are', obj: who, path: '/who' },
  { key: 'partners', label: 'Partners', obj: partnersPage, path: '/partners' },
  { key: 'volunteer', label: 'Find a need', obj: volunteerPage, path: '/volunteer' },
  { key: 'gallery', label: 'The Saturdays', obj: galleryPage, path: '/gallery' },
  { key: 'blog', label: 'Field notes', obj: blogPage, path: '/blog' },
  { key: 'photos', label: 'Page photos', obj: pagePhotos, path: '/who' },
  { key: 'site', label: 'Menu and footer', obj: site, path: '/' },
];

// The wording in the code, captured before any database changes are
// applied. The admin panel compares against these and can reset to them.
export const DEFAULTS = Object.fromEntries(
  EDITABLE_PAGES.map((p) => [p.key, structuredClone(p.obj)])
);

// ---- path helpers ----
export function getAt(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

function setAt(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  const parent = keys.reduce((o, k) => (o == null ? undefined : o[k]), obj);
  if (parent == null || !(last in parent)) return false;
  parent[last] = value;
  return true;
}

// Only accept a change that fits the field it replaces, so an old or
// mistaken row can never break a page.
function fits(current, value) {
  if (typeof current === 'boolean') return typeof value === 'boolean';
  if (typeof current === 'string') return typeof value === 'string';
  if (Array.isArray(current) && current.every((x) => typeof x === 'string')) {
    return Array.isArray(value) && value.every((x) => typeof x === 'string');
  }
  return false;
}

function isSafeSrc(path, value) {
  if (!path.endsWith('.src')) return true;
  return typeof value === 'string' && /^(https:\/\/|\/)/.test(value);
}

// Applies one page's saved changes on top of the code's wording.
export function applyOverrides(key, overrides) {
  const page = EDITABLE_PAGES.find((p) => p.key === key);
  if (!page || !overrides || typeof overrides !== 'object') return;
  for (const [path, value] of Object.entries(overrides)) {
    const current = getAt(page.obj, path);
    if (current === undefined || !fits(current, value) || !isSafeSrc(path, value)) continue;
    setAt(page.obj, path, Array.isArray(value) ? [...value] : value);
  }
}

// New pages made in the admin panel (published ones only), filled in by
// loadPageContent. App.jsx shows one when its address is visited.
export const customPages = [];

function withTimeout(query, ms) {
  const timeout = new Promise((resolve) => setTimeout(() => resolve({ data: null }), ms));
  return Promise.race([query, timeout]);
}

// Called once in main.jsx before the first render. Never throws, and
// gives up after `timeoutMs` so a slow database never holds the site up.
export async function loadPageContent(timeoutMs = 2000) {
  if (!isSupabaseReady) return;
  try {
    const [edits, pages] = await Promise.all([
      withTimeout(supabase.from('page_content').select('page, overrides'), timeoutMs),
      withTimeout(
        supabase
          .from('custom_pages')
          .select('slug, title, template, content, in_menu, menu_label, sort_order')
          .eq('published', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
        timeoutMs
      ),
    ]);
    if (!edits.error && Array.isArray(edits.data)) {
      edits.data.forEach((row) => applyOverrides(row.page, row.overrides));
    }
    if (!pages.error && Array.isArray(pages.data)) {
      customPages.push(...pages.data);
      pages.data
        .filter((pg) => pg.in_menu)
        .forEach((pg) => site.navLinks.push({ to: `/${pg.slug}`, label: pg.menu_label || pg.title }));
    }
  } catch (e) {
    console.error('[CITC] loadPageContent error:', e);
  }
}
