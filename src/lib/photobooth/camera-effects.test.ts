import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_EFFECTS,
  DEFAULT_CAMERA_EFFECT_ID,
  applyCameraEffectToRgba,
  computeBulgeSourceCoords,
  computeCrispPreviewDimensions,
  computeFisheyeSourceCoords,
  computePinchSourceCoords,
  computeStretchSourceCoords,
  computeSwirlSourceCoords,
  computeTunnelSourceCoords,
  computeWobbleSourceCoords,
  getCameraEffect,
  isGpuFastPathEffect,
  isValidCameraEffectId,
  mapLuminanceToThermalRgb,
} from './camera-effects';

function makeTestPattern(w: number, h: number): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      buf[i] = Math.round((x / Math.max(1, w - 1)) * 255);
      buf[i + 1] = Math.round((y / Math.max(1, h - 1)) * 255);
      buf[i + 2] = (x + y) % 2 === 0 ? 40 : 210;
      buf[i + 3] = 255;
    }
  }
  return buf;
}

test('camera effects registry exposes 24 curated WebcamToy-style effects including fisheye, quadcam, 9-cam, pinch, tunnel, xray, nightcam', () => {
  assert.equal(CAMERA_EFFECTS.length, 24);
  assert.equal(DEFAULT_CAMERA_EFFECT_ID, 'none');
  assert.equal(isValidCameraEffectId('fisheye'), true);
  assert.equal(isValidCameraEffectId('quadcam'), true);
  assert.equal(isValidCameraEffectId('grid_3x3'), true);
  assert.equal(isValidCameraEffectId('pinch'), true);
  assert.equal(isValidCameraEffectId('tunnel'), true);
  assert.equal(isValidCameraEffectId('xray'), true);
  assert.equal(isValidCameraEffectId('night_vision'), true);
  assert.equal(isValidCameraEffectId('pixelate'), true);
  assert.equal(isValidCameraEffectId('halftone'), true);
  assert.equal(isValidCameraEffectId('rainbow_prism'), true);
  assert.equal(isValidCameraEffectId('unknown_fx'), false);
  assert.equal(getCameraEffect('unknown_fx').id, 'none');
});

test('all 7 radial & funhouse warp coordinate mappers stay bounded within [-1, 1]', () => {
  const mappers = [
    computeFisheyeSourceCoords,
    computeBulgeSourceCoords,
    computePinchSourceCoords,
    computeStretchSourceCoords,
    computeSwirlSourceCoords,
    computeTunnelSourceCoords,
    computeWobbleSourceCoords,
  ];
  for (const fn of mappers) {
    for (let ny = -1; ny <= 1; ny += 0.5) {
      for (let nx = -1; nx <= 1; nx += 0.5) {
        const res = fn(nx, ny);
        assert.ok(res.sx >= -1 && res.sx <= 1, `sx out of bounds: ${res.sx}`);
        assert.ok(res.sy >= -1 && res.sy <= 1, `sy out of bounds: ${res.sy}`);
      }
    }
  }
});

test('mirror_h creates horizontal left-right symmetry and upside_down flips vertically', () => {
  const w = 16;
  const h = 12;
  const src = makeTestPattern(w, h);
  const dstMirror = new Uint8ClampedArray(src.length);
  applyCameraEffectToRgba(src, dstMirror, w, h, 'mirror_h');

  for (let y = 0; y < h; y++) {
    const leftIdx = (y * w + 2) * 4;
    const rightIdx = (y * w + (w - 1 - 2)) * 4;
    assert.equal(dstMirror[leftIdx], dstMirror[rightIdx]);
    assert.equal(dstMirror[leftIdx + 1], dstMirror[rightIdx + 1]);
  }

  const dstFlip = new Uint8ClampedArray(src.length);
  applyCameraEffectToRgba(src, dstFlip, w, h, 'upside_down');
  assert.equal(dstFlip[0], src[(h - 1) * w * 4]);
  assert.equal(dstFlip[1], src[(h - 1) * w * 4 + 1]);
});

