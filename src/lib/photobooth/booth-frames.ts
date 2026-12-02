/**
 * DuetBooth v1.3.2 — Cute Photo Frames Registry & Shared Rendering Engine.
 *
 * Asset & IP Governance:
 * - Ships all 6 user-supplied licensed Sanrio transparent-center PNG frames
 *   (Hello Kitty, My Melody, Kuromi, Cinnamoroll, Pompompurin, Pochacco) plus
 *   an Original (No Frame) default.
 * - Transparent PNG overlays live in `/public/assets/frames/licensed/*.png` and
 *   are rendered aspect-safely onto live previews, single captures, multi-photo
 *   strips, and non-destructive Creative Studio compositions without cutting off
 *   corner characters or obstructing faces in the center window.
 * - Retains vector decorative fallback rendering if an image asset fails to load
 *   or in headless non-DOM test environments.
 */

export type BoothFrameId =
  | 'none'
  | 'hello_kitty'
  | 'my_melody'
  | 'kuromi'
  | 'cinnamoroll'
  | 'pompompurin'
  | 'pochacco';

export type FrameLicensingStatus = 'none' | 'placeholder' | 'licensed';

export type FrameOrientationVariant = 'portrait' | 'landscape' | 'square';

export interface LicensedFrameAssetSet {
  readonly portrait?: string;
  readonly landscape?: string;
  readonly square?: string;
  readonly default?: string;
}

export interface BoothFramePalette {
  readonly outerBorder: string;
  readonly innerTrim: string;
  readonly accent: string;
  readonly secondary: string;
  readonly highlight: string;
  readonly stripBg: string;
  readonly stripBorder: string;
  readonly stripInk: string;
}

export interface BoothFrameDefinition {
  readonly id: BoothFrameId;
  /** User-facing display name (official character name for licensed assets). */
  readonly name: string;
  /** Short label for compact carousels. */
  readonly shortName: string;
  /** Themed slot identifier. */
  readonly plannedThemeSlot: string | null;
  readonly licensingStatus: FrameLicensingStatus;
  /** Path to authorized transparent PNG artwork. */
  readonly authorizedAssetPath: string | null;
  /** Active licensed transparent PNG/WebP artwork URL. */
  readonly licensedAssetUrl: string | null;
  readonly licensedAssetUrls: LicensedFrameAssetSet | null;
  /** Whether the frame has a continuous colored outer border band (false for floating-sticker frames like Pochacco). */
  readonly hasSolidOuterBorder?: boolean;
  /** Fractional inset from the outer PNG rect to the photo window so photos never peek past outer character edges or margins. */
  readonly photoInset?: {
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    readonly left: number;
  };
  readonly palette: BoothFramePalette;
  readonly footerTag: string;
}

export const DEFAULT_BOOTH_FRAME_ID: BoothFrameId = 'none';

