import type { ReactNode } from 'react';
import { Camera, Heart } from 'lucide-react';
import type { ProfileLayoutId, ProfileThemeDefinition } from '../../lib/profile-customization';
import { getProfileCardRadiusClass } from '../../lib/profile-layout-engine';
import type { ProfileGridPhoto } from '../../lib/profile-view';
import { AuthenticatedMediaImage } from '../gallery/AuthenticatedMediaImage';

export interface ProfilePhotoGridProps {
  photos: readonly ProfileGridPhoto[];
  loading?: boolean;
  isOwnProfile: boolean;
  activeTab: 'strips' | 'favorites' | 'shared';
  displayName: string;
  theme: ProfileThemeDefinition;
  layoutId: ProfileLayoutId;
  isMobilePreview?: boolean;
  onOpenPhoto?: (photoId: string) => void;
  emptyAction?: ReactNode;
}

/**
 * Shared photo-first 3-column Instagram grid using private authenticated media loading.
 * Preserves aspect ratio, loading skeletons, private media authorization, and theme styling.
 */
export function ProfilePhotoGrid({
  photos,
  loading = false,
  isOwnProfile,
  activeTab,
  displayName,
  theme,
  layoutId,
  isMobilePreview = false,
  onOpenPhoto,
  emptyAction,
}: ProfilePhotoGridProps) {
  const cardRadiusClass = getProfileCardRadiusClass(theme);
  const gridGapClass = isMobilePreview ? 'gap-1.5' : 'gap-1.5 sm:gap-3';
  const tileRadiusClass =
    layoutId === 'editorial'
      ? 'rounded-md'
      : isMobilePreview
        ? 'rounded-lg'
        : 'rounded-lg sm:rounded-xl';

  if (loading) {
    return (
      <div
        data-profile-photo-grid="loading"
        className={`grid grid-cols-3 ${gridGapClass}`}
      >
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            style={{ backgroundColor: theme.subtleBg }}
            className={`aspect-square ${tileRadiusClass} animate-pulse`}
          />
        ))}
      </div>
    );
  }

  if (photos.length === 0) {
    const isFavorites = isOwnProfile && activeTab === 'favorites';
    const title = isOwnProfile
      ? isFavorites
        ? 'No favorite strips yet'
        : 'Your private photobooth grid is ready'
      : 'No shared strips together yet';
    const description = isOwnProfile
      ? isFavorites
        ? 'Tap any saved photo strip and mark it as a favorite to pin it here.'
        : 'Every strip you save in Solo Booth or Dual Sessions appears here privately—only visible to you unless you share it.'
      : `DuetBooth galleries stay private by default. Once you and ${displayName} capture and share strips together, they will appear right here.`;

    return (
      <div
        data-profile-photo-grid="empty"
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.border,
        }}
        className={`border ${cardRadiusClass} p-6 sm:p-8 flex flex-col items-start gap-3`}
      >
        <div
          style={{
            backgroundColor: theme.subtleBg,
            color: theme.accent,
            borderColor: theme.border,
          }}
          className="w-10 h-10 rounded-xl border flex items-center justify-center"
        >
          {isFavorites ? (
            <Heart className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Camera className="w-5 h-5" aria-hidden="true" />
          )}
        </div>
        <div className="space-y-1 max-w-md">
          <h3
            className="font-display text-base font-semibold tracking-tight"
            style={{ color: theme.ink }}
          >
            {title}
          </h3>
          <p className="text-sm leading-relaxed" style={{ color: theme.muted }}>
            {description}
          </p>
        </div>
        {emptyAction ? <div className="pt-1">{emptyAction}</div> : null}
      </div>
    );
  }

  return (
    <div
      data-profile-photo-grid="ready"
      className={`grid grid-cols-3 ${gridGapClass}`}
    >
      {photos.map((item, idx) => (
        <button
          key={item.photoId}
          type="button"
          disabled={!onOpenPhoto}
          onClick={() => onOpenPhoto?.(item.photoId)}
          aria-label={`Open ${item.title || 'photo strip'}`}
          style={{
            backgroundColor: theme.subtleBg,
            borderColor: theme.border,
          }}
          className={[
            `group relative aspect-square ${tileRadiusClass} overflow-hidden border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt`,
            onOpenPhoto ? 'cursor-pointer' : 'cursor-default',
          ].join(' ')}
        >
          <AuthenticatedMediaImage
            assetId={item.assetId}
            alt={item.title || 'DuetBooth strip'}
            priority={idx < 6}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            containerClassName="w-full h-full"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-2 sm:p-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-end justify-between gap-2 text-white">
            <span className="text-xs font-medium truncate">
              {item.title || (item.captureMode === 'dual' ? 'Dual Strip' : 'Solo Strip')}
            </span>
            {item.isFavorite ? (
              <Heart
                className="w-3.5 h-3.5 shrink-0 fill-current text-shutter"
                aria-hidden="true"
              />
            ) : null}
          </div>
        </button>
      ))}
    </div>
  );
}
