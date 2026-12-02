import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import {
  Camera,
  CheckCircle2,
  Film,
  Layers,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  resolveIntroAccent,
  resolveIntroStyle,
  resolvePresetBanner,
  type EvaluatedAchievementBadge,
  type ProfileDecorationItem,
  type ProfileLayoutId,
  type ProfileThemeDefinition,
  type ResolvedProfileCustomization,
} from '../../lib/profile-customization';
import {
  getBannerHeightClass,
  getProfileCardRadiusClass,
  resolveHeaderEarnedBadges,
} from '../../lib/profile-layout-engine';
import { CONNECTION_INTENT_LABELS } from '../../auth/AuthProvider';
import type { ConnectionIntent } from '../../lib/validation';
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

export interface InteractiveDecorationsConfig {
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMove: (id: string, posX: number, posY: number) => void;
}

export interface ProfileHeaderProps {
  profile: ProfileCanvasIdentity;
  customization: ResolvedProfileCustomization;
  theme: ProfileThemeDefinition;
  layoutId: ProfileLayoutId;
  isOwnProfile: boolean;
  sharedInterests?: SocialInterest[];
  compatibilityScore?: number | null;
  profileVisibilityLabel?: string | null;
  isMobilePreview?: boolean;
  bannerPreviewDataUrl?: string | null;
  headerActions?: ReactNode;
  onAvatarClick?: () => void;
  onStatClick?: (stat: 'strips' | 'connections' | 'sparks') => void;
  interactiveDecorations?: InteractiveDecorationsConfig;
}

