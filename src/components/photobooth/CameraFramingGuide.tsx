import { useMemo } from 'react';
import { getPhotoboothLayout } from '../../lib/photobooth/layouts';
import {
  computePreviewCropGuide,
  type DualSplitOrientation,
} from '../../lib/photobooth/composition';
import type { PhotoboothLayoutId } from '../../lib/photobooth/types';

export interface CameraFramingGuideProps {
  layoutId: PhotoboothLayoutId;
  mode: 'dual' | 'solo';
  dualSplit?: DualSplitOrientation;
  /** Aspect ratio of the visible preview container (default 16/9 for aspect-video) */
  previewAspect?: number;
  /** Active slot index during multi-shot sequences (defaults to slot 0) */
  slotIndex?: number | null;
}

/**
 * Non-interactive live studio viewfinder overlay that dims areas outside the
 * active photobooth layout's center crop so subjects stay naturally centered
 * before the shutter fires.
 */
export function CameraFramingGuide({
  layoutId,
  mode,
  dualSplit = 'auto',
  previewAspect = 16 / 9,
  slotIndex = 0,
}: CameraFramingGuideProps) {
  const guide = useMemo(() => {
    const layout = getPhotoboothLayout(layoutId);
    const idx =
      typeof slotIndex === 'number' && slotIndex >= 0 && slotIndex < layout.slots.length
        ? slotIndex
        : 0;
    const slotSpec = layout.slots[idx] ?? layout.slots[0];
    const slotW = slotSpec.w * layout.canvasWidth;
    const slotH = slotSpec.h * layout.canvasHeight;
    return computePreviewCropGuide({
      previewAspect,
      slotWidth: slotW,
      slotHeight: slotH,
      mode,
      dualSplit,
    });
  }, [layoutId, mode, dualSplit, previewAspect, slotIndex]);

  const rightPct = Math.max(0, 100 - guide.leftPct - guide.widthPct);
  const bottomPct = Math.max(0, 100 - guide.topPct - guide.heightPct);
  const hasVisibleCrop = guide.widthPct < 98.5 || guide.heightPct < 98.5;

  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 z-15 pointer-events-none select-none overflow-hidden"
    >
      {/* Dimmed outer crop masks showing exact regions trimmed by the layout slot */}
      {guide.topPct > 0.5 ? (
        <div
          className="absolute inset-x-0 top-0 bg-black/45 transition-all duration-200"
          style={{ height: `${guide.topPct}%` }}
        />
      ) : null}
      {bottomPct > 0.5 ? (
        <div
          className="absolute inset-x-0 bottom-0 bg-black/45 transition-all duration-200"
          style={{ height: `${bottomPct}%` }}
        />
      ) : null}
      {guide.leftPct > 0.5 ? (
        <div
          className="absolute left-0 bg-black/45 transition-all duration-200"
          style={{
            top: `${guide.topPct}%`,
            height: `${guide.heightPct}%`,
            width: `${guide.leftPct}%`,
          }}
        />
      ) : null}
      {rightPct > 0.5 ? (
        <div
          className="absolute right-0 bg-black/45 transition-all duration-200"
          style={{
            top: `${guide.topPct}%`,
            height: `${guide.heightPct}%`,
            width: `${rightPct}%`,
          }}
        />
      ) : null}

      {/* Crisp center safe-frame rectangle + studio corner brackets */}
      <div
        className="absolute border border-white/60 transition-all duration-200"
        style={{
          left: `${guide.leftPct}%`,
          top: `${guide.topPct}%`,
          width: `${guide.widthPct}%`,
          height: `${guide.heightPct}%`,
        }}
      >
        <span className="absolute -top-px -left-px w-4 h-4 border-t-2 border-l-2 border-white" />
        <span className="absolute -top-px -right-px w-4 h-4 border-t-2 border-r-2 border-white" />
        <span className="absolute -bottom-px -left-px w-4 h-4 border-b-2 border-l-2 border-white" />
        <span className="absolute -bottom-px -right-px w-4 h-4 border-b-2 border-r-2 border-white" />

        {/* Subtle center alignment mark */}
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full border border-white/75 bg-white/25" />

        {hasVisibleCrop ? (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-black/65 text-[10px] font-mono text-white/95 whitespace-nowrap">
            Keep centered in frame
          </div>
        ) : null}
      </div>
    </div>
  );
}
