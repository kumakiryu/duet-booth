import { getFilterPreset } from '../studio/filters';
import type { FilterColorProfile } from '../studio/filters';
import { applyFilterProfileToRgba } from '../studio/pixel-processor';
import type { FilterPresetId } from '../studio/types';

export type BoothFilterId =
  | 'original'
  | 'natural'
  | 'warm'
  | 'vintage'
  | 'soft'
  | 'vivid'
  | 'bw'
  | 'dreamy';

export interface BoothFilterSelection {
  readonly id: BoothFilterId;
  readonly intensity: number; // 0..100
}

export interface BoothFilterDefinition {
  readonly id: BoothFilterId;
  readonly name: string;
  readonly shortName: string;
  readonly studioPresetId: FilterPresetId;
  readonly swatchGradient: string;
  /** CSS filter parameters blended linearly from identity by intensity (0..1). */
  readonly cssParams: {
    readonly brightness: number; // 1 = neutral
    readonly contrast: number; // 1 = neutral
    readonly saturate: number; // 1 = neutral
    readonly sepia: number; // 0 = neutral
    readonly hueRotateDeg: number; // 0 = neutral
  };
  /** Exact Phase 6 FilterColorProfile used to bake pixels identically during capture. */
  readonly profile: FilterColorProfile;
}

export const DEFAULT_BOOTH_FILTER_ID: BoothFilterId = 'original';
export const DEFAULT_BOOTH_FILTER_INTENSITY = 85;

const NATURAL_PROFILE: FilterColorProfile = {
  rgbGain: [1.03, 1.02, 1.0],
  rgbOffset: [4, 3, 2],
  contrast: 1.04,
  saturation: 1.05,
  blackLift: 3,
  highlightRollOff: 3,
  shadowTint: [3, 2, 0],
  highlightTint: [5, 4, 1],
  softGlow: 0.06,
  vignette: 0.04,
  grain: 0,
};

const VIVID_PROFILE: FilterColorProfile = {
  rgbGain: [1.05, 1.03, 1.04],
  rgbOffset: [2, 1, 0],
  contrast: 1.12,
  saturation: 1.28,
  blackLift: 0,
  highlightRollOff: 2,
  shadowTint: [2, 0, 5],
  highlightTint: [6, 4, -2],
  softGlow: 0.04,
  vignette: 0.05,
  grain: 0,
};

/**
 * Curated 8-filter preset registry for the filter-first Photobooth experience (v1.3.1).
 * Reuses Phase 6 Creative Studio filter profiles and pixel pipeline for consistent
 * live camera preview and captured frame rendering.
 */
export const BOOTH_FILTERS: readonly BoothFilterDefinition[] = [
  {
    id: 'original',
    name: 'Original',
    shortName: 'Original',
    studioPresetId: 'original',
    swatchGradient: 'linear-gradient(135deg, #E8DFD4 0%, #B8ABA0 100%)',
    cssParams: { brightness: 1, contrast: 1, saturate: 1, sepia: 0, hueRotateDeg: 0 },
    profile: getFilterPreset('original').profile,
  },
  {
    id: 'natural',
    name: 'Natural',
    shortName: 'Natural',
    studioPresetId: 'cool_studio',
    swatchGradient: 'linear-gradient(135deg, #F4E6D8 0%, #C99D82 100%)',
    cssParams: { brightness: 1.04, contrast: 1.04, saturate: 1.03, sepia: 0.04, hueRotateDeg: 0 },
    profile: NATURAL_PROFILE,
  },
  {
    id: 'warm',
    name: 'Warm',
    shortName: 'Warm',
    studioPresetId: 'warm_film',
    swatchGradient: 'linear-gradient(135deg, #F6C58F 0%, #C66D42 100%)',
    cssParams: { brightness: 1.05, contrast: 1.06, saturate: 1.12, sepia: 0.24, hueRotateDeg: -4 },
    profile: getFilterPreset('warm_film').profile,
  },
  {
    id: 'vintage',
    name: 'Vintage',
    shortName: 'Vintage',
    studioPresetId: 'vintage_fade',
    swatchGradient: 'linear-gradient(135deg, #DFC7A5 0%, #7F6354 100%)',
    cssParams: { brightness: 1.03, contrast: 0.92, saturate: 0.82, sepia: 0.34, hueRotateDeg: -6 },
    profile: getFilterPreset('vintage_fade').profile,
  },
  {
    id: 'soft',
    name: 'Soft',
    shortName: 'Soft',
    studioPresetId: 'soft_matte',
    swatchGradient: 'linear-gradient(135deg, #EAE2DB 0%, #B9AEAC 100%)',
    cssParams: { brightness: 1.06, contrast: 0.92, saturate: 0.92, sepia: 0.08, hueRotateDeg: 0 },
    profile: getFilterPreset('soft_matte').profile,
  },
  {
    id: 'vivid',
    name: 'Vivid',
    shortName: 'Vivid',
    studioPresetId: 'high_contrast',
    swatchGradient: 'linear-gradient(135deg, #F98B62 0%, #5273D8 100%)',
    cssParams: { brightness: 1.03, contrast: 1.12, saturate: 1.32, sepia: 0, hueRotateDeg: 0 },
    profile: VIVID_PROFILE,
  },
  {
    id: 'bw',
    name: 'Black & White',
    shortName: 'B&W',
    studioPresetId: 'classic_monochrome',
    swatchGradient: 'linear-gradient(135deg, #ECECEB 0%, #242327 100%)',
    cssParams: { brightness: 1.02, contrast: 1.16, saturate: 0, sepia: 0, hueRotateDeg: 0 },
    profile: getFilterPreset('classic_monochrome').profile,
  },
  {
    id: 'dreamy',
    name: 'Dreamy',
    shortName: 'Dreamy',
    studioPresetId: 'soft_glow',
    swatchGradient: 'linear-gradient(135deg, #FADAD4 0%, #C6A6CF 100%)',
    cssParams: { brightness: 1.09, contrast: 0.94, saturate: 1.08, sepia: 0.14, hueRotateDeg: 6 },
    profile: getFilterPreset('soft_glow').profile,
  },
];

