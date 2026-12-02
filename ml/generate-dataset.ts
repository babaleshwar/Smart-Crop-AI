import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

/**
 * Generates an agronomically calibrated 22-crop dataset (2,200 rows, 100 per crop)
 * matching the standard 8-column Crop Recommendation schema:
 *   N, P, K, temperature, humidity, ph, rainfall, label
 *
 * You can also replace `server/data/crop_recommendation.csv` with any standard
 * Kaggle Crop_recommendation.csv file and run `npm run train:ml` to retrain.
 */

interface CropProfile {
  label: string;
  n: [number, number];
  p: [number, number];
  k: [number, number];
  temp: [number, number];
  humidity: [number, number];
  ph: [number, number];
  rainfall: [number, number];
}

const CROP_PROFILES: CropProfile[] = [
  { label: 'rice', n: [60, 99], p: [35, 60], k: [35, 45], temp: [20.0, 27.0], humidity: [78.0, 85.0], ph: [5.5, 7.2], rainfall: [180.0, 295.0] },
  { label: 'maize', n: [60, 100], p: [35, 60], k: [15, 25], temp: [18.0, 26.5], humidity: [55.0, 74.0], ph: [5.5, 7.0], rainfall: [60.0, 110.0] },
  { label: 'chickpea', n: [20, 60], p: [55, 80], k: [75, 85], temp: [17.0, 21.0], humidity: [14.0, 25.0], ph: [6.0, 8.4], rainfall: [65.0, 95.0] },
  { label: 'kidneybeans', n: [10, 40], p: [55, 80], k: [15, 25], temp: [15.5, 24.5], humidity: [18.0, 25.0], ph: [5.5, 6.2], rainfall: [60.0, 145.0] },
  { label: 'pigeonpeas', n: [10, 40], p: [55, 80], k: [15, 25], temp: [18.5, 36.0], humidity: [30.0, 69.0], ph: [5.0, 7.4], rainfall: [90.0, 195.0] },
  { label: 'mothbeans', n: [10, 40], p: [35, 60], k: [15, 25], temp: [24.0, 32.0], humidity: [40.0, 65.0], ph: [4.5, 8.4], rainfall: [30.0, 75.0] },
  { label: 'mungbean', n: [10, 40], p: [35, 60], k: [15, 25], temp: [27.0, 30.0], humidity: [80.0, 90.0], ph: [6.2, 7.2], rainfall: [36.0, 60.0] },
  { label: 'blackgram', n: [20, 60], p: [55, 80], k: [15, 25], temp: [25.0, 35.0], humidity: [60.0, 70.0], ph: [6.5, 7.8], rainfall: [60.0, 76.0] },
  { label: 'lentil', n: [10, 40], p: [55, 80], k: [15, 25], temp: [18.0, 29.5], humidity: [60.0, 70.0], ph: [5.9, 7.8], rainfall: [35.0, 55.0] },
  { label: 'pomegranate', n: [10, 40], p: [5, 30], k: [35, 45], temp: [18.0, 25.0], humidity: [85.0, 95.0], ph: [5.5, 7.2], rainfall: [102.0, 113.0] },
  { label: 'banana', n: [80, 120], p: [70, 95], k: [45, 55], temp: [25.0, 30.0], humidity: [75.0, 85.0], ph: [5.5, 6.5], rainfall: [90.0, 120.0] },
  { label: 'mango', n: [10, 40], p: [15, 40], k: [25, 35], temp: [27.0, 36.0], humidity: [45.0, 55.0], ph: [4.5, 6.9], rainfall: [89.0, 101.0] },
  { label: 'grapes', n: [10, 40], p: [120, 145], k: [185, 200], temp: [10.0, 41.0], humidity: [80.0, 84.0], ph: [5.5, 6.5], rainfall: [65.0, 75.0] },
  { label: 'watermelon', n: [80, 120], p: [5, 30], k: [45, 55], temp: [24.0, 27.0], humidity: [80.0, 90.0], ph: [6.0, 7.0], rainfall: [40.0, 60.0] },
  { label: 'muskmelon', n: [80, 120], p: [5, 30], k: [45, 55], temp: [27.0, 30.0], humidity: [90.0, 95.0], ph: [6.0, 6.8], rainfall: [20.0, 30.0] },
  { label: 'apple', n: [10, 40], p: [120, 145], k: [185, 200], temp: [21.0, 24.0], humidity: [90.0, 95.0], ph: [5.5, 6.5], rainfall: [100.0, 125.0] },
  { label: 'orange', n: [10, 40], p: [5, 30], k: [5, 15], temp: [10.0, 35.0], humidity: [90.0, 95.0], ph: [6.0, 8.0], rainfall: [100.0, 120.0] },
  { label: 'papaya', n: [30, 70], p: [45, 70], k: [45, 55], temp: [23.0, 44.0], humidity: [90.0, 95.0], ph: [6.5, 7.0], rainfall: [40.0, 245.0] },
  { label: 'coconut', n: [10, 40], p: [5, 30], k: [25, 35], temp: [25.0, 30.0], humidity: [90.0, 100.0], ph: [5.5, 6.5], rainfall: [130.0, 225.0] },
  { label: 'cotton', n: [100, 140], p: [35, 60], k: [15, 25], temp: [22.0, 26.0], humidity: [75.0, 85.0], ph: [5.8, 8.0], rainfall: [60.0, 100.0] },
  { label: 'jute', n: [60, 100], p: [35, 60], k: [35, 45], temp: [23.0, 27.0], humidity: [70.0, 90.0], ph: [6.0, 7.5], rainfall: [150.0, 200.0] },
  { label: 'coffee', n: [80, 120], p: [15, 40], k: [25, 35], temp: [23.0, 28.0], humidity: [50.0, 70.0], ph: [6.0, 7.5], rainfall: [115.0, 200.0] },
];

// Deterministic Mulberry32 PRNG for reproducible dataset generation
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleRange(rng: () => number, [min, max]: [number, number], decimals = 2): number {
  // Averaging 2 uniforms gives a natural bell-like concentration inside [min, max]
  const u = (rng() + rng()) / 2;
  const val = min + u * (max - min);
  return decimals === 0 ? Math.round(val) : Number(val.toFixed(decimals));
}

export function generateCropDataset(outPath?: string): string {
  const targetPath = outPath ?? resolve(process.cwd(), 'server', 'data', 'crop_recommendation.csv');
  mkdirSync(dirname(targetPath), { recursive: true });

  const rng = createRng(20261201);
  const lines: string[] = ['N,P,K,temperature,humidity,ph,rainfall,label'];

  for (const crop of CROP_PROFILES) {
    for (let i = 0; i < 100; i++) {
      const n = sampleRange(rng, crop.n, 0);
      const p = sampleRange(rng, crop.p, 0);
      const k = sampleRange(rng, crop.k, 0);
      const temp = sampleRange(rng, crop.temp, 2);
      const humidity = sampleRange(rng, crop.humidity, 2);
      const ph = sampleRange(rng, crop.ph, 2);
      const rainfall = sampleRange(rng, crop.rainfall, 2);
      lines.push(`${n},${p},${k},${temp},${humidity},${ph},${rainfall},${crop.label}`);
    }
  }

  writeFileSync(targetPath, lines.join('\n') + '\n', 'utf8');
  return targetPath;
}

const isDirectRun = process.argv[1]?.endsWith('generate-dataset.ts');
if (isDirectRun) {
  const path = generateCropDataset();
  console.log(`Generated 2,200-row 22-crop dataset at ${path}`);
}
