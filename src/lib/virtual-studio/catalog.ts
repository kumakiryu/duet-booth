import {
  DEFAULT_PHOTOBOOTH_LAYOUT_ID,
  PHOTOBOOTH_LAYOUTS,
} from '../photobooth/layouts.ts';
import type { PhotoboothLayoutId } from '../photobooth/types.ts';
import type {
  SeasonalVariantId,
  SharedSessionStudioState,
  StudioCaptionConfig,
  StudioCaptionPosition,
  StudioCaptionStyle,
  StudioLightingSettings,
  StudioPropDefinition,
  StudioPropId,
  StudioPropPlacement,
  VirtualEnvironmentDefinition,
  VirtualEnvironmentId,
  VirtualStudioConfig,
} from './types.ts';

export const DEFAULT_VIRTUAL_ENVIRONMENT_ID: VirtualEnvironmentId = 'minimal_white_studio';
export const DEFAULT_SEASONAL_VARIANT_ID: SeasonalVariantId = 'spring_bloom';
export const MAX_STUDIO_PROPS = 8;
export const MAX_STUDIO_PRESETS_PER_USER = 24;
export const MAX_PRESET_NAME_LENGTH = 60;
export const MAX_STUDIO_CAPTION_LENGTH = 48;

export const SEASONAL_VARIANTS: readonly {
  id: SeasonalVariantId;
  label: string;
  accent: string;
  glowPrimary: string;
  glowSecondary: string;
  backdropA: string;
  backdropB: string;
}[] = [
  {
    id: 'spring_bloom',
    label: 'Spring Bloom',
    accent: '#D96B93',
    glowPrimary: 'rgba(244, 169, 196, 0.34)',
    glowSecondary: 'rgba(176, 224, 198, 0.28)',
    backdropA: '#FDF4F7',
    backdropB: '#EBF7F0',
  },
  {
    id: 'summer_sun',
    label: 'Summer Sun',
    accent: '#E07A2F',
    glowPrimary: 'rgba(255, 198, 92, 0.36)',
    glowSecondary: 'rgba(98, 200, 219, 0.26)',
    backdropA: '#FFF8EC',
    backdropB: '#E7F6FA',
  },
  {
    id: 'autumn_amber',
    label: 'Autumn Amber',
    accent: '#B8542A',
    glowPrimary: 'rgba(227, 134, 72, 0.36)',
    glowSecondary: 'rgba(153, 86, 52, 0.26)',
    backdropA: '#FBF2EA',
    backdropB: '#EFE0D1',
  },
  {
    id: 'winter_frost',
    label: 'Winter Frost',
    accent: '#4F7CAC',
    glowPrimary: 'rgba(165, 216, 255, 0.36)',
    glowSecondary: 'rgba(209, 226, 248, 0.30)',
    backdropA: '#F2F7FC',
    backdropB: '#DFECF7',
  },
] as const;

