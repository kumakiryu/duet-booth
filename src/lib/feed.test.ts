import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNotificationDedupKey,
  canDeleteComment,
  canEditComment,
  canEmitActivityEvent,
  canViewerSeeFeedPost,
  clampFeedLimit,
  decodeKeysetCursor,
  deduplicateOrderedItems,
  encodeKeysetCursor,
  evaluatePhotoPublishEligibility,
  shouldDeliverFeedNotification,
  validateCommentBody,
  validateFeedFilter,
  validatePostAudience,
  validatePostCaption,
} from './feed';

const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';
const POST_1 = '33333333-3333-4333-8333-333333333333';
const COMMENT_1 = '44444444-4444-4444-8444-444444444444';

test('validatePostCaption accepts plain text and rejects HTML/script/oversized captions', () => {
  assert.deepEqual(validatePostCaption(undefined), { valid: true, value: '' });
  assert.deepEqual(validatePostCaption('  Golden hour strip from studio!  '), {
    valid: true,
    value: 'Golden hour strip from studio!',
  });
  assert.equal(validatePostCaption('<script>alert(1)</script>').valid, false);
  assert.equal(validatePostCaption('Hello <b>world</b>').valid, false);
  assert.equal(validatePostCaption('a'.repeat(501)).valid, false);
  assert.equal(validatePostCaption('bad\u0000char').valid, false);
});

test('validateCommentBody requires non-empty plain text and blocks markup', () => {
  assert.equal(validateCommentBody('').valid, false);
  assert.equal(validateCommentBody('   ').valid, false);
  assert.deepEqual(validateCommentBody('  Love this vintage strip! '), {
    valid: true,
    value: 'Love this vintage strip!',
  });
  assert.equal(validateCommentBody('<img src=x onerror=alert(1)>').valid, false);
  assert.equal(validateCommentBody('javascript:alert(1)').valid, false);
  assert.equal(validateCommentBody('x'.repeat(501)).valid, false);
});

test('validatePostAudience and validateFeedFilter enforce allowed enums with safe defaults', () => {
  assert.deepEqual(validatePostAudience(undefined), { valid: true, value: 'connections_only' });
  assert.deepEqual(validatePostAudience('everyone'), { valid: true, value: 'everyone' });
  assert.deepEqual(validatePostAudience('only_me'), { valid: true, value: 'only_me' });
  assert.equal(validatePostAudience('public_world').valid, false);

  assert.equal(validateFeedFilter('connections'), 'connections');
  assert.equal(validateFeedFilter('mine'), 'mine');
  assert.equal(validateFeedFilter('invalid'), 'all');
  assert.equal(clampFeedLimit(100), 30);
  assert.equal(clampFeedLimit(0), 15);
});

test('keyset cursor encodes and decodes cleanly and rejects tampered cursors', () => {
  const ts = new Date('2026-12-01T10:15:30.000Z');
  const encoded = encodeKeysetCursor(ts, POST_1);
  const decoded = decodeKeysetCursor(encoded);
  assert.deepEqual(decoded, { createdAt: '2026-12-01T10:15:30.000Z', id: POST_1 });

  assert.equal(decodeKeysetCursor('not-valid-base64!'), null);
  assert.equal(decodeKeysetCursor(''), null);
  assert.equal(decodeKeysetCursor(Buffer.from(JSON.stringify({ t: 'bad', id: POST_1 })).toString('base64url')), null);
  assert.equal(decodeKeysetCursor(Buffer.from(JSON.stringify({ t: ts.toISOString(), id: 'not-uuid' })).toString('base64url')), null);
});

