import type {
  LayoutSlotSpec,
  PhotoboothLayoutDefinition,
  PhotoboothLayoutId,
} from './types.ts';

function slot(
  index: number,
  label: string,
  canvasWidth: number,
  canvasHeight: number,
  pxX: number,
  pxY: number,
  pxW: number,
  pxH: number
): LayoutSlotSpec {
  return {
    index,
    label,
    x: pxX / canvasWidth,
    y: pxY / canvasHeight,
    w: pxW / canvasWidth,
    h: pxH / canvasHeight,
    aspectRatio: pxW / pxH,
  };
}

/**
 * Authoritative registry of all 14 distinct DuetBooth photobooth layouts.
 * Drives both UI layout selector previews and the PhotoCompositionService / Studio canvas engines.
 */
export const PHOTOBOOTH_LAYOUTS: readonly PhotoboothLayoutDefinition[] = [
  // 1. Single Hero Portrait (1-shot classic instant / 4:5 portrait)
  {
    id: 'single_portrait',
    name: 'Single Portrait',
    category: 'Solo',
    description: 'Generous single-shot studio portrait framed with classic gallery breathing room.',
    shotCount: 1,
    canvasWidth: 1080,
    canvasHeight: 1350,
    aspectRatioLabel: '1 shot · 4:5',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · STUDIO PORTRAIT',
    slots: [slot(0, 'Hero Portrait', 1080, 1350, 56, 56, 968, 1140)],
  },

  // 2. Classic vertical strip (2 generous vertical frames, classic booth duo)
  {
    id: 'classic_vertical_strip',
    name: 'Classic Vertical Strip',
    category: 'Strip',
    description: 'Two generous stacked booth portraits with balanced studio margins.',
    shotCount: 2,
    canvasWidth: 720,
    canvasHeight: 1320,
    aspectRatioLabel: '2 shots · 6:11',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · CLASSIC STRIP',
    slots: [
      slot(0, 'Top Frame', 720, 1320, 48, 56, 624, 540),
      slot(1, 'Bottom Frame', 720, 1320, 48, 624, 624, 540),
    ],
  },

  // 3. Two-photo horizontal composition
  {
    id: 'two_photo_horizontal',
    name: 'Two-Photo Horizontal',
    category: 'Duet',
    description: 'Side-by-side landscape diptych tailored for paired moments.',
    shotCount: 2,
    canvasWidth: 1440,
    canvasHeight: 900,
    aspectRatioLabel: '2 shots · 16:10',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · HORIZONTAL DIPTYCH',
    slots: [
      slot(0, 'Left Panel', 1440, 900, 48, 56, 656, 720),
      slot(1, 'Right Panel', 1440, 900, 736, 56, 656, 720),
    ],
  },

  // 4. Three-photo vertical strip
  {
    id: 'three_photo_vertical',
    name: 'Three-Photo Vertical Strip',
    category: 'Strip',
    description: 'Three sequential cinema frames stacked into a classic tall strip.',
    shotCount: 3,
    canvasWidth: 680,
    canvasHeight: 1640,
    aspectRatioLabel: '3 shots · 2:5',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · TRIO STRIP',
    slots: [
      slot(0, 'Shot 1', 680, 1640, 44, 48, 592, 468),
      slot(1, 'Shot 2', 680, 1640, 44, 540, 592, 468),
      slot(2, 'Shot 3', 680, 1640, 44, 1032, 592, 468),
    ],
  },

  // 5. Cinema Triptych (3-shot horizontal panoramic strip)
  {
    id: 'three_photo_horizontal',
    name: 'Cinema Triptych',
    category: 'Duet',
    description: 'Three side-by-side editorial panels across a wide panoramic print.',
    shotCount: 3,
    canvasWidth: 1680,
    canvasHeight: 780,
    aspectRatioLabel: '3 shots · 21:10',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · CINEMA TRIPTYCH',
    slots: [
      slot(0, 'Left Frame', 1680, 780, 48, 48, 508, 612),
      slot(1, 'Center Frame', 1680, 780, 586, 48, 508, 612),
      slot(2, 'Right Frame', 1680, 780, 1124, 48, 508, 612),
    ],
  },

  // 6. Four-photo grid
  {
    id: 'four_photo_grid',
    name: 'Four-Photo Grid',
    category: 'Grid',
    description: 'Crisp 2×2 square contact sheet showing all four expressions at once.',
    shotCount: 4,
    canvasWidth: 1200,
    canvasHeight: 1280,
    aspectRatioLabel: '4 shots · 15:16',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · 2×2 CONTACT GRID',
    slots: [
      slot(0, 'Top Left', 1200, 1280, 48, 48, 536, 536),
      slot(1, 'Top Right', 1200, 1280, 616, 48, 536, 536),
      slot(2, 'Bottom Left', 1200, 1280, 48, 616, 536, 536),
      slot(3, 'Bottom Right', 1200, 1280, 616, 616, 536, 536),
    ],
  },

  // 7. Four-photo vertical strip
  {
    id: 'four_photo_vertical_strip',
    name: 'Four-Photo Vertical Strip',
    category: 'Strip',
    description: 'Signature 1×4 arcade photobooth strip with four crisp frames.',
    shotCount: 4,
    canvasWidth: 640,
    canvasHeight: 1920,
    aspectRatioLabel: '4 shots · 1:3',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · FOUR-FRAME STRIP',
    slots: [
      slot(0, 'Frame 1', 640, 1920, 40, 44, 560, 420),
      slot(1, 'Frame 2', 640, 1920, 40, 488, 560, 420),
      slot(2, 'Frame 3', 640, 1920, 40, 932, 560, 420),
      slot(3, 'Frame 4', 640, 1920, 40, 1376, 560, 420),
    ],
  },

  // 8. Wide 4-Frame Filmstrip (4×1 horizontal cinema strip)
  {
    id: 'four_photo_wide_strip',
    name: 'Wide Filmstrip',
    category: 'Strip',
    description: 'Four sequential horizontal frames arranged like an uncut 35mm roll.',
    shotCount: 4,
    canvasWidth: 1840,
    canvasHeight: 680,
    aspectRatioLabel: '4 shots · 27:10',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · WIDE FILMSTRIP',
    slots: [
      slot(0, 'Roll 1', 1840, 680, 44, 48, 418, 512),
      slot(1, 'Roll 2', 1840, 680, 488, 48, 418, 512),
      slot(2, 'Roll 3', 1840, 680, 932, 48, 418, 512),
      slot(3, 'Roll 4', 1840, 680, 1376, 48, 418, 512),
    ],
  },

  // 9. Asymmetric editorial composition
  {
    id: 'asymmetric_editorial',
    name: 'Asymmetric Editorial',
    category: 'Editorial',
    description: 'Dominant tall feature portrait paired with two stacked side studies.',
    shotCount: 3,
    canvasWidth: 1320,
    canvasHeight: 1060,
    aspectRatioLabel: '3 shots · 5:4',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · EDITORIAL SPREAD',
    slots: [
      slot(0, 'Feature Hero', 1320, 1060, 48, 48, 760, 888),
      slot(1, 'Side Upper', 1320, 1060, 836, 48, 436, 430),
      slot(2, 'Side Lower', 1320, 1060, 836, 506, 436, 430),
    ],
  },

  // 10. Two-column collage
  {
    id: 'two_column_collage',
    name: 'Two-Column Collage',
    category: 'Collage',
    description: 'Staggered two-column editorial mosaic mixing tall and compact frames.',
    shotCount: 4,
    canvasWidth: 1200,
    canvasHeight: 1400,
    aspectRatioLabel: '4 shots · 6:7',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · TWO-COLUMN COLLAGE',
    slots: [
      slot(0, 'Left Tall', 1200, 1400, 48, 48, 536, 740),
      slot(1, 'Right Compact', 1200, 1400, 616, 48, 536, 480),
      slot(2, 'Left Compact', 1200, 1400, 48, 816, 536, 464),
      slot(3, 'Right Tall', 1200, 1400, 616, 556, 536, 724),
    ],
  },

  // 11. Five-Shot Bento Board (Hero banner + 2×2 grid)
  {
    id: 'five_photo_bento',
    name: 'Five-Shot Bento',
    category: 'Collage',
    description: 'Wide lead cover shot crowning a crisp 2×2 set of candid reactions.',
    shotCount: 5,
    canvasWidth: 1200,
    canvasHeight: 1520,
    aspectRatioLabel: '5 shots · 4:5',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · BENTO BOARD',
    slots: [
      slot(0, 'Lead Cover', 1200, 1520, 48, 48, 1104, 520),
      slot(1, 'Bento 2', 1200, 1520, 48, 596, 538, 384),
      slot(2, 'Bento 3', 1200, 1520, 614, 596, 538, 384),
      slot(3, 'Bento 4', 1200, 1520, 48, 1008, 538, 384),
      slot(4, 'Bento 5', 1200, 1520, 614, 1008, 538, 384),
    ],
  },

  // 12. 2×3 Purikura Sticker Sheet Grid (6 uniform frames)
  {
    id: 'six_photo_grid',
    name: '2×3 Purikura Grid',
    category: 'Grid',
    description: 'Classic Japanese 2×3 sticker-sheet print with six matching frames.',
    shotCount: 6,
    canvasWidth: 1120,
    canvasHeight: 1620,
    aspectRatioLabel: '6 shots · 2:3',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · 2×3 PURIKURA SHEET',
    slots: [
      slot(0, 'Pose 1', 1120, 1620, 48, 48, 498, 456),
      slot(1, 'Pose 2', 1120, 1620, 574, 48, 498, 456),
      slot(2, 'Pose 3', 1120, 1620, 48, 532, 498, 456),
      slot(3, 'Pose 4', 1120, 1620, 574, 532, 498, 456),
      slot(4, 'Pose 5', 1120, 1620, 48, 1016, 498, 456),
      slot(5, 'Pose 6', 1120, 1620, 574, 1016, 498, 456),
    ],
  },

  // 13. Premium multi-shot composition (6-shot story board)
  {
    id: 'premium_six_story',
    name: 'Studio Multi-Shot Story',
    category: 'Multi-Shot',
    description: 'Six-shot contact board pairing a wide panoramic header with five story frames.',
    shotCount: 6,
    canvasWidth: 1260,
    canvasHeight: 1580,
    aspectRatioLabel: '6 shots · 4:5',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · STUDIO STORYBOARD',
    slots: [
      slot(0, 'Opening Panorama', 1260, 1580, 48, 48, 1164, 420),
      slot(1, 'Story 2', 1260, 1580, 48, 496, 568, 444),
      slot(2, 'Story 3', 1260, 1580, 644, 496, 568, 444),
      slot(3, 'Story 4', 1260, 1580, 48, 968, 370, 468),
      slot(4, 'Story 5', 1260, 1580, 445, 968, 370, 468),
      slot(5, 'Finale', 1260, 1580, 842, 968, 370, 468),
    ],
  },

  // 14. 3×3 Analog Contact Sheet (9-shot square collector grid)
  {
    id: 'nine_photo_contact_sheet',
    name: '3×3 Contact Sheet',
    category: 'Multi-Shot',
    description: 'Nine-frame darkroom contact grid built for rapid-fire sequences.',
    shotCount: 9,
    canvasWidth: 1320,
    canvasHeight: 1400,
    aspectRatioLabel: '9 shots · 3×3',
    backgroundColor: '#FAF9F6',
    slotBackgroundColor: '#ECE9E2',
    borderColor: '#DCD7CE',
    footerLabel: 'DUETBOOTH · 3×3 CONTACT SHEET',
    slots: [
      slot(0, 'Frame 1', 1320, 1400, 48, 48, 392, 392),
      slot(1, 'Frame 2', 1320, 1400, 464, 48, 392, 392),
      slot(2, 'Frame 3', 1320, 1400, 880, 48, 392, 392),
      slot(3, 'Frame 4', 1320, 1400, 48, 464, 392, 392),
      slot(4, 'Frame 5', 1320, 1400, 464, 464, 392, 392),
      slot(5, 'Frame 6', 1320, 1400, 880, 464, 392, 392),
      slot(6, 'Frame 7', 1320, 1400, 48, 880, 392, 392),
      slot(7, 'Frame 8', 1320, 1400, 464, 880, 392, 392),
      slot(8, 'Frame 9', 1320, 1400, 880, 880, 392, 392),
    ],
  },
];

