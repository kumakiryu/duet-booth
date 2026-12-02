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
  previewPattern?: string;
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
  {
    id: 'pastel_gingham',
    name: 'Pastel Gingham',
    description: 'Sweet woven strawberry-milk gingham picnic border with cream trim.',
    backgroundHex: '#FFF5F8',
    accentHex: '#F39DB8',
    textHex: '#9C3B5C',
    slotBorderHex: 'rgba(219, 108, 145, 0.35)',
    defaultThickness: 26,
    supportsCaption: true,
    previewBg: '#FFF5F8',
    previewBorder: '#F39DB8',
    previewPattern:
      'repeating-linear-gradient(0deg, rgba(243,157,184,0.34) 0 6px, transparent 6px 12px), repeating-linear-gradient(90deg, rgba(243,157,184,0.34) 0 6px, transparent 6px 12px)',
  },
  {
    id: 'kawaii_checker',
    name: 'Lilac Checker',
    description: 'Playful lavender and vanilla checkerboard strip border.',
    backgroundHex: '#F6F1FF',
    accentHex: '#B695F5',
    textHex: '#593A8E',
    slotBorderHex: 'rgba(135, 96, 206, 0.32)',
    defaultThickness: 26,
    supportsCaption: true,
    previewBg: '#F6F1FF',
    previewBorder: '#B695F5',
    previewPattern:
      'conic-gradient(#D9C7FC 90deg, #FBF8FF 90deg 180deg, #D9C7FC 180deg 270deg, #FBF8FF 270deg)',
  },
  {
    id: 'y2k_sparkle',
    name: 'Y2K Chrome',
    description: 'Glossy silver metallic gradient mat accented with 4-point cyber stars.',
    backgroundHex: '#E6EAF2',
    accentHex: '#7A89A8',
    textHex: '#3A4660',
    slotBorderHex: 'rgba(98, 114, 146, 0.38)',
    defaultThickness: 26,
    supportsCaption: true,
    previewBg: '#E6EAF2',
    previewBorder: '#8D9BB8',
    previewPattern:
      'linear-gradient(135deg, #FFFFFF 0%, #D4DCEB 38%, #F8FAFF 58%, #B9C5DC 100%)',
  },
  {
    id: 'scrapbook_lace',
    name: 'Scrapbook Lace',
    description: 'Cozy cream paper mount with scalloped lace trim and stitched edge.',
    backgroundHex: '#FFF9F0',
    accentHex: '#D8A688',
    textHex: '#7B543E',
    slotBorderHex: 'rgba(181, 126, 95, 0.3)',
    defaultThickness: 28,
    supportsCaption: true,
    previewBg: '#FFF9F0',
    previewBorder: '#D8A688',
    previewPattern:
      'radial-gradient(circle at 6px 4px, rgba(216,166,136,0.45) 0 2px, transparent 2.5px), radial-gradient(circle at 6px calc(100% - 4px), rgba(216,166,136,0.45) 0 2px, transparent 2.5px)',
  },
  {
    id: 'cherry_blossom',
    name: 'Sakura Bloom',
    description: 'Soft cherry-blossom blush border dusted with delicate spring petals.',
    backgroundHex: '#FFF0F5',
    accentHex: '#EA84A5',
    textHex: '#8E3856',
    slotBorderHex: 'rgba(222, 114, 150, 0.28)',
    defaultThickness: 26,
    supportsCaption: true,
    previewBg: '#FFF0F5',
    previewBorder: '#EA84A5',
    previewPattern:
      'radial-gradient(circle at 18% 25%, rgba(244,160,188,0.5) 0 18%, transparent 20%), radial-gradient(circle at 82% 78%, rgba(244,160,188,0.5) 0 18%, transparent 20%)',
  },
  {
    id: 'starry_midnight',
    name: 'Starry Night',
    description: 'Deep twilight indigo print mat illuminated with golden starlight.',
    backgroundHex: '#151A30',
    accentHex: '#F3CF7A',
    textHex: '#F5DFAA',
    slotBorderHex: 'rgba(243, 207, 122, 0.36)',
    defaultThickness: 26,
    supportsCaption: true,
    previewBg: '#151A30',
    previewBorder: '#F3CF7A',
    previewPattern:
      'radial-gradient(circle at 22% 28%, rgba(243,207,122,0.85) 0 1.5px, transparent 2px), radial-gradient(circle at 78% 72%, rgba(243,207,122,0.85) 0 1.5px, transparent 2px)',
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

  // Standard gallery / paper / editorial / decorative output frames
  const pad = Math.max(minEdge * 0.025, unitPad);
  const preset = getFramePreset(frameId);
  const bottomExtra = preset.supportsCaption
    ? Math.max(pad * 1.38, canvasHeight * 0.058)
    : pad;
  return {
    top: pad,
    right: pad,
    bottom: bottomExtra,
    left: pad,
  };
}