test('evaluatePhotoPublishEligibility enforces ownership, media status, dual consent, and hidden profile guard', () => {
  const base = {
    ownerUserId: USER_A,
    actorUserId: USER_A,
    deletionStatus: 'active',
    moderationStatus: 'active',
    captureMode: 'solo',
    coParticipantUserId: null,
    coParticipantConsentApproved: false,
    audience: 'connections_only' as const,
    authorProfileVisibility: 'eligible_discovery',
  };

  assert.equal(evaluatePhotoPublishEligibility(base).allowed, true);

  // Wrong owner
  assert.equal(
    evaluatePhotoPublishEligibility({ ...base, actorUserId: USER_B }).code,
    'PHOTO_OWNERSHIP_REQUIRED'
  );

  // Deleted or restricted media
  assert.equal(
    evaluatePhotoPublishEligibility({ ...base, deletionStatus: 'deleted' }).code,
    'PHOTO_DELETED'
  );
  assert.equal(
    evaluatePhotoPublishEligibility({ ...base, moderationStatus: 'restricted' }).code,
    'PHOTO_RESTRICTED'
  );

  // Dual capture without co-participant consent rejected; approved allowed
  assert.equal(
    evaluatePhotoPublishEligibility({
      ...base,
      captureMode: 'dual',
      coParticipantUserId: USER_B,
      coParticipantConsentApproved: false,
    }).code,
    'DUAL_CONSENT_REQUIRED'
  );
  assert.equal(
    evaluatePhotoPublishEligibility({
      ...base,
      captureMode: 'dual',
      coParticipantUserId: USER_B,
      coParticipantConsentApproved: true,
    }).allowed,
    true
  );

  // Hidden profile cannot publish 'everyone' posts
  assert.equal(
    evaluatePhotoPublishEligibility({
      ...base,
      audience: 'everyone',
      authorProfileVisibility: 'hidden',
    }).code,
    'HIDDEN_PROFILE_PUBLIC_POST_DISALLOWED'
  );
  assert.equal(
    evaluatePhotoPublishEligibility({
      ...base,
      audience: 'connections_only',
      authorProfileVisibility: 'hidden',
    }).allowed,
    true
  );
});

test('canViewerSeeFeedPost enforces audience, blocks, moderation, deletion, and dual consent', () => {
  const base = {
    audience: 'connections_only' as const,
    isAuthor: false,
    isConnection: true,
    isBlocked: false,
    authorAccountStatus: 'active',
    authorProfileVisibility: 'eligible_discovery',
    postModerationStatus: 'active',
    postDeletedAt: null,
    photoDeletionStatus: 'active',
    photoModerationStatus: 'active',
    photoDualConsentValid: true,
  };

  assert.equal(canViewerSeeFeedPost(base), true);
  assert.equal(canViewerSeeFeedPost({ ...base, isConnection: false }), false);
  assert.equal(canViewerSeeFeedPost({ ...base, audience: 'everyone', isConnection: false }), true);
  assert.equal(
    canViewerSeeFeedPost({
      ...base,
      audience: 'everyone',
      isConnection: false,
      authorProfileVisibility: 'connections_only',
    }),
    false
  );
  assert.equal(canViewerSeeFeedPost({ ...base, audience: 'only_me', isConnection: true }), false);
  assert.equal(canViewerSeeFeedPost({ ...base, audience: 'only_me', isAuthor: true }), true);
  assert.equal(canViewerSeeFeedPost({ ...base, isBlocked: true }), false);
  assert.equal(canViewerSeeFeedPost({ ...base, postModerationStatus: 'restricted' }), false);
  assert.equal(canViewerSeeFeedPost({ ...base, postModerationStatus: 'restricted', isAuthor: true }), false);
  assert.equal(canViewerSeeFeedPost({ ...base, photoModerationStatus: 'restricted' }), false);
  assert.equal(canViewerSeeFeedPost({ ...base, photoDeletionStatus: 'deleted' }), false);
  assert.equal(canViewerSeeFeedPost({ ...base, photoDualConsentValid: false }), false);
  assert.equal(canViewerSeeFeedPost({ ...base, authorAccountStatus: 'suspended' }), false);
});

