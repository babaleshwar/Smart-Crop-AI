/**
 * Pure TypeScript Machine Learning Classifiers:
 *  1. Gaussian Naive Bayes (Baseline)
 *  2. Random Forest Classifier (CART Decision Trees with Gini Impurity + Bootstrap + Feature Subsampling)
 */

export type FeatureVector = [number, number, number, number, number, number, number];

export interface DecisionTreeNode {
  featureIndex?: number;
  threshold?: number;
  left?: DecisionTreeNode;
  right?: DecisionTreeNode;
  probs?: number[]; // Leaf probability vector aligned with `classes`
}

export interface SerializedRandomForest {
  modelType: 'RandomForestClassifier';
  featureNames: string[];
  classes: string[];
  nTrees: number;
  maxDepth: number;
  minSamplesSplit: number;
  trees: DecisionTreeNode[];
}

export interface SerializedGaussianNB {
  modelType: 'GaussianNB';
  classes: string[];
  priors: number[];
  means: number[][];
  variances: number[][];
}

export interface StandardScalerState {
  means: number[];
  stds: number[];
}

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fitScaler(X: FeatureVector[]): StandardScalerState {
  const d = X[0].length;
  const n = X.length;
  const means = new Array<number>(d).fill(0);
  const stds = new Array<number>(d).fill(1);

  for (const row of X) {
    for (let j = 0; j < d; j++) means[j] += row[j];
  }
  for (let j = 0; j < d; j++) means[j] /= n;

  const vars = new Array<number>(d).fill(0);
  for (const row of X) {
    for (let j = 0; j < d; j++) {
      const diff = row[j] - means[j];
      vars[j] += diff * diff;
    }
  }
  for (let j = 0; j < d; j++) {
    stds[j] = Math.sqrt(vars[j] / n) || 1;
  }

  return { means, stds };
}

export function transformWithScaler(
  X: FeatureVector[],
  scaler: StandardScalerState
): FeatureVector[] {
  return X.map((row) =>
    row.map((v, j) => (v - scaler.means[j]) / scaler.stds[j]) as FeatureVector
  );
}

/**
 * Gaussian Naive Bayes baseline classifier.
 */
export function trainGaussianNB(
  XScaled: FeatureVector[],
  yIndices: number[],
  classes: string[]
): SerializedGaussianNB {
  const numClasses = classes.length;
  const numFeatures = XScaled[0].length;
  const counts = new Array<number>(numClasses).fill(0);
  const means = Array.from({ length: numClasses }, () => new Array<number>(numFeatures).fill(0));
  const variances = Array.from({ length: numClasses }, () => new Array<number>(numFeatures).fill(0));

  for (let i = 0; i < XScaled.length; i++) {
    const c = yIndices[i];
    counts[c]++;
    for (let j = 0; j < numFeatures; j++) {
      means[c][j] += XScaled[i][j];
    }
  }
  for (let c = 0; c < numClasses; c++) {
    const cnt = counts[c] || 1;
    for (let j = 0; j < numFeatures; j++) means[c][j] /= cnt;
  }

  for (let i = 0; i < XScaled.length; i++) {
    const c = yIndices[i];
    for (let j = 0; j < numFeatures; j++) {
      const diff = XScaled[i][j] - means[c][j];
      variances[c][j] += diff * diff;
    }
  }
  for (let c = 0; c < numClasses; c++) {
    const cnt = counts[c] || 1;
    for (let j = 0; j < numFeatures; j++) {
      variances[c][j] = variances[c][j] / cnt + 1e-6;
    }
  }

  const priors = counts.map((cnt) => cnt / XScaled.length);
  return { modelType: 'GaussianNB', classes, priors, means, variances };
}

export function predictGaussianNB(
  model: SerializedGaussianNB,
  xScaled: FeatureVector
): { label: string; probs: number[] } {
  const logPosts = model.classes.map((_, c) => {
    let lp = Math.log(model.priors[c] || 1e-9);
    for (let j = 0; j < xScaled.length; j++) {
      const v = model.variances[c][j];
      const diff = xScaled[j] - model.means[c][j];
      lp += -0.5 * (Math.log(2 * Math.PI * v) + (diff * diff) / v);
    }
    return lp;
  });

  const maxLog = Math.max(...logPosts);
  const exp = logPosts.map((lp) => Math.exp(lp - maxLog));
  const sum = exp.reduce((a, b) => a + b, 0);
  const probs = exp.map((e) => e / sum);
  const bestIdx = probs.indexOf(Math.max(...probs));

  return { label: model.classes[bestIdx], probs };
}

/**
 * CART Decision Tree builder with Gini impurity & random feature subsampling.
 */
