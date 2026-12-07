import express from 'express';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { createResumeLead } from './createResumeLead.mjs';
import { handleJobs, handleResumeFile } from './api.mjs';
import { listJobs } from './jobs.mjs';

const app = express();
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const port = Number(process.env.PORT || 3000);

function gzipResponses(req, res, next) {
  const accept = req.headers['accept-encoding'];
  if (!accept || !/\bgzip\b/.test(String(accept))) return next();

  const originalWrite = res.write.bind(res);
  const originalEnd = res.end.bind(res);
  const chunks = [];

  res.write = (chunk, encoding, cb) => {
    if (chunk && typeof chunk !== 'function') {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, typeof encoding === 'string' ? encoding : 'utf8'));
    }
    const callback = typeof encoding === 'function' ? encoding : cb;
    if (typeof callback === 'function') callback();
    return true;
  };

  res.end = (chunk, encoding, cb) => {
    if (typeof chunk === 'function') {
      cb = chunk;
      chunk = undefined;
    } else if (typeof encoding === 'function') {
      cb = encoding;
      encoding = undefined;
    }
    if (chunk) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, typeof encoding === 'string' ? encoding : 'utf8'));
    }
    const body = Buffer.concat(chunks);
    const type = String(res.getHeader('Content-Type') || '');
    const compressible = /text|javascript|json|xml|svg|css/.test(type);
    res.write = originalWrite;
    res.end = originalEnd;
    if (!compressible || body.length < 1024 || res.getHeader('Content-Encoding')) {
      return originalEnd(body, cb);
    }
    zlib.gzip(body, (err, zipped) => {
      if (err || zipped.length >= body.length) return originalEnd(body, cb);
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Content-Length', zipped.length);
      const vary = res.getHeader('Vary');
      res.setHeader('Vary', vary ? `${vary}, Accept-Encoding` : 'Accept-Encoding');
      return originalEnd(zipped, cb);
    });
  };

  next();
}

app.use(gzipResponses);
app.use(express.json({ limit: '1mb' }));

app.post('/api/curriculo-lead', async (req, res) => {
  try {
    res.json(await createResumeLead(req.body));
  } catch (error) {
    res.status(400).json({ message: error instanceof Error ? error.message : 'Não foi possível enviar agora.' });
  }
});

app.get('/api/vagas', handleJobs);
app.get('/api/curriculos/:file', (req, res) => handleResumeFile(req, res, req.params.file));

app.get('/.well-known/ard.json', (_req, res) => {
  res.type('application/json');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(dist, '.well-known', 'ard.json'));
});

// ---------------------------------------------------------------------------
// HTML pages. Every public route is prerendered at build time
// (scripts/prerender.mjs -> dist/<route>.html). Pages that list jobs are
// re-rendered on request with the live jobs so crawlers see real openings.
// ---------------------------------------------------------------------------

const RESUME_HOST = 'curriculo.dnawork.ai';
const MAIN_HOST = 'dnawork.ai';
const ROUTE_FILES = new Map([
  ['/', 'index.html'],
  ['/empresas', 'empresas.html'],
  ['/vagas', 'vagas.html'],
  ['/curriculo', 'curriculo.html'],
  ['/sobre-nos', 'sobre-nos.html'],
  ['/politica-de-privacidade', 'politica-de-privacidade.html'],
]);
const JOB_ROUTES = new Set(['/', '/vagas', '/sobre-nos']);

const htmlCache = new Map();
function readHtml(file) {
  if (!htmlCache.has(file)) htmlCache.set(file, fs.readFileSync(path.join(dist, file), 'utf8'));
  return htmlCache.get(file);
}

let ssr = null;
try {
  const entry = path.join(dist, '..', 'dist-ssr', 'entry-server.js');
  if (fs.existsSync(entry)) {
    ssr = await import(pathToFileURL(entry).href);
    await ssr.prepare();
  }
} catch (error) {
  console.error('[ssr] não foi possível carregar o bundle SSR:', error);
}

const JOBS_TTL_MS = 5 * 60 * 1000;
const JOBS_RETRY_MS = 30 * 1000;
let jobsCache = { at: 0, rows: null, pending: null, failedAt: 0 };
async function cachedJobs() {
  if (jobsCache.rows && Date.now() - jobsCache.at < JOBS_TTL_MS) return jobsCache.rows;
  // After a database error, serve the stale list (or the static page) for a while.
  if (Date.now() - jobsCache.failedAt < JOBS_RETRY_MS) return jobsCache.rows;
  if (!jobsCache.pending) {
    jobsCache.pending = listJobs()
      .then((rows) => {
        jobsCache = { at: Date.now(), rows, pending: null, failedAt: 0 };
        return rows;
      })
      .catch((error) => {
        jobsCache.pending = null;
        jobsCache.failedAt = Date.now();
        if (jobsCache.rows) return jobsCache.rows;
        throw error;
      });
  }
  return jobsCache.pending;
}

const renderedCache = new Map();
async function renderWithJobs(route, file) {
  const base = readHtml(file);
  if (!ssr) return base;
  const rows = await cachedJobs();
  if (!rows || !Array.isArray(rows) || rows.length === 0) return base;
  const cached = renderedCache.get(route);
  if (cached && cached.rows === rows) return cached.html;
  const body = ssr.render(route, rows);
  const data = JSON.stringify(rows).replace(/</g, '\\u003c');
  const html = base.replace(
    /(<div id="root" data-route="[^"]*">)[\s\S]*(<\/div>\s*<\/body>)/,
    (_m, open, close) => `${open}${body}</div><script>window.__DNA_JOBS__=${data}</script>${close.replace(/^<\/div>/, '')}`,
  );
  renderedCache.set(route, { rows, html });
  return html;
}

