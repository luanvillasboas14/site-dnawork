import {StrictMode} from 'react';
import {renderToString} from 'react-dom/server';
import App from './App.tsx';
import {setServerJob, setServerJobs} from './lib/jobsData';
import {ROUTES} from './lib/routes';

export {ROUTES, SITE_URL, OG_IMAGE, findRoute, canonicalUrl, structuredData} from './lib/routes';
export {findJobRow, isJobPath, jobPath, mapApiJobs} from './lib/jobsData';
export {jobMeta, jobPostingLd, jobUrl} from './lib/jobPosting';
export {headFor} from './lib/seoHead';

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

// jobs: raw /api/vagas rows for listings; job: the raw row of a job page.
export function render(path: string, jobs?: unknown, job?: unknown): string {
  setServerJobs(jobs ?? null);
  setServerJob(job ?? null);
  try {
    return renderApp(path);
  } finally {
    setServerJobs(null);
    setServerJob(null);
  }
}
