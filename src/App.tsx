import { useCallback, useEffect, useRef, useState } from 'react';
import { CropCatalog } from './components/CropCatalog';
import { Dashboard } from './components/Dashboard';
import { Login } from './components/Login';
import { ResultCard } from './components/ResultCard';
import { Sidebar } from './components/Sidebar';
import { SoilForm } from './components/SoilForm';
import {
  deleteAnalysisRecord,
  fetchDashboardSummary,
  getSavedSession,
  logoutUser,
  submitSoilAnalysis,
} from './services/api';
import type {
  ActivePage,
  AuthSession,
  DashboardSummary,
  RecommendationResult,
  SoilInput,
} from './types/crop';

const INITIAL_SUMMARY: DashboardSummary = {
  totalAnalyses: 0,
  averagePh: null,
  topCrop: null,
  status: 'Online',
  backendConnected: false,
  recentTests: [],
};

export function App() {
  const [session, setSession] = useState<AuthSession | null>(() => getSavedSession());
  const [activePage, setActivePage] = useState<ActivePage>('dashboard');
  const [summary, setSummary] = useState<DashboardSummary>(INITIAL_SUMMARY);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(false);
  const [isSubmittingSoil, setIsSubmittingSoil] = useState(false);
  const [latestResult, setLatestResult] = useState<RecommendationResult | null>(null);

  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  const loadDashboard = useCallback(async (activeSession: AuthSession) => {
    setIsLoadingDashboard(true);
    try {
      const data = await fetchDashboardSummary(activeSession);
      setSummary(data);
    } finally {
      setIsLoadingDashboard(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      void loadDashboard(session);
    }
  }, [session, loadDashboard]);

  // Update document title on SPA page transitions for accessibility
  useEffect(() => {
    if (!session) {
      document.title = 'Sign In | Smart Crop AI';
      return;
    }
    const pageTitles: Record<ActivePage, string> = {
      dashboard: 'Dashboard | Smart Crop AI',
      analysis: 'Soil Analysis | Smart Crop AI',
      catalog: 'Crop Catalog & Compare | Smart Crop AI',
    };
    document.title = pageTitles[activePage];
  }, [session, activePage]);

  const handleLoginSuccess = (newSession: AuthSession) => {
    setSession(newSession);
    setActivePage('dashboard');
  };

  const handleLogout = async () => {
    await logoutUser(session);
    setSession(null);
    setLatestResult(null);
    setActivePage('dashboard');
  };

  const handleAnalyzeSoil = async (input: SoilInput) => {
    if (!session) return;
    setIsSubmittingSoil(true);
    try {
      const { recommendation } = await submitSoilAnalysis(input, session);
      setLatestResult(recommendation);
      await loadDashboard(session);
      requestAnimationFrame(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } finally {
      setIsSubmittingSoil(false);
    }
  };

  const handleDeleteRecord = async (id: number) => {
    if (!session) return;
    const deleted = await deleteAnalysisRecord(id, session);
    if (deleted) {
      await loadDashboard(session);
    }
  };

  // Logged-out users cannot open other pages
  if (!session) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-emerald-50/40">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        onLogout={() => void handleLogout()}
        session={session}
        backendConnected={summary.backendConnected}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activePage === 'dashboard' && (
            <Dashboard
              summary={summary}
              isLoading={isLoadingDashboard}
              onGoToAnalysis={() => setActivePage('analysis')}
              onDeleteRecord={(id) => void handleDeleteRecord(id)}
            />
          )}

          {activePage === 'analysis' && (
            <div className="space-y-6 animate-fade-slide-up">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  AI Smart Crop Recommendation
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Enter your field&apos;s soil nutrient concentrations (N, P, K), ambient weather
                  data, and soil pH to discover the best-suited crop with agronomic guidance.
                </p>
              </div>

              <SoilForm
                session={session}
                onAnalyze={handleAnalyzeSoil}
                onResetResult={() => setLatestResult(null)}
                isSubmitting={isSubmittingSoil}
              />

              <div ref={resultSectionRef}>
                {latestResult && <ResultCard result={latestResult} session={session} />}
              </div>
            </div>
          )}

          {activePage === 'catalog' && <CropCatalog />}
        </main>

        <footer className="border-t border-emerald-100 bg-white/80 px-6 py-3.5 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="text-slate-700">Smart Crop AI</strong> • AI-Based Smart Crop Recommendation System
          </span>
          <span>
            Academic Mini-Project • Rule-Based Engine &amp; SQLite Backend
          </span>
        </footer>
      </div>
    </div>
  );
}

export default App;
