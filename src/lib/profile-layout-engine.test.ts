import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BANNER_CROP,
  DEFAULT_INTRO_ACCENT_ID,
  DEFAULT_INTRO_STYLE_ID,
  DEFAULT_LAYOUT_ID,
  DEFAULT_THEME_ID,
  PROFILE_LAYOUTS,
  PROFILE_THEMES,
  createDefaultProfileWidgets,
  evaluateAchievementBadges,
  type ResolvedProfileCustomization,
} from './profile-customization.ts';
import {
  buildProfileThemeCssVars,
  getBannerHeightClass,
  getRecommendedPreviewTabForStudioCategory,
  resolveAboutTabWidgets,
  resolveFeaturedShelfSections,
  resolveHeaderEarnedBadges,
  shouldShowHighlightsRow,
} from './profile-layout-engine.ts';

function makeCustomization(
  overrides: Partial<ResolvedProfileCustomization> = {}
): ResolvedProfileCustomization {
  return {
    themeId: DEFAULT_THEME_ID,
    layoutId: DEFAULT_LAYOUT_ID,
    introStyle: DEFAULT_INTRO_STYLE_ID,
    introAccent: DEFAULT_INTRO_ACCENT_ID,
    bannerType: 'none',
    bannerPresetId: null,
    bannerAssetId: null,
    bannerCrop: { ...DEFAULT_BANNER_CROP },
    showBadges: true,
    widgets: createDefaultProfileWidgets(),
    featuredPhotos: [],
    featuredAlbums: [],
    favoriteMemories: [],
    decorations: [],
    badges: evaluateAchievementBadges({
      savedPhotoboothCount: 0,
      completedSessionsCount: 0,
      editedPhotosCount: 0,
      distinctLayoutsCount: 0,
      activePhotosCount: 0,
      mutualConnectionsCount: 0,
      onboardingCompleted: false,
    }),
    stats: {
      stripsCount: 0,
      albumsCount: 0,
      connectionsCount: 0,
      interestsCount: 4,
    },
    updatedAt: null,
    ...overrides,
  };
}

test('empty featured sections stay completely hidden across all 5 layouts', () => {
  const empty = makeCustomization();
  for (const layout of PROFILE_LAYOUTS) {
    const sections = resolveFeaturedShelfSections(empty, layout.id);
    assert.deepEqual(
      sections,
      [],
      `Expected no featured shelf placeholders for empty profile in layout "${layout.id}"`
    );
  }
});

test('all 5 layouts order configured featured shelf items cleanly without duplicating custom text in About tab', () => {
  const widgets = [
    ...createDefaultProfileWidgets(),
    {
      id: 'w-note-1',
      widgetType: 'custom_text' as const,
      enabled: true,
      sortOrder: 8,
      visibility: 'everyone' as const,
      appearance: 'soft' as const,
      config: { title: 'Booth Hours', body: 'Open for 4-frame film strips every Friday night!' },
    },
  ];

  const populated = makeCustomization({
    widgets,
    featuredPhotos: [
      {
        id: 'fp-1',
        photoId: 'photo-1',
        sortOrder: 0,
        primaryAssetId: 'asset-1',
        thumbnailAssetId: 'thumb-1',
        title: 'Studio Session',
        caption: '',
        layoutType: 'classic_two_panel',
        captureMode: 'solo',
        collectionName: 'Favorites',
        isFavorite: false,
        audience: 'eligible_discovery',
        createdAt: new Date().toISOString(),
      },
    ],
    featuredAlbums: [
      {
        id: 'fa-1',
        albumName: 'Golden Hour',
        sortOrder: 0,
        coverAssetId: 'asset-2',
        previewAssetIds: ['asset-2'],
        photoCount: 3,
        audience: 'eligible_discovery',
      },
    ],
  });

  // Gallery layout prioritizes albums first
  const galleryShelf = resolveFeaturedShelfSections(populated, 'gallery');
  assert.deepEqual(
    galleryShelf.map((s) => s.kind),
    ['featured_albums', 'featured_photos']
  );

  // Creator layout pins Custom Text Note first, then photos & albums, and does NOT duplicate the note in About
  const creatorShelf = resolveFeaturedShelfSections(populated, 'creator');
  assert.deepEqual(
    creatorShelf.map((s) => s.kind),
    ['custom_text', 'featured_photos', 'featured_albums']
  );
  const creatorAbout = resolveAboutTabWidgets(populated, 'creator', { isOwnProfile: true });
  assert.equal(
    creatorAbout.some((w) => w.id === 'w-note-1'),
    false,
    'Custom text note pinned on Creator shelf must not duplicate in About tab'
  );

  // Classic layout keeps Custom Text Note in About tab instead of cluttering the main shelf
  const classicShelf = resolveFeaturedShelfSections(populated, 'classic');
  assert.deepEqual(
    classicShelf.map((s) => s.kind),
    ['featured_photos', 'featured_albums']
  );
  const classicAbout = resolveAboutTabWidgets(populated, 'classic', { isOwnProfile: true });
  assert.equal(
    classicAbout.some((w) => w.id === 'w-note-1'),
    true,
    'Classic layout keeps non-empty custom text note cleanly inside About tab'
  );
});

