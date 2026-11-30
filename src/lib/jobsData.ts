import { Job } from '../types';

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

// /vagas/<titulo-da-vaga>-<id>
export function jobPath(title: string, id: string): string {
  const slug = slugify(title) || 'vaga';
  return `/vagas/${slug}-${slugify(id) || id}`;
}

export function isJobPath(pathname: string): boolean {
  return /^\/vagas\/[^/]+$/.test(pathname);
}

// Raw /api/vagas row whose canonical path is pathname, or whose id matches
// the end of it (old slug after a title change).
export function findJobRow(rows: unknown, pathname: string): { row: any; exact: boolean } | null {
  if (!Array.isArray(rows)) return null;
  const path = pathname.replace(/\/+$/, '').toLowerCase();
  let fallback: any = null;
  for (const row of rows as any[]) {
    if (!row || !row.id) continue;
    const canonical = jobPath(String(row.title || 'vaga'), String(row.id));
    if (canonical === path) return { row, exact: true };
    if (!fallback && path.endsWith(`-${slugify(String(row.id))}`)) fallback = row;
  }
  return fallback ? { row: fallback, exact: false } : null;
}

// Maps /api/vagas rows (server/jobs.mjs toJob) to the Job shape the UI uses.
export function mapApiJobs(data: unknown): Job[] {
  if (!Array.isArray(data)) return [];
  return data.map((item: any, index: number) => {
    let parsedBenefits: string[] = [];
    if (Array.isArray(item.benefits)) {
      parsedBenefits = item.benefits;
    } else if (typeof item.benefits === 'string' && item.benefits.trim()) {
      parsedBenefits = item.benefits.split(',').map((b: string) => b.trim());
    }

    let area: Job['area'] = 'Operacional';
    const titleLower = (item.title || '').toLowerCase();
    if (titleLower.includes('dev') || titleLower.includes('tech') || titleLower.includes('ti') || titleLower.includes('front')) {
      area = 'Tech';
    } else if (titleLower.includes('venda') || titleLower.includes('comercial') || titleLower.includes('sdr')) {
      area = 'Comercial';
    } else if (titleLower.includes('admin') || titleLower.includes('gerente') || titleLower.includes('financeiro')) {
      area = 'Administrativo';
    }

    const id = String(item.id || `vaga-${index}`);
    return {
      id,
      path: item.id ? jobPath(String(item.title || 'vaga'), id) : undefined,
      description: item.description || '',
      requirements: item.requirements || '',
      city: item.city || '',
      state: item.state || '',
      createdAt: item.created_at ? String(item.created_at) : undefined,
      salaryValue: typeof item.salary_value === 'number' ? item.salary_value : null,
      title: item.title || 'Vaga Aberta',
      area,
      modality: item.work_mode || 'Presencial',
      salary: item.salary_range ? `R$ ${item.salary_range}` : 'A combinar',
      type: item.contract_type || 'CLT',
      benefits: parsedBenefits.length > 0 ? parsedBenefits : ['Vale Transporte', 'Seguro de Vida'],
      location: item.location || `${item.city || ''} ${item.state || ''}`.trim() || 'São Paulo - SP',
      company: item.company_name || 'DNA Work Partners',
    };
  });
}

// Jobs rendered into the HTML by the server: set during server render,
// read from window.__DNA_JOBS__ (same data) when the browser hydrates.
let serverJobs: Job[] | null = null;

export function setServerJobs(raw: unknown): void {
  const mapped = mapApiJobs(raw);
  serverJobs = mapped.length > 0 ? mapped : null;
}

// The single job rendered on a job page (window.__DNA_JOB__ in the browser).
let serverJob: Job | null = null;

export function setServerJob(raw: unknown): void {
  serverJob = raw ? mapApiJobs([raw])[0] ?? null : null;
}

export function getInitialJob(): Job | null {
  if (serverJob) return serverJob;
  if (typeof window === 'undefined') return null;
  const raw = (window as any).__DNA_JOB__;
  return raw ? mapApiJobs([raw])[0] ?? null : null;
}

export function getInitialJobs(): Job[] | null {
  if (serverJobs) return serverJobs;
  if (typeof window === 'undefined') return null;
  const mapped = mapApiJobs((window as any).__DNA_JOBS__);
  return mapped.length > 0 ? mapped : null;
}
