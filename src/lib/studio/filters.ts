import type { AdjustmentKey, AdjustmentValues, FilterPresetId } from './types';

export interface AdjustmentDefinition {
  key: AdjustmentKey;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit: string;
  formatValue: (value: number) => string;
}

export const DEFAULT_ADJUSTMENTS: AdjustmentValues = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  tint: 0,
  exposure: 0,
  highlights: 0,
  shadows: 0,
};

export const ADJUSTMENT_DEFINITIONS: readonly AdjustmentDefinition[] = [
  {
    key: 'exposure',
    label: 'Exposure',
    min: -100,
    max: 100,
    step: 1,
    defaultValue: 0,
    unit: 'EV',
    formatValue: (v) => `${v >= 0 ? '+' : ''}${(v / 50).toFixed(2)} EV`,
  },
  {
    key: 'brightness',
    label: 'Brightness',
    min: -100,
    max: 100,
    step: 1,
    defaultValue: 0,
    unit: '',
    formatValue: (v) => `${v > 0 ? '+' : ''}${v}`,
  },
  {
    key: 'contrast',
    label: 'Contrast',
    min: -100,
    max: 100,
    step: 1,
    defaultValue: 0,
    unit: '',
    formatValue: (v) => `${v > 0 ? '+' : ''}${v}`,
  },
  {
    key: 'highlights',
    label: 'Highlights',
    min: -100,
    max: 100,
    step: 1,
    defaultValue: 0,
    unit: '',
    formatValue: (v) => `${v > 0 ? '+' : ''}${v}`,
  },
  {
    key: 'shadows',
    label: 'Shadows',
    min: -100,
    max: 100,
    step: 1,
    defaultValue: 0,
    unit: '',
    formatValue: (v) => `${v > 0 ? '+' : ''}${v}`,
  },
  {
    key: 'saturation',
    label: 'Saturation',
    min: -100,
    max: 100,
    step: 1,
    defaultValue: 0,
    unit: '',
    formatValue: (v) => `${v > 0 ? '+' : ''}${v}`,
  },
  {
    key: 'temperature',
    label: 'Temperature',
    min: -100,
    max: 100,
    step: 1,
    defaultValue: 0,
    unit: '',
    formatValue: (v) => `${v > 0 ? '+' : ''}${v}`,
  },
  {
    key: 'tint',
    label: 'Tint',
    min: -100,
    max: 100,
    step: 1,
    defaultValue: 0,
    unit: '',
    formatValue: (v) => `${v > 0 ? '+' : ''}${v}`,
  },
] as const;

export interface FilterColorProfile {
  /** Multiplicative RGB gain */
  rgbGain: readonly [number, number, number];
  /** Additive RGB offset (-60..60) */
  rgbOffset: readonly [number, number, number];
  /** Contrast multiplier (0.7..1.45) */
  contrast: number;
  /** Saturation multiplier (0 = B&W, 1 = neutral, 1.35 = vivid) */
  saturation: number;
  /** Black point lift for matte/fade look (0..38) */
  blackLift: number;
  /** Highlight roll-off compression (0..26) */
  highlightRollOff: number;
  /** Shadow tint RGB added proportionally to dark tones */
  shadowTint: readonly [number, number, number];
  /** Highlight tint RGB added proportionally to bright tones */
  highlightTint: readonly [number, number, number];
  /** Subtle warm/soft bloom lift on upper midtones (0..1) */
  softGlow: number;
  /** Radial edge vignette strength (0..0.45) */
  vignette: number;
  /** Deterministic micro-grain amplitude (0..14) */
  grain: number;
}

export interface FilterPresetDefinition {
  id: FilterPresetId;
  name: string;
  shortLabel: string;
  description: string;
  swatchGradient: string;
  profile: FilterColorProfile;
}

