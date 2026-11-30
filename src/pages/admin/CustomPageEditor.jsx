import { useEffect, useState } from 'react';
import { adminListCustomPages, saveCustomPage, deleteCustomPage } from '../../lib/admin.js';
import { pageTemplates, RESERVED_SLUGS } from '../../data/pageTemplates.js';
import { Field } from './PagesView.jsx';

// =====================================================================
// New pages: pick a template, name the page, set its address, add it to
// the menu, and fill in its words and photos.
// =====================================================================

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

function slugProblem(slug) {
  if (!slug) return 'Give the page an address.';
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return 'Use lowercase letters, numbers and dashes only.';
  if (RESERVED_SLUGS.includes(slug)) return 'That address belongs to an existing page.';
  return '';
}

const plain = (path, type = 'text') => ({ path, key: path, type });

export function CustomPageEditor({ id, gallery, onSaved, onDeleted }) {
  const isNew = id === 'new';
  const [page, setPage] = useState(null);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (isNew) return undefined;
    let active = true;
    (async () => {
      try {
        const rows = await adminListCustomPages();
        if (active) setPage(rows.find((r) => r.id === id) || null);
      } catch (e) {
        if (active) setError(e.message);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, isNew]);

  const start = (template) =>
    setPage({
      id: null,
      title: '',
      slug: '',
      template,
      content: structuredClone(pageTemplates[template].starter),
      in_menu: false,
      menu_label: '',
      published: false,
    });

  // Step 1 for a new page: choose a template.
  if (isNew && !page) {
    return (
      <div className="pages-form">
        <p className="pages-intro">Choose a template for the new page. You can change every word after.</p>
        <div className="pages-templates">
          {Object.entries(pageTemplates).map(([key, t]) => (
            <button key={key} type="button" className="pages-template" onClick={() => start(key)}>
              <span className={`pages-template-sketch ${key}`} aria-hidden="true">
                <i /><i /><i /><i />
              </span>
              <strong>{t.label}</strong>
              <span>{t.description}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (!page) return <div className="pages-form">{error ? <div className="admin-error">{error}</div> : <p>Loading…</p>}</div>;

  const c = page.content;
  const set = (k, v) => {
    setNotice('');
    setPage((p) => ({ ...p, [k]: v }));
  };
  const setContent = (path, v) => {
    setNotice('');
    setPage((p) => {
      const content = structuredClone(p.content);
      const keys = path.split('.');
      const last = keys.pop();
      const parent = keys.reduce((o, k) => (o[k] ??= /^\d+$/.test(k) ? [] : {}), content);
      parent[last] = v;
      return { ...p, content };
    });
  };
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), c) ?? '';

  const field = (path, label, type = 'text') => (
    <Field
      key={path}
      field={plain(path, type)}
      label={label}
      value={type === 'list' ? get(path) || [] : get(path)}
      changed={false}
      onChange={(v) => setContent(path, v)}
      onReset={() => {}}
      gallery={gallery}
      onError={setError}
    />
  );

  const blocks = c.blocks || [];
  const moveBlock = (i, d) => {
    const next = [...blocks];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setContent('blocks', next);
  };

  const problem = !page.title.trim() ? 'Give the page a name.' : slugProblem(page.slug);

  const save = async () => {
    if (problem) return setError(problem);
    setBusy(true);
    setError('');
    try {
      const newId = await saveCustomPage({ ...page, title: page.title.trim() });
      setNotice(
        page.published
          ? 'Saved. The page is live. Visitors who already have the site open see it after a refresh.'
          : 'Saved. The page is hidden until you tick "Show on the site".'
      );
      if (!page.id) {
        setPage((p) => ({ ...p, id: newId }));
        onSaved(newId);
      } else onSaved(page.id);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete the page "${page.title}"? This can't be undone.`)) return;
    setBusy(true);
    try {
      await deleteCustomPage(page.id);
      onDeleted();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="pages-form">
      <p className="pages-intro">{pageTemplates[page.template].label}: {pageTemplates[page.template].description}</p>

      <fieldset className="pages-group">
        <legend>Page settings</legend>
        <div className="field pages-field">
          <label htmlFor="cp-title">Page name</label>
          <input
            id="cp-title"
            value={page.title}
            onChange={(e) => {
              set('title', e.target.value);
              if (!slugTouched) set('slug', slugify(e.target.value));
            }}
          />
        </div>
        <div className="field pages-field">
          <label htmlFor="cp-slug">Address</label>
          <div className="pages-slug">
            <span>thechurchinthecity.org/</span>
            <input
              id="cp-slug"
              value={page.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set('slug', slugify(e.target.value));
              }}
            />
          </div>
          {page.slug && slugProblem(page.slug) && <span className="hint">{slugProblem(page.slug)}</span>}
        </div>
        <label className="pages-switch">
          <input type="checkbox" checked={page.published} onChange={(e) => set('published', e.target.checked)} />
          <span>Show on the site</span>
        </label>
        <label className="pages-switch">
          <input type="checkbox" checked={page.in_menu} onChange={(e) => set('in_menu', e.target.checked)} />
          <span>Add to the menu</span>
        </label>
        {page.in_menu && (
          <div className="field pages-field">
            <label htmlFor="cp-menu">Menu label (leave empty to use the page name)</label>
            <input id="cp-menu" maxLength={40} value={page.menu_label || ''} onChange={(e) => set('menu_label', e.target.value)} />
          </div>
        )}
      </fieldset>

      <fieldset className="pages-group">
        <legend>Top of page</legend>
        {field('label', 'Small label')}
        {field('headingLine1', 'Heading, first part')}
        {field('headingEm', 'Heading, highlighted words')}
        {field('headingLine2', 'Heading, last part')}
        {field('sub', 'Intro text', 'long')}
      </fieldset>

      {page.template === 'simple' && (
        <>
          <fieldset className="pages-group">
            <legend>Wide photo</legend>
            {field('photo.src', 'Photo', 'photo')}
            {field('photo.alt', 'Photo description (read aloud by screen readers)')}
            {field('photo.caption', 'Caption')}
          </fieldset>
          <fieldset className="pages-group">
            <legend>Text</legend>
            {field('paragraphs', 'Paragraphs', 'list')}
          </fieldset>
        </>
      )}

      {page.template === 'sections' && (
        <>
          {blocks.map((b, i) => (
            <fieldset key={i} className="pages-group">
              <legend>Block {i + 1}</legend>
              {field(`blocks.${i}.eyebrow`, 'Small label')}
              {field(`blocks.${i}.heading`, 'Heading')}
              {field(`blocks.${i}.text`, 'Text (leave a blank line between paragraphs)', 'long')}
              {field(`blocks.${i}.photo.src`, 'Photo (optional)', 'photo')}
              {field(`blocks.${i}.photo.alt`, 'Photo description')}
              <div className="pages-block-actions">
                {i > 0 && <button type="button" className="pages-reset" onClick={() => moveBlock(i, -1)}>Move up</button>}
                {i < blocks.length - 1 && <button type="button" className="pages-reset" onClick={() => moveBlock(i, 1)}>Move down</button>}
                <button type="button" className="pages-reset" onClick={() => setContent('blocks', blocks.filter((_, j) => j !== i))}>Remove block</button>
              </div>
            </fieldset>
          ))}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setContent('blocks', [...blocks, { eyebrow: '', heading: '', text: '', photo: { src: '', alt: '' } }])}
          >
            Add a block
          </button>
        </>
      )}

      <fieldset className="pages-group">
        <legend>Invitation at the bottom (leave the heading empty to hide it)</legend>
        {field('cta.heading', 'Heading')}
        {field('cta.body', 'Text')}
        {field('cta.buttonLabel', 'Button words')}
        {field('cta.buttonLink', 'Button goes to (a page like /volunteer, or a full https address)')}
      </fieldset>

      {error && <div className="admin-error">{error}</div>}
      <div className="pages-foot">
        <button className="btn btn-primary" onClick={save} disabled={busy}>
          {busy ? 'Saving…' : 'Save'} <span className="arrow">→</span>
        </button>
        {page.id && page.published && (
          <a className="btn btn-ghost btn-sm" href={`/${page.slug}`} target="_blank" rel="noreferrer">
            View page
          </a>
        )}
        {page.id && (
          <button className="btn btn-ghost btn-sm" onClick={remove} disabled={busy}>
            Delete page
          </button>
        )}
        {notice && <span className="pages-notice">{notice}</span>}
      </div>
    </div>
  );
}
