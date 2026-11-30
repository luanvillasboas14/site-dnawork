export interface Job {
  id: string;
  title: string;
  area: 'Tech' | 'Comercial' | 'Administrativo' | 'Operacional' | 'Outros';
  modality: 'Remoto' | 'Híbrido' | 'Presencial';
  salary: string;
  type: string; // e.g. "Estágio", "Trainee", "Jovem Aprendiz"
  benefits: string[];
  location: string;
  company: string;
  // Only on real jobs from /api/vagas (sample jobs have no detail page).
  path?: string;
  description?: string;
  requirements?: string;
  city?: string;
  state?: string;
  createdAt?: string;
  salaryValue?: number | null;
}

export interface Message {
  id: string;
  sender: 'user' | 'theo';
  text: string;
  timestamp: string;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  company?: string;
  avatar: string;
  quote: string;
  type: 'candidate' | 'company';
}
