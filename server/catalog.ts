import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  fitScaler,
  predictGaussianNB,
  predictRandomForest,
  trainGaussianNB,
  trainRandomForest,
  transformWithScaler,
  type FeatureVector,
  type SerializedRandomForest,
} from '../ml/random-forest.ts';
import { getCropProfile } from '../src/config/cropRules.ts';
import type {
  CropCatalogItem,
  CropCategory,
  CropPreset,
  CropSeason,
  ExternalCropLookupResult,
  ModelMetricsSummary,
} from '../src/types/crop.ts';

interface CropTaxonomyMeta {
  category: CropCategory;
  season: CropSeason;
  duration: string;
  description: string;
  soilTexture: string;
  expectedYield: string;
}

const CROP_TAXONOMY: Record<string, CropTaxonomyMeta> = {
  rice: {
    category: 'Cereal',
    season: 'Kharif',
    duration: '115 – 145 days',
    description: 'High-yield staple grain thriving in standing water, warm humid climate, and clayey alluvial soil.',
    soilTexture: 'Heavy clayey to silty clay loam with high water-holding capacity',
    expectedYield: '4.5 – 6.5 tonnes/ha',
  },
  maize: {
    category: 'Cereal',
    season: 'Kharif',
    duration: '95 – 115 days',
    description: 'Versatile warm-season cereal sensitive to waterlogging, suited to deep fertile loams.',
    soilTexture: 'Deep, well-drained sandy loam to silt loam',
    expectedYield: '5.0 – 7.5 tonnes/ha',
  },
  chickpea: {
    category: 'Pulses',
    season: 'Rabi',
    duration: '95 – 110 days',
    description: 'Cool-season legume with natural nitrogen fixation capability, drought tolerance, and high protein.',
    soilTexture: 'Well-drained light to medium loam free of excess salinity',
    expectedYield: '1.8 – 2.6 tonnes/ha',
  },
  kidneybeans: {
    category: 'Pulses',
    season: 'Rabi',
    duration: '100 – 125 days',
    description: 'High-value protein pulse requiring responsive starter nitrogen and moderate cool temperatures.',
    soilTexture: 'Friable loam rich in organic humus',
    expectedYield: '1.6 – 2.4 tonnes/ha',
  },
  pigeonpeas: {
    category: 'Pulses',
    season: 'Kharif',
    duration: '150 – 180 days',
    description: 'Deep-rooted pulse with strong drought resistance, excellent for soil amelioration.',
    soilTexture: 'Deep well-drained sandy loam to medium black soil',
    expectedYield: '1.8 – 2.5 tonnes/ha',
  },
  mothbeans: {
    category: 'Pulses',
    season: 'Kharif',
    duration: '70 – 90 days',
    description: 'Extremely drought-hardy arid-zone legume ideal for sandy soils and low rainfall.',
    soilTexture: 'Light sandy to arid desert loam',
    expectedYield: '0.8 – 1.4 tonnes/ha',
  },
  mungbean: {
    category: 'Pulses',
    season: 'Zaid',
    duration: '60 – 75 days',
    description: 'Short-duration green gram pulse suited to warm humid summer or Kharif windows.',
    soilTexture: 'Well-drained loamy to sandy loam soil',
    expectedYield: '1.0 – 1.5 tonnes/ha',
  },
  blackgram: {
    category: 'Pulses',
    season: 'Kharif',
    duration: '75 – 90 days',
    description: 'Nutrient-rich pulse fixing atmospheric nitrogen in moderately moist loamy soils.',
    soilTexture: 'Fertile clay loam to medium loam with good drainage',
    expectedYield: '1.1 – 1.6 tonnes/ha',
  },
  lentil: {
    category: 'Pulses',
    season: 'Rabi',
    duration: '100 – 120 days',
    description: 'Hardy cool-season pulse tolerating mild frost while fixing atmospheric nitrogen.',
    soilTexture: 'Light to medium loam with good drainage',
    expectedYield: '1.3 – 1.9 tonnes/ha',
  },
  pomegranate: {
    category: 'Fruit',
    season: 'Perennial',
    duration: '150 – 180 days (fruit set to harvest)',
    description: 'Semi-arid fruit orchard crop prized for drought resilience and high potassium response.',
    soilTexture: 'Deep loamy to medium black well-drained soil',
    expectedYield: '12 – 18 tonnes/ha',
  },
  banana: {
    category: 'Fruit',
    season: 'Year-round',
    duration: '11 – 13 months',
    description: 'Heavy-feeding tropical fruit crop requiring high potassium, warm humidity, and steady moisture.',
    soilTexture: 'Deep, rich loamy soil with excellent drainage',
    expectedYield: '55 – 75 tonnes/ha',
  },
  mango: {
    category: 'Fruit',
    season: 'Perennial',
    duration: '110 – 140 days (flowering to harvest)',
    description: 'Tropical orchard tree thriving in warm climates with a distinct dry pre-flowering spell.',
    soilTexture: 'Deep well-drained alluvial or lateritic loam',
    expectedYield: '10 – 16 tonnes/ha',
  },
  grapes: {
    category: 'Fruit',
    season: 'Perennial',
    duration: '130 – 150 days (pruning to harvest)',
    description: 'High-value vine crop requiring high phosphorus & potassium and controlled drip moisture.',
    soilTexture: 'Well-drained sandy loam to medium clay loam',
    expectedYield: '22 – 32 tonnes/ha',
  },
  watermelon: {
    category: 'Fruit',
    season: 'Zaid',
    duration: '80 – 100 days',
    description: 'Fast-growing warm-season cucurbit vine requiring sunny days and well-drained sandy loam.',
    soilTexture: 'Well-drained sandy or riverbed loam',
    expectedYield: '25 – 40 tonnes/ha',
  },
  muskmelon: {
    category: 'Fruit',
    season: 'Zaid',
    duration: '75 – 95 days',
    description: 'Warm dry-season melon thriving in low rainfall, sunny weather, and light aerated soils.',
    soilTexture: 'Sandy loam rich in organic compost',
    expectedYield: '18 – 26 tonnes/ha',
  },
  apple: {
    category: 'Fruit',
    season: 'Perennial',
    duration: '135 – 180 days (blossom to harvest)',
    description: 'Temperate orchard fruit requiring winter chilling hours and cool humid hillside summers.',
    soilTexture: 'Deep well-drained loamy hill soil',
    expectedYield: '15 – 25 tonnes/ha',
  },
  orange: {
    category: 'Fruit',
    season: 'Perennial',
    duration: '240 – 270 days',
    description: 'Subtropical citrus crop suited to humid conditions and aerated neutral-to-mildly-acidic soils.',
    soilTexture: 'Deep, well-aerated loamy soil free of hardpan',
    expectedYield: '18 – 28 tonnes/ha',
  },
  papaya: {
    category: 'Fruit',
    season: 'Year-round',
    duration: '9 – 11 months to first harvest',
    description: 'Fast-fruiting tropical crop needing warm humid air and strictly non-waterlogged soil.',
    soilTexture: 'Rich, friable, well-drained sandy loam',
    expectedYield: '45 – 65 tonnes/ha',
  },
  coconut: {
    category: 'Plantation',
    season: 'Perennial',
    duration: 'Perennial (12-month nut cycle)',
    description: 'Coastal and tropical palm thriving in high humidity, warm temperatures, and generous rainfall.',
    soilTexture: 'Coastal sandy loam, red loam, or laterite soil',
    expectedYield: '10,000 – 14,000 nuts/ha/year',
  },
  cotton: {
    category: 'Cash / Fiber',
    season: 'Kharif',
    duration: '150 – 180 days',
    description: 'Warm-season fiber crop flourishing in deep black or alluvial soils with high nitrogen.',
    soilTexture: 'Deep black vertisol or fertile alluvial loam',
    expectedYield: '2.5 – 3.8 tonnes/ha',
  },
  jute: {
    category: 'Cash / Fiber',
    season: 'Kharif',
    duration: '120 – 135 days',
    description: 'Eco-friendly bast fiber crop flourishing in warm humid river deltas and continuous rainfall.',
    soilTexture: 'New alluvial sandy loam or silty riverine plains',
    expectedYield: '2.5 – 3.5 tonnes/ha',
  },
  coffee: {
    category: 'Plantation',
    season: 'Perennial',
    duration: 'Perennial (3–4 years to first harvest)',
    description: 'Shade-grown tropical plantation crop thriving on undulating slopes with humus-rich loam.',
    soilTexture: 'Rich, humus-laden, slightly acidic forest loam',
    expectedYield: '1.0 – 1.8 tonnes/ha',
  },
};

