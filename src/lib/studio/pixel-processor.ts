import { getFilterPreset, hasNonDefaultAdjustments } from './filters';
import type { FilterColorProfile } from './filters';
import type { AdjustmentValues, FilterPresetId } from './types';

function clamp255(value: number): number {
  if (value <= 0) return 0;
  if (value >= 255) return 255;
  return value;
}

/**
 * Deterministic fast hash for repeatable film grain across preview and export renders.
 */
function deterministicNoise(index: number): number {
  let n = (index ^ 61) ^ (index >>> 16);
  n = n + (n << 3);
  n = n ^ (n >>> 4);
  n = Math.imul(n, 0x27d4eb2d);
  n = n ^ (n >>> 15);
  return ((n >>> 0) / 4294967295) * 2 - 1; // -1..1
}

/**
 * Applies a Phase 6 FilterColorProfile directly onto an RGBA buffer with smooth 0..100 intensity blending.
 * Shared by both Creative Studio and the filter-first Photobooth capture pipeline.
 */
export function applyFilterProfileToRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  preset: FilterColorProfile,
  filterIntensity: number
): void {
  const t = Math.max(0, Math.min(100, filterIntensity)) / 100;
  if (t <= 0) {
    return;
  }

  const fGainR = 1 + (preset.rgbGain[0] - 1) * t;
  const fGainG = 1 + (preset.rgbGain[1] - 1) * t;
  const fGainB = 1 + (preset.rgbGain[2] - 1) * t;
  const fOffR = preset.rgbOffset[0] * t;
  const fOffG = preset.rgbOffset[1] * t;
  const fOffB = preset.rgbOffset[2] * t;
  const fContrast = 1 + (preset.contrast - 1) * t;
  const fSat = 1 + (preset.saturation - 1) * t;
  const fBlackLift = preset.blackLift * t;
  const fHighRoll = preset.highlightRollOff * t;
  const fShadowR = preset.shadowTint[0] * t;
  const fShadowG = preset.shadowTint[1] * t;
  const fShadowB = preset.shadowTint[2] * t;
  const fHighR = preset.highlightTint[0] * t;
  const fHighG = preset.highlightTint[1] * t;
  const fHighB = preset.highlightTint[2] * t;
  const fGlow = preset.softGlow * t;
  const fVignette = preset.vignette * t;
  const fGrain = preset.grain * t;

  const invHalfW = width > 1 ? 2 / width : 0;
  const invHalfH = height > 1 ? 2 / height : 0;

  let pixelIndex = 0;
  for (let y = 0; y < height; y++) {
    const ny = y * invHalfH - 1;
    const ny2 = ny * ny;
    for (let x = 0; x < width; x++) {
      const i = pixelIndex * 4;
      let r = rgba[i] * fGainR + fOffR;
      let g = rgba[i + 1] * fGainG + fOffG;
      let b = rgba[i + 2] * fGainB + fOffB;

      if (fContrast !== 1) {
        r = (r - 128) * fContrast + 128;
        g = (g - 128) * fContrast + 128;
        b = (b - 128) * fContrast + 128;
      }

      if (fSat !== 1) {
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        r = luma + (r - luma) * fSat;
        g = luma + (g - luma) * fSat;
        b = luma + (b - luma) * fSat;
      }

      const normLuma = clamp255(0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const shadowWeight = Math.max(0, 1 - normLuma * 1.65);
      const highlightWeight = Math.max(0, (normLuma - 0.38) / 0.62);

      r += fShadowR * shadowWeight + fHighR * highlightWeight;
      g += fShadowG * shadowWeight + fHighG * highlightWeight;
      b += fShadowB * shadowWeight + fHighB * highlightWeight;

      if (fGlow > 0) {
        const bloom = Math.pow(normLuma, 1.4) * 34 * fGlow;
        r += bloom;
        g += bloom * 0.96;
        b += bloom * 0.94;
      }

      if (fBlackLift > 0 || fHighRoll > 0) {
        const span = (255 - fBlackLift - fHighRoll) / 255;
        r = fBlackLift + clamp255(r) * span;
        g = fBlackLift + clamp255(g) * span;
        b = fBlackLift + clamp255(b) * span;
      }

      if (fVignette > 0) {
        const nx = x * invHalfW - 1;
        const dist2 = nx * nx + ny2;
        if (dist2 > 0.35) {
          const vigFactor = Math.max(0.45, 1 - (dist2 - 0.35) * fVignette * 0.85);
          r *= vigFactor;
          g *= vigFactor;
          b *= vigFactor;
        }
      }

      if (fGrain > 0) {
        const noise = deterministicNoise(pixelIndex) * fGrain;
        r += noise;
        g += noise;
        b += noise;
      }

      rgba[i] = clamp255(r);
      rgba[i + 1] = clamp255(g);
      rgba[i + 2] = clamp255(b);
      pixelIndex += 1;
    }
  }
}

/**
 * Applies all 8 real-time color adjustments followed by the selected filter preset
 * (blended smoothly by filterIntensity 0..100) directly onto an RGBA Uint8ClampedArray.
 *
 * Pure and DOM-free: runs identically in unit tests, preview canvases, and full-res export canvases.
 */
export function applyColorAndFilterPipeline(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  adjustments: AdjustmentValues,
  filterId: FilterPresetId,
  filterIntensity: number
): void {
  const hasAdj = hasNonDefaultAdjustments(adjustments);
  const t = Math.max(0, Math.min(100, filterIntensity)) / 100;
  const applyFilter = filterId !== 'original' && t > 0;

  if (!hasAdj && !applyFilter) {
    return;
  }

  const preset = getFilterPreset(filterId).profile;

  // Precompute adjustment scalars
  const exposureGain = Math.pow(2, adjustments.exposure / 50); // -100 -> 0.25x, +100 -> 4.0x
  const brightnessOffset = adjustments.brightness * 1.15;
  const contrastFactor =
    adjustments.contrast >= 0
      ? 1 + (adjustments.contrast / 100) * 1.15
      : 1 + (adjustments.contrast / 100) * 0.72;
  const satFactor = 1 + adjustments.saturation / 100; // -100 -> 0 (grayscale), +100 -> 2.0
  const tempShift = adjustments.temperature * 0.65;
  const tintShift = adjustments.tint * 0.55;
  const highlightAdj = adjustments.highlights * 0.9;
  const shadowAdj = adjustments.shadows * 0.9;

  // Precompute filter blended scalars
  const fGainR = 1 + (preset.rgbGain[0] - 1) * t;
  const fGainG = 1 + (preset.rgbGain[1] - 1) * t;
  const fGainB = 1 + (preset.rgbGain[2] - 1) * t;
  const fOffR = preset.rgbOffset[0] * t;
  const fOffG = preset.rgbOffset[1] * t;
  const fOffB = preset.rgbOffset[2] * t;
  const fContrast = 1 + (preset.contrast - 1) * t;
  const fSat = 1 + (preset.saturation - 1) * t;
  const fBlackLift = preset.blackLift * t;
  const fHighRoll = preset.highlightRollOff * t;
  const fShadowR = preset.shadowTint[0] * t;
  const fShadowG = preset.shadowTint[1] * t;
  const fShadowB = preset.shadowTint[2] * t;
  const fHighR = preset.highlightTint[0] * t;
  const fHighG = preset.highlightTint[1] * t;
  const fHighB = preset.highlightTint[2] * t;
  const fGlow = preset.softGlow * t;
  const fVignette = preset.vignette * t;
  const fGrain = preset.grain * t;

  const invHalfW = width > 1 ? 2 / width : 0;
  const invHalfH = height > 1 ? 2 / height : 0;

  let pixelIndex = 0;
  for (let y = 0; y < height; y++) {
    const ny = y * invHalfH - 1;
    const ny2 = ny * ny;
    for (let x = 0; x < width; x++) {
      const i = pixelIndex * 4;
      let r = rgba[i];
      let g = rgba[i + 1];
      let b = rgba[i + 2];

      // 1. User 8-slider real-time adjustments
      if (hasAdj) {
        // Exposure (EV gain)
        if (adjustments.exposure !== 0) {
          r *= exposureGain;
          g *= exposureGain;
          b *= exposureGain;
        }

        // Brightness
        if (adjustments.brightness !== 0) {
          r += brightnessOffset;
          g += brightnessOffset;
          b += brightnessOffset;
        }

        // Contrast around 128 midpoint
        if (adjustments.contrast !== 0) {
          r = (r - 128) * contrastFactor + 128;
          g = (g - 128) * contrastFactor + 128;
          b = (b - 128) * contrastFactor + 128;
        }

        // Highlights & Shadows selective luminance recovery
        if (adjustments.highlights !== 0 || adjustments.shadows !== 0) {
          const luma = (0.2126 * clamp255(r) + 0.7152 * clamp255(g) + 0.0722 * clamp255(b)) / 255;
          if (adjustments.highlights !== 0 && luma > 0.45) {
            const weight = Math.pow((luma - 0.45) / 0.55, 1.35);
            const delta = highlightAdj * weight;
            r += delta;
            g += delta;
            b += delta;
          }
          if (adjustments.shadows !== 0 && luma < 0.55) {
            const weight = Math.pow((0.55 - luma) / 0.55, 1.35);
            const delta = shadowAdj * weight;
            r += delta;
            g += delta;
            b += delta;
          }
        }

        // Temperature (warm +R/-B, cool -R/+B) & Tint (green +G vs magenta +R/+B)
        if (adjustments.temperature !== 0) {
          r += tempShift;
          g += tempShift * 0.14;
          b -= tempShift;
        }
        if (adjustments.tint !== 0) {
          g += tintShift;
          r -= tintShift * 0.45;
          b -= tintShift * 0.45;
        }

        // Saturation (Rec.709 perceptual luminance)
        if (adjustments.saturation !== 0) {
          const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          r = luma + (r - luma) * satFactor;
          g = luma + (g - luma) * satFactor;
          b = luma + (b - luma) * satFactor;
        }

        r = clamp255(r);
        g = clamp255(g);
        b = clamp255(b);
      }

      // 2. Selected Filter Preset (blended smoothly by filterIntensity)
      if (applyFilter) {
        // Channel gains & offsets
        r = r * fGainR + fOffR;
        g = g * fGainG + fOffG;
        b = b * fGainB + fOffB;

        // Filter contrast
        if (fContrast !== 1) {
          r = (r - 128) * fContrast + 128;
          g = (g - 128) * fContrast + 128;
          b = (b - 128) * fContrast + 128;
        }

        // Filter saturation (e.g., 0 for Classic Monochrome)
        if (fSat !== 1) {
          const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          r = luma + (r - luma) * fSat;
          g = luma + (g - luma) * fSat;
          b = luma + (b - luma) * fSat;
        }

        // Split-tone shadows & highlights + soft glow bloom lift
        const normLuma = clamp255(0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        const shadowWeight = Math.max(0, 1 - normLuma * 1.65);
        const highlightWeight = Math.max(0, (normLuma - 0.38) / 0.62);

        r += fShadowR * shadowWeight + fHighR * highlightWeight;
        g += fShadowG * shadowWeight + fHighG * highlightWeight;
        b += fShadowB * shadowWeight + fHighB * highlightWeight;

        if (fGlow > 0) {
          const bloom = Math.pow(normLuma, 1.4) * 34 * fGlow;
          r += bloom;
          g += bloom * 0.96;
          b += bloom * 0.94;
        }

        // Matte black lift & highlight roll-off compression
        if (fBlackLift > 0 || fHighRoll > 0) {
          const span = (255 - fBlackLift - fHighRoll) / 255;
          r = fBlackLift + clamp255(r) * span;
          g = fBlackLift + clamp255(g) * span;
          b = fBlackLift + clamp255(b) * span;
        }

        // Radial vignette
        if (fVignette > 0) {
          const nx = x * invHalfW - 1;
          const dist2 = nx * nx + ny2;
          if (dist2 > 0.35) {
            const vigFactor = Math.max(0.45, 1 - (dist2 - 0.35) * fVignette * 0.85);
            r *= vigFactor;
            g *= vigFactor;
            b *= vigFactor;
          }
        }

        // Subtle deterministic grain
        if (fGrain > 0) {
          const noise = deterministicNoise(pixelIndex) * fGrain;
          r += noise;
          g += noise;
          b += noise;
        }
      }

      rgba[i] = clamp255(r);
      rgba[i + 1] = clamp255(g);
      rgba[i + 2] = clamp255(b);
      pixelIndex += 1;
    }
  }
}
