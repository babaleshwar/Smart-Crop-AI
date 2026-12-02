import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { generateCropDataset } from './generate-dataset.ts';
import {
  fitScaler,
  predictGaussianNB,
  predictRandomForest,
  trainGaussianNB,
  trainRandomForest,
  transformWithScaler,
  type FeatureVector,
} from './random-forest.ts';

interface DatasetRow {
  features: FeatureVector;
  label: string;
}

const FEATURE_NAMES = ['N', 'P', 'K', 'temperature', 'humidity', 'ph', 'rainfall'];

function loadAndCleanCsv(csvPath: string): {
  rows: DatasetRow[];
  droppedRows: number;
} {
  const raw = readFileSync(csvPath, 'utf8').trim().split(/\r?\n/);
  const rows: DatasetRow[] = [];
  let droppedRows = 0;

  // Skip header row (index 0)
  for (let i = 1; i < raw.length; i++) {
    const parts = raw[i].split(',').map((s) => s.trim());
    if (parts.length !== 8 || !parts[7]) {
      droppedRows++;
      continue;
    }

    const nums = parts.slice(0, 7).map(Number);
    if (nums.some((n) => !Number.isFinite(n))) {
      droppedRows++;
      continue;
    }

    rows.push({
      features: nums as FeatureVector,
      label: parts[7].toLowerCase(),
    });
  }

  return { rows, droppedRows };
}

function stratifiedSplit(rows: DatasetRow[], testRatio = 0.2, seed = 2026) {
  let state = seed >>> 0;
  const rng = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const byLabel = new Map<string, DatasetRow[]>();
  for (const row of rows) {
    const arr = byLabel.get(row.label) ?? [];
    arr.push(row);
    byLabel.set(row.label, arr);
  }

  const train: DatasetRow[] = [];
  const test: DatasetRow[] = [];

  for (const group of byLabel.values()) {
    const copy = [...group];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    const testCount = Math.max(1, Math.round(copy.length * testRatio));
    test.push(...copy.slice(0, testCount));
    train.push(...copy.slice(testCount));
  }

  return { train, test };
}

function computeClassificationMetrics(
  yTrue: string[],
  yPred: string[],
  classes: string[]
) {
  let correct = 0;
  for (let i = 0; i < yTrue.length; i++) {
    if (yTrue[i] === yPred[i]) correct++;
  }
  const accuracy = correct / yTrue.length;

  let f1Sum = 0;
  for (const cls of classes) {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    for (let i = 0; i < yTrue.length; i++) {
      if (yPred[i] === cls && yTrue[i] === cls) tp++;
      else if (yPred[i] === cls && yTrue[i] !== cls) fp++;
      else if (yPred[i] !== cls && yTrue[i] === cls) fn++;
    }
    const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
    const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
    const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
    f1Sum += f1;
  }

  return {
    accuracy: Number((accuracy * 100).toFixed(2)),
    macroF1: Number(((f1Sum / classes.length) * 100).toFixed(2)),
    correct,
    total: yTrue.length,
  };
}

function runTraining() {
  const csvPath = resolve(process.cwd(), 'server', 'data', 'crop_recommendation.csv');
  if (!existsSync(csvPath)) {
    generateCropDataset(csvPath);
  }

  const { rows, droppedRows } = loadAndCleanCsv(csvPath);
  const classes = Array.from(new Set(rows.map((r) => r.label))).sort();
  const classToIdx = new Map(classes.map((c, idx) => [c, idx]));

  // Strict featurization ordering: split BEFORE fitting scaler or models
  const { train, test } = stratifiedSplit(rows, 0.2, 2026);
  const XTrain = train.map((r) => r.features);
  const yTrain = train.map((r) => classToIdx.get(r.label)!);
  const XTest = test.map((r) => r.features);
  const yTestLabels = test.map((r) => r.label);

  // Fit StandardScaler exclusively on training split for GaussianNB baseline
  const scaler = fitScaler(XTrain);
  const XTrainScaled = transformWithScaler(XTrain, scaler);
  const XTestScaled = transformWithScaler(XTest, scaler);

  // 1. Train Baseline: Gaussian Naive Bayes
  const t0Nb = performance.now();
  const nbModel = trainGaussianNB(XTrainScaled, yTrain, classes);
  const nbTrainMs = Number((performance.now() - t0Nb).toFixed(1));
  const nbPreds = XTestScaled.map((x) => predictGaussianNB(nbModel, x).label);
  const nbMetrics = computeClassificationMetrics(yTestLabels, nbPreds, classes);

  // 2. Train Primary Model: Random Forest (35 trees)
  const t0Rf = performance.now();
  const rfModel = trainRandomForest(XTrain, yTrain, classes, FEATURE_NAMES, {
    nTrees: 35,
    maxDepth: 14,
    minSamplesSplit: 4,
    seed: 42,
  });
  const rfTrainMs = Number((performance.now() - t0Rf).toFixed(1));

  const t0Inf = performance.now();
  const rfPreds = XTest.map((x) => predictRandomForest(rfModel, x).label);
  const rfInferAvgMs = Number(((performance.now() - t0Inf) / XTest.length).toFixed(3));
  const rfMetrics = computeClassificationMetrics(yTestLabels, rfPreds, classes);

  // Refit final production Random Forest on 100% of verified rows after evaluation
  const finalRf = trainRandomForest(
    rows.map((r) => r.features),
    rows.map((r) => classToIdx.get(r.label)!),
    classes,
    FEATURE_NAMES,
    { nTrees: 35, maxDepth: 14, minSamplesSplit: 4, seed: 42 }
  );

  const modelOutPath = resolve(process.cwd(), 'server', 'data', 'crop-rf-model.json');
  const metricsOutPath = resolve(process.cwd(), 'server', 'data', 'model-metrics.json');

  writeFileSync(modelOutPath, JSON.stringify(finalRf));

  const report = {
    datasetPath: 'server/data/crop_recommendation.csv',
    totalRows: rows.length,
    droppedInvalidRows: droppedRows,
    cropClasses: classes.length,
    trainRows: train.length,
    testRows: test.length,
    models: {
      baselineGaussianNB: {
        ...nbMetrics,
        trainTimeMs: nbTrainMs,
      },
      primaryRandomForest: {
        ...rfMetrics,
        nTrees: finalRf.nTrees,
        trainTimeMs: rfTrainMs,
        avgInferenceMs: rfInferAvgMs,
      },
    },
    trainedAt: new Date().toISOString(),
  };

  writeFileSync(metricsOutPath, JSON.stringify(report, null, 2));

  console.log('=== Smart Crop AI ML Training & Evaluation Report ===');
  console.log(`Dataset: ${rows.length} valid rows (${droppedRows} dropped), ${classes.length} crops`);
  console.log(`Stratified Split: ${train.length} train / ${test.length} test`);
  console.log(
    `Baseline GaussianNB  -> Accuracy: ${nbMetrics.accuracy}%, Macro F1: ${nbMetrics.macroF1}% (${nbTrainMs} ms)`
  );
  console.log(
    `Primary RandomForest -> Accuracy: ${rfMetrics.accuracy}%, Macro F1: ${rfMetrics.macroF1}% (${rfTrainMs} ms, ${rfInferAvgMs} ms/pred)`
  );
  console.log(`Saved trained Random Forest model to ${modelOutPath}`);
}

runTraining();
