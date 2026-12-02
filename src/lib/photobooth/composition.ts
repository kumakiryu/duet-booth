import { getPhotoboothLayout } from './layouts';
import type { PhotoResourceRegistry } from './photo-capture';
import type {
  CompositionResult,
  PhotoboothLayoutDefinition,
  PhotoboothLayoutId,
  ShotSlotState,
} from './types';
import { computeStudioStripTheme } from '../virtual-studio/renderer';
import type { VirtualStudioConfig } from '../virtual-studio/types';
import {
  computeFrameStripTheme,
  getBoothFrame,
  renderBoothFrameOnCanvas,
  type BoothFrameId,
  type FrameAssetCache,
} from './booth-frames';

export interface CropRect {
  readonly sx: number;
  readonly sy: number;
  readonly sw: number;
  readonly sh: number;
}

/**
 * Pure aspect-preserving center-crop ("cover") calculator.
 * Guarantees captured photos NEVER stretch or distort regardless of webcam vs. slot aspect ratio.
 */
export function computeCoverCropRect(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number
): CropRect {
  if (sourceWidth <= 0 || sourceHeight <= 0 || targetWidth <= 0 || targetHeight <= 0) {
    return { sx: 0, sy: 0, sw: Math.max(1, sourceWidth), sh: Math.max(1, sourceHeight) };
  }

  const sourceRatio = sourceWidth / sourceHeight;
  const targetRatio = targetWidth / targetHeight;

  if (Math.abs(sourceRatio - targetRatio) < 1e-4) {
    return { sx: 0, sy: 0, sw: sourceWidth, sh: sourceHeight };
  }

  if (sourceRatio > targetRatio) {
    // Source is wider than target -> crop left & right evenly
    const sw = sourceHeight * targetRatio;
    const sx = (sourceWidth - sw) / 2;
    return { sx, sy: 0, sw, sh: sourceHeight };
  }

  // Source is taller than target -> crop top & bottom evenly
  const sh = sourceWidth / targetRatio;
  const sy = (sourceHeight - sh) / 2;
  return { sx: 0, sy, sw: sourceWidth, sh };
}

export type DualSplitOrientation = 'auto' | 'side_by_side' | 'stacked';

function aspectRetentionScore(sourceAspect: number, targetAspect: number): number {
  if (sourceAspect <= 0 || targetAspect <= 0) return 0;
  return Math.min(sourceAspect / targetAspect, targetAspect / sourceAspect);
}

/**
 * Picks the dual-participant slot split orientation ('side_by_side' or 'stacked').
 * In 'auto' mode, compares how much of both participants' camera frames is preserved
 * without cropping so landscape webcams in square/portrait slots are not sliced into
 * narrow vertical slits, while portrait mobile cameras keep side-by-side naturally.
 */
export function resolveDualSlotSplit(
  slotWidth: number,
  slotHeight: number,
  localAspect: number,
  remoteAspect: number,
  preference: DualSplitOrientation = 'auto'
): 'side_by_side' | 'stacked' {
  if (preference === 'side_by_side' || preference === 'stacked') {
    return preference;
  }
  if (slotWidth <= 0 || slotHeight <= 0) {
    return 'side_by_side';
  }
  const safeLocal = localAspect > 0 ? localAspect : 16 / 9;
  const safeRemote = remoteAspect > 0 ? remoteAspect : safeLocal;

  const sideTargetAspect = (slotWidth / 2) / slotHeight;
  const stackedTargetAspect = slotWidth / (slotHeight / 2);

  const sideScore =
    (aspectRetentionScore(safeLocal, sideTargetAspect) +
      aspectRetentionScore(safeRemote, sideTargetAspect)) /
    2;
  const stackedScore =
    (aspectRetentionScore(safeLocal, stackedTargetAspect) +
      aspectRetentionScore(safeRemote, stackedTargetAspect)) /
    2;

  // Prefer side-by-side on close ties; switch to stacked when it preserves noticeably more frame
  return stackedScore > sideScore + 0.08 ? 'stacked' : 'side_by_side';
}

export interface PreviewCropGuide {
  readonly leftPct: number;
  readonly topPct: number;
  readonly widthPct: number;
  readonly heightPct: number;
  readonly targetAspect: number;
  readonly resolvedSplit: 'side_by_side' | 'stacked' | 'single';
}

/**
 * Computes the exact center crop window inside the live camera preview tile so
 * participants see the true safe framing area before the shutter fires.
 */
