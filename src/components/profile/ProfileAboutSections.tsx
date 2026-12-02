import {
  Award,
  Camera,
  CheckCircle2,
  Film,
  Heart,
  Layers,
  Lock,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  EvaluatedAchievementBadge,
  ProfileLayoutId,
  ProfileThemeDefinition,
  ProfileWidgetItem,
  ResolvedProfileCustomization,
} from '../../lib/profile-customization';
import {
  getProfileCardRadiusClass,
  getWidgetAppearanceStyle,
  resolveAboutTabWidgets,
} from '../../lib/profile-layout-engine';
import { BOOTH_MODE_LABELS, CONNECTION_INTENT_LABELS } from '../../auth/AuthProvider';
import type { BoothModeId, ConnectionIntent } from '../../lib/validation';
import { formatAvailabilityLabel } from '../social/ProfileDetailModal';
import { formatProfileStatCount } from '../../lib/profile-view';
import { AuthenticatedMediaImage } from '../gallery/AuthenticatedMediaImage';
import type { ProfileCanvasIdentity } from './ProfileHeader';
import type { SocialInterest } from '../social/types';

export interface ProfileAboutSectionsProps {
  profile: ProfileCanvasIdentity;
  customization: ResolvedProfileCustomization;
  theme: ProfileThemeDefinition;
  layoutId: ProfileLayoutId;
  isOwnProfile: boolean;
  isMobilePreview?: boolean;
  sharedInterests?: SocialInterest[];
  compatibilityReasons?: string[];
  privateEmailNote?: string | null;
  onEditSparks?: () => void;
  onEditDetails?: () => void;
  onOpenPhoto?: (photoId: string) => void;
}

