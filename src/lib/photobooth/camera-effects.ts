/**
 * DuetBooth Live Camera Lens & Fun Effects Engine (WebcamToy-style — 24 Effects).
 * Pure, deterministic RGBA/canvas pixel transformations shared identically between
 * live webcam preview (<LiveCameraEffectCanvas>) and final photo capture (PhotoCaptureService).
 *
 * Performance Architecture:
 * - GPU-native `drawImage` fast paths for geometric tiling & mirrors (quadcam, grid_3x3,
 *   mirror_h, mirror_v, quad_mirror, kaleidoscope, upside_down) avoid CPU pixel readback.
 * - Cached `Int32Array` coordinate LUTs for all 7 radial/funhouse warps (fisheye, bulge,
 *   pinch, stretch, swirl, tunnel, dent) eliminate per-frame trig math.
 * - Precomputed 256-entry thermal palette LUT + caller-supplied reusable scratch buffers
 *   prevent per-frame GC spikes during dual online sessions.
 */

export type CameraEffectId =
  | 'none'
  | 'fisheye'
  | 'quadcam'
  | 'grid_3x3'
  | 'pop_art'
  | 'mirror_h'
  | 'mirror_v'
  | 'quad_mirror'
  | 'kaleidoscope'
  | 'bulge'
  | 'pinch'
  | 'stretch'
  | 'swirl'
  | 'tunnel'
  | 'dent'
  | 'thermal'
  | 'xray'
  | 'night_vision'
  | 'comic_sketch'
  | 'halftone'
  | 'pixelate'
  | 'rainbow_prism'
  | 'retro_crt'
  | 'upside_down';

export interface CameraEffectDefinition {
  readonly id: CameraEffectId;
  readonly name: string;
  readonly shortName: string;
  readonly category: 'lens' | 'grid' | 'mirror' | 'art';
  /** Accent color used for compact thumbnail graphic */
  readonly accentHex: string;
}

export const CAMERA_EFFECTS: readonly CameraEffectDefinition[] = [
  { id: 'none', name: 'Normal', shortName: 'Normal', category: 'lens', accentHex: '#94A3B8' },
  { id: 'fisheye', name: 'Fisheye', shortName: 'Fisheye', category: 'lens', accentHex: '#E0533C' },
  { id: 'quadcam', name: 'QuadCam', shortName: 'QuadCam', category: 'grid', accentHex: '#2563EB' },
  { id: 'grid_3x3', name: '9-Cam Grid', shortName: '9-Cam', category: 'grid', accentHex: '#4F46E5' },
  { id: 'pop_art', name: 'Pop Art', shortName: 'Pop Art', category: 'art', accentHex: '#EC4899' },
  { id: 'mirror_h', name: 'Mirror', shortName: 'Mirror', category: 'mirror', accentHex: '#0EA5E9' },
  { id: 'mirror_v', name: 'Reflect', shortName: 'Reflect', category: 'mirror', accentHex: '#6366F1' },
  { id: 'quad_mirror', name: 'Quad Mirror', shortName: '4-Mirror', category: 'mirror', accentHex: '#8B5CF6' },
  { id: 'kaleidoscope', name: 'Kaleidoscope', shortName: 'Kaleido', category: 'mirror', accentHex: '#A855F7' },
  { id: 'bulge', name: 'Pop Bulge', shortName: 'Bulge', category: 'lens', accentHex: '#F97316' },
  { id: 'pinch', name: 'Alien Pinch', shortName: 'Pinch', category: 'lens', accentHex: '#F59E0B' },
  { id: 'stretch', name: 'Stretch', shortName: 'Stretch', category: 'lens', accentHex: '#FB7185' },
  { id: 'swirl', name: 'Swirl', shortName: 'Swirl', category: 'lens', accentHex: '#14B8A6' },
  { id: 'tunnel', name: 'Tunnel', shortName: 'Tunnel', category: 'lens', accentHex: '#0284C7' },
  { id: 'dent', name: 'Wobble Wave', shortName: 'Wobble', category: 'lens', accentHex: '#10B981' },
  { id: 'thermal', name: 'Thermal', shortName: 'Thermal', category: 'art', accentHex: '#EF4444' },
  { id: 'xray', name: 'X-Ray', shortName: 'X-Ray', category: 'art', accentHex: '#38BDF8' },
  { id: 'night_vision', name: 'Night Vision', shortName: 'NightCam', category: 'art', accentHex: '#22C55E' },
  { id: 'comic_sketch', name: 'Comic Ink', shortName: 'Sketch', category: 'art', accentHex: '#334155' },
  { id: 'halftone', name: 'Pop Dots', shortName: 'Pop Dots', category: 'art', accentHex: '#F43F5E' },
  { id: 'pixelate', name: '8-Bit Pixel', shortName: '8-Bit', category: 'art', accentHex: '#EAB308' },
  { id: 'rainbow_prism', name: 'Rainbow Prism', shortName: 'Prism', category: 'art', accentHex: '#D946EF' },
  { id: 'retro_crt', name: 'RGB Glitch', shortName: 'Glitch', category: 'art', accentHex: '#06B6D4' },
  { id: 'upside_down', name: 'Upside Down', shortName: 'Flip', category: 'mirror', accentHex: '#64748B' },
] as const;

