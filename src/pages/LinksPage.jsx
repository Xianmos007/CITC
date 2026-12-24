import { Link } from 'react-router-dom';
import logoUrl from '../assets/logo.png';
import { Seo } from '../components/Seo.jsx';
import { HeroScene } from '../components/HeroScene.jsx';
import { links } from '../data/links.js';

/* =====================================================================
   /links — the page behind the "link in bio" on Church in the City's
   social accounts. Stands alone (no site menu or footer): the logo,
   a line of scripture, two choices, and Titusville at sunrise below.
   ===================================================================== */

export function LinksPage() {
  return (
    <main className="links-page public">
      <Seo path="/links" />
      <div className="links-inner">
        <Link className="links-brand" to="/" aria-label="Church in the City, home">
          <img src={logoUrl} alt="" width="640" height="352" />
        </Link>

        <h1 className="links-title">
          {links.title}
        </h1>
        <p className="links-sub">{links.sub}</p>

        <nav className="links-list" aria-label="Where to go">
          {links.items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`links-item ${item.primary ? 'is-primary' : ''}`}
            >
              <span className="links-item-text">
                <span className="links-item-label">{item.label}</span>
                <span className="links-item-note">{item.note}</span>
              </span>
            </Link>
          ))}
        </nav>

        <Link className="links-home" to="/">
          thechurchinthecity.org
        </Link>
      </div>
      <HeroScene />
    </main>
  );
}