interface CropAccumulator {
  count: number;
  n: number[];
  p: number[];
  k: number[];
  temp: number[];
  humidity: number[];
  ph: number[];
  rainfall: number[];
}

function stats(arr: number[]) {
  const min = Math.min(...arr);
  const max = Math.max(...arr);
  const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
  return { min, max, avg };
}

/**
 * Dynamically aggregates all 22 crops and dataset-centroid presets directly from
 * `server/data/crop_recommendation.csv` (zero hardcoded numbers in frontend).
 */
export function buildDatasetCatalogAndPresets(): {
  crops: CropCatalogItem[];
  presets: CropPreset[];
} {
  const csvPath = resolve(process.cwd(), 'server', 'data', 'crop_recommendation.csv');
  const lines = readFileSync(csvPath, 'utf8').trim().split(/\r?\n/);

  const groups = new Map<string, CropAccumulator>();

  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',').map((s) => s.trim());
    if (parts.length !== 8) continue;
    const [n, p, k, temp, hum, ph, rain] = parts.slice(0, 7).map(Number);
    const label = parts[7].toLowerCase();
    if (!label || [n, p, k, temp, hum, ph, rain].some((v) => !Number.isFinite(v))) continue;

    let acc = groups.get(label);
    if (!acc) {
      acc = { count: 0, n: [], p: [], k: [], temp: [], humidity: [], ph: [], rainfall: [] };
      groups.set(label, acc);
    }
    acc.count++;
    acc.n.push(n);
    acc.p.push(p);
    acc.k.push(k);
    acc.temp.push(temp);
    acc.humidity.push(hum);
    acc.ph.push(ph);
    acc.rainfall.push(rain);
  }

  const crops: CropCatalogItem[] = [];
  const presets: CropPreset[] = [];

  for (const [label, acc] of groups.entries()) {
    const profile = getCropProfile(label);
    const meta = CROP_TAXONOMY[label] ?? {
      category: 'Cereal',
      season: 'Kharif',
      duration: '90 – 120 days',
      description: 'Calibrated agronomic crop profile derived from dataset samples.',
      soilTexture: 'Well-drained fertile loam',
      expectedYield: '2.5 – 4.0 tonnes/ha',
    };

    const sN = stats(acc.n);
    const sP = stats(acc.p);
    const sK = stats(acc.k);
    const sT = stats(acc.temp);
    const sH = stats(acc.humidity);
    const sPh = stats(acc.ph);
    const sR = stats(acc.rainfall);

    crops.push({
      id: label,
      name: profile.displayName,
      scientificName: profile.scientificName,
      category: meta.category,
      season: meta.season,
      duration: meta.duration,
      description: meta.description,
      optimalNpk: `${Math.round(sN.avg)} : ${Math.round(sP.avg)} : ${Math.round(sK.avg)}`,
      optimalTemp: Number(sT.avg.toFixed(1)),
      tempTolerance: `${sT.min.toFixed(1)}°C – ${sT.max.toFixed(1)}°C`,
      phRange: `${sPh.min.toFixed(1)} – ${sPh.max.toFixed(1)}`,
      optimalPh: Number(sPh.avg.toFixed(1)),
      optimalRainfall: Math.round(sR.avg),
      rainfallRange: `${Math.round(sR.min)} – ${Math.round(sR.max)} mm`,
      soilTexture: meta.soilTexture,
      expectedYield: meta.expectedYield,
      sampleCount: acc.count,
      guidance: profile.guidance,
    });

    presets.push({
      id: label,
      name: profile.displayName,
      badge: `${meta.season} • ${acc.count} dataset rows`,
      subtitle: `Dataset avg: N ${Math.round(sN.avg)}, P ${Math.round(sP.avg)}, K ${Math.round(sK.avg)}, ${sT.avg.toFixed(1)}°C, Hum ${Math.round(sH.avg)}%, pH ${sPh.avg.toFixed(1)}, Rain ${Math.round(sR.avg)}mm`,
      values: {
        nitrogen: Math.round(sN.avg),
        phosphorus: Math.round(sP.avg),
        potassium: Math.round(sK.avg),
        temperature: Number(sT.avg.toFixed(1)),
        humidity: Math.round(sH.avg),
        ph: Number(sPh.avg.toFixed(1)),
        rainfall: Math.round(sR.avg),
      },
    });
  }

  crops.sort((a, b) => a.name.localeCompare(b.name));
  presets.sort((a, b) => a.name.localeCompare(b.name));

  return { crops, presets };
}