export const DEFAULT_CAMERA_EFFECT_ID: CameraEffectId = 'none';

const EFFECT_BY_ID = new Map<CameraEffectId, CameraEffectDefinition>(
  CAMERA_EFFECTS.map((e) => [e.id, e])
);

export function isValidCameraEffectId(value: unknown): value is CameraEffectId {
  return typeof value === 'string' && EFFECT_BY_ID.has(value as CameraEffectId);
}

export function getCameraEffect(id: CameraEffectId | string | null | undefined): CameraEffectDefinition {
  if (typeof id === 'string' && EFFECT_BY_ID.has(id as CameraEffectId)) {
    return EFFECT_BY_ID.get(id as CameraEffectId)!;
  }
  return CAMERA_EFFECTS[0];
}

function clampNorm(v: number): number {
  return v < -1 ? -1 : v > 1 ? 1 : v;
}

/**
 * Maps a normalized destination coordinate (nx, ny) in [-1, 1] to a source coordinate
 * in [-1, 1] for barrel fisheye distortion (classic WebcamToy ultra-wide lens).
 */
export function computeFisheyeSourceCoords(nx: number, ny: number): { sx: number; sy: number } {
  const r = Math.hypot(nx, ny);
  if (r === 0) return { sx: 0, sy: 0 };
  const rn = Math.min(1.42, r);
  const strength = 0.62;
  const factor = Math.pow(rn, 1 + strength) / rn;
  const zoom = 0.86;
  return {
    sx: clampNorm(nx * factor * zoom),
    sy: clampNorm(ny * factor * zoom),
  };
}

/**
 * Maps a normalized destination coordinate (nx, ny) in [-1, 1] for playful center bulge.
 */
export function computeBulgeSourceCoords(nx: number, ny: number): { sx: number; sy: number } {
  const r = Math.hypot(nx, ny);
  const radius = 0.88;
  if (r === 0 || r >= radius) {
    return { sx: nx, sy: ny };
  }
  const frac = r / radius;
  const eased = Math.pow(frac, 1.85);
  const scale = eased / frac;
  return {
    sx: clampNorm(nx * scale),
    sy: clampNorm(ny * scale),
  };
}

/**
 * Classic WebcamToy center pinch (pulls center inward for playful alien-face squeeze).
 */
export function computePinchSourceCoords(nx: number, ny: number): { sx: number; sy: number } {
  const r = Math.hypot(nx, ny);
  const radius = 0.92;
  if (r === 0 || r >= radius) {
    return { sx: nx, sy: ny };
  }
  const frac = r / radius;
  const eased = Math.pow(frac, 0.56);
  const scale = eased / frac;
  return {
    sx: clampNorm(nx * scale),
    sy: clampNorm(ny * scale),
  };
}

/**
 * Funhouse horizontal stretch warp (widens center horizontally like a carnival mirror).
 */
export function computeStretchSourceCoords(nx: number, ny: number): { sx: number; sy: number } {
  const ax = Math.abs(nx);
  const sx = Math.sign(nx) * Math.pow(ax, 1.68);
  const sy = ny * (0.94 + 0.08 * ax);
  return {
    sx: clampNorm(sx),
    sy: clampNorm(sy),
  };
}

/**
 * Maps a normalized destination coordinate (nx, ny) in [-1, 1] for center vortex swirl.
 */
export function computeSwirlSourceCoords(nx: number, ny: number): { sx: number; sy: number } {
  const r = Math.hypot(nx, ny);
  const radius = 0.96;
  if (r === 0 || r >= radius) {
    return { sx: nx, sy: ny };
  }
  const pct = 1 - r / radius;
  const angle = pct * pct * 2.7;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  return {
    sx: clampNorm(nx * cosA - ny * sinA),
    sy: clampNorm(nx * sinA + ny * cosA),
  };
}

/**
 * Classic WebcamToy Tunnel lens (keeps center clear while stretching outer ring radially into a hyperspace tunnel).
 */
export function computeTunnelSourceCoords(nx: number, ny: number): { sx: number; sy: number } {
  const r = Math.hypot(nx, ny);
  const ring = 0.44;
  if (r <= ring || r === 0) {
    return { sx: nx, sy: ny };
  }
  const factor = ring / r;
  return {
    sx: clampNorm(nx * factor),
    sy: clampNorm(ny * factor),
  };
}

/**
 * Playful sinusoidal funhouse wave ripple ("Wobble").
 */
export function computeWobbleSourceCoords(nx: number, ny: number): { sx: number; sy: number } {
  const sx = nx + Math.sin(ny * Math.PI * 2.5) * 0.085;
  const sy = ny + Math.sin(nx * Math.PI * 2.0) * 0.055;
  return {
    sx: clampNorm(sx),
    sy: clampNorm(sy),
  };
}

