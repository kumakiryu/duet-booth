import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canonicalConnectionPair,
  compareDiscoveryBySort,
  compareDiscoveryCandidates,
  computeCompatibility,
  decodeDiscoveryCursor,
  encodeDiscoveryCursor,
  evaluateRequestTransition,
  isAfterDiscoveryCursor,
  validateBlockReason,
  validateReportPayload,
  validateRequestNote,
} from './discovery.ts';

test('canonicalConnectionPair always produces lexicographic ordering and rejects self-pair', () => {
  const p1 = canonicalConnectionPair(
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  );
  const p2 = canonicalConnectionPair(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
  );
  assert.deepEqual(p1, p2);
  assert.equal(p1.userAId, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
  assert.equal(p1.userBId, 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');

  assert.throws(() =>
    canonicalConnectionPair(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    )
  );
});

test('computeCompatibility calculates deterministic scores from real shared attributes only', () => {
  const exact = computeCompatibility(
    {
      interestIds: ['i1', 'i2', 'i3'],
      preferredBoothModes: ['four_frame_strip', 'polaroid'],
      connectionIntent: 'photo_buddies',
    },
    {
      interestIds: ['i1', 'i2', 'i3'],
      preferredBoothModes: ['four_frame_strip', 'polaroid'],
      connectionIntent: 'photo_buddies',
    }
  );
  assert.equal(exact.score, 100);
  assert.equal(exact.sharedInterestIds.length, 3);
  assert.equal(exact.sharedBoothModes.length, 2);
  assert.equal(exact.intentMatch, true);

  const zero = computeCompatibility(
    {
      interestIds: ['i1', 'i2', 'i3'],
      preferredBoothModes: ['four_frame_strip'],
      connectionIntent: 'photo_buddies',
    },
    {
      interestIds: ['i4', 'i5', 'i6'],
      preferredBoothModes: ['collage'],
      connectionIntent: 'make_friends',
    }
  );
  assert.equal(zero.score, 0);
  assert.deepEqual(zero.sharedInterestIds, []);
  assert.deepEqual(zero.reasons, []);

  // Partial overlap: 2 of 4 union interests (0.5 * 65 = 32.5) + 0 modes + intent match (15) = 47.5 -> 48
  const partial = computeCompatibility(
    {
      interestIds: ['i1', 'i2', 'i3'],
      preferredBoothModes: ['polaroid'],
      connectionIntent: 'creative_hangout',
    },
    {
      interestIds: ['i2', 'i3', 'i4'],
      preferredBoothModes: ['collage'],
      connectionIntent: 'creative_hangout',
    }
  );
  assert.equal(partial.score, 48);
  assert.deepEqual(partial.sharedInterestIds.sort(), ['i2', 'i3']);
  assert.ok(partial.reasons.includes('2 shared interests'));
  assert.ok(partial.reasons.includes('Same connection intent'));
});

test('discovery sorting and cursor pagination remain deterministic without duplicates', () => {
  const candidates = [
    { compatibility: { score: 50, sharedInterestIds: ['a', 'b'] }, profile: { username: 'zara' } },
    { compatibility: { score: 80, sharedInterestIds: ['a', 'b', 'c'] }, profile: { username: 'alex' } },
    { compatibility: { score: 50, sharedInterestIds: ['a', 'b'] }, profile: { username: 'bella' } },
    { compatibility: { score: 50, sharedInterestIds: ['a'] }, profile: { username: 'carol' } },
  ].sort(compareDiscoveryCandidates);

  assert.deepEqual(
    candidates.map((c) => c.profile.username),
    ['alex', 'bella', 'zara', 'carol']
  );

  const cursorStr = encodeDiscoveryCursor(candidates[1]); // bella
  const decoded = decodeDiscoveryCursor(cursorStr);
  assert.ok(decoded);
  const page2 = candidates.filter((c) => isAfterDiscoveryCursor(c, decoded!));
  assert.deepEqual(
    page2.map((c) => c.profile.username),
    ['zara', 'carol']
  );
  assert.equal(decodeDiscoveryCursor('not-valid-base64!'), null);

  const liveCandidates = [
    {
      compatibility: { score: 90, sharedInterestIds: ['a', 'b'] },
      profile: { username: 'older_offline' },
      isOnlineNow: false,
      joinedAt: '2025-01-01T00:00:00.000Z',
    },
    {
      compatibility: { score: 40, sharedInterestIds: ['a'] },
      profile: { username: 'live_member' },
      isOnlineNow: true,
      joinedAt: '2025-02-01T00:00:00.000Z',
    },
    {
      compatibility: { score: 60, sharedInterestIds: ['a'] },
      profile: { username: 'newest_offline' },
      isOnlineNow: false,
      joinedAt: '2025-06-01T00:00:00.000Z',
    },
  ];

  const byOnline = [...liveCandidates].sort((a, b) => compareDiscoveryBySort(a, b, 'online_first'));
  assert.equal(byOnline[0].profile.username, 'live_member');
  assert.equal(byOnline[1].profile.username, 'older_offline');

  const byNewest = [...liveCandidates].sort((a, b) => compareDiscoveryBySort(a, b, 'newest'));
  assert.equal(byNewest[0].profile.username, 'newest_offline');
  assert.equal(byNewest[1].profile.username, 'live_member');

  const sortCursor = decodeDiscoveryCursor(
    encodeDiscoveryCursor(byOnline[0], { sort: 'online_first', nextOffset: 1 })
  );
  assert.equal(sortCursor?.m, 'online_first');
  assert.equal(sortCursor?.o, 1);
});

test('evaluateRequestTransition enforces sender/recipient roles and valid pending state transitions', () => {
  assert.equal(evaluateRequestTransition('pending', 'accept', 'recipient').allowed, true);
  assert.equal(evaluateRequestTransition('pending', 'decline', 'recipient').allowed, true);
  assert.equal(evaluateRequestTransition('pending', 'cancel', 'sender').allowed, true);

  assert.equal(evaluateRequestTransition('pending', 'accept', 'sender').code, 'FORBIDDEN');
  assert.equal(evaluateRequestTransition('pending', 'cancel', 'recipient').code, 'FORBIDDEN');
  assert.equal(evaluateRequestTransition('pending', 'accept', 'none').code, 'FORBIDDEN');

  assert.equal(
    evaluateRequestTransition('accepted', 'decline', 'recipient').code,
    'INVALID_STATE_TRANSITION'
  );
  assert.equal(
    evaluateRequestTransition('declined', 'accept', 'recipient').code,
    'INVALID_STATE_TRANSITION'
  );
  assert.equal(
    evaluateRequestTransition('expired', 'accept', 'recipient').code,
    'REQUEST_EXPIRED'
  );
});

test('request note, block reason, and report payload validators enforce boundaries', () => {
  assert.equal(validateRequestNote('Hey! Love 35mm strips.').valid, true);
  assert.equal(validateRequestNote('x'.repeat(201)).valid, false);
  assert.equal(validateBlockReason('Spam messages').valid, true);
  assert.equal(validateBlockReason('x'.repeat(241)).valid, false);

  assert.equal(
    validateReportPayload({ category: 'harassment', details: 'Unwanted messages', alsoBlock: true })
      .valid,
    true
  );
  assert.equal(
    validateReportPayload({ category: 'made_up_category', details: 'Test' }).valid,
    false
  );
  assert.equal(
    validateReportPayload({ category: 'spam', details: 'a'.repeat(1001) }).valid,
    false
  );
});
