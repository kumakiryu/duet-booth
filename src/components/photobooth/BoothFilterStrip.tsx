import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import {
  BOOTH_FILTERS,
  buildBoothFilterCss,
  clampBoothFilterIntensity,
  getBoothFilter,
  type BoothFilterId,
} from '../../lib/photobooth/booth-filters';

interface BoothFilterStripProps {
  selectedFilterId: BoothFilterId;
  intensity: number;
  onSelectFilter: (id: BoothFilterId) => void;
  onIntensityChange?: (intensity: number) => void;
  compact?: boolean;
  disabled?: boolean;
}

/**
 * Clean, horizontally browsable 8-filter carousel for the filter-first Photobooth.
 * Shows a small visual tone preview, short filter name, clear selected ring, and an
 * optional unobtrusive intensity slider when a non-Original filter is active.
 */
export function BoothFilterStrip({
  selectedFilterId,
  intensity,
  onSelectFilter,
  onIntensityChange,
  compact = false,
  disabled = false,
}: BoothFilterStripProps) {
  const [showIntensity, setShowIntensity] = useState(false);
  const activeFilter = getBoothFilter(selectedFilterId);
  const canAdjustIntensity = Boolean(onIntensityChange) && selectedFilterId !== 'original';

  return (
    <div className="space-y-2 min-w-0" data-testid="booth-filter-strip">
      {/* Optional, non-required intensity slider (revealed only when user taps Tune) */}
      {canAdjustIntensity && showIntensity ? (
        <div
          className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-subtle border border-hairline"
          data-testid="booth-filter-intensity-bar"
        >
          <span className="text-[11px] font-medium text-muted whitespace-nowrap">
            {activeFilter.shortName}
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={clampBoothFilterIntensity(intensity)}
            disabled={disabled}
            aria-label={`${activeFilter.name} filter strength`}
            onChange={(e) => onIntensityChange?.(clampBoothFilterIntensity(Number(e.target.value)))}
            className="flex-1 h-1.5 accent-shutter cursor-pointer"
          />
          <span className="text-[11px] font-mono tabular-nums text-ink w-8 text-right">
            {clampBoothFilterIntensity(intensity)}%
          </span>
        </div>
      ) : null}

      <div className="flex items-center gap-1.5 min-w-0">
        <div
          role="group"
          aria-label="Photo filters"
          className="flex-1 flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 px-0.5 snap-x"
        >
          {BOOTH_FILTERS.map((preset) => {
            const selected = preset.id === selectedFilterId;
            const previewCss = buildBoothFilterCss(preset.id, 90);
            return (
              <button
                key={preset.id}
                type="button"
                disabled={disabled}
                aria-pressed={selected}
                aria-label={`${preset.name} filter`}
                data-testid={`booth-filter-${preset.id}`}
                onClick={() => {
                  onSelectFilter(preset.id);
                  if (preset.id === 'original') {
                    setShowIntensity(false);
                  }
                }}
                className={[
                  'group shrink-0 snap-start flex flex-col items-center gap-1 rounded-xl p-1 transition-all duration-150 focus-visible:outline-none',
                  compact ? 'min-w-[56px]' : 'min-w-[64px]',
                  selected
                    ? 'bg-subtle/90 text-ink'
                    : 'text-muted hover:text-ink hover:bg-subtle/40',
                  disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
                ].join(' ')}
              >
                {/* Miniature photographic swatch preview */}
                <span
                  aria-hidden="true"
                  className={[
                    'relative block overflow-hidden rounded-lg border transition-all duration-150',
                    compact ? 'w-11 h-11' : 'w-12 h-12',
                    selected
                      ? 'border-shutter ring-2 ring-shutter/40 scale-[1.03]'
                      : 'border-hairline group-hover:border-hairline-strong',
                  ].join(' ')}
                  style={{ background: preset.swatchGradient }}
                >
                  {/* Tiny portrait silhouette + light orb rendered through the exact CSS filter */}
                  <span
                    className="absolute inset-0 block"
                    style={{
                      filter: previewCss === 'none' ? undefined : previewCss,
                      background:
                        'radial-gradient(circle at 32% 28%, rgba(255,248,238,0.85) 0%, rgba(255,248,238,0) 52%), linear-gradient(150deg, #E8C7AC 0%, #B8795B 58%, #415572 100%)',
                    }}
                  >
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-6 h-3.5 rounded-t-full bg-black/35" />
                    <span className="absolute bottom-3 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-black/30" />
                  </span>
                </span>
                <span
                  className={[
                    'text-[11px] leading-tight whitespace-nowrap',
                    selected ? 'font-semibold text-shutter' : 'font-medium text-muted group-hover:text-ink',
                  ].join(' ')}
                >
                  {preset.shortName}
                </span>
              </button>
            );
          })}
        </div>

        {canAdjustIntensity ? (
          <button
            type="button"
            disabled={disabled}
            aria-pressed={showIntensity}
            aria-label="Adjust filter strength"
            title="Adjust filter strength"
            data-testid="booth-filter-tune-btn"
            onClick={() => setShowIntensity((v) => !v)}
            className={[
              'shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl border transition-colors cursor-pointer self-start mt-1',
              showIntensity
                ? 'bg-shutter text-shutter-ink border-shutter'
                : 'bg-surface text-muted hover:text-ink border-hairline hover:border-hairline-strong',
            ].join(' ')}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
