import { useCallback, useEffect, useRef, useState } from 'react';
import { CropCatalog } from './components/CropCatalog';
import { Dashboard } from './components/Dashboard';
import { Login } from './components/Login';
import { ResultCard } from './components/ResultCard';
import { Sidebar } from './components/Sidebar';
import { SoilForm } from './components/SoilForm';
import {
  deleteAnalysisRecord,
  fetchCropCatalog,
  fetchDashboardSummary,
  getSavedSession,
  logoutUser,
  retrainMlModel,
  submitSoilAnalysis,
} from './services/api';
import type {
  ActivePage,
  AuthSession,
  CropCatalogItem,
  CropPreset,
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
  const [catalogCrops, setCatalogCrops] = useState<CropCatalogItem[]>([]);
  const [datasetPresets, setDatasetPresets] = useState<CropPreset[]>([]);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(false);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);
  const [isSubmittingSoil, setIsSubmittingSoil] = useState(false);
  const [isRetraining, setIsRetraining] = useState(false);
  const [apiError, setApiError] = useState('');
  const [latestResult, setLatestResult] = useState<RecommendationResult | null>(null);

  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  const loadWorkspaceData = useCallback(async (activeSession: AuthSession) => {
    setIsLoadingDashboard(true);
    setIsLoadingCatalog(true);
    setApiError('');

    try {
      const dashRes = await fetchDashboardSummary(activeSession);
      if (dashRes.unauthorized) {
        setSession(null);
        return;
      }
      if (dashRes.summary) {
        setSummary(dashRes.summary);
      } else if (dashRes.error) {
        setApiError(dashRes.error);
      }

      const catalog = await fetchCropCatalog(activeSession);
      setCatalogCrops(catalog.crops);
      setDatasetPresets(catalog.presets);
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to load dataset catalog from backend.'
      );
    } finally {
      setIsLoadingDashboard(false);
      setIsLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      void loadWorkspaceData(session);
    }
  }, [session, loadWorkspaceData]);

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
    setCatalogCrops([]);
    setDatasetPresets([]);
    setSummary(INITIAL_SUMMARY);
    setActivePage('dashboard');
  };

  const handleAnalyzeSoil = async (input: SoilInput) => {
    if (!session) return;
    setIsSubmittingSoil(true);
    setApiError('');
    try {
      const { recommendation } = await submitSoilAnalysis(input, session);
      setLatestResult(recommendation);
      const dashRes = await fetchDashboardSummary(session);
      if (dashRes.summary) {
        setSummary(dashRes.summary);
      }
      requestAnimationFrame(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to analyze soil.');
    } finally {
      setIsSubmittingSoil(false);
    }
  };

  const handleDeleteRecord = async (id: number) => {
    if (!session) return;
    const deleted = await deleteAnalysisRecord(id, session);
    if (deleted) {
      const dashRes = await fetchDashboardSummary(session);
      if (dashRes.summary) {
        setSummary(dashRes.summary);
      }
    }
  };

  const handleRetrainModel = async () => {
    if (!session) return;
    setIsRetraining(true);
    setApiError('');
    try {
      const metrics = await retrainMlModel(session);
      setSummary((prev) => ({ ...prev, modelMetrics: metrics }));
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'ML re-evaluation failed.');
    } finally {
      setIsRetraining(false);
    }
  };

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
        cropCount={catalogCrops.length || 22}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {apiError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {apiError}
            </div>
          )}

          {activePage === 'dashboard' && (
            <Dashboard
              summary={summary}
              isLoading={isLoadingDashboard}
              isRetraining={isRetraining}
              onGoToAnalysis={() => setActivePage('analysis')}
              onDeleteRecord={(id) => void handleDeleteRecord(id)}
              onRetrainModel={() => void handleRetrainModel()}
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
                  data, and soil pH to run Random Forest ML prediction across 22 crops.
                </p>
              </div>

              <SoilForm
                session={session}
                presets={datasetPresets}
                onAnalyze={handleAnalyzeSoil}
                onResetResult={() => setLatestResult(null)}
                isSubmitting={isSubmittingSoil}
              />

              <div ref={resultSectionRef}>
                {latestResult && <ResultCard result={latestResult} session={session} />}
              </div>
            </div>
          )}

          {activePage === 'catalog' && (
            <CropCatalog
              crops={catalogCrops}
              session={session}
              isLoading={isLoadingCatalog}
            />
          )}
        </main>

        <footer className="border-t border-emerald-100 bg-white/80 px-6 py-3.5 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="text-slate-700">Smart Crop AI</strong> • AI-Based Smart Crop Recommendation System
          </span>
          <span>
            Random Forest ML (22 Crops) • SQLite &amp; Open-Meteo Live API
          </span>
        </footer>
      </div>
    </div>
  );
}

export default App;
