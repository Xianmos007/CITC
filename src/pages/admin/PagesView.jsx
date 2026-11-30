import { useCallback, useEffect, useMemo, useState } from 'react';
import { EDITABLE_PAGES, DEFAULTS, getAt } from '../../lib/pageContent.js';
import { adminListPageContent, savePageOverrides, adminListGalleryPhotos, adminListCustomPages } from '../../lib/admin.js';
import { CustomPageEditor } from './CustomPageEditor.jsx';
import { PhotoDropzone } from './components/PhotoDropzone.jsx';

// =====================================================================
// Pages tab — edit the words on each page, switch home sections on or
// off, and pick page photos. Saves only what changed; everything else
// keeps the wording in the code.
// =====================================================================

// Fields that are addresses or numbering, not words to edit here.
const SKIP = new Set(['to', 'href', 'num', 'tag', 'roman', 'pos', 'id']);
const LONG = new Set(['sub', 'body', 'lede', 'quote', 'scripture', 'benediction']);

const SECTION_LABELS = {
  hero: 'Top of page',
  howItWorks: 'How it works',
  saturdays: 'The Saturdays photos',
  serveDayStack: 'Serve Day photo stack',
  featuredPartners: 'Featured partners',
  currentOpportunities: "This week's open needs",
  vision: 'Vision',
  foundation: 'Foundation',
  mission: 'Mission',
  origin: 'Origin',
  values: 'Values',
  weAreNot: 'What we are and are not',
  cta: 'Invitation at the bottom',
  brand: 'Name and place',
  navLinks: 'Menu',
  footer: 'Footer',
  who: 'Who we are page',
  partners: 'Partners page',
  volunteer: 'Find a need page',
};

const KEY_LABELS = {
  eyebrow: 'Small label above the heading',
  label: 'Small label',
  heading: 'Heading',
  headingLine1: 'Heading, first part',
  headingLine2: 'Heading, last part',
  headingEm: 'Heading, highlighted words',
  headingLine1Em: 'Heading, highlighted words',
  headingLine2Em: 'Heading, highlighted words',
  headingLine1End: 'Heading, after the highlight',
  headingLine2End: 'Heading, end',
  sub: 'Intro text',
  body: 'Text',
  lede: 'Opening sentence',
  paragraphs: 'Paragraphs',
  quote: 'Quote',
  quoteAttribution: 'Quote reference',
  scripture: 'Scripture',
  scriptureAttribution: 'Scripture reference',
  headlineWords: 'Headline',
  goldWord: 'Gold word in the headline',
  photoLabel: 'Photo caption',
  ministries: 'Count label for ministries',
  congregations: 'Count label for congregations',
  fromLabel: '"From" label',
  fromText: '"From" text',
  toLabel: '"To" label',
  toText: '"To" text',
  weAre: 'What we are',
  title: 'Title',
  src: 'Photo',
  alt: 'Photo description (read aloud by screen readers)',
  caption: 'Caption',
  benediction: 'Benediction',
  benedictionAttribution: 'Benediction reference',
  copyright: 'Copyright line',
  tagline: 'Tagline',
  name: 'Name',
  location: 'Place',
  locationLong: 'Place, long form',
};

const ITEM_NAMES = {
  steps: 'Step',
  items: 'Value',
  navLinks: 'Menu link',
  columns: 'Column',
  links: 'Link',
  who: 'Photo',
  partners: 'Photo',
  volunteer: 'Photo',
};

