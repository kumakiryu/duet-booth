import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONVERSATION_THEMES,
  MAX_MESSAGE_LENGTH,
  MAX_MESSAGE_REQUEST_LENGTH,
  MESSAGE_EDIT_WINDOW_MS,
  VALID_CONVERSATION_THEMES,
  VALID_MESSAGE_REACTIONS,
  buildMessagePreview,
  canEmitTypingIndicator,
  canShowReadReceiptsBetween,
  canonicalConversationPair,
  decodeMessageCursor,
  encodeMessageCursor,
  evaluateMessageEditEligibility,
  resolveMessagingOnlineStatus,
  summarizeReactions,
  validateConversationTheme,
  validateIdempotencyKey,
  validateMessageRequestText,
  validateMessageText,
  validateReactionEmoji,
} from './messaging';

test('canonicalConversationPair always produces deterministic userAId < userBId and rejects self-pair', () => {
  const a = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const b = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const p1 = canonicalConversationPair(a, b);
  const p2 = canonicalConversationPair(b, a);
  assert.deepEqual(p1, { userAId: b, userBId: a });
  assert.deepEqual(p1, p2);
  assert.throws(() => canonicalConversationPair(a, a));
});

test('validateMessageText enforces length bounds, strips null bytes, and normalizes CRLF', () => {
  const empty = validateMessageText('   \n\t  ');
  assert.equal(empty.valid, false);

  const allowEmpty = validateMessageText('', { allowEmpty: true });
  assert.equal(allowEmpty.valid, true);
  assert.equal(allowEmpty.value, '');

  const ok = validateMessageText('  Hello\r\nWorld\0!  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.value, 'Hello\nWorld!');

  const tooLong = validateMessageText('a'.repeat(MAX_MESSAGE_LENGTH + 1));
  assert.equal(tooLong.valid, false);

  const reqTooLong = validateMessageRequestText('x'.repeat(MAX_MESSAGE_REQUEST_LENGTH + 1));
  assert.equal(reqTooLong.valid, false);
});

test('validateReactionEmoji accepts only the 7 approved emojis', () => {
  for (const emoji of VALID_MESSAGE_REACTIONS) {
    const res = validateReactionEmoji(emoji);
    assert.equal(res.valid, true);
    assert.equal(res.value, emoji);
  }
  assert.equal(validateReactionEmoji('🎉').valid, false);
  assert.equal(validateReactionEmoji('<script>').valid, false);
});

test('validateConversationTheme validates all 6 curated accessible themes', () => {
  assert.equal(VALID_CONVERSATION_THEMES.length, 6);
  for (const id of VALID_CONVERSATION_THEMES) {
    const res = validateConversationTheme(id);
    assert.equal(res.valid, true);
    assert.ok(CONVERSATION_THEMES[id].label.length > 0);
    assert.ok(CONVERSATION_THEMES[id].ownBubbleClass.length > 0);
    assert.ok(CONVERSATION_THEMES[id].peerBubbleClass.length > 0);
  }
  assert.equal(validateConversationTheme('neon_rainbow').valid, false);
});

test('validateIdempotencyKey allows URL-safe keys and rejects invalid characters or oversized strings', () => {
  assert.deepEqual(validateIdempotencyKey(undefined), { valid: true, value: null });
  assert.deepEqual(validateIdempotencyKey('msg_2026-01:abc.1'), {
    valid: true,
    value: 'msg_2026-01:abc.1',
  });
  assert.equal(validateIdempotencyKey('bad key with spaces').valid, false);
  assert.equal(validateIdempotencyKey('x'.repeat(100)).valid, false);
});

test('evaluateMessageEditEligibility enforces ownership, text type, non-deleted state, and 15-minute window', () => {
  const now = new Date('2026-06-01T12:20:00.000Z');
  const recent = new Date(now.getTime() - 5 * 60 * 1000);
  const expired = new Date(now.getTime() - MESSAGE_EDIT_WINDOW_MS - 1000);

  assert.equal(
    evaluateMessageEditEligibility({
      senderId: 'u1',
      actorUserId: 'u1',
      messageType: 'text',
      deletedForEveryoneAt: null,
      createdAt: recent,
      now,
    }).allowed,
    true
  );

  assert.equal(
    evaluateMessageEditEligibility({
      senderId: 'u1',
      actorUserId: 'u2',
      messageType: 'text',
      deletedForEveryoneAt: null,
      createdAt: recent,
      now,
    }).code,
    'FORBIDDEN_EDIT'
  );

  assert.equal(
    evaluateMessageEditEligibility({
      senderId: 'u1',
      actorUserId: 'u1',
      messageType: 'photo',
      deletedForEveryoneAt: null,
      createdAt: recent,
      now,
    }).code,
    'MESSAGE_NOT_EDITABLE'
  );

  assert.equal(
    evaluateMessageEditEligibility({
      senderId: 'u1',
      actorUserId: 'u1',
      messageType: 'text',
      deletedForEveryoneAt: recent,
      createdAt: recent,
      now,
    }).code,
    'MESSAGE_DELETED'
  );

  assert.equal(
    evaluateMessageEditEligibility({
      senderId: 'u1',
      actorUserId: 'u1',
      messageType: 'text',
      deletedForEveryoneAt: null,
      createdAt: expired,
      now,
    }).code,
    'EDIT_WINDOW_EXPIRED'
  );
});

test('cursor pagination codec round-trips cleanly and rejects tampered cursors', () => {
  const payload = {
    createdAt: '2026-06-01T12:00:00.000Z',
    id: '11111111-1111-4111-8111-111111111111',
  };
  const encoded = encodeMessageCursor(payload);
  assert.deepEqual(decodeMessageCursor(encoded), payload);
  assert.equal(decodeMessageCursor('not-valid-base64!!!'), null);
  assert.equal(decodeMessageCursor(''), null);
});

test('privacy projections strictly respect read receipt, typing, preview, and online status settings', () => {
  assert.equal(canShowReadReceiptsBetween(true, true), true);
  assert.equal(canShowReadReceiptsBetween(true, false), false);
  assert.equal(canShowReadReceiptsBetween(false, true), false);

  assert.equal(canEmitTypingIndicator(true, true), true);
  assert.equal(canEmitTypingIndicator(false, true), false);
  assert.equal(canEmitTypingIndicator(true, false), false);

  assert.equal(
    resolveMessagingOnlineStatus({
      peerAvailabilityStatus: 'online',
      peerShowOnlineStatus: 'nobody',
      areMutuallyConnected: true,
    }),
    null
  );
  assert.equal(
    resolveMessagingOnlineStatus({
      peerAvailabilityStatus: 'online',
      peerShowOnlineStatus: 'connections_only',
      areMutuallyConnected: false,
    }),
    null
  );
  assert.equal(
    resolveMessagingOnlineStatus({
      peerAvailabilityStatus: 'in_booth',
      peerShowOnlineStatus: 'connections_only',
      areMutuallyConnected: true,
    }),
    'in_booth'
  );

  assert.equal(
    buildMessagePreview({
      messageType: 'text',
      body: 'Secret studio note',
      hideMessagePreviews: true,
    }),
    'New message'
  );
  assert.equal(
    buildMessagePreview({
      messageType: 'photo',
      body: '',
    }),
    'Sent a photo'
  );
  assert.equal(
    buildMessagePreview({
      messageType: 'text',
      body: 'Deleted text',
      deletedForEveryoneAt: '2026-06-01T12:00:00.000Z',
    }),
    'Message removed'
  );
});

test('summarizeReactions aggregates deterministically and flags current viewer', () => {
  const result = summarizeReactions(
    [
      { emoji: '🔥', userId: 'u2' },
      { emoji: '❤️', userId: 'u1' },
      { emoji: '❤️', userId: 'u2' },
      { emoji: 'invalid', userId: 'u3' },
    ],
    'u1'
  );
  assert.deepEqual(result, [
    { emoji: '❤️', count: 2, reactedByMe: true, userIds: ['u1', 'u2'] },
    { emoji: '🔥', count: 1, reactedByMe: false, userIds: ['u2'] },
  ]);
});