/**
 * Maps grayscale luminance (0..255) to an infrared thermal false-color RGB triple.
 */
export function mapLuminanceToThermalRgb(lum: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, lum / 255));
  if (t < 0.25) {
    const u = t / 0.25;
    return [Math.round(14 + u * 54), Math.round(8 + u * 22), Math.round(70 + u * 145)];
  }
  if (t < 0.5) {
    const u = (t - 0.25) / 0.25;
    return [Math.round(68 + u * 165), Math.round(30 + u * 18), Math.round(215 - u * 105)];
  }
  if (t < 0.78) {
    const u = (t - 0.5) / 0.28;
    return [Math.round(233 + u * 22), Math.round(48 + u * 150), Math.round(110 - u * 96)];
  }
  const u = (t - 0.78) / 0.22;
  return [255, Math.round(198 + u * 57), Math.round(14 + u * 220)];
}

// Precomputed 256-entry thermal RGB table for zero-math live preview loops
const THERMAL_LUT = new Uint8Array(256 * 3);
for (let i = 0; i < 256; i++) {
  const [r, g, b] = mapLuminanceToThermalRgb(i);
  THERMAL_LUT[i * 3] = r;
  THERMAL_LUT[i * 3 + 1] = g;
  THERMAL_LUT[i * 3 + 2] = b;
}

type WarpEffectId = 'fisheye' | 'bulge' | 'pinch' | 'stretch' | 'swirl' | 'tunnel' | 'dent';

export function isGpuFastPathEffect(id: CameraEffectId): boolean {
  return (
    id === 'quadcam' ||
    id === 'grid_3x3' ||
    id === 'mirror_h' ||
    id === 'mirror_v' ||
    id === 'quad_mirror' ||
    id === 'kaleidoscope' ||
    id === 'upside_down'
  );
}

export function isWarpLensEffect(id: CameraEffectId): id is WarpEffectId {
  return (
    id === 'fisheye' ||
    id === 'bulge' ||
    id === 'pinch' ||
    id === 'stretch' ||
    id === 'swirl' ||
    id === 'tunnel' ||
    id === 'dent'
  );
}

/**
 * Computes crisp, DPR-aware internal canvas dimensions for live camera effects
 * without ever upscaling past the camera's true native resolution or starving WebRTC.
 */
export function computeCrispPreviewDimensions(options: {
  videoWidth: number;
  videoHeight: number;
  effectId: CameraEffectId;
  maxPreviewWidth?: number;
  displayWidth?: number;
  displayHeight?: number;
  devicePixelRatio?: number;
  adaptiveScale?: number;
}): { width: number; height: number } {
  const { videoWidth, videoHeight, effectId } = options;
  if (videoWidth <= 0 || videoHeight <= 0) {
    return { width: 2, height: 2 };
  }

  const nativeMax = Math.max(videoWidth, videoHeight);
  const callerCap = options.maxPreviewWidth ?? 1280;

  // Effect-tier sharpness ceilings: GPU fast paths stay full HD, Uint32Array warps stay sharp 960p-class,
  // and heavier per-pixel art filters stay crisp ~800p-class (4-5x sharper than legacy 280/360px caps).
  const tierCap = isGpuFastPathEffect(effectId)
    ? Math.min(1280, callerCap)
    : isWarpLensEffect(effectId)
      ? Math.min(960, callerCap)
      : Math.min(800, callerCap);

  // Match actual rendered CSS size * DPR (up to 2x) when available so we don't blur on Retina
  // or waste pixels rendering larger than the tile on small screens.
  const dpr = Math.max(1, Math.min(2, options.devicePixelRatio ?? 1));
  const displayMax = Math.max(options.displayWidth ?? 0, options.displayHeight ?? 0);
  const targetMax =
    displayMax > 0
      ? Math.min(nativeMax, tierCap, Math.max(540, Math.round(displayMax * dpr)))
      : Math.min(nativeMax, tierCap);

  const adaptive = Math.max(0.55, Math.min(1, options.adaptiveScale ?? 1));
  const finalMax = Math.max(2, Math.round(targetMax * adaptive));
  const scale = Math.min(1, finalMax / nativeMax);

  return {
    width: Math.max(2, Math.round(videoWidth * scale)),
    height: Math.max(2, Math.round(videoHeight * scale)),
  };
}

/**
 * Cached pixel-index lookup tables for radial/geometric warp effects so live preview
 * performs a single flat 32-bit word copy per pixel instead of trigonometry every frame.
 */
const warpLutCache = new Map<string, Int32Array>();
const MAX_LUT_ENTRIES = 24;

function isWarpEffect(id: CameraEffectId): id is WarpEffectId {
  return isWarpLensEffect(id);
}

