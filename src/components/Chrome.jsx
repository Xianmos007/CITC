import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { site } from '../data/site.js';
import { teamEmail } from '../lib/mailto.js';
import logoUrl from '../assets/logo.png';
import logoWhiteUrl from '../assets/logo-white.png';
import flameUrl from '../assets/flame.png';

// The menu and footer switch to Spanish on the Spanish yard help page.
function useSpanish() {
  const { pathname, search } = useLocation();
  return pathname.replace(/\/$/, '') === '/help' && new URLSearchParams(search).get('lang') === 'es';
}
const labelOf = (item, es) => (es && item.labelEs) || item.label;
const linkTo = (item, es) => (es && item.to === '/help' ? '/help?lang=es' : item.to);

/* ============ SiteNav: the logo and the menu, floating apart ============ */

// `dark`: the glass is over a dark block, so it turns dark too.
// `slim`: scrolling down shrinks the logo to the flame; scrolling up
// brings it back.
function useFloating(logoRef, pathname) {
  const [state, setState] = useState({ dark: false, slim: false });
  useEffect(() => {
    let last = window.scrollY;
    let slim = false;
    let frame = 0;
    const update = () => {
      frame = 0;
      const logo = logoRef.current?.getBoundingClientRect();
      if (!logo) return;
      const y = logo.top + logo.height / 2;
      const dark = [...document.querySelectorAll('.vision, .site-footer')].some((el) => {
        const r = el.getBoundingClientRect();
        return r.height > 0 && r.top <= y && r.bottom >= y;
      });
      const now = window.scrollY;
      if (now < 140) slim = false;
      else if (now > last + 6) slim = true;
      else if (now < last - 6) slim = false;
      last = now;
      setState((s) => (s.dark === dark && s.slim === slim ? s : { dark, slim }));
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
    queue();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, [logoRef, pathname]);
  return state;
}

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const es = useSpanish();
  const headRef = useRef(null);
  const logoRef = useRef(null);
  const buttonRef = useRef(null);
  const { dark, slim } = useFloating(logoRef, pathname);

  // Navigating always closes the panel, so the next page isn't hidden behind it.
  // Adjusting state during render (not in an effect) when the path changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointer = (e) => {
      if (!headRef.current?.contains(e.target)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <header className={`site-head ${dark ? 'dark' : ''} ${slim ? 'slim' : ''}`} ref={headRef}>
      <div className="head-bar">
        <Link className="head-logo" to="/" aria-label="Church in the City, home" ref={logoRef}>
          <img className="on-light" src={logoUrl} alt="" width="640" height="352" />
          <img className="on-dark" src={logoWhiteUrl} alt="" width="640" height="352" />
          <img className="flame" src={flameUrl} alt="" />
        </Link>
        <button
          type="button"
          className="head-menu"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((o) => !o)}
          ref={buttonRef}
        >
          {es ? 'Menú' : 'Menu'} <i aria-hidden="true" />
        </button>
        <nav id="site-menu" className={`head-nav ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
          {site.navLinks.map((item) => (
            <NavLink key={item.to} to={linkTo(item, es)}>{labelOf(item, es)}</NavLink>
          ))}
          <NavLink to="/volunteer" className="btn btn-primary">{labelOf(site.helpButton, es)}</NavLink>
        </nav>
      </div>
    </header>
  );
}

/* ============ Footer ============ */
export function Footer() {
  const es = useSpanish();
  return (
    <footer className="site-footer">
      <div className="wrap">
        <img src={logoWhiteUrl} alt="Church in the City" width="640" height="352" />
        <div className="footer-links">
          <Link to="/volunteer">{labelOf(site.helpButton, es)}</Link>
          {site.navLinks.map((item) => (
            <Link key={item.to} to={linkTo(item, es)}>{labelOf(item, es)}</Link>
          ))}
        </div>
        <div><a href={`mailto:${teamEmail}`}>{teamEmail}</a></div>
        <p className="footer-place">{site.footer.place}</p>
      </div>
    </footer>
  );
}
