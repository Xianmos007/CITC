// ============================================================
// TEMPLATES FOR NEW PAGES
// The starting words for a page made in the admin panel (Pages tab →
// New page). Everything here can be changed once the page exists.
// ============================================================

export const RESERVED_SLUGS = ['who', 'partners', 'volunteer', 'gallery', 'blog', 'links', 'help', 'serve-day', 'admin', 'assets', 'api', 'p'];

export const pageTemplates = {
  simple: {
    label: 'Simple page',
    description: 'A heading, a wide photo and a few paragraphs, with an optional invitation at the bottom.',
    starter: {
      label: 'Church in the City',
      headingLine1: 'A new',
      headingEm: 'page',
      headingLine2: '',
      sub: 'One or two sentences about what this page is for.',
      photo: { src: '', alt: '', caption: '' },
      paragraphs: ['Write the first paragraph here.', 'Add more paragraphs, or remove this one.'],
      cta: { heading: '', body: '', buttonLabel: 'Find a need', buttonLink: '/volunteer' },
    },
  },
  sections: {
    label: 'Sections page',
    description: 'A heading, then blocks of photo and text side by side, and an invitation at the bottom.',
    starter: {
      label: 'Church in the City',
      headingLine1: 'A new',
      headingEm: 'page',
      headingLine2: '',
      sub: 'One or two sentences about what this page is for.',
      blocks: [
        { eyebrow: 'First', heading: 'A heading for this block', text: 'A few sentences for this block.', photo: { src: '', alt: '' } },
        { eyebrow: 'Second', heading: 'Another heading', text: 'A few sentences for this block.', photo: { src: '', alt: '' } },
      ],
      cta: {
        heading: 'Come to a Saturday.',
        body: 'Bring whoever wants to come.',
        buttonLabel: 'Find a need',
        buttonLink: '/volunteer',
      },
    },
  },
};

// Safe link for a button: a page on this site, an https address or an email.
export function safeLink(link) {
  if (typeof link !== 'string') return '';
  const l = link.trim();
  if (/^\/[a-z0-9/_-]*$/i.test(l) || /^https:\/\//i.test(l) || /^mailto:/i.test(l)) return l;
  return '';
}

export function safeImage(src) {
  return typeof src === 'string' && /^(https:\/\/|\/)/.test(src) ? src : '';
}
