import { useState, type ReactNode } from 'react';
import {
  PROFILE_THEMES,
  resolveProfileLayout,
  resolveProfileTheme,
  type ResolvedProfileCustomization,
} from '../../lib/profile-customization';
import {
  buildProfileThemeCssVars,
  getProfilePatternStyle,
  type ProfileTabId,
} from '../../lib/profile-layout-engine';
import type { ProfileGridPhoto } from '../../lib/profile-view';
import type { SocialInterest } from '../social/types';
import {
  ProfileHeader,
  type InteractiveDecorationsConfig,
  type ProfileCanvasIdentity,
} from './ProfileHeader';
import { ProfileHighlights } from './ProfileHighlights';
import { ProfileFeaturedShelf } from './ProfileFeaturedShelf';
import { ProfileTabs } from './ProfileTabs';
import { ProfilePhotoGrid } from './ProfilePhotoGrid';
import { ProfileAboutSections } from './ProfileAboutSections';

export interface UnifiedProfileViewProps {
  profile: ProfileCanvasIdentity;
  customization: ResolvedProfileCustomization;
  isOwnProfile: boolean;
  /** Highlights shown in the circular Highlights row */
  highlights?: readonly ProfileGridPhoto[];
  /** Primary grid photos (`Strips` for own profile, `Shared Strips` for another member) */
  gridPhotos?: readonly ProfileGridPhoto[];
  /** Favorite strips for the `Favorites` tab on own profile */
  favoritePhotos?: readonly ProfileGridPhoto[];
  photosLoading?: boolean;
  /** Controlled tab state (optional; falls back to internal state if omitted) */
  activeTab?: ProfileTabId;
  onTabChange?: (tab: ProfileTabId) => void;
  /** Social & privacy context */
  sharedInterests?: SocialInterest[];
  compatibilityScore?: number | null;
  compatibilityReasons?: string[];
  profileVisibilityLabel?: string | null;
  privateEmailNote?: string | null;
  /** Studio preview viewport mode */
  previewMode?: 'desktop' | 'mobile';
  bannerPreviewDataUrl?: string | null;
  interactiveDecorations?: InteractiveDecorationsConfig;
  /** Live profile actions & callbacks */
  headerActions?: ReactNode;
  emptyGridAction?: ReactNode;
  onAvatarClick?: () => void;
  onStatClick?: (stat: 'strips' | 'connections' | 'sparks') => void;
  onAddHighlight?: () => void;
  onOpenPhoto?: (photoId: string) => void;
  onOpenAlbum?: (albumName: string) => void;
  onEditSparks?: () => void;
  onEditDetails?: () => void;
  extraContent?: ReactNode;
}

/**
 * Single Authoritative Unified Instagram-Style Profile Renderer.
 * Used identically by:
 * - `/profile` and `/u/:username` (`ProfilePage`)
 * - `/settings/profile/customize` live preview (`ProfileCustomizePage`)
 *
 * Structure:
 *   1. ProfileHeader (Banner + Stickers + Intro Style + Avatar + Stats + Actions + Bio + Earned Badges)
 *   2. ProfileHighlights (Circular covers; hidden when empty unless owner can add)
 *   3. ProfileFeaturedShelf (Optional; rendered ONLY when curated items exist)
 *   4. ProfileTabs (`Strips | Favorites | About` or `Shared Strips | About`)
 *   5. ProfilePhotoGrid (3-column square grid) OR ProfileAboutSections (Configured About widgets)
 */
