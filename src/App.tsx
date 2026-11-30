import React, { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { StatsCounter } from './components/StatsCounter';
import { AboutUs } from './components/AboutUs';
import { Jobs } from './components/Jobs';
import { Testimonials } from './components/Testimonials';
import { Footer } from './components/Footer';
import { FloatingButtons } from './components/FloatingButtons';
import { isResumeGeneratorLocation } from './lib/resumeSite';
import { applyHead, findRoute, normalizePath, pathForSection, Persona, ROUTES, View } from './lib/routes';
import { isJobPath } from './lib/jobsData';
import { JobDetail } from './components/JobDetail';
import { Job } from './types';
// @ts-ignore
import lacosBg from './assets/images/lcp-lacos.webp';

const ResumeIntro = lazy(() => import('./components/ResumeGenerator').then((m) => ({ default: m.ResumeIntro })));
const ResumeGenerator = lazy(() => import('./components/ResumeGenerator').then((m) => ({ default: m.ResumeGenerator })));
const ROISimulator = lazy(() => import('./components/ROISimulator').then((m) => ({ default: m.ROISimulator })));
const LeadFormModal = lazy(() => import('./components/LeadFormModal').then((m) => ({ default: m.LeadFormModal })));

interface AppProps {
  // Path being rendered; passed by the prerender, read from location in the browser.
  initialPath?: string;
}

export default function App({ initialPath }: AppProps) {
  const startPath = initialPath ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const startIsJob = isJobPath(normalizePath(startPath));
  const startRoute = findRoute(startPath) ?? ROUTES[0];
  const [persona, setPersonaState] = useState<Persona>(startRoute.persona ?? 'candidate');
  const [currentView, setViewState] = useState<View>(startIsJob ? 'vaga' : startRoute.view);
  const [knownJob, setKnownJob] = useState<Job | null>(null);
  const [jobPath, setJobPath] = useState<string>(startIsJob ? normalizePath(startPath) : '');
  const [isInterviewOpen, setIsInterviewOpen] = useState<boolean>(false);
  const [selectedJobForInterview, setSelectedJobForInterview] = useState<Job | null>(null);
  const [isLeadModalOpen, setIsLeadModalOpen] = useState<boolean>(false);
  const openLeadModal = () => setIsLeadModalOpen(true);
  const pendingScroll = useRef<'top' | string | null>(startIsJob ? null : startRoute.section ?? null);

  // Pushes a new URL (when it changed) and syncs <head> with the route.
  const pushPath = (path: string) => {
    const route = findRoute(path);
    if (!route) return;
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path + window.location.search);
    }
    applyHead(route);
  };

  const setView = (view: View, path?: string) => {
    setViewState(view);
    if (path) pushPath(path);
  };

  // Browser back/forward.
  useEffect(() => {
    const onPopState = () => {
      const current = normalizePath(window.location.pathname);
      if (isJobPath(current)) {
        setJobPath(current);
        setViewState('vaga');
        pendingScroll.current = 'top';
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }
      const route = findRoute(window.location.pathname) ?? ROUTES[0];
      if (route.persona) setPersonaState(route.persona);
      setViewState(route.view);
      applyHead(route);
      if (route.view !== currentView) {
        pendingScroll.current = route.section ?? 'top';
      } else {
        const target = route.section ? document.getElementById(route.section) : null;
        if (target) target.scrollIntoView({ behavior: 'auto', block: 'start' });
        else window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [currentView]);

  // Scrolls to the pending target. Lazy sections (the simulator) may not be in
  // the DOM yet, so it retries for a short while before giving up.
  useLayoutEffect(() => {
    const target = pendingScroll.current;
    if (!target) return;
    if (target === 'top') {
      pendingScroll.current = null;
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    let frame = 0;
    let tries = 0;
    const attempt = () => {
      const element = document.getElementById(target);
      if (element) {
        pendingScroll.current = null;
        element.scrollIntoView({ behavior: 'auto', block: 'start' });
      } else if (tries++ < 120) {
        frame = window.requestAnimationFrame(attempt);
      } else {
        pendingScroll.current = null;
      }
    };
    attempt();
    return () => window.cancelAnimationFrame(frame);
  }, [currentView, persona]);

  const openJob = (path: string, job?: Job) => {
    setKnownJob(job ?? null);
    if (window.location.pathname !== path) window.history.pushState({}, '', path);
    setJobPath(path);
    pendingScroll.current = 'top';
    setViewState('vaga');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSetPersona = (newPersona: Persona) => {
    setPersonaState(newPersona);
    if (currentView === 'landing' || (newPersona === 'company' && currentView === 'curriculo')) {
      setView('landing', newPersona === 'company' ? '/empresas' : '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (id: string) => {
    const jumpToTop = () => {
      const root = document.documentElement;
      const previous = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      root.scrollTop = 0;
      document.body.scrollTop = 0;
      root.style.scrollBehavior = previous;
    };

    if (id === 'hero-company' || id === 'hero-candidate') {
      const next: Persona = id === 'hero-company' ? 'company' : 'candidate';
      setPersonaState(next);
      pendingScroll.current = 'top';
      setView('landing', next === 'company' ? '/empresas' : '/');
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    if (id === 'jobs-page') {
      jumpToTop();
      if (currentView !== 'vagas') {
        flushSync(() => setView('vagas', '/vagas'));
        jumpToTop();
      }
      return;
    }

    if (id === 'resume-page') {
      if (currentView !== 'curriculo') {
        pendingScroll.current = 'top';
        setView('curriculo', '/curriculo');
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (id === 'simulator-section' && persona !== 'company') {
      setPersonaState('company');
    }

    const path = pathForSection(id, id === 'simulator-section' ? 'company' : persona);

    if (currentView !== 'landing') {
      pendingScroll.current = id === 'hero' ? 'top' : id;
      setView('landing', path);
      return;
    }

    pushPath(path);
    if (id === 'hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    } else {
      pendingScroll.current = id;
    }
  };

  const openInterviewModalForHero = () => {
    // Select first job by default for the simulation
    const defaultJob = {
      id: 'vaga-1',
      title: 'Estágio em Desenvolvimento Front-End',
      area: 'Tech' as const,
      modality: 'Híbrido' as const,
      salary: 'R$ 1.600,00',
      type: 'Estágio',
      benefits: ['Auxílio Transporte', 'Vale Refeição (R$ 30/dia)', 'Seguro de Vida', 'Mentoria Semanal'],
      location: 'Pinheiros, São Paulo - SP',
      company: 'NextGen Solutions'
    };
    setSelectedJobForInterview(defaultJob);
    setIsInterviewOpen(true);
  };

  if (typeof window !== 'undefined' && !initialPath && isResumeGeneratorLocation()) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
        <ResumeGenerator />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-orange-500 selection:text-white">
      
      {/* Sticky Header */}
      <Header currentPersona={persona} setPersona={handleSetPersona} scrollToSection={scrollToSection} />

      <main>
      {currentView === 'vaga' ? (
        <JobDetail path={jobPath} knownJob={knownJob} onBackToJobs={() => scrollToSection('jobs-page')} />
      ) : currentView === 'vagas' ? (
        <Jobs 
          currentPersona={persona}
          isInterviewOpen={isInterviewOpen}
          setIsInterviewOpen={setIsInterviewOpen}
          selectedJobForInterview={selectedJobForInterview}
          setSelectedJobForInterview={setSelectedJobForInterview}
          isFullPage={true}
          onOpenJob={openJob}
          onBackToHome={() => {
            pendingScroll.current = 'top';
            setView('landing', persona === 'company' ? '/empresas' : '/');
          }}
        />
      ) : currentView === 'curriculo' ? (
        <Suspense fallback={<section className="min-h-screen bg-slate-50" />}>
          <ResumeIntro onBackToHome={() => {
            pendingScroll.current = 'top';
            setView('landing', '/');
          }} />
        </Suspense>
      ) : (
        <>
          {/* 1. Hero Block */}
          <Hero 
            persona={persona} 
            setPersona={handleSetPersona} 
            openInterviewModal={openInterviewModalForHero}
            scrollToSection={scrollToSection} 
            openLeadModal={openLeadModal}
          />

          {/* Stats Counter Banner */}
          <StatsCounter currentPersona={persona} />

          {persona === 'candidate' ? (
            <div className="relative">
              <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
                <img
                  src={lacosBg}
                  alt=""
                  width={960}
                  height={752}
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </div>
              <div className="absolute inset-0 bg-white/65 pointer-events-none" />
              <div className="relative">
                <Jobs
                  currentPersona={persona}
                  isInterviewOpen={isInterviewOpen}
                  setIsInterviewOpen={setIsInterviewOpen}
                  selectedJobForInterview={selectedJobForInterview}
                  setSelectedJobForInterview={setSelectedJobForInterview}
                  onViewAllJobs={() => scrollToSection('jobs-page')}
                  onOpenJob={openJob}
                  hideBackground
                />
                <AboutUs currentPersona={persona} openLeadModal={openLeadModal} />
                <Testimonials currentPersona={persona} scrollToSection={scrollToSection} openLeadModal={openLeadModal} hideBackground />
              </div>
            </div>
          ) : (
            <>
              {/* 3. Sobre Nós Section */}
              <AboutUs currentPersona={persona} openLeadModal={openLeadModal} />

              {/* 4. Simular Economia (B2B Return / ROI Calculator) */}
              <Suspense fallback={<section className="min-h-80" aria-hidden="true" />}>
                <ROISimulator openLeadModal={openLeadModal} />
              </Suspense>

              {/* 5. Depoimentos Grid Section */}
              <Testimonials currentPersona={persona} scrollToSection={scrollToSection} openLeadModal={openLeadModal} />
            </>
          )}
        </>
      )}
      </main>

      {/* 6. Polished Footer */}
      <Footer scrollToSection={scrollToSection} currentPersona={persona} />

      {/* Floating Actions: WhatsApp & Scroll to Top */}
      <FloatingButtons currentPersona={persona} />

      {/* B2B Company Lead Form Modal */}
      {isLeadModalOpen && (
        <Suspense fallback={null}>
          <LeadFormModal
            isOpen={isLeadModalOpen}
            onClose={() => setIsLeadModalOpen(false)}
          />
        </Suspense>
      )}

    </div>
  );
}
