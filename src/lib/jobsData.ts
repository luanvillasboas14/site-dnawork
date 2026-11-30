import { Job } from '../types';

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

    return {
      id: item.id || `vaga-${index}`,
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

export function getInitialJobs(): Job[] | null {
  if (serverJobs) return serverJobs;
  if (typeof window === 'undefined') return null;
  const mapped = mapApiJobs((window as any).__DNA_JOBS__);
  return mapped.length > 0 ? mapped : null;
}
