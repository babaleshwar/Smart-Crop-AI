import { useId } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Cpu,
  Droplets,
  FlaskConical,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { DashboardSummary, RecommendedCropName } from '../types/crop';

interface DashboardProps {
  summary: DashboardSummary;
  isLoading: boolean;
  isRetraining?: boolean;
  onGoToAnalysis: () => void;
  onDeleteRecord: (id: number) => void;
  onRetrainModel?: () => void;
}

function describeSoilPh(avgPh: number | null): string {
  if (avgPh === null) return 'Awaiting soil test data';
  if (avgPh < 5.5) return 'Acidic trend (< 5.5 pH)';
  if (avgPh <= 7.5) return 'Balanced neutral range';
  return 'Alkaline trend (> 7.5 pH)';
}

function getCropBadgeClass(crop: RecommendedCropName): string {
  if (crop === 'Review Soil pH') {
    return 'bg-amber-100 text-amber-900 border-amber-200';
  }
  if (crop === 'Rice' || crop === 'Banana') {
    return 'bg-emerald-100 text-emerald-900 border-emerald-200';
  }
  if (crop === 'Cotton') {
    return 'bg-sky-100 text-sky-900 border-sky-200';
  }
  return 'bg-teal-100 text-teal-900 border-teal-200';
}