export const VIRTUAL_ENVIRONMENTS: readonly VirtualEnvironmentDefinition[] = [
  {
    id: 'neon_studio',
    name: 'Neon Studio',
    tagline: 'Electric rim light & vibrant club atmosphere',
    description:
      'Dual-tone magenta and cyan rim light overlays with crisp studio edge framing for modern night-out portraits.',
    renderMode: 'atmosphere_overlay',
    palette: {
      backdropA: '#130D24',
      backdropB: '#1F1438',
      glowPrimary: 'rgba(236, 72, 153, 0.34)',
      glowSecondary: 'rgba(34, 211, 238, 0.30)',
      accent: '#EC4899',
      border: '#5B2B82',
      frameInk: '#F9E6FF',
      isDark: true,
    },
    defaultLighting: {
      brightness: 2,
      warmth: -8,
      colorTint: -16,
      ambientGlow: 58,
      vignette: 42,
      softEffect: 24,
      environmentIntensity: 80,
    },
    recommendedProps: ['neon_ring', 'neon_bolt', 'sparkle_burst'],
    frameStyle: 'neon_rim',
    filterSignature: {
      contrastDelta: 10,
      saturateDelta: 22,
      sepiaBase: 0,
      hueShiftDeg: -4,
    },
  },
  {
    id: 'cozy_room',
    name: 'Cozy Room',
    tagline: 'Warm tungsten lamp glow & soft linen tone',
    description:
      'Inviting amber indoor keylight with gentle vignette falloff and tactile warm framing.',
    renderMode: 'atmosphere_overlay',
    palette: {
      backdropA: '#2B201A',
      backdropB: '#443226',
      glowPrimary: 'rgba(251, 178, 92, 0.34)',
      glowSecondary: 'rgba(217, 119, 6, 0.20)',
      accent: '#D97706',
      border: '#7C5840',
      frameInk: '#FFF5E8',
      isDark: true,
    },
    defaultLighting: {
      brightness: 4,
      warmth: 24,
      colorTint: 6,
      ambientGlow: 46,
      vignette: 32,
      softEffect: 22,
      environmentIntensity: 75,
    },
    recommendedProps: ['floating_hearts', 'polaroid_tape', 'sparkle_burst'],
    frameStyle: 'warm_mat',
    filterSignature: {
      contrastDelta: 2,
      saturateDelta: 6,
      sepiaBase: 14,
      hueShiftDeg: 0,
    },
  },
  {
    id: 'dreamy_pastel',
    name: 'Dreamy Pastel',
    tagline: 'Airy lavender bloom & soft pearl diffusion',
    description:
      'Delicate rose-and-lilac atmospheric wash with gentle soft-focus bloom for bright, airy portraits.',
    renderMode: 'atmosphere_overlay',
    palette: {
      backdropA: '#F6F0FA',
      backdropB: '#FCEEF5',
      glowPrimary: 'rgba(196, 155, 255, 0.34)',
      glowSecondary: 'rgba(251, 182, 206, 0.30)',
      accent: '#8B5CF6',
      border: '#D8C7EE',
      frameInk: '#3D2A5C',
      isDark: false,
    },
    defaultLighting: {
      brightness: 8,
      warmth: 4,
      colorTint: -10,
      ambientGlow: 50,
      vignette: 16,
      softEffect: 40,
      environmentIntensity: 75,
    },
    recommendedProps: ['star_cluster', 'floating_hearts', 'rainbow_prism'],
    frameStyle: 'pastel_bloom',
    filterSignature: {
      contrastDelta: -6,
      saturateDelta: 8,
      sepiaBase: 4,
      hueShiftDeg: -3,
    },
  },
  {
    id: 'vintage_film_room',
    name: 'Vintage Film Room',
    tagline: '35mm archival stock, light leak & film gate',
    description:
      'Classic analog print stock tone with subtle sprocket framing, organic grain, and warm edge halation.',
    renderMode: 'atmosphere_overlay',
    palette: {
      backdropA: '#231D18',
      backdropB: '#382D24',
      glowPrimary: 'rgba(232, 146, 74, 0.32)',
      glowSecondary: 'rgba(181, 88, 52, 0.22)',
      accent: '#C96F3B',
      border: '#6A5444',
      frameInk: '#F6E8D5',
      isDark: true,
    },
    defaultLighting: {
      brightness: -2,
      warmth: 20,
      colorTint: 8,
      ambientGlow: 36,
      vignette: 48,
      softEffect: 18,
      environmentIntensity: 82,
    },
    recommendedProps: ['film_sprockets', 'vintage_stamp', 'polaroid_tape'],
    frameStyle: 'film_gate',
    filterSignature: {
      contrastDelta: 8,
      saturateDelta: -18,
      sepiaBase: 28,
      hueShiftDeg: -2,
    },
  },
  {
    id: 'minimal_white_studio',
    name: 'Minimal White Studio',
    tagline: 'Clean editorial keylight & crisp gallery edge',
    description:
      'Balanced neutral portrait illumination with ultra-clean hairline studio margins and zero color cast.',
    renderMode: 'atmosphere_overlay',
    palette: {
      backdropA: '#F8F8F7',
      backdropB: '#ECECE9',
      glowPrimary: 'rgba(255, 255, 255, 0.34)',
      glowSecondary: 'rgba(214, 211, 209, 0.22)',
      accent: '#18181B',
      border: '#D4D4D8',
      frameInk: '#27272A',
      isDark: false,
    },
    defaultLighting: {
      brightness: 6,
      warmth: 0,
      colorTint: 0,
      ambientGlow: 20,
      vignette: 12,
      softEffect: 10,
      environmentIntensity: 60,
    },
    recommendedProps: ['focus_reticle', 'camera_rec_hud', 'vintage_stamp'],
    frameStyle: 'editorial_hairline',
    filterSignature: {
      contrastDelta: 4,
      saturateDelta: -4,
      sepiaBase: 0,
      hueShiftDeg: 0,
    },
  },
  {
    id: 'sunset_lounge',
    name: 'Sunset Lounge',
    tagline: 'Golden-hour coral glow & warm dusk flare',
    description:
      'Directional golden-hour sunlight wash blending apricot highlights with velvety twilight shadows.',
    renderMode: 'atmosphere_overlay',
    palette: {
      backdropA: '#301A1D',
      backdropB: '#592C27',
      glowPrimary: 'rgba(251, 146, 60, 0.40)',
      glowSecondary: 'rgba(244, 63, 94, 0.26)',
      accent: '#F97316',
      border: '#9A4A3A',
      frameInk: '#FFF1E6',
      isDark: true,
    },
    defaultLighting: {
      brightness: 4,
      warmth: 34,
      colorTint: 12,
      ambientGlow: 56,
      vignette: 34,
      softEffect: 28,
      environmentIntensity: 82,
    },
    recommendedProps: ['rainbow_prism', 'sparkle_burst', 'floating_hearts'],
    frameStyle: 'sunset_wash',
    filterSignature: {
      contrastDelta: 6,
      saturateDelta: 18,
      sepiaBase: 16,
      hueShiftDeg: -4,
    },
  },
  {
    id: 'arcade_night',
    name: 'Arcade Night',
    tagline: 'Retro phosphor glow & playful CRT scanlines',
    description:
      'Electric cobalt and violet cabinet glow paired with crisp viewfinder corners and subtle retro scanlines.',
    renderMode: 'atmosphere_overlay',
    palette: {
      backdropA: '#0E1226',
      backdropB: '#181E42',
      glowPrimary: 'rgba(56, 189, 248, 0.34)',
      glowSecondary: 'rgba(168, 85, 247, 0.30)',
      accent: '#38BDF8',
      border: '#334685',
      frameInk: '#E0F2FE',
      isDark: true,
    },
    defaultLighting: {
      brightness: 0,
      warmth: -18,
      colorTint: -14,
      ambientGlow: 52,
      vignette: 44,
      softEffect: 14,
      environmentIntensity: 82,
    },
    recommendedProps: ['camera_rec_hud', 'neon_bolt', 'star_cluster'],
    frameStyle: 'arcade_crt',
    filterSignature: {
      contrastDelta: 12,
      saturateDelta: 20,
      sepiaBase: 0,
      hueShiftDeg: 6,
    },
  },
  {
    id: 'seasonal_studio',
    name: 'Seasonal Studio',
    tagline: 'Configurable Spring, Summer, Autumn & Winter mood',
    description:
      'Switch effortlessly between four curated seasonal color palettes, ambient lighting washes, and matching seasonal accents.',
    renderMode: 'atmosphere_overlay',
    palette: {
      backdropA: '#FDF4F7',
      backdropB: '#EBF7F0',
      glowPrimary: 'rgba(244, 169, 196, 0.34)',
      glowSecondary: 'rgba(176, 224, 198, 0.28)',
      accent: '#D96B93',
      border: '#DFC5D0',
      frameInk: '#4A2B38',
      isDark: false,
    },
    defaultLighting: {
      brightness: 5,
      warmth: 6,
      colorTint: 0,
      ambientGlow: 42,
      vignette: 22,
      softEffect: 24,
      environmentIntensity: 75,
    },
    recommendedProps: ['seasonal_blossom', 'sparkle_burst', 'polaroid_tape'],
    frameStyle: 'seasonal_crest',
    filterSignature: {
      contrastDelta: 2,
      saturateDelta: 10,
      sepiaBase: 4,
      hueShiftDeg: 0,
    },
  },
] as const;

