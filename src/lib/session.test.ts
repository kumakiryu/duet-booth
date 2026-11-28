import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  SESSION_STATES,
  SlidingWindowRateLimiter,
  buildIceConfiguration,
  canRelayWebRtcInState,
  evaluateSessionTransition,
  isAllowedWsOrigin,
  isTerminalSessionState,
  parseClientWsMessage,
  validateSessionInviteNote,
} from './session.ts';

test('evaluateSessionTransition enforces the 9-state lifecycle and locks terminal states', () => {
  assert.equal(SESSION_STATES.length, 9);

  // Valid forward progression
  assert.equal(evaluateSessionTransition('invitation_pending', 'invitation_accepted').allowed, true);
  assert.equal(evaluateSessionTransition('invitation_accepted', 'ready').allowed, true);
  assert.equal(evaluateSessionTransition('ready', 'connecting').allowed, true);
  assert.equal(evaluateSessionTransition('connecting', 'connected').allowed, true);
  assert.equal(evaluateSessionTransition('connected', 'reconnecting').allowed, true);
  assert.equal(evaluateSessionTransition('reconnecting', 'connected').allowed, true);
  assert.equal(evaluateSessionTransition('connected', 'ended').allowed, true);
  assert.equal(evaluateSessionTransition('invitation_pending', 'expired').allowed, true);

  // Forbidden jumps
  const skipAccept = evaluateSessionTransition('invitation_pending', 'connected');
  assert.equal(skipAccept.allowed, false);
  assert.equal(skipAccept.code, 'INVALID_SESSION_TRANSITION');

  const skipToReady = evaluateSessionTransition('invitation_pending', 'ready');
  assert.equal(skipToReady.allowed, false);

  // Terminal states cannot transition anywhere (prevents rejoining ended/failed/expired sessions)
  for (const terminal of ['ended', 'failed', 'expired'] as const) {
    assert.equal(isTerminalSessionState(terminal), true);
    for (const target of SESSION_STATES) {
      const res = evaluateSessionTransition(terminal, target);
      assert.equal(res.allowed, false, `${terminal} -> ${target} must be rejected`);
      assert.equal(res.code, 'SESSION_TERMINAL');
    }
  }

  // WebRTC relay states
  assert.equal(canRelayWebRtcInState('invitation_pending'), false);
  assert.equal(canRelayWebRtcInState('invitation_accepted'), false);
  assert.equal(canRelayWebRtcInState('ready'), true);
  assert.equal(canRelayWebRtcInState('connecting'), true);
  assert.equal(canRelayWebRtcInState('connected'), true);
  assert.equal(canRelayWebRtcInState('reconnecting'), true);
  assert.equal(canRelayWebRtcInState('ended'), false);
});

test('parseClientWsMessage validates signaling payloads and blocks identity spoofing', () => {
  const validSessionId = '11111111-2222-3333-4444-555555555555';

  // Valid auth
  const authOk = parseClientWsMessage(JSON.stringify({ type: 'auth', token: 'firebase_id_token_12345' }));
  assert.equal(authOk.ok, true);

  // Valid offer
  const offerOk = parseClientWsMessage(
    JSON.stringify({
      type: 'webrtc:offer',
      sessionId: validSessionId,
      sdp: { type: 'offer', sdp: 'v=0\r\no=- 12345 2 IN IP4 127.0.0.1\r\n' },
    })
  );
  assert.equal(offerOk.ok, true);

  // Rejects spoofed userId / senderId
  const spoofed = parseClientWsMessage(
    JSON.stringify({
      type: 'session:join',
      sessionId: validSessionId,
      userId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    })
  );
  assert.equal(spoofed.ok, false);
  if (!spoofed.ok) assert.equal(spoofed.code, 'IDENTITY_SPOOF_REJECTED');

  // Rejects mismatched SDP type
  const badSdp = parseClientWsMessage(
    JSON.stringify({
      type: 'webrtc:offer',
      sessionId: validSessionId,
      sdp: { type: 'answer', sdp: 'v=0\r\no=- 12345 2 IN IP4 127.0.0.1\r\n' },
    })
  );
  assert.equal(badSdp.ok, false);
  if (!badSdp.ok) assert.equal(badSdp.code, 'INVALID_SDP');

  // Rejects malformed UUID, unknown types, and oversized payloads
  const badUuid = parseClientWsMessage(JSON.stringify({ type: 'session:join', sessionId: 'not-a-uuid' }));
  assert.equal(badUuid.ok, false);

  const unknownType = parseClientWsMessage(JSON.stringify({ type: 'admin:force_join' }));
  assert.equal(unknownType.ok, false);

  const oversized = parseClientWsMessage(JSON.stringify({ type: 'auth', token: 'a'.repeat(70_000) }));
  assert.equal(oversized.ok, false);
  if (!oversized.ok) assert.equal(oversized.code, 'PAYLOAD_TOO_LARGE');

  // Note length validation
  assert.equal(validateSessionInviteNote('Ready for a photo session?').valid, true);
  assert.equal(validateSessionInviteNote('x'.repeat(161)).valid, false);
});

