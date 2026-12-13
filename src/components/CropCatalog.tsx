import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Droplets,
  Scale,
  Search,
  Thermometer,
  X,
} from 'lucide-react';
import { RECOMMENDATION_DISCLAIMER } from '../config/cropRules';
import type { CropCatalogItem, CropCategory, CropSeason } from '../types/crop';

const CATEGORIES: Array<'All' | CropCategory> = [
  'All',
  'Cereal',
  'Pulses',
  'Cash / Fiber',
  'Fruit',
  'Plantation',
];

const SEASONS: Array<'All' | CropSeason> = [
  'All',
  'Kharif',
  'Rabi',
  'Zaid',
  'Perennial',
  'Year-round',
];

interface CropCatalogProps {
  crops: CropCatalogItem[];
  isLoading?: boolean;
}

export function CropCatalog({ crops, isLoading = false }: CropCatalogProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | CropCategory>('All');
  const [season, setSeason] = useState<'All' | CropSeason>('All');
  const [compareIds, setCompareIds] = useState<string[]>(['rice', 'cotton']);
  const [activeCrop, setActiveCrop] = useState<CropCatalogItem | null>(null);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const dialogTitleId = useId();
  const searchId = useId();
  const compareCaptionId = useId();

  const filteredCrops = useMemo(() => {
    const q = query.trim().toLowerCase();
    return crops.filter((crop) => {
      if (category !== 'All' && crop.category !== category) return false;
      if (season !== 'All' && crop.season !== season) return false;
      if (!q) return true;
      return (
        crop.name.toLowerCase().includes(q) ||
        crop.scientificName.toLowerCase().includes(q) ||
        crop.description.toLowerCase().includes(q)
      );
    });
  }, [crops, query, category, season]);

  const comparedCrops = useMemo(
    () =>
      compareIds
        .map((id) => crops.find((c) => c.id === id))
        .filter((c): c is CropCatalogItem => Boolean(c)),
    [crops, compareIds]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const openGuidance = (crop: CropCatalogItem) => {
    setActiveCrop(crop);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeCrop && !dialog.open) {
      dialog.showModal();
    } else if (!activeCrop && dialog.open) {
      dialog.close();
    }
  }, [activeCrop]);

  // Progressive enhancement fallback for browsers lacking <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <div className="space-y-6 animate-fade-slide-up">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Crop Knowledge Base &amp; Comparison
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Live dataset averages &amp; tolerance ranges computed across {crops.length} crops in{' '}
          <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">crop_recommendation.csv</code>, or compare up to 3 crops side-by-side.
        </p>
      </div>

      {/* Search & Filter Card */}
      <section className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900">
              Benchmark Catalog Filter
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-slate-600">
              {compareIds.length}/3 selected for compare
            </span>
            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Clear Selection
              </button>
            )}
          </div>
        </div>

        <search>
          <form onSubmit={(e) => e.preventDefault()} className="space-y-3">
            <div className="relative">
              <label htmlFor={searchId} className="visually-hidden">
                Search crops by name, scientific designation, or characteristics
              </label>
              <Search
                className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id={searchId}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by crop name, scientific designation, or characteristics..."
                className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 hover:border-emerald-400 focus:border-emerald-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
                Category:
              </span>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  aria-pressed={category === cat}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    category === cat
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
                Season:
              </span>
              {SEASONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeason(s)}
                  aria-pressed={season === s}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    season === s
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </form>
        </search>
      </section>

      {/* Side-by-Side Comparison Matrix */}
      {comparedCrops.length > 0 && (
        <section className="rounded-2xl bg-white border border-emerald-200 shadow-xs overflow-hidden">
          <div className="bg-emerald-800 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <h2
              id={compareCaptionId}
              className="text-sm font-bold uppercase tracking-wider flex items-center gap-2"
            >
              <Scale className="h-4 w-4" aria-hidden="true" />
              Side-by-Side Agronomic Comparison ({comparedCrops.length}{' '}
              {comparedCrops.length === 1 ? 'Crop' : 'Crops'})
            </h2>
            <span className="text-xs text-emerald-100">
              Select up to 3 crops below to contrast thresholds
            </span>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby={compareCaptionId}
            className="overflow-x-auto"
          >
            <table className="w-full text-left border-collapse text-sm">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th scope="col" className="px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase">
                    Agronomic Benchmark
                  </th>
                  {comparedCrops.map((crop) => (
                    <th key={crop.id} scope="col" className="px-5 py-3.5 min-w-[200px]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-bold text-emerald-800 block">
                            {crop.name}
                          </span>
                          <span className="text-xs italic font-normal text-slate-500">
                            {crop.scientificName}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCompare(crop.id)}
                          aria-label={`Remove ${crop.name} from comparison`}
                          className="rounded-md p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <th scope="row" className="px-5 py-3 font-medium text-slate-600">
                    Category &amp; Season
                  </th>
                  {comparedCrops.map((c) => (
                    <td key={c.id} className="px-5 py-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 mr-1.5">
                        {c.category}
                      </span>
                      <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                        {c.season}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="px-5 py-3 font-medium text-slate-600">
                    Growth Duration
                  </th>
                  {comparedCrops.map((c) => (
                    <td key={c.id} className="px-5 py-3">{c.duration}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="px-5 py-3 font-medium text-slate-600">
                    Ideal N : P : K (kg/ha)
                  </th>
                  {comparedCrops.map((c) => (
                    <td key={c.id} className="px-5 py-3 font-bold text-slate-900">
                      {c.optimalNpk}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="px-5 py-3 font-medium text-slate-600">
                    Optimal Temperature
                  </th>
                  {comparedCrops.map((c) => (
                    <td key={c.id} className="px-5 py-3">
                      <span className="font-semibold text-slate-900">{c.optimalTemp}°C</span>
                      <span className="block text-xs text-slate-500">
                        Tolerance: {c.tempTolerance}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="px-5 py-3 font-medium text-slate-600">
                    Rainfall Demand
                  </th>
                  {comparedCrops.map((c) => (
                    <td key={c.id} className="px-5 py-3">
                      <span className="font-semibold text-slate-900">{c.optimalRainfall} mm</span>
                      <span className="block text-xs text-slate-500">
                        Range: {c.rainfallRange}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="px-5 py-3 font-medium text-slate-600">
                    Soil pH Sweet Spot
                  </th>
                  {comparedCrops.map((c) => (
                    <td key={c.id} className="px-5 py-3">
                      <span className="font-semibold text-slate-900">{c.optimalPh} pH</span>
                      <span className="block text-xs text-slate-500">
                        Limits: {c.phRange}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="px-5 py-3 font-medium text-slate-600">
                    Ideal Soil Texture
                  </th>
                  {comparedCrops.map((c) => (
                    <td key={c.id} className="px-5 py-3 text-xs leading-relaxed">
                      {c.soilTexture}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row" className="px-5 py-3 font-medium text-slate-600">
                    Expected Yield
                  </th>
                  {comparedCrops.map((c) => (
                    <td key={c.id} className="px-5 py-3 text-xs font-semibold text-emerald-700">
                      {c.expectedYield}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Crop Cards Grid */}
      <section aria-label="Crop knowledge cards" className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredCrops.map((crop) => {
          const isCompared = compareIds.includes(crop.id);
          return (
            <article
              key={crop.id}
              className={`rounded-2xl bg-white border p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between ${
                isCompared ? 'border-emerald-500 ring-1 ring-emerald-500/20' : 'border-emerald-100'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{crop.name}</h3>
                    <p className="text-xs italic text-slate-500">{crop.scientificName}</p>
                  </div>

                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isCompared}
                      onChange={() => toggleCompare(crop.id)}
                      className="h-4 w-4 rounded accent-emerald-700 cursor-pointer"
                    />
                    Compare
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 mb-3">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    {crop.category}
                  </span>
                  <span className="rounded-md bg-emerald-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                    Season: {crop.season}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 ml-1">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    {crop.duration}
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {crop.description}
                </p>

                <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs mb-4">
                  <div>
                    <span className="text-slate-500 block text-[11px]">N-P-K (opt)</span>
                    <span className="font-bold text-slate-900">{crop.optimalNpk}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 flex items-center gap-1 text-[11px]">
                      <Thermometer className="h-3 w-3" aria-hidden="true" />
                      Temp (opt)
                    </span>
                    <span className="font-bold text-slate-900">{crop.optimalTemp}°C</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">pH Range</span>
                    <span className="font-bold text-slate-900">{crop.phRange}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 flex items-center gap-1 text-[11px]">
                      <Droplets className="h-3 w-3" aria-hidden="true" />
                      Rain (opt)
                    </span>
                    <span className="font-bold text-slate-900">{crop.optimalRainfall} mm</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openGuidance(crop)}
                className="w-full min-h-[42px] rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/70 text-emerald-900 text-xs font-bold px-4 py-2.5 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Agronomic Guidance</span>
              </button>
            </article>
          );
        })}

        {isLoading ? (
          <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading 22-crop dataset catalog from backend...
          </div>
        ) : (
          filteredCrops.length === 0 && (
            <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No crops match your current search or filter. Try clearing filters.
            </div>
          )
        )}
      </section>

      {/* Native <dialog> Modal for Agronomic Guidance */}
      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        {...({ closedby: 'any' } as Record<string, string>)}
        onClose={() => {
          if (dialogRef.current) {
            dialogRef.current.returnValue = '';
          }
          setActiveCrop(null);
        }}
        className="m-auto w-[min(92vw,40rem)] max-h-[85dvh] rounded-2xl border border-emerald-200 bg-white p-0 shadow-2xl overflow-hidden"
      >
        {activeCrop && (
          <div className="flex flex-col max-h-[85dvh]">
            <div className="bg-emerald-800 text-white px-6 py-4 flex items-start justify-between gap-4">
              <div>
                <h1 id={dialogTitleId} className="text-xl font-bold">
                  {activeCrop.name} — Agronomic Guidance
                </h1>
                <p className="text-xs italic text-emerald-100 mt-0.5">
                  {activeCrop.scientificName} • {activeCrop.season} ({activeCrop.duration})
                </p>
              </div>
              <button
                type="button"
                autoFocus
                onClick={() => dialogRef.current?.close()}
                aria-label="Close guidance dialog"
                className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/15 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-sm text-slate-700">
              <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3.5 text-xs">
                <p className="font-bold text-emerald-900">
                  Ideal Soil Texture &amp; Yield Potential
                </p>
                <p className="mt-1 text-slate-700">{activeCrop.soilTexture}</p>
                <p className="mt-1 font-semibold text-emerald-800">
                  Expected Yield: {activeCrop.expectedYield}
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    Sowing &amp; Establishment
                  </h2>
                  <p className="mt-1 leading-relaxed">{activeCrop.guidance.sowing}</p>
                </div>
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    Irrigation Schedule
                  </h2>
                  <p className="mt-1 leading-relaxed">{activeCrop.guidance.irrigation}</p>
                </div>
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    Fertilizer Plan
                  </h2>
                  <p className="mt-1 leading-relaxed">{activeCrop.guidance.fertilizer}</p>
                </div>
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    Soil &amp; Field Care
                  </h2>
                  <p className="mt-1 leading-relaxed">{activeCrop.guidance.soilCare}</p>
                </div>
              </div>

              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 font-medium">
                {RECOMMENDATION_DISCLAIMER}
              </p>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
