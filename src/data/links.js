// ============================================================
// LINK-IN-BIO PAGE (/links)
// The page the Instagram and Facebook bios point to.
// `to` is the page on this site each button opens.
// ============================================================

export const links = {
  title: 'Seek the welfare of the city.',
  sub: 'We’re churches in Titusville that serve our neighbors together.',

  items: [
    {
      label: 'Who we are',
      note: 'How Church in the City started and what we do',
      to: '/who',
    },
    {
      label: 'Ways to help',
      note: 'Serve Day and other ways to volunteer',
      to: '/volunteer',
      primary: true,
    },
  ],
};
