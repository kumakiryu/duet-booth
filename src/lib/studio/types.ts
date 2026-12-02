import type { PhotoboothLayoutId } from '../photobooth/types';
import type { BoothFilterId } from '../photobooth/booth-filters';
import type { BoothFrameId } from '../photobooth/booth-frames';

export type FilterPresetId =
  | 'original'
  | 'warm_film'
  | 'soft_matte'
  | 'classic_monochrome'
  | 'cool_studio'
  | 'golden_hour'
  | 'vintage_fade'
  | 'high_contrast'
  | 'soft_glow'
  | 'cinematic';

export interface AdjustmentValues {
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  temperature: number; // -100..100
  tint: number; // -100..100
  exposure: number; // -100..100 (-2.0..+2.0 EV)
  highlights: number; // -100..100
  shadows: number; // -100..100
}

export type AdjustmentKey = keyof AdjustmentValues;

export type FrameStyleId =
  | 'none'
  | 'classic_matte'
  | 'darkroom_obsidian'
  | 'polaroid_print'
  | 'film_sprocket'
  | 'editorial_hairline'
  | 'blush_paper'
  | 'sage_gallery'
  | 'pastel_gingham'
  | 'kawaii_checker'
  | 'y2k_sparkle'
  | 'scrapbook_lace'
  | 'cherry_blossom'
  | 'starry_midnight'
  | 'strawberry_polka'
  | 'matcha_grid'
  | 'dreamy_cloud'
  | 'prism_foil'
  | 'vintage_postcard'
  | 'velvet_burgundy';

export type CropAspectRatio = 'free' | 'original' | '1:1' | '4:5' | '4:3' | '16:9';

export type RotationDegrees = 0 | 90 | 180 | 270;

export interface CropTransform {
  /** Normalized left edge 0..1 */
  x: number;
  /** Normalized top edge 0..1 */
  y: number;
  /** Normalized width 0.1..1 */
  w: number;
  /** Normalized height 0.1..1 */
  h: number;
  rotationDeg: RotationDegrees;
  aspectRatio: CropAspectRatio;
}

export type VectorStickerId =
  | 'shutter_badge'
  | 'film_frame'
  | 'rec_dot'
  | 'duet_spark'
  | 'retro_camera'
  | 'cinema_ticket'
  | 'four_point_star'
  | 'burst_sun'
  | 'heart_outline'
  | 'double_ring'
  | 'star_cluster'
  | 'glitter_halo'
  | 'washi_tape_warm'
  | 'washi_tape_sage'
  | 'washi_tape_blush'
  | 'verified_moment'
  | 'corner_bracket'
  | 'scallop_seal'
  | 'ribbon_bow'
  | 'puffy_cloud'
  | 'daisy_blossom'
  | 'sweet_strawberry'
  | 'pastel_butterfly'
  | 'pixel_heart'
  | 'sparkle_crown'
  | 'happy_smiley'
  | 'paw_stamp'
  | 'cherry_pair';

export type StudioFontFamily = 'outfit' | 'jakarta' | 'mono' | 'serif';

export type DateStampFormat =
  | 'mmm_dd_yyyy'
  | 'yyyy_dot_mm_dd'
  | 'film_quartz'
  | 'dd_slash_mm_yyyy'
  | 'iso_time';

export type TextBackingStyle = 'none' | 'paper' | 'darkroom' | 'shutter';

interface BaseOverlayLayer {
  id: string;
  /** Normalized center X (0..1) on the composition canvas */
  x: number;
  /** Normalized center Y (0..1) on the composition canvas */
  y: number;
  /** Scale multiplier (0.25..3.5) */
  scale: number;
  /** Rotation in degrees (-180..180) */
  rotationDeg: number;
  /** Opacity (0.1..1) */
  opacity: number;
  /** Explicit draw order */
  zIndex: number;
}

export interface StickerLayer extends BaseOverlayLayer {
  kind: 'sticker';
  stickerId: string;
  label: string;
  emoji?: string;
  vectorId?: VectorStickerId;
}

export interface TextLayer extends BaseOverlayLayer {
  kind: 'text';
  text: string;
  fontFamily: StudioFontFamily;
  /** Logical font size at 1000px reference canvas width (18..110) */
  fontSize: number;
  color: string;
  align: 'left' | 'center' | 'right';
  backing: TextBackingStyle;
  isDateStamp?: boolean;
  dateStampFormat?: DateStampFormat;
  dateStampIso?: string;
}

export type OverlayLayer = StickerLayer | TextLayer;

export interface StudioEditRecipe {
  version: 1;
  layoutId: PhotoboothLayoutId;
  filterId: FilterPresetId;
  /** 0..100 */
  filterIntensity: number;
  adjustments: AdjustmentValues;
  frameId: FrameStyleId;
  /** 0..40 normalized border thickness scale */
  frameThickness: number;
  /** Optional short caption for Polaroid / Gallery matte frames */
  frameCaption: string;
  /** Global composition crop & rotation */
  compositionCrop: CropTransform;
  /** Optional per-slot crop & rotation keyed by slot index */
  slotTransforms: Record<number, CropTransform>;
  /** Ordered sticker, text, and date-stamp layers */
  layers: OverlayLayer[];
  /** Optional v1.3.1/v1.3.2 booth capture filter/frame provenance metadata */
  boothFilterId?: BoothFilterId;
  boothFrameId?: BoothFrameId;
}

export interface StudioSourceShot {
  shotId: string;
  shotIndex: number;
  capturedAt: string;
  localBlob: Blob | null;
  remoteBlob: Blob | null;
  localWidth: number;
  localHeight: number;
  mirrored: boolean;
  sourceLabel: string;
}

export type StudioSourceOrigin =
  | 'phase5_dual_session'
  | 'phase5_solo_booth'
  | 'local_upload'
  | 'sample_sheet'
  | 'saved_gallery_photo';

export interface StudioSessionPayload {
  photoSessionId: string;
  mode: 'dual' | 'solo' | 'sample' | 'upload';
  sourceOrigin: StudioSourceOrigin;
  initialLayoutId: PhotoboothLayoutId;
  peerDisplayName?: string;
  sessionId?: string;
  coParticipantUserId?: string;
  savedPhotoId?: string;
  savedRecipe?: StudioEditRecipe | null;
  createdAt: string;
  darkroomDefault: boolean;
  boothFilterId?: BoothFilterId;
  boothFrameId?: BoothFrameId;
  /** True only when reopening a flattened legacy saved photo that already has boothFrameId baked in. */
  sourceHasBakedBoothFrame?: boolean;
  shots: StudioSourceShot[];
}

export type ExportFormat = 'image/png' | 'image/jpeg' | 'image/webp';

export interface ExportOptions {
  format: ExportFormat;
  /** 0.5..1.0 for JPEG/WebP */
  quality: number;
  filenameBase: string;
}

export interface ExportResult {
  blob: Blob;
  objectUrl: string;
  width: number;
  height: number;
  byteSize: number;
  format: ExportFormat;
  filename: string;
  renderDurationMs: number;
}

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
  maxSteps: number;
}

export interface LayoutSwitchResult {
  recipe: StudioEditRecipe;
  warning: string | null;
  preservedShotCount: number;
  targetSlotCount: number;
}
