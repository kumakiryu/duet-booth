import { Camera, FolderHeart, Image as ImageIcon, Pin } from 'lucide-react';
import type {
  ProfileLayoutId,
  ProfileThemeDefinition,
  ResolvedProfileCustomization,
} from '../../lib/profile-customization';
import {
  getProfileCardRadiusClass,
  getWidgetAppearanceStyle,
  resolveFeaturedShelfSections,
} from '../../lib/profile-layout-engine';
import { AuthenticatedMediaImage } from '../gallery/AuthenticatedMediaImage';

export interface ProfileFeaturedShelfProps {
  customization: ResolvedProfileCustomization;
  theme: ProfileThemeDefinition;
  layoutId: ProfileLayoutId;
  isMobilePreview?: boolean;
  onOpenPhoto?: (photoId: string) => void;
  onOpenAlbum?: (albumName: string) => void;
}

/**
 * Optional Featured Shelf rendered between Highlights and Profile Tabs.
 * Strictly renders ONLY when configured, non-empty featured content exists.
 * Adapts layout presentation across Classic, Editorial, Scrapbook, Gallery, and Creator.
 */
export function ProfileFeaturedShelf({
  customization,
  theme,
  layoutId,
  isMobilePreview = false,
  onOpenPhoto,
  onOpenAlbum,
}: ProfileFeaturedShelfProps) {
  const sections = resolveFeaturedShelfSections(customization, layoutId);
  if (sections.length === 0) return null;

  const cardRadiusClass = getProfileCardRadiusClass(theme);
  const isEditorial = layoutId === 'editorial';
  const isScrapbook = layoutId === 'scrapbook';
  const isGallery = layoutId === 'gallery';

  return (
    <div
      data-profile-featured-shelf="true"
      className={isMobilePreview ? 'px-4 space-y-4' : 'px-5 sm:px-8 space-y-4'}
    >
      {sections.map(({ widget, kind }) => {
        const surfaceStyle = getWidgetAppearanceStyle(theme, widget.appearance);
        const maxItems = widget.config.maxItems ?? 6;

        if (kind === 'custom_text') {
          const title = widget.config.title?.trim() || 'Studio Note';
          const body = widget.config.body?.trim() || '';
          if (!body) return null;
          return (
            <section
              key={widget.id}
              style={surfaceStyle}
              className={`border ${cardRadiusClass} px-4 py-3.5 space-y-1`}
            >
              <div className="flex items-center gap-1.5">
                <Pin className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accent }} aria-hidden="true" />
                <h2
                  className="font-display text-xs font-semibold tracking-tight uppercase"
                  style={{ color: theme.ink }}
                >
                  {title}
                </h2>
              </div>
              <p
                className="text-sm leading-relaxed whitespace-pre-line break-words"
                style={{ color: theme.inkSecondary }}
              >
                {body}
              </p>
            </section>
          );
        }

        if (kind === 'featured_photos') {
          const items = customization.featuredPhotos.slice(0, maxItems);
          if (items.length === 0) return null;

          return (
            <section
              key={widget.id}
              style={surfaceStyle}
              className={`border ${cardRadiusClass} p-4 space-y-3`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Camera className="w-4 h-4" style={{ color: theme.accent }} aria-hidden="true" />
                  <h2
                    className="font-display text-sm font-semibold tracking-tight"
                    style={{ color: theme.ink }}
                  >
                    {isEditorial ? 'Featured Showcase' : 'Featured Strips'}
                  </h2>
                </div>
                <span className="font-mono text-xs" style={{ color: theme.muted }}>
                  {items.length} {items.length === 1 ? 'strip' : 'strips'}
                </span>
              </div>

              <div
                className={
                  isMobilePreview
                    ? 'grid grid-cols-2 gap-2.5'
                    : isEditorial
                      ? 'grid grid-cols-2 sm:grid-cols-3 gap-3'
                      : 'grid grid-cols-2 sm:grid-cols-3 gap-3'
                }
              >
                {items.map((item, idx) => {
                  const tiltClass =
                    isScrapbook && !isMobilePreview
                      ? idx % 2 === 0
                        ? '-rotate-1 hover:rotate-0'
                        : 'rotate-1 hover:rotate-0'
                      : '';
                  const isEditorialLead = isEditorial && idx === 0 && !isMobilePreview && items.length > 1;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!onOpenPhoto}
                      onClick={() => onOpenPhoto?.(item.photoId)}
                      style={{
                        backgroundColor: isScrapbook ? '#FFFFFF' : theme.subtleBg,
                        borderColor: theme.border,
                      }}
                      className={[
                        'group text-left border overflow-hidden transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt',
                        onOpenPhoto ? 'cursor-pointer hover:-translate-y-0.5' : 'cursor-default',
                        isScrapbook ? 'p-2 pb-3 rounded-lg shadow-sm' : 'rounded-xl',
                        tiltClass,
                        isEditorialLead ? 'sm:col-span-2 sm:row-span-2' : '',
                      ].join(' ')}
                    >
                      <div
                        className={
                          isEditorialLead
                            ? 'aspect-[4/3] w-full overflow-hidden rounded-lg'
                            : 'aspect-square w-full overflow-hidden rounded-lg'
                        }
                      >
                        <AuthenticatedMediaImage
                          assetId={item.thumbnailAssetId || item.primaryAssetId}
                          alt={item.title || 'Featured photobooth strip'}
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                          containerClassName="w-full h-full"
                        />
                      </div>
                      {item.title ? (
                        <p
                          className="mt-2 px-1 text-xs font-medium truncate"
                          style={{ color: isScrapbook ? '#1C1917' : theme.ink }}
                        >
                          {item.title}
                        </p>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        }

        if (kind === 'featured_albums') {
          const albums = customization.featuredAlbums.slice(0, maxItems);
          if (albums.length === 0) return null;

          return (
            <section
              key={widget.id}
              style={surfaceStyle}
              className={`border ${cardRadiusClass} p-4 space-y-3`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FolderHeart
                    className="w-4 h-4"
                    style={{ color: theme.accent }}
                    aria-hidden="true"
                  />
                  <h2
                    className="font-display text-sm font-semibold tracking-tight"
                    style={{ color: theme.ink }}
                  >
                    {isGallery ? 'Curated Albums' : 'Featured Albums'}
                  </h2>
                </div>
                <span className="font-mono text-xs" style={{ color: theme.muted }}>
                  {albums.length}
                </span>
              </div>

              <div
                className={
                  isGallery && !isMobilePreview
                    ? 'grid grid-cols-2 sm:grid-cols-3 gap-3'
                    : isMobilePreview
                      ? 'grid grid-cols-1 gap-2.5'
                      : 'grid grid-cols-1 sm:grid-cols-2 gap-3'
                }
              >
                {albums.map((album) =>
                  isGallery && !isMobilePreview ? (
                    <button
                      key={album.id}
                      type="button"
                      disabled={!onOpenAlbum}
                      onClick={() => onOpenAlbum?.(album.albumName)}
                      style={{ backgroundColor: theme.subtleBg, borderColor: theme.border }}
                      className={[
                        'group rounded-xl border overflow-hidden text-left transition-transform duration-150',
                        onOpenAlbum ? 'cursor-pointer hover:-translate-y-0.5' : 'cursor-default',
                      ].join(' ')}
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-canvas">
                        {album.coverAssetId ? (
                          <AuthenticatedMediaImage
                            assetId={album.coverAssetId}
                            alt={album.albumName}
                            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                            containerClassName="w-full h-full"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ImageIcon
                              className="w-5 h-5"
                              style={{ color: theme.muted }}
                              aria-hidden="true"
                            />
                          </div>
                        )}
                      </div>
                      <div className="p-2.5">
                        <p
                          className="font-display text-xs font-semibold truncate"
                          style={{ color: theme.ink }}
                        >
                          {album.albumName}
                        </p>
                        <p className="text-[11px] font-mono mt-0.5" style={{ color: theme.muted }}>
                          {album.photoCount} {album.photoCount === 1 ? 'strip' : 'strips'}
                        </p>
                      </div>
                    </button>
                  ) : (
                    <button
                      key={album.id}
                      type="button"
                      disabled={!onOpenAlbum}
                      onClick={() => onOpenAlbum?.(album.albumName)}
                      style={{ backgroundColor: theme.subtleBg, borderColor: theme.border }}
                      className={[
                        'group flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors',
                        onOpenAlbum ? 'cursor-pointer' : 'cursor-default',
                      ].join(' ')}
                    >
                      <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-canvas">
                        {album.coverAssetId ? (
                          <AuthenticatedMediaImage
                            assetId={album.coverAssetId}
                            alt={album.albumName}
                            className="w-full h-full object-cover"
                            containerClassName="w-full h-full"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ImageIcon
                              className="w-5 h-5"
                              style={{ color: theme.muted }}
                              aria-hidden="true"
                            />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className="font-display text-sm font-semibold truncate"
                          style={{ color: theme.ink }}
                        >
                          {album.albumName}
                        </p>
                        <p className="text-xs font-mono mt-0.5" style={{ color: theme.muted }}>
                          {album.photoCount} {album.photoCount === 1 ? 'strip' : 'strips'}
                        </p>
                      </div>
                    </button>
                  )
                )}
              </div>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
