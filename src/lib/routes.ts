// Single source of truth for the site's public URLs and their SEO metadata.
// Used by the client router (App.tsx), the build-time prerender
// (scripts/prerender.mjs) and the Express server (server/index.mjs).

export const SITE_URL = 'https://dnawork.ai';
export const SITE_NAME = 'DNA Work';
export const OG_IMAGE = `${SITE_URL}/og-image.jpg`;

export type Persona = 'candidate' | 'company';
export type View = 'landing' | 'vagas' | 'curriculo' | 'vaga' | 'privacidade';

export interface RouteDef {
  path: string;
  view: View;
  persona?: Persona;
  // Element id to scroll to after rendering (landing sections).
  section?: string;
  // URL this route is a duplicate of. Alias routes are not listed in the sitemap.
  canonical?: string;
  title: string;
  description: string;
  breadcrumb?: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: number;
}

const CANDIDATE_TITLE = 'Vagas de Estágio e Entrevista pelo WhatsApp | DNA Work';
const CANDIDATE_DESC =
  'Encontre vagas de estágio e primeiro emprego para jovens de 16 a 25 anos. Faça sua entrevista em minutos pelo WhatsApp com a DNA Work.';
const COMPANY_TITLE = 'Recrutamento de Estagiários com Inteligência Artificial | DNA Work';
const COMPANY_DESC =
  'Contrate estagiários e jovens talentos até 10x mais rápido. A IA da DNA Work entrevista e tria candidatos pelo WhatsApp para sua empresa.';

export const ROUTES: RouteDef[] = [
  {
    path: '/',
    view: 'landing',
    persona: 'candidate',
    title: CANDIDATE_TITLE,
    description: CANDIDATE_DESC,
    changefreq: 'weekly',
    priority: 1,
  },
  {
    path: '/empresas',
    view: 'landing',
    persona: 'company',
    title: COMPANY_TITLE,
    description: COMPANY_DESC,
    breadcrumb: 'Para Empresas',
    changefreq: 'monthly',
    priority: 0.9,
  },
  {
    path: '/vagas',
    view: 'vagas',
    title: 'Vagas de Estágio Abertas em São Paulo e Região | DNA Work',
    description:
      'Confira as vagas de estágio, jovem aprendiz e primeiro emprego abertas agora. Filtre por área e modalidade e candidate-se pelo WhatsApp.',
    breadcrumb: 'Vagas',
    changefreq: 'daily',
    priority: 0.9,
  },
  {
    path: '/curriculo',
    view: 'curriculo',
    persona: 'candidate',
    title: 'Gerador de Currículo Grátis para Estágio em PDF | DNA Work',
    description:
      'Monte seu currículo de estágio ou primeiro emprego gratuitamente, com modelo profissional, e baixe em PDF em poucos minutos.',
    breadcrumb: 'Currículo',
    changefreq: 'monthly',
    priority: 0.8,
  },
  {
    path: '/politica-de-privacidade',
    view: 'privacidade',
    title: 'Política de Privacidade | DNA Work',
    description:
      'Saiba como a DNA Work trata os dados pessoais de candidatos, estudantes, empresas e visitantes, e como exercer seus direitos pela LGPD.',
    breadcrumb: 'Política de Privacidade',
    changefreq: 'monthly',
    priority: 0.3,
  },
  {
    path: '/sobre-nos',
    view: 'landing',
    section: 'about-section',
    canonical: '/',
    title: 'Sobre Nós | DNA Work',
    description: CANDIDATE_DESC,
    changefreq: 'monthly',
    priority: 0.5,
  },
];

