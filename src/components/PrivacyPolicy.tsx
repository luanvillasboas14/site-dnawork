import React from 'react';
import { ArrowLeft, Shield } from 'lucide-react';
import { PRIVACY_POLICY } from '../lib/privacyPolicy';

interface PrivacyPolicyProps {
  onBackToHome: () => void;
}

// Página pública da Política de Privacidade (/politica-de-privacidade).
export const PrivacyPolicy: React.FC<PrivacyPolicyProps> = ({ onBackToHome }) => {
  return (
    <section id="privacy-page" className="relative px-4 sm:px-6 lg:px-8 py-12 md:py-20 min-h-screen bg-slate-50">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8 flex items-center justify-between gap-3 text-xs font-semibold">
          <button
            type="button"
            onClick={onBackToHome}
            className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-[#1D1E4C] hover:text-[#FF7A08] transition-all rounded-full"
          >
            <ArrowLeft size={14} />
            Voltar para Início
          </button>
          <div className="text-slate-400 flex items-center gap-1">
            <span>Início</span>
            <span>/</span>
            <span className="text-slate-600 font-extrabold">Política de Privacidade</span>
          </div>
        </div>

        <header className="mb-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#FF7A08]">
            <Shield size={13} /> Privacidade e proteção de dados
          </span>
          <h1 className="mt-3 text-3xl sm:text-4xl font-black text-[#1D1E4C] tracking-tight">
            Política de <span className="text-[#FF7A08]">Privacidade</span>
          </h1>
          <p className="mt-2 text-sm font-semibold text-slate-500">{PRIVACY_POLICY.versao}</p>
          {PRIVACY_POLICY.introducao.map((texto) => (
            <p key={texto} className="mt-4 text-base leading-relaxed text-slate-700">{texto}</p>
          ))}
        </header>

        <div className="bg-white border border-slate-200/60 rounded-2xl md:rounded-3xl shadow-sm p-5 sm:p-8 space-y-8">
          {PRIVACY_POLICY.secoes.map((secao) => (
            <section key={secao.titulo} aria-labelledby={idDe(secao.titulo)}>
              <h2 id={idDe(secao.titulo)} className="text-lg sm:text-xl font-extrabold text-[#1D1E4C]">{secao.titulo}</h2>
              <div className="mt-3 space-y-2.5 text-[15px] leading-relaxed text-slate-700">
                {secao.blocos.map((bloco, i) =>
                  bloco.item ? (
                    <p key={i} className="flex gap-2 pl-1">
                      <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF7A08]" aria-hidden="true" />
                      <span>{bloco.rotulo ? <strong className="text-[#1D1E4C]">{bloco.rotulo} </strong> : null}{bloco.texto}</span>
                    </p>
                  ) : (
                    <p key={i}>
                      {bloco.antes}
                      {bloco.rotulo ? <strong className="text-[#1D1E4C]">{bloco.rotulo} </strong> : null}
                      {bloco.texto}
                    </p>
                  ),
                )}
              </div>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
};

function idDe(titulo: string) {
  return 'politica-' + titulo.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export default PrivacyPolicy;