export function computePreviewCropGuide(params: {
  previewAspect: number;
  slotWidth: number;
  slotHeight: number;
  mode: 'dual' | 'solo';
  dualSplit?: DualSplitOrientation;
  peerAspect?: number;
}): PreviewCropGuide {
  const previewAspect = params.previewAspect > 0 ? params.previewAspect : 16 / 9;
  const slotW = params.slotWidth > 0 ? params.slotWidth : 4;
  const slotH = params.slotHeight > 0 ? params.slotHeight : 3;

  let resolvedSplit: 'side_by_side' | 'stacked' | 'single' = 'single';
  let targetAspect = slotW / slotH;

  if (params.mode === 'dual') {
    resolvedSplit = resolveDualSlotSplit(
      slotW,
      slotH,
      previewAspect,
      params.peerAspect && params.peerAspect > 0 ? params.peerAspect : previewAspect,
      params.dualSplit ?? 'auto'
    );
    targetAspect =
      resolvedSplit === 'stacked' ? slotW / (slotH / 2) : (slotW / 2) / slotH;
  }

  let widthPct = 100;
  let heightPct = 100;
  if (previewAspect > targetAspect) {
    widthPct = Math.max(12, Math.min(100, (targetAspect / previewAspect) * 100));
  } else if (targetAspect > previewAspect) {
    heightPct = Math.max(12, Math.min(100, (previewAspect / targetAspect) * 100));
  }

  return {
    leftPct: (100 - widthPct) / 2,
    topPct: (100 - heightPct) / 2,
    widthPct,
    heightPct,
    targetAspect,
    resolvedSplit,
  };
}

export interface SlotCompositionPlan {
  readonly slotIndex: number;
  readonly label: string;
  readonly dx: number;
  readonly dy: number;
  readonly dw: number;
  readonly dh: number;
  readonly hasLocal: boolean;
  readonly hasRemote: boolean;
  readonly status: 'dual' | 'local_only' | 'remote_only' | 'missing';
}

/**
 * Pure deterministic slot placement plan (unit-testable without DOM Canvas).
 */
export function buildCompositionPlan(
  layoutId: PhotoboothLayoutId,
  shots: readonly ShotSlotState[]
): {
  layout: PhotoboothLayoutDefinition;
  plans: readonly SlotCompositionPlan[];
  populatedSlotCount: number;
  missingSlotIndices: readonly number[];
  includesRemoteFrames: boolean;
} {
  const layout = getPhotoboothLayout(layoutId);
  const byIndex = new Map<number, ShotSlotState>();
  for (const s of shots) {
    byIndex.set(s.shotIndex, s);
  }

  const plans: SlotCompositionPlan[] = [];
  const missingSlotIndices: number[] = [];
  let populatedSlotCount = 0;
  let includesRemoteFrames = false;

  for (const slotSpec of layout.slots) {
    const shot = byIndex.get(slotSpec.index);
    const hasLocal = Boolean(shot?.localFrame);
    const hasRemote = Boolean(shot?.remotePreviewFrame);
    if (hasRemote) includesRemoteFrames = true;

    const status: SlotCompositionPlan['status'] =
      hasLocal && hasRemote
        ? 'dual'
        : hasLocal
          ? 'local_only'
          : hasRemote
            ? 'remote_only'
            : 'missing';

    if (status === 'missing') {
      missingSlotIndices.push(slotSpec.index);
    } else {
      populatedSlotCount += 1;
    }

    plans.push({
      slotIndex: slotSpec.index,
      label: slotSpec.label,
      dx: Math.round(slotSpec.x * layout.canvasWidth),
      dy: Math.round(slotSpec.y * layout.canvasHeight),
      dw: Math.round(slotSpec.w * layout.canvasWidth),
      dh: Math.round(slotSpec.h * layout.canvasHeight),
      hasLocal,
      hasRemote,
      status,
    });
  }

  return {
    layout,
    plans,
    populatedSlotCount,
    missingSlotIndices,
    includesRemoteFrames,
  };
}

function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode captured image frame.'));
    img.src = url;
  });
}