export const STUDIO_PROPS_CATALOG: readonly StudioPropDefinition[] = [
  { id: 'floating_hearts', label: 'Floating Hearts', category: 'mood', defaultScale: 1.0, accentColor: '#F43F5E' },
  { id: 'star_cluster', label: 'Star Cluster', category: 'mood', defaultScale: 1.0, accentColor: '#F59E0B' },
  { id: 'sparkle_burst', label: 'Sparkles', category: 'mood', defaultScale: 0.95, accentColor: '#FDE047' },
  { id: 'film_sprockets', label: 'Film Strip Edge', category: 'cinema', defaultScale: 1.1, accentColor: '#E7E5E4' },
  { id: 'seasonal_blossom', label: 'Seasonal Accent', category: 'seasonal', defaultScale: 1.05, accentColor: '#EC4899' },
  { id: 'neon_ring', label: 'Neon Halo', category: 'neon', defaultScale: 1.15, accentColor: '#22D3EE' },
  { id: 'neon_bolt', label: 'Neon Bolt', category: 'neon', defaultScale: 0.95, accentColor: '#E879F9' },
  { id: 'camera_rec_hud', label: 'REC Viewfinder', category: 'cinema', defaultScale: 1.0, accentColor: '#EF4444' },
  { id: 'focus_reticle', label: 'Focus Reticle', category: 'cinema', defaultScale: 1.1, accentColor: '#F8FAFC' },
  { id: 'polaroid_tape', label: 'Washi Tape', category: 'mood', defaultScale: 1.05, accentColor: '#F5D0A9' },
  { id: 'rainbow_prism', label: 'Light Prism', category: 'neon', defaultScale: 1.1, accentColor: '#C084FC' },
  { id: 'vintage_stamp', label: 'Studio Stamp', category: 'cinema', defaultScale: 1.0, accentColor: '#F59E0B' },
] as const;