test('quadcam and grid_3x3 tile the image across quadrants and 3x3 cells cleanly', () => {
  const w = 36;
  const h = 36;
  const src = makeTestPattern(w, h);

  const dstQuad = new Uint8ClampedArray(src.length);
  applyCameraEffectToRgba(src, dstQuad, w, h, 'quadcam');
  const q1 = (4 * w + 4) * 4;
  const q2 = (4 * w + 22) * 4;
  assert.ok(Math.abs(dstQuad[q1] - dstQuad[q2]) <= 15);

  const dst9 = new Uint8ClampedArray(src.length);
  applyCameraEffectToRgba(src, dst9, w, h, 'grid_3x3');
  const c1 = (4 * w + 4) * 4;
  const c2 = (4 * w + 16) * 4;
  assert.ok(Math.abs(dst9[c1] - dst9[c2]) <= 15);
});

test('thermal maps dark tones cool and bright tones hot', () => {
  const dark = mapLuminanceToThermalRgb(10);
  const bright = mapLuminanceToThermalRgb(245);
  assert.ok(dark[2] > dark[0], 'Dark tones should be cool blue/indigo');
  assert.ok(bright[0] >= 250 && bright[1] >= 220, 'Bright tones should be hot yellow/white');
});

test('every registered camera effect (all 24) runs deterministically without corrupting alpha', () => {
  const w = 24;
  const h = 18;
  const src = makeTestPattern(w, h);

  for (const fx of CAMERA_EFFECTS) {
    const dst = new Uint8ClampedArray(src.length);
    applyCameraEffectToRgba(src, dst, w, h, fx.id);
    for (let i = 3; i < dst.length; i += 4) {
      assert.equal(dst[i], 255, `Alpha corrupted for effect ${fx.id}`);
    }
    if (fx.id !== 'none') {
      let diffCount = 0;
      for (let i = 0; i < dst.length; i += 4) {
        if (dst[i] !== src[i] || dst[i + 1] !== src[i + 1] || dst[i + 2] !== src[i + 2]) {
          diffCount++;
        }
      }
      assert.ok(diffCount > 0, `Effect ${fx.id} must transform pixels`);
    }
  }
});

function computeRgbaFingerprint(buf: Uint8ClampedArray): string {
  // Deterministic 64-bit-ish two-lane FNV/DJB digest to detect accidental duplicate effects
  let h1 = 2166136261 >>> 0;
  let h2 = 5381 >>> 0;
  for (let i = 0; i < buf.length; i++) {
    h1 ^= buf[i];
    h1 = Math.imul(h1, 16777619) >>> 0;
    h2 = ((h2 << 5) + h2 + buf[i]) >>> 0;
  }
  return `${h1.toString(16)}:${h2.toString(16)}`;
}

test('all 24 camera effects produce 24 pairwise distinct outputs (zero broken duplicates)', () => {
  const w = 36;
  const h = 24;
  // Asymmetric rich pattern (distinct quadrants, luminance gradient, strong edges)
  const src = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const inBox = x > 6 && x < 16 && y > 4 && y < 14;
      src[i] = inBox ? 240 : Math.round((x / (w - 1)) * 220);
      src[i + 1] = Math.round((y / (h - 1)) * 230);
      src[i + 2] = ((x * 7 + y * 13) % 255);
      src[i + 3] = 255;
    }
  }

  const seen = new Map<string, string>();
  for (const fx of CAMERA_EFFECTS) {
    const dst = new Uint8ClampedArray(src.length);
    applyCameraEffectToRgba(src, dst, w, h, fx.id);
    const fp = computeRgbaFingerprint(dst);
    assert.equal(
      seen.has(fp),
      false,
      `Effect "${fx.id}" produced identical output to "${seen.get(fp)}"`
    );
    seen.set(fp, fx.id);
  }
  assert.equal(seen.size, 24);
});

