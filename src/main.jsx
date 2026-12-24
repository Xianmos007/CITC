import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import './styles/site.css';
import './styles/public.css';
import App from './App.jsx';
import { loadPageContent } from './lib/pageContent.js';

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
