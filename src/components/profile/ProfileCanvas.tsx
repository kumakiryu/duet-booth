import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import {
  Award,
  Camera,
  CheckCircle2,
  Film,
  FolderHeart,
  Heart,
  Image as ImageIcon,
  Layers,
  Lock,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  PROFILE_THEMES,
  resolveIntroAccent,
  resolveIntroStyle,
  resolvePresetBanner,
  resolveProfileLayout,
  resolveProfileTheme,
  type EvaluatedAchievementBadge,
  type ProfileDecorationItem,
  type ProfileThemeDefinition,
  type ProfileWidgetItem,
  type ResolvedProfileCustomization,
  type WidgetAppearance,
} from '../../lib/profile-customization';
import { BOOTH_MODE_LABELS, CONNECTION_INTENT_LABELS } from '../../auth/AuthProvider';
import type { BoothModeId, ConnectionIntent } from '../../lib/validation';
import { formatAvailabilityLabel } from '../social/ProfileDetailModal';
import { formatProfileStatCount, getProfileInitials } from '../../lib/profile-view';
import { AuthenticatedMediaImage } from '../gallery/AuthenticatedMediaImage';
import { ProfileDecorationArt } from './ProfileDecorationArt';
import type { SocialInterest } from '../social/types';

export interface ProfileCanvasIdentity {
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string | null;
  connectionIntent: string;
  availabilityStatus: string | null;
  preferredBoothModes: string[];
  interests: SocialInterest[];
}

export interface ProfileCanvasProps {
  profile: ProfileCanvasIdentity;
  customization: ResolvedProfileCustomization;
  isOwnProfile: boolean;
  sharedInterests?: SocialInterest[];
  compatibilityScore?: number | null;
  profileVisibilityLabel?: string | null;
  previewMode?: 'desktop' | 'mobile';
  bannerPreviewDataUrl?: string | null;
  headerActions?: ReactNode;
  onAvatarClick?: () => void;
  onStatClick?: (stat: 'strips' | 'connections' | 'sparks') => void;
  onOpenPhoto?: (photoId: string) => void;
  onOpenAlbum?: (albumName: string) => void;
  interactiveDecorations?: {
    selectedId: string | null;
    onSelect: (id: string) => void;
    onMove: (id: string, posX: number, posY: number) => void;
  };
  highlightsSlot?: ReactNode;
  gallerySlot?: ReactNode;
  extraContent?: ReactNode;
}

function getPatternStyle(theme: ProfileThemeDefinition): React.CSSProperties {
  switch (theme.pattern) {
    case 'dots':
      return {
        backgroundImage: `radial-gradient(${theme.border} 1px, transparent 1px)`,
        backgroundSize: '20px 20px',
      };
    case 'grid':
      return {
        backgroundImage: `linear-gradient(to right, ${theme.border}55 1px, transparent 1px), linear-gradient(to bottom, ${theme.border}55 1px, transparent 1px)`,
        backgroundSize: '36px 36px',
      };
    case 'notebook':
      return {
        backgroundImage: `linear-gradient(to bottom, transparent 27px, ${theme.border}80 28px)`,
        backgroundSize: '100% 28px',
      };
    case 'starlight':
      return {
        backgroundImage: `radial-gradient(rgba(147, 197, 253, 0.16) 1px, transparent 1px)`,
        backgroundSize: '28px 28px',
      };
    case 'warm_glow':
      return {
        backgroundImage: `radial-gradient(circle at 88% 8%, ${theme.accent}18 0%, transparent 45%)`,
      };
    default:
      return {};
  }
}

function getWidgetSurfaceStyle(
  theme: ProfileThemeDefinition,
  appearance: WidgetAppearance,
): React.CSSProperties {
  switch (appearance) {
    case 'elevated':
      return {
        backgroundColor: theme.surfaceBg,
        borderColor: theme.border,
        boxShadow: theme.isDark
          ? '0 10px 28px rgba(0, 0, 0, 0.35)'
          : '0 8px 24px rgba(28, 25, 23, 0.07)',
      };
    case 'outline':
      return {
        backgroundColor: 'transparent',
        borderColor: theme.border,
      };
    case 'soft':
      return {
        backgroundColor: theme.subtleBg,
        borderColor: theme.border,
      };
    case 'default':
    default:
      return {
        backgroundColor: theme.surfaceBg,
        borderColor: theme.border,
      };
  }
}

