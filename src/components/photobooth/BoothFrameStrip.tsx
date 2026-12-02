import { useEffect, useState } from 'react';
import { Frame, X } from 'lucide-react';
import {
  BOOTH_FRAMES,
  type BoothFrameDefinition,
  type BoothFrameId,
} from '../../lib/photobooth/booth-frames';

interface BoothFrameStripProps {
  selectedFrameId: BoothFrameId;
  onSelectFrame: (id: BoothFrameId) => void;
  compact?: boolean;
  disabled?: boolean;
}

/**
 * Miniature SVG frame thumbnail accurately previewing each frame's transparent center,
 * outer decorative border palette, and original corner ornament.
 */
function FrameThumbnailGraphic({
  frame,
  sizeClass,
  selected,
}: {
  frame: BoothFrameDefinition;
  sizeClass: string;
  selected: boolean;
}) {
  const { palette } = frame;

  return (
    <span
      aria-hidden="true"
      className={[
        'relative block overflow-hidden rounded-lg border transition-all duration-150',
        sizeClass,
        selected
          ? 'border-shutter ring-2 ring-shutter/40 scale-[1.03]'
          : 'border-hairline group-hover:border-hairline-strong',
      ].join(' ')}
    >
      {/* Neutral miniature portrait background representing the live camera photo */}
      <span
        className="absolute inset-0 block"
        style={{
          background:
            'radial-gradient(circle at 35% 30%, rgba(255,248,238,0.85) 0%, rgba(255,248,238,0) 54%), linear-gradient(150deg, #E8C7AC 0%, #B8795B 58%, #415572 100%)',
        }}
      >
        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-5 h-3 rounded-t-full bg-black/30" />
        <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-black/25" />
      </span>

      {/* Frame overlay preview */}
      {frame.id === 'none' ? (
        <svg viewBox="0 0 48 48" className="absolute inset-0 w-full h-full">
          <circle
            cx="24"
            cy="24"
            r="11"
            fill="rgba(0,0,0,0.34)"
            stroke="rgba(255,255,255,0.88)"
            strokeWidth="1.8"
          />
          <line
            x1="16.5"
            y1="31.5"
            x2="31.5"
            y2="16.5"
            stroke="rgba(255,255,255,0.92)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      ) : frame.licensingStatus === 'licensed' && frame.licensedAssetUrl ? (
        <img
          src={frame.licensedAssetUrl}
          alt=""
          loading="lazy"
          draggable={false}
          className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
        />
      ) : (
        <svg viewBox="0 0 48 48" className="absolute inset-0 w-full h-full">
          {/* Outer frame band with transparent rounded center window */}
          <path
            d="M0 0 H48 V48 H0 Z M6 10 Q6 6 10 6 H38 Q42 6 42 10 V38 Q42 42 38 42 H10 Q6 42 6 38 Z"
            fill={palette.outerBorder}
            fillRule="evenodd"
          />
          <rect
            x="6.5"
            y="6.5"
            width="35"
            height="35"
            rx="4"
            fill="none"
            stroke={palette.innerTrim}
            strokeWidth="1.5"
          />

          {/* Theme-specific miniature corner motifs */}
          {frame.id === 'hello_kitty' ? (
            <>
              <ellipse cx="9" cy="9" rx="4.2" ry="2.6" transform="rotate(-24 9 9)" fill={palette.outerBorder} stroke={palette.innerTrim} strokeWidth="0.9" />
              <circle cx="9" cy="9" r="1.5" fill={palette.highlight} />
              <ellipse cx="39" cy="39" rx="4.2" ry="2.6" transform="rotate(-24 39 39)" fill={palette.outerBorder} stroke={palette.innerTrim} strokeWidth="0.9" />
              <circle cx="39" cy="39" r="1.5" fill={palette.highlight} />
              <circle cx="39" cy="9" r="2.2" fill={palette.accent} stroke={palette.innerTrim} strokeWidth="0.8" />
            </>
          ) : null}

          {frame.id === 'my_melody' ? (
            <>
              <circle cx="9.5" cy="9.5" r="3.6" fill={palette.innerTrim} stroke={palette.accent} strokeWidth="1" />
              <circle cx="9.5" cy="9.5" r="1.3" fill={palette.accent} />
              <circle cx="38.5" cy="38.5" r="3.6" fill={palette.innerTrim} stroke={palette.accent} strokeWidth="1" />
              <circle cx="38.5" cy="38.5" r="1.3" fill={palette.accent} />
              <circle cx="38.5" cy="9.5" r="2.1" fill={palette.highlight} />
            </>
          ) : null}

          {frame.id === 'kuromi' ? (
            <>
              <ellipse cx="9.5" cy="9.5" rx="3.8" ry="2.3" transform="rotate(-22 9.5 9.5)" fill={palette.accent} stroke={palette.highlight} strokeWidth="0.8" />
              <path d="M38.5 6 L40 9 L43 10.5 L40 12 L38.5 15 L37 12 L34 10.5 L37 9 Z" fill={palette.innerTrim} />
              <path d="M38.5 33 L40 36 L43 37.5 L40 39 L38.5 42 L37 39 L34 37.5 L37 36 Z" fill={palette.accent} />
            </>
          ) : null}

          {frame.id === 'cinnamoroll' ? (
            <>
              <circle cx="8" cy="10" r="2.6" fill="#FFFFFF" stroke={palette.accent} strokeWidth="0.7" />
              <circle cx="11.5" cy="9" r="3" fill="#FFFFFF" stroke={palette.accent} strokeWidth="0.7" />
              <circle cx="36.5" cy="39" r="2.6" fill="#FFFFFF" stroke={palette.accent} strokeWidth="0.7" />
              <circle cx="40" cy="38" r="3" fill="#FFFFFF" stroke={palette.accent} strokeWidth="0.7" />
              <circle cx="39" cy="9" r="2.2" fill={palette.highlight} />
            </>
          ) : null}

          {frame.id === 'pompompurin' ? (
            <>
              <circle cx="8.5" cy="8.5" r="2.2" fill={palette.highlight} stroke={palette.accent} strokeWidth="0.8" />
              <circle cx="11.5" cy="10.5" r="2.2" fill={palette.highlight} stroke={palette.accent} strokeWidth="0.8" />
              <circle cx="38.5" cy="38.5" r="2.6" fill={palette.accent} stroke={palette.innerTrim} strokeWidth="0.8" />
              <circle cx="39" cy="9.5" r="2.1" fill={palette.innerTrim} stroke={palette.accent} strokeWidth="0.8" />
            </>
          ) : null}

          {frame.id === 'pochacco' ? (
            <>
              <rect x="3" y="3" width="4" height="4" fill={palette.highlight} />
              <rect x="7" y="7" width="4" height="4" fill={palette.highlight} />
              <rect x="37" y="37" width="4" height="4" fill={palette.highlight} />
              <rect x="41" y="41" width="4" height="4" fill={palette.highlight} />
              <circle cx="39" cy="9.5" r="2.4" fill={palette.accent} stroke={palette.innerTrim} strokeWidth="0.8" />
              <circle cx="9.5" cy="39" r="2.4" fill={palette.accent} stroke={palette.innerTrim} strokeWidth="0.8" />
            </>
          ) : null}
        </svg>
      )}
    </span>
  );
}