function humanize(key) {
  const s = key.replace(/([A-Z])/g, ' $1').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function fieldLabel(path, pageKey) {
  const parts = path.split('.');
  const last = parts[parts.length - 1];
  if (pageKey === 'home_sections') return `Show "${SECTION_LABELS[last] || humanize(last)}"`;
  const items = [];
  parts.forEach((p, i) => {
    if (/^\d+$/.test(p) && i > 0) items.push(`${ITEM_NAMES[parts[i - 1]] || 'Item'} ${Number(p) + 1}`);
  });
  const name = KEY_LABELS[last] || humanize(last);
  return items.length ? `${items.join(', ')}: ${name.charAt(0).toLowerCase()}${name.slice(1)}` : name;
}

function fieldType(key, value) {
  if (typeof value === 'boolean') return 'switch';
  if (Array.isArray(value)) return key === 'headlineWords' ? 'words' : 'list';
  if (key === 'goldWord') return 'gold';
  if (key === 'src') return 'photo';
  if (LONG.has(key) || value.length > 90) return 'long';
  return 'text';
}

// Every editable field of a page, in order, grouped by section.
function listFields(obj, prefix = '') {
  const out = [];
  for (const [key, value] of Object.entries(obj)) {
    if (SKIP.has(key)) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    const isWordList = Array.isArray(value) && value.every((x) => typeof x === 'string');
    if (typeof value === 'string' || typeof value === 'boolean' || isWordList) {
      out.push({ path, key, type: fieldType(key, value) });
    } else if (value && typeof value === 'object') {
      out.push(...listFields(value, path));
    }
  }
  return out;
}

function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function PagesView() {
  const [pageKey, setPageKey] = useState(EDITABLE_PAGES[1].key);
  const [saved, setSaved] = useState({}); // page -> overrides in the database
  const [drafts, setDrafts] = useState({}); // page -> unsaved overrides
  const [gallery, setGallery] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [custom, setCustom] = useState(null); // id of a new page being edited, or 'new'
  const [customList, setCustomList] = useState([]);

  const refreshCustom = useCallback(async () => {
    try {
      setCustomList(await adminListCustomPages());
    } catch {
      setCustomList([]);
    }
  }, []);

  const page = EDITABLE_PAGES.find((p) => p.key === pageKey);
  const defaults = DEFAULTS[pageKey];
  const fields = useMemo(() => listFields(defaults), [defaults]);
  const draft = drafts[pageKey] || saved[pageKey] || {};
  const dirty = !same(draft, saved[pageKey] || {});
  const setDraft = (next) => setDrafts((all) => ({ ...all, [pageKey]: next }));
  const clearDraft = (key) =>
    setDrafts((all) => {
      const rest = { ...all };
      delete rest[key];
      return rest;
    });

  const load = useCallback(async () => {
    try {
      const rows = await adminListPageContent();
      setSaved(Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, r.overrides || {}])));
    } catch (e) {
      setError(
        /page_content/.test(e.message)
          ? 'The page text table is not set up in the database yet.'
          : e.message
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await load();
      await refreshCustom();
      try {
        const rows = await adminListGalleryPhotos();
        setGallery(rows.filter((r) => r.image_url));
      } catch {
        // No gallery photos to pick from; uploading still works.
      }
    })();
  }, [load, refreshCustom]);

  const valueOf = (path) => (path in draft ? draft[path] : getAt(defaults, path));

  const setValue = (path, value) => {
    setNotice('');
    const next = { ...draft };
    if (same(value, getAt(defaults, path))) delete next[path];
    else next[path] = value;
    setDraft(next);
  };

  const openCustom = (id) => {
    if (!custom && dirty && !window.confirm('You have changes on this page that are not saved. Leave without saving?')) return;
    clearDraft(pageKey);
    setCustom(id);
  };

  const choosePage = (key) => {
    if (key === pageKey && !custom) return;
    if (dirty && !window.confirm('You have changes on this page that are not saved. Leave without saving?')) return;
    clearDraft(pageKey);
    setNotice('');
    setCustom(null);
    setPageKey(key);
  };

  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await savePageOverrides(pageKey, draft);
      setSaved((s) => ({ ...s, [pageKey]: { ...draft } }));
      clearDraft(pageKey);
      setNotice('Saved. The change is live on the site now.');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  // Group fields under their section heading.
  const groups = [];
  fields.forEach((f) => {
    const top = pageKey === 'home_sections' ? 'sections' : f.path.split('.')[0];
    let g = groups[groups.length - 1];
    if (!g || g.top !== top) {
      g = {
        top,
        title: pageKey === 'home_sections' ? 'Show on the home page' : SECTION_LABELS[top] || humanize(top),
        fields: [],
      };
      groups.push(g);
    }
    g.fields.push(f);
  });

  return (
    <>
      <div className="admin-head">
        <h2>Pages</h2>
        {!custom && (
          <a className="btn btn-ghost btn-sm" href={page.path} target="_blank" rel="noreferrer">
            View this page <span className="arrow">→</span>
          </a>
        )}
      </div>
      {error && <div className="admin-error">{error}</div>}
      {loading && <p>Loading…</p>}
      {!loading && (
        <div className="pages-editor">
          <nav className="pages-list" aria-label="Pages">
            {EDITABLE_PAGES.map((p) => {
              const count = Object.keys(saved[p.key] || {}).length;
              return (
                <button
                  key={p.key}
                  className={`pages-list-item ${p.key === pageKey ? 'active' : ''}`}
                  onClick={() => choosePage(p.key)}
                >
                  {p.label}
                  {count > 0 && <span className="pages-count">{count} changed</span>}
                </button>
              );
            })}
            <span className="pages-list-heading">New pages</span>
            {customList.map((cp) => (
              <button
                key={cp.id}
                className={`pages-list-item ${custom === cp.id ? 'active' : ''}`}
                onClick={() => openCustom(cp.id)}
              >
                {cp.title}
                {!cp.published && <span className="pages-count">Hidden</span>}
              </button>
            ))}
            <button className={`pages-list-item pages-new ${custom === 'new' ? 'active' : ''}`} onClick={() => openCustom('new')}>
              + New page
            </button>
          </nav>

          {custom ? (
            <CustomPageEditor
              key={custom}
              id={custom}
              gallery={gallery}
              onSaved={(id) => { setCustom(id); refreshCustom(); }}
              onDeleted={() => { setCustom(null); refreshCustom(); }}
            />
          ) : (
          <div className="pages-form">
            <p className="pages-intro">
              Change the words below and press Save. Anything you leave alone keeps the site's original
              wording, and “Reset” puts a field back.
            </p>
            {groups.map((g) => (
              <fieldset key={g.top} className="pages-group">
                <legend>{g.title}</legend>
                {g.fields.map((f) => (
                  <Field
                    key={f.path}
                    field={f}
                    label={fieldLabel(f.path, pageKey)}
                    value={valueOf(f.path)}
                    changed={f.path in draft}
                    onChange={(v) => setValue(f.path, v)}
                    onReset={() => setValue(f.path, getAt(defaults, f.path))}
                    headlineWords={f.type === 'gold' ? valueOf(f.path.replace(/goldWord$/, 'headlineWords')) : null}
                    gallery={gallery}
                    onError={setError}
                  />
                ))}
              </fieldset>
            ))}

            <div className="pages-foot">
              <button className="btn btn-primary" onClick={save} disabled={busy || !dirty}>
                {busy ? 'Saving…' : 'Save'} <span className="arrow">→</span>
              </button>
              {dirty && (
                <button className="btn btn-ghost btn-sm" onClick={() => clearDraft(pageKey)}>
                  Undo unsaved changes
                </button>
              )}
              {notice && <span className="pages-notice">{notice}</span>}
            </div>
          </div>
          )}
        </div>
      )}
    </>
  );
}

