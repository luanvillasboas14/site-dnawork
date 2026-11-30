import React, { useEffect, useState } from 'react';
import { ArrowLeft, Briefcase, CheckCircle, MapPin, MessageSquare, Wallet } from 'lucide-react';
import { Job } from '../types';
import { findJobRow, getInitialJob, mapApiJobs } from '../lib/jobsData';
import { jobMeta, jobPostingLd, jobUrl, jobWhatsappHref } from '../lib/jobPosting';
import { applyHeadData, SITE_URL } from '../lib/routes';

interface JobDetailProps {
  path: string;
  // Job already loaded in the list the user clicked from.
  knownJob?: Job | null;
  onBackToJobs: () => void;
}

function Paragraphs({ text }: { text?: string }) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return (
    <>
      {lines.map((line, index) => (
        <p key={index} className="text-sm md:text-base text-slate-600 leading-relaxed">
          {line}
        </p>
      ))}
    </>
  );
}

export const JobDetail: React.FC<JobDetailProps> = ({ path, knownJob, onBackToJobs }) => {
  const [job, setJob] = useState<Job | null>(() => {
    if (knownJob && knownJob.path === path) return knownJob;
    const initial = getInitialJob();
    return initial && initial.path === path ? initial : null;
  });
  const [status, setStatus] = useState<'ready' | 'loading' | 'missing' | 'error'>(job ? 'ready' : 'loading');

  useEffect(() => {
    if (job && job.path === path) return;
    if (knownJob && knownJob.path === path) {
      setJob(knownJob);
      setStatus('ready');
      return;
    }
    let cancelled = false;
    setStatus('loading');
    fetch('/api/vagas')
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((rows) => {
        if (cancelled) return;
        const match = findJobRow(rows, path);
        const found = match ? mapApiJobs([match.row])[0] : null;
        setJob(found ?? null);
        setStatus(found ? 'ready' : 'missing');
      })
      .catch(() => !cancelled && setStatus('error'));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  useEffect(() => {
    if (job) {
      const meta = jobMeta(job);
      applyHeadData({ ...meta, canonical: jobUrl(job), ld: jobPostingLd(job) });
    } else if (status === 'missing') {
      applyHeadData({
        title: 'Vaga encerrada | DNA Work',
        description: 'Esta vaga não está mais disponível. Veja as outras vagas de estágio abertas na DNA Work.',
        canonical: `${SITE_URL}/vagas`,
        ld: {},
        robots: 'noindex, follow',
      });
    }
  }, [job, status]);

  const back = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    onBackToJobs();
  };

  return (
    <section className="bg-slate-50 py-8 md:py-12 px-4 sm:px-6 lg:px-8 min-h-[70vh]">
      <div className="max-w-4xl mx-auto text-left">
        <nav aria-label="Trilha de navegação" className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-6">
          <a href="/vagas" onClick={back} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-full text-[#1D1E4C] hover:text-[#FF7A08]">
            <ArrowLeft size={14} /> Todas as vagas
          </a>
          <span aria-hidden="true">/</span>
          <span className="truncate">{job ? job.title : 'Vaga'}</span>
        </nav>

        {status === 'loading' && !job && (
          <div className="bg-white rounded-3xl p-8 shadow-sm animate-pulse h-72" aria-busy="true" />
        )}

        {status === 'error' && !job && (
          <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center shadow-sm">
            <h1 className="text-2xl font-black text-[#1D1E4C]">Não foi possível carregar a vaga agora</h1>
            <p className="text-sm text-slate-500 mt-2">Tente novamente em instantes ou veja as outras vagas abertas.</p>
            <a href="/vagas" onClick={back} className="inline-block mt-6 px-6 py-3 rounded-full bg-[#FF7A08] text-white font-bold text-sm">
              Ver vagas abertas
            </a>
          </div>
        )}

        {status === 'missing' && !job && (
          <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center shadow-sm">
            <Briefcase className="mx-auto text-slate-300 w-12 h-12 mb-4" />
            <h1 className="text-2xl font-black text-[#1D1E4C]">Esta vaga foi encerrada</h1>
            <p className="text-sm text-slate-500 mt-2">Ela não está mais disponível, mas temos outras oportunidades abertas para você.</p>
            <a href="/vagas" onClick={back} className="inline-block mt-6 px-6 py-3 rounded-full bg-[#FF7A08] text-white font-bold text-sm">
              Ver vagas abertas
            </a>
          </div>
        )}

        {job && (
          <article className="bg-white border border-slate-200/70 rounded-3xl shadow-sm overflow-hidden">
            <header className="p-6 md:p-8 border-b border-slate-100">
              <div className="flex flex-wrap gap-2 mb-4">
                <span className="px-2.5 py-1 bg-indigo-50 text-[#1D1E4C] text-xs font-bold rounded">{job.type}</span>
                <span className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-bold rounded">{job.modality}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-[#1D1E4C] tracking-tight leading-tight">{job.title}</h1>
              <p className="mt-2 text-sm md:text-base text-slate-500 font-semibold">{job.company}</p>
              <dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-slate-600">
                  <MapPin size={16} className="text-[#FF7A08] shrink-0" />
                  <dt className="sr-only">Local</dt>
                  <dd>{job.location}</dd>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Wallet size={16} className="text-[#FF7A08] shrink-0" />
                  <dt className="sr-only">Salário</dt>
                  <dd className="font-bold text-[#c2410c]">{job.salary}</dd>
                </div>
              </dl>
              <a
                href={jobWhatsappHref(job)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-3.5 rounded-full bg-[#1D1E4C] hover:bg-[#FF7A08] text-white font-bold text-sm transition-colors"
              >
                <MessageSquare size={18} /> Candidatar-se pelo WhatsApp
              </a>
            </header>

            <div className="p-6 md:p-8 space-y-8">
              {job.description && (
                <section className="space-y-3">
                  <h2 className="text-lg font-extrabold text-[#1D1E4C]">Sobre a vaga</h2>
                  <Paragraphs text={job.description} />
                </section>
              )}
              {job.requirements && (
                <section className="space-y-3">
                  <h2 className="text-lg font-extrabold text-[#1D1E4C]">Requisitos</h2>
                  <Paragraphs text={job.requirements} />
                </section>
              )}
              {job.benefits.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-lg font-extrabold text-[#1D1E4C]">Benefícios</h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {job.benefits.map((benefit, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm text-slate-600">
                        <CheckCircle size={16} className="text-green-500 mt-0.5 shrink-0" /> {benefit}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <section className="bg-[#FFEBDA] rounded-2xl p-5 md:p-6">
                <h2 className="text-base font-extrabold text-[#1D1E4C]">Como funciona a candidatura</h2>
                <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                  Clique em "Candidatar-se pelo WhatsApp" e faça sua entrevista com o THEO, a inteligência artificial da DNA Work.
                  Leva poucos minutos, sem formulários, e o seu perfil segue direto para a empresa.
                </p>
              </section>
            </div>
          </article>
        )}
      </div>
    </section>
  );
};