export const FILTER_PRESETS: readonly FilterPresetDefinition[] = [
  {
    id: 'original',
    name: 'Original',
    shortLabel: 'Original',
    description: 'Unmodified natural color from your captured frame.',
    swatchGradient: 'linear-gradient(135deg, #E8E3DC 0%, #B8B0A6 100%)',
    profile: {
      rgbGain: [1, 1, 1],
      rgbOffset: [0, 0, 0],
      contrast: 1,
      saturation: 1,
      blackLift: 0,
      highlightRollOff: 0,
      shadowTint: [0, 0, 0],
      highlightTint: [0, 0, 0],
      softGlow: 0,
      vignette: 0,
      grain: 0,
    },
  },
  {
    id: 'warm_film',
    name: 'Warm Film',
    shortLabel: 'Warm Film',
    description: 'Amber-balanced 35mm portrait stock with creamy highlights and gentle grain.',
    swatchGradient: 'linear-gradient(135deg, #F0C49A 0%, #B96B48 100%)',
    profile: {
      rgbGain: [1.07, 1.01, 0.91],
      rgbOffset: [6, 2, -6],
      contrast: 1.06,
      saturation: 1.08,
      blackLift: 10,
      highlightRollOff: 6,
      shadowTint: [10, 4, -6],
      highlightTint: [14, 7, -8],
      softGlow: 0.08,
      vignette: 0.16,
      grain: 6,
    },
  },
  {
    id: 'soft_matte',
    name: 'Soft Matte',
    shortLabel: 'Soft Matte',
    description: 'Velvety lifted blacks, gentle highlight roll-off, and calm muted tones.',
    swatchGradient: 'linear-gradient(135deg, #E2D9CE 0%, #8F867D 100%)',
    profile: {
      rgbGain: [1.01, 1.0, 0.98],
      rgbOffset: [2, 2, 1],
      contrast: 0.88,
      saturation: 0.82,
      blackLift: 28,
      highlightRollOff: 16,
      shadowTint: [8, 6, 8],
      highlightTint: [4, 2, -2],
      softGlow: 0.12,
      vignette: 0.08,
      grain: 3,
    },
  },
  {
    id: 'classic_monochrome',
    name: 'Classic Monochrome',
    shortLabel: 'Mono',
    description: 'Timeless silver-gelatin black & white with crisp tonal separation.',
    swatchGradient: 'linear-gradient(135deg, #F2F2F2 0%, #242427 100%)',
    profile: {
      rgbGain: [1.02, 1.02, 1.02],
      rgbOffset: [0, 0, 0],
      contrast: 1.24,
      saturation: 0,
      blackLift: 4,
      highlightRollOff: 4,
      shadowTint: [0, 0, 0],
      highlightTint: [0, 0, 0],
      softGlow: 0,
      vignette: 0.18,
      grain: 7,
    },
  },
  {
    id: 'cool_studio',
    name: 'Cool Studio',
    shortLabel: 'Cool Studio',
    description: 'Clean daylight strobe balance with crisp cobalt-tinted shadows.',
    swatchGradient: 'linear-gradient(135deg, #CFE2F5 0%, #3F638E 100%)',
    profile: {
      rgbGain: [0.93, 1.01, 1.09],
      rgbOffset: [-5, 1, 8],
      contrast: 1.1,
      saturation: 0.96,
      blackLift: 4,
      highlightRollOff: 2,
      shadowTint: [-8, 2, 16],
      highlightTint: [-4, 2, 8],
      softGlow: 0,
      vignette: 0.08,
      grain: 0,
    },
  },
  {
    id: 'golden_hour',
    name: 'Golden Hour',
    shortLabel: 'Golden Hr',
    description: 'Sunlit honey highlights, warm terracotta glow, and rich luminous midtones.',
    swatchGradient: 'linear-gradient(135deg, #FBD28B 0%, #D96D36 100%)',
    profile: {
      rgbGain: [1.14, 1.04, 0.84],
      rgbOffset: [12, 5, -10],
      contrast: 1.08,
      saturation: 1.2,
      blackLift: 8,
      highlightRollOff: 6,
      shadowTint: [14, 2, -10],
      highlightTint: [24, 14, -14],
      softGlow: 0.22,
      vignette: 0.14,
      grain: 2,
    },
  },
  {
    id: 'vintage_fade',
    name: 'Vintage Fade',
    shortLabel: 'Vintage',
    description: 'Archival 70s print fade with dusty teal shadows and sun-warmed cream whites.',
    swatchGradient: 'linear-gradient(135deg, #E8D5B5 0%, #5B736E 100%)',
    profile: {
      rgbGain: [1.04, 1.01, 0.92],
      rgbOffset: [6, 4, -2],
      contrast: 0.86,
      saturation: 0.72,
      blackLift: 34,
      highlightRollOff: 20,
      shadowTint: [-6, 12, 14],
      highlightTint: [18, 12, -10],
      softGlow: 0.1,
      vignette: 0.24,
      grain: 11,
    },
  },
  {
    id: 'high_contrast',
    name: 'High Contrast',
    shortLabel: 'Hi-Contrast',
    description: 'Bold editorial punch with deep shadows, crisp highlights, and vivid color.',
    swatchGradient: 'linear-gradient(135deg, #FF7058 0%, #191820 100%)',
    profile: {
      rgbGain: [1.03, 1.02, 1.03],
      rgbOffset: [-4, -4, -4],
      contrast: 1.38,
      saturation: 1.22,
      blackLift: 0,
      highlightRollOff: 0,
      shadowTint: [-6, -6, -4],
      highlightTint: [8, 8, 6],
      softGlow: 0,
      vignette: 0.12,
      grain: 0,
    },
  },
  {
    id: 'soft_glow',
    name: 'Soft Glow',
    shortLabel: 'Soft Glow',
    description: 'Airy pro-mist diffusion with pastel highlight bloom and flattering skin warmth.',
    swatchGradient: 'linear-gradient(135deg, #FCE7EC 0%, #D99B9C 100%)',
    profile: {
      rgbGain: [1.05, 1.02, 1.01],
      rgbOffset: [10, 8, 8],
      contrast: 0.91,
      saturation: 0.94,
      blackLift: 16,
      highlightRollOff: 10,
      shadowTint: [10, 6, 10],
      highlightTint: [16, 12, 14],
      softGlow: 0.36,
      vignette: 0.06,
      grain: 2,
    },
  },
  {
    id: 'cinematic',
    name: 'Cinematic',
    shortLabel: 'Cinematic',
    description: 'Theatrical teal-shadow and warm-amber highlight split toning with dramatic depth.',
    swatchGradient: 'linear-gradient(135deg, #E8A76E 0%, #1D4B5A 100%)',
    profile: {
      rgbGain: [1.04, 1.0, 0.98],
      rgbOffset: [-2, 0, 2],
      contrast: 1.2,
      saturation: 1.04,
      blackLift: 6,
      highlightRollOff: 8,
      shadowTint: [-18, 8, 22],
      highlightTint: [22, 10, -14],
      softGlow: 0.06,
      vignette: 0.28,
      grain: 5,
    },
  },
] as const;

