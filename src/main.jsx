import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import './styles/site.css';
import './styles/public.css';
import './styles/deck.css';
import App from './App.jsx';
import { loadPageContent } from './lib/pageContent.js';

// After an update goes live, a browser can hold the old page for up to ten
// minutes, and the old page asks for files that are gone (the admin panel
// and /serve-day then show nothing). Load the new page instead, once.
window.addEventListener('vite:preloadError', (e) => {
  const last = Number(sessionStorage.getItem('citc-reloaded') || 0);
  if (Date.now() - last < 60000) return;
  e.preventDefault();
  sessionStorage.setItem('citc-reloaded', String(Date.now()));
  window.location.reload();
});

// Page text edited in the admin panel is copied in before the first
// render (gives up after 2 seconds and shows the wording in the code).
loadPageContent().finally(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <HelmetProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </HelmetProvider>
    </StrictMode>
  );
});
