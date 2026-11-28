import type { FrameStyleId } from './types';

export interface FramePresetDefinition {
  id: FrameStyleId;
  name: string;
  description: string;
  backgroundHex: string;
  accentHex: string;
  textHex: string;
  slotBorderHex: string;
  defaultThickness: number;
  supportsCaption: boolean;
  /** Preview swatch styling */
  previewBg: string;
  previewBorder: string;
}

export const FRAME_PRESETS: readonly FramePresetDefinition[] = [
  {
    id: 'none',
    name: 'Clean Studio',
    description: 'Minimal borderless presentation with crisp subtle gutters.',
    backgroundHex: '#F7F5F0',
    accentHex: '#DCD6CB',
    textHex: '#5A5550',
    slotBorderHex: 'rgba(20, 20, 22, 0.08)',
    defaultThickness: 8,
    supportsCaption: false,
    previewBg: '#F7F5F0',
    previewBorder: '#DCD6CB',
  },
  {
    id: 'classic_matte',
    name: 'Paper Matte',
    description: 'Archival warm cotton paper border with clean gallery spacing.',
    backgroundHex: '#F9F6F0',
    accentHex: '#D8CFC2',
    textHex: '#635C53',
    slotBorderHex: 'rgba(65, 58, 49, 0.16)',
    defaultThickness: 22,
    supportsCaption: true,
    previewBg: '#F9F6F0',
    previewBorder: '#CFC4B4',
  },
  {
    id: 'darkroom_obsidian',
    name: 'Darkroom Mount',
    description: 'Deep matte obsidian mount crafted for high-contrast portraits.',
    backgroundHex: '#121114',
    accentHex: '#35323B',
    textHex: '#B7B2BE',
    slotBorderHex: 'rgba(255, 255, 255, 0.14)',
    defaultThickness: 22,
    supportsCaption: true,
    previewBg: '#121114',
    previewBorder: '#3A3742',
  },
  {
    id: 'polaroid_print',
    name: 'Instant Print',
    description: 'Classic instant-photo frame with a generous lower caption margin.',
    backgroundHex: '#FCFAF5',
    accentHex: '#E5DFD5',
    textHex: '#3D3935',
    slotBorderHex: 'rgba(30, 27, 24, 0.14)',
    defaultThickness: 20,
    supportsCaption: true,
    previewBg: '#FCFAF5',
    previewBorder: '#DDD5C9',
  },
  {
    id: 'film_sprocket',
    name: '35mm Film Strip',
    description: 'Authentic black film border with sprocket perforations and frame marks.',
    backgroundHex: '#101012',
    accentHex: '#E09A43',
    textHex: '#E09A43',
    slotBorderHex: 'rgba(255, 255, 255, 0.18)',
    defaultThickness: 28,
    supportsCaption: false,
    previewBg: '#101012',
    previewBorder: '#E09A43',
  },
  {
    id: 'editorial_hairline',
    name: 'Editorial Rule',
    description: 'Warm studio ivory border with precision double hairline registration.',
    backgroundHex: '#F4EFE6',
    accentHex: '#C2593F',
    textHex: '#7A4234',
    slotBorderHex: 'rgba(194, 89, 63, 0.25)',
    defaultThickness: 24,
    supportsCaption: true,
    previewBg: '#F4EFE6',
    previewBorder: '#C2593F',
  },
  {
    id: 'blush_paper',
    name: 'Terracotta Blush',
    description: 'Soft studio blush paper stock with warm terracotta accent framing.',
    backgroundHex: '#F4E5DF',
    accentHex: '#C96F56',
    textHex: '#7C4334',
    slotBorderHex: 'rgba(165, 86, 65, 0.2)',
    defaultThickness: 22,
    supportsCaption: true,
    previewBg: '#F4E5DF',
    previewBorder: '#C96F56',
  },
  {
    id: 'sage_gallery',
    name: 'Sage Archival',
    description: 'Calm botanical sage gallery mat with deep pine hairline rules.',
    backgroundHex: '#E5ECE6',
    accentHex: '#4F6E59',
    textHex: '#364F3E',
    slotBorderHex: 'rgba(54, 79, 62, 0.2)',
    defaultThickness: 22,
    supportsCaption: true,
    previewBg: '#E5ECE6',
    previewBorder: '#4F6E59',
  },
] as const;

export function getFramePreset(id: FrameStyleId): FramePresetDefinition {
  return FRAME_PRESETS.find((f) => f.id === id) ?? FRAME_PRESETS[0];
}

export interface FrameInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * Computes deterministic frame insets in pixels proportional to canvas size
 * so preview-resolution and full-resolution export render identically.
 */
export function computeFrameInsets(
  canvasWidth: number,
  canvasHeight: number,
  frameId: FrameStyleId,
  thickness: number
): FrameInsets {
  const clamped = Math.max(0, Math.min(40, thickness));
  const minEdge = Math.min(canvasWidth, canvasHeight);
  // Base pad scaled proportionally to minEdge (0..40 maps to 0%..11% of minEdge)
  const unitPad = (clamped / 40) * minEdge * 0.11;

  if (frameId === 'none') {
    const subtle = clamped > 0 ? unitPad * 0.45 : 0;
    return { top: subtle, right: subtle, bottom: subtle, left: subtle };
  }

  if (frameId === 'polaroid_print') {
    const sidePad = Math.max(minEdge * 0.035, unitPad);
    const bottomPad = Math.max(canvasHeight * 0.13, sidePad * 2.5);
    return {
      top: sidePad,
      right: sidePad,
      bottom: bottomPad,
      left: sidePad,
    };
  }

  if (frameId === 'film_sprocket') {
    const sidePad = Math.max(minEdge * 0.075, unitPad * 1.15);
    const tbPad = Math.max(minEdge * 0.03, unitPad * 0.65);
    return {
      top: tbPad,
      right: sidePad,
      bottom: tbPad,
      left: sidePad,
    };
  }

  // Standard gallery / paper / editorial frames
  const pad = Math.max(minEdge * 0.025, unitPad);
  const bottomExtra = frameId === 'classic_matte' || frameId === 'darkroom_obsidian' || frameId === 'editorial_hairline' || frameId === 'blush_paper' || frameId === 'sage_gallery'
    ? Math.max(pad * 1.35, canvasHeight * 0.055)
    : pad;
  return {
    top: pad,
    right: pad,
    bottom: bottomExtra,
    left: pad,
  };
}