export const BOOTH_FRAMES: readonly BoothFrameDefinition[] = [
  {
    id: 'none',
    name: 'Original',
    shortName: 'Original',
    plannedThemeSlot: null,
    licensingStatus: 'none',
    authorizedAssetPath: null,
    licensedAssetUrl: null,
    licensedAssetUrls: null,
    hasSolidOuterBorder: false,
    palette: {
      outerBorder: '#DCD7CE',
      innerTrim: '#FAF9F6',
      accent: '#C8C2B8',
      secondary: '#ECE9E2',
      highlight: '#FFFFFF',
      stripBg: '#FAF9F6',
      stripBorder: '#DCD7CE',
      stripInk: '#4A4640',
    },
    footerTag: '',
  },
  {
    id: 'hello_kitty',
    name: 'Hello Kitty',
    shortName: 'Hello Kitty',
    plannedThemeSlot: 'Hello Kitty',
    licensingStatus: 'licensed',
    authorizedAssetPath: '/assets/frames/licensed/hello-kitty.png',
    licensedAssetUrl: '/assets/frames/licensed/hello-kitty.png',
    licensedAssetUrls: null,
    hasSolidOuterBorder: true,
    photoInset: { top: 0.015, right: 0.015, bottom: 0.015, left: 0.015 },
    palette: {
      outerBorder: '#F48FB1',
      innerTrim: '#FFFDF9',
      accent: '#E94E89',
      secondary: '#FDE2EC',
      highlight: '#FFD166',
      stripBg: '#FFF5F8',
      stripBorder: '#F4B6CC',
      stripInk: '#A32252',
    },
    footerTag: 'HELLO KITTY',
  },
  {
    id: 'my_melody',
    name: 'My Melody',
    shortName: 'My Melody',
    plannedThemeSlot: 'My Melody',
    licensingStatus: 'licensed',
    authorizedAssetPath: '/assets/frames/licensed/my-melody.png',
    licensedAssetUrl: '/assets/frames/licensed/my-melody.png',
    licensedAssetUrls: null,
    hasSolidOuterBorder: true,
    photoInset: { top: 0.012, right: 0.012, bottom: 0.025, left: 0.012 },
    palette: {
      outerBorder: '#F9B9C3',
      innerTrim: '#FFF9FB',
      accent: '#E25E8A',
      secondary: '#FDE6EE',
      highlight: '#FFD4DE',
      stripBg: '#FFF6F8',
      stripBorder: '#F3BCC8',
      stripInk: '#983D5E',
    },
    footerTag: 'MY MELODY',
  },
  {
    id: 'kuromi',
    name: 'Kuromi',
    shortName: 'Kuromi',
    plannedThemeSlot: 'Kuromi',
    licensingStatus: 'licensed',
    authorizedAssetPath: '/assets/frames/licensed/kuromi.png',
    licensedAssetUrl: '/assets/frames/licensed/kuromi.png',
    licensedAssetUrls: null,
    hasSolidOuterBorder: true,
    photoInset: { top: 0.068, right: 0.02, bottom: 0.068, left: 0.02 },
    palette: {
      outerBorder: '#C8B6F6',
      innerTrim: '#FBF8FF',
      accent: '#8E5FD4',
      secondary: '#EFE7FF',
      highlight: '#FAF5FF',
      stripBg: '#F4EEFF',
      stripBorder: '#C7B2EA',
      stripInk: '#5B3A8A',
    },
    footerTag: 'KUROMI',
  },
  {
    id: 'cinnamoroll',
    name: 'Cinnamoroll',
    shortName: 'Cinnamoroll',
    plannedThemeSlot: 'Cinnamoroll',
    licensingStatus: 'licensed',
    authorizedAssetPath: '/assets/frames/licensed/cinnamoroll.png',
    licensedAssetUrl: '/assets/frames/licensed/cinnamoroll.png',
    licensedAssetUrls: null,
    hasSolidOuterBorder: true,
    photoInset: { top: 0.012, right: 0.012, bottom: 0.012, left: 0.012 },
    palette: {
      outerBorder: '#9AD6F8',
      innerTrim: '#FFFFFF',
      accent: '#59B0E6',
      secondary: '#E1F3FE',
      highlight: '#FFB5C8',
      stripBg: '#F2FAFF',
      stripBorder: '#A4D5F3',
      stripInk: '#2B6287',
    },
    footerTag: 'CINNAMOROLL',
  },
  {
    id: 'pompompurin',
    name: 'Pompompurin',
    shortName: 'Pompompurin',
    plannedThemeSlot: 'Pompompurin',
    licensingStatus: 'licensed',
    authorizedAssetPath: '/assets/frames/licensed/pompompurin.png',
    licensedAssetUrl: '/assets/frames/licensed/pompompurin.png',
    licensedAssetUrls: null,
    hasSolidOuterBorder: true,
    photoInset: { top: 0.034, right: 0.056, bottom: 0.048, left: 0.056 },
    palette: {
      outerBorder: '#F5B056',
      innerTrim: '#FFFDF5',
      accent: '#8C5835',
      secondary: '#FDF0BD',
      highlight: '#F9D976',
      stripBg: '#FFFDF5',
      stripBorder: '#EFC074',
      stripInk: '#78492A',
    },
    footerTag: 'POMPOMPURIN',
  },
  {
    id: 'pochacco',
    name: 'Pochacco',
    shortName: 'Pochacco',
    plannedThemeSlot: 'Pochacco',
    licensingStatus: 'licensed',
    authorizedAssetPath: '/assets/frames/licensed/pochacco.png',
    licensedAssetUrl: '/assets/frames/licensed/pochacco.png',
    licensedAssetUrls: null,
    hasSolidOuterBorder: false,
    photoInset: { top: 0.014, right: 0.014, bottom: 0.014, left: 0.014 },
    palette: {
      outerBorder: '#6FD0B8',
      innerTrim: '#FFFFFF',
      accent: '#F06558',
      secondary: '#DCF5EC',
      highlight: '#2E3A40',
      stripBg: '#F7FFFC',
      stripBorder: '#91D6BE',
      stripInk: '#245B4B',
    },
    footerTag: 'POCHACCO',
  },
];

const BOOTH_FRAME_MAP = new Map<BoothFrameId, BoothFrameDefinition>(
  BOOTH_FRAMES.map((frame) => [frame.id, frame])
);

export function isValidBoothFrameId(value: unknown): value is BoothFrameId {
  return typeof value === 'string' && BOOTH_FRAME_MAP.has(value as BoothFrameId);
}

export function getBoothFrame(id: BoothFrameId | string | null | undefined): BoothFrameDefinition {
  if (id && BOOTH_FRAME_MAP.has(id as BoothFrameId)) {
    return BOOTH_FRAME_MAP.get(id as BoothFrameId)!;
  }
  return BOOTH_FRAME_MAP.get('none')!;
}

export interface BoothFrameGeometry {
  readonly width: number;
  readonly height: number;
  readonly orientation: FrameOrientationVariant;
  readonly bandPx: number;
  readonly cornerRadiusPx: number;
  readonly ornamentRadiusPx: number;
  readonly safeInnerRect: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  /** Fraction of total frame area inside the unobstructed transparent center window (0..1). */
  readonly unobstructedAreaRatio: number;
}

export function detectFrameOrientation(width: number, height: number): FrameOrientationVariant {
  if (width <= 0 || height <= 0) return 'square';
  const ratio = width / height;
  if (ratio > 1.12) return 'landscape';
  if (ratio < 0.89) return 'portrait';
  return 'square';
}

/**
 * Pure proportional frame geometry shared identically between live preview and high-res export.
 * Guarantees a generous, unobstructed transparent center window in portrait, landscape, and square sizes.
 */