const CROP_ALIASES: Record<string, string[]> = {
  rice: ['paddy', 'dhan', 'chawal', 'oryza'],
  maize: ['corn', 'makka', 'bhutta', 'zea'],
  chickpea: ['chana', 'gram', 'bengal gram', 'garbanzo'],
  kidneybeans: ['rajma', 'kidney bean', 'beans'],
  pigeonpeas: ['arhar', 'tur', 'toor', 'red gram'],
  mothbeans: ['moth', 'matki'],
  mungbean: ['moong', 'mung', 'green gram'],
  blackgram: ['urad', 'black gram', 'masha'],
  lentil: ['masoor', 'dal'],
  pomegranate: ['anar', 'punica'],
  banana: ['kela', 'plantain', 'musa'],
  mango: ['aam', 'mangifera'],
  grapes: ['angoor', 'grape', 'vitis'],
  watermelon: ['tarbooj', 'tarbuz', 'citrullus'],
  muskmelon: ['kharbooja', 'kharbuja', 'melon', 'cantaloupe'],
  apple: ['seb', 'malus'],
  orange: ['santra', 'narangi', 'citrus'],
  papaya: ['papita', 'pawpaw'],
  coconut: ['nariyal', 'cocos'],
  cotton: ['kapas', 'rui', 'gossypium'],
  jute: ['pat', 'golden fiber', 'corchorus'],
  coffee: ['coffea', 'arabica', 'robusta'],
};

