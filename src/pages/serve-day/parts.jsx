import { useState } from 'react';
import { TOOLS } from './logic.js';

// Small pieces used on more than one Serve Day screen.

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** A text box that saves when you leave it (or press Enter), not on every key. */
export function Field({ label, value, onSave, type = 'text', area = false, ...rest }) {
  const [text, setText] = useState(value ?? '');
  const [seen, setSeen] = useState(value);
  if (value !== seen) { setSeen(value); setText(value ?? ''); } // changed elsewhere
  const done = () => { const v = area ? text : text.trim(); if (v !== (value ?? '')) onSave(v); };
  const Tag = area ? 'textarea' : 'input';
  return (
    <label className="sd-f">
      {label}
      <Tag
        {...(area ? {} : { type })}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={done}
        onKeyDown={area ? undefined : (e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        {...rest}
      />
    </label>
  );
}

export function TeamOptions({ teams, empty = 'Not placed' }) {
  return (
    <>
      <option value="">{empty}</option>
      {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
    </>
  );
}

export function ToolChips({ h }) {
  const have = TOOLS.filter(([t]) => h.tools[t]);
  if (!have.length && !h.answers) return <span className="sd-chip sd-no">Tools and sizes not loaded yet</span>;
  if (!have.length) return <span className="sd-mute sd-sm">No tools listed</span>;
  return have.map(([t, n]) => <span key={t} className="sd-chip">{n}{h.tools[t] > 1 ? ` × ${h.tools[t]}` : ''}</span>);
}

/** Minus, a number, plus. */
export function Step({ name, n, onStep }) {
  const what = name.toLowerCase();
  return (
    <span className="sd-step">
      <button type="button" aria-label={`One less ${what}`} onClick={() => onStep(-1)}>−</button>
      <span>{n}</span>
      <button type="button" aria-label={`One more ${what}`} onClick={() => onStep(1)}>+</button>
    </span>
  );
}

/** "Add a tool" menu listing the ones not already there. */
export function AddTool({ have, onAdd, label = 'Need another tool?' }) {
  return (
    <label className="sd-f" style={{ marginTop: 14, maxWidth: 280 }}>
      {label}
      <select value="" onChange={(e) => e.target.value && onAdd(e.target.value)}>
        <option value="">Add a tool</option>
        {TOOLS.filter(([t]) => !have[t]).map(([t, n]) => <option key={t} value={t}>{n}</option>)}
      </select>
    </label>
  );
}

export function Toast({ toast, onUndo }) {
  return (
    <div role="status" aria-live="polite">
      {toast && (
        <div className="sd-toast">
          <span>{cap(toast.text)}</span>
          {toast.undo && <button type="button" onClick={onUndo}>Undo</button>}
        </div>
      )}
    </div>
  );
}