export function computeBoothFrameGeometry(
  width: number,
  height: number,
  frameId: BoothFrameId | string | null | undefined
): BoothFrameGeometry {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const orientation = detectFrameOrientation(safeW, safeH);
  const frame = getBoothFrame(frameId);

  if (frame.id === 'none') {
    return {
      width: safeW,
      height: safeH,
      orientation,
      bandPx: 0,
      cornerRadiusPx: 0,
      ornamentRadiusPx: 0,
      safeInnerRect: { x: 0, y: 0, width: safeW, height: safeH },
      unobstructedAreaRatio: 1,
    };
  }

  const minEdge = Math.min(safeW, safeH);
  // Crisp outer decorative border (~4.6% of min edge) keeps faces and center content completely open
  const bandPx = Math.max(4, Math.min(minEdge * 0.09, Math.round(minEdge * 0.048)));
  const cornerRadiusPx = Math.max(6, Math.round(minEdge * 0.036));
  const ornamentRadiusPx = Math.max(8, Math.round(minEdge * 0.072));

  const innerX = bandPx;
  const innerY = bandPx;
  const innerW = Math.max(1, safeW - bandPx * 2);
  const innerH = Math.max(1, safeH - bandPx * 2);

  return {
    width: safeW,
    height: safeH,
    orientation,
    bandPx,
    cornerRadiusPx,
    ornamentRadiusPx,
    safeInnerRect: {
      x: innerX,
      y: innerY,
      width: innerW,
      height: innerH,
    },
    unobstructedAreaRatio: (innerW * innerH) / (safeW * safeH),
  };
}

/**
 * Selects the best licensed transparent PNG/WebP URL for the target orientation if configured.
 */
export function resolveLicensedFrameAssetUrl(
  frame: BoothFrameDefinition,
  width: number,
  height: number
): string | null {
  if (frame.licensingStatus !== 'licensed') {
    return null;
  }
  const orientation = detectFrameOrientation(width, height);
  const variants = frame.licensedAssetUrls;
  if (variants) {
    if (orientation === 'portrait' && variants.portrait) return variants.portrait;
    if (orientation === 'landscape' && variants.landscape) return variants.landscape;
    if (orientation === 'square' && variants.square) return variants.square;
    if (variants.default) return variants.default;
    return variants.landscape ?? variants.portrait ?? variants.square ?? null;
  }
  return frame.licensedAssetUrl ?? null;
}

export interface OverlayDrawRect {
  readonly sx: number;
  readonly sy: number;
  readonly sw: number;
  readonly sh: number;
  readonly dx: number;
  readonly dy: number;
  readonly dw: number;
  readonly dh: number;
}

/**
 * Aspect-preserving center-cover rect for transparent PNG frame overlays so artwork never stretches.
 */
export function computeNonStretchingOverlayRect(
  assetWidth: number,
  assetHeight: number,
  targetX: number,
  targetY: number,
  targetWidth: number,
  targetHeight: number
): OverlayDrawRect {
  const safeAW = Math.max(1, assetWidth);
  const safeAH = Math.max(1, assetHeight);
  const safeTW = Math.max(1, targetWidth);
  const safeTH = Math.max(1, targetHeight);

  const assetRatio = safeAW / safeAH;
  const targetRatio = safeTW / safeTH;

  if (Math.abs(assetRatio - targetRatio) < 1e-4) {
    return {
      sx: 0,
      sy: 0,
      sw: safeAW,
      sh: safeAH,
      dx: targetX,
      dy: targetY,
      dw: safeTW,
      dh: safeTH,
    };
  }

  if (assetRatio > targetRatio) {
    const sw = safeAH * targetRatio;
    const sx = (safeAW - sw) / 2;
    return { sx, sy: 0, sw, sh: safeAH, dx: targetX, dy: targetY, dw: safeTW, dh: safeTH };
  }

  const sh = safeAW / targetRatio;
  const sy = (safeAH - sh) / 2;
  return { sx: 0, sy, sw: safeAW, sh, dx: targetX, dy: targetY, dw: safeTW, dh: safeTH };
}

/**
 * Bounded browser image cache for optional licensed transparent PNG/WebP frame assets.
 * Automatically evicts least-recently-used entries and supports explicit teardown to avoid memory leaks.
 */
export class FrameAssetCache {
  private readonly maxEntries: number;
  private readonly entries = new Map<string, HTMLImageElement>();
  private readonly inflight = new Map<string, Promise<HTMLImageElement | null>>();

  constructor(maxEntries: number = 8) {
    this.maxEntries = Math.max(1, maxEntries);
  }

  public getCached(url: string): HTMLImageElement | null {
    const found = this.entries.get(url) ?? null;
    if (found) {
      // Refresh LRU position
      this.entries.delete(url);
      this.entries.set(url, found);
    }
    return found;
  }

  public setCached(url: string, img: HTMLImageElement): void {
    if (this.entries.has(url)) {
      this.entries.delete(url);
    } else if (this.entries.size >= this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey) {
        this.evict(oldestKey);
      }
    }
    this.entries.set(url, img);
  }

  public async load(url: string): Promise<HTMLImageElement | null> {
    const existing = this.getCached(url);
    if (existing) return existing;

    const pending = this.inflight.get(url);
    if (pending) return pending;

    if (typeof Image === 'undefined') {
      return null;
    }

    const promise = new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => {
        this.inflight.delete(url);
        this.setCached(url, img);
        resolve(img);
      };
      img.onerror = () => {
        this.inflight.delete(url);
        resolve(null);
      };
      img.src = url;
    });

    this.inflight.set(url, promise);
    return promise;
  }

  public evict(url: string): void {
    const img = this.entries.get(url);
    if (img) {
      img.src = '';
      this.entries.delete(url);
    }
  }

  public dispose(): void {
    for (const img of this.entries.values()) {
      try {
        img.src = '';
      } catch {
        // Ignore cleanup errors
      }
    }
    this.entries.clear();
    this.inflight.clear();
  }

  public size(): number {
    return this.entries.size;
  }
}