export function normalizePath(pathname: string): string {
  const clean = (pathname || '/').split(/[?#]/)[0].replace(/\/+$/, '');
  return clean === '' ? '/' : clean.toLowerCase();
}

export function findRoute(pathname: string): RouteDef | undefined {
  const path = normalizePath(pathname);
  return ROUTES.find((route) => route.path === path);
}

export function canonicalUrl(route: RouteDef): string {
  const path = route.canonical ?? route.path;
  return path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}

// Path a landing section maps to, so navigation updates the address bar.
export function pathForSection(id: string, persona: Persona): string {
  if (id === 'about-section') return '/sobre-nos';
  if (id === 'jobs-page') return '/vagas';
  if (id === 'resume-page') return '/curriculo';
  return persona === 'company' ? '/empresas' : '/';
}

const ORGANIZATION = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_URL}/favicon-192.png`,
    width: 192,
    height: 192,
  },
  description:
    'A DNA Work conecta jovens de 16 a 25 anos a vagas de estágio e ajuda empresas a recrutar com entrevistas por inteligência artificial no WhatsApp.',
  areaServed: 'BR',
  sameAs: [
    'https://www.instagram.com/dnawork.brasil/',
    'https://www.facebook.com/dnaworkai',
    'https://www.linkedin.com/company/dna-work/',
  ],
  contactPoint: [
    {
      '@type': 'ContactPoint',
      telephone: '+55-11-94763-7367',
      contactType: 'customer support',
      areaServed: 'BR',
      availableLanguage: 'Portuguese',
    },
    {
      '@type': 'ContactPoint',
      telephone: '+55-11-93213-1004',
      contactType: 'sales',
      areaServed: 'BR',
      availableLanguage: 'Portuguese',
    },
  ],
};

const WEBSITE = {
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: `${SITE_URL}/`,
  name: SITE_NAME,
  inLanguage: 'pt-BR',
  publisher: { '@id': `${SITE_URL}/#organization` },
};

export function structuredData(route: RouteDef): Record<string, unknown> {
  const url = canonicalUrl(route);
  const graph: Record<string, unknown>[] = [
    ORGANIZATION,
    WEBSITE,
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: route.title,
      description: route.description,
      inLanguage: 'pt-BR',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${SITE_URL}/#organization` },
      primaryImageOfPage: OG_IMAGE,
    },
  ];

  if (route.breadcrumb && !route.canonical) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: route.breadcrumb, item: url },
      ],
    });
  }

  if (route.path === '/empresas') {
    graph.push({
      '@type': 'Service',
      name: 'Recrutamento e seleção de estagiários com inteligência artificial',
      serviceType: 'Recrutamento e seleção',
      provider: { '@id': `${SITE_URL}/#organization` },
      areaServed: 'BR',
      audience: { '@type': 'BusinessAudience', name: 'Empresas que contratam estagiários e jovens talentos' },
      url,
    });
  }

  if (route.path === '/curriculo') {
    graph.push({
      '@type': 'WebApplication',
      name: 'Gerador de Currículo DNA Work',
      url: 'https://curriculo.dnawork.ai/',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
      provider: { '@id': `${SITE_URL}/#organization` },
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

export interface HeadData {
  title: string;
  description: string;
  canonical: string;
  ld: Record<string, unknown>;
  robots?: string;
}

// Keeps <head> in sync on client-side navigation (prerendered HTML already
// carries the same tags for the first load).
export function applyHead(route: RouteDef): void {
  applyHeadData({
    title: route.title,
    description: route.description,
    canonical: canonicalUrl(route),
    ld: structuredData(route),
  });
}

export function applyHeadData(head: HeadData): void {
  if (typeof document === 'undefined') return;
  document.title = head.title;
  const url = head.canonical;
  const setMeta = (attr: 'name' | 'property', key: string, value: string) => {
    let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', value);
  };
  setMeta('name', 'description', head.description);
  setMeta('name', 'robots', head.robots ?? 'index, follow, max-image-preview:large');
  setMeta('property', 'og:title', head.title);
  setMeta('property', 'og:description', head.description);
  setMeta('property', 'og:url', url);
  setMeta('name', 'twitter:title', head.title);
  setMeta('name', 'twitter:description', head.description);

  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = url;

  let script = document.getElementById('ld-json');
  if (!script) {
    script = document.createElement('script');
    script.id = 'ld-json';
    script.setAttribute('type', 'application/ld+json');
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(head.ld);
}