test('comment edit window and delete authorization rules work correctly', () => {
  const now = new Date('2026-12-01T12:00:00.000Z');
  const recent = new Date('2026-12-01T11:55:00.000Z');
  const stale = new Date('2026-12-01T11:40:00.000Z');

  assert.equal(
    canEditComment({
      actorUserId: USER_A,
      commentAuthorUserId: USER_A,
      commentDeletedAt: null,
      commentModerationStatus: 'active',
      createdAt: recent,
      now,
    }).allowed,
    true
  );

  assert.equal(
    canEditComment({
      actorUserId: USER_A,
      commentAuthorUserId: USER_A,
      commentDeletedAt: null,
      commentModerationStatus: 'active',
      createdAt: stale,
      now,
    }).code,
    'EDIT_WINDOW_EXPIRED'
  );

  assert.equal(
    canDeleteComment({
      actorUserId: USER_B,
      actorRole: 'member',
      commentAuthorUserId: USER_A,
      postAuthorUserId: USER_B,
    }),
    true
  );
  assert.equal(
    canDeleteComment({
      actorUserId: '55555555-5555-4555-8555-555555555555',
      actorRole: 'moderator',
      commentAuthorUserId: USER_A,
      postAuthorUserId: USER_B,
    }),
    true
  );
  assert.equal(
    canDeleteComment({
      actorUserId: '55555555-5555-4555-8555-555555555555',
      actorRole: 'member',
      commentAuthorUserId: USER_A,
      postAuthorUserId: USER_B,
    }),
    false
  );
});

test('notification delivery, deduplication keys, activity emission, and list dedup work cleanly', () => {
  assert.equal(
    canEmitActivityEvent({
      showActivityInFeed: true,
      audience: 'only_me',
      profileVisibility: 'eligible_discovery',
    }),
    false
  );
  assert.equal(
    canEmitActivityEvent({
      showActivityInFeed: false,
      audience: 'connections_only',
      profileVisibility: 'eligible_discovery',
    }),
    false
  );
  assert.equal(
    canEmitActivityEvent({
      showActivityInFeed: true,
      audience: 'connections_only',
      profileVisibility: 'eligible_discovery',
    }),
    true
  );

  assert.equal(
    shouldDeliverFeedNotification({
      recipientUserId: USER_A,
      actorUserId: USER_A,
      isBlocked: false,
      recipientActivityNotificationsEnabled: true,
      recipientAccountStatus: 'active',
    }),
    false
  );
  assert.equal(
    shouldDeliverFeedNotification({
      recipientUserId: USER_A,
      actorUserId: USER_B,
      isBlocked: true,
      recipientActivityNotificationsEnabled: true,
      recipientAccountStatus: 'active',
    }),
    false
  );
  assert.equal(
    shouldDeliverFeedNotification({
      recipientUserId: USER_A,
      actorUserId: USER_B,
      isBlocked: false,
      recipientActivityNotificationsEnabled: false,
      recipientAccountStatus: 'active',
    }),
    false
  );

  const key1 = buildNotificationDedupKey({
    recipientUserId: USER_A,
    actorUserId: USER_B,
    notificationType: 'post_liked',
    postId: POST_1,
  });
  const key2 = buildNotificationDedupKey({
    recipientUserId: USER_A,
    actorUserId: USER_B,
    notificationType: 'post_liked',
    postId: POST_1,
  });
  assert.equal(key1, key2);
  assert.notEqual(
    key1,
    buildNotificationDedupKey({
      recipientUserId: USER_A,
      actorUserId: USER_B,
      notificationType: 'post_commented',
      commentId: COMMENT_1,
    })
  );

  const merged = deduplicateOrderedItems(
    [{ id: 'a' }, { id: 'b' }],
    [{ id: 'b' }, { id: 'c' }]
  );
  assert.deepEqual(
    merged.map((m) => m.id),
    ['a', 'b', 'c']
  );
});