async function loadCapturedFrameImage(
  frame: { objectUrl: string; unframedBlob?: Blob },
  preferUnframed: boolean
): Promise<HTMLImageElement> {
  if (preferUnframed && frame.unframedBlob && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const tempUrl = URL.createObjectURL(frame.unframedBlob);
    try {
      return await loadImageFromUrl(tempUrl);
    } finally {
      URL.revokeObjectURL(tempUrl);
    }
  }
  return loadImageFromUrl(frame.objectUrl);
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  const crop = computeCoverCropRect(img.naturalWidth || img.width, img.naturalHeight || img.height, dw, dh);
  ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, dx, dy, dw, dh);
}

/**
 * PhotoCompositionService — Phase 5 clean layout composition engine.
 * - Composes real captured images into any of the 8 approved layouts.
 * - Preserves slot order and aspect ratios without stretching.
 * - Handles dual (local + remote stream) or local-only slots cleanly.
 * - Renders clean neutral placeholders for missing/failed slots without crashing.
 * - Strictly Phase 5: zero filters, stickers, decorative frames, or Phase 6 editing sliders.
 */
export class PhotoCompositionService {
  private readonly registry: PhotoResourceRegistry;

  constructor(registry: PhotoResourceRegistry) {
    this.registry = registry;
  }

  public async compose(params: {
    layoutId: PhotoboothLayoutId;
    shots: readonly ShotSlotState[];
    darkroomStyle?: boolean;
    dualSplit?: DualSplitOrientation;
    boothFrameId?: BoothFrameId | null;
    frameAssetCache?: FrameAssetCache;
    virtualStudio?: VirtualStudioConfig | null;
  }): Promise<CompositionResult> {
    const planSummary = buildCompositionPlan(params.layoutId, params.shots);
    const { layout, plans, populatedSlotCount, missingSlotIndices, includesRemoteFrames } =
      planSummary;

    if (typeof document === 'undefined') {
      throw new Error('PhotoCompositionService.compose requires a browser canvas environment.');
    }

    const activeFrame = getBoothFrame(params.boothFrameId);
    const hasFrame = activeFrame.id !== 'none';

    const canvas = document.createElement('canvas');
    canvas.width = layout.canvasWidth;
    canvas.height = layout.canvasHeight;

    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Unable to acquire 2D canvas context for layout composition.');
      }

      const studioStripTheme = computeStudioStripTheme(params.virtualStudio, Boolean(params.darkroomStyle), {
        backgroundColor: layout.backgroundColor,
        slotBackgroundColor: layout.slotBackgroundColor,
        borderColor: layout.borderColor,
      });
      const frameStripTheme = computeFrameStripTheme(activeFrame.id, Boolean(params.darkroomStyle));
      const stripTheme = frameStripTheme ?? studioStripTheme;
      const bgColor = stripTheme.backgroundColor;
      const slotBg = stripTheme.slotBackgroundColor;
      const borderColor = stripTheme.borderColor;
      const inkColor = stripTheme.inkColor;

