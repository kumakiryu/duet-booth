import test from 'node:test';
import assert from 'node:assert/strict';
import { PRIMARY_NAV_ITEMS, matchRoute, normalizePathname } from './routes';

test('PRIMARY_NAV_ITEMS defines approved navigation destinations including Feed, Messages, and Creative Studio', () => {
  assert.deepEqual(
    PRIMARY_NAV_ITEMS.map((item) => item.label),
    [
      'Home',
      'Feed',
      'Discover',
      'Connections',
      'Messages',
      'Photobooth',
      'Creative Studio',
      'My Gallery',
      'Profile',
      'Settings',
    ]
  );
  assert.equal(
    PRIMARY_NAV_ITEMS.filter((item) => item.mobilePrimary).length,
    4,
    'mobile bottom bar must keep 4 primary destinations plus More button (5 columns)'
  );
});

test('normalizePathname cleans trailing slashes and duplicate separators', () => {
  assert.equal(normalizePathname('/'), '/');
  assert.equal(normalizePathname('/home/'), '/home');
  assert.equal(normalizePathname('/settings//privacy///'), '/settings/privacy');
  assert.equal(normalizePathname('/discover?tag=film#top'), '/discover');
});

test('matchRoute resolves all static screens with correct shell and activeNav', () => {
  const cases: Array<[string, string, string, string | null]> = [
    ['/', 'landing', 'landing', null],
    ['/register', 'register', 'auth', null],
    ['/login', 'login', 'auth', null],
    ['/onboarding', 'onboarding', 'auth', null],
    ['/home', 'home', 'app', 'home'],
    ['/feed', 'feed', 'app', 'feed'],
    ['/discover', 'discover', 'app', 'discover'],
    ['/connections', 'connections', 'app', 'connections'],
    ['/connections/requests', 'connection-requests', 'app', 'connections'],
    ['/messages', 'messages', 'app', 'messages'],
    ['/booth', 'photobooth', 'app', 'booth'],
    ['/booth/virtual', 'virtual-studio', 'app', 'booth'],
    ['/booth/setup', 'camera-setup', 'app', 'booth'],
    ['/booth/live', 'photobooth-live', 'app', 'booth'],
    ['/gallery', 'photo-gallery', 'app', 'gallery'],
    ['/profile', 'profile', 'app', 'profile'],
    ['/settings/profile/customize', 'profile-customize', 'app', 'profile'],
    ['/settings', 'settings', 'app', 'settings'],
    ['/settings/privacy', 'privacy-center', 'app', 'settings'],
    ['/safety', 'safety-center', 'app', 'settings'],
    ['/moderation', 'moderation', 'app', 'settings'],
    ['/admin', 'admin-overview', 'admin', null],
    ['/admin/users', 'admin-users', 'admin', null],
    ['/admin/staff', 'admin-staff', 'admin', null],
    ['/admin/moderation', 'admin-moderation', 'admin', null],
    ['/admin/analytics', 'admin-analytics', 'admin', null],
    ['/admin/health', 'admin-health', 'admin', null],
    ['/admin/audit', 'admin-audit', 'admin', null],
  ];

  for (const [path, expectedScreen, expectedShell, expectedNav] of cases) {
    const match = matchRoute(path);
    assert.equal(match.screen, expectedScreen, `screen mismatch for ${path}`);
    assert.equal(match.shell, expectedShell, `shell mismatch for ${path}`);
    assert.equal(match.activeNav, expectedNav, `activeNav mismatch for ${path}`);
  }
});

test('matchRoute extracts dynamic URL parameters and decodes URI components', () => {
  const sessionMatch = matchRoute('/session/sess-42');
  assert.equal(sessionMatch.screen, 'connection-session');
  assert.equal(sessionMatch.params.id, 'sess-42');
  assert.equal(sessionMatch.activeNav, 'connections');

  const messagesMatch = matchRoute('/messages/11111111-2222-3333-4444-555555555555');
  assert.equal(messagesMatch.screen, 'messages');
  assert.equal(messagesMatch.params.conversationId, '11111111-2222-3333-4444-555555555555');
  assert.equal(messagesMatch.activeNav, 'messages');

  const liveMatch = matchRoute('/booth/live/room%20alpha');
  assert.equal(liveMatch.screen, 'photobooth-live');
  assert.equal(liveMatch.params.id, 'room alpha');
  assert.equal(liveMatch.activeNav, 'booth');

  const studioMatch = matchRoute('/studio/strip-99', '?layout=polaroid');
  assert.equal(studioMatch.screen, 'photo-editor');
  assert.equal(studioMatch.params.photoSessionId, 'strip-99');
  assert.equal(studioMatch.searchParams.get('layout'), 'polaroid');

  const userProfileMatch = matchRoute('/u/maya_studio');
  assert.equal(userProfileMatch.screen, 'user-profile');
  assert.equal(userProfileMatch.params.username, 'maya_studio');
  assert.equal(userProfileMatch.activeNav, 'discover');
});

test('matchRoute returns not-found for unknown paths', () => {
  const unknown = matchRoute('/nonexistent/route');
  assert.equal(unknown.screen, 'not-found');
  assert.equal(unknown.definition, null);
  assert.equal(unknown.activeNav, null);
});
