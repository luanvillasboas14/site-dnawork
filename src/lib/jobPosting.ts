import { Job } from '../types';
import { SITE_URL } from './routes';

const WHATSAPP_CANDIDATE = '5511947637367';

export function jobUrl(job: Job): string {
  return `${SITE_URL}${job.path ?? '/vagas'}`;
}

export function jobWhatsappHref(job: Job): string {
  const text = `Olá! Quero me candidatar à vaga de ${job.title}${job.company && job.company !== 'Confidencial' ? ` na ${job.company}` : ''} e fazer minha entrevista com o THEO.`;
  return `https://api.whatsapp.com/send/?phone=${WHATSAPP_CANDIDATE}&text=${encodeURIComponent(text)}&type=phone_number&app_absent=0`;
}

function placeName(job: Job): string {
  return [job.city, job.state].filter(Boolean).join(' - ') || job.location;
}

function plain(text: string | undefined): string {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

export function jobMeta(job: Job): { title: string; description: string } {
  const where = placeName(job);
  const company = job.company && job.company !== 'Confidencial' ? ` na ${job.company}` : '';
  const title = `${job.title}${where ? ` em ${where}` : ''} | DNA Work`;
  const intro = `Vaga de ${job.type.toLowerCase()} ${job.modality.toLowerCase()}${company}${where ? `, ${where}` : ''}.`;
  const salary = job.salaryValue ? ` Salário ${job.salary}.` : '';
  const desc = plain(job.description);
  let description = `${intro}${salary} ${desc}`.trim();
  if (description.length > 158) description = `${description.slice(0, 155).replace(/\s+\S*$/, '')}...`;
  return { title, description };
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function toHtml(text: string | undefined): string {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
}

function isoDate(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10);
}

// schema.org JobPosting for Google for Jobs.
export function jobPostingLd(job: Job): Record<string, unknown> {
  const url = jobUrl(job);
  const confidential = !job.company || job.company === 'Confidencial';
  const parts = [
    toHtml(job.description),
    job.requirements ? `<h3>Requisitos</h3>${toHtml(job.requirements)}` : '',
    job.benefits.length ? `<h3>Benefícios</h3><ul>${job.benefits.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : '',
  ].filter(Boolean);
  const posting: Record<string, unknown> = {
    '@type': 'JobPosting',
    title: job.title,
    description: parts.join('') || `<p>${escapeHtml(job.title)}</p>`,
    identifier: { '@type': 'PropertyValue', name: 'DNA Work', value: job.id },
    datePosted: isoDate(job.createdAt),
    employmentType: job.type === 'Estágio' ? 'INTERN' : 'FULL_TIME',
    hiringOrganization: confidential
      ? { '@type': 'Organization', name: 'DNA Work', sameAs: `${SITE_URL}/`, logo: `${SITE_URL}/favicon-192.png` }
      : { '@type': 'Organization', name: job.company },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        ...(job.city ? { addressLocality: job.city } : {}),
        ...(job.state ? { addressRegion: job.state } : {}),
        addressCountry: 'BR',
      },
    },
    directApply: false,
    url,
  };
  if (job.modality === 'Remoto') {
    posting.jobLocationType = 'TELECOMMUTE';
    posting.applicantLocationRequirements = { '@type': 'Country', name: 'Brasil' };
  }
  if (job.salaryValue) {
    posting.baseSalary = {
      '@type': 'MonetaryAmount',
      currency: 'BRL',
      value: { '@type': 'QuantitativeValue', value: job.salaryValue, unitText: 'MONTH' },
    };
  }
  if (!posting.datePosted) delete posting.datePosted;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      posting,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Vagas', item: `${SITE_URL}/vagas` },
          { '@type': 'ListItem', position: 3, name: job.title, item: url },
        ],
      },
    ],
  };
}