const ENVIRONMENT_ID_SET = new Set<string>(VIRTUAL_ENVIRONMENTS.map((e) => e.id));
const SEASONAL_VARIANT_SET = new Set<string>(SEASONAL_VARIANTS.map((s) => s.id));
const PROP_ID_SET = new Set<string>(STUDIO_PROPS_CATALOG.map((p) => p.id));
const LAYOUT_ID_SET = new Set<string>(PHOTOBOOTH_LAYOUTS.map((l) => l.id));
const CAPTION_POSITION_SET = new Set<string>(['bottom', 'top']);
const CAPTION_STYLE_SET = new Set<string>(['editorial', 'neon', 'film', 'handwritten']);

const DISALLOWED_MARKUP_RE = /<|>|javascript:|vbscript:|data:text\/html|on\w+\s*=/i;

export function isValidVirtualEnvironmentId(value: unknown): value is VirtualEnvironmentId {
  return typeof value === 'string' && ENVIRONMENT_ID_SET.has(value);
}

export function isValidSeasonalVariantId(value: unknown): value is SeasonalVariantId {
  return typeof value === 'string' && SEASONAL_VARIANT_SET.has(value);
}

export function isValidStudioPropId(value: unknown): value is StudioPropId {
  return typeof value === 'string' && PROP_ID_SET.has(value);
}

export function getVirtualEnvironment(
  id: string | null | undefined
): VirtualEnvironmentDefinition {
  const found = VIRTUAL_ENVIRONMENTS.find((env) => env.id === id);
  return found ?? VIRTUAL_ENVIRONMENTS[4]; // minimal_white_studio fallback
}

export function getSeasonalVariant(id: string | null | undefined) {
  return SEASONAL_VARIANTS.find((s) => s.id === id) ?? SEASONAL_VARIANTS[0];
}

export function getEffectiveEnvironmentPalette(
  environmentId: VirtualEnvironmentId,
  seasonalVariant: SeasonalVariantId
) {
  const env = getVirtualEnvironment(environmentId);
  if (env.id !== 'seasonal_studio') {
    return env.palette;
  }
  const season = getSeasonalVariant(seasonalVariant);
  return {
    ...env.palette,
    backdropA: season.backdropA,
    backdropB: season.backdropB,
    glowPrimary: season.glowPrimary,
    glowSecondary: season.glowSecondary,
    accent: season.accent,
  };
}