test('isAllowedWsOrigin permits same-host and configured origins while blocking foreign origins', () => {
  assert.equal(
    isAllowedWsOrigin({
      origin: 'http://localhost:3000',
      host: 'localhost:3000',
    }),
    true
  );

  assert.equal(
    isAllowedWsOrigin({
      origin: 'https://ais-dev.example.run.app',
      host: 'localhost:3000',
      forwardedHost: 'ais-dev.example.run.app',
    }),
    true
  );

  assert.equal(
    isAllowedWsOrigin({
      origin: 'https://evil-attacker.example.com',
      host: 'localhost:3000',
      appUrl: 'https://ais-dev.example.run.app',
    }),
    false
  );

  assert.equal(
    isAllowedWsOrigin({
      origin: undefined,
      host: 'localhost:3000',
      allowMissingOrigin: false,
    }),
    false
  );
});

test('buildIceConfiguration generates RFC 8489 short-lived HMAC TURN credentials and never leaks secrets', () => {
  const nowMs = 1_700_000_000_000;
  const secret = 'super-secret-turn-hmac-key-do-not-expose';

  const ephemeral = buildIceConfiguration({
    userId: 'user_abc_123',
    nowMs,
    env: {
      STUN_URLS: 'stun:stun.l.google.com:19302',
      TURN_URLS: 'turns:turn.duetbooth.example:5349?transport=tcp',
      TURN_SHARED_SECRET: secret,
      TURN_CREDENTIAL_TTL_SECONDS: '300',
    },
  });

  assert.equal(ephemeral.turnConfigured, true);
  assert.equal(ephemeral.credentialMode, 'ephemeral_hmac');
  assert.equal(ephemeral.ttlSeconds, 300);
  assert.equal(ephemeral.iceServers.length, 2);

  const turnEntry = ephemeral.iceServers[1];
  const expectedExpiry = Math.floor(nowMs / 1000) + 300;
  assert.equal(turnEntry.username, `${expectedExpiry}:user_abc_123`);
  const expectedHmac = crypto
    .createHmac('sha1', secret)
    .update(turnEntry.username!)
    .digest('base64');
  assert.equal(turnEntry.credential, expectedHmac);
  assert.equal(JSON.stringify(ephemeral).includes(secret), false, 'Permanent TURN secret must never be returned');

  // STUN-only fallback when TURN is unset
  const stunOnly = buildIceConfiguration({ userId: 'user_abc_123', env: {} });
  assert.equal(stunOnly.stunConfigured, true);
  assert.equal(stunOnly.turnConfigured, false);
  assert.equal(stunOnly.credentialMode, 'none');
  assert.equal(stunOnly.iceServers.length, 1);
});

test('SlidingWindowRateLimiter enforces per-user invitation burst limits and recovers after window', () => {
  const limiter = new SlidingWindowRateLimiter(3, 60_000);
  const t0 = 1_000_000;

  assert.equal(limiter.checkAndConsume('u1', t0).allowed, true);
  assert.equal(limiter.checkAndConsume('u1', t0 + 1000).allowed, true);
  assert.equal(limiter.checkAndConsume('u1', t0 + 2000).allowed, true);

  const blocked = limiter.checkAndConsume('u1', t0 + 3000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterMs > 0);

  // Separate user is unaffected
  assert.equal(limiter.checkAndConsume('u2', t0 + 3000).allowed, true);

  // Window slides past t0
  assert.equal(limiter.checkAndConsume('u1', t0 + 61_000).allowed, true);
});
