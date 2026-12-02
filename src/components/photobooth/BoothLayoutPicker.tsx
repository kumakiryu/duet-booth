import { useEffect, useState } from 'react';
import { LayoutGrid, X } from 'lucide-react';
import { PHOTOBOOTH_LAYOUTS, getPhotoboothLayout } from '../../lib/photobooth/layouts';
import type { PhotoboothLayoutId } from '../../lib/photobooth/types';
import { LayoutPreviewGraphic } from './LayoutPreviewGraphic';

interface BoothLayoutPickerProps {
  selectedLayoutId: PhotoboothLayoutId;
  onSelectLayout: (layoutId: PhotoboothLayoutId) => void;
  disabled?: boolean;
  /** 'strip' = single-row horizontal carousel + optional mobile sheet; 'grid' = compact thumbnail grid */
  variant?: 'strip' | 'grid';
  columnsClassName?: string;
}

const SHORT_LAYOUT_NAMES: Record<PhotoboothLayoutId, string> = {
  single_portrait: '1 Portrait',
  classic_vertical_strip: '2 Strip',
  two_photo_horizontal: '2 Side',
  three_photo_vertical: '3 Strip',
  three_photo_horizontal: '3 Cinema',
  four_photo_grid: '2×2 Grid',
  four_photo_vertical_strip: '4 Strip',
  four_photo_wide_strip: '4 Wide',
  asymmetric_editorial: '3 Editorial',
  two_column_collage: '4 Collage',
  five_photo_bento: '5 Bento',
  six_photo_grid: '2×3 Grid',
  premium_six_story: '6 Story',
  nine_photo_contact_sheet: '3×3 Sheet',
};

export function getShortLayoutName(layoutId: PhotoboothLayoutId): string {
  return SHORT_LAYOUT_NAMES[layoutId] ?? getPhotoboothLayout(layoutId).name;
}

/**
 * Compact visual layout picker for all 14 photobooth layouts.
 * Zero long descriptions: miniature frame geometry + crisp short name + selected ring.
 */
export function BoothLayoutPicker({
  selectedLayoutId,
  onSelectLayout,
  disabled = false,
  variant = 'strip',
  columnsClassName = 'grid-cols-2 sm:grid-cols-4',
}: BoothLayoutPickerProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen]);

  if (variant === 'grid') {
    return (
      <div
        role="group"
        aria-label="Photo layouts"
        data-testid="booth-layout-picker"
        className={`grid ${columnsClassName} gap-2`}
      >
        {PHOTOBOOTH_LAYOUTS.map((layout) => {
          const selected = layout.id === selectedLayoutId;
          return (
            <button
              key={layout.id}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              data-testid={`booth-layout-${layout.id}`}
              onClick={() => onSelectLayout(layout.id)}
              className={[
                'rounded-xl border px-2 py-2 transition-colors duration-150 flex flex-col items-center justify-between gap-1.5 focus-visible:outline-none',
                selected
                  ? 'bg-subtle border-shutter ring-1 ring-shutter/35'
                  : 'bg-surface border-hairline hover:border-hairline-strong',
                disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
              ].join(' ')}
            >
              <LayoutPreviewGraphic layout={layout} selected={selected} className="h-9 w-auto" />
              <span
                className={[
                  'text-[11px] leading-tight text-center truncate w-full',
                  selected ? 'font-semibold text-shutter' : 'font-medium text-ink',
                ].join(' ')}
              >
                {getShortLayoutName(layout.id)}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 min-w-0" data-testid="booth-layout-picker">
      <div
        role="group"
        aria-label="Photo layouts"
        className="flex-1 flex items-center gap-1.5 overflow-x-auto py-0.5 px-0.5 snap-x"
      >
        {PHOTOBOOTH_LAYOUTS.map((layout) => {
          const selected = layout.id === selectedLayoutId;
          return (
            <button
              key={layout.id}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              data-testid={`booth-layout-${layout.id}`}
              onClick={() => onSelectLayout(layout.id)}
              className={[
                'shrink-0 snap-start inline-flex items-center gap-1.5 min-h-[40px] px-2.5 py-1.5 rounded-xl border transition-colors duration-150 focus-visible:outline-none',
                selected
                  ? 'bg-subtle border-shutter ring-1 ring-shutter/35 text-ink'
                  : 'bg-surface border-hairline hover:border-hairline-strong text-muted hover:text-ink',
                disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
              ].join(' ')}
            >
              <LayoutPreviewGraphic layout={layout} selected={selected} className="h-6 w-auto shrink-0" />
              <span
                className={[
                  'text-xs whitespace-nowrap',
                  selected ? 'font-semibold text-shutter' : 'font-medium',
                ].join(' ')}
              >
                {getShortLayoutName(layout.id)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Compact Sheet Trigger for viewing all 8 layouts at once on mobile */}
      <button
        type="button"
        disabled={disabled}
        aria-label="All layouts"
        title="All layouts"
        data-testid="booth-layout-sheet-trigger"
        onClick={() => setSheetOpen(true)}
        className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-muted hover:text-ink hover:border-hairline-strong transition-colors cursor-pointer"
      >
        <LayoutGrid className="w-4 h-4" aria-hidden="true" />
      </button>

      {sheetOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSheetOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Choose a layout"
            className="w-full sm:max-w-lg max-h-[82dvh] overflow-y-auto bg-surface border-t sm:border border-hairline rounded-t-3xl sm:rounded-2xl p-4 pb-6 space-y-3 shadow-overlay"
          >
            <div className="w-10 h-1 rounded-full bg-hairline-strong mx-auto sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-ink">
                Choose a layout ({PHOTOBOOTH_LAYOUTS.length})
              </h2>
              <button
                type="button"
                aria-label="Close layouts"
                onClick={() => setSheetOpen(false)}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PHOTOBOOTH_LAYOUTS.map((layout) => {
                const selected = layout.id === selectedLayoutId;
                return (
                  <button
                    key={layout.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      onSelectLayout(layout.id);
                      setSheetOpen(false);
                    }}
                    className={[
                      'rounded-xl border p-2.5 flex flex-col items-center justify-between gap-2 transition-colors cursor-pointer',
                      selected
                        ? 'bg-subtle border-shutter ring-1 ring-shutter/35'
                        : 'bg-canvas border-hairline hover:border-hairline-strong',
                    ].join(' ')}
                  >
                    <LayoutPreviewGraphic layout={layout} selected={selected} className="h-11 w-auto" />
                    <div className="text-center">
                      <p className="text-xs font-semibold text-ink leading-tight">
                        {getShortLayoutName(layout.id)}
                      </p>
                      <p className="text-[11px] text-muted">{layout.aspectRatioLabel}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