export function getStudioPropDefinition(id: StudioPropId): StudioPropDefinition {
  return STUDIO_PROPS_CATALOG.find((p) => p.id === id) ?? STUDIO_PROPS_CATALOG[0];
}

export function createDefaultVirtualStudioConfig(
  environmentId: VirtualEnvironmentId = DEFAULT_VIRTUAL_ENVIRONMENT_ID,
  layoutId: PhotoboothLayoutId = DEFAULT_PHOTOBOOTH_LAYOUT_ID
): VirtualStudioConfig {
  const env = getVirtualEnvironment(environmentId);
  return {
    enabled: true,
    environmentId: env.id,
    seasonalVariant: DEFAULT_SEASONAL_VARIANT_ID,
    lighting: { ...env.defaultLighting },
    props: [],
    caption: {
      text: '',
      position: 'bottom',
      style: 'editorial',
    },
    layoutId: LAYOUT_ID_SET.has(layoutId) ? layoutId : DEFAULT_PHOTOBOOTH_LAYOUT_ID,
  };
}

export function applyEnvironmentPreset(
  current: VirtualStudioConfig,
  nextEnvironmentId: VirtualEnvironmentId
): VirtualStudioConfig {
  const env = getVirtualEnvironment(nextEnvironmentId);
  return {
    ...current,
    enabled: true,
    environmentId: env.id,
    lighting: { ...env.defaultLighting },
  };
}

function clampNumber(value: unknown, min: number, max: number, fallback: number, decimals = 0): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  const clamped = Math.max(min, Math.min(max, num));
  if (decimals === 0) return Math.round(clamped);
  const factor = 10 ** decimals;
  return Math.round(clamped * factor) / factor;
}

export function sanitizePlainStudioText(raw: unknown, maxLength: number): {
  ok: true;
  value: string;
} | {
  ok: false;
  error: string;
} {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: '' };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Text must be a plain string.' };
  }
  const cleaned = raw.replace(/\0/g, '').replace(/[\r\n\t]+/g, ' ').trim();
  if (cleaned.length > maxLength) {
    return { ok: false, error: `Text cannot exceed ${maxLength} characters.` };
  }
  if (DISALLOWED_MARKUP_RE.test(cleaned)) {
    return { ok: false, error: 'HTML markup, angle brackets, or script content is not allowed.' };
  }
  return { ok: true, value: cleaned };
}