export function getFilterPreset(id: FilterPresetId): FilterPresetDefinition {
  const found = FILTER_PRESETS.find((preset) => preset.id === id);
  return found ?? FILTER_PRESETS[0];
}

export function hasNonDefaultAdjustments(adjustments: AdjustmentValues): boolean {
  return (Object.keys(DEFAULT_ADJUSTMENTS) as AdjustmentKey[]).some(
    (key) => adjustments[key] !== DEFAULT_ADJUSTMENTS[key]
  );
}

export function validateFilterRegistry(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (FILTER_PRESETS.length !== 10) {
    errors.push(`Expected 10 filter presets, found ${FILTER_PRESETS.length}.`);
  }
  const ids = new Set<string>();
  for (const preset of FILTER_PRESETS) {
    if (ids.has(preset.id)) {
      errors.push(`Duplicate filter preset id: ${preset.id}`);
    }
    ids.add(preset.id);
    if (!preset.name.trim()) {
      errors.push(`Filter preset ${preset.id} is missing a display name.`);
    }
  }
  if (ADJUSTMENT_DEFINITIONS.length !== 8) {
    errors.push(`Expected 8 adjustment sliders, found ${ADJUSTMENT_DEFINITIONS.length}.`);
  }
  return { valid: errors.length === 0, errors };
}