export function filterDatasetCrops(
  crops: CropCatalogItem[],
  query: string
): CropCatalogItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return crops;

  return crops.filter((crop) => {
    const aliases = CROP_ALIASES[crop.id] ?? [];
    return (
      crop.id.includes(q) ||
      crop.name.toLowerCase().includes(q) ||
      crop.scientificName.toLowerCase().includes(q) ||
      crop.category.toLowerCase().includes(q) ||
      crop.season.toLowerCase().includes(q) ||
      crop.description.toLowerCase().includes(q) ||
      aliases.some((alias) => alias.includes(q) || q.includes(alias))
    );
  });
}

/**
 * Live botanical lookup via Wikipedia REST API when a user searches for any crop
 * outside the 22-crop ML dataset (e.g., Wheat, Tomato, Potato, Sugarcane, Soybean).
 */
export async function lookupExternalCrop(
  rawQuery: string
): Promise<ExternalCropLookupResult | null> {
  const clean = rawQuery.trim();
  if (clean.length < 2) return null;

  const headers = {
    'User-Agent': 'SmartCropAI/2.0 (https://smart-crop-ai-9gm2.onrender.com)',
  };

  const fetchSummary = async (title: string) => {
    const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
      title.replace(/\s+/g, '_')
    )}`;
    const sumRes = await fetch(summaryUrl, {
      headers,
      signal: AbortSignal.timeout(8000),
    });
    if (!sumRes.ok) return null;
    const sumJson = (await sumRes.json()) as {
      type?: string;
      title?: string;
      description?: string;
      extract?: string;
      thumbnail?: { source?: string };
      content_urls?: { desktop?: { page?: string } };
    };
    if (!sumJson.title || !sumJson.extract || sumJson.type === 'disambiguation') {
      return null;
    }
    return sumJson;
  };

  try {
    // 1. Try direct title match first (e.g. "wheat" -> "Wheat", "tomato" -> "Tomato")
    const titled = clean.charAt(0).toUpperCase() + clean.slice(1);
    let sumJson = await fetchSummary(titled);

    // 2. Fall back to Wikipedia search for partial/misspelled queries
    if (!sumJson) {
      const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        clean
      )}&srlimit=5&format=json`;
      const searchRes = await fetch(searchUrl, {
        headers,
        signal: AbortSignal.timeout(8000),
      });
      if (searchRes.ok) {
        const searchJson = (await searchRes.json()) as {
          query?: { search?: Array<{ title: string }> };
        };
        const hits = searchJson.query?.search ?? [];
        const bestHit =
          hits.find((h) => h.title.toLowerCase() !== 'crop') ?? hits[0];
        if (bestHit?.title) {
          sumJson = await fetchSummary(bestHit.title);
        }
      }
    }

    if (!sumJson || !sumJson.title || !sumJson.extract) return null;

    return {
      title: sumJson.title,
      description: sumJson.description ?? 'Botanical & Agricultural Reference',
      extract: sumJson.extract,
      thumbnailUrl: sumJson.thumbnail?.source,
      sourceUrl:
        sumJson.content_urls?.desktop?.page ??
        `https://en.wikipedia.org/wiki/${encodeURIComponent(sumJson.title)}`,
      inMlDataset: false,
    };
  } catch {
    return null;
  }
}

/**
 * Runs a live stratified 80/20 train/test evaluation on `crop_recommendation.csv`
 * and returns fresh Random Forest + GaussianNB metrics + updated forest model.
 */
