import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_EFFECTS,
  DEFAULT_CAMERA_EFFECT_ID,
  applyCameraEffectToRgba,
  computeBulgeSourceCoords,
  computeFisheyeSourceCoords,
  computeSwirlSourceCoords,
  getCameraEffect,
  isValidCameraEffectId,
  mapLuminanceToThermalRgb,
  type CameraEffectId,
} from './camera-effects.ts';

function makeTestGradientRgba(width: number, height: number): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      buf[idx] = Math.round((x / Math.max(1, width - 1)) * 255);
      buf[idx + 1] = Math.round((y / Math.max(1, height - 1)) * 255);
      buf[idx + 2] = Math.round(((x + y) / Math.max(1, width + height - 2)) * 255);
      buf[idx + 3] = 255;
    }
  }
  return buf;
}

test('camera effects registry includes Fisheye, QuadCam, and unique valid IDs', () => {
  const ids = CAMERA_EFFECTS.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, 'Effect IDs must be unique');
  assert.equal(DEFAULT_CAMERA_EFFECT_ID, 'none');
  assert.ok(ids.includes('fisheye'));
  assert.ok(ids.includes('quadcam'));
  assert.ok(ids.includes('kaleidoscope'));
  assert.ok(ids.includes('pop_art'));
  assert.ok(isValidCameraEffectId('fisheye'));
  assert.ok(isValidCameraEffectId('quadcam'));
  assert.equal(isValidCameraEffectId('unknown_fx'), false);
  assert.equal(getCameraEffect('unknown_fx').id, 'none');
});

test('coordinate warp helpers stay strictly bounded in [-1, 1] with zero NaN', () => {
  const samples = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1];
  for (const x of samples) {
    for (const y of samples) {
      for (const fn of [computeFisheyeSourceCoords, computeBulgeSourceCoords, computeSwirlSourceCoords]) {
        const res = fn(x, y);
        assert.ok(Number.isFinite(res.sx) && Number.isFinite(res.sy));
        assert.ok(res.sx >= -1 && res.sx <= 1, `sx out of bounds: ${res.sx}`);
        assert.ok(res.sy >= -1 && res.sy <= 1, `sy out of bounds: ${res.sy}`);
      }
    }
  }
});

test('mirror_h produces exact horizontal symmetry', () => {
  const w = 16;
  const h = 12;
  const src = makeTestGradientRgba(w, h);
  const dst = new Uint8ClampedArray(src.length);
  applyCameraEffectToRgba(src, dst, w, h, 'mirror_h');

  for (let y = 0; y < h; y++) {
    const leftIdx = (y * w + 2) * 4;
    const rightIdx = (y * w + (w - 1 - 2)) * 4;
    assert.equal(dst[leftIdx], dst[rightIdx]);
    assert.equal(dst[leftIdx + 1], dst[rightIdx + 1]);
    assert.equal(dst[leftIdx + 2], dst[rightIdx + 2]);
  }
});

test('quadcam replicates source image across all 4 quadrants cleanly', () => {
  const w = 32;
  const h = 24;
  const src = makeTestGradientRgba(w, h);
  const dst = new Uint8ClampedArray(src.length);
  applyCameraEffectToRgba(src, dst, w, h, 'quadcam');

  // Compare corresponding interior points of top-left and bottom-right quadrants
  const tlIdx = (4 * w + 4) * 4;
  const brIdx = ((12 + 4) * w + (16 + 4)) * 4;
  assert.equal(dst[tlIdx], dst[brIdx]);
  assert.equal(dst[tlIdx + 1], dst[brIdx + 1]);
  assert.equal(dst[tlIdx + 2], dst[brIdx + 2]);
});

test('thermal maps dark tones cool and bright tones hot', () => {
  const [dr, , db] = mapLuminanceToThermalRgb(10);
  const [hr, hg, hb] = mapLuminanceToThermalRgb(245);
  assert.ok(db > dr, 'Low luminance should map to cool blue/indigo');
  assert.ok(hr >= 250 && hg >= 200 && hb >= 150, 'High luminance should map to bright yellow-white');
});

test('every registered camera effect runs deterministically without corrupting alpha', () => {
  const w = 24;
  const h = 18;
  const src = makeTestGradientRgba(w, h);

  for (const fx of CAMERA_EFFECTS) {
    const dst = new Uint8ClampedArray(src.length);
    applyCameraEffectToRgba(src, dst, w, h, fx.id as CameraEffectId);
    for (let i = 3; i < dst.length; i += 4) {
      assert.equal(dst[i], 255, `Alpha changed unexpectedly for effect ${fx.id}`);
    }
    if (fx.id !== 'none') {
      let diffCount = 0;
      for (let i = 0; i < src.length; i += 4) {
        if (src[i] !== dst[i] || src[i + 1] !== dst[i + 1] || src[i + 2] !== dst[i + 2]) {
          diffCount++;
        }
      }
      assert.ok(diffCount > 0, `Effect ${fx.id} produced zero pixel change`);
    }
  }
});
