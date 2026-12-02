import type {
  EvaluatedAchievementBadge,
  ProfileLayoutId,
  ProfileThemeDefinition,
  ProfileWidgetItem,
  ResolvedProfileCustomization,
  WidgetAppearance,
} from './profile-customization.ts';

export type OwnProfileTabId = 'strips' | 'favorites' | 'about';
export type OtherProfileTabId = 'shared' | 'about';
export type ProfileTabId = OwnProfileTabId | OtherProfileTabId;

export type StudioToolCategory =
  | 'theme'
  | 'layout'
  | 'banner'
  | 'intro'
  | 'featured'
  | 'widgets'
  | 'decorations'
  | 'badges';

export interface FeaturedShelfSection {
  widget: ProfileWidgetItem;
  kind: 'featured_photos' | 'featured_albums' | 'custom_text';
}

/**
 * Returns earned achievement badges eligible for compact display in the profile header.
 * Never fabricates or exposes unearned badges in the header bar.
 */
export function resolveHeaderEarnedBadges(
  customization: ResolvedProfileCustomization,
  maxCount = 3
): EvaluatedAchievementBadge[] {
  if (!customization.showBadges) return [];
  return customization.badges.filter((b) => b.earned).slice(0, Math.max(0, maxCount));
}

/**
 * Determines whether a custom_text widget should be pinned on the Featured Shelf
 * (above the profile tabs) rather than rendered inside the About tab.
 * Ensures zero duplicate rendering across Featured Shelf and About tab.
 */
export function isCustomTextPinnedToShelf(layoutId: ProfileLayoutId): boolean {
  return layoutId === 'creator' || layoutId === 'editorial';
}

/**
 * Resolves the optional Featured Shelf sections shown between Highlights and Profile Tabs.
 * Strictly hides empty sections (0 featured strips, 0 featured albums, blank custom notes)
 * identically in both the Customization Studio preview and the saved profile.
 */
export function resolveFeaturedShelfSections(
  customization: ResolvedProfileCustomization,
  layoutId: ProfileLayoutId
): FeaturedShelfSection[] {
  const enabled = [...customization.widgets]
    .filter((w) => w.enabled)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const sections: FeaturedShelfSection[] = [];
  const pinCustomText = isCustomTextPinnedToShelf(layoutId);
  let pinnedCustomCount = 0;

  for (const widget of enabled) {
    if (widget.widgetType === 'featured_photos') {
      if (customization.featuredPhotos.length > 0) {
        sections.push({ widget, kind: 'featured_photos' });
      }
    } else if (widget.widgetType === 'featured_albums') {
      if (customization.featuredAlbums.length > 0) {
        sections.push({ widget, kind: 'featured_albums' });
      }
    } else if (widget.widgetType === 'custom_text' && pinCustomText && pinnedCustomCount === 0) {
      if ((widget.config.body ?? '').trim().length > 0) {
        sections.push({ widget, kind: 'custom_text' });
        pinnedCustomCount += 1;
      }
    }
  }

  const priorityOrder: Record<ProfileLayoutId, Array<FeaturedShelfSection['kind']>> = {
    classic: ['featured_photos', 'featured_albums', 'custom_text'],
    editorial: ['featured_photos', 'custom_text', 'featured_albums'],
    scrapbook: ['featured_photos', 'featured_albums', 'custom_text'],
    gallery: ['featured_albums', 'featured_photos', 'custom_text'],
    creator: ['custom_text', 'featured_photos', 'featured_albums'],
  };

  const order = priorityOrder[layoutId] ?? priorityOrder.classic;
  return [...sections].sort((a, b) => {
    const ai = order.indexOf(a.kind);
    const bi = order.indexOf(b.kind);
    if (ai !== bi) return ai - bi;
    return a.widget.sortOrder - b.widget.sortOrder;
  });
}

/**
 * Resolves the ordered list of information-heavy widgets rendered inside the `About` tab.
 * Respects widget enabled state, user ordering, non-empty content rules, and prevents
 * duplicating any Custom Text card already pinned on the Featured Shelf.
 */
