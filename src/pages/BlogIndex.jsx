import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo.jsx';
import { blogPage, featuredPost, blogPosts } from '../data/blog.js';

export function BlogIndex() {
  return (
    <div className="page">
      <Seo path="/blog" />
      <section className="page-hero">
        <div className="wrap">
          <h1>{blogPage.hero.heading}</h1>
        </div>
      </section>

      <section className="sec sec-tight">
        <div className="wrap posts">
          {[featuredPost, ...blogPosts].map((p) => (
            <article key={p.id} className="post">
              {p.cover && (
                <Link className="post-cover" to={`/blog/${p.id}`} tabIndex={-1} aria-hidden="true">
                  <img src={p.cover} alt="" />
                </Link>
              )}
              <div>
                <h2><Link to={`/blog/${p.id}`}>{p.title}</Link></h2>
                <p>{p.dek}</p>
                <p className="way-when">{p.author}, {p.church}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