const LAYOUT_BY_ID = new Map<PhotoboothLayoutId, PhotoboothLayoutDefinition>(
  PHOTOBOOTH_LAYOUTS.map((layout) => [layout.id, layout])
);

export const DEFAULT_PHOTOBOOTH_LAYOUT_ID: PhotoboothLayoutId = 'four_photo_vertical_strip';

export function isValidPhotoboothLayoutId(value: unknown): value is PhotoboothLayoutId {
  return typeof value === 'string' && LAYOUT_BY_ID.has(value as PhotoboothLayoutId);
}

export function getPhotoboothLayout(id: PhotoboothLayoutId): PhotoboothLayoutDefinition {
  const found = LAYOUT_BY_ID.get(id);
  if (!found) {
    throw new Error(`Unknown photobooth layout: ${id}`);
  }
  return found;
}

/**
 * Verifies integrity of the layout registry:
 * - At least 8 unique layouts (14 curated layouts)
 * - Non-overlapping valid normalized coordinates in [0, 1]
 * - Strict sequential 0..N-1 slot indices matching shotCount
 */
export function validateLayoutRegistry(
  layouts: readonly PhotoboothLayoutDefinition[] = PHOTOBOOTH_LAYOUTS
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const seenIds = new Set<string>();

  if (layouts.length < 8) {
    errors.push(`Expected at least 8 layouts, found ${layouts.length}`);
  }

  for (const layout of layouts) {
    if (seenIds.has(layout.id)) {
      errors.push(`Duplicate layout id: ${layout.id}`);
    }
    seenIds.add(layout.id);

    if (layout.shotCount !== layout.slots.length) {
      errors.push(`Layout ${layout.id} shotCount (${layout.shotCount}) != slots.length (${layout.slots.length})`);
    }
    if (layout.canvasWidth <= 0 || layout.canvasHeight <= 0) {
      errors.push(`Layout ${layout.id} has non-positive canvas dimensions`);
    }

    for (let i = 0; i < layout.slots.length; i += 1) {
      const s = layout.slots[i];
      if (s.index !== i) {
        errors.push(`Layout ${layout.id} slot ${i} has out-of-order index ${s.index}`);
      }
      if (s.x < 0 || s.y < 0 || s.w <= 0 || s.h <= 0 || s.x + s.w > 1.0001 || s.y + s.h > 1.0001) {
        errors.push(`Layout ${layout.id} slot ${i} exceeds normalized canvas bounds`);
      }
      for (let j = i + 1; j < layout.slots.length; j += 1) {
        const o = layout.slots[j];
        const overlaps =
          s.x < o.x + o.w - 1e-4 &&
          s.x + s.w > o.x + 1e-4 &&
          s.y < o.y + o.h - 1e-4 &&
          s.y + s.h > o.y + 1e-4;
        if (overlaps) {
          errors.push(`Layout ${layout.id} slots ${i} and ${j} overlap`);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