export function Field({ field, label, value, changed, onChange, onReset, headlineWords, gallery, onError }) {
  const id = `pf-${field.path.replace(/\./g, '-')}`;
  const head = (
    <div className="pages-field-head">
      <label htmlFor={id}>{label}</label>
      {changed && (
        <button type="button" className="pages-reset" onClick={onReset}>
          Reset
        </button>
      )}
    </div>
  );

  if (field.type === 'switch') {
    return (
      <label className="pages-switch">
        <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
        <span>{label}</span>
        {changed && (
          <button type="button" className="pages-reset" onClick={onReset}>
            Reset
          </button>
        )}
      </label>
    );
  }

  if (field.type === 'gold') {
    const words = (headlineWords || []).filter(Boolean);
    return (
      <div className={`field pages-field ${changed ? 'changed' : ''}`}>
        {head}
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
          {!words.includes(value) && <option value={value}>{value || '(none)'}</option>}
          {[...new Set(words)].map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (field.type === 'words') {
    return (
      <div className={`field pages-field ${changed ? 'changed' : ''}`}>
        {head}
        <input
          id={id}
          value={value.join(' ')}
          onChange={(e) => onChange(e.target.value.split(' '))}
          onBlur={(e) => onChange(e.target.value.trim().split(/\s+/).filter(Boolean))}
        />
      </div>
    );
  }

  if (field.type === 'list') {
    const items = value;
    const setItem = (i, v) => onChange(items.map((x, j) => (j === i ? v : x)));
    return (
      <div className={`field pages-field ${changed ? 'changed' : ''}`}>
        {head}
        {items.map((item, i) => (
          <div key={i} className="pages-list-row">
            <textarea
              id={i === 0 ? id : undefined}
              aria-label={`${label} ${i + 1}`}
              value={item}
              rows={item.length > 120 ? 4 : 2}
              onChange={(e) => setItem(i, e.target.value)}
            />
            <button
              type="button"
              className="pages-reset"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
              aria-label={`Remove ${label.toLowerCase()} ${i + 1}`}
            >
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange([...items, ''])}>
          Add one
        </button>
      </div>
    );
  }

  if (field.type === 'photo') {
    return (
      <div className={`field pages-field ${changed ? 'changed' : ''}`}>
        {head}
        {value ? <img className="pages-photo-current" src={value} alt="" /> : <span className="hint">No photo yet.</span>}
        {gallery.length > 0 && (
          <details className="admin-disclosure">
            <summary>Choose from the gallery</summary>
            <div className="pages-photo-grid">
              {gallery.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={value === g.image_url ? 'active' : ''}
                  onClick={() => onChange(g.image_url)}
                  title={g.caption || ''}
                >
                  <img src={g.image_url} alt={g.caption || ''} loading="lazy" />
                </button>
              ))}
            </div>
          </details>
        )}
        <PhotoDropzone value={null} onChange={(url) => url && onChange(url)} onError={onError} />
      </div>
    );
  }

  return (
    <div className={`field pages-field ${changed ? 'changed' : ''}`}>
      {head}
      {field.type === 'long' ? (
        <textarea id={id} value={value} rows={4} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}
