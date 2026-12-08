import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PROFILE_VISIBILITY,
  evaluateAgeEligibility,
  projectPublicProfile,
  resolveDefaultProfileVisibility,
  validateAvatarUrl,
  validateBoothModes,
  validatePrivacyPatch,
  validateUsername,
  withOnboardingPrivacyDefaults,
} from './validation';

const REF_DATE = new Date(Date.UTC(2026, 10, 26)); // 2026-11-26

test('evaluateAgeEligibility allows exact 18th birthday and older', () => {
  const exact18 = evaluateAgeEligibility('2008-11-26', REF_DATE);
  assert.equal(exact18.valid, true);
  assert.equal(exact18.eligible18Plus, true);
  assert.equal(exact18.ageYears, 18);

  const adult = evaluateAgeEligibility('1998-04-12', REF_DATE);
  assert.equal(adult.valid, true);
  assert.equal(adult.eligible18Plus, true);
  assert.equal(adult.ageYears, 28);
});

test('evaluateAgeEligibility blocks one day before 18th birthday and younger', () => {
  const oneDayShort = evaluateAgeEligibility('2008-11-27', REF_DATE);
  assert.equal(oneDayShort.valid, true);
  assert.equal(oneDayShort.eligible18Plus, false);
  assert.equal(oneDayShort.ageYears, 17);

  const child = evaluateAgeEligibility('2013-02-14', REF_DATE);
  assert.equal(child.valid, true);
  assert.equal(child.eligible18Plus, false);
});

test('evaluateAgeEligibility rejects impossible and future calendar dates', () => {
  const invalidLeap = evaluateAgeEligibility('2005-02-29', REF_DATE);
  assert.equal(invalidLeap.valid, false);

  const future = evaluateAgeEligibility('2027-01-01', REF_DATE);
  assert.equal(future.valid, false);
});

test('validateUsername enforces lowercase alphanumeric/underscore format and blocks reserved words', () => {
  const ok = validateUsername('  @Maya_Film35  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.normalized, 'maya_film35');

  assert.equal(validateUsername('ab').valid, false);
  assert.equal(validateUsername('_leading').valid, false);
  assert.equal(validateUsername('double__under').valid, false);
  assert.equal(validateUsername('bad-hyphen').valid, false);
  assert.equal(validateUsername('admin').valid, false);
  assert.equal(validateUsername('duetbooth').valid, false);
});

test('validateAvatarUrl strictly blocks javascript:, data:, and http: schemes', () => {
  assert.equal(validateAvatarUrl('https://lh3.googleusercontent.com/a/photo').valid, true);
  assert.equal(validateAvatarUrl(null).valid, true);
  assert.equal(validateAvatarUrl('javascript:alert(1)').valid, false);
  assert.equal(validateAvatarUrl('data:image/svg+xml,<svg/>').valid, false);
  assert.equal(validateAvatarUrl('http://insecure.example.com/a.jpg').valid, false);
});

test('validateBoothModes and validatePrivacyPatch reject arbitrary values', () => {
  assert.equal(validateBoothModes(['four_frame_strip', 'polaroid']).valid, true);
  assert.equal(validateBoothModes(['unknown_mode']).valid, false);

  const validPrivacy = validatePrivacyPatch({
    profileVisibility: 'connections_only',
    photoRetentionDays: 90,
    defaultMicMuted: true,
  });
  assert.equal(validPrivacy.valid, true);
  assert.equal(validPrivacy.patch.photoRetentionDays, 90);

  const invalidRetention = validatePrivacyPatch({ photoRetentionDays: 7 });
  assert.equal(invalidRetention.valid, false);
});

test('profile visibility defaults to Everyone in Discover (eligible_discovery) when omitted', () => {
  assert.equal(DEFAULT_PROFILE_VISIBILITY, 'eligible_discovery');
  assert.equal(resolveDefaultProfileVisibility(undefined), 'eligible_discovery');
  assert.equal(resolveDefaultProfileVisibility(null), 'eligible_discovery');
  assert.equal(resolveDefaultProfileVisibility(''), 'eligible_discovery');
  assert.equal(resolveDefaultProfileVisibility('connections_only'), 'connections_only');
  assert.equal(resolveDefaultProfileVisibility('hidden'), 'hidden');

  const defaultedOnboarding = withOnboardingPrivacyDefaults({});
  assert.equal(defaultedOnboarding.profileVisibility, 'eligible_discovery');

  const explicitOnboarding = withOnboardingPrivacyDefaults({
    profileVisibility: 'hidden',
    defaultMicMuted: false,
  });
  assert.equal(explicitOnboarding.profileVisibility, 'hidden');
  assert.equal(explicitOnboarding.defaultMicMuted, false);
});

test('projectPublicProfile masks online status per privacy policy and omits private fields', () => {
  const baseProfile = {
    username: 'sara_analog',
    displayName: 'Sara Lin',
    bio: '35mm portraits and espresso.',
    avatarUrl: null,
    preferredBoothModes: ['four_frame_strip'],
    connectionIntent: 'photo_buddies',
    availabilityStatus: 'online',
  };

  const nonConnectionView = projectPublicProfile({
    profile: baseProfile,
    privacy: { showOnlineStatus: 'connections_only' },
    interests: [{ id: '1', slug: 'analog-film', label: 'Analog Film', category: 'Photography & Film' }],
    viewerIsConnection: false,
  });
  assert.equal(nonConnectionView.availabilityStatus, null);
  assert.equal('email' in nonConnectionView, false);
  assert.equal('dateOfBirth' in nonConnectionView, false);

  const connectionView = projectPublicProfile({
    profile: baseProfile,
    privacy: { showOnlineStatus: 'connections_only' },
    interests: [],
    viewerIsConnection: true,
  });
  assert.equal(connectionView.availabilityStatus, 'online');
});
