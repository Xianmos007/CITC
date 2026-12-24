// =====================================================================
// useContent — loads opportunities, partners and photos from the
// database once, shared by all pages.
//
// Returns: { opportunities, partners, galleryPhotos, loading, offline }
//   offline is true when the database couldn't be reached; pages then say
//   so and give the team's email instead of a list.
// =====================================================================
import { useEffect, useState } from 'react';
import { fetchOpportunities, fetchPartners, fetchGalleryPhotos } from '../lib/content.js';

const EMPTY = { opportunities: [], partners: [], galleryPhotos: [] };

export function useContent() {
  const [state, setState] = useState({ ...EMPTY, loading: true, offline: false });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let next;
      try {
        const [opportunities, partners, galleryPhotos] = await Promise.all([
          fetchOpportunities(),
          fetchPartners(),
          fetchGalleryPhotos(),
        ]);
        // Partners are always there, so none means the database can't be
        // reached. No opportunities or photos is a normal, empty state.
        next = { opportunities, partners, galleryPhotos, offline: partners.length === 0 };
      } catch (e) {
        console.error('[CITC] useContent failed:', e);
        next = { ...EMPTY, offline: true };
      }
      if (!cancelled) setState({ ...next, loading: false });
    })();
    return () => { cancelled = true; };
  }, []);

  return state;
}