export function validateVirtualStudioConfig(
  raw: unknown
): { ok: true; value: VirtualStudioConfig } | { ok: false; code: string; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      code: 'INVALID_STUDIO_CONFIG',
      error: 'Virtual studio configuration must be an object.',
    };
  }
  const obj = raw as Record<string, unknown>;

  if (obj.environmentId !== undefined && !isValidVirtualEnvironmentId(obj.environmentId)) {
    return {
      ok: false,
      code: 'INVALID_ENVIRONMENT',
      error: 'Selected virtual environment is not in the approved catalog.',
    };
  }
  const environmentId: VirtualEnvironmentId = isValidVirtualEnvironmentId(obj.environmentId)
    ? obj.environmentId
    : DEFAULT_VIRTUAL_ENVIRONMENT_ID;

  if (obj.seasonalVariant !== undefined && !isValidSeasonalVariantId(obj.seasonalVariant)) {
    return {
      ok: false,
      code: 'INVALID_SEASONAL_VARIANT',
      error: 'Seasonal studio variant must be spring, summer, autumn, or winter.',
    };
  }
  const seasonalVariant: SeasonalVariantId = isValidSeasonalVariantId(obj.seasonalVariant)
    ? obj.seasonalVariant
    : DEFAULT_SEASONAL_VARIANT_ID;

  if (obj.layoutId !== undefined && (typeof obj.layoutId !== 'string' || !LAYOUT_ID_SET.has(obj.layoutId))) {
    return {
      ok: false,
      code: 'INVALID_LAYOUT',
      error: 'Selected photobooth layout is not supported.',
    };
  }
  const layoutId: PhotoboothLayoutId =
    typeof obj.layoutId === 'string' && LAYOUT_ID_SET.has(obj.layoutId)
      ? (obj.layoutId as PhotoboothLayoutId)
      : DEFAULT_PHOTOBOOTH_LAYOUT_ID;

  const envDef = getVirtualEnvironment(environmentId);
  const rawLighting =
    obj.lighting && typeof obj.lighting === 'object' && !Array.isArray(obj.lighting)
      ? (obj.lighting as Record<string, unknown>)
      : {};

  const lighting: StudioLightingSettings = {
    brightness: clampNumber(rawLighting.brightness, -40, 40, envDef.defaultLighting.brightness),
    warmth: clampNumber(rawLighting.warmth, -50, 50, envDef.defaultLighting.warmth),
    colorTint: clampNumber(rawLighting.colorTint, -50, 50, envDef.defaultLighting.colorTint),
    ambientGlow: clampNumber(rawLighting.ambientGlow, 0, 100, envDef.defaultLighting.ambientGlow),
    vignette: clampNumber(rawLighting.vignette, 0, 100, envDef.defaultLighting.vignette),
    softEffect: clampNumber(rawLighting.softEffect, 0, 100, envDef.defaultLighting.softEffect),
    environmentIntensity: clampNumber(
      rawLighting.environmentIntensity,
      0,
      100,
      envDef.defaultLighting.environmentIntensity
    ),
  };

  // Validate props array strictly against curated catalog
  const props: StudioPropPlacement[] = [];
  if (obj.props !== undefined) {
    if (!Array.isArray(obj.props)) {
      return {
        ok: false,
        code: 'INVALID_PROPS',
        error: 'Props must be an array.',
      };
    }
    if (obj.props.length > MAX_STUDIO_PROPS) {
      return {
        ok: false,
        code: 'TOO_MANY_PROPS',
        error: `You can place at most ${MAX_STUDIO_PROPS} studio decorations at once.`,
      };
    }
    const seenIds = new Set<string>();
    for (let i = 0; i < obj.props.length; i += 1) {
      const item = obj.props[i];
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return {
          ok: false,
          code: 'INVALID_PROP_ITEM',
          error: 'Each decoration entry must be an object.',
        };
      }
      const p = item as Record<string, unknown>;
      if (!isValidStudioPropId(p.propId)) {
        return {
          ok: false,
          code: 'INVALID_PROP_ID',
          error: 'Only curated studio props are allowed.',
        };
      }
      if ('url' in p || 'src' in p || 'imageUrl' in p) {
        return {
          ok: false,
          code: 'EXTERNAL_PROP_REJECTED',
          error: 'External prop URLs are not permitted.',
        };
      }
      const rawId =
        typeof p.id === 'string' && /^[a-zA-Z0-9_-]{1,48}$/.test(p.id.trim())
          ? p.id.trim()
          : `prop_${i + 1}`;
      const uniqueId = seenIds.has(rawId) ? `${rawId}_${i + 1}` : rawId;
      seenIds.add(uniqueId);

      props.push({
        id: uniqueId,
        propId: p.propId,
        x: clampNumber(p.x, 5, 95, 50, 1),
        y: clampNumber(p.y, 5, 95, 50, 1),
        scale: clampNumber(p.scale, 0.4, 2.0, 1.0, 2),
        rotation: clampNumber(p.rotation, -180, 180, 0),
        zIndex: clampNumber(p.zIndex, 1, 20, i + 1),
        opacity: clampNumber(p.opacity, 0.2, 1.0, 0.95, 2),
      });
    }
  }

  // Validate optional decorative caption
  const rawCaption =
    obj.caption && typeof obj.caption === 'object' && !Array.isArray(obj.caption)
      ? (obj.caption as Record<string, unknown>)
      : {};
  const textCheck = sanitizePlainStudioText(rawCaption.text, MAX_STUDIO_CAPTION_LENGTH);
  if (!textCheck.ok) {
    return {
      ok: false,
      code: 'INVALID_CAPTION',
      error: textCheck.error,
    };
  }
  const position: StudioCaptionPosition =
    typeof rawCaption.position === 'string' && CAPTION_POSITION_SET.has(rawCaption.position)
      ? (rawCaption.position as StudioCaptionPosition)
      : 'bottom';
  const style: StudioCaptionStyle =
    typeof rawCaption.style === 'string' && CAPTION_STYLE_SET.has(rawCaption.style)
      ? (rawCaption.style as StudioCaptionStyle)
      : 'editorial';

  const caption: StudioCaptionConfig = {
    text: textCheck.value,
    position,
    style,
  };

  return {
    ok: true,
    value: {
      enabled: obj.enabled !== false,
      environmentId,
      seasonalVariant,
      lighting,
      props,
      caption,
      layoutId,
    },
  };
}