function getWarpLookupTable(effectId: WarpEffectId, width: number, height: number): Int32Array {
  const key = `${effectId}:${width}x${height}`;
  const cached = warpLutCache.get(key);
  if (cached) return cached;

  const total = width * height;
  const lut = new Int32Array(total);
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  const invHalfW = 1 / Math.max(1, halfW);
  const invHalfH = 1 / Math.max(1, halfH);
  const maxX = width - 1;
  const maxY = height - 1;

  for (let y = 0; y < height; y++) {
    const ny = (y - halfH) * invHalfH;
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const nx = (x - halfW) * invHalfW;
      let mapped: { sx: number; sy: number };
      switch (effectId) {
        case 'fisheye':
          mapped = computeFisheyeSourceCoords(nx, ny);
          break;
        case 'bulge':
          mapped = computeBulgeSourceCoords(nx, ny);
          break;
        case 'pinch':
          mapped = computePinchSourceCoords(nx, ny);
          break;
        case 'stretch':
          mapped = computeStretchSourceCoords(nx, ny);
          break;
        case 'swirl':
          mapped = computeSwirlSourceCoords(nx, ny);
          break;
        case 'tunnel':
          mapped = computeTunnelSourceCoords(nx, ny);
          break;
        case 'dent':
          mapped = computeWobbleSourceCoords(nx, ny);
          break;
      }
      const srcX = Math.max(0, Math.min(maxX, Math.round((mapped.sx + 1) * halfW)));
      const srcY = Math.max(0, Math.min(maxY, Math.round((mapped.sy + 1) * halfH)));
      lut[rowOff + x] = srcY * width + srcX;
    }
  }

  if (warpLutCache.size >= MAX_LUT_ENTRIES) {
    const oldest = warpLutCache.keys().next().value;
    if (oldest) warpLutCache.delete(oldest);
  }
  warpLutCache.set(key, lut);
  return lut;
}

function clampByte(v: number): number {
  return v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
}

/**
 * Pure RGBA pixel effect engine. Reads `src` and writes transformed pixels to `dst`.
 * Both `src` and `dst` must have length `width * height * 4`.
 */
