import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_LAYOUT_ID,
  DEFAULT_THEME_ID,
  PROFILE_DECORATIONS_CATALOG,
  PROFILE_LAYOUTS,
  PROFILE_THEMES,
  canViewerSeeFeaturedAudience,
  createDefaultProfileWidgets,
  evaluateAchievementBadges,
  filterVisibleWidgetsForViewer,
  isPhotoEligibleForProfileFeaturing,
  resolveProfileLayout,
  resolveProfileTheme,
  validateBannerCrop,
  validateDecorationsInput,
  validateFeaturedItemsInput,
  validateWidgetsInput,
} from './profile-customization.ts';

test('curated theme and layout catalogs include required options and safe fallbacks', () => {
  assert.equal(PROFILE_THEMES.length, 8);
  assert.equal(PROFILE_LAYOUTS.length, 5);
  assert.equal(resolveProfileTheme('darkroom').id, 'darkroom');
  assert.equal(resolveProfileTheme('invalid_theme_xyz').id, DEFAULT_THEME_ID);
  assert.equal(resolveProfileTheme(null).id, DEFAULT_THEME_ID);
  assert.equal(resolveProfileLayout('scrapbook').id, 'scrapbook');
  assert.equal(resolveProfileLayout('unknown_layout').id, DEFAULT_LAYOUT_ID);
});

test('widget validation rejects disallowed markup, unknown types, and over-length copy', () => {
  const valid = validateWidgetsInput([
    {
      id: 'w1',
      widgetType: 'about_me',
      enabled: true,
      visibility: 'everyone',
      appearance: 'elevated',
      config: {},
    },
    {
      id: 'w2',
      widgetType: 'custom_text',
      enabled: true,
      visibility: 'connections_only',
      appearance: 'soft',
      config: { title: 'My Booth Prompt', body: 'Always bring a funny pose.' },
    },
  ]);
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.length, 2);
    assert.equal(valid.value[1].config.title, 'My Booth Prompt');
  }

  const xssAttempt = validateWidgetsInput([
    {
      id: 'bad',
      widgetType: 'custom_text',
      enabled: true,
      visibility: 'everyone',
      appearance: 'default',
      config: { title: 'Note', body: '<script>alert(1)</script>' },
    },
  ]);
  assert.equal(xssAttempt.ok, false);
  if (!xssAttempt.ok) {
    assert.equal(xssAttempt.code, 'DISALLOWED_MARKUP');
  }

  const unknownWidget = validateWidgetsInput([
    { id: 'bad', widgetType: 'raw_html_embed', enabled: true },
  ]);
  assert.equal(unknownWidget.ok, false);

  const tooLong = validateWidgetsInput([
    {
      id: 'bad',
      widgetType: 'custom_text',
      enabled: true,
      config: { title: 'A'.repeat(61), body: 'Hello' },
    },
  ]);
  assert.equal(tooLong.ok, false);
});

test('widget visibility filtering enforces only_me and connections_only boundaries', () => {
  const defaults = createDefaultProfileWidgets().map((w) =>
    w.widgetType === 'profile_stats'
      ? { ...w, enabled: true, visibility: 'only_me' as const }
      : w.widgetType === 'favorite_memories'
        ? { ...w, enabled: true, visibility: 'connections_only' as const }
        : w,
  );

  const selfVisible = filterVisibleWidgetsForViewer(defaults, { isSelf: true, isConnection: false });
  assert.ok(selfVisible.some((w) => w.widgetType === 'profile_stats'));
  assert.ok(selfVisible.some((w) => w.widgetType === 'favorite_memories'));

  const connectionVisible = filterVisibleWidgetsForViewer(defaults, {
    isSelf: false,
    isConnection: true,
  });
  assert.ok(!connectionVisible.some((w) => w.widgetType === 'profile_stats'));
  assert.ok(connectionVisible.some((w) => w.widgetType === 'favorite_memories'));

  const strangerVisible = filterVisibleWidgetsForViewer(defaults, {
    isSelf: false,
    isConnection: false,
  });
  assert.ok(!strangerVisible.some((w) => w.widgetType === 'profile_stats'));
  assert.ok(!strangerVisible.some((w) => w.widgetType === 'favorite_memories'));
});

