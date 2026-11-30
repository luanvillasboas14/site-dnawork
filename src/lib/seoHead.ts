import { OG_IMAGE } from './routes';

// <head> tags for a server/prerendered page.
const escapeAttr = (value: string) =>
  String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const jsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

export interface HeadInput {
  title: string;
  description: string;
  canonical?: string;
  robots?: string;
  ld?: unknown;
}

export function headFor({ title, description, canonical, robots = 'index, follow, max-image-preview:large', ld }: HeadInput): string {
  return [
    `<title>${escapeAttr(title)}</title>`,
    `<meta name="description" content="${escapeAttr(description)}">`,
    `<meta name="robots" content="${robots}">`,
    canonical && `<link rel="canonical" href="${escapeAttr(canonical)}">`,
    canonical && `<link rel="alternate" hreflang="pt-BR" href="${escapeAttr(canonical)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:locale" content="pt_BR">`,
    `<meta property="og:site_name" content="DNA Work">`,
    `<meta property="og:title" content="${escapeAttr(title)}">`,
    `<meta property="og:description" content="${escapeAttr(description)}">`,
    canonical && `<meta property="og:url" content="${escapeAttr(canonical)}">`,
    `<meta property="og:image" content="${OG_IMAGE}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="DNA Work - estágios e recrutamento de jovens talentos">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeAttr(title)}">`,
    `<meta name="twitter:description" content="${escapeAttr(description)}">`,
    `<meta name="twitter:image" content="${OG_IMAGE}">`,
    ld && `<script type="application/ld+json" id="ld-json">${jsonLd(ld)}</script>`,
  ]
    .filter(Boolean)
    .join('\n    ');
}