export function applyCameraEffectToRgba(
  src: Uint8ClampedArray,
  dst: Uint8ClampedArray,
  width: number,
  height: number,
  effectId: CameraEffectId,
  scratchLumBuf?: Uint8Array | null
): void {
  if (width <= 0 || height <= 0) return;

  if (effectId === 'none') {
    dst.set(src);
    return;
  }

  if (isWarpEffect(effectId)) {
    const lut = getWarpLookupTable(effectId, width, height);
    const total = width * height;
    if (
      (src.byteOffset & 3) === 0 &&
      (dst.byteOffset & 3) === 0 &&
      src.byteLength >= total * 4 &&
      dst.byteLength >= total * 4
    ) {
      const src32 = new Uint32Array(src.buffer, src.byteOffset, total);
      const dst32 = new Uint32Array(dst.buffer, dst.byteOffset, total);
      for (let i = 0; i < total; i++) {
        dst32[i] = src32[lut[i]];
      }
    } else {
      for (let i = 0; i < total; i++) {
        const s = lut[i] * 4;
        const d = i * 4;
        dst[d] = src[s];
        dst[d + 1] = src[s + 1];
        dst[d + 2] = src[s + 2];
        dst[d + 3] = src[s + 3];
      }
    }
    return;
  }

  if (effectId === 'mirror_h') {
    const halfW = Math.floor(width / 2);
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        const sx = x < halfW ? x : Math.max(0, width - 1 - x);
        const s = (row + sx) * 4;
        const d = (row + x) * 4;
        dst[d] = src[s];
        dst[d + 1] = src[s + 1];
        dst[d + 2] = src[s + 2];
        dst[d + 3] = src[s + 3];
      }
    }
    return;
  }

  if (effectId === 'mirror_v') {
    const halfH = Math.floor(height / 2);
    for (let y = 0; y < height; y++) {
      const sy = y < halfH ? y : Math.max(0, height - 1 - y);
      const srcRow = sy * width * 4;
      const dstRow = y * width * 4;
      dst.set(src.subarray(srcRow, srcRow + width * 4), dstRow);
    }
    return;
  }

  if (effectId === 'upside_down') {
    for (let y = 0; y < height; y++) {
      const sy = height - 1 - y;
      const srcRow = sy * width * 4;
      const dstRow = y * width * 4;
      dst.set(src.subarray(srcRow, srcRow + width * 4), dstRow);
    }
    return;
  }

  if (effectId === 'kaleidoscope') {
    const halfW = Math.floor(width / 2);
    const halfH = Math.floor(height / 2);
    for (let y = 0; y < height; y++) {
      const sy = y < halfH ? y : Math.max(0, height - 1 - y);
      const srcRow = sy * width;
      const dstRow = y * width;
      for (let x = 0; x < width; x++) {
        const sx = x < halfW ? x : Math.max(0, width - 1 - x);
        const s = (srcRow + sx) * 4;
        const d = (dstRow + x) * 4;
        dst[d] = src[s];
        dst[d + 1] = src[s + 1];
        dst[d + 2] = src[s + 2];
        dst[d + 3] = src[s + 3];
      }
    }
    return;
  }

  if (effectId === 'quad_mirror') {
    const halfW = Math.max(1, Math.floor(width / 2));
    const halfH = Math.max(1, Math.floor(height / 2));
    for (let y = 0; y < height; y++) {
      const qy = y < halfH ? 0 : 1;
      const localY = qy === 0 ? y : height - 1 - y;
      const sy = Math.min(height - 1, Math.floor((localY / Math.max(1, halfH)) * height));
      const srcRow = sy * width;
      const dstRow = y * width;
      for (let x = 0; x < width; x++) {
        const qx = x < halfW ? 0 : 1;
        const localX = qx === 0 ? x : width - 1 - x;
        const sx = Math.min(width - 1, Math.floor((localX / Math.max(1, halfW)) * width));
        const s = (srcRow + sx) * 4;
        const d = (dstRow + x) * 4;
        dst[d] = src[s];
        dst[d + 1] = src[s + 1];
        dst[d + 2] = src[s + 2];
        dst[d + 3] = src[s + 3];
      }
    }
    return;
  }

  if (effectId === 'grid_3x3') {
    const tileW = Math.max(1, Math.floor(width / 3));
    const tileH = Math.max(1, Math.floor(height / 3));
    for (let y = 0; y < height; y++) {
      const ty = Math.min(2, Math.floor(y / tileH));
      const localY = y - ty * tileH;
      const isYSeam = (ty > 0 && localY === 0) || (ty < 2 && localY === tileH - 1);
      const sy = Math.min(height - 1, Math.floor((localY / tileH) * height));
      const srcRow = sy * width;
      const dstRow = y * width;
      for (let x = 0; x < width; x++) {
        const tx = Math.min(2, Math.floor(x / tileW));
        const localX = x - tx * tileW;
        const d = (dstRow + x) * 4;
        if (isYSeam || (tx > 0 && localX === 0) || (tx < 2 && localX === tileW - 1)) {
          dst[d] = 248;
          dst[d + 1] = 246;
          dst[d + 2] = 242;
          dst[d + 3] = 255;
          continue;
        }
        const sx = Math.min(width - 1, Math.floor((localX / tileW) * width));
        const s = (srcRow + sx) * 4;
        dst[d] = src[s];
        dst[d + 1] = src[s + 1];
        dst[d + 2] = src[s + 2];
        dst[d + 3] = src[s + 3];
      }
    }
    return;
  }

  if (effectId === 'quadcam' || effectId === 'pop_art') {
    const halfW = Math.max(1, Math.floor(width / 2));
    const halfH = Math.max(1, Math.floor(height / 2));
    const popPalettes: readonly [[number, number, number], [number, number, number]][] = [
      [[42, 18, 92], [255, 112, 178]],
      [[14, 62, 108], [76, 236, 224]],
      [[116, 22, 54], [255, 224, 72]],
      [[24, 78, 52], [178, 252, 110]],
    ];

    for (let y = 0; y < height; y++) {
      const qy = y < halfH ? 0 : 1;
      const localY = qy === 0 ? y : y - halfH;
      const tileH = qy === 0 ? halfH : height - halfH;
      const sy = Math.min(height - 1, Math.floor((localY / Math.max(1, tileH)) * height));
      const dstRow = y * width;
      const srcRow = sy * width;

      for (let x = 0; x < width; x++) {
        const d = (dstRow + x) * 4;
        if (Math.abs(x - halfW) <= 1 || Math.abs(y - halfH) <= 1) {
          dst[d] = 248;
          dst[d + 1] = 246;
          dst[d + 2] = 242;
          dst[d + 3] = 255;
          continue;
        }
        const qx = x < halfW ? 0 : 1;
        const localX = qx === 0 ? x : x - halfW;
        const tileW = qx === 0 ? halfW : width - halfW;
        const sx = Math.min(width - 1, Math.floor((localX / Math.max(1, tileW)) * width));
        const s = (srcRow + sx) * 4;

        if (effectId === 'quadcam') {
          dst[d] = src[s];
          dst[d + 1] = src[s + 1];
          dst[d + 2] = src[s + 2];
          dst[d + 3] = src[s + 3];
        } else {
          const lum = (src[s] * 77 + src[s + 1] * 150 + src[s + 2] * 29) >> 8;
          const t = Math.max(0, Math.min(1, lum / 255 - 0.16) * 1.42);
          const quadIdx = qy * 2 + qx;
          const [dark, light] = popPalettes[quadIdx];
          dst[d] = clampByte(dark[0] + (light[0] - dark[0]) * t);
          dst[d + 1] = clampByte(dark[1] + (light[1] - dark[1]) * t);
          dst[d + 2] = clampByte(dark[2] + (light[2] - dark[2]) * t);
          dst[d + 3] = src[s + 3];
        }
      }
    }
    return;
  }

  if (effectId === 'thermal') {
    for (let i = 0; i < src.length; i += 4) {
      const lum = (src[i] * 77 + src[i + 1] * 150 + src[i + 2] * 29) >> 8;
      const off = lum * 3;
      dst[i] = THERMAL_LUT[off];
      dst[i + 1] = THERMAL_LUT[off + 1];
      dst[i + 2] = THERMAL_LUT[off + 2];
      dst[i + 3] = src[i + 3];
    }
    return;
  }

  if (effectId === 'xray') {
    for (let i = 0; i < src.length; i += 4) {
      const lum = (src[i] * 77 + src[i + 1] * 150 + src[i + 2] * 29) >> 8;
      const inv = 255 - lum;
      dst[i] = Math.round(inv * 0.28);
      dst[i + 1] = clampByte(inv * 0.88 + 14);
      dst[i + 2] = clampByte(inv * 1.15 + 24);
      dst[i + 3] = src[i + 3];
    }
    return;
  }

  if (effectId === 'night_vision') {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const invMaxR2 = 1 / Math.max(1, cx * cx + cy * cy);
    for (let y = 0; y < height; y++) {
      const dy = y - cy;
      const scan = y % 2 === 0 ? 1.06 : 0.84;
      const row = y * width;
      for (let x = 0; x < width; x++) {
        const dx = x - cx;
        const vig = Math.max(0.32, 1 - (dx * dx + dy * dy) * invMaxR2 * 0.72);
        const i = (row + x) * 4;
        const lum = (src[i] * 77 + src[i + 1] * 150 + src[i + 2] * 29) >> 8;
        const boosted = Math.min(255, lum * 1.28 * scan * vig);
        dst[i] = Math.round(boosted * 0.14);
        dst[i + 1] = clampByte(boosted * 1.08 + 8);
        dst[i + 2] = Math.round(boosted * 0.24);
        dst[i + 3] = src[i + 3];
      }
    }
    return;
  }

  if (effectId === 'pixelate') {
    const block = Math.max(4, Math.round(Math.min(width, height) / 36));
    for (let by = 0; by < height; by += block) {
      const sy = Math.min(height - 1, by + (block >> 1));
      const maxY = Math.min(height, by + block);
      for (let bx = 0; bx < width; bx += block) {
        const sx = Math.min(width - 1, bx + (block >> 1));
        const s = (sy * width + sx) * 4;
        // Slight 8-bit color quantization for authentic arcade crispness
        const r = src[s] & 0xf0;
        const g = src[s + 1] & 0xf0;
        const b = src[s + 2] & 0xf0;
        const a = src[s + 3];
        const maxX = Math.min(width, bx + block);
        for (let y = by; y < maxY; y++) {
          let d = (y * width + bx) * 4;
          for (let x = bx; x < maxX; x++, d += 4) {
            dst[d] = r;
            dst[d + 1] = g;
            dst[d + 2] = b;
            dst[d + 3] = a;
          }
        }
      }
    }
    return;
  }

  if (effectId === 'halftone') {
    const cell = Math.max(5, Math.round(Math.min(width, height) / 44));
    const half = cell * 0.5;
    for (let y = 0; y < height; y++) {
      const cy = Math.floor(y / cell) * cell + half;
      const dy = y - cy;
      const sampleY = Math.min(height - 1, Math.floor(cy));
      const row = y * width;
      const sampleRow = sampleY * width;
      for (let x = 0; x < width; x++) {
        const cx = Math.floor(x / cell) * cell + half;
        const dx = x - cx;
        const sampleX = Math.min(width - 1, Math.floor(cx));
        const s = (sampleRow + sampleX) * 4;
        const lum = (src[s] * 77 + src[s + 1] * 150 + src[s + 2] * 29) >> 8;
        const dotR = (1 - lum / 255) * half * 1.18;
        const d = (row + x) * 4;
        if (dx * dx + dy * dy <= dotR * dotR) {
          dst[d] = Math.round(src[s] * 0.42 + 18);
          dst[d + 1] = Math.round(src[s + 1] * 0.32 + 14);
          dst[d + 2] = Math.round(src[s + 2] * 0.52 + 32);
        } else {
          dst[d] = 250;
          dst[d + 1] = 244;
          dst[d + 2] = 232;
        }
        dst[d + 3] = src[d + 3];
      }
    }
    return;
  }

  if (effectId === 'rainbow_prism') {
    const invSpan = 1 / Math.max(1, width + height);
    const shift = Math.max(2, Math.round(width * 0.008));
    for (let y = 0; y < height; y++) {
      const row = y * width;
      for (let x = 0; x < width; x++) {
        const t = (x + y) * invSpan * 6.283185;
        const pr = 128 + 127 * Math.sin(t);
        const pg = 128 + 127 * Math.sin(t + 2.0944);
        const pb = 128 + 127 * Math.sin(t + 4.1888);

        const rx = Math.max(0, x - shift);
        const bx = Math.min(width - 1, x + shift);
        const rIdx = (row + rx) * 4;
        const gIdx = (row + x) * 4;
        const bIdx = (row + bx) * 4;

        dst[gIdx] = clampByte(src[rIdx] * 0.72 + pr * 0.34);
        dst[gIdx + 1] = clampByte(src[gIdx + 1] * 0.72 + pg * 0.34);
        dst[gIdx + 2] = clampByte(src[bIdx + 2] * 0.72 + pb * 0.34);
        dst[gIdx + 3] = src[gIdx + 3];
      }
    }
    return;
  }

  if (effectId === 'comic_sketch') {
    const pixelCount = width * height;
    const lumBuf =
      scratchLumBuf && scratchLumBuf.length === pixelCount
        ? scratchLumBuf
        : new Uint8Array(pixelCount);
    for (let i = 0, p = 0; i < src.length; i += 4, p++) {
      lumBuf[p] = (src[i] * 77 + src[i + 1] * 150 + src[i + 2] * 29) >> 8;
    }

    for (let y = 0; y < height; y++) {
      const yPrev = y > 0 ? y - 1 : 0;
      const yNext = y < height - 1 ? y + 1 : height - 1;
      for (let x = 0; x < width; x++) {
        const xPrev = x > 0 ? x - 1 : 0;
        const xNext = x < width - 1 ? x + 1 : width - 1;

        const gx = Math.abs(lumBuf[y * width + xNext] - lumBuf[y * width + xPrev]);
        const gy = Math.abs(lumBuf[yNext * width + x] - lumBuf[yPrev * width + x]);
        const edge = Math.min(255, (gx + gy) * 2.6);
        const baseLum = lumBuf[y * width + x];
        const tone = baseLum > 165 ? 250 : baseLum > 95 ? 222 : 168;
        const ink = Math.max(18, Math.round(tone - edge * 0.92));

        const d = (y * width + x) * 4;
        dst[d] = ink;
        dst[d + 1] = Math.max(16, ink - 3);
        dst[d + 2] = Math.max(14, ink - 8);
        dst[d + 3] = src[d + 3];
      }
    }
    return;
  }

  if (effectId === 'retro_crt') {
    const shift = Math.max(2, Math.round(width * 0.011));
    for (let y = 0; y < height; y++) {
      const row = y * width;
      const scanline = y % 3 === 0 ? 0.82 : 1.03;
      for (let x = 0; x < width; x++) {
        const rx = Math.max(0, x - shift);
        const bx = Math.min(width - 1, x + shift);
        const rIdx = (row + rx) * 4;
        const gIdx = (row + x) * 4;
        const bIdx = (row + bx) * 4;

        dst[gIdx] = clampByte(src[rIdx] * scanline);
        dst[gIdx + 1] = clampByte(src[gIdx + 1] * scanline);
        dst[gIdx + 2] = clampByte(src[bIdx + 2] * scanline);
        dst[gIdx + 3] = src[gIdx + 3];
      }
    }
  }
}