const BOOTH_FILTER_MAP = new Map<BoothFilterId, BoothFilterDefinition>(
  BOOTH_FILTERS.map((preset) => [preset.id, preset])
);

export function isValidBoothFilterId(value: unknown): value is BoothFilterId {
  return typeof value === 'string' && BOOTH_FILTER_MAP.has(value as BoothFilterId);
}

export function getBoothFilter(id: BoothFilterId | string | null | undefined): BoothFilterDefinition {
  if (id && BOOTH_FILTER_MAP.has(id as BoothFilterId)) {
    return BOOTH_FILTER_MAP.get(id as BoothFilterId)!;
  }
  return BOOTH_FILTER_MAP.get('original')!;
}

export function clampBoothFilterIntensity(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BOOTH_FILTER_INTENSITY;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Generates an instant GPU-accelerated CSS filter string for the live camera preview.
 * Blends linearly with intensity (0..100) so live preview and baked canvas output stay aligned.
 */
export function buildBoothFilterCss(
  filterId: BoothFilterId | string | null | undefined,
  intensity: number = DEFAULT_BOOTH_FILTER_INTENSITY
): string {
  const preset = getBoothFilter(filterId);
  const clamped = clampBoothFilterIntensity(intensity);
  if (preset.id === 'original' || clamped <= 0) {
    return 'none';
  }

  const t = clamped / 100;
  const parts: string[] = [];

  const brightness = 1 + (preset.cssParams.brightness - 1) * t;
  const contrast = 1 + (preset.cssParams.contrast - 1) * t;
  const saturate = 1 + (preset.cssParams.saturate - 1) * t;
  const sepia = preset.cssParams.sepia * t;
  const hueRotate = preset.cssParams.hueRotateDeg * t;

  if (Math.abs(brightness - 1) > 0.005) {
    parts.push(`brightness(${brightness.toFixed(3)})`);
  }
  if (Math.abs(contrast - 1) > 0.005) {
    parts.push(`contrast(${contrast.toFixed(3)})`);
  }
  if (Math.abs(saturate - 1) > 0.005) {
    parts.push(`saturate(${saturate.toFixed(3)})`);
  }
  if (sepia > 0.005) {
    parts.push(`sepia(${sepia.toFixed(3)})`);
  }
  if (Math.abs(hueRotate) > 0.1) {
    parts.push(`hue-rotate(${hueRotate.toFixed(1)}deg)`);
  }

  return parts.length > 0 ? parts.join(' ') : 'none';
}

/**
 * Applies the selected booth filter directly to RGBA pixel data using the shared Phase 6 pixel pipeline.
 */
export function applyBoothFilterToRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  filterId: BoothFilterId | string | null | undefined,
  intensity: number = DEFAULT_BOOTH_FILTER_INTENSITY
): void {
  const preset = getBoothFilter(filterId);
  const clamped = clampBoothFilterIntensity(intensity);
  if (preset.id === 'original' || clamped <= 0) {
    return;
  }
  applyFilterProfileToRgba(rgba, width, height, preset.profile, clamped);
}
