import { volunteerPage } from '../../data/opportunities.js';
import { BrowseTab } from './BrowseTab.jsx';
import { Seo } from '../../components/Seo.jsx';
import { PhotoCollage } from '../../components/PhotoCollage.jsx';
import { pagePhotos } from '../../data/pagePhotos.js';

export function VolunteerPage({ opportunities = [], loading = false, offline = false }) {
  const { hero } = volunteerPage;
  return (
    <div className="page">
      <Seo path="/volunteer" />
      <section className="page-hero has-photos deck-hero">
        <div className="container wrap">
          <div>
            <h1>{hero.heading}</h1>
            <p className="sub">{hero.sub}</p>
          </div>
          <PhotoCollage photos={pagePhotos.volunteer} />
        </div>
      </section>
      <section className="sec sec-tight deck-sec">
        <div className="wrap">
          <BrowseTab opportunities={opportunities} loading={loading} offline={offline} />
          <div className="deck-after"><PhotoCollage photos={pagePhotos.volunteer} /></div>
        </div>
      </section>
    </div>
  );
}