export function evaluateAndTrainFromCsv(): {
  model: SerializedRandomForest;
  metrics: ModelMetricsSummary;
} {
  const csvPath = resolve(process.cwd(), 'server', 'data', 'crop_recommendation.csv');
  const lines = readFileSync(csvPath, 'utf8').trim().split(/\r?\n/);
  const rows: Array<{ features: FeatureVector; label: string }> = [];

  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',').map((s) => s.trim());
    if (parts.length !== 8 || !parts[7]) continue;
    const nums = parts.slice(0, 7).map(Number);
    if (nums.some((n) => !Number.isFinite(n))) continue;
    rows.push({ features: nums as FeatureVector, label: parts[7].toLowerCase() });
  }

  const classes = Array.from(new Set(rows.map((r) => r.label))).sort();
  const classToIdx = new Map(classes.map((c, idx) => [c, idx]));

  const byLabel = new Map<string, typeof rows>();
  for (const row of rows) {
    const arr = byLabel.get(row.label) ?? [];
    arr.push(row);
    byLabel.set(row.label, arr);
  }

  const train: typeof rows = [];
  const test: typeof rows = [];
  for (const group of byLabel.values()) {
    const copy = [...group].sort(() => Math.random() - 0.5);
    const testCount = Math.max(1, Math.round(copy.length * 0.2));
    test.push(...copy.slice(0, testCount));
    train.push(...copy.slice(testCount));
  }

  const XTrain = train.map((r) => r.features);
  const yTrain = train.map((r) => classToIdx.get(r.label)!);
  const XTest = test.map((r) => r.features);
  const yTest = test.map((r) => r.label);

  const scaler = fitScaler(XTrain);
  const nb = trainGaussianNB(transformWithScaler(XTrain, scaler), yTrain, classes);
  const nbPreds = transformWithScaler(XTest, scaler).map((x) => predictGaussianNB(nb, x).label);

  const featureNames = ['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall'];
  const rfEval = trainRandomForest(XTrain, yTrain, classes, featureNames, {
    nTrees: 35,
    maxDepth: 14,
    minSamplesSplit: 4,
    seed: Date.now() % 100000,
  });

  const t0 = performance.now();
  const rfPreds = XTest.map((x) => predictRandomForest(rfEval, x).label);
  const avgInferenceMs = Number(((performance.now() - t0) / XTest.length).toFixed(3));

  const calc = (preds: string[]) => {
    let correct = 0;
    for (let i = 0; i < yTest.length; i++) if (preds[i] === yTest[i]) correct++;
    let f1Sum = 0;
    for (const cls of classes) {
      let tp = 0;
      let fp = 0;
      let fn = 0;
      for (let i = 0; i < yTest.length; i++) {
        if (preds[i] === cls && yTest[i] === cls) tp++;
        else if (preds[i] === cls && yTest[i] !== cls) fp++;
        else if (preds[i] !== cls && yTest[i] === cls) fn++;
      }
      const p = tp + fp === 0 ? 0 : tp / (tp + fp);
      const r = tp + fn === 0 ? 0 : tp / (tp + fn);
      f1Sum += p + r === 0 ? 0 : (2 * p * r) / (p + r);
    }
    return {
      accuracy: Number(((correct / yTest.length) * 100).toFixed(2)),
      macroF1: Number(((f1Sum / classes.length) * 100).toFixed(2)),
      correct,
      total: yTest.length,
    };
  };

  const nbMetrics = calc(nbPreds);
  const rfMetrics = calc(rfPreds);

  const finalModel = trainRandomForest(
    rows.map((r) => r.features),
    rows.map((r) => classToIdx.get(r.label)!),
    classes,
    featureNames,
    { nTrees: 35, maxDepth: 14, minSamplesSplit: 4, seed: Date.now() % 100000 }
  );

  const metrics: ModelMetricsSummary = {
    datasetPath: 'server/data/crop_recommendation.csv',
    totalRows: rows.length,
    cropClasses: classes.length,
    trainRows: train.length,
    testRows: test.length,
    trainedAt: new Date().toISOString(),
    models: {
      baselineGaussianNB: { accuracy: nbMetrics.accuracy, macroF1: nbMetrics.macroF1 },
      primaryRandomForest: {
        accuracy: rfMetrics.accuracy,
        macroF1: rfMetrics.macroF1,
        correct: rfMetrics.correct,
        total: rfMetrics.total,
        nTrees: finalModel.nTrees,
        avgInferenceMs,
      },
    },
  };

  writeFileSync(resolve(process.cwd(), 'server', 'data', 'crop-rf-model.json'), JSON.stringify(finalModel));
  writeFileSync(resolve(process.cwd(), 'server', 'data', 'model-metrics.json'), JSON.stringify(metrics, null, 2));

  return { model: finalModel, metrics };
}
