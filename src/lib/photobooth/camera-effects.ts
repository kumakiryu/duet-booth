/**
 * DuetBooth Live Camera Lens & Fun Effects Engine (WebcamToy-style).
 * Pure, deterministic RGBA/canvas pixel transformations shared identically between
 * live webcam preview (<LiveCameraEffectCanvas>) and final photo capture (PhotoCaptureService).
 */

export type CameraEffectId =
  | 'none'
  | 'fisheye'
  | 'quadcam'
  | 'pop_art'
  | 'mirror_h'
  | 'mirror_v'
  | 'kaleidoscope'
  | 'bulge'
  | 'swirl'
  | 'thermal'
  | 'comic_sketch'
  | 'retro_crt';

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
  { id: 'pop_art', name: 'Pop Art', shortName: 'Pop Art', category: 'art', accentHex: '#EC4899' },
  { id: 'mirror_h', name: 'Mirror', shortName: 'Mirror', category: 'mirror', accentHex: '#0EA5E9' },
  { id: 'mirror_v', name: 'Reflect', shortName: 'Reflect', category: 'mirror', accentHex: '#6366F1' },
  { id: 'kaleidoscope', name: 'Kaleidoscope', shortName: 'Kaleido', category: 'mirror', accentHex: '#A855F7' },
  { id: 'bulge', name: 'Pop Bulge', shortName: 'Bulge', category: 'lens', accentHex: '#F97316' },
  { id: 'swirl', name: 'Swirl', shortName: 'Swirl', category: 'lens', accentHex: '#14B8A6' },
  { id: 'thermal', name: 'Thermal', shortName: 'Thermal', category: 'art', accentHex: '#EF4444' },
  { id: 'comic_sketch', name: 'Comic Ink', shortName: 'Sketch', category: 'art', accentHex: '#334155' },
  { id: 'retro_crt', name: 'RGB Glitch', shortName: 'Glitch', category: 'art', accentHex: '#06B6D4' },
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

/**
 * Maps a normalized destination coordinate (nx, ny) in [-1, 1] to a source coordinate
 * in [-1, 1] for barrel fisheye distortion (classic WebcamToy ultra-wide lens).
 */