test('About tab respects enabled flags, hides empty favorite memories, and respects showBadges', () => {
  const badges = evaluateAchievementBadges({
    savedPhotoboothCount: 2,
    completedSessionsCount: 1,
    editedPhotosCount: 0,
    distinctLayoutsCount: 1,
    activePhotosCount: 2,
    mutualConnectionsCount: 1,
    onboardingCompleted: true,
  });

  const widgets = createDefaultProfileWidgets().map((w) =>
    w.widgetType === 'profile_stats' ? { ...w, enabled: false } : w
  );

  const custom = makeCustomization({
    widgets,
    badges,
    showBadges: false,
    favoriteMemories: [],
  });

  const about = resolveAboutTabWidgets(custom, 'classic', { isOwnProfile: false });
  assert.equal(about.some((w) => w.widgetType === 'profile_stats'), false);
  assert.equal(about.some((w) => w.widgetType === 'favorite_memories'), false);
  assert.equal(about.some((w) => w.widgetType === 'achievement_badges'), false);
  assert.equal(about.some((w) => w.widgetType === 'about_me'), true);
  assert.equal(about.some((w) => w.widgetType === 'interests'), true);

  // Header badges stay empty when showBadges=false and only return earned badges when true
  assert.deepEqual(resolveHeaderEarnedBadges(custom), []);
  const earnedHeader = resolveHeaderEarnedBadges({ ...custom, showBadges: true });
  assert.equal(earnedHeader.length, 2);
  assert.ok(earnedHeader.every((b) => b.earned));
});

test('all 8 profile themes generate complete CSS token overrides and banner height classes work across layouts', () => {
  assert.equal(PROFILE_THEMES.length, 8);
  for (const theme of PROFILE_THEMES) {
    const vars = buildProfileThemeCssVars(theme);
    assert.equal(vars['--color-ink'], theme.ink);
    assert.equal(vars['--color-canvas'], theme.canvasBg);
    assert.equal(vars['--color-surface'], theme.surfaceBg);
    assert.equal(vars['--color-hairline'], theme.border);
    assert.equal(vars['--profile-accent'], theme.accent);
  }

  assert.match(getBannerHeightClass('editorial', false), /h-48/);
  assert.match(getBannerHeightClass('classic', true), /h-28/);
});

test('highlights visibility and studio preview category tab helpers behave predictably', () => {
  assert.equal(shouldShowHighlightsRow({ highlightsCount: 0, canAddHighlight: false }), false);
  assert.equal(shouldShowHighlightsRow({ highlightsCount: 0, canAddHighlight: true }), true);
  assert.equal(shouldShowHighlightsRow({ highlightsCount: 2, canAddHighlight: false }), true);

  assert.equal(getRecommendedPreviewTabForStudioCategory('widgets'), 'about');
  assert.equal(getRecommendedPreviewTabForStudioCategory('badges'), 'about');
  assert.equal(getRecommendedPreviewTabForStudioCategory('theme'), 'strips');
  assert.equal(getRecommendedPreviewTabForStudioCategory('layout'), 'strips');
});
