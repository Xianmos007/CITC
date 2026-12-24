// ============================================================
// PAGE TITLES & SHARE PREVIEWS
// Used by each page's <Seo> tag in the browser, and by
// scripts/prerender.mjs at build time so links shared on social
// media and in texts show the right title and description.
// ============================================================

export const siteUrl = 'https://thechurchinthecity.org';
export const defaultImage = `${siteUrl}/og-default.jpg?v=2`;
export const siteName = 'Church in the City';

const defaultDescription = 'Churches in Titusville, Florida, that serve their neighbors together.';

export const pageMeta = {
  '/': {
    title: 'Church in the City',
    description: defaultDescription,
  },
  '/who': {
    title: 'Who we are · Church in the City',
    description:
      'Church in the City started in 2024 with two small churches in Titusville, Trinity and Crosswalk.',
  },
  '/partners': {
    title: 'Partners · Church in the City',
    description: 'The ministries we send volunteers to in Titusville, and the churches they come from.',
  },
  '/volunteer': {
    title: 'Ways to help · Church in the City',
    description: 'Serve Day and other ways to volunteer in Titusville. Pick one and put your name down.',
  },
  '/gallery': {
    title: 'Photos · Church in the City',
    description: 'Photos from our Serve Days and work days around Titusville.',
  },
  '/links': {
    title: 'Church in the City · Titusville, FL',
    description: defaultDescription,
  },
  '/blog': {
    title: 'Blog · Church in the City',
    description: 'Posts from Church in the City in Titusville, Florida.',
  },
  '/help': {
    title: 'Yard help · Church in the City',
    description:
      'Need a hand with your yard in Titusville? Put your name on the list, and volunteers from local churches will reach out if they can help.',
  },
};
