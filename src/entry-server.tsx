import {StrictMode} from 'react';
import {renderToString} from 'react-dom/server';
import App from './App.tsx';
import {setServerJobs} from './lib/jobsData';
import {ROUTES} from './lib/routes';

export {ROUTES, SITE_URL, OG_IMAGE, findRoute, canonicalUrl, structuredData} from './lib/routes';

function renderApp(path: string): string {
  return renderToString(
    <StrictMode>
      <App initialPath={path} />
    </StrictMode>,
  );
}

// React.lazy sections render their fallback until their module has loaded
// once. Rendering every route and waiting for those imports lets later
// renders include the full content (resume intro, ROI simulator).
let ready: Promise<void> | null = null;
export function prepare(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      for (const route of ROUTES) renderApp(route.path);
      await Promise.all([import('./components/ResumeGenerator'), import('./components/ROISimulator')]);
      await new Promise((resolve) => setTimeout(resolve, 0));
    })();
  }
  return ready;
}

// jobs: raw /api/vagas rows to render into the page (omit at build time).
export function render(path: string, jobs?: unknown): string {
  setServerJobs(jobs ?? null);
  try {
    return renderApp(path);
  } finally {
    setServerJobs(null);
  }
}
