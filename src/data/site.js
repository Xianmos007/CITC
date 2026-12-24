// ============================================================
// SITE-WIDE CONTENT
// Edit anything here to update the menu and footer.
// ============================================================

export const site = {
  // The menu. `to` is the page's address (see routes in App.jsx).
  // `labelEs` shows on the Spanish yard help page. The logo goes home, and
  // the button is the link to the ways to help, so neither appears here.
  navLinks: [
    { to: '/who', label: 'Who we are', labelEs: 'Quiénes somos' },
    { to: '/partners', label: 'Partners', labelEs: 'Ministerios' },
    { to: '/gallery', label: 'Photos', labelEs: 'Fotos' },
    { to: '/help', label: 'Yard help', labelEs: 'Ayuda con el patio' },
  ],
  helpButton: { label: 'Ways to help', labelEs: 'Cómo ayudar' },

  footer: {
    place: 'Titusville, Florida. Est. 2024.',
  },
};