function BadgeGlyph({ icon, color }: { icon: EvaluatedAchievementBadge['icon']; color: string }) {
  const props = { className: 'w-3.5 h-3.5 shrink-0', style: { color }, 'aria-hidden': true as const };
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
  interactive?: InteractiveDecorationsConfig;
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

export function ProfileHeader({
  profile,
  customization,
  theme,
  layoutId,
  isOwnProfile,
  sharedInterests = [],
  compatibilityScore = null,
  profileVisibilityLabel = null,
  isMobilePreview = false,
  bannerPreviewDataUrl = null,
  headerActions,
  onAvatarClick,
  onStatClick,
  interactiveDecorations,
}: ProfileHeaderProps) {
  const introStyle = resolveIntroStyle(customization.introStyle);
  const introAccent = resolveIntroAccent(customization.introAccent);
  const presetBanner =
    customization.bannerType === 'preset'
      ? resolvePresetBanner(customization.bannerPresetId)
      : null;

  const hasBanner =
    (customization.bannerType === 'custom' &&
      (Boolean(customization.bannerAssetId) || Boolean(bannerPreviewDataUrl))) ||
    (customization.bannerType === 'preset' && Boolean(presetBanner));

  const initials = getProfileInitials(profile.displayName, 'DB');
  const availabilityLabel = formatAvailabilityLabel(profile.availabilityStatus);
  const intentLabel =
    CONNECTION_INTENT_LABELS[profile.connectionIntent as ConnectionIntent] ??
    profile.connectionIntent;

  const formattedVisibilityLabel = profileVisibilityLabel
    ? ({
        eligible_discovery: 'Visible in Discovery',
        'eligible discovery': 'Visible in Discovery',
        connections_only: 'Connections Only',
        'connections only': 'Connections Only',
        hidden: 'Hidden Profile',
      }[profileVisibilityLabel.toLowerCase()] ?? profileVisibilityLabel)
    : null;

  const bannerDecorations = customization.decorations.filter((d) => d.placement === 'banner');
  const headerDecorations = customization.decorations.filter((d) => d.placement === 'header');
  const earnedHeaderBadges = resolveHeaderEarnedBadges(
    customization,
    layoutId === 'creator' ? 4 : 3
  );
  const cardRadiusClass = getProfileCardRadiusClass(theme);

  const isEditorial = layoutId === 'editorial';
  const isScrapbook = layoutId === 'scrapbook';
  const isPolaroidAvatar = introStyle === 'polaroid' || isScrapbook;

  const avatarSizeClass = isPolaroidAvatar
    ? isMobilePreview
      ? 'w-20 h-20 rounded-lg p-1 bg-white shadow-xs'
      : 'w-20 h-20 sm:w-28 sm:h-28 rounded-lg p-1 bg-white shadow-xs'
    : isMobilePreview
      ? 'w-20 h-20 rounded-full p-0.5'
      : isEditorial
        ? 'w-20 h-20 sm:w-32 sm:h-32 rounded-full p-0.5'
        : 'w-20 h-20 sm:w-28 sm:h-28 rounded-full p-0.5';

  const renderAvatarInner = () =>
    profile.avatarUrl && profile.avatarUrl.startsWith('https://') ? (
      <img
        src={profile.avatarUrl}
        alt={profile.displayName}
        referrerPolicy="no-referrer"
        className={
          isPolaroidAvatar
            ? 'w-full h-full rounded object-cover'
            : 'w-full h-full rounded-full object-cover'
        }
      />
    ) : (
      <div
        style={{ backgroundColor: theme.subtleBg, color: theme.ink }}
        className={[
          'w-full h-full flex items-center justify-center font-display text-2xl sm:text-3xl font-semibold',
          isPolaroidAvatar ? 'rounded' : 'rounded-full',
        ].join(' ')}
      >
        {initials}
      </div>
    );

  const renderEarnedBadgesRow = () => {
    if (earnedHeaderBadges.length === 0) return null;
    return (
      <div
        className="flex flex-wrap items-center gap-1.5 pt-1"
        aria-label="Verified achievement badges"
      >
        {earnedHeaderBadges.map((badge) => (
          <span
            key={badge.id}
            title={badge.description}
            style={{
              backgroundColor: theme.subtleBg,
              borderColor: `${theme.accent}55`,
              color: theme.ink,
            }}
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-medium"
          >
            <BadgeGlyph icon={badge.icon} color={theme.accent} />
            <span>{badge.name}</span>
            <CheckCircle2
              className="w-3 h-3 shrink-0"
              style={{ color: theme.accent }}
              aria-hidden="true"
            />
          </span>
        ))}
      </div>
    );
  };

  return (
    <>
      {/* Custom or Preset Cover Banner */}
      {hasBanner ? (
        <div
          data-profile-banner="true"
          className={[
            'relative w-full overflow-hidden border-b',
            getBannerHeightClass(layoutId, isMobilePreview),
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
            <div className="w-full h-full relative" style={{ background: presetBanner.gradient }}>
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
                  <circle
                    cx="640"
                    cy="240"
                    r="210"
                    stroke={presetBanner.accentColor}
                    strokeWidth="2"
                    fill="none"
                  />
                  <circle
                    cx="640"
                    cy="240"
                    r="150"
                    stroke={presetBanner.inkColor}
                    strokeWidth="1.5"
                    fill="none"
                  />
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

      {/* Instagram-Style Responsive Profile Header */}
      <div className={isMobilePreview ? 'px-4 pt-4' : 'px-5 sm:px-8 pt-5 sm:pt-7'}>
        <header
          data-profile-header="true"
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
            hasBanner && introStyle === 'studio_card' ? '-mt-12 sm:-mt-14 z-10' : '',
            introStyle === 'studio_card'
              ? `border ${cardRadiusClass} p-4 sm:p-5 shadow-sm`
              : introStyle === 'polaroid'
                ? 'border rounded-xl p-4 sm:p-5 shadow-sm'
                : isEditorial
                  ? 'pb-1'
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

          <div className="relative z-10 space-y-4">
            <div
              className={[
                'flex items-center',
                isMobilePreview
                  ? 'gap-4'
                  : isEditorial
                    ? 'gap-5 sm:gap-10'
                    : 'gap-5 sm:gap-8',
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
                      avatarSizeClass,
                    ].join(' ')}
                  >
                    {renderAvatarInner()}
                  </button>
                ) : (
                  <div
                    style={{
                      borderColor: isOwnProfile ? theme.accent : theme.border,
                      backgroundColor: theme.subtleBg,
                    }}
                    className={['overflow-hidden border-2', avatarSizeClass].join(' ')}
                  >
                    {renderAvatarInner()}
                  </div>
                )}
              </div>

              {/* Right Side: Mobile Stats + Desktop Full Identity & Actions */}
              <div className="min-w-0 flex-1 space-y-2.5">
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

                {/* Desktop Row 1: Display Name + @username + Actions */}
                <div
                  className={
                    isMobilePreview
                      ? 'hidden'
                      : 'hidden sm:flex flex-wrap items-center gap-x-4 gap-y-2'
                  }
                >
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <h1
                      className={[
                        'font-display font-semibold tracking-tight truncate',
                        introStyle === 'editorial' || isEditorial
                          ? 'text-2xl sm:text-3xl'
                          : 'text-xl sm:text-2xl',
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
                  className={
                    isMobilePreview ? 'hidden' : 'hidden sm:flex items-center gap-7 text-sm'
                  }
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

                {/* Desktop Row 3: Bio, Compact Metadata & Earned Badges */}
                <div className={isMobilePreview ? 'hidden' : 'hidden sm:block space-y-1.5'}>
                  {profile.bio ? (
                    <p
                      className={[
                        'leading-relaxed max-w-xl whitespace-pre-line',
                        isEditorial ? 'text-[15px]' : 'text-sm',
                      ].join(' ')}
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

                  {renderEarnedBadgesRow()}
                </div>
              </div>
            </div>

            {/* Mobile-only Instagram Identity, Bio, Badges & Action Buttons below Avatar+Stats */}
            <div className={isMobilePreview ? 'space-y-3' : 'sm:hidden space-y-3'}>
              <div className="space-y-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <h1
                    className={[
                      'font-display font-semibold tracking-tight',
                      introStyle === 'editorial' || isEditorial ? 'text-xl' : 'text-lg',
                    ].join(' ')}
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
                  <p
                    className="text-xs pt-0.5 flex items-center gap-1.5"
                    style={{ color: theme.muted }}
                  >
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
                {renderEarnedBadgesRow()}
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
      </div>
    </>
  );
}