/**
 * Compact horizontal thumbnail carousel for optional cute photo frames (v1.3.2).
 * Includes Original (No Frame), short labels, clear selected ring, and an optional
 * mobile bottom-sheet trigger for quick browsing without vertical scrolling.
 */
export function BoothFrameStrip({
  selectedFrameId,
  onSelectFrame,
  compact = false,
  disabled = false,
}: BoothFrameStripProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen]);

  return (
    <div className="min-w-0" data-testid="booth-frame-strip">
      <div className="flex items-center gap-1.5 min-w-0">
        <div
          role="group"
          aria-label="Photo frames"
          className="flex-1 flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 px-0.5 snap-x"
        >
          {BOOTH_FRAMES.map((frame) => {
            const selected = frame.id === selectedFrameId;
            return (
              <button
                key={frame.id}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                aria-label={
                  frame.id === 'none'
                    ? 'Original no frame'
                    : `${frame.name} frame (${frame.licensingStatus === 'placeholder' ? 'original placeholder' : 'licensed'})`
                }
                data-testid={`booth-frame-${frame.id}`}
                onClick={() => onSelectFrame(frame.id)}
                className={[
                  'group shrink-0 snap-start flex flex-col items-center gap-1 rounded-xl p-1 transition-all duration-150 focus-visible:outline-none',
                  compact ? 'min-w-[56px]' : 'min-w-[64px]',
                  selected
                    ? 'bg-subtle/90 text-ink'
                    : 'text-muted hover:text-ink hover:bg-subtle/40',
                  disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
                ].join(' ')}
              >
                <FrameThumbnailGraphic
                  frame={frame}
                  sizeClass={compact ? 'w-11 h-11' : 'w-12 h-12'}
                  selected={selected}
                />
                <span
                  className={[
                    'text-[11px] leading-tight whitespace-nowrap',
                    selected ? 'font-semibold text-shutter' : 'font-medium text-muted group-hover:text-ink',
                  ].join(' ')}
                >
                  {frame.shortName}
                </span>
              </button>
            );
          })}
        </div>

        {/* Compact Mobile Bottom-Sheet Trigger */}
        <button
          type="button"
          disabled={disabled}
          aria-label="All frames"
          title="All frames"
          data-testid="booth-frame-sheet-trigger"
          onClick={() => setSheetOpen(true)}
          className="sm:hidden shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-muted hover:text-ink hover:border-hairline-strong transition-colors cursor-pointer self-start mt-1"
        >
          <Frame className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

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
            aria-label="Choose a frame"
            className="w-full sm:max-w-md bg-surface border-t sm:border border-hairline rounded-t-3xl sm:rounded-2xl p-4 pb-6 space-y-3 shadow-overlay"
          >
            <div className="w-10 h-1 rounded-full bg-hairline-strong mx-auto sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">Choose a frame</h2>
                <p className="text-[11px] text-muted">Optional · Sanrio frame collection</p>
              </div>
              <button
                type="button"
                aria-label="Close frames"
                onClick={() => setSheetOpen(false)}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-muted hover:text-ink hover:bg-subtle cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {BOOTH_FRAMES.map((frame) => {
                const selected = frame.id === selectedFrameId;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      onSelectFrame(frame.id);
                      setSheetOpen(false);
                    }}
                    className={[
                      'rounded-xl border p-2.5 flex flex-col items-center gap-1.5 transition-colors cursor-pointer',
                      selected
                        ? 'bg-subtle border-shutter ring-1 ring-shutter/35'
                        : 'bg-canvas border-hairline hover:border-hairline-strong',
                    ].join(' ')}
                  >
                    <FrameThumbnailGraphic frame={frame} sizeClass="w-12 h-12" selected={selected} />
                    <span
                      className={[
                        'text-xs leading-tight whitespace-nowrap',
                        selected ? 'font-semibold text-shutter' : 'font-medium text-ink',
                      ].join(' ')}
                    >
                      {frame.shortName}
                    </span>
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