function sendHtml(res, html, status = 200) {
  res.status(status);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.send(html);
}

function hostOf(req) {
  return String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().split(':')[0].toLowerCase();
}

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

// www -> apex, one canonical host.
app.use((req, res, next) => {
  const host = hostOf(req);
  if (host === `www.${MAIN_HOST}`) return res.redirect(301, `https://${MAIN_HOST}${req.originalUrl}`);
  if (host === `www.${RESUME_HOST}`) return res.redirect(301, `https://${RESUME_HOST}${req.originalUrl}`);
  next();
});

// robots.txt and sitemap per host.
app.get('/robots.txt', (req, res) => {
  const resume = hostOf(req) === RESUME_HOST;
  res.type('text/plain');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(
    `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://${resume ? RESUME_HOST : MAIN_HOST}/sitemap.xml\n`,
  );
});
app.get('/sitemap.xml', async (req, res) => {
  res.type('application/xml');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  if (hostOf(req) === RESUME_HOST) return res.sendFile(path.join(dist, 'sitemap-curriculo.xml'));
  const base = readHtml('sitemap.xml');
  let rows = null;
  try {
    rows = ssr ? await cachedJobs() : null;
  } catch {
    rows = null;
  }
  if (!Array.isArray(rows) || rows.length === 0) return res.send(base);
  const entries = rows
    .filter((row) => row && row.id)
    .map((row) => {
      const loc = `https://${MAIN_HOST}${ssr.jobPath(String(row.title || 'vaga'), String(row.id))}`;
      const date = row.created_at ? new Date(row.created_at) : null;
      const lastmod = date && !Number.isNaN(date.getTime()) ? `\n    <lastmod>${date.toISOString().slice(0, 10)}</lastmod>` : '';
      return `  <url>\n    <loc>${loc.replace(/&/g, '&amp;')}</loc>${lastmod}\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`;
    })
    .join('\n');
  res.send(base.replace('</urlset>', `${entries}\n</urlset>`));
});

// Job pages: /vagas/<titulo>-<id>, rendered with the job's JobPosting data.
async function renderJobPage(req, res) {
  if (!ssr) return sendHtml(res, readHtml('404.html'), 404);
  let rows;
  try {
    rows = await cachedJobs();
  } catch (error) {
    console.error('[vaga] falha ao carregar vagas:', error);
    res.setHeader('Retry-After', '120');
    return sendHtml(res, readHtml('404.html').replace('Página não encontrada', 'Vagas indisponíveis no momento'), 503);
  }
  const match = ssr.findJobRow(rows, req.path);
  if (!match) return sendHtml(res, readHtml('404.html'), 404);
  const canonicalPath = ssr.jobPath(String(match.row.title || 'vaga'), String(match.row.id));
  if (!match.exact || req.path !== canonicalPath) return res.redirect(301, canonicalPath);

  const job = ssr.mapApiJobs([match.row])[0];
  const meta = ssr.jobMeta(job);
  const head = ssr.headFor({
    title: meta.title,
    description: meta.description,
    canonical: ssr.jobUrl(job),
    ld: ssr.jobPostingLd(job),
  });
  const body = ssr.render(canonicalPath, null, match.row);
  const data = JSON.stringify(match.row).replace(/</g, '\\u003c');
  const html = readHtml('job-template.html')
    .replace('<!--seo-head-->', head)
    .replace(
      '<div id="root"></div>',
      `<div id="root" data-route="${canonicalPath}">${body}</div><script>window.__DNA_JOB__=${data}</script>`,
    );
  return sendHtml(res, html);
}

app.use(async (req, res, next) => {
  if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api/') || req.path.startsWith('/assets/')) {
    return next();
  }
  if (/\.[a-z0-9]+$/i.test(req.path)) return next();

  // The resume generator lives on its own host (and under /gerador-de-curriculo).
  if (hostOf(req) === RESUME_HOST || req.path === '/gerador-de-curriculo' || req.path.startsWith('/gerador-de-curriculo/')) {
    return sendHtml(res, readHtml('curriculo-app.html'));
  }

  // Canonical URLs: no trailing slash, lowercase.
  const query = req.originalUrl.slice(req.path.length);
  const clean = req.path.replace(/\/+$/, '').toLowerCase() || '/';
  if (clean !== req.path && ROUTE_FILES.has(clean)) return res.redirect(301, clean + query);

  // The ROI simulator was removed; keep old links working.
  if (clean === '/simulador') return res.redirect(301, '/empresas' + query);

  if (/^\/vagas\/[^/]+\/?$/i.test(req.path)) {
    const jobPathClean = req.path.replace(/\/+$/, '');
    if (jobPathClean !== req.path) return res.redirect(301, jobPathClean + query);
    return renderJobPage(req, res);
  }

  const file = ROUTE_FILES.get(req.path);
  if (!file) return sendHtml(res, readHtml('404.html'), 404);

  if (JOB_ROUTES.has(req.path)) {
    try {
      return sendHtml(res, await renderWithJobs(req.path, file));
    } catch (error) {
      console.error('[ssr] falha ao renderizar com vagas:', error);
    }
  }
  return sendHtml(res, readHtml(file));
});

app.use(express.static(dist, {
  index: false,
  setHeaders(res, filePath) {
    const normalized = filePath.split(path.sep).join('/');
    if (normalized.includes('/assets/')) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=2592000');
  },
}));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ message: 'Não encontrado' });
  res.status(404).type('text/plain').send('Não encontrado');
});

app.listen(port);
