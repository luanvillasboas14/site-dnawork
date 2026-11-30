import {StrictMode} from 'react';
import {createRoot, hydrateRoot} from 'react-dom/client';
import App from './App.tsx';
import {isResumeGeneratorLocation} from './lib/resumeSite';
import {normalizePath} from './lib/routes';
import './index.css';

// The app scrolls on navigation itself (App.tsx); browser restoration fights it.
if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

const container = document.getElementById('root')!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// Pages are prerendered at build time (scripts/prerender.mjs). Hydrate only
// when the markup was rendered for this exact path; otherwise render fresh.
const prerenderedFor = container.dataset.route;
if (
  container.hasChildNodes() &&
  prerenderedFor === normalizePath(window.location.pathname) &&
  !isResumeGeneratorLocation()
) {
  hydrateRoot(container, app);
} else {
  container.textContent = '';
  createRoot(container).render(app);
}