function buildTree(
  X: FeatureVector[],
  y: number[],
  indices: number[],
  numClasses: number,
  maxFeatures: number,
  maxDepth: number,
  minSamplesSplit: number,
  depth: number,
  rng: () => number
): DecisionTreeNode {
  const counts = new Array<number>(numClasses).fill(0);
  for (const idx of indices) counts[y[idx]]++;
  const total = indices.length;
  const probs = counts.map((c) => Number((c / total).toFixed(4)));

  // Check stopping criteria (pure leaf, max depth, or too few samples)
  let nonZeroClasses = 0;
  for (const c of counts) if (c > 0) nonZeroClasses++;
  if (nonZeroClasses <= 1 || depth >= maxDepth || total < minSamplesSplit) {
    return { probs };
  }

  // Sample `maxFeatures` random features without replacement
  const numFeatures = X[0].length;
  const allFeatures = Array.from({ length: numFeatures }, (_, i) => i);
  for (let i = allFeatures.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [allFeatures[i], allFeatures[j]] = [allFeatures[j], allFeatures[i]];
  }
  const candidateFeatures = allFeatures.slice(0, maxFeatures);

  let bestGini = Infinity;
  let bestFeature = -1;
  let bestThreshold = 0;

  for (const feat of candidateFeatures) {
    // Sort indices by feature value
    const sorted = [...indices].sort((a, b) => X[a][feat] - X[b][feat]);
    const leftCounts = new Array<number>(numClasses).fill(0);
    const rightCounts = [...counts];

    for (let i = 0; i < sorted.length - 1; i++) {
      const idx = sorted[i];
      const nextIdx = sorted[i + 1];
      const cls = y[idx];
      leftCounts[cls]++;
      rightCounts[cls]--;

      const val = X[idx][feat];
      const nextVal = X[nextIdx][feat];
      if (val === nextVal) continue;

      const leftSize = i + 1;
      const rightSize = sorted.length - leftSize;

      let leftImpurity = 1;
      let rightImpurity = 1;
      for (let c = 0; c < numClasses; c++) {
        const lp = leftCounts[c] / leftSize;
        const rp = rightCounts[c] / rightSize;
        leftImpurity -= lp * lp;
        rightImpurity -= rp * rp;
      }

      const weightedGini = (leftSize * leftImpurity + rightSize * rightImpurity) / sorted.length;
      if (weightedGini < bestGini) {
        bestGini = weightedGini;
        bestFeature = feat;
        bestThreshold = Number(((val + nextVal) / 2).toFixed(4));
      }
    }
  }

  if (bestFeature === -1) {
    return { probs };
  }

  const leftIndices: number[] = [];
  const rightIndices: number[] = [];
  for (const idx of indices) {
    if (X[idx][bestFeature] <= bestThreshold) {
      leftIndices.push(idx);
    } else {
      rightIndices.push(idx);
    }
  }

  if (leftIndices.length === 0 || rightIndices.length === 0) {
    return { probs };
  }

  return {
    featureIndex: bestFeature,
    threshold: bestThreshold,
    left: buildTree(X, y, leftIndices, numClasses, maxFeatures, maxDepth, minSamplesSplit, depth + 1, rng),
    right: buildTree(X, y, rightIndices, numClasses, maxFeatures, maxDepth, minSamplesSplit, depth + 1, rng),
  };
}

export function trainRandomForest(
  X: FeatureVector[],
  yIndices: number[],
  classes: string[],
  featureNames: string[],
  options = { nTrees: 35, maxDepth: 14, minSamplesSplit: 4, seed: 42 }
): SerializedRandomForest {
  const rng = createRng(options.seed);
  const numClasses = classes.length;
  const maxFeatures = Math.max(2, Math.floor(Math.sqrt(featureNames.length)));
  const trees: DecisionTreeNode[] = [];

  for (let t = 0; t < options.nTrees; t++) {
    // Bootstrap sample of size N
    const bootstrapIndices = new Array<number>(X.length);
    for (let i = 0; i < X.length; i++) {
      bootstrapIndices[i] = Math.floor(rng() * X.length);
    }
    trees.push(
      buildTree(
        X,
        yIndices,
        bootstrapIndices,
        numClasses,
        maxFeatures,
        options.maxDepth,
        options.minSamplesSplit,
        0,
        rng
      )
    );
  }

  return {
    modelType: 'RandomForestClassifier',
    featureNames,
    classes,
    nTrees: options.nTrees,
    maxDepth: options.maxDepth,
    minSamplesSplit: options.minSamplesSplit,
    trees,
  };
}

function predictTree(node: DecisionTreeNode, x: FeatureVector): number[] {
  let curr = node;
  while (curr.featureIndex !== undefined && curr.threshold !== undefined) {
    curr = x[curr.featureIndex] <= curr.threshold ? curr.left! : curr.right!;
  }
  return curr.probs ?? [];
}

export function predictRandomForest(
  forest: SerializedRandomForest,
  x: FeatureVector
): {
  label: string;
  confidence: number;
  topMatches: Array<{ label: string; probability: number }>;
} {
  const numClasses = forest.classes.length;
  const avgProbs = new Array<number>(numClasses).fill(0);

  for (const tree of forest.trees) {
    const probs = predictTree(tree, x);
    for (let c = 0; c < numClasses; c++) {
      avgProbs[c] += probs[c] ?? 0;
    }
  }

  for (let c = 0; c < numClasses; c++) {
    avgProbs[c] /= forest.trees.length;
  }

  const ranked = forest.classes
    .map((label, idx) => ({
      label,
      probability: Number((avgProbs[idx] * 100).toFixed(1)),
    }))
    .sort((a, b) => b.probability - a.probability);

  return {
    label: ranked[0].label,
    confidence: Math.round(ranked[0].probability),
    topMatches: ranked.slice(0, 3),
  };
}
