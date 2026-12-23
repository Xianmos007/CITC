import { useCallback, useEffect, useRef, useState } from 'react';
import { tidy } from './logic.js';
import { applyChanges, diff, invert } from './changes.js';

// =====================================================================
// The plan, in memory, with saving and Undo.
//
//   change(message, fn)  fn edits a copy of the plan; the difference is
//                        saved in the background, in order.
//
// If a save fails the plan is read again from the database, so the
// screen never shows something that wasn't kept.
// =====================================================================
export function useServeDay(backend) {
  const [S, setS] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const now = useRef(null); // latest plan, readable outside render
  const past = useRef([]);
  const queue = useRef(Promise.resolve());
  const waiting = useRef(0);
  const timer = useRef(0);

  const show = useCallback((next) => { now.current = next; setS(next); }, []);

  const say = useCallback((text, undo = false) => {
    clearTimeout(timer.current);
    setToast(text ? { text, undo } : null);
    timer.current = setTimeout(() => setToast(null), 7000);
  }, []);

  const reload = useCallback(async () => {
    const at = now.current;
    const next = await backend.load();
    // Someone may have edited here while the read was on its way.
    if (waiting.current === 0 && now.current === at) show(next);
  }, [backend, show]);

  useEffect(() => {
    let live = true;
    backend.load().then((next) => { if (live) show(next); }, (e) => { if (live) setError(e.message || 'The plan didn’t load.'); });
    return () => { live = false; clearTimeout(timer.current); };
  }, [backend, show]);

  // Pick up what other admins and team leaders did.
  useEffect(() => {
    const fresh = () => {
      if (document.visibilityState !== 'visible' || waiting.current || !now.current) return;
      const el = document.activeElement;
      if (el && /^(INPUT|TEXTAREA)$/.test(el.tagName) && !/^(checkbox|file)$/.test(el.type)) return; // don't disturb typing
      reload().catch(() => {});
    };
    const every = setInterval(fresh, 60000);
    window.addEventListener('focus', fresh);
    return () => { clearInterval(every); window.removeEventListener('focus', fresh); };
  }, [reload]);

  const save = useCallback((changes) => {
    waiting.current += 1;
    setSaving(true);
    queue.current = queue.current.then(async () => {
      try {
        await backend.save(changes);
      } catch (e) {
        console.error('[CITC] Serve Day save failed', e);
        waiting.current -= 1;
        past.current = [];
        try { const next = await backend.load(); show(next); } catch { /* still offline: keep what's on screen */ }
        say('That didn’t save. Check your connection and try it again.');
        if (!waiting.current) setSaving(false);
        return;
      }
      waiting.current -= 1;
      if (!waiting.current) setSaving(false);
    });
    return queue.current;
  }, [backend, say, show]);

  const change = useCallback((message, fn, { undo = true } = {}) => {
    const before = now.current;
    const after = structuredClone(before);
    fn(after);
    tidy(after);
    const changes = diff(before, after);
    if (!changes.length) { if (message) say(message); return; }
    if (undo) { past.current.push(changes); if (past.current.length > 40) past.current.shift(); } else past.current = [];
    show(after);
    save(changes);
    if (message) say(message, undo);
  }, [save, say, show]);

  const undo = useCallback(() => {
    const last = past.current.pop();
    if (!last) return;
    const back = invert(last);
    show(applyChanges(structuredClone(now.current), back));
    save(back);
    setToast(null);
  }, [save, show]);

  return { S, error, saving, toast, say, change, undo, reload, latest: () => now.current };
}