function BadgeGlyph({ icon, color }: { icon: EvaluatedAchievementBadge['icon']; color: string }) {
  const props = { className: 'w-4 h-4 shrink-0', style: { color }, 'aria-hidden': true as const };
  switch (icon) {
    case 'camera':
      return <Camera {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'layers':
      return <Layers {...props} />;
    case 'film':
      return <Film {...props} />;
    case 'users':
      return <Users {...props} />;
  }
}

function DecorationLayer({
  decorations,
  theme,
  interactive,
}: {
  decorations: ProfileDecorationItem[];
  theme: ProfileThemeDefinition;
  interactive?: ProfileCanvasProps['interactiveDecorations'];
}) {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const draggingIdRef = useRef<string | null>(null);

  if (decorations.length === 0) return null;

  const updatePointerPos = (id: string, clientX: number, clientY: number) => {
    const rect = layerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0 || !interactive) return;
    const x = Math.round(((clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((clientY - rect.top) / rect.height) * 100);
    interactive.onMove(id, Math.max(4, Math.min(96, x)), Math.max(8, Math.min(92, y)));
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>, item: ProfileDecorationItem) => {
    if (!interactive) return;
    e.stopPropagation();
    draggingIdRef.current = item.id;
    interactive.onSelect(item.id);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>, item: ProfileDecorationItem) => {
    if (!interactive || draggingIdRef.current !== item.id) return;
    updatePointerPos(item.id, e.clientX, e.clientY);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLButtonElement>, item: ProfileDecorationItem) => {
    if (draggingIdRef.current === item.id) {
      draggingIdRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  return (
    <div
      ref={layerRef}
      className="absolute inset-0 overflow-hidden pointer-events-none"
      aria-label="Profile decorative elements"
    >
      {decorations.map((item) => {
        const isSelected = interactive?.selectedId === item.id;
        const style: React.CSSProperties = {
          left: `${item.posX}%`,
          top: `${item.posY}%`,
          zIndex: item.zIndex,
          transform: `translate(-50%, -50%) scale(${item.scale / 100}) rotate(${item.rotation}deg)`,
        };

        if (interactive) {
          return (
            <button
              key={item.id}
              type="button"
              onPointerDown={(e) => handlePointerDown(e, item)}
              onPointerMove={(e) => handlePointerMove(e, item)}
              onPointerUp={(e) => handlePointerUp(e, item)}
              onClick={(e) => {
                e.stopPropagation();
                interactive.onSelect(item.id);
              }}
              aria-label={`Reposition decoration ${item.decorationId.replace(/_/g, ' ')}`}
              style={style}
              className={[
                'absolute pointer-events-auto touch-none cursor-grab active:cursor-grabbing rounded-lg p-1 transition-shadow',
                isSelected
                  ? 'ring-2 ring-offset-1 ring-cobalt shadow-md'
                  : 'hover:ring-1 hover:ring-ink/40',
              ].join(' ')}
            >
              <ProfileDecorationArt
                decorationId={item.decorationId}
                accentColor={theme.accent}
                inkColor={theme.ink}
                className="w-12 h-12 sm:w-14 sm:h-14"
              />
            </button>
          );
        }

        return (
          <div key={item.id} style={style} className="absolute select-none" aria-hidden="true">
            <ProfileDecorationArt
              decorationId={item.decorationId}
              accentColor={theme.accent}
              inkColor={theme.ink}
              className="w-12 h-12 sm:w-14 sm:h-14"
            />
          </div>
        );
      })}
    </div>
  );
}

/**
 * Single authoritative Profile Renderer shared identically by:
 * - /profile & /u/:username (ProfilePage)
 * - /settings/profile/customize live center preview (ProfileCustomizePage)
 */
export function ProfileCanvas({
  profile,
  customization,
  isOwnProfile,
  sharedInterests = [],
  compatibilityScore = null,
  profileVisibilityLabel = null,
  previewMode,
  bannerPreviewDataUrl = null,
  headerActions,
  onAvatarClick,
  onStatClick,
  onOpenPhoto,
  onOpenAlbum,
  interactiveDecorations,
  highlightsSlot,
  gallerySlot,
  extraContent,
}: ProfileCanvasProps) {
  const theme = resolveProfileTheme(customization.themeId);
  const layout = resolveProfileLayout(customization.layoutId);
  const introStyle = resolveIntroStyle(customization.introStyle);
  const introAccent = resolveIntroAccent(customization.introAccent);
  const presetBanner =
    customization.bannerType === 'preset'
      ? resolvePresetBanner(customization.bannerPresetId)
      : null;

  const isStudioPreview = Boolean(previewMode);
  const isMobilePreview = previewMode === 'mobile';
  const hasBanner =
    (customization.bannerType === 'custom' &&
      (Boolean(customization.bannerAssetId) || Boolean(bannerPreviewDataUrl))) ||
    (customization.bannerType === 'preset' && Boolean(presetBanner));

  const initials = getProfileInitials(profile.displayName, 'DB');
  const availabilityLabel = formatAvailabilityLabel(profile.availabilityStatus);
  const intentLabel =
    CONNECTION_INTENT_LABELS[profile.connectionIntent as ConnectionIntent] ??
    profile.connectionIntent;
  const sharedIdSet = new Set(sharedInterests.map((i) => i.id));

  const bannerDecorations = customization.decorations.filter((d) => d.placement === 'banner');
  const headerDecorations = customization.decorations.filter((d) => d.placement === 'header');

  const earnedBadges = customization.badges.filter((b) => b.earned);
  const displayedBadges = isOwnProfile ? customization.badges : earnedBadges;

  // Inside Customization Studio preview, show all enabled widgets so the owner can arrange them.
  // On live Instagram-style profiles, avoid duplicating header bio/stats and hide empty placeholder widgets.
  const enabledWidgets = customization.widgets
    .filter((w) => {
      if (!w.enabled) return false;
      if (isStudioPreview) return true;
      switch (w.widgetType) {
        case 'about_me':
        case 'profile_stats':
          return false;
        case 'interests':
          return layout.id !== 'classic' && profile.interests.length > 0;
        case 'featured_photos':
          return customization.featuredPhotos.length > 0;
        case 'featured_albums':
          return customization.featuredAlbums.length > 0;
        case 'favorite_memories':
          return customization.favoriteMemories.length > 0;
        case 'achievement_badges':
          return customization.showBadges && earnedBadges.length > 0;
        case 'custom_text':
          return Boolean(w.config.body?.trim());
        default:
          return true;
      }
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const cardRadiusClass =
    theme.cardStyle === 'hairline'
      ? 'rounded-md'
      : theme.cardStyle === 'soft' || theme.cardStyle === 'scrapbook'
        ? 'rounded-2xl'
        : 'rounded-xl';

  const renderWidget = (widget: ProfileWidgetItem) => {
    const surfaceStyle = getWidgetSurfaceStyle(theme, widget.appearance);
    const maxItems = widget.config.maxItems ?? 6;
    const isScrapbook = layout.id === 'scrapbook';

    switch (widget.widgetType) {
      case 'about_me':
        return (
          <section
            key={widget.id}
            style={surfaceStyle}
            className={`border ${cardRadiusClass} p-5 space-y-3`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                className="font-display text-sm font-semibold tracking-tight"
                style={{ color: theme.ink }}
              >
                About Me
              </h2>
              {widget.visibility !== 'everyone' && isOwnProfile ? (
                <span
                  className="inline-flex items-center gap-1 text-[11px] font-mono"
                  style={{ color: theme.muted }}
                >
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  {widget.visibility === 'only_me' ? 'Only you' : 'Connections'}
                </span>
              ) : null}
            </div>
            <p
              className="text-sm leading-relaxed whitespace-pre-line"
              style={{ color: theme.inkSecondary }}
            >
              {profile.bio ||
                (isOwnProfile
                  ? 'Add a bio from Edit Profile so people know your booth style.'
                  : 'No bio shared yet.')}
            </p>
            <div
              className="pt-2 border-t flex flex-wrap gap-x-5 gap-y-1.5 text-xs"
              style={{ borderColor: theme.border, color: theme.muted }}
            >
              <span>
                Intent: <strong style={{ color: theme.ink }}>{intentLabel}</strong>
              </span>
              {availabilityLabel ? (
                <span>
                  Status: <strong style={{ color: theme.ink }}>{availabilityLabel}</strong>
                </span>
              ) : null}
              {profile.preferredBoothModes.length > 0 ? (
                <span>
                  Booth:{' '}
                  <strong style={{ color: theme.ink }}>
                    {profile.preferredBoothModes
                      .map((m) => BOOTH_MODE_LABELS[m as BoothModeId] ?? m)
                      .join(' · ')}
                  </strong>
                </span>
              ) : null}
            </div>
          </section>
        );

      case 'featured_photos': {
        const items = customization.featuredPhotos.slice(0, maxItems);
        return (
          <section
            key={widget.id}
            style={surfaceStyle}
            className={`border ${cardRadiusClass} p-5 space-y-4`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4" style={{ color: theme.accent }} aria-hidden="true" />
                <h2
                  className="font-display text-sm font-semibold tracking-tight"
                  style={{ color: theme.ink }}
                >
                  Featured Photobooth Strips
                </h2>
              </div>
              <span className="font-mono text-xs" style={{ color: theme.muted }}>
                {items.length} {items.length === 1 ? 'strip' : 'strips'}
              </span>
            </div>

            {items.length === 0 ? (
              <p className="text-xs leading-relaxed" style={{ color: theme.muted }}>
                {isOwnProfile
                  ? 'No featured strips selected yet. Choose eligible strips in Customize Profile.'
                  : 'No featured strips are shared for your audience.'}
              </p>
            ) : (
              <div
                className={
                  isMobilePreview
                    ? 'grid grid-cols-2 gap-2.5'
                    : layout.id === 'editorial'
                      ? 'grid grid-cols-2 sm:grid-cols-3 gap-3'
                      : 'grid grid-cols-2 sm:grid-cols-3 gap-3'
                }
              >
                {items.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenPhoto?.(item.photoId)}
                    style={{
                      backgroundColor: isScrapbook ? '#FFFFFF' : theme.subtleBg,
                      borderColor: theme.border,
                    }}
                    className={[
                      'group text-left border overflow-hidden transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt',
                      onOpenPhoto ? 'cursor-pointer hover:-translate-y-0.5' : 'cursor-default',
                      isScrapbook ? 'p-2 pb-3 rounded-lg shadow-sm' : 'rounded-xl',
                      layout.id === 'editorial' && idx === 0 && !isMobilePreview
                        ? 'sm:col-span-2 sm:row-span-2'
                        : '',
                    ].join(' ')}
                  >
                    <div
                      className={
                        layout.id === 'editorial' && idx === 0 && !isMobilePreview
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
                ))}
              </div>
            )}
          </section>
        );
      }

      case 'featured_albums': {
        const albums = customization.featuredAlbums.slice(0, maxItems);
        return (
          <section
            key={widget.id}
            style={surfaceStyle}
            className={`border ${cardRadiusClass} p-5 space-y-4`}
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
                  Featured Albums
                </h2>
              </div>
              <span className="font-mono text-xs" style={{ color: theme.muted }}>
                {albums.length}
              </span>
            </div>

            {albums.length === 0 ? (
              <p className="text-xs leading-relaxed" style={{ color: theme.muted }}>
                {isOwnProfile
                  ? 'Assign photos to named collections in My Gallery, then feature them here.'
                  : 'No featured albums visible right now.'}
              </p>
            ) : (
              <div
                className={
                  isMobilePreview
                    ? 'grid grid-cols-1 gap-3'
                    : 'grid grid-cols-1 sm:grid-cols-2 gap-3'
                }
              >
                {albums.map((album) => (
                  <button
                    key={album.id}
                    type="button"
                    onClick={() => onOpenAlbum?.(album.albumName)}
                    style={{ backgroundColor: theme.subtleBg, borderColor: theme.border }}
                    className={[
                      'group flex items-center gap-3.5 p-3 rounded-xl border text-left transition-colors',
                      onOpenAlbum ? 'cursor-pointer' : 'cursor-default',
                    ].join(' ')}
                  >
                    <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-canvas">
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
                ))}
              </div>
            )}
          </section>
        );
      }

      case 'interests':
        return (
          <section
            key={widget.id}
            style={surfaceStyle}
            className={`border ${cardRadiusClass} p-5 space-y-3`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" style={{ color: theme.accent }} aria-hidden="true" />
                <h2
                  className="font-display text-sm font-semibold tracking-tight"
                  style={{ color: theme.ink }}
                >
                  Interests &amp; Sparks
                </h2>
              </div>
              <span className="font-mono text-xs" style={{ color: theme.muted }}>
                {profile.interests.length}
              </span>
            </div>

            {profile.interests.length === 0 ? (
              <p className="text-xs" style={{ color: theme.muted }}>
                No interests added yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-x-2 gap-y-2">
                {profile.interests.map((interest) => {
                  const isShared = sharedIdSet.has(interest.id);
                  return (
                    <span
                      key={interest.id}
                      style={{
                        backgroundColor: isShared ? theme.accent : theme.subtleBg,
                        color: isShared ? theme.accentInk : theme.ink,
                        borderColor: isShared ? theme.accent : theme.border,
                      }}
                      className="inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-medium"
                    >
                      {interest.label}
                    </span>
                  );
                })}
              </div>
            )}
          </section>
        );

      case 'favorite_memories': {
        const favorites = customization.favoriteMemories.slice(0, maxItems);
        return (
          <section
            key={widget.id}
            style={surfaceStyle}
            className={`border ${cardRadiusClass} p-5 space-y-4`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4" style={{ color: theme.accent }} aria-hidden="true" />
                <h2
                  className="font-display text-sm font-semibold tracking-tight"
                  style={{ color: theme.ink }}
                >
                  Favorite Memories
                </h2>
              </div>
              <span className="font-mono text-xs" style={{ color: theme.muted }}>
                {favorites.length}
              </span>
            </div>

            {favorites.length === 0 ? (
              <p className="text-xs leading-relaxed" style={{ color: theme.muted }}>
                {isOwnProfile
                  ? 'Star your favorite strips in My Gallery to surface them here.'
                  : 'No shared favorite memories are available.'}
              </p>
            ) : (
              <div
                className={
                  isMobilePreview ? 'grid grid-cols-2 gap-2.5' : 'grid grid-cols-2 sm:grid-cols-3 gap-3'
                }
              >
                {favorites.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenPhoto?.(item.photoId)}
                    style={{ borderColor: theme.border, backgroundColor: theme.subtleBg }}
                    className="group rounded-xl border overflow-hidden aspect-square text-left cursor-pointer"
                  >
                    <AuthenticatedMediaImage
                      assetId={item.thumbnailAssetId || item.primaryAssetId}
                      alt={item.title || 'Favorite memory'}
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                      containerClassName="w-full h-full"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      }

      case 'profile_stats':
        return (
          <section
            key={widget.id}
            style={surfaceStyle}
            className={`border ${cardRadiusClass} p-5 space-y-3`}
          >
            <h2
              className="font-display text-sm font-semibold tracking-tight"
              style={{ color: theme.ink }}
            >
              Studio Activity
            </h2>
            <div
              className={`grid ${isMobilePreview ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'} gap-3`}
            >
              {[
                { label: 'Strips', value: customization.stats.stripsCount },
                { label: 'Albums', value: customization.stats.albumsCount },
                { label: 'Connections', value: customization.stats.connectionsCount },
                { label: 'Sparks', value: customization.stats.interestsCount },
              ].map((stat) => (
                <div
                  key={stat.label}
                  style={{ backgroundColor: theme.subtleBg, borderColor: theme.border }}
                  className="rounded-lg border px-3 py-2.5"
                >
                  <p
                    className="font-mono text-lg font-semibold tabular-nums"
                    style={{ color: theme.ink }}
                  >
                    {formatProfileStatCount(stat.value)}
                  </p>
                  <p className="text-xs" style={{ color: theme.muted }}>
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </section>
        );

      case 'achievement_badges': {
        if (!customization.showBadges) return null;
        return (
          <section
            key={widget.id}
            style={surfaceStyle}
            className={`border ${cardRadiusClass} p-5 space-y-3.5`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4" style={{ color: theme.accent }} aria-hidden="true" />
                <h2
                  className="font-display text-sm font-semibold tracking-tight"
                  style={{ color: theme.ink }}
                >
                  Achievement Badges
                </h2>
              </div>
              <span className="font-mono text-xs" style={{ color: theme.muted }}>
                {earnedBadges.length}/{customization.badges.length} earned
              </span>
            </div>

            {displayedBadges.length === 0 ? (
              <p className="text-xs" style={{ color: theme.muted }}>
                No milestones unlocked yet. Capture a photobooth strip or connect with someone to
                earn verified badges.
              </p>
            ) : (
              <div
                className={
                  isMobilePreview
                    ? 'grid grid-cols-1 gap-2'
                    : 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'
                }
              >
                {displayedBadges.map((badge) => (
                  <div
                    key={badge.id}
                    style={{
                      backgroundColor: badge.earned ? theme.subtleBg : 'transparent',
                      borderColor: badge.earned ? theme.accent + '66' : theme.border,
                      opacity: badge.earned ? 1 : 0.65,
                    }}
                    className="flex items-start gap-3 rounded-lg border p-3"
                  >
                    <div
                      style={{ backgroundColor: theme.surfaceBg, borderColor: theme.border }}
                      className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5"
                    >
                      <BadgeGlyph
                        icon={badge.icon}
                        color={badge.earned ? theme.accent : theme.muted}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p
                          className="text-xs font-semibold truncate"
                          style={{ color: theme.ink }}
                        >
                          {badge.name}
                        </p>
                        {badge.earned ? (
                          <CheckCircle2
                            className="w-3.5 h-3.5 shrink-0"
                            style={{ color: theme.accent }}
                            aria-label="Verified badge earned"
                          />
                        ) : null}
                      </div>
                      <p
                        className="text-[11px] leading-snug mt-0.5"
                        style={{ color: theme.muted }}
                      >
                        {badge.earned ? badge.description : `Unlock: ${badge.criteriaLabel}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      }

      case 'custom_text': {
        const title = widget.config.title?.trim() || 'Studio Note';
        const body = widget.config.body?.trim() || '';
        if (!body && !isOwnProfile) return null;
        return (
          <section
            key={widget.id}
            style={surfaceStyle}
            className={`border ${cardRadiusClass} p-5 space-y-2`}
          >
            <h2
              className="font-display text-sm font-semibold tracking-tight"
              style={{ color: theme.ink }}
            >
              {title}
            </h2>
            <p
              className="text-sm leading-relaxed whitespace-pre-line break-words"
              style={{ color: theme.inkSecondary }}
            >
              {body || 'Write a short note or booth prompt in the Custom Text widget settings.'}
            </p>
          </section>
        );
      }
    }
  };

  // Layout-specific widget grouping
  const renderWidgetsForLayout = () => {
    if (enabledWidgets.length === 0) return null;

    if (isMobilePreview || layout.id === 'classic') {
      return <div className="space-y-4">{enabledWidgets.map(renderWidget)}</div>;
    }

    if (layout.id === 'editorial') {
      const primaryTypes = new Set(['featured_photos', 'featured_albums', 'favorite_memories']);
      const primaryWidgets = enabledWidgets.filter((w) => primaryTypes.has(w.widgetType));
      const sideWidgets = enabledWidgets.filter((w) => !primaryTypes.has(w.widgetType));
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            {primaryWidgets.length > 0
              ? primaryWidgets.map(renderWidget)
              : enabledWidgets.slice(0, Math.ceil(enabledWidgets.length / 2)).map(renderWidget)}
          </div>
          <div className="lg:col-span-5 space-y-4">
            {primaryWidgets.length > 0
              ? sideWidgets.map(renderWidget)
              : enabledWidgets.slice(Math.ceil(enabledWidgets.length / 2)).map(renderWidget)}
          </div>
        </div>
      );
    }

    if (layout.id === 'gallery') {
      const galleryPriority = ['featured_albums', 'featured_photos', 'favorite_memories'];
      const ordered = [...enabledWidgets].sort((a, b) => {
        const ai = galleryPriority.indexOf(a.widgetType);
        const bi = galleryPriority.indexOf(b.widgetType);
        if (ai !== -1 && bi !== -1) return ai - bi;
        if (ai !== -1) return -1;
        if (bi !== -1) return 1;
        return a.sortOrder - b.sortOrder;
      });
      const heroGallery = ordered.filter((w) => galleryPriority.includes(w.widgetType));
      const rest = ordered.filter((w) => !galleryPriority.includes(w.widgetType));
      return (
        <div className="space-y-5">
          {heroGallery.map(renderWidget)}
          {rest.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{rest.map(renderWidget)}</div>
          ) : null}
        </div>
      );
    }

    if (layout.id === 'scrapbook' || layout.id === 'creator') {
      const spans: boolean[] = [];
      let halfCount = 0;
      for (let i = 0; i < enabledWidgets.length; i += 1) {
        const w = enabledWidgets[i];
        const naturallyFull =
          w.widgetType === 'featured_photos' || w.widgetType === 'profile_stats';
        if (naturallyFull) {
          if (halfCount % 2 === 1 && i > 0) {
            spans[i - 1] = true;
          }
          spans.push(true);
          halfCount = 0;
        } else {
          spans.push(false);
          halfCount += 1;
        }
      }
      if (halfCount % 2 === 1 && spans.length > 0) {
        spans[spans.length - 1] = true;
      }

      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {enabledWidgets.map((w, idx) => (
            <div key={w.id} className={spans[idx] ? 'md:col-span-2' : ''}>
              {renderWidget(w)}
            </div>
          ))}
        </div>
      );
    }

    return <div className="space-y-4">{enabledWidgets.map(renderWidget)}</div>;
  };

  const formattedVisibilityLabel = profileVisibilityLabel
    ? ({
        eligible_discovery: 'Visible in Discovery',
        'eligible discovery': 'Visible in Discovery',
        connections_only: 'Connections Only',
        'connections only': 'Connections Only',
        hidden: 'Hidden Profile',
      }[profileVisibilityLabel.toLowerCase()] ?? profileVisibilityLabel)
    : null;

  const themeTokenOverrides = {
    '--color-ink': theme.ink,
    '--color-ink-secondary': theme.inkSecondary,
    '--color-muted': theme.muted,
    '--color-surface': theme.surfaceBg,
    '--color-subtle': theme.subtleBg,
    '--color-canvas': theme.canvasBg,
    '--color-hairline': theme.border,
    '--color-hairline-strong': theme.border,
  } as React.CSSProperties;

  return (
    <div
      data-profile-theme={theme.id}
      data-profile-layout={layout.id}
      style={{
        ...themeTokenOverrides,
        backgroundColor: theme.canvasBg,
        color: theme.ink,
        borderColor: theme.border,
        ...getPatternStyle(theme),
      }}
      className={[
        'border overflow-hidden transition-colors duration-200',
        previewMode ? 'rounded-2xl shadow-sm' : 'rounded-2xl',
      ].join(' ')}
    >
      {/* Custom or Preset Banner */}
      {hasBanner ? (
        <div
          className={[
            'relative w-full overflow-hidden border-b',
            isMobilePreview ? 'h-32' : 'h-40 sm:h-52',
          ].join(' ')}
          style={{ borderColor: theme.border, backgroundColor: theme.subtleBg }}
        >
          {customization.bannerType === 'custom' && bannerPreviewDataUrl ? (
            <img
              src={bannerPreviewDataUrl}
              alt={`${profile.displayName} banner`}
              className="w-full h-full object-cover select-none"
              style={{
                objectPosition: `${customization.bannerCrop.positionX}% ${customization.bannerCrop.positionY}%`,
                transform: `scale(${customization.bannerCrop.zoom / 100})`,
                transformOrigin: `${customization.bannerCrop.positionX}% ${customization.bannerCrop.positionY}%`,
              }}
            />
          ) : customization.bannerType === 'custom' && customization.bannerAssetId ? (
            <AuthenticatedMediaImage
              assetId={customization.bannerAssetId}
              alt={`${profile.displayName} banner`}
              priority
              className="w-full h-full object-cover select-none"
              containerClassName="w-full h-full"
              imgStyle={{
                objectPosition: `${customization.bannerCrop.positionX}% ${customization.bannerCrop.positionY}%`,
                transform: `scale(${customization.bannerCrop.zoom / 100})`,
                transformOrigin: `${customization.bannerCrop.positionX}% ${customization.bannerCrop.positionY}%`,
              }}
            />
          ) : presetBanner ? (
            <div
              className="w-full h-full relative"
              style={{ background: presetBanner.gradient }}
            >
              {presetBanner.pattern === 'sprockets' ? (
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-2.5 flex justify-between px-4 opacity-30"
                >
                  {Array.from({ length: 14 }).map((_, i) => (
                    <span
                      key={i}
                      className="w-3 h-2 rounded-[2px]"
                      style={{ backgroundColor: presetBanner.inkColor }}
                    />
                  ))}
                </div>
              ) : null}
              {presetBanner.pattern === 'grid' ? (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 opacity-25"
                  style={{
                    backgroundImage: `linear-gradient(to right, ${presetBanner.inkColor} 1px, transparent 1px), linear-gradient(to bottom, ${presetBanner.inkColor} 1px, transparent 1px)`,
                    backgroundSize: '32px 32px',
                  }}
                />
              ) : null}
              {presetBanner.pattern === 'arc' ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 800 220"
                  className="absolute inset-0 w-full h-full opacity-25"
                  preserveAspectRatio="none"
                >
                  <circle cx="640" cy="240" r="210" stroke={presetBanner.accentColor} strokeWidth="2" fill="none" />
                  <circle cx="640" cy="240" r="150" stroke={presetBanner.inkColor} strokeWidth="1.5" fill="none" />
                </svg>
              ) : null}
            </div>
          ) : null}

          <DecorationLayer
            decorations={bannerDecorations}
            theme={theme}
            interactive={interactiveDecorations}
          />
        </div>
      ) : null}

      {/* Main Content Container */}
      <div className={isMobilePreview ? 'p-4 space-y-5' : 'p-5 sm:p-8 space-y-6'}>
        {/* Improved Profile Introduction */}
        <header
          style={{
            backgroundColor:
              introStyle === 'studio_card' || introStyle === 'polaroid'
                ? theme.surfaceBg
                : 'transparent',
            borderColor:
              introStyle === 'studio_card' || introStyle === 'polaroid'
                ? theme.border
                : 'transparent',
          }}
          className={[
            'relative',
            hasBanner && introStyle === 'studio_card' ? '-mt-14 sm:-mt-16 z-10' : '',
            introStyle === 'studio_card'
              ? `border ${cardRadiusClass} p-5 shadow-sm`
              : introStyle === 'polaroid'
                ? 'border rounded-xl p-5 shadow-sm'
                : '',
          ].join(' ')}
        >
          {/* Approved Intro Decorative Accents */}
          {introAccent === 'corner_marks' || introAccent === 'studio_frame' ? (
            <div aria-hidden="true" className="pointer-events-none">
              <span
                className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2"
                style={{ borderColor: theme.accent }}
              />
              <span
                className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2"
                style={{ borderColor: theme.accent }}
              />
              <span
                className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2"
                style={{ borderColor: theme.accent }}
              />
              <span
                className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2"
                style={{ borderColor: theme.accent }}
              />
            </div>
          ) : null}

          {introAccent === 'film_sprockets' ? (
            <div
              aria-hidden="true"
              className="flex items-center gap-2 mb-3 opacity-45 overflow-hidden"
            >
              {Array.from({ length: 12 }).map((_, i) => (
                <span
                  key={i}
                  className="w-2.5 h-1.5 rounded-[1px] shrink-0"
                  style={{ backgroundColor: theme.accent }}
                />
              ))}
            </div>
          ) : null}

          <DecorationLayer
            decorations={headerDecorations}
            theme={theme}
            interactive={interactiveDecorations}
          />

          {/* Instagram-Style Responsive Profile Header */}
          <div className="relative z-10 space-y-4">
            <div
              className={[
                'flex items-center gap-5 sm:gap-9',
                isMobilePreview ? 'items-center gap-4' : '',
              ].join(' ')}
            >
              {/* Avatar */}
              <div className="shrink-0">
                {onAvatarClick ? (
                  <button
                    type="button"
                    onClick={onAvatarClick}
                    aria-label="Edit profile photo and details"
                    style={{
                      borderColor: theme.accent,
                      backgroundColor: theme.subtleBg,
                    }}
                    className={[
                      'group relative overflow-hidden border-2 transition-transform hover:scale-[1.02] cursor-pointer block',
                      introStyle === 'polaroid'
                        ? isMobilePreview
                          ? 'w-20 h-20 rounded-lg p-1 bg-white'
                          : 'w-20 h-20 sm:w-28 sm:h-28 rounded-lg p-1 bg-white'
                        : isMobilePreview
                          ? 'w-20 h-20 rounded-full p-0.5'
                          : 'w-20 h-20 sm:w-32 sm:h-32 rounded-full p-0.5',
                    ].join(' ')}
                  >
                    {profile.avatarUrl && profile.avatarUrl.startsWith('https://') ? (
                      <img
                        src={profile.avatarUrl}
                        alt={profile.displayName}
                        referrerPolicy="no-referrer"
                        className={
                          introStyle === 'polaroid'
                            ? 'w-full h-full rounded object-cover'
                            : 'w-full h-full rounded-full object-cover'
                        }
                      />
                    ) : (
                      <div
                        style={{ backgroundColor: theme.subtleBg, color: theme.ink }}
                        className={[
                          'w-full h-full flex items-center justify-center font-display text-2xl sm:text-3xl font-semibold',
                          introStyle === 'polaroid' ? 'rounded' : 'rounded-full',
                        ].join(' ')}
                      >
                        {initials}
                      </div>
                    )}
                  </button>
                ) : (
                  <div
                    style={{
                      borderColor: theme.border,
                      backgroundColor: theme.subtleBg,
                    }}
                    className={[
                      'overflow-hidden border-2',
                      introStyle === 'polaroid'
                        ? isMobilePreview
                          ? 'w-20 h-20 rounded-lg p-1 bg-white'
                          : 'w-20 h-20 sm:w-28 sm:h-28 rounded-lg p-1 bg-white'
                        : isMobilePreview
                          ? 'w-20 h-20 rounded-full p-0.5'
                          : 'w-20 h-20 sm:w-32 sm:h-32 rounded-full p-0.5',
                    ].join(' ')}
                  >
                    {profile.avatarUrl && profile.avatarUrl.startsWith('https://') ? (
                      <img
                        src={profile.avatarUrl}
                        alt={profile.displayName}
                        referrerPolicy="no-referrer"
                        className={
                          introStyle === 'polaroid'
                            ? 'w-full h-full rounded object-cover'
                            : 'w-full h-full rounded-full object-cover'
                        }
                      />
                    ) : (
                      <div
                        style={{ backgroundColor: theme.subtleBg, color: theme.ink }}
                        className={[
                          'w-full h-full flex items-center justify-center font-display text-2xl sm:text-3xl font-semibold',
                          introStyle === 'polaroid' ? 'rounded' : 'rounded-full',
                        ].join(' ')}
                      >
                        {initials}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Side: Mobile Stats (Instagram mobile) + Desktop Full Identity & Actions */}
              <div className="min-w-0 flex-1 space-y-3">
                {/* Mobile-only Instagram 3-column Stats Row beside Avatar */}
                <div
                  className={[
                    'grid grid-cols-3 gap-2 text-center',
                    isMobilePreview ? '' : 'sm:hidden',
                  ].join(' ')}
                >
                  {(
                    [
                      { key: 'strips', label: 'Strips', value: customization.stats.stripsCount },
                      {
                        key: 'connections',
                        label: 'Connections',
                        value: customization.stats.connectionsCount,
                      },
                      { key: 'sparks', label: 'Sparks', value: customization.stats.interestsCount },
                    ] as const
                  ).map((stat) => (
                    <button
                      key={stat.key}
                      type="button"
                      disabled={!onStatClick}
                      onClick={() => onStatClick?.(stat.key)}
                      className="flex flex-col items-center justify-center py-1 rounded-lg disabled:cursor-default cursor-pointer"
                    >
                      <span
                        className="font-mono text-base font-semibold tabular-nums leading-tight"
                        style={{ color: theme.ink }}
                      >
                        {formatProfileStatCount(stat.value)}
                      </span>
                      <span className="text-[11px] leading-tight" style={{ color: theme.muted }}>
                        {stat.label}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Desktop Row 1: Username / Display Name + Actions */}
                <div
                  className={[
                    isMobilePreview ? 'hidden' : 'hidden sm:flex flex-wrap items-center gap-x-4 gap-y-2.5',
                  ].join(' ')}
                >
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <h1
                      className={[
                        'font-display font-semibold tracking-tight truncate',
                        introStyle === 'editorial' ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl',
                      ].join(' ')}
                      style={{ color: theme.ink }}
                    >
                      {profile.displayName}
                    </h1>
                    <span className="font-mono text-xs truncate" style={{ color: theme.muted }}>
                      @{profile.username}
                    </span>
                  </div>
                  {headerActions ? (
                    <div className="flex flex-wrap items-center gap-2">{headerActions}</div>
                  ) : null}
                </div>

                {/* Desktop Row 2: Instagram Horizontal Stats */}
                <div
                  className={[
                    isMobilePreview ? 'hidden' : 'hidden sm:flex items-center gap-7 text-sm',
                  ].join(' ')}
                >
                  {(
                    [
                      { key: 'strips', label: 'strips', value: customization.stats.stripsCount },
                      {
                        key: 'connections',
                        label: 'connections',
                        value: customization.stats.connectionsCount,
                      },
                      { key: 'sparks', label: 'sparks', value: customization.stats.interestsCount },
                    ] as const
                  ).map((stat) => (
                    <button
                      key={stat.key}
                      type="button"
                      disabled={!onStatClick}
                      onClick={() => onStatClick?.(stat.key)}
                      className="inline-flex items-baseline gap-1.5 hover:opacity-80 transition-opacity disabled:cursor-default cursor-pointer"
                    >
                      <span
                        className="font-mono font-semibold tabular-nums"
                        style={{ color: theme.ink }}
                      >
                        {formatProfileStatCount(stat.value)}
                      </span>
                      <span style={{ color: theme.muted }}>{stat.label}</span>
                    </button>
                  ))}
                </div>

                {/* Desktop Row 3: Bio & Compact Metadata */}
                <div className={[isMobilePreview ? 'hidden' : 'hidden sm:block space-y-1.5'].join(' ')}>
                  {profile.bio ? (
                    <p
                      className="text-sm leading-relaxed max-w-xl whitespace-pre-line"
                      style={{ color: theme.inkSecondary }}
                    >
                      {profile.bio}
                    </p>
                  ) : null}

                  <p className="text-xs leading-relaxed" style={{ color: theme.muted }}>
                    {intentLabel}
                    {availabilityLabel ? ` · ${availabilityLabel}` : ''}
                    {formattedVisibilityLabel ? ` · ${formattedVisibilityLabel}` : ''}
                    {compatibilityScore !== null && !isOwnProfile ? (
                      <>
                        {' · '}
                        <span className="font-mono font-semibold" style={{ color: theme.accent }}>
                          {compatibilityScore}% match
                        </span>
                      </>
                    ) : null}
                  </p>

                  {!isOwnProfile && sharedInterests.length > 0 ? (
                    <p className="text-xs flex items-center gap-1.5" style={{ color: theme.muted }}>
                      <Sparkles
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: theme.accent }}
                        aria-hidden="true"
                      />
                      <span>
                        Shared sparks:{' '}
                        <strong style={{ color: theme.ink }}>
                          {sharedInterests
                            .slice(0, 4)
                            .map((i) => i.label)
                            .join(', ')}
                        </strong>
                      </span>
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Mobile-only Instagram Identity, Bio & Action Buttons below Avatar+Stats */}
            <div className={[isMobilePreview ? 'space-y-3' : 'sm:hidden space-y-3'].join(' ')}>
              <div className="space-y-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <h1
                    className="font-display text-lg font-semibold tracking-tight"
                    style={{ color: theme.ink }}
                  >
                    {profile.displayName}
                  </h1>
                  <span className="font-mono text-xs" style={{ color: theme.muted }}>
                    @{profile.username}
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: theme.muted }}>
                  {intentLabel}
                  {availabilityLabel ? ` · ${availabilityLabel}` : ''}
                  {formattedVisibilityLabel ? ` · ${formattedVisibilityLabel}` : ''}
                  {compatibilityScore !== null && !isOwnProfile ? (
                    <>
                      {' · '}
                      <span className="font-mono font-semibold" style={{ color: theme.accent }}>
                        {compatibilityScore}% match
                      </span>
                    </>
                  ) : null}
                </p>
                {profile.bio ? (
                  <p
                    className="text-sm leading-relaxed whitespace-pre-line pt-0.5"
                    style={{ color: theme.inkSecondary }}
                  >
                    {profile.bio}
                  </p>
                ) : null}
                {!isOwnProfile && sharedInterests.length > 0 ? (
                  <p className="text-xs pt-0.5 flex items-center gap-1.5" style={{ color: theme.muted }}>
                    <Sparkles
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: theme.accent }}
                      aria-hidden="true"
                    />
                    <span>
                      Shared sparks:{' '}
                      <strong style={{ color: theme.ink }}>
                        {sharedInterests
                          .slice(0, 4)
                          .map((i) => i.label)
                          .join(', ')}
                      </strong>
                    </span>
                  </p>
                ) : null}
              </div>

              {headerActions ? (
                <div className="flex flex-wrap items-center gap-2">{headerActions}</div>
              ) : null}
            </div>
          </div>

          {introAccent === 'spark_rule' ? (
            <div
              aria-hidden="true"
              className="mt-4 h-[2px] w-24 rounded-full"
              style={{ backgroundColor: theme.accent }}
            />
          ) : null}
        </header>

        {/* Instagram Photo Highlights Strip (directly under profile header, inside themed canvas) */}
        {highlightsSlot ? <div>{highlightsSlot}</div> : null}

        {/* Layout-Driven Custom Showcase Widgets */}
        {renderWidgetsForLayout()}

        {/* Integrated Instagram Tab Bar & 3-Column Photo Grid (inside themed canvas) */}
        {gallerySlot ? <div>{gallerySlot}</div> : null}

        {/* Optional Extra Profile Section */}
        {extraContent ? (
          <div className="pt-2 border-t" style={{ borderColor: theme.border }}>
            {extraContent}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export { PROFILE_THEMES };
