import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SESSION_CHAT_LENGTH,
  RandomMatchQueue,
  validateSessionChatMessage,
} from './random-match';
import { parseClientWsMessage } from './session';

test('RandomMatchQueue queues first user and matches second user immediately', () => {
  const queue = new RandomMatchQueue();

  const first = queue.enqueue({ userId: 'user-a', interestIds: ['film'], nowMs: 1000 });
  assert.equal(first.matched, false);
  if (!first.matched) {
    assert.equal(first.waitingCount, 1);
  }
  assert.equal(queue.has('user-a'), true);

  const second = queue.enqueue({ userId: 'user-b', interestIds: ['music'], nowMs: 2000 });
  assert.equal(second.matched, true);
  if (second.matched) {
    assert.equal(second.initiatorUserId, 'user-a');
    assert.equal(second.inviteeUserId, 'user-b');
    assert.equal(second.sharedInterestCount, 0);
  }

  assert.equal(queue.getWaitingCount(), 0);
  assert.equal(queue.has('user-a'), false);
  assert.equal(queue.has('user-b'), false);
});

test('RandomMatchQueue enforces bidirectional blocks and matches non-blocked third user', () => {
  const queue = new RandomMatchQueue();

  queue.enqueue({ userId: 'user-a', blockedUserIds: ['user-b'], nowMs: 1000 });

  // user-b is blocked by user-a -> must not match
  const blockedAttempt = queue.enqueue({ userId: 'user-b', nowMs: 2000 });
  assert.equal(blockedAttempt.matched, false);
  assert.equal(queue.getWaitingCount(), 2);

  // user-c blocks user-a -> must match user-b instead of user-a
  const third = queue.enqueue({
    userId: 'user-c',
    blockedUserIds: ['user-a'],
    nowMs: 3000,
  });
  assert.equal(third.matched, true);
  if (third.matched) {
    assert.equal(third.initiatorUserId, 'user-b');
    assert.equal(third.inviteeUserId, 'user-c');
  }
  assert.equal(queue.getWaitingCount(), 1);
  assert.equal(queue.has('user-a'), true);
});

test('RandomMatchQueue prioritizes shared interests and breaks ties by longest wait', () => {
  const queue = new RandomMatchQueue();

  // user-a and user-b are mutually blocked so both remain waiting
  queue.enqueue({
    userId: 'user-a',
    blockedUserIds: ['user-b'],
    interestIds: ['coffee'],
    nowMs: 1000,
  });
  queue.enqueue({
    userId: 'user-b',
    blockedUserIds: ['user-a'],
    interestIds: ['coffee', '35mm', 'jazz'],
    nowMs: 2000,
  });

  // user-c shares 2 interests with user-b vs 1 with user-a -> picks user-b
  const match = queue.enqueue({
    userId: 'user-c',
    interestIds: ['coffee', '35mm'],
    nowMs: 3000,
  });
  assert.equal(match.matched, true);
  if (match.matched) {
    assert.equal(match.initiatorUserId, 'user-b');
    assert.equal(match.inviteeUserId, 'user-c');
    assert.equal(match.sharedInterestCount, 2);
  }
});

test('RandomMatchQueue re-enqueue is idempotent and leave removes waiting user', () => {
  const queue = new RandomMatchQueue();

  queue.enqueue({ userId: 'user-a', nowMs: 1000 });
  const repeat = queue.enqueue({ userId: 'user-a', nowMs: 2000 });
  assert.equal(repeat.matched, false);
  assert.equal(queue.getWaitingCount(), 1);

  assert.equal(queue.leave('user-a'), true);
  assert.equal(queue.leave('user-a'), false);
  assert.equal(queue.getWaitingCount(), 0);
});

test('validateSessionChatMessage trims valid text and rejects empty or oversized payloads', () => {
  assert.equal(validateSessionChatMessage('').valid, false);
  assert.equal(validateSessionChatMessage('   \n\t  ').valid, false);
  assert.equal(validateSessionChatMessage(123).valid, false);

  const tooLong = 'a'.repeat(MAX_SESSION_CHAT_LENGTH + 1);
  assert.equal(validateSessionChatMessage(tooLong).valid, false);

  const ok = validateSessionChatMessage('  Hey! Ready for a photostrip? \0 ');
  assert.equal(ok.valid, true);
  assert.equal(ok.value, 'Hey! Ready for a photostrip?');
});

test('parseClientWsMessage validates random_match and session:chat payloads strictly', () => {
  const joinRes = parseClientWsMessage(JSON.stringify({ type: 'random_match:join' }));
  assert.equal(joinRes.ok, true);

  const leaveRes = parseClientWsMessage(JSON.stringify({ type: 'random_match:leave' }));
  assert.equal(leaveRes.ok, true);

  const validSessionId = '11111111-1111-4111-8111-111111111111';
  const chatRes = parseClientWsMessage(
    JSON.stringify({
      type: 'session:chat',
      sessionId: validSessionId,
      text: '  Hello there!  ',
      clientMessageId: 'msg-1',
    })
  );
  assert.equal(chatRes.ok, true);
  if (chatRes.ok && chatRes.message.type === 'session:chat') {
    assert.equal(chatRes.message.text, 'Hello there!');
    assert.equal(chatRes.message.clientMessageId, 'msg-1');
  }

  const spoofRes = parseClientWsMessage(
    JSON.stringify({
      type: 'session:chat',
      sessionId: validSessionId,
      fromUserId: 'evil-id',
      text: 'Hi',
    })
  );
  assert.equal(spoofRes.ok, false);

  const emptyChatRes = parseClientWsMessage(
    JSON.stringify({
      type: 'session:chat',
      sessionId: validSessionId,
      text: '   ',
    })
  );
  assert.equal(emptyChatRes.ok, false);
});