test('all 24 effects render cleanly in both portrait (18x32) and landscape (32x18) orientations', () => {
  const orientations: Array<[number, number]> = [
    [18, 32],
    [32, 18],
  ];
  for (const [w, h] of orientations) {
    const src = makeTestPattern(w, h);
    const scratchLum = new Uint8Array(w * h);
    for (const fx of CAMERA_EFFECTS) {
      const dst = new Uint8ClampedArray(src.length);
      applyCameraEffectToRgba(src, dst, w, h, fx.id, scratchLum);
      assert.equal(dst.length, w * h * 4);
      for (let i = 3; i < dst.length; i += 4) {
        assert.equal(dst[i], 255, `Alpha invalid for ${fx.id} at ${w}x${h}`);
      }
    }
  }
});

test('rapid repeated switching across all 24 effects (120 switches) preserves capture output consistency and scratch buffer isolation', () => {
  const w = 24;
  const h = 18;
  const src = makeTestPattern(w, h);
  const srcSnapshot = new Uint8ClampedArray(src);
  const scratchLum = new Uint8Array(w * h);
  const baseline = new Map<string, Uint8ClampedArray>();

  // Record clean baseline per effect
  for (const fx of CAMERA_EFFECTS) {
    const out = new Uint8ClampedArray(src.length);
    applyCameraEffectToRgba(src, out, w, h, fx.id);
    baseline.set(fx.id, out);
  }

  // Rapidly cycle through all 24 effects 5 times (120 switches) reusing a single destination & lum buffer
  const dst = new Uint8ClampedArray(src.length);
  for (let round = 0; round < 5; round++) {
    for (const fx of CAMERA_EFFECTS) {
      applyCameraEffectToRgba(src, dst, w, h, fx.id, scratchLum);
      assert.deepEqual(
        dst,
        baseline.get(fx.id),
        `Output drift detected for ${fx.id} on rapid switch round ${round + 1}`
      );
    }
  }
  // Confirm source frame was never mutated
  assert.deepEqual(src, srcSnapshot);
});

test('computeCrispPreviewDimensions keeps HD cameras sharp across GPU, warp, and art effects without upscaling', () => {
  // Solo 720p webcam on a desktop viewport
  const gpuDims = computeCrispPreviewDimensions({
    videoWidth: 1280,
    videoHeight: 720,
    effectId: 'quadcam',
    maxPreviewWidth: 1280,
    displayWidth: 960,
    displayHeight: 540,
    devicePixelRatio: 2,
  });
  assert.equal(isGpuFastPathEffect('quadcam'), true);
  assert.equal(gpuDims.width, 1280);
  assert.equal(gpuDims.height, 720);

  const warpDims = computeCrispPreviewDimensions({
    videoWidth: 1280,
    videoHeight: 720,
    effectId: 'fisheye',
    maxPreviewWidth: 1280,
    displayWidth: 960,
    displayHeight: 540,
    devicePixelRatio: 2,
  });
  assert.equal(warpDims.width, 960);
  assert.equal(warpDims.height, 540);

  const artDims = computeCrispPreviewDimensions({
    videoWidth: 1280,
    videoHeight: 720,
    effectId: 'thermal',
    maxPreviewWidth: 1280,
    displayWidth: 960,
    displayHeight: 540,
    devicePixelRatio: 2,
  });
  assert.equal(artDims.width, 800);
  assert.equal(artDims.height, 450);

  // Never upscales past native low-res camera dimensions
  const nativeBound = computeCrispPreviewDimensions({
    videoWidth: 640,
    videoHeight: 480,
    effectId: 'mirror_h',
    maxPreviewWidth: 1280,
    displayWidth: 1000,
    displayHeight: 750,
    devicePixelRatio: 2,
  });
  assert.equal(nativeBound.width, 640);
  assert.equal(nativeBound.height, 480);
});


