import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Seo } from '../components/Seo.jsx';
import { helpCopy, helpTypes, heardFromOptions } from '../data/help.js';
import { submitHelpRequest } from '../lib/helpRequests.js';
import { teamEmail } from '../lib/mailto.js';

// /help — a neighbor puts their name on the yard help list.
// The yard help cards' QR code points here. ?lang=es opens in Spanish.
// Nothing here promises help: the copy says so above the form.

const MIN_MS = 3000; // a person takes longer than this to fill the form

export function HelpPage() {
  const [params, setParams] = useSearchParams();
  const lang = params.get('lang') === 'es' ? 'es' : 'en';
  const t = helpCopy[lang];

  const [form, setForm] = useState({
    name: '', phone: '', email: '', address: '', helpTypes: [],
    details: '', bestTime: '', heardFrom: '', website: '',
  });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState('form'); // form | sending | done | error
  const startedAt = useRef(0);
  const doneRef = useRef(null);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    return () => { document.documentElement.lang = 'en'; };
  }, [lang]);

  useEffect(() => {
    if (state === 'done') doneRef.current?.focus();
  }, [state]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggleType = (key) =>
    setForm((f) => ({
      ...f,
      helpTypes: f.helpTypes.includes(key)
        ? f.helpTypes.filter((k) => k !== key)
        : [...f.helpTypes, key],
    }));

  const switchLang = () => {
    const next = new URLSearchParams(params);
    if (lang === 'es') next.delete('lang');
    else next.set('lang', 'es');
    setParams(next, { replace: true });
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = t.needName;
    if (!form.address.trim()) errs.address = t.needAddress;
    if (!form.phone.trim() && !form.email.trim()) errs.contact = t.needContact;
    setErrors(errs);
    if (Object.keys(errs).length) return;

    // Quietly drop bots: a filled hidden field, or a form sent too fast.
    if (form.website || Date.now() - startedAt.current < MIN_MS) {
      setState('done');
      return;
    }

    setState('sending');
    try {
      await submitHelpRequest({ ...form, language: lang });
      setState('done');
    } catch (err) {
      console.warn('[CITC] Help request failed:', err);
      setState('error');
    }
  }

  return (
    <div className="page help-page" lang={lang}>
      <Seo path="/help" />
      <section className="page-hero">
        <div className="container">
          <div className="help-lang">
            <button type="button" className="text-link" onClick={switchLang} lang={lang === 'es' ? 'en' : 'es'}>
              {t.switchLabel}
            </button>
          </div>
          <span className="label">{t.label}</span>
          <h1>
            {t.titleStart} <em>{t.titleGold}</em>{t.titleEnd}
          </h1>
          <p className="sub">{t.sub}</p>
        </div>
      </section>

      <section className="section help-body">
        <div className="container help-grid">
          <div className="help-note">
            <h2>{t.noteHeading}</h2>
            <p>{t.note}</p>
          </div>
          <div className="help-how">
            <h2>{t.stepsHeading}</h2>
            <ol className="help-steps">
              {t.steps.map((s, i) => (
                <li key={i}>
                  <span className="help-step-num">{i + 1}</span>
                  <div>
                    <strong>{s.title}</strong>
                    <p>{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="help-form-card">
            {state === 'done' ? (
              <div className="help-done" ref={doneRef} tabIndex={-1}>
                <h2>{t.doneHeading}</h2>
                <p>{t.doneBody}</p>
                <p className="help-fine">
                  {t.doneContact} <a href={`mailto:${teamEmail}`}>{teamEmail}</a>.
                </p>
              </div>
            ) : (
              <form className="signup-form" onSubmit={handleSubmit} noValidate>
                <h2>{t.formHeading}</h2>

                <div className={`field${errors.name ? ' error' : ''}`}>
                  <label htmlFor="help-name">{t.name}</label>
                  <input id="help-name" type="text" value={form.name} onChange={set('name')}
                    autoComplete="name" placeholder={t.namePlaceholder} maxLength={120} required />
                  {errors.name && <span className="hint">{errors.name}</span>}
                </div>

                <div className="form-row">
                  <div className={`field${errors.contact ? ' error' : ''}`}>
                    <label htmlFor="help-phone">{t.phone}</label>
                    <input id="help-phone" type="tel" value={form.phone} onChange={set('phone')}
                      autoComplete="tel" placeholder={t.phonePlaceholder} maxLength={40} />
                  </div>
                  <div className={`field${errors.contact ? ' error' : ''}`}>
                    <label htmlFor="help-email">{t.email}</label>
                    <input id="help-email" type="email" value={form.email} onChange={set('email')}
                      autoComplete="email" placeholder={t.emailPlaceholder} maxLength={160} />
                  </div>
                </div>
                <p className={`help-hint${errors.contact ? ' error' : ''}`}>
                  {errors.contact || t.contactHint}
                </p>

                <div className={`field${errors.address ? ' error' : ''}`}>
                  <label htmlFor="help-address">{t.address}</label>
                  <input id="help-address" type="text" value={form.address} onChange={set('address')}
                    autoComplete="street-address" placeholder={t.addressPlaceholder} maxLength={240} required />
                  <span className="hint">{errors.address || t.addressHint}</span>
                </div>

                <fieldset className="help-types">
                  <legend>{t.types}</legend>
                  {helpTypes.map((h) => (
                    <label key={h.key} className="help-check">
                      <input type="checkbox" checked={form.helpTypes.includes(h.key)}
                        onChange={() => toggleType(h.key)} />
                      <span>{h[lang]}</span>
                    </label>
                  ))}
                </fieldset>

                <div className="field">
                  <label htmlFor="help-details">{t.details}</label>
                  <textarea id="help-details" value={form.details} onChange={set('details')}
                    placeholder={t.detailsPlaceholder} maxLength={2000} />
                </div>

                <div className="form-row">
                  <div className="field">
                    <label htmlFor="help-best">{t.bestTime}</label>
                    <input id="help-best" type="text" value={form.bestTime} onChange={set('bestTime')}
                      placeholder={t.bestTimePlaceholder} maxLength={160} />
                  </div>
                  <div className="field">
                    <label htmlFor="help-heard">{t.heardFrom}</label>
                    <select id="help-heard" value={form.heardFrom} onChange={set('heardFrom')}>
                      {heardFromOptions.map((o) => (
                        <option key={o.key} value={o.key}>{o[lang]}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Hidden from people; bots tend to fill it in. */}
                <div className="help-hp" aria-hidden="true">
                  <label htmlFor="help-website">Website</label>
                  <input id="help-website" type="text" tabIndex={-1} autoComplete="off"
                    value={form.website} onChange={set('website')} />
                </div>

                {state === 'error' && (
                  <p className="help-hint error" role="alert">
                    {t.error} <a href={`mailto:${teamEmail}`}>{teamEmail}</a>.
                  </p>
                )}

                <p className="help-fine">{t.privacy}</p>

                <div>
                  <button type="submit" className="btn btn-primary" disabled={state === 'sending'}>
                    {state === 'sending' ? t.sending : t.submit}
                    {state !== 'sending' && <span className="arrow">→</span>}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