export function computeFisheyeSourceCoords(nx: number, ny: number): { sx: number; sy: number } {
  const r = Math.hypot(nx, ny);
  if (r === 0) return { sx: 0, sy: 0 };
  // Smooth barrel curve: maps center zoomed out slightly and bends edges inward
  const rn = Math.min(1.42, r);
  const strength = 0.62;
  const factor = Math.pow(rn, 1 + strength) / rn;
  // Slightly scale to keep full frame filled cleanly without black corners
  const zoom = 0.86;
  return {
    sx: Math.max(-1, Math.min(1, nx * factor * zoom)),
    sy: Math.max(-1, Math.min(1, ny * factor * zoom)),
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
    sx: Math.max(-1, Math.min(1, nx * scale)),
    sy: Math.max(-1, Math.min(1, ny * scale)),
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
    sx: Math.max(-1, Math.min(1, nx * cosA - ny * sinA)),
    sy: Math.max(-1, Math.min(1, nx * sinA + ny * cosA)),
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

/**
 * Cached coordinate lookup tables for radial warp effects so 30-60fps live preview
 * performs a single flat Int32Array lookup per pixel instead of trigonometry every frame.
 */
const warpLutCache = new Map<string, Int32Array>();
const MAX_LUT_ENTRIES = 12;

function getWarpLookupTable(
  effectId: 'fisheye' | 'bulge' | 'swirl',
  width: number,
  height: number
): Int32Array {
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
      const mapped =
        effectId === 'fisheye'
          ? computeFisheyeSourceCoords(nx, ny)
          : effectId === 'bulge'
            ? computeBulgeSourceCoords(nx, ny)
            : computeSwirlSourceCoords(nx, ny);
      const srcX = Math.max(0, Math.min(maxX, Math.round((mapped.sx + 1) * halfW)));
      const srcY = Math.max(0, Math.min(maxY, Math.round((mapped.sy + 1) * halfH)));
      lut[rowOff + x] = (srcY * width + srcX) * 4;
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
  effectId: CameraEffectId
): void {
  if (width <= 0 || height <= 0) return;

  if (effectId === 'none') {
    dst.set(src);
    return;
  }

  if (effectId === 'fisheye' || effectId === 'bulge' || effectId === 'swirl') {
    const lut = getWarpLookupTable(effectId, width, height);
    const total = width * height;
    for (let i = 0; i < total; i++) {
      const s = lut[i];
      const d = i * 4;
      dst[d] = src[s];
      dst[d + 1] = src[s + 1];
      dst[d + 2] = src[s + 2];
      dst[d + 3] = src[s + 3];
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

  if (effectId === 'quadcam' || effectId === 'pop_art') {
    const halfW = Math.max(1, Math.floor(width / 2));
    const halfH = Math.max(1, Math.floor(height / 2));
    // Pop art 4-quadrant duotone palettes: [darkRGB, lightRGB]
    const popPalettes: readonly [[number, number, number], [number, number, number]][] = [
      [[42, 18, 92], [255, 112, 178]],   // Top-left: Violet / Hot Pink
      [[14, 62, 108], [76, 236, 224]],   // Top-right: Deep Cobalt / Electric Cyan
      [[116, 22, 54], [255, 224, 72]],   // Bottom-left: Berry / Pop Yellow
      [[24, 78, 52], [178, 252, 110]],   // Bottom-right: Emerald / Acid Lime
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
        // Crisp 2px center seam between the 4 cameras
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
          // Slight posterization / contrast curve for authentic screenprint look
          const t = Math.max(0, Math.min(1, ((lum / 255) - 0.16) * 1.42));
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
      const [r, g, b] = mapLuminanceToThermalRgb(lum);
      dst[i] = r;
      dst[i + 1] = g;
      dst[i + 2] = b;
      dst[i + 3] = src[i + 3];
    }
    return;
  }

  if (effectId === 'comic_sketch') {
    // High-contrast ink edge detection on warm comic paper
    const lumBuf = new Uint8Array(width * height);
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
        // Blend crisp ink contours with soft shaded paper tones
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

/**
 * Convenience helper applying any WebcamToy-style camera effect directly onto a 2D canvas.
 */
export function applyCameraEffectToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  effectId: CameraEffectId
): void {
  if (effectId === 'none' || width <= 0 || height <= 0) return;

  // Fast path for quadcam using native GPU-accelerated drawImage when possible
  if (effectId === 'quadcam') {
    const snapshot = document.createElement('canvas');
    snapshot.width = width;
    snapshot.height = height;
    const snapCtx = snapshot.getContext('2d');
    if (snapCtx) {
      snapCtx.drawImage(ctx.canvas, 0, 0, width, height);
      const halfW = Math.floor(width / 2);
      const halfH = Math.floor(height / 2);
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(snapshot, 0, 0, width, height, 0, 0, halfW, halfH);
      ctx.drawImage(snapshot, 0, 0, width, height, halfW, 0, width - halfW, halfH);
      ctx.drawImage(snapshot, 0, 0, width, height, 0, halfH, halfW, height - halfH);
      ctx.drawImage(snapshot, 0, 0, width, height, halfW, halfH, width - halfW, height - halfH);
      // Clean thin white divider cross
      const seam = Math.max(2, Math.round(Math.min(width, height) * 0.004));
      ctx.fillStyle = '#F8F6F2';
      ctx.fillRect(halfW - Math.floor(seam / 2), 0, seam, height);
      ctx.fillRect(0, halfH - Math.floor(seam / 2), width, seam);
      snapshot.width = 0;
      snapshot.height = 0;
      return;
    }
  }

  const imgData = ctx.getImageData(0, 0, width, height);
  const srcCopy = new Uint8ClampedArray(imgData.data);
  applyCameraEffectToRgba(srcCopy, imgData.data, width, height, effectId);
  ctx.putImageData(imgData, 0, 0);
}
