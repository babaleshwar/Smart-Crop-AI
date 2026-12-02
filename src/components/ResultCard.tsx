import { useId, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart2,
  CheckCircle2,
  Droplets,
  Info,
  Layers,
  Leaf,
  Mail,
  Send,
  Sprout,
  Wheat,
} from 'lucide-react';
import { emailCropReport } from '../services/api';
import type {
  AuthSession,
  RecommendationResult,
  RecommendedCropName,
} from '../types/crop';

interface ResultCardProps {
  result: RecommendationResult;
  session: AuthSession;
}

function getCropIcon(crop: RecommendedCropName) {
  switch (crop) {
    case 'Review Soil pH':
      return AlertTriangle;
    case 'Rice':
    case 'Millet':
      return Wheat;
    case 'Banana':
      return Leaf;
    default:
      return Sprout;
  }
}

export function ResultCard({ result, session }: ResultCardProps) {
  const emailInputId = useId();
  const [recipientEmail, setRecipientEmail] = useState(session.email ?? '');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const CropIcon = getCropIcon(result.crop);
  const isWarning = result.status === 'Soil Warning';

  const handleSendEmail = async () => {
    setEmailStatus(null);
    const target = recipientEmail.trim();
    if (!target || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setEmailStatus({
        type: 'error',
        text: 'Enter a valid Gmail/email address first.',
      });
      return;
    }

    setIsSendingEmail(true);
    try {
      const res = await emailCropReport(result, target, session);
      if (res.ok) {
        setEmailStatus({ type: 'ok', text: res.message });
      } else {
        setEmailStatus({ type: 'error', text: res.error });
      }
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <section
      aria-live="polite"
      aria-label="Crop recommendation result"
      className="animate-fade-slide-up rounded-2xl bg-white border border-emerald-200 shadow-sm overflow-hidden"
    >
      {/* Top Emerald or Amber Banner */}
      <div
        className={`p-6 text-white ${
          isWarning
            ? 'bg-gradient-to-r from-amber-700 via-amber-600 to-orange-600'
            : 'bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <CropIcon className="h-7 w-7 text-white" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                  {isWarning ? (
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Award className="h-3 w-3" aria-hidden="true" />
                  )}
                  {result.status}
                </span>
                <span className="rounded-full bg-black/20 px-2.5 py-0.5 text-[11px] font-medium text-white/95">
                  {result.modelUsed ??
                    (result.source === 'ml-backend'
                      ? 'Random Forest ML Backend'
                      : 'Offline Rule Engine')}
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {result.crop}
              </h3>
              <p className="text-sm italic text-white/85 mt-0.5">
                {result.scientificName}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-white/15 border border-white/25 px-4 py-2.5 text-right">
            <p className="text-2xl font-extrabold tabular-nums leading-none">
              {result.confidence}%
            </p>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/85 mt-1">
              ML Confidence
            </p>
          </div>
        </div>
      </div>

      {/* Reason, Top-3 Probabilities & Matched Parameters */}
      <div className="p-6 space-y-6">
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Why {result.crop} was recommended ({result.matchedRule})
              </p>
              <p className="text-sm text-slate-800 mt-1 leading-relaxed">
                {result.reason}
              </p>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-emerald-200/70 flex flex-wrap gap-2 text-xs text-slate-700">
            <span className="rounded-lg bg-white border border-emerald-100 px-2.5 py-1 font-medium">
              N: {result.input.nitrogen}
            </span>
            <span className="rounded-lg bg-white border border-emerald-100 px-2.5 py-1 font-medium">
              P: {result.input.phosphorus}
            </span>
            <span className="rounded-lg bg-white border border-emerald-100 px-2.5 py-1 font-medium">
              K: {result.input.potassium}
            </span>
            <span className="rounded-lg bg-white border border-emerald-100 px-2.5 py-1 font-medium">
              Temp: {result.input.temperature}°C
            </span>
            <span className="rounded-lg bg-white border border-emerald-100 px-2.5 py-1 font-medium">
              Humidity: {result.input.humidity}%
            </span>
            <span className="rounded-lg bg-white border border-emerald-100 px-2.5 py-1 font-medium">
              pH: {result.input.ph}
            </span>
            <span className="rounded-lg bg-white border border-emerald-100 px-2.5 py-1 font-medium">
              Rainfall: {result.input.rainfall} mm
            </span>
          </div>
        </div>

        {/* Top-3 Random Forest Probability Breakdown */}
        {result.topMatches && result.topMatches.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5">
              <BarChart2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Top Crop Suitability Probabilities (Random Forest Vote)
            </h4>
            <div className="space-y-2.5">
              {result.topMatches.map((match) => (
                <div key={match.crop} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                    <span>{match.crop}</span>
                    <span className="tabular-nums text-emerald-800">{match.probability}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{ width: `${Math.min(100, Math.max(4, match.probability))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4 Lines of Agronomic Farming Guidance */}
        <div>
          <h4 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
            <Layers className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            Basic Farming &amp; Agronomic Guidance
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-1 flex items-center gap-1.5">
                <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
                Sowing &amp; Establishment
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {result.guidance.sowing}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-1 flex items-center gap-1.5">
                <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                Irrigation Management
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {result.guidance.irrigation}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-1 flex items-center gap-1.5">
                <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                Fertilizer Strategy
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {result.guidance.fertilizer}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-1 flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                Soil &amp; Field Care
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">
                {result.guidance.soilCare}
              </p>
            </div>
          </div>
        </div>

        {/* Email Report to Gmail */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-900">
            <Mail className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <span>Email This Crop Report to Gmail</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <label htmlFor={emailInputId} className="visually-hidden">
              Recipient Gmail address
            </label>
            <input
              id={emailInputId}
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="Enter Gmail address (e.g. farmer@gmail.com)"
              className="flex-1 min-h-[44px] rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600"
            />
            <button
              type="button"
              disabled={isSendingEmail}
              onClick={() => void handleSendEmail()}
              className="min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2.5 inline-flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isSendingEmail ? 'Sending Email...' : 'Send Report to Gmail'}</span>
            </button>
          </div>
          {emailStatus && (
            <p
              role="status"
              className={`text-xs font-medium ${
                emailStatus.type === 'ok' ? 'text-emerald-800' : 'text-red-700'
              }`}
            >
              {emailStatus.text}
            </p>
          )}
        </div>

        {/* Mandatory Disclaimer */}
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
          <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="font-medium leading-relaxed">{result.disclaimer}</p>
        </div>
      </div>
    </section>
  );
}
