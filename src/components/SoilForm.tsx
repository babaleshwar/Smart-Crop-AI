import { useId, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CloudRain,
  Compass,
  FlaskConical,
  MapPin,
  RotateCcw,
  Sparkles,
  Sprout,
} from 'lucide-react';
import {
  EMPTY_SOIL_FORM,
  SOIL_FIELD_CONFIGS,
  validateSoilForm,
} from '../config/cropRules';
import { fetchLiveWeather } from '../services/api';
import type {
  AuthSession,
  CropPreset,
  SoilFieldKey,
  SoilFormErrors,
  SoilFormValues,
  SoilInput,
} from '../types/crop';

interface SoilFormProps {
  session: AuthSession;
  presets: CropPreset[];
  onAnalyze: (input: SoilInput) => Promise<void>;
  onResetResult: () => void;
  isSubmitting: boolean;
}

export function SoilForm({
  session,
  presets,
  onAnalyze,
  onResetResult,
  isSubmitting,
}: SoilFormProps) {
  const formHeadingId = useId();
  const cityInputId = useId();
  const [showAllPresets, setShowAllPresets] = useState(false);
  const [values, setValues] = useState<SoilFormValues>(EMPTY_SOIL_FORM);
  const [errors, setErrors] = useState<SoilFormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<SoilFieldKey, boolean>>>({});
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [presetBanner, setPresetBanner] = useState<string>('');

  const [cityQuery, setCityQuery] = useState('');
  const [isFetchingWeather, setIsFetchingWeather] = useState(false);
  const [weatherStatus, setWeatherStatus] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const inputRefs = useRef<Partial<Record<SoilFieldKey, HTMLInputElement | null>>>({});

  const nutrientFields = SOIL_FIELD_CONFIGS.filter((f) => f.group === 'nutrients');
  const climateFields = SOIL_FIELD_CONFIGS.filter((f) => f.group === 'climate');

  const applyPreset = (preset: CropPreset) => {
    const nextValues: SoilFormValues = {
      nitrogen: String(preset.values.nitrogen),
      phosphorus: String(preset.values.phosphorus),
      potassium: String(preset.values.potassium),
      temperature: String(preset.values.temperature),
      humidity: String(preset.values.humidity),
      ph: String(preset.values.ph),
      rainfall: String(preset.values.rainfall),
    };
    setValues(nextValues);
    setErrors({});
    setTouched({});
    setActivePresetId(preset.id);
    setPresetBanner(`Applied preset: ${preset.name} (${preset.badge})`);
  };

  const applyLiveWeatherData = async (
    params: { city: string } | { lat: number; lon: number }
  ) => {
    setIsFetchingWeather(true);
    setWeatherStatus(null);
    try {
      const res = await fetchLiveWeather(params, session);
      if (!res.ok) {
        setWeatherStatus({ type: 'error', text: res.error });
        return;
      }

      const w = res.data;
      setValues((prev) => ({
        ...prev,
        temperature: String(w.temperature),
        humidity: String(w.humidity),
        rainfall: String(w.rainfall),
      }));
      setErrors((prev) => {
        const next = { ...prev };
        delete next.temperature;
        delete next.humidity;
        delete next.rainfall;
        return next;
      });
      setActivePresetId(null);
      setWeatherStatus({
        type: 'ok',
        text: `Synced live weather for ${w.city}${w.country ? `, ${w.country}` : ''}: ${w.temperature}°C, ${w.humidity}% humidity, ~${w.rainfall} mm rainfall (${w.provider}).`,
      });
    } finally {
      setIsFetchingWeather(false);
    }
  };

  const handleCityWeatherFetch = () => {
    if (!cityQuery.trim()) {
      setWeatherStatus({ type: 'error', text: 'Enter a city or district name first.' });
      return;
    }
    void applyLiveWeatherData({ city: cityQuery.trim() });
  };

  const handleGpsWeatherFetch = () => {
    if (!navigator.geolocation) {
      setWeatherStatus({ type: 'error', text: 'Browser GPS geolocation is unavailable.' });
      return;
    }
    setIsFetchingWeather(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        void applyLiveWeatherData({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        });
      },
      () => {
        setIsFetchingWeather(false);
        setWeatherStatus({
          type: 'error',
          text: 'Location access denied. Enter your city name instead.',
        });
      },
      { timeout: 8000 }
    );
  };

  const handleFieldChange = (key: SoilFieldKey, nextVal: string) => {
    const updated = { ...values, [key]: nextVal };
    setValues(updated);
    setActivePresetId(null);

    if (errors[key]) {
      const check = validateSoilForm(updated);
      setErrors((prev) => {
        const next = { ...prev };
        if (check.errors[key]) {
          next[key] = check.errors[key];
        } else {
          delete next[key];
        }
        return next;
      });
    }
  };

  const handleFieldBlur = (key: SoilFieldKey) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
    const check = validateSoilForm(values);
    setErrors((prev) => {
      const next = { ...prev };
      if (check.errors[key]) {
        next[key] = check.errors[key];
      } else {
        delete next[key];
      }
      return next;
    });
  };

  const handleReset = () => {
    setValues(EMPTY_SOIL_FORM);
    setErrors({});
    setTouched({});
    setActivePresetId(null);
    setPresetBanner('');
    setWeatherStatus(null);
    onResetResult();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateSoilForm(values);

    if (!validation.isValid || !validation.parsed) {
      setErrors(validation.errors);
      const allTouched: Partial<Record<SoilFieldKey, boolean>> = {};
      for (const cfg of SOIL_FIELD_CONFIGS) {
        allTouched[cfg.key] = true;
      }
      setTouched(allTouched);

      const firstInvalid = SOIL_FIELD_CONFIGS.find((cfg) => validation.errors[cfg.key]);
      if (firstInvalid) {
        inputRefs.current[firstInvalid.key]?.focus();
      }
      return;
    }

    setErrors({});
    await onAnalyze(validation.parsed);
  };

  const renderField = (cfg: (typeof SOIL_FIELD_CONFIGS)[number]) => {
    const inputId = `soil-${cfg.key}`;
    const hintId = `hint-${cfg.key}`;
    const errorId = `error-${cfg.key}`;
    const fieldError = errors[cfg.key];
    const showError = Boolean(fieldError && touched[cfg.key]);

    return (
      <div key={cfg.key} className="flex flex-col">
        <div className="flex items-baseline justify-between gap-2 mb-1">
          <label
            htmlFor={inputId}
            className="text-sm font-semibold text-slate-800"
          >
            {cfg.label} <span className="text-red-600" aria-hidden="true">*</span>
          </label>
          <span className="text-xs font-medium text-slate-500">{cfg.unit}</span>
        </div>

        <span id={hintId} className="text-xs text-slate-500 mb-1.5">
          {cfg.helperText}
        </span>

        <input
          ref={(el) => {
            inputRefs.current[cfg.key] = el;
          }}
          id={inputId}
          name={cfg.key}
          type="number"
          inputMode="decimal"
          min={cfg.min}
          max={cfg.max}
          step={cfg.step}
          required
          placeholder={cfg.placeholder}
          value={values[cfg.key]}
          onChange={(e) => handleFieldChange(cfg.key, e.target.value)}
          onBlur={() => handleFieldBlur(cfg.key)}
          aria-invalid={showError ? 'true' : 'false'}
          aria-describedby={showError ? `${hintId} ${errorId}` : hintId}
          className={`w-full min-h-[48px] rounded-xl border px-3.5 py-2.5 text-base font-medium text-slate-900 placeholder:text-slate-400 transition ${
            showError
              ? 'border-red-500 bg-red-50/70 focus:border-red-600'
              : 'border-slate-300 bg-white hover:border-emerald-400 focus:border-emerald-600'
          }`}
        />

        {showError && (
          <p
            id={errorId}
            className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-700"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{fieldError}</span>
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Live Real-World Weather Fetch Card */}
      <section
        aria-label="Live weather sync"
        className="rounded-2xl bg-gradient-to-r from-emerald-900 to-teal-800 text-white p-5 shadow-xs space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              Live Weather Auto-Fill (Open-Meteo API)
            </h2>
            <p className="text-xs text-emerald-100/85 mt-0.5">
              Fetch real-time temperature, humidity, and rainfall for any city or your GPS location.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1">
            <label htmlFor={cityInputId} className="visually-hidden">
              City or district name for live weather
            </label>
            <input
              id={cityInputId}
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCityWeatherFetch();
                }
              }}
              placeholder="Enter city or district (e.g. Pune, Ludhiana, Nagpur)..."
              className="w-full min-h-[44px] rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-sm text-white placeholder:text-emerald-100/60 focus:bg-white/15"
            />
          </div>
          <button
            type="button"
            disabled={isFetchingWeather}
            onClick={handleCityWeatherFetch}
            className="min-h-[44px] rounded-xl bg-white text-emerald-900 hover:bg-emerald-50 disabled:opacity-60 font-semibold text-xs px-4 py-2.5 transition cursor-pointer shrink-0"
          >
            {isFetchingWeather ? 'Fetching...' : 'Fetch City Weather'}
          </button>
          <button
            type="button"
            disabled={isFetchingWeather}
            onClick={handleGpsWeatherFetch}
            className="min-h-[44px] rounded-xl border border-emerald-300/40 bg-emerald-700/50 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-xs px-4 py-2.5 inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Use GPS</span>
          </button>
        </div>

        {weatherStatus && (
          <p
            role="status"
            className={`text-xs rounded-xl px-3 py-2 font-medium ${
              weatherStatus.type === 'ok'
                ? 'bg-emerald-950/40 text-emerald-100 border border-emerald-400/30'
                : 'bg-red-950/50 text-red-100 border border-red-400/40'
            }`}
          >
            {weatherStatus.text}
          </p>
        )}
      </section>

      {/* Dataset-Derived Crop Profiles */}
      {presets.length > 0 && (
        <section
          aria-label="Dataset crop profiles"
          className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Dataset Crop Profiles ({presets.length} Crops)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Mean soil &amp; weather values computed directly from <code className="text-[11px]">crop_recommendation.csv</code>.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {presetBanner && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800"
                >
                  <Sprout className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  {presetBanner}
                </span>
              )}
              {presets.length > 5 && (
                <button
                  type="button"
                  onClick={() => setShowAllPresets((prev) => !prev)}
                  className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                >
                  {showAllPresets ? 'Show Top 5' : `Show All ${presets.length}`}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {(showAllPresets ? presets : presets.slice(0, 5)).map((preset) => {
              const isSelected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left rounded-xl border p-3 transition cursor-pointer ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 bg-slate-50/60 hover:border-emerald-300 hover:bg-emerald-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-sm font-bold text-slate-900">
                      {preset.name}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-emerald-700 mb-1">
                    {preset.badge}
                  </p>
                  <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                    {preset.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Main 7-Input Soil & Weather Form */}
      <form
        aria-labelledby={formHeadingId}
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl bg-white border border-emerald-100 p-5 sm:p-6 shadow-xs space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2
              id={formHeadingId}
              className="text-lg font-bold text-slate-900 flex items-center gap-2"
            >
              <FlaskConical className="h-5 w-5 text-emerald-700" aria-hidden="true" />
              Soil &amp; Weather Parameters
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              All 7 fields are required within validated agronomic ranges.
            </p>
          </div>
        </div>

        <fieldset className="space-y-4">
          <legend className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5 mb-2">
            <Sprout className="h-3.5 w-3.5" aria-hidden="true" />
            Soil Macronutrients (NPK) &amp; pH
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {nutrientFields.map(renderField)}
          </div>
        </fieldset>

        <fieldset className="space-y-4 pt-2 border-t border-slate-100">
          <legend className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5 mb-2 pt-2">
            <CloudRain className="h-3.5 w-3.5" aria-hidden="true" />
            Ambient Climate &amp; Rainfall
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {climateFields.map(renderField)}
          </div>
        </fieldset>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-sm px-6 py-3 shadow-sm shadow-emerald-900/15 inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Sprout className="h-4 w-4" aria-hidden="true" />
            <span>{isSubmitting ? 'Running ML Model...' : 'Get Recommendation'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="min-h-[48px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm px-5 py-3 inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </form>
    </div>
  );
}
