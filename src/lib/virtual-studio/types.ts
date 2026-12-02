import type { PhotoboothLayoutId } from '../photobooth/types.ts';

export type VirtualEnvironmentId =
  | 'neon_studio'
  | 'cozy_room'
  | 'dreamy_pastel'
  | 'vintage_film_room'
  | 'minimal_white_studio'
  | 'sunset_lounge'
  | 'arcade_night'
  | 'seasonal_studio';

export type SeasonalVariantId =
  | 'spring_bloom'
  | 'summer_sun'
  | 'autumn_amber'
  | 'winter_frost';

export type StudioPropId =
  | 'floating_hearts'
  | 'star_cluster'
  | 'sparkle_burst'
  | 'film_sprockets'
  | 'seasonal_blossom'
  | 'neon_ring'
  | 'neon_bolt'
  | 'camera_rec_hud'
  | 'focus_reticle'
  | 'polaroid_tape'
  | 'rainbow_prism'
  | 'vintage_stamp';

export type StudioCaptionPosition = 'bottom' | 'top';
export type StudioCaptionStyle = 'editorial' | 'neon' | 'film' | 'handwritten';

export interface StudioLightingSettings {
  /** -40 to +40 */
  brightness: number;
  /** -50 (cool) to +50 (warm) */
  warmth: number;
  /** -50 (cool violet/cyan) to +50 (rose/emerald) */
  colorTint: number;
  /** 0 to 100 */
  ambientGlow: number;
  /** 0 to 100 */
  vignette: number;
  /** 0 to 100 (soft dreamy diffusion / bloom) */
  softEffect: number;
  /** 0 to 100 (overall intensity of the chosen virtual environment) */
  environmentIntensity: number;
}

export interface StudioPropPlacement {
  id: string;
  propId: StudioPropId;
  /** Normalized horizontal center percentage (5..95) */
  x: number;
  /** Normalized vertical center percentage (5..95) */
  y: number;
  /** Uniform scale multiplier (0.4..2.0) */
  scale: number;
  /** Rotation in degrees (-180..180) */
  rotation: number;
  /** Layer stacking order (1..20) */
  zIndex: number;
  /** Opacity (0.2..1.0) */
  opacity: number;
}

export interface StudioCaptionConfig {
  text: string;
  position: StudioCaptionPosition;
  style: StudioCaptionStyle;
}

export interface VirtualStudioConfig {
  enabled: boolean;
  environmentId: VirtualEnvironmentId;
  seasonalVariant: SeasonalVariantId;
  lighting: StudioLightingSettings;
  props: StudioPropPlacement[];
  caption: StudioCaptionConfig;
  layoutId: PhotoboothLayoutId;
}

export interface SharedSessionStudioState {
  config: VirtualStudioConfig;
  revision: number;
  updatedByUserId: string | null;
  updatedAt: string;
}

export interface StudioPresetRecord {
  id: string;
  name: string;
  environmentId: VirtualEnvironmentId;
  layoutId: PhotoboothLayoutId;
  config: VirtualStudioConfig;
  createdAt: string;
  updatedAt: string;
}

export interface VirtualEnvironmentDefinition {
  id: VirtualEnvironmentId;
  name: string;
  tagline: string;
  description: string;
  /** Honest rendering disclosure: optical lighting, atmosphere & framing overlays over live camera */
  renderMode: 'atmosphere_overlay';
  palette: {
    backdropA: string;
    backdropB: string;
    glowPrimary: string;
    glowSecondary: string;
    accent: string;
    border: string;
    frameInk: string;
    isDark: boolean;
  };
  defaultLighting: StudioLightingSettings;
  recommendedProps: readonly StudioPropId[];
  frameStyle:
    | 'neon_rim'
    | 'warm_mat'
    | 'pastel_bloom'
    | 'film_gate'
    | 'editorial_hairline'
    | 'sunset_wash'
    | 'arcade_crt'
    | 'seasonal_crest';
  filterSignature: {
    contrastDelta: number;
    saturateDelta: number;
    sepiaBase: number;
    hueShiftDeg: number;
  };
}

export interface StudioPropDefinition {
  id: StudioPropId;
  label: string;
  category: 'mood' | 'cinema' | 'neon' | 'seasonal';
  defaultScale: number;
  accentColor: string;
}
