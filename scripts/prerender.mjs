// Build step: renders every public route to static HTML with its own <title>,
// meta description, canonical, Open Graph and JSON-LD, so crawlers and the
// first paint get real content without waiting for JavaScript.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ssrDir = path.join(root, 'dist-ssr');
const ssrEntry = fs.readdirSync(ssrDir).find((f) => /^entry-server\.(m?js)$/.test(f));
const {prepare, render, headFor, ROUTES, SITE_URL, canonicalUrl, structuredData} = await import(
  pathToFileURL(path.join(ssrDir, ssrEntry)).href
);

await prepare();

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const assets = fs.readdirSync(path.join(dist, 'assets'));
const asset = (prefix) => {
  const file = assets.find((f) => f.startsWith(`${prefix}-`) && f.endsWith('.webp'));
  return file ? `/assets/${file}` : null;
};

function heroPreloads(route) {
  if (route.view !== 'landing') return '';
  const persona = route.persona ?? 'candidate';
  const mobile = asset(`banner-${persona}-mobile`);
  const desktop = asset(`banner-${persona}`);
  return [
    mobile && `<link rel="preload" as="image" href="${mobile}" type="image/webp" fetchpriority="high" media="(max-width: 767px)">`,
    desktop && `<link rel="preload" as="image" href="${desktop}" type="image/webp" fetchpriority="high" media="(min-width: 768px)">`,
  ]
    .filter(Boolean)
    .join('');
}

function page({head, preloads = '', body = '', route = ''}) {
  let html = template
    // Drop the generic dev tags; the route-specific ones replace them.
    .replace(/<title>[\s\S]*?<\/title>\s*/, '')
    .replace(/<meta name="description"[^>]*>\s*/, '')
    // The client build preloads the candidate mobile hero; each page picks its own.
    .replace(/<link rel="preload" as="image"[^>]*>/g, '')
    .replace('<!--seo-head-->', head + preloads);
  html = html.replace(
    '<div id="root"></div>',
    route ? `<div id="root" data-route="${route}">${body}</div>` : '<div id="root"></div>',
  );
  return html;
}

function outFile(routePath) {
  return routePath === '/' ? path.join(dist, 'index.html') : path.join(dist, `${routePath.slice(1)}.html`);
}

for (const route of ROUTES) {
  const body = render(route.path);
  const html = page({
    head: headFor({
      title: route.title,
      description: route.description,
      canonical: canonicalUrl(route),
      ld: structuredData(route),
    }),
    preloads: heroPreloads(route),
    body,
    route: route.path,
  });
  fs.writeFileSync(outFile(route.path), html);
  console.log(`prerendered ${route.path} (${(html.length / 1024).toFixed(1)} kB)`);
}

// Resume generator (curriculo.dnawork.ai and /gerador-de-curriculo): client-only
// shell with its own metadata.
const RESUME_URL = 'https://curriculo.dnawork.ai/';
const resumeTitle = 'Gerador de Currículo Grátis para Estágio | DNA Work';
const resumeDesc =
  'Crie seu currículo de estágio ou primeiro emprego grátis, com modelo profissional, e baixe em PDF em minutos. Ferramenta da DNA Work.';
fs.writeFileSync(
  path.join(dist, 'curriculo-app.html'),
  page({
    head: headFor({
      title: resumeTitle,
      description: resumeDesc,
      canonical: RESUME_URL,
      ld: {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Gerador de Currículo DNA Work',
        url: RESUME_URL,
        description: resumeDesc,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        inLanguage: 'pt-BR',
        offers: {'@type': 'Offer', price: '0', priceCurrency: 'BRL'},
        provider: {'@type': 'Organization', name: 'DNA Work', url: `${SITE_URL}/`},
      },
    }),
  }),
);

// Job pages (/vagas/<slug>-<id>): server/index.mjs fills the head and body.
fs.writeFileSync(path.join(dist, 'job-template.html'), page({head: '<!--seo-head-->'}));

// 404 page: client shell, never indexed.
fs.writeFileSync(
  path.join(dist, '404.html'),
  page({
    head: headFor({
      title: 'Página não encontrada | DNA Work',
      description: 'A página que você procurou não existe. Veja as vagas de estágio da DNA Work.',
      robots: 'noindex, follow',
    }),
  }),
);

// Sitemap for dnawork.ai (aliases are left out: they canonicalize elsewhere).
const today = new Date().toISOString().slice(0, 10);
const urls = ROUTES.filter((r) => !r.canonical)
  .map(
    (r) =>
      `  <url>\n    <loc>${canonicalUrl(r)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority.toFixed(1)}</priority>\n  </url>`,
  )
  .join('\n');
fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);
fs.writeFileSync(
  path.join(dist, 'sitemap-curriculo.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${RESUME_URL}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`,
);

console.log('sitemaps written');