export function resolveAboutTabWidgets(
  customization: ResolvedProfileCustomization,
  layoutId: ProfileLayoutId,
  options: { isOwnProfile: boolean }
): ProfileWidgetItem[] {
  const shelfIds = new Set(
    resolveFeaturedShelfSections(customization, layoutId).map((s) => s.widget.id)
  );
  const earnedBadgesCount = customization.badges.filter((b) => b.earned).length;

  return [...customization.widgets]
    .filter((widget) => {
      if (!widget.enabled) return false;
      if (shelfIds.has(widget.id)) return false;

      switch (widget.widgetType) {
        case 'featured_photos':
        case 'featured_albums':
          return false;
        case 'about_me':
        case 'interests':
        case 'profile_stats':
          return true;
        case 'favorite_memories':
          return customization.favoriteMemories.length > 0;
        case 'achievement_badges':
          if (!customization.showBadges) return false;
          return options.isOwnProfile ? customization.badges.length > 0 : earnedBadgesCount > 0;
        case 'custom_text':
          return (widget.config.body ?? '').trim().length > 0;
        default:
          return false;
      }
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Determines whether the Highlights row should be displayed.
 * Hides empty highlight rows for visitors and inside the Studio preview when 0 highlights exist,
 * while keeping the "+ New" creation affordance on the owner's live profile.
 */
export function shouldShowHighlightsRow(params: {
  highlightsCount: number;
  canAddHighlight: boolean;
}): boolean {
  return params.highlightsCount > 0 || params.canAddHighlight;
}

/**
 * Returns the most relevant preview tab when a user switches tool categories
 * in Profile Customization Studio. Users can still manually click any tab at any time.
 */
export function getRecommendedPreviewTabForStudioCategory(
  category: StudioToolCategory
): OwnProfileTabId {
  if (category === 'widgets' || category === 'badges') {
    return 'about';
  }
  return 'strips';
}

/**
 * Shared theme token overrides so every nested component (header, highlights,
 * featured shelf, tabs, photo grid, empty states, About cards) inherits the
 * active profile theme from a single authoritative token map.
 */
export function buildProfileThemeCssVars(
  theme: ProfileThemeDefinition
): Record<string, string> {
  return {
    '--color-ink': theme.ink,
    '--color-ink-secondary': theme.inkSecondary,
    '--color-muted': theme.muted,
    '--color-surface': theme.surfaceBg,
    '--color-subtle': theme.subtleBg,
    '--color-canvas': theme.canvasBg,
    '--color-hairline': theme.border,
    '--color-hairline-strong': theme.border,
    '--profile-accent': theme.accent,
    '--profile-accent-ink': theme.accentInk,
  };
}

export function getProfilePatternStyle(
  theme: ProfileThemeDefinition
): Record<string, string> {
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
        backgroundImage: 'radial-gradient(rgba(147, 197, 253, 0.16) 1px, transparent 1px)',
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

export function getProfileCardRadiusClass(theme: ProfileThemeDefinition): string {
  if (theme.cardStyle === 'hairline') return 'rounded-md';
  if (theme.cardStyle === 'soft' || theme.cardStyle === 'scrapbook') return 'rounded-2xl';
  return 'rounded-xl';
}

export function getWidgetAppearanceStyle(
  theme: ProfileThemeDefinition,
  appearance: WidgetAppearance
): Record<string, string> {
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

/**
 * Returns banner height Tailwind classes tailored to the selected layout template
 * and preview viewport mode.
 */
export function getBannerHeightClass(
  layoutId: ProfileLayoutId,
  isMobilePreview: boolean
): string {
  if (isMobilePreview) {
    if (layoutId === 'editorial') return 'h-40';
    if (layoutId === 'scrapbook') return 'h-36';
    return 'h-28';
  }
  if (layoutId === 'editorial') return 'h-48 sm:h-60';
  if (layoutId === 'scrapbook') return 'h-44 sm:h-52';
  if (layoutId === 'gallery') return 'h-36 sm:h-44';
  return 'h-36 sm:h-48';
}
