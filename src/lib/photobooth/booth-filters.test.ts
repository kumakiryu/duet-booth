import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BOOTH_FILTERS,
  DEFAULT_BOOTH_FILTER_ID,
  applyBoothFilterToRgba,
  buildBoothFilterCss,
  clampBoothFilterIntensity,
  getBoothFilter,
  isValidBoothFilterId,
} from './booth-filters';

function createSampleRgba(): Uint8ClampedArray {
  // 4x2 diverse color sample: warm skin tone, sky blue, foliage green, deep shadow, bright highlight
  return new Uint8ClampedArray([
    196, 138, 108, 255,
    82, 134, 208, 255,
    92, 164, 102, 255,
    34, 30, 38, 255,
    236, 224, 210, 255,
    180, 96, 128, 255,
    120, 120, 120, 255,
    210, 168, 86, 255,
  ]);
}

test('BOOTH_FILTERS exposes the exact 8 curated presets in order', () => {
  assert.equal(BOOTH_FILTERS.length, 8);
  assert.deepEqual(
    BOOTH_FILTERS.map((f) => f.name),
    ['Original', 'Natural', 'Warm', 'Vintage', 'Soft', 'Vivid', 'Black & White', 'Dreamy']
  );
  assert.equal(DEFAULT_BOOTH_FILTER_ID, 'original');
});

test('isValidBoothFilterId and getBoothFilter safely fall back to Original', () => {
  assert.equal(isValidBoothFilterId('warm'), true);
  assert.equal(isValidBoothFilterId('bw'), true);
  assert.equal(isValidBoothFilterId('neon_room'), false);
  assert.equal(isValidBoothFilterId(null), false);

  assert.equal(getBoothFilter('dreamy').name, 'Dreamy');
  assert.equal(getBoothFilter('unknown_id').id, 'original');
  assert.equal(getBoothFilter(undefined).id, 'original');
});

test('clampBoothFilterIntensity enforces 0..100 integer bounds', () => {
  assert.equal(clampBoothFilterIntensity(-12), 0);
  assert.equal(clampBoothFilterIntensity(145), 100);
  assert.equal(clampBoothFilterIntensity(72.6), 73);
  assert.equal(clampBoothFilterIntensity(Number.NaN), 85);
});

test('buildBoothFilterCss returns none for Original or 0% intensity and valid CSS filters otherwise', () => {
  assert.equal(buildBoothFilterCss('original', 100), 'none');
  assert.equal(buildBoothFilterCss('warm', 0), 'none');

  const warmFull = buildBoothFilterCss('warm', 100);
  assert.match(warmFull, /sepia\(/);
  assert.match(warmFull, /saturate\(/);

  const bwFull = buildBoothFilterCss('bw', 100);
  assert.match(bwFull, /saturate\(0\.000\)/);

  const bwHalf = buildBoothFilterCss('bw', 50);
  assert.match(bwHalf, /saturate\(0\.500\)/);

  for (const preset of BOOTH_FILTERS) {
    const css = buildBoothFilterCss(preset.id, 85);
    if (preset.id === 'original') {
      assert.equal(css, 'none');
    } else {
      assert.notEqual(css, 'none', `Expected CSS filter for ${preset.id}`);
    }
  }
});

test('applyBoothFilterToRgba leaves Original untouched and produces accurate distinct outputs', () => {
  const baseline = createSampleRgba();
  const originalCopy = new Uint8ClampedArray(baseline);
  applyBoothFilterToRgba(originalCopy, 4, 2, 'original', 100);
  assert.deepEqual(Array.from(originalCopy), Array.from(baseline));

  // Black & White should neutralize chroma at 100% intensity (R === G === B)
  const bwCopy = new Uint8ClampedArray(baseline);
  applyBoothFilterToRgba(bwCopy, 4, 2, 'bw', 100);
  for (let i = 0; i < bwCopy.length; i += 4) {
    assert.ok(
      Math.abs(bwCopy[i] - bwCopy[i + 1]) <= 2 && Math.abs(bwCopy[i + 1] - bwCopy[i + 2]) <= 2,
      `Expected monochrome pixel at index ${i / 4}, got [${bwCopy[i]}, ${bwCopy[i + 1]}, ${bwCopy[i + 2]}]`
    );
  }

  // Warm should warm neutral gray pixel (R > B)
  const warmCopy = new Uint8ClampedArray(baseline);
  applyBoothFilterToRgba(warmCopy, 4, 2, 'warm', 100);
  const grayIdx = 6 * 4;
  assert.ok(warmCopy[grayIdx] > warmCopy[grayIdx + 2], 'Expected Warm filter to increase red over blue');

  // Vivid should increase color spread on colored pixels compared to Soft
  const vividCopy = new Uint8ClampedArray(baseline);
  const softCopy = new Uint8ClampedArray(baseline);
  applyBoothFilterToRgba(vividCopy, 4, 2, 'vivid', 100);
  applyBoothFilterToRgba(softCopy, 4, 2, 'soft', 100);
  const skyIdx = 1 * 4;
  const vividSpread = vividCopy[skyIdx + 2] - vividCopy[skyIdx];
  const softSpread = softCopy[skyIdx + 2] - softCopy[skyIdx];
  assert.ok(vividSpread > softSpread, 'Expected Vivid filter to produce higher color saturation than Soft');

  // Every non-original preset produces a visibly changed output
  for (const preset of BOOTH_FILTERS) {
    if (preset.id === 'original') continue;
    const copy = new Uint8ClampedArray(baseline);
    applyBoothFilterToRgba(copy, 4, 2, preset.id, 85);
    assert.notDeepEqual(
      Array.from(copy),
      Array.from(baseline),
      `Expected ${preset.id} to transform pixel buffer`
    );
  }
});