function BadgeIcon({ icon, color }: { icon: EvaluatedAchievementBadge['icon']; color: string }) {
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

/**
 * Shared About tab renderer housing information-heavy profile widgets
 * (About Me, Interests, Favorite Memories, Studio Statistics, Achievement Badges,
 * and non-pinned Custom Text Cards) while strictly respecting widget visibility,
 * ordering, enabled state, and theme tokens.
 */
export function ProfileAboutSections({
  profile,
  customization,
  theme,
  layoutId,
  isOwnProfile,
  isMobilePreview = false,
  sharedInterests = [],
  compatibilityReasons = [],
  privateEmailNote = null,
  onEditSparks,
  onEditDetails,
  onOpenPhoto,
}: ProfileAboutSectionsProps) {
  const widgets = resolveAboutTabWidgets(customization, layoutId, { isOwnProfile });
  const cardRadiusClass = getProfileCardRadiusClass(theme);
  const sharedIdSet = new Set(sharedInterests.map((i) => i.id));
  const availabilityLabel = formatAvailabilityLabel(profile.availabilityStatus);
  const intentLabel =
    CONNECTION_INTENT_LABELS[profile.connectionIntent as ConnectionIntent] ??
    profile.connectionIntent;

  const earnedBadges = customization.badges.filter((b) => b.earned);
  const displayedBadges = isOwnProfile ? customization.badges : earnedBadges;

  const renderVisibilityBadge = (widget: ProfileWidgetItem) => {
    if (!isOwnProfile || widget.visibility === 'everyone') return null;
    return (
      <span
        className="inline-flex items-center gap-1 text-[11px] font-mono shrink-0"
        style={{ color: theme.muted }}
      >
        <Lock className="w-3 h-3" aria-hidden="true" />
        {widget.visibility === 'only_me' ? 'Only you' : 'Connections'}
      </span>
    );
  };

  if (widgets.length === 0) {
    return (
      <div
        data-profile-about="empty"
        style={{ backgroundColor: theme.surfaceBg, borderColor: theme.border }}
        className={`border ${cardRadiusClass} p-6 text-sm`}
      >
        <p style={{ color: theme.muted }}>
          {isOwnProfile
            ? 'All About widgets are currently hidden. Enable widgets in Customize Profile to showcase details here.'
            : 'This member keeps their About sections minimal.'}
        </p>
      </div>
    );
  }

  return (
    <div
      data-profile-about="ready"
      className={isMobilePreview ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-1 md:grid-cols-2 gap-4'}
    >
      {widgets.map((widget) => {
        const surfaceStyle = getWidgetAppearanceStyle(theme, widget.appearance);
        const maxItems = widget.config.maxItems ?? 6;
        const spanFull =
          !isMobilePreview &&
          (widget.widgetType === 'profile_stats' ||
            widget.widgetType === 'achievement_badges' ||
            widget.widgetType === 'favorite_memories');

        switch (widget.widgetType) {
          case 'about_me':
            return (
              <section
                key={widget.id}
                style={surfaceStyle}
                className={`border ${cardRadiusClass} p-5 space-y-3.5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2
                    className="font-display text-sm font-semibold tracking-tight"
                    style={{ color: theme.ink }}
                  >
                    About Me
                  </h2>
                  <div className="flex items-center gap-2.5">
                    {renderVisibilityBadge(widget)}
                    {isOwnProfile && onEditDetails ? (
                      <button
                        type="button"
                        onClick={onEditDetails}
                        style={{ color: theme.accent }}
                        className="text-xs font-medium hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                    ) : null}
                  </div>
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
                  className="pt-3 border-t flex flex-wrap gap-x-5 gap-y-1.5 text-xs"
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
                </div>

                {profile.preferredBoothModes.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium" style={{ color: theme.muted }}>
                      Favorite Booth Styles
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.preferredBoothModes.map((mode) => (
                        <span
                          key={mode}
                          style={{
                            backgroundColor: theme.subtleBg,
                            borderColor: theme.border,
                            color: theme.inkSecondary,
                          }}
                          className="px-2.5 py-1 rounded-md text-xs border"
                        >
                          {BOOTH_MODE_LABELS[mode as BoothModeId] ?? mode}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {isOwnProfile && privateEmailNote ? (
                  <div
                    className="pt-3 border-t flex items-start gap-2 text-xs"
                    style={{ borderColor: theme.border, color: theme.muted }}
                  >
                    <Lock
                      className="w-3.5 h-3.5 shrink-0 mt-0.5"
                      style={{ color: theme.accent }}
                      aria-hidden="true"
                    />
                    <p className="leading-relaxed">
                      Your email ({privateEmailNote}), birthday, blocked list, and unshared strips
                      stay strictly private.
                    </p>
                  </div>
                ) : !isOwnProfile && compatibilityReasons.length > 0 ? (
                  <div
                    className="pt-3 border-t space-y-1 text-xs"
                    style={{ borderColor: theme.border }}
                  >
                    <p className="font-medium" style={{ color: theme.ink }}>
                      Why you match
                    </p>
                    <p className="leading-relaxed" style={{ color: theme.muted }}>
                      {compatibilityReasons.join(' · ')}
                    </p>
                  </div>
                ) : null}
              </section>
            );

          case 'interests':
            return (
              <section
                key={widget.id}
                style={surfaceStyle}
                className={`border ${cardRadiusClass} p-5 space-y-3.5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles
                      className="w-4 h-4"
                      style={{ color: theme.accent }}
                      aria-hidden="true"
                    />
                    <h2
                      className="font-display text-sm font-semibold tracking-tight"
                      style={{ color: theme.ink }}
                    >
                      Interests &amp; Sparks
                    </h2>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {renderVisibilityBadge(widget)}
                    {isOwnProfile && onEditSparks ? (
                      <button
                        type="button"
                        onClick={onEditSparks}
                        style={{ color: theme.accent }}
                        className="text-xs font-medium hover:underline cursor-pointer"
                      >
                        Edit Sparks
                      </button>
                    ) : (
                      <span className="font-mono text-xs" style={{ color: theme.muted }}>
                        {profile.interests.length}
                      </span>
                    )}
                  </div>
                </div>

                {profile.interests.length === 0 ? (
                  <p className="text-xs" style={{ color: theme.muted }}>
                    No interests selected yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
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
            if (favorites.length === 0) return null;
            return (
              <section
                key={widget.id}
                style={surfaceStyle}
                className={`border ${cardRadiusClass} p-5 space-y-3.5 ${spanFull ? 'md:col-span-2' : ''}`}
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
                  <div className="flex items-center gap-2">
                    {renderVisibilityBadge(widget)}
                    <span className="font-mono text-xs" style={{ color: theme.muted }}>
                      {favorites.length}
                    </span>
                  </div>
                </div>

                <div
                  className={
                    isMobilePreview ? 'grid grid-cols-3 gap-2' : 'grid grid-cols-3 sm:grid-cols-4 gap-3'
                  }
                >
                  {favorites.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!onOpenPhoto}
                      onClick={() => onOpenPhoto?.(item.photoId)}
                      style={{ borderColor: theme.border, backgroundColor: theme.subtleBg }}
                      className={[
                        'group rounded-xl border overflow-hidden aspect-square text-left',
                        onOpenPhoto ? 'cursor-pointer' : 'cursor-default',
                      ].join(' ')}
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
              </section>
            );
          }

          case 'profile_stats':
            return (
              <section
                key={widget.id}
                style={surfaceStyle}
                className={`border ${cardRadiusClass} p-5 space-y-3 ${spanFull ? 'md:col-span-2' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2
                    className="font-display text-sm font-semibold tracking-tight"
                    style={{ color: theme.ink }}
                  >
                    Studio Activity
                  </h2>
                  {renderVisibilityBadge(widget)}
                </div>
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
            if (!customization.showBadges || displayedBadges.length === 0) return null;
            return (
              <section
                key={widget.id}
                style={surfaceStyle}
                className={`border ${cardRadiusClass} p-5 space-y-3.5 ${spanFull ? 'md:col-span-2' : ''}`}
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
                  <div className="flex items-center gap-2">
                    {renderVisibilityBadge(widget)}
                    <span className="font-mono text-xs" style={{ color: theme.muted }}>
                      {earnedBadges.length}/{customization.badges.length} earned
                    </span>
                  </div>
                </div>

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
                        borderColor: badge.earned ? `${theme.accent}66` : theme.border,
                        opacity: badge.earned ? 1 : 0.65,
                      }}
                      className="flex items-start gap-3 rounded-lg border p-3"
                    >
                      <div
                        style={{ backgroundColor: theme.surfaceBg, borderColor: theme.border }}
                        className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5"
                      >
                        <BadgeIcon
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
              </section>
            );
          }

          case 'custom_text': {
            const title = widget.config.title?.trim() || 'Studio Note';
            const body = widget.config.body?.trim() || '';
            if (!body) return null;
            return (
              <section
                key={widget.id}
                style={surfaceStyle}
                className={`border ${cardRadiusClass} p-5 space-y-2`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2
                    className="font-display text-sm font-semibold tracking-tight"
                    style={{ color: theme.ink }}
                  >
                    {title}
                  </h2>
                  {renderVisibilityBadge(widget)}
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

          default:
            return null;
        }
      })}
    </div>
  );
}