/**
 * Computes optional harmonious strip paper colors when a cute frame is selected.
 * Returns null for 'none' so Original mode preserves exact Phase 5 / v1.3.1 paper styling.
 */
export function computeFrameStripTheme(
  frameId: BoothFrameId | string | null | undefined,
  darkroomStyle: boolean
): {
  backgroundColor: string;
  slotBackgroundColor: string;
  borderColor: string;
  inkColor: string;
  footerSuffix: string;
} | null {
  const frame = getBoothFrame(frameId);
  if (frame.id === 'none') {
    return null;
  }
  const { palette } = frame;
  if (darkroomStyle && frame.id !== 'kuromi') {
    return {
      backgroundColor: '#17151A',
      slotBackgroundColor: '#232028',
      borderColor: palette.outerBorder,
      inkColor: palette.innerTrim,
      footerSuffix: frame.footerTag ? ` · ${frame.footerTag}` : '',
    };
  }
  return {
    backgroundColor: palette.stripBg,
    slotBackgroundColor: palette.secondary,
    borderColor: palette.stripBorder,
    inkColor: palette.stripInk,
    footerSuffix: frame.footerTag ? ` · ${frame.footerTag}` : '',
  };
}

// ============================================================================
// Shared Original Placeholder Decorative Frame Renderer (Canvas 2D)
// Identical geometry used by both <BoothFrameOverlay /> and PhotoCompositionService.
// ============================================================================

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Fills the outer frame band while keeping the inner rounded window 100% transparent via even-odd rule.
 */
function fillOuterBorderBand(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  band: number,
  innerRadius: number,
  fillStyle: string
) {
  ctx.save();
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  const ix = dx + band;
  const iy = dy + band;
  const iw = Math.max(1, dw - band * 2);
  const ih = Math.max(1, dh - band * 2);
  const r = Math.max(0, Math.min(innerRadius, iw / 2, ih / 2));
  ctx.moveTo(ix + r, iy);
  ctx.lineTo(ix + iw - r, iy);
  ctx.quadraticCurveTo(ix + iw, iy, ix + iw, iy + r);
  ctx.lineTo(ix + iw, iy + ih - r);
  ctx.quadraticCurveTo(ix + iw, iy + ih, ix + iw - r, iy + ih);
  ctx.lineTo(ix + r, iy + ih);
  ctx.quadraticCurveTo(ix, iy + ih, ix, iy + ih - r);
  ctx.lineTo(ix, iy + r);
  ctx.quadraticCurveTo(ix, iy, ix + r, iy);
  ctx.closePath();
  ctx.fill('evenodd');
  ctx.restore();
}