export interface CameraEffectScratchBuffers {
  scratchCanvas?: HTMLCanvasElement | null;
  srcBuffer?: Uint8ClampedArray | null;
  lumBuffer?: Uint8Array | null;
}

function getScratchCanvas(
  width: number,
  height: number,
  scratch?: CameraEffectScratchBuffers
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; ephemeral: boolean } | null {
  if (typeof document === 'undefined') return null;
  let canvas = scratch?.scratchCanvas ?? null;
  let ephemeral = false;
  if (!canvas) {
    canvas = document.createElement('canvas');
    if (scratch) {
      scratch.scratchCanvas = canvas;
    } else {
      ephemeral = true;
    }
  }
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  return { canvas, ctx, ephemeral };
}

/**
 * Applies any WebcamToy-style camera effect onto a 2D canvas.
 * Uses GPU-native `drawImage` fast paths for tiling & mirror effects to keep dual live sessions
 * silky smooth without blocking WebRTC or WebSocket heartbeats.
 */
export function applyCameraEffectToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  effectId: CameraEffectId,
  scratch?: CameraEffectScratchBuffers
): void {
  if (effectId === 'none' || width <= 0 || height <= 0) return;

  // GPU-native fast paths (zero getImageData CPU readback!)
  if (isGpuFastPathEffect(effectId)) {
    const temp = getScratchCanvas(width, height, scratch);
    if (temp) {
      const { canvas: snap, ctx: snapCtx, ephemeral } = temp;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      snapCtx.imageSmoothingEnabled = true;
      snapCtx.imageSmoothingQuality = 'high';
      snapCtx.clearRect(0, 0, width, height);
      snapCtx.drawImage(ctx.canvas, 0, 0, width, height);

      if (effectId === 'quadcam') {
        const halfW = Math.floor(width / 2);
        const halfH = Math.floor(height / 2);
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(snap, 0, 0, width, height, 0, 0, halfW, halfH);
        ctx.drawImage(snap, 0, 0, width, height, halfW, 0, width - halfW, halfH);
        ctx.drawImage(snap, 0, 0, width, height, 0, halfH, halfW, height - halfH);
        ctx.drawImage(snap, 0, 0, width, height, halfW, halfH, width - halfW, height - halfH);
        const seam = Math.max(2, Math.round(Math.min(width, height) * 0.004));
        ctx.fillStyle = '#F8F6F2';
        ctx.fillRect(halfW - Math.floor(seam / 2), 0, seam, height);
        ctx.fillRect(0, halfH - Math.floor(seam / 2), width, seam);
      } else if (effectId === 'grid_3x3') {
        const cw = width / 3;
        const ch = height / 3;
        ctx.clearRect(0, 0, width, height);
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            ctx.drawImage(snap, 0, 0, width, height, c * cw, r * ch, cw, ch);
          }
        }
        const seam = Math.max(2, Math.round(Math.min(width, height) * 0.004));
        ctx.fillStyle = '#F8F6F2';
        ctx.fillRect(Math.round(cw) - Math.floor(seam / 2), 0, seam, height);
        ctx.fillRect(Math.round(cw * 2) - Math.floor(seam / 2), 0, seam, height);
        ctx.fillRect(0, Math.round(ch) - Math.floor(seam / 2), width, seam);
        ctx.fillRect(0, Math.round(ch * 2) - Math.floor(seam / 2), width, seam);
      } else if (effectId === 'mirror_h') {
        const halfW = Math.floor(width / 2);
        ctx.save();
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(snap, 0, 0, halfW, height, 0, 0, width - halfW, height);
        ctx.restore();
      } else if (effectId === 'mirror_v') {
        const halfH = Math.floor(height / 2);
        ctx.save();
        ctx.translate(0, height);
        ctx.scale(1, -1);
        ctx.drawImage(snap, 0, 0, width, halfH, 0, 0, width, height - halfH);
        ctx.restore();
      } else if (effectId === 'upside_down') {
        ctx.save();
        ctx.clearRect(0, 0, width, height);
        ctx.translate(0, height);
        ctx.scale(1, -1);
        ctx.drawImage(snap, 0, 0, width, height);
        ctx.restore();
      } else if (effectId === 'kaleidoscope') {
        const halfW = Math.floor(width / 2);
        const halfH = Math.floor(height / 2);
        // Top-right mirrors top-left horizontally
        ctx.save();
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(snap, 0, 0, halfW, halfH, 0, 0, width - halfW, halfH);
        ctx.restore();
        // Bottom half mirrors top half vertically
        snapCtx.clearRect(0, 0, width, height);
        snapCtx.drawImage(ctx.canvas, 0, 0, width, height);
        ctx.save();
        ctx.translate(0, height);
        ctx.scale(1, -1);
        ctx.drawImage(snap, 0, 0, width, halfH, 0, 0, width, height - halfH);
        ctx.restore();
      } else if (effectId === 'quad_mirror') {
        const halfW = Math.floor(width / 2);
        const halfH = Math.floor(height / 2);
        ctx.clearRect(0, 0, width, height);
        // Top-left: normal
        ctx.drawImage(snap, 0, 0, width, height, 0, 0, halfW, halfH);
        // Top-right: flipped X
        ctx.save();
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(snap, 0, 0, width, height, 0, 0, width - halfW, halfH);
        ctx.restore();
        // Bottom-left: flipped Y
        ctx.save();
        ctx.translate(0, height);
        ctx.scale(1, -1);
        ctx.drawImage(snap, 0, 0, width, height, 0, 0, halfW, height - halfH);
        ctx.restore();
        // Bottom-right: flipped X & Y
        ctx.save();
        ctx.translate(width, height);
        ctx.scale(-1, -1);
        ctx.drawImage(snap, 0, 0, width, height, 0, 0, width - halfW, height - halfH);
        ctx.restore();
      }

      if (ephemeral) {
        snap.width = 0;
        snap.height = 0;
      }
      return;
    }
  }

  // Pixel pipeline with zero-allocation buffer reuse when scratch is supplied
  const imgData = ctx.getImageData(0, 0, width, height);
  const byteLen = imgData.data.length;
  let srcCopy = scratch?.srcBuffer ?? null;
  if (!srcCopy || srcCopy.length !== byteLen) {
    srcCopy = new Uint8ClampedArray(byteLen);
    if (scratch) {
      scratch.srcBuffer = srcCopy;
    }
  }
  srcCopy.set(imgData.data);
  let lumBuf = scratch?.lumBuffer ?? null;
  if (effectId === 'comic_sketch') {
    const pixelCount = width * height;
    if (!lumBuf || lumBuf.length !== pixelCount) {
      lumBuf = new Uint8Array(pixelCount);
      if (scratch) {
        scratch.lumBuffer = lumBuf;
      }
    }
  }
  applyCameraEffectToRgba(srcCopy, imgData.data, width, height, effectId, lumBuf);
  ctx.putImageData(imgData, 0, 0);
}
