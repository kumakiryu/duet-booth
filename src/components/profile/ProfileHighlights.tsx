import { Plus } from 'lucide-react';
import type { ProfileThemeDefinition } from '../../lib/profile-customization';
import { shouldShowHighlightsRow } from '../../lib/profile-layout-engine';
import { formatHighlightLabel, type ProfileGridPhoto } from '../../lib/profile-view';
import { AuthenticatedMediaImage } from '../gallery/AuthenticatedMediaImage';

export interface ProfileHighlightsProps {
  highlights: readonly ProfileGridPhoto[];
  theme: ProfileThemeDefinition;
  isMobilePreview?: boolean;
  onOpenPhoto?: (photoId: string) => void;
  onAddHighlight?: () => void;
}

/**
 * Shared Instagram-style circular Highlights strip.
 * Hides automatically when empty (except when `onAddHighlight` is provided on the
 * owner's live profile so they can create their first highlight).
 */
export function ProfileHighlights({
  highlights,
  theme,
  isMobilePreview = false,
  onOpenPhoto,
  onAddHighlight,
}: ProfileHighlightsProps) {
  const visible = shouldShowHighlightsRow({
    highlightsCount: highlights.length,
    canAddHighlight: Boolean(onAddHighlight),
  });

  if (!visible) return null;

  return (
    <section
      aria-label="Photo highlights"
      data-profile-highlights="true"
      className={isMobilePreview ? 'px-4' : 'px-5 sm:px-8'}
    >
      <div className="flex items-start gap-4 overflow-x-auto pb-1 -mx-1 px-1">
        {highlights.map((item) => (
          <button
            key={`hl-${item.photoId}`}
            type="button"
            disabled={!onOpenPhoto}
            onClick={() => onOpenPhoto?.(item.photoId)}
            aria-label={`Open highlight ${formatHighlightLabel(item.title)}`}
            className={[
              'group shrink-0 flex flex-col items-center gap-1.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt rounded-xl',
              isMobilePreview ? 'w-[70px]' : 'w-[74px] sm:w-[82px]',
              onOpenPhoto ? 'cursor-pointer' : 'cursor-default',
            ].join(' ')}
          >
            <div
              style={{
                backgroundColor: theme.subtleBg,
                borderColor: theme.accent,
              }}
              className={[
                'rounded-full p-[2.5px] border-2 transition-transform duration-150 group-hover:scale-[1.03] overflow-hidden',
                isMobilePreview ? 'w-[62px] h-[62px]' : 'w-[66px] h-[66px] sm:w-[74px] sm:h-[74px]',
              ].join(' ')}
            >
              <AuthenticatedMediaImage
                assetId={item.assetId}
                alt={item.title || 'Highlight'}
                priority
                className="w-full h-full rounded-full object-cover transition-transform duration-200 group-hover:scale-105"
                containerClassName="w-full h-full rounded-full"
              />
            </div>
            <span
              className="text-[11px] font-medium truncate w-full"
              style={{ color: theme.inkSecondary }}
            >
              {formatHighlightLabel(item.title)}
            </span>
          </button>
        ))}

        {onAddHighlight ? (
          <button
            type="button"
            onClick={onAddHighlight}
            aria-label="Add photo highlight"
            className={[
              'group shrink-0 flex flex-col items-center gap-1.5 text-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt rounded-xl',
              isMobilePreview ? 'w-[70px]' : 'w-[74px] sm:w-[82px]',
            ].join(' ')}
          >
            <div
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.border,
                color: theme.muted,
              }}
              className={[
                'rounded-full border border-dashed flex items-center justify-center transition-colors group-hover:opacity-90',
                isMobilePreview ? 'w-[62px] h-[62px]' : 'w-[66px] h-[66px] sm:w-[74px] sm:h-[74px]',
              ].join(' ')}
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-[11px] font-medium" style={{ color: theme.muted }}>
              New
            </span>
          </button>
        ) : null}
      </div>
    </section>
  );
}
