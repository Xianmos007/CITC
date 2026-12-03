import { Link } from 'react-router-dom';
import flameUrl from '../assets/flame.png';
import { Seo } from '../components/Seo.jsx';
import { HeroScene } from '../components/HeroScene.jsx';
import { links } from '../data/links.js';

/* =====================================================================
   /links — the page behind the "link in bio" on Church in the City's
   social accounts. Stands alone (no site menu or footer): the name,
   a line of scripture, two choices, and Titusville at sunrise below.
   ===================================================================== */

export function LinksPage() {
  return (
    <main className="links-page">
      <Seo path="/links" />
      <div className="links-inner">
        <Link className="links-brand" to="/" aria-label="Church in the City, home">
          <img src={flameUrl} alt="" />
          <span className="logo-text">Church in the City</span>
          <span className="logo-sub">{links.place}</span>
        </Link>

        <h1 className="links-title">
          {links.titleStart} <em>{links.titleGold}</em> {links.titleEnd}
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
              <span className="links-item-arrow" aria-hidden="true">→</span>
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