test('decoration validation enforces curated library, bounds, and rejects external URLs', () => {
  assert.ok(PROFILE_DECORATIONS_CATALOG.length >= 10);

  const valid = validateDecorationsInput([
    {
      id: 'd1',
      decorationId: 'film_roll',
      placement: 'banner',
      posX: 140,
      posY: -10,
      scale: 300,
      rotation: 90,
      zIndex: 5,
    },
  ]);
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value[0].posX, 96);
    assert.equal(valid.value[0].posY, 8);
    assert.equal(valid.value[0].scale, 200);
    assert.equal(valid.value[0].rotation, 45);
  }

  const externalUrlAttempt = validateDecorationsInput([
    {
      id: 'd2',
      decorationId: 'film_roll',
      url: 'https://evil.example/tracker.png',
    },
  ]);
  assert.equal(externalUrlAttempt.ok, false);

  const unapprovedId = validateDecorationsInput([{ id: 'd3', decorationId: 'custom_svg_inject' }]);
  assert.equal(unapprovedId.ok, false);
});

test('banner crop and featured items validation clamp and deduplicate safely', () => {
  assert.deepEqual(validateBannerCrop({ positionX: -20, positionY: 130, zoom: 500 }), {
    positionX: 0,
    positionY: 100,
    zoom: 250,
  });

  const validFeatured = validateFeaturedItemsInput([
    {
      itemType: 'photo',
      photoId: '11111111-1111-4111-8111-111111111111',
      audience: 'connections_only',
    },
    {
      itemType: 'photo',
      photoId: '11111111-1111-4111-8111-111111111111',
      audience: 'eligible_discovery',
    },
    {
      itemType: 'album',
      albumName: 'Night Out',
      audience: 'eligible_discovery',
    },
  ]);
  assert.equal(validFeatured.ok, true);
  if (validFeatured.ok) {
    assert.equal(validFeatured.value.length, 2);
    assert.equal(validFeatured.value[1].albumName, 'Night Out');
  }
});

test('server-side badge evaluation derives badges strictly from real activity facts', () => {
  const emptyBadges = evaluateAchievementBadges({
    savedPhotoboothCount: 0,
    completedSessionsCount: 0,
    editedPhotosCount: 0,
    distinctLayoutsCount: 0,
    activePhotosCount: 0,
    mutualConnectionsCount: 0,
    onboardingCompleted: true,
  });
  assert.equal(emptyBadges.filter((b) => b.earned).length, 0);

  const activeBadges = evaluateAchievementBadges({
    savedPhotoboothCount: 4,
    completedSessionsCount: 2,
    editedPhotosCount: 1,
    distinctLayoutsCount: 2,
    activePhotosCount: 6,
    mutualConnectionsCount: 2,
    onboardingCompleted: true,
  });
  assert.equal(activeBadges.filter((b) => b.earned).length, 5);
});

test('featured photo privacy rules protect dual-capture co-participants and hidden profiles', () => {
  assert.equal(
    canViewerSeeFeaturedAudience({
      audience: 'eligible_discovery',
      isSelf: false,
      isConnection: false,
      profileVisibility: 'connections_only',
    }),
    false,
  );
  assert.equal(
    canViewerSeeFeaturedAudience({
      audience: 'connections_only',
      isSelf: false,
      isConnection: true,
      profileVisibility: 'eligible_discovery',
    }),
    true,
  );

  // Dual capture photo with another participant cannot be viewed by unrelated stranger
  assert.equal(
    isPhotoEligibleForProfileFeaturing({
      deletionStatus: 'active',
      moderationStatus: 'active',
      captureMode: 'dual',
      coParticipantUserId: 'user-b',
      ownerUserId: 'user-a',
      viewerUserId: 'user-c',
      hasExplicitViewerShare: false,
    }),
    false,
  );

  // Depicted co-participant CAN view it
  assert.equal(
    isPhotoEligibleForProfileFeaturing({
      deletionStatus: 'active',
      moderationStatus: 'active',
      captureMode: 'dual',
      coParticipantUserId: 'user-b',
      ownerUserId: 'user-a',
      viewerUserId: 'user-b',
      hasExplicitViewerShare: false,
    }),
    true,
  );

  // Restricted or deleted photo is immediately blocked
  assert.equal(
    isPhotoEligibleForProfileFeaturing({
      deletionStatus: 'deleted',
      moderationStatus: 'active',
      captureMode: 'solo',
      coParticipantUserId: null,
      ownerUserId: 'user-a',
      viewerUserId: 'user-c',
    }),
    false,
  );
});