function drawScallopDotsAlongEdges(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  band: number,
  color: string,
  dotRadius: number,
  spacing: number
) {
  ctx.save();
  ctx.fillStyle = color;
  const inset = band * 0.52;
  const margin = band * 1.5;

  // Top & Bottom edges
  const availW = Math.max(0, dw - margin * 2);
  const countX = Math.max(2, Math.floor(availW / spacing));
  const stepX = countX > 1 ? availW / (countX - 1) : 0;
  for (let i = 0; i < countX; i += 1) {
    const x = dx + margin + i * stepX;
    ctx.beginPath();
    ctx.arc(x, dy + inset, dotRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, dy + dh - inset, dotRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Left & Right edges
  const availH = Math.max(0, dh - margin * 2);
  const countY = Math.max(2, Math.floor(availH / spacing));
  const stepY = countY > 1 ? availH / (countY - 1) : 0;
  for (let i = 0; i < countY; i += 1) {
    const y = dy + margin + i * stepY;
    ctx.beginPath();
    ctx.arc(dx + inset, y, dotRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx + dw - inset, y, dotRadius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRibbonBow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  angleRad: number,
  fillColor: string,
  strokeColor: string,
  knotColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(1.2, size * 0.08);
  ctx.fillStyle = fillColor;

  // Left loop
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-size * 0.45, -size * 0.55, -size * 1.0, -size * 0.28, -size * 0.85, size * 0.14);
  ctx.bezierCurveTo(-size * 0.72, size * 0.46, -size * 0.25, size * 0.34, 0, 0);
  ctx.fill();
  ctx.stroke();

  // Right loop
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(size * 0.45, -size * 0.55, size * 1.0, -size * 0.28, size * 0.85, size * 0.14);
  ctx.bezierCurveTo(size * 0.72, size * 0.46, size * 0.25, size * 0.34, 0, 0);
  ctx.fill();
  ctx.stroke();

  // Center knot
  ctx.fillStyle = knotColor;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawFivePetalBlossom(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  petalColor: string,
  centerColor: string,
  outlineColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = petalColor;
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = Math.max(1, radius * 0.1);
  for (let i = 0; i < 5; i += 1) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const px = Math.cos(a) * radius * 0.48;
    const py = Math.sin(a) * radius * 0.48;
    ctx.beginPath();
    ctx.arc(px, py, radius * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFourPointSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fillColor: string,
  strokeColor?: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.quadraticCurveTo(radius * 0.18, -radius * 0.18, radius, 0);
  ctx.quadraticCurveTo(radius * 0.18, radius * 0.18, 0, radius);
  ctx.quadraticCurveTo(-radius * 0.18, radius * 0.18, -radius, 0);
  ctx.quadraticCurveTo(-radius * 0.18, -radius * 0.18, 0, -radius);
  ctx.closePath();
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1, radius * 0.09);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSmallHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fillColor: string,
  strokeColor?: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.45);
  ctx.bezierCurveTo(-size * 0.9, -size * 0.05, -size * 0.72, -size * 0.85, 0, -size * 0.28);
  ctx.bezierCurveTo(size * 0.72, -size * 0.85, size * 0.9, -size * 0.05, 0, size * 0.45);
  ctx.closePath();
  ctx.fill();
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1, size * 0.1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCloudPuff(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fillColor: string,
  strokeColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(1.2, size * 0.08);
  ctx.beginPath();
  ctx.arc(-size * 0.42, size * 0.08, size * 0.34, Math.PI * 0.5, Math.PI * 1.65);
  ctx.arc(-size * 0.08, -size * 0.22, size * 0.4, Math.PI * 1.05, Math.PI * 1.95);
  ctx.arc(size * 0.36, -size * 0.04, size * 0.34, Math.PI * 1.35, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCloverLeaf(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fillColor: string,
  strokeColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(1, radius * 0.1);
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * radius * 0.36, Math.sin(a) * radius * 0.36, radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawCrescentMoon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fillColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.35);
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  // Outer moon silhouette
  ctx.arc(0, 0, radius, -Math.PI * 0.38, Math.PI * 0.38, true);
  // Smooth inner concave bite connecting exact endpoints
  const endX = Math.cos(Math.PI * 0.38) * radius;
  const endY = Math.sin(Math.PI * 0.38) * radius;
  ctx.quadraticCurveTo(-radius * 0.12, 0, endX, -endY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCheckeredCornerTag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colorA: string,
  colorB: string
) {
  const cells = 3;
  const cell = size / cells;
  ctx.save();
  for (let r = 0; r < cells; r += 1) {
    for (let c = 0; c < cells; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? colorA : colorB;
      ctx.fillRect(x + c * cell, y + r * cell, cell, cell);
    }
  }
  ctx.restore();
}

/**
 * Draws the original cute placeholder decorative frame directly onto a 2D canvas context
 * at `(dx, dy, dw, dh)` with a completely transparent center window.
 * Shared identically by Live Camera Preview, Individual Shot Capture, and Multi-Photo Strip Composition.
 */
export function drawPlaceholderBoothFrame(
  ctx: CanvasRenderingContext2D,
  frameId: BoothFrameId | string | null | undefined,
  dx: number,
  dy: number,
  dw: number,
  dh: number
): void {
  const frame = getBoothFrame(frameId);
  if (frame.id === 'none' || dw <= 2 || dh <= 2) {
    return;
  }

  const geo = computeBoothFrameGeometry(dw, dh, frame.id);
  const { bandPx: band, cornerRadiusPx: innerR, ornamentRadiusPx: orn } = geo;
  const { palette } = frame;

  ctx.save();
  // Clip strictly to the target rectangle so adjacent strip slots never bleed into each other
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();

  // 1. Base outer frame band with transparent rounded center window
  fillOuterBorderBand(ctx, dx, dy, dw, dh, band, innerR, palette.outerBorder);

  // 2. Inner crisp decorative double trim around the photo aperture
  const trimInset = band + Math.max(1, band * 0.08);
  traceRoundedRect(
    ctx,
    dx + trimInset,
    dy + trimInset,
    Math.max(1, dw - trimInset * 2),
    Math.max(1, dh - trimInset * 2),
    Math.max(4, innerR - 1)
  );
  ctx.strokeStyle = palette.innerTrim;
  ctx.lineWidth = Math.max(1.5, band * 0.22);
  ctx.stroke();

  // Subtle stitched or dotted secondary hairline inside outer band
  const midInset = band * 0.48;
  traceRoundedRect(
    ctx,
    dx + midInset,
    dy + midInset,
    Math.max(1, dw - midInset * 2),
    Math.max(1, dh - midInset * 2),
    Math.max(5, innerR + band * 0.32)
  );
  ctx.save();
  ctx.strokeStyle = palette.innerTrim;
  ctx.globalAlpha = frame.id === 'kuromi' ? 0.55 : 0.72;
  ctx.lineWidth = Math.max(1, band * 0.08);
  if (frame.id === 'cinnamoroll' || frame.id === 'pochacco') {
    ctx.setLineDash([Math.max(4, band * 0.45), Math.max(3, band * 0.35)]);
  }
  ctx.stroke();
  ctx.restore();

  // 3. Theme-distinct original edge & corner motifs (all anchored strictly to perimeter/corners)
  const cInset = band * 1.15;
  const dotR = Math.max(1.8, band * 0.16);
  const spacing = Math.max(16, band * 1.8);

  if (frame.id === 'hello_kitty') {
    // Red Ribbon: crisp white polka-dot edge + twin crimson ribbon bows & golden hearts in corners
    drawScallopDotsAlongEdges(ctx, dx, dy, dw, dh, band, palette.innerTrim, dotR, spacing);
    drawRibbonBow(
      ctx,
      dx + cInset * 1.15,
      dy + cInset * 1.05,
      orn * 0.85,
      -0.38,
      palette.outerBorder,
      palette.innerTrim,
      palette.highlight
    );
    drawRibbonBow(
      ctx,
      dx + dw - cInset * 1.15,
      dy + dh - cInset * 1.05,
      orn * 0.85,
      -0.38,
      palette.outerBorder,
      palette.innerTrim,
      palette.highlight
    );
    drawSmallHeart(
      ctx,
      dx + dw - cInset * 1.05,
      dy + cInset * 1.05,
      orn * 0.5,
      palette.accent,
      palette.innerTrim
    );
    drawSmallHeart(
      ctx,
      dx + cInset * 1.05,
      dy + dh - cInset * 1.05,
      orn * 0.5,
      palette.accent,
      palette.innerTrim
    );
  } else if (frame.id === 'my_melody') {
    // Pink Blossom: soft cream pearl border + 5-petal sakura blossoms & sweet ribbon accents
    drawScallopDotsAlongEdges(ctx, dx, dy, dw, dh, band, palette.innerTrim, dotR * 1.15, spacing * 0.9);
    drawFivePetalBlossom(
      ctx,
      dx + cInset * 1.1,
      dy + cInset * 1.1,
      orn * 0.68,
      palette.innerTrim,
      palette.accent,
      palette.accent
    );
    drawFivePetalBlossom(
      ctx,
      dx + dw - cInset * 1.1,
      dy + dh - cInset * 1.1,
      orn * 0.68,
      palette.innerTrim,
      palette.accent,
      palette.accent
    );
    drawFivePetalBlossom(
      ctx,
      dx + dw - cInset * 1.05,
      dy + cInset * 1.05,
      orn * 0.5,
      palette.secondary,
      palette.highlight,
      palette.accent
    );
    drawSmallHeart(
      ctx,
      dx + cInset * 1.05,
      dy + dh - cInset * 1.05,
      orn * 0.48,
      palette.accent,
      palette.innerTrim
    );
  } else if (frame.id === 'kuromi') {
    // Berry Night: plum & lilac starry night frame + crescent moon, lilac sparkles & berry bows
    drawScallopDotsAlongEdges(ctx, dx, dy, dw, dh, band, palette.innerTrim, dotR * 0.95, spacing);
    drawRibbonBow(
      ctx,
      dx + cInset * 1.15,
      dy + cInset * 1.05,
      orn * 0.8,
      -0.35,
      palette.accent,
      palette.highlight,
      palette.innerTrim
    );
    drawCrescentMoon(
      ctx,
      dx + dw - cInset * 1.1,
      dy + cInset * 1.05,
      orn * 0.46,
      palette.innerTrim
    );
    drawFourPointSparkle(
      ctx,
      dx + cInset * 1.05,
      dy + dh - cInset * 1.05,
      orn * 0.55,
      palette.innerTrim,
      palette.outerBorder
    );
    drawFourPointSparkle(
      ctx,
      dx + dw - cInset * 1.1,
      dy + dh - cInset * 1.05,
      orn * 0.62,
      palette.accent,
      palette.highlight
    );
  } else if (frame.id === 'cinnamoroll') {
    // Cloud Sky: fluffy corner clouds & twinkling butter-gold stars
    drawCloudPuff(
      ctx,
      dx + cInset * 1.25,
      dy + cInset * 1.05,
      orn * 0.78,
      palette.innerTrim,
      palette.accent
    );
    drawCloudPuff(
      ctx,
      dx + dw - cInset * 1.25,
      dy + dh - cInset * 1.05,
      orn * 0.78,
      palette.innerTrim,
      palette.accent
    );
    drawFourPointSparkle(
      ctx,
      dx + dw - cInset * 1.05,
      dy + cInset * 1.05,
      orn * 0.56,
      palette.highlight,
      palette.accent
    );
    drawFourPointSparkle(
      ctx,
      dx + cInset * 1.05,
      dy + dh - cInset * 1.05,
      orn * 0.52,
      palette.highlight,
      palette.accent
    );
    drawSmallHeart(
      ctx,
      dx + dw / 2,
      dy + band * 0.5,
      Math.max(4, band * 0.34),
      palette.innerTrim
    );
  } else if (frame.id === 'pompompurin') {
    // Pudding Gold: warm caramel edge dots, golden clovers & honey sparkles
    drawScallopDotsAlongEdges(ctx, dx, dy, dw, dh, band, palette.accent, dotR * 0.9, spacing * 1.15);
    drawCloverLeaf(
      ctx,
      dx + cInset * 1.1,
      dy + cInset * 1.08,
      orn * 0.62,
      palette.highlight,
      palette.accent
    );
    drawCloverLeaf(
      ctx,
      dx + dw - cInset * 1.1,
      dy + dh - cInset * 1.08,
      orn * 0.62,
      palette.highlight,
      palette.accent
    );
    drawFourPointSparkle(
      ctx,
      dx + dw - cInset * 1.05,
      dy + cInset * 1.05,
      orn * 0.52,
      palette.innerTrim,
      palette.accent
    );
    drawSmallHeart(
      ctx,
      dx + cInset * 1.05,
      dy + dh - cInset * 1.05,
      orn * 0.48,
      palette.accent,
      palette.innerTrim
    );
  } else if (frame.id === 'pochacco') {
    // Mint Sport: crisp varsity stripe + checkered corner flags & playful coral stars
    const tagSize = Math.max(12, band * 1.15);
    drawCheckeredCornerTag(ctx, dx + band * 0.25, dy + band * 0.25, tagSize, palette.highlight, palette.innerTrim);
    drawCheckeredCornerTag(
      ctx,
      dx + dw - band * 0.25 - tagSize,
      dy + dh - band * 0.25 - tagSize,
      tagSize,
      palette.highlight,
      palette.innerTrim
    );
    drawFourPointSparkle(
      ctx,
      dx + dw - cInset * 1.05,
      dy + cInset * 1.05,
      orn * 0.56,
      palette.accent,
      palette.innerTrim
    );
    drawFourPointSparkle(
      ctx,
      dx + cInset * 1.05,
      dy + dh - cInset * 1.05,
      orn * 0.56,
      palette.accent,
      palette.innerTrim
    );
    drawScallopDotsAlongEdges(ctx, dx, dy, dw, dh, band, palette.innerTrim, dotR * 0.85, spacing * 1.25);
  }

  ctx.restore();
}

export interface AspectSafeFramePlacement {
  readonly dx: number;
  readonly dy: number;
  readonly dw: number;
  readonly dh: number;
  /** Whether outer margin bands exist around the placed frame due to extreme aspect mismatch. */
  readonly hasOuterMargins: boolean;
}

/**
 * Places a whole transparent-center character frame inside `(dx, dy, dw, dh)` without ever
 * slicing off corner characters:
 * - For normal aspect differences (ratio <= 1.65), fills the slot edge-to-edge cleanly.
 * - For extreme aspect mismatches (e.g. a tall portrait frame on a wide 16:9 desktop webcam),
 *   caps distortion at 1.45x from the frame's natural aspect and centers it so characters stay crisp.
 */
export function computeAspectSafeFramePlacement(
  assetWidth: number,
  assetHeight: number,
  targetX: number,
  targetY: number,
  targetWidth: number,
  targetHeight: number
): AspectSafeFramePlacement {
  const safeAW = Math.max(1, assetWidth);
  const safeAH = Math.max(1, assetHeight);
  const safeTW = Math.max(1, targetWidth);
  const safeTH = Math.max(1, targetHeight);

  const assetRatio = safeAW / safeAH;
  const targetRatio = safeTW / safeTH;
  const ratioDiff = Math.max(assetRatio / targetRatio, targetRatio / assetRatio);

  // Strict aspect fidelity: allow only gentle <=1.14x flex so Sanrio characters never look warped
  if (ratioDiff <= 1.14) {
    return {
      dx: targetX,
      dy: targetY,
      dw: safeTW,
      dh: safeTH,
      hasOuterMargins: false,
    };
  }

  // Fit inside the target slot with crisp <=1.08x tolerance and balanced studio matting around edges
  const maxStretch = 1.08;
  if (targetRatio > assetRatio) {
    // Target is wider than the character frame (e.g. portrait Kuromi/Pochacco on square/landscape slot)
    const fittedW = Math.min(safeTW, safeTH * assetRatio * maxStretch);
    return {
      dx: targetX + (safeTW - fittedW) / 2,
      dy: targetY,
      dw: fittedW,
      dh: safeTH,
      hasOuterMargins: fittedW < safeTW - 1,
    };
  } else {
    // Target is taller than the character frame (e.g. landscape Hello Kitty on tall portrait slot)
    const fittedH = Math.min(safeTH, (safeTW / assetRatio) * maxStretch);
    return {
      dx: targetX,
      dy: targetY + (safeTH - fittedH) / 2,
      dw: safeTW,
      dh: fittedH,
      hasOuterMargins: fittedH < safeTH - 1,
    };
  }
}

let sharedBrowserFrameCache: FrameAssetCache | null = null;

function getDefaultBrowserFrameCache(): FrameAssetCache | null {
  if (typeof Image === 'undefined') {
    return null;
  }
  if (!sharedBrowserFrameCache) {
    sharedBrowserFrameCache = new FrameAssetCache(12);
  }
  return sharedBrowserFrameCache;
}

export interface SanrioFramedSlotLayout {
  readonly frame: BoothFrameDefinition;
  readonly image: HTMLImageElement;
  readonly natW: number;
  readonly natH: number;
  /** Exact aspect-true rectangle where the licensed transparent-center PNG frame renders. */
  readonly frameRect: {
    readonly dx: number;
    readonly dy: number;
    readonly dw: number;
    readonly dh: number;
  };
  /** Exact photo window inside the character frame so photos never bleed outside borders or ears. */
  readonly photoRect: {
    readonly dx: number;
    readonly dy: number;
    readonly dw: number;
    readonly dh: number;
  };
}

/**
 * Resolves the aspect-true placement of a licensed Sanrio frame AND its inner photo aperture
 * inside a layout slot `(dx, dy, dw, dh)`. Fitting the photo inside `photoRect` eliminates
 * letterbox/pillarbox bars and outer photo bleed while keeping every character 100% unstretched.
 */
export async function resolveSanrioFramedSlotLayout(
  frameId: BoothFrameId | string | null | undefined,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  assetCache?: FrameAssetCache
): Promise<SanrioFramedSlotLayout | null> {
  const frame = getBoothFrame(frameId);
  if (frame.id === 'none' || dw <= 0 || dh <= 0) {
    return null;
  }
  const licensedUrl = resolveLicensedFrameAssetUrl(frame, dw, dh);
  const resolvedCache = assetCache ?? getDefaultBrowserFrameCache();
  if (!licensedUrl || !resolvedCache) {
    return null;
  }
  const img = await resolvedCache.load(licensedUrl);
  if (!img || !(img.naturalWidth > 0 || img.width > 0)) {
    return null;
  }
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  const placement = computeAspectSafeFramePlacement(natW, natH, dx, dy, dw, dh);
  const inset = frame.photoInset ?? { top: 0.012, right: 0.012, bottom: 0.012, left: 0.012 };

  const fDx = Math.round(placement.dx);
  const fDy = Math.round(placement.dy);
  const fDw = Math.max(8, Math.round(placement.dw));
  const fDh = Math.max(8, Math.round(placement.dh));

  const pLeft = Math.round(fDw * inset.left);
  const pRight = Math.round(fDw * inset.right);
  const pTop = Math.round(fDh * inset.top);
  const pBottom = Math.round(fDh * inset.bottom);

  return {
    frame,
    image: img,
    natW,
    natH,
    frameRect: { dx: fDx, dy: fDy, dw: fDw, dh: fDh },
    photoRect: {
      dx: fDx + pLeft,
      dy: fDy + pTop,
      dw: Math.max(8, fDw - pLeft - pRight),
      dh: Math.max(8, fDh - pTop - pBottom),
    },
  };
}

/**
 * Renders the selected Sanrio character frame onto a 2D canvas rectangle `(dx, dy, dw, dh)`.
 * - Preserves true character proportions (no squishing/warping) across all 14 layouts.
 * - When a slot's aspect ratio differs from the frame artwork, fills the outer letterbox/pillarbox
 *   regions with a cohesive character-matched pastel studio mat and hairline trim so zero raw
 *   photo pixels bleed awkwardly past the frame border.
 */
export async function renderBoothFrameOnCanvas(
  ctx: CanvasRenderingContext2D,
  frameId: BoothFrameId | string | null | undefined,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  assetCache?: FrameAssetCache
): Promise<void> {
  const frame = getBoothFrame(frameId);
  if (frame.id === 'none' || dw <= 0 || dh <= 0) {
    return;
  }

  const licensedUrl = resolveLicensedFrameAssetUrl(frame, dw, dh);
  const resolvedCache = assetCache ?? getDefaultBrowserFrameCache();
  if (licensedUrl && resolvedCache) {
    const img = await resolvedCache.load(licensedUrl);
    if (img && (img.naturalWidth > 0 || img.width > 0)) {
      const natW = img.naturalWidth || img.width;
      const natH = img.naturalHeight || img.height;
      const placement = computeAspectSafeFramePlacement(natW, natH, dx, dy, dw, dh);
      const minSide = Math.min(dw, dh);
      const hair = Math.max(1, minSide * 0.004);

      ctx.save();
      ctx.beginPath();
      ctx.rect(dx, dy, dw, dh);
      ctx.clip();

      // Cohesive pastel collector mat covering ONLY the exterior margins outside the unstretched PNG
      if (placement.hasOuterMargins) {
        const leftGap = Math.max(0, placement.dx - dx);
        const rightGap = Math.max(0, dx + dw - (placement.dx + placement.dw));
        const topGap = Math.max(0, placement.dy - dy);
        const bottomGap = Math.max(0, dy + dh - (placement.dy + placement.dh));

        // Base soft pastel paper mat matching the character palette
        ctx.fillStyle = frame.palette.stripBg;
        if (leftGap > 0) ctx.fillRect(dx, dy, leftGap + 1, dh);
        if (rightGap > 0) ctx.fillRect(placement.dx + placement.dw - 1, dy, rightGap + 1, dh);
        if (topGap > 0) ctx.fillRect(dx, dy, dw, topGap + 1);
        if (bottomGap > 0) ctx.fillRect(dx, placement.dy + placement.dh - 1, dw, bottomGap + 1);

        // Subtle matching accent tint band along the very outside edge of the slot
        const trimW = Math.max(3, Math.round(minSide * 0.022));
        ctx.fillStyle = frame.palette.outerBorder;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(dx, dy, dw, trimW);
        ctx.fillRect(dx, dy + dh - trimW, dw, trimW);
        ctx.fillRect(dx, dy, trimW, dh);
        ctx.fillRect(dx + dw - trimW, dy, trimW, dh);
        ctx.globalAlpha = 1;

        // Crisp hairline divider framing the character print window inside the mat
        ctx.strokeStyle = frame.palette.outerBorder;
        ctx.lineWidth = hair * 1.3;
        ctx.strokeRect(placement.dx, placement.dy, placement.dw, placement.dh);
      } else if (!frame.hasSolidOuterBorder) {
        // Subtle crisp studio trim for borderless doodle frames (e.g., Pochacco)
        ctx.strokeStyle = frame.palette.stripBorder;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = Math.max(2, minSide * 0.012);
        ctx.strokeRect(
          dx + ctx.lineWidth / 2,
          dy + ctx.lineWidth / 2,
          dw - ctx.lineWidth,
          dh - ctx.lineWidth
        );
        ctx.globalAlpha = 1;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        img,
        0,
        0,
        natW,
        natH,
        placement.dx,
        placement.dy,
        placement.dw,
        placement.dh
      );
      ctx.restore();
      return;
    }
  }

  drawPlaceholderBoothFrame(ctx, frame.id, dx, dy, dw, dh);
}