export function validateStudioPresetInput(raw: unknown): {
  ok: true;
  value: { name: string; config: VirtualStudioConfig };
} | {
  ok: false;
  code: string;
  error: string;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, code: 'INVALID_PRESET', error: 'Preset payload must be an object.' };
  }
  const obj = raw as Record<string, unknown>;
  const nameCheck = sanitizePlainStudioText(obj.name, MAX_PRESET_NAME_LENGTH);
  if (!nameCheck.ok) {
    return { ok: false, code: 'INVALID_PRESET_NAME', error: nameCheck.error };
  }
  if (nameCheck.value.length === 0) {
    return { ok: false, code: 'INVALID_PRESET_NAME', error: 'Preset name is required.' };
  }
  const configCheck = validateVirtualStudioConfig(obj.config);
  if (!configCheck.ok) {
    return configCheck;
  }
  return {
    ok: true,
    value: {
      name: nameCheck.value,
      config: configCheck.value,
    },
  };
}

/**
 * Pure server-authoritative shared dual-studio conflict resolver.
 * - If expectedRevision is provided and lags behind current.revision, returns a conflict
 *   with the authoritative server state so stale concurrent edits never silently overwrite newer ones.
 * - Otherwise accepts the validated config and increments the monotonic revision counter.
 */
export function resolveSharedStudioUpdate(params: {
  current: SharedSessionStudioState | null;
  incomingConfig: unknown;
  actorUserId: string;
  expectedRevision?: number | null;
  nowIso?: string;
}):
  | { ok: true; conflict: false; state: SharedSessionStudioState }
  | { ok: true; conflict: true; state: SharedSessionStudioState }
  | { ok: false; code: string; error: string } {
  const validated = validateVirtualStudioConfig(params.incomingConfig);
  if (!validated.ok) {
    return validated;
  }

  const nowIso = params.nowIso ?? new Date().toISOString();
  const baseRevision = params.current?.revision ?? 0;

  if (
    params.current &&
    typeof params.expectedRevision === 'number' &&
    Number.isInteger(params.expectedRevision) &&
    params.expectedRevision < baseRevision
  ) {
    return {
      ok: true,
      conflict: true,
      state: params.current,
    };
  }

  return {
    ok: true,
    conflict: false,
    state: {
      config: validated.value,
      revision: baseRevision + 1,
      updatedByUserId: params.actorUserId,
      updatedAt: nowIso,
    },
  };
}

/**
 * Pure helper to add, update, reorder, or remove decorations cleanly while preserving bounds.
 */
export function addPropToStudioConfig(
  config: VirtualStudioConfig,
  propId: StudioPropId,
  existingId?: string
): VirtualStudioConfig {
  if (config.props.length >= MAX_STUDIO_PROPS) {
    return config;
  }
  const def = getStudioPropDefinition(propId);
  const maxZ = config.props.reduce((acc, p) => Math.max(acc, p.zIndex), 0);
  // Stagger default positions slightly so newly added props don't stack invisibly on top of each other
  const offsets: Array<[number, number]> = [
    [22, 24],
    [78, 24],
    [22, 74],
    [78, 74],
    [50, 18],
    [50, 80],
    [32, 48],
    [68, 48],
  ];
  const [x, y] = offsets[config.props.length % offsets.length];
  const nextProp: StudioPropPlacement = {
    id: existingId ?? `prop_${Date.now().toString(36)}_${config.props.length + 1}`,
    propId,
    x,
    y,
    scale: def.defaultScale,
    rotation: 0,
    zIndex: Math.min(20, maxZ + 1),
    opacity: 0.95,
  };
  return {
    ...config,
    props: [...config.props, nextProp],
  };
}