export function Dashboard({
  summary,
  isLoading,
  isRetraining = false,
  onGoToAnalysis,
  onDeleteRecord,
  onRetrainModel,
}: DashboardProps) {
  const tableCaptionId = useId();

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Agronomy Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor soil analysis telemetry, average pH stability, and recent crop recommendations.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToAnalysis}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold px-4 py-2.5 shadow-sm transition cursor-pointer shrink-0"
        >
          <FlaskConical className="h-4 w-4" aria-hidden="true" />
          <span>New Soil Analysis</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* 4 Stat Cards */}
      <section aria-label="Key soil analytics metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Total Analyses */}
        <article className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Analyses
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
            {summary.totalAnalyses}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {summary.totalAnalyses === 0
              ? 'No analyses recorded yet'
              : `${summary.recentTests.length} saved in database`}
          </p>
        </article>

        {/* Card 2: Average Soil pH */}
        <article className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Average Soil pH
            </span>
            <div className="h-9 w-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <Droplets className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
            {summary.averagePh !== null ? summary.averagePh.toFixed(1) : '—'}
          </p>
          <p className="text-xs text-emerald-700 font-medium mt-1.5">
            {describeSoilPh(summary.averagePh)}
          </p>
        </article>

        {/* Card 3: Top Recommended Crop */}
        <article className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Top Recommended Crop
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900">
            {summary.topCrop ?? '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {summary.topCrop
              ? 'Most frequent crop across saved tests'
              : 'Run a soil analysis to populate'}
          </p>
        </article>

        {/* Card 4: System Status */}
        <article className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs hover:shadow-md transition">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              System Status
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 border border-emerald-200 px-3 py-1 text-sm font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              {summary.status}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-2.5">
            {summary.backendConnected
              ? 'Express API + SQLite connected'
              : 'Connecting to backend...'}
          </p>
        </article>
      </section>

      {/* Live ML Model Benchmark Banner */}
      {summary.modelMetrics && (
        <section
          aria-label="Trained machine learning model metrics"
          className="rounded-2xl bg-gradient-to-r from-emerald-900 to-teal-800 text-white p-5 shadow-xs flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Cpu className="h-5 w-5 text-emerald-200" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                Active ML Model • {summary.modelMetrics.cropClasses} Crops
              </p>
              <h2 className="text-base font-bold">
                Random Forest Classifier ({summary.modelMetrics.models.primaryRandomForest.nTrees} Trees)
              </h2>
              <p className="text-xs text-emerald-100/85 mt-0.5">
                {summary.modelMetrics.totalRows.toLocaleString()} CSV rows ({summary.modelMetrics.trainRows ?? 1760} train / {summary.modelMetrics.testRows ?? 440} test) •{' '}
                {summary.modelMetrics.models.primaryRandomForest.avgInferenceMs} ms/pred
                {summary.modelMetrics.trainedAt && (
                  <> • Evaluated {new Date(summary.modelMetrics.trainedAt).toLocaleTimeString()}</>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 text-center">
              <span className="block text-[10px] uppercase tracking-wider text-emerald-200">
                Test Split Correct
              </span>
              <span className="text-lg font-extrabold tabular-nums">
                {summary.modelMetrics.models.primaryRandomForest.correct !== undefined &&
                summary.modelMetrics.models.primaryRandomForest.total !== undefined
                  ? `${summary.modelMetrics.models.primaryRandomForest.correct}/${summary.modelMetrics.models.primaryRandomForest.total}`
                  : `${summary.modelMetrics.models.primaryRandomForest.accuracy}%`}
              </span>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 text-center">
              <span className="block text-[10px] uppercase tracking-wider text-emerald-200">
                RF Accuracy
              </span>
              <span className="text-lg font-extrabold tabular-nums">
                {summary.modelMetrics.models.primaryRandomForest.accuracy}%
              </span>
            </div>
            {onRetrainModel && (
              <button
                type="button"
                disabled={isRetraining}
                onClick={onRetrainModel}
                className="min-h-[44px] rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 disabled:opacity-60 text-xs font-bold px-3.5 py-2 inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRetraining ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isRetraining ? 'Evaluating...' : 'Re-evaluate Live'}</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Recent Soil Tests Table */}
      <section className="rounded-2xl bg-white border border-emerald-100 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id={tableCaptionId} className="text-lg font-bold text-slate-900">
              Recent Soil Tests
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Persisted soil-test history showing NPK nutrients, pH, and recommended crop.
            </p>
          </div>
          {isLoading && (
            <span className="text-xs font-medium text-emerald-700">Refreshing...</span>
          )}
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby={tableCaptionId}
          className="table-wrapper responsive-table overflow-x-auto p-3 sm:p-0"
        >
          <table className="w-full text-left border-collapse">
            <caption className="visually-hidden">
              Recent soil tests with date, nitrogen, phosphorus, potassium, pH, and recommended crop
            </caption>
            <thead className="bg-slate-50/90 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
              <tr>
                <th scope="col" className="px-5 py-3.5">Date</th>
                <th scope="col" className="px-4 py-3.5">N (kg/ha)</th>
                <th scope="col" className="px-4 py-3.5">P (kg/ha)</th>
                <th scope="col" className="px-4 py-3.5">K (kg/ha)</th>
                <th scope="col" className="px-4 py-3.5">Soil pH</th>
                <th scope="col" className="px-4 py-3.5">Recommended Crop</th>
                <th scope="col" className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {summary.recentTests.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-emerald-50/40 transition-colors"
                >
                  <th
                    scope="row"
                    data-label="Date"
                    className="px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap"
                  >
                    {row.date}
                  </th>
                  <td data-label="Nitrogen (N)" className="px-4 py-3.5 tabular-nums">
                    {row.nitrogen}
                  </td>
                  <td data-label="Phosphorus (P)" className="px-4 py-3.5 tabular-nums">
                    {row.phosphorus}
                  </td>
                  <td data-label="Potassium (K)" className="px-4 py-3.5 tabular-nums">
                    {row.potassium}
                  </td>
                  <td data-label="Soil pH" className="px-4 py-3.5 tabular-nums font-medium">
                    {row.ph.toFixed(1)}
                  </td>
                  <td data-label="Recommended Crop" className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getCropBadgeClass(
                        row.recommendedCrop
                      )}`}
                    >
                      {row.recommendedCrop}
                    </span>
                  </td>
                  <td data-label="Action" className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(row.id)}
                      aria-label={`Delete soil test from ${row.date} (${row.recommendedCrop})`}
                      className="inline-flex items-center justify-center rounded-lg p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
              {summary.recentTests.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center">
                    <p className="text-sm font-medium text-slate-600 mb-3">
                      No soil tests recorded yet.
                    </p>
                    <button
                      type="button"
                      onClick={onGoToAnalysis}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 transition cursor-pointer"
                    >
                      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                      Run First Soil Analysis
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
