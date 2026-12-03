// ============================================================
// LINK-IN-BIO PAGE (/links)
// The page the Instagram and Facebook bios point to.
// `to` is the page on this site each button opens.
// ============================================================

export const links = {
  place: 'Titusville, Florida',
  // The heading reads as one line; the middle word is set in gold.
  titleStart: 'Seek the',
  titleGold: 'welfare',
  titleEnd: 'of the city.',
  sub: 'Local churches serving Titusville together.',

  items: [
    {
      label: "What's Church in the City?",
      note: 'Who we are and why we serve together',
      to: '/who',
    },
    {
      label: 'Serve now',
      note: 'Find a way to help this week',
      to: '/volunteer',
      primary: true,
    },
  ],
};
