import { useRef } from 'react';
import { PhotoCollage, PhotoBand } from '../components/PhotoCollage.jsx';
import { Scripture } from '../components/Scripture.jsx';
import { TeamEmail } from '../components/TeamEmail.jsx';
import { pagePhotos, whoBand } from '../data/pagePhotos.js';
import { useReveal } from '../hooks/useReveal.js';
import { who } from '../data/who.js';
import { Seo } from '../components/Seo.jsx';

export function WhoPage() {
  const { hero, story, verse, joinLine } = who;
  const rootRef = useRef(null);
  useReveal(rootRef);

  return (
    <div className="page" ref={rootRef}>
      <Seo path="/who" />
      <section className="page-hero has-photos">
        <div className="container wrap">
          <div>
            <h1>{hero.heading}</h1>
            <p className="sub">{hero.sub}</p>
          </div>
          <PhotoCollage photos={pagePhotos.who} />
        </div>
      </section>

      <section className="sec sec-tight">
        <div className="wrap letter">
          {story.paragraphs.filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
        </div>
      </section>

      <PhotoBand photo={whoBand} />

      <section className="sec">
        <div className="wrap letter">
          <blockquote className="reveal"><Scripture text={verse.quote} /></blockquote>
          <p className="ref">{verse.quoteAttribution}</p>
          {verse.paragraphs.filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
          <p>{joinLine} <TeamEmail subject="Our church and Church in the City" /></p>
        </div>
      </section>
    </div>
  );
}