export function UnifiedProfileView({
  profile,
  customization,
  isOwnProfile,
  highlights = [],
  gridPhotos = [],
  favoritePhotos,
  photosLoading = false,
  activeTab: controlledTab,
  onTabChange,
  sharedInterests = [],
  compatibilityScore = null,
  compatibilityReasons = [],
  profileVisibilityLabel = null,
  privateEmailNote = null,
  previewMode,
  bannerPreviewDataUrl = null,
  interactiveDecorations,
  headerActions,
  emptyGridAction,
  onAvatarClick,
  onStatClick,
  onAddHighlight,
  onOpenPhoto,
  onOpenAlbum,
  onEditSparks,
  onEditDetails,
  extraContent,
}: UnifiedProfileViewProps) {
  const [internalTab, setInternalTab] = useState<ProfileTabId>(isOwnProfile ? 'strips' : 'shared');
  const activeTab: ProfileTabId = controlledTab ?? internalTab;

  const handleTabChange = (next: ProfileTabId) => {
    if (onTabChange) {
      onTabChange(next);
    } else {
      setInternalTab(next);
    }
  };

  const theme = resolveProfileTheme(customization.themeId);
  const layout = resolveProfileLayout(customization.layoutId);
  const isMobilePreview = previewMode === 'mobile';

  const resolvedFavorites =
    favoritePhotos ?? gridPhotos.filter((item) => item.isFavorite);

  const displayedGridPhotos =
    isOwnProfile && activeTab === 'favorites' ? resolvedFavorites : gridPhotos;

  const handleHeaderStatClick = (stat: 'strips' | 'connections' | 'sparks') => {
    if (onStatClick) {
      onStatClick(stat);
      return;
    }
    if (stat === 'strips') {
      handleTabChange(isOwnProfile ? 'strips' : 'shared');
    } else if (stat === 'sparks') {
      handleTabChange('about');
    }
  };

  const cssVars = buildProfileThemeCssVars(theme) as React.CSSProperties;

  return (
    <div
      data-unified-profile="true"
      data-profile-theme={theme.id}
      data-profile-layout={layout.id}
      data-profile-preview-mode={previewMode ?? 'live'}
      style={{
        ...cssVars,
        backgroundColor: theme.canvasBg,
        color: theme.ink,
        borderColor: theme.border,
        ...getProfilePatternStyle(theme),
      }}
      className={[
        'border overflow-hidden transition-colors duration-200 rounded-2xl',
        previewMode ? 'shadow-sm' : '',
      ].join(' ')}
    >
      <div className={isMobilePreview ? 'space-y-4 pb-5' : 'space-y-5 sm:space-y-6 pb-6 sm:pb-8'}>
        {/* A. Profile Header + Cover Banner + Decorations + Earned Badges */}
        <ProfileHeader
          profile={profile}
          customization={customization}
          theme={theme}
          layoutId={layout.id}
          isOwnProfile={isOwnProfile}
          sharedInterests={sharedInterests}
          compatibilityScore={compatibilityScore}
          profileVisibilityLabel={profileVisibilityLabel}
          isMobilePreview={isMobilePreview}
          bannerPreviewDataUrl={bannerPreviewDataUrl}
          headerActions={headerActions}
          onAvatarClick={onAvatarClick}
          onStatClick={handleHeaderStatClick}
          interactiveDecorations={interactiveDecorations}
        />

        {/* B. Circular Photo Highlights Strip */}
        <ProfileHighlights
          highlights={highlights}
          theme={theme}
          isMobilePreview={isMobilePreview}
          onOpenPhoto={onOpenPhoto}
          onAddHighlight={onAddHighlight}
        />

        {/* C. Optional Curated Featured Shelf (Hidden when empty) */}
        <ProfileFeaturedShelf
          customization={customization}
          theme={theme}
          layoutId={layout.id}
          isMobilePreview={isMobilePreview}
          onOpenPhoto={onOpenPhoto}
          onOpenAlbum={onOpenAlbum}
        />

        {/* D. Profile Hairline Tabs + E/F. Photo Grid or About Sections */}
        <div className="space-y-4">
          <ProfileTabs
            isOwnProfile={isOwnProfile}
            activeTab={activeTab}
            onTabChange={handleTabChange}
            sharedCount={gridPhotos.length}
            theme={theme}
            isMobilePreview={isMobilePreview}
          />

          <div className={isMobilePreview ? 'px-4' : 'px-5 sm:px-8'}>
            {activeTab === 'about' ? (
              <ProfileAboutSections
                profile={profile}
                customization={customization}
                theme={theme}
                layoutId={layout.id}
                isOwnProfile={isOwnProfile}
                isMobilePreview={isMobilePreview}
                sharedInterests={sharedInterests}
                compatibilityReasons={compatibilityReasons}
                privateEmailNote={privateEmailNote}
                onEditSparks={onEditSparks}
                onEditDetails={onEditDetails}
                onOpenPhoto={onOpenPhoto}
              />
            ) : (
              <ProfilePhotoGrid
                photos={displayedGridPhotos}
                loading={photosLoading}
                isOwnProfile={isOwnProfile}
                activeTab={
                  activeTab === 'favorites'
                    ? 'favorites'
                    : isOwnProfile
                      ? 'strips'
                      : 'shared'
                }
                displayName={profile.displayName}
                theme={theme}
                layoutId={layout.id}
                isMobilePreview={isMobilePreview}
                onOpenPhoto={onOpenPhoto}
                emptyAction={emptyGridAction}
              />
            )}
          </div>
        </div>

        {/* Optional Extra Profile Section */}
        {extraContent ? (
          <div className={isMobilePreview ? 'px-4' : 'px-5 sm:px-8'}>
            <div className="pt-4 border-t" style={{ borderColor: theme.border }}>
              {extraContent}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export { PROFILE_THEMES };
export type { ProfileCanvasIdentity, InteractiveDecorationsConfig };