      // Studio paper canvas background
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, layout.canvasWidth, layout.canvasHeight);

      // Subtle outer hairline border
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, layout.canvasWidth - 2, layout.canvasHeight - 2);

      const shotMap = new Map<number, ShotSlotState>();
      for (const s of params.shots) {
        shotMap.set(s.shotIndex, s);
      }

      for (const slotPlan of plans) {
        const { dx, dy, dw, dh } = slotPlan;
        const shot = shotMap.get(slotPlan.slotIndex);

        ctx.fillStyle = slotBg;
        ctx.fillRect(dx, dy, dw, dh);

        if (slotPlan.status === 'dual' && shot?.localFrame && shot.remotePreviewFrame) {
          // Compose both participants cleanly inside the shot slot with a crisp 4px seam
          const seam = 4;
          try {
            const [localImg, remoteImg] = await Promise.all([
              loadCapturedFrameImage(shot.localFrame, hasFrame),
              loadCapturedFrameImage(shot.remotePreviewFrame, hasFrame),
            ]);
            const localAspect =
              (localImg.naturalWidth || localImg.width || 16) /
              Math.max(1, localImg.naturalHeight || localImg.height || 9);
            const remoteAspect =
              (remoteImg.naturalWidth || remoteImg.width || 16) /
              Math.max(1, remoteImg.naturalHeight || remoteImg.height || 9);
            const splitDir = resolveDualSlotSplit(
              dw,
              dh,
              localAspect,
              remoteAspect,
              params.dualSplit ?? 'auto'
            );
            if (splitDir === 'stacked') {
              const halfH = Math.floor((dh - seam) / 2);
              drawCoverImage(ctx, localImg, dx, dy, dw, halfH);
              drawCoverImage(ctx, remoteImg, dx, dy + halfH + seam, dw, dh - halfH - seam);
              ctx.fillStyle = bgColor;
              ctx.fillRect(dx, dy + halfH, dw, seam);
            } else {
              const halfW = Math.floor((dw - seam) / 2);
              drawCoverImage(ctx, localImg, dx, dy, halfW, dh);
              drawCoverImage(ctx, remoteImg, dx + halfW + seam, dy, dw - halfW - seam, dh);
              ctx.fillStyle = bgColor;
              ctx.fillRect(dx + halfW, dy, seam, dh);
            }
            if (hasFrame) {
              await renderBoothFrameOnCanvas(
                ctx,
                activeFrame.id,
                dx,
                dy,
                dw,
                dh,
                params.frameAssetCache
              );
            }
          } catch {
            this.drawMissingSlot(ctx, dx, dy, dw, dh, slotPlan.slotIndex, 'Frame decode failed', inkColor);
          }
        } else if (slotPlan.status === 'local_only' && shot?.localFrame) {
          try {
            const img = await loadCapturedFrameImage(shot.localFrame, hasFrame);
            drawCoverImage(ctx, img, dx, dy, dw, dh);
            if (hasFrame) {
              await renderBoothFrameOnCanvas(
                ctx,
                activeFrame.id,
                dx,
                dy,
                dw,
                dh,
                params.frameAssetCache
              );
            }
          } catch {
            this.drawMissingSlot(ctx, dx, dy, dw, dh, slotPlan.slotIndex, 'Frame decode failed', inkColor);
          }
        } else if (slotPlan.status === 'remote_only' && shot?.remotePreviewFrame) {
          try {
            const img = await loadCapturedFrameImage(shot.remotePreviewFrame, hasFrame);
            drawCoverImage(ctx, img, dx, dy, dw, dh);
            if (hasFrame) {
              await renderBoothFrameOnCanvas(
                ctx,
                activeFrame.id,
                dx,
                dy,
                dw,
                dh,
                params.frameAssetCache
              );
            }
          } catch {
            this.drawMissingSlot(ctx, dx, dy, dw, dh, slotPlan.slotIndex, 'Frame decode failed', inkColor);
          }
        } else {
          this.drawMissingSlot(
            ctx,
            dx,
            dy,
            dw,
            dh,
            slotPlan.slotIndex,
            shot?.error ? 'Shot failed — retake available' : 'Shot pending',
            inkColor
          );
        }

        // Crisp hairline around slot
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(dx, dy, dw, dh);
      }

      // Clean minimal studio mark at bottom margin
      ctx.fillStyle = inkColor;
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `${layout.footerLabel}${stripTheme.footerSuffix}`,
        layout.canvasWidth / 2,
        layout.canvasHeight - 36
      );

      const { blob, mimeType } = await new Promise<{ blob: Blob; mimeType: string }>(
        (resolve, reject) => {
          canvas.toBlob(
            (b) => {
              if (b && b.size > 0) {
                resolve({ blob: b, mimeType: b.type || 'image/webp' });
              } else {
                canvas.toBlob(
                  (fallback) => {
                    if (fallback && fallback.size > 0) {
                      resolve({ blob: fallback, mimeType: fallback.type || 'image/png' });
                    } else {
                      reject(new Error('Failed to encode composed photobooth image.'));
                    }
                  },
                  'image/png'
                );
              }
            },
            'image/webp',
            0.92
          );
        }
      );

      const objectUrl = this.registry.register(URL.createObjectURL(blob));
      return {
        layoutId: params.layoutId,
        blob,
        objectUrl,
        mimeType,
        width: layout.canvasWidth,
        height: layout.canvasHeight,
        populatedSlotCount,
        totalSlotCount: layout.shotCount,
        missingSlotIndices,
        includesRemoteFrames,
        boothFrameId: activeFrame.id,
        generatedAtMs: Date.now(),
      };
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  }

  private drawMissingSlot(
    ctx: CanvasRenderingContext2D,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
    slotIndex: number,
    caption: string,
    inkColor: string
  ) {
    ctx.save();
    ctx.fillStyle = inkColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Shot ${slotIndex + 1}`, dx + dw / 2, dy + dh / 2 - 14);
    ctx.font = '400 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(caption, dx + dw / 2, dy + dh / 2 + 16);
    ctx.restore();
  }
}
