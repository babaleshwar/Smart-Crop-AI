import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { predictRandomForest, type SerializedRandomForest } from '../ml/random-forest.ts';
import { validateSoilForm } from '../src/config/cropRules.ts';
import { buildDatasetCatalogAndPresets } from './catalog.ts';

const rfModel: SerializedRandomForest = JSON.parse(
  readFileSync(resolve(process.cwd(), 'server', 'data', 'crop-rf-model.json'), 'utf8')
);

const cases: Array<{
  name: string;
  x: [number, number, number, number, number, number, number];
  expected: string;
}> = [
  { name: 'Test 1: Rice', x: [90, 42, 43, 21, 82, 6.5, 203], expected: 'rice' },
  { name: 'Test 2: Cotton', x: [118, 46, 20, 24, 80, 6.9, 80], expected: 'cotton' },
  { name: 'Test 3: Chickpea', x: [40, 68, 80, 19, 17, 7.2, 80], expected: 'chickpea' },
  { name: 'Test 4: Banana', x: [100, 82, 50, 27, 80, 6.0, 105], expected: 'banana' },
  { name: 'Test 5: Mango', x: [25, 28, 30, 31, 50, 5.8, 95], expected: 'mango' },
];

for (const tc of cases) {
  const pred = predictRandomForest(rfModel, tc.x);
  assert.equal(pred.label, tc.expected, `${tc.name} failed: got ${pred.label}`);
  console.log(`PASS: ${tc.name} -> ${pred.label} (${pred.confidence}%)`);
}

const { crops, presets } = buildDatasetCatalogAndPresets();
assert.equal(crops.length, 22, 'Expected all 22 dataset crops in dynamic catalog');
assert.equal(presets.length, 22, 'Expected 22 dataset-derived presets');
console.log(`PASS: Dynamic dataset catalog loaded ${crops.length} crops and ${presets.length} presets`);

const invalidValidation = validateSoilForm({
  nitrogen: '250',
  phosphorus: '',
  potassium: '200',
  temperature: '24',
  humidity: '80',
  ph: '6.5',
  rainfall: '120',
});
assert.equal(invalidValidation.isValid, false);
assert.ok(invalidValidation.errors.nitrogen);
assert.ok(invalidValidation.errors.phosphorus);
assert.equal(invalidValidation.errors.potassium, undefined);

const maxBoundaryValidation = validateSoilForm({
  nitrogen: '200',
  phosphorus: '200',
  potassium: '200',
  temperature: '24',
  humidity: '80',
  ph: '6.5',
  rainfall: '120',
});
assert.equal(maxBoundaryValidation.isValid, true);
console.log('PASS: Validation allows NPK up to 200 kg/ha and blocks >200 or empty fields');
