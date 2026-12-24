import { PhotoCollage } from '../components/PhotoCollage.jsx';
import { PartnerRow } from '../components/PartnerRow.jsx';
import { CantLoad, TeamEmail } from '../components/TeamEmail.jsx';
import { pagePhotos } from '../data/pagePhotos.js';
import { partnersPage } from '../data/partners.js';
import { Seo } from '../components/Seo.jsx';

export function PartnersPage({ partners = [], loading = false, offline = false }) {
  const { hero, churchesHeading, joinLine } = partnersPage;
  const ministries = partners.filter((p) => p.kind !== 'church');
  const churches = partners.filter((p) => p.kind === 'church');

  return (
    <div className="page">
      <Seo path="/partners" />
      <section className="page-hero has-photos">
        <div className="container wrap">
          <div>
            <h1>{hero.heading}</h1>
            <p className="sub">{hero.sub}</p>
          </div>
          <PhotoCollage photos={pagePhotos.partners} />
        </div>
      </section>
      <section className="sec sec-tight">
        <div className="wrap">
          {loading && <p>Loading…</p>}
          {offline && <CantLoad />}
          {ministries.length > 0 && (
            <div className="ways">{ministries.map((p) => <PartnerRow key={p.id} p={p} />)}</div>
          )}
          {churches.length > 0 && (
            <>
              <h2 className="next-list">{churchesHeading}</h2>
              <div className="ways">{churches.map((p) => <PartnerRow key={p.id} p={p} since />)}</div>
            </>
          )}
          <p className="after-list">{joinLine} <TeamEmail subject="Partnering with Church in the City" /></p>
        </div>
      </section>
    </div>
  );
}
