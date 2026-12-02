import assert from 'node:assert/strict';
import { recommendCrop, validateSoilForm } from '../src/config/cropRules.ts';

// 5+ deterministic test cases covering all rules + validation bounds
const cases = [
  {
    name: 'Test 1: Rice (high rainfall >150 & high humidity >70)',
    input: { nitrogen: 90, phosphorus: 42, potassium: 43, temperature: 21, humidity: 82, ph: 6.5, rainfall: 203 },
    expected: 'Rice',
  },
  {
    name: 'Test 2: Cotton (rain 60-120, temp 21-30, nitrogen >100)',
    input: { nitrogen: 118, phosphorus: 46, potassium: 20, temperature: 24, humidity: 80, ph: 6.9, rainfall: 80 },
    expected: 'Cotton',
  },
  {
    name: 'Test 3: Chickpea (humidity <40, pH 6-8.5, moderate-high P & K)',
    input: { nitrogen: 40, phosphorus: 68, potassium: 80, temperature: 19, humidity: 17, ph: 7.2, rainfall: 80 },
    expected: 'Chickpea',
  },
  {
    name: 'Test 4: Banana (potassium >150 & humidity >75)',
    input: { nitrogen: 100, phosphorus: 75, potassium: 165, temperature: 27, humidity: 84, ph: 6.4, rainfall: 110 },
    expected: 'Banana',
  },
  {
    name: 'Test 5: Millet (fallback dryland / low rainfall & moderate nitrogen)',
    input: { nitrogen: 35, phosphorus: 30, potassium: 32, temperature: 31, humidity: 45, ph: 6.6, rainfall: 55 },
    expected: 'Millet',
  },
  {
    name: 'Test 6: Extreme pH warning (pH < 4.5)',
    input: { nitrogen: 80, phosphorus: 50, potassium: 50, temperature: 25, humidity: 75, ph: 4.1, rainfall: 180 },
    expected: 'Review Soil pH',
  },
];

for (const tc of cases) {
  const result = recommendCrop(tc.input);
  assert.equal(result.crop, tc.expected, `${tc.name} failed: got ${result.crop}`);
  console.log(`PASS: ${tc.name} -> ${result.crop}`);
}

const invalidValidation = validateSoilForm({
  nitrogen: '250', // out of 0-200 range
  phosphorus: '',
  potassium: '200', // valid at 200 kg/ha boundary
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