export function updatePropInStudioConfig(
  config: VirtualStudioConfig,
  id: string,
  patch: Partial<Omit<StudioPropPlacement, 'id' | 'propId'>>
): VirtualStudioConfig {
  return {
    ...config,
    props: config.props.map((item) => {
      if (item.id !== id) return item;
      return {
        ...item,
        x: patch.x !== undefined ? clampNumber(patch.x, 5, 95, item.x, 1) : item.x,
        y: patch.y !== undefined ? clampNumber(patch.y, 5, 95, item.y, 1) : item.y,
        scale: patch.scale !== undefined ? clampNumber(patch.scale, 0.4, 2.0, item.scale, 2) : item.scale,
        rotation:
          patch.rotation !== undefined
            ? clampNumber(patch.rotation, -180, 180, item.rotation)
            : item.rotation,
        zIndex: patch.zIndex !== undefined ? clampNumber(patch.zIndex, 1, 20, item.zIndex) : item.zIndex,
        opacity:
          patch.opacity !== undefined
            ? clampNumber(patch.opacity, 0.2, 1.0, item.opacity, 2)
            : item.opacity,
      };
    }),
  };
}

export function reorderPropLayer(
  config: VirtualStudioConfig,
  id: string,
  direction: 'forward' | 'backward'
): VirtualStudioConfig {
  const sorted = [...config.props].sort((a, b) => a.zIndex - b.zIndex);
  const idx = sorted.findIndex((p) => p.id === id);
  if (idx < 0) return config;
  const swapIdx = direction === 'forward' ? idx + 1 : idx - 1;
  if (swapIdx < 0 || swapIdx >= sorted.length) return config;
  const next = [...sorted];
  const [moved] = next.splice(idx, 1);
  next.splice(swapIdx, 0, moved);
  return {
    ...config,
    props: next.map((p, i) => ({ ...p, zIndex: i + 1 })),
  };
}

export function removePropFromStudioConfig(
  config: VirtualStudioConfig,
  id: string
): VirtualStudioConfig {
  return {
    ...config,
    props: config.props.filter((p) => p.id !== id),
  };
}

/**
 * Generates a GPU-accelerated CSS filter string matching the Canvas lighting pass
 * so live <video> previews run smoothly at 30/60fps without per-frame pixel readbacks.
 */
export function buildLivePreviewCssFilter(config: VirtualStudioConfig | null | undefined): string {
  if (!config || !config.enabled) {
    return 'none';
  }
  const env = getVirtualEnvironment(config.environmentId);
  const envScale = Math.max(0, Math.min(1, config.lighting.environmentIntensity / 100));

  const brightnessPct = Math.round(100 + config.lighting.brightness * 0.75);
  const contrastPct = Math.round(
    100 + env.filterSignature.contrastDelta * envScale - config.lighting.softEffect * 0.08
  );
  const saturatePct = Math.round(
    100 + env.filterSignature.saturateDelta * envScale + config.lighting.warmth * 0.22
  );
  const sepiaPct = Math.round(
    Math.max(0, env.filterSignature.sepiaBase * envScale + Math.max(0, config.lighting.warmth) * 0.35)
  );
  const hueDeg = Math.round(
    env.filterSignature.hueShiftDeg * envScale + config.lighting.colorTint * 0.45
  );
  const softBlurPx =
    config.lighting.softEffect > 35 ? Number(((config.lighting.softEffect - 35) * 0.012).toFixed(2)) : 0;

  const parts = [
    `brightness(${Math.max(55, Math.min(145, brightnessPct))}%)`,
    `contrast(${Math.max(75, Math.min(135, contrastPct))}%)`,
    `saturate(${Math.max(45, Math.min(165, saturatePct))}%)`,
  ];
  if (sepiaPct > 0) parts.push(`sepia(${Math.min(55, sepiaPct)}%)`);
  if (hueDeg !== 0) parts.push(`hue-rotate(${hueDeg}deg)`);
  if (softBlurPx > 0) parts.push(`blur(${softBlurPx}px)`);
  return parts.join(' ');
}
