import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { WebSocket } from 'ws';
import { eq, inArray, or } from 'drizzle-orm';
import { mountApiRoutes } from './app.ts';
import { SignalingGateway } from './ws-signaling.ts';
import { db } from '../db/index.ts';
import {
  blocks,
  connectionRequests,
  connections,
  reports,
  sessionEvents,
  sessionInvitations,
  sessionParticipants,
  sessions,
  users,
} from '../db/schema.ts';
import { SlidingWindowRateLimiter } from '../lib/session.ts';
import type { VerifiedTokenClaims } from './middleware/auth.ts';

const TEST_TOKENS = new Map<string, VerifiedTokenClaims>();
const DELETED_AUTH_UIDS: string[] = [];

async function startTestServerWithSignaling() {
  const app = express();
  const verifyToken = async (token: string) => {
    const identity = TEST_TOKENS.get(token);
    if (!identity) {
      throw new Error('Invalid or expired test token');
    }
    return identity;
  };

  const signaling = new SignalingGateway({
    verifyToken,
    heartbeatIntervalMs: 30_000,
    authTimeoutMs: 2_000,
    reconnectGraceMs: 600, // Short deterministic reconnect grace for integration testing
    expirationSweepMs: 60_000,
    allowMissingOrigin: false,
  });

  mountApiRoutes(app, {
    verifyToken,
    deleteAuthIdentity: async (uid: string) => {
      DELETED_AUTH_UIDS.push(uid);
    },
    signaling,
    iceEnv: {
      STUN_URLS: 'stun:stun.l.google.com:19302',
      TURN_URLS: 'turn:turn.duetbooth.test:3478?transport=udp,turns:turn.duetbooth.test:5349?transport=tcp',
      TURN_SHARED_SECRET: 'super-secret-turn-hmac-key-never-exposed',
      TURN_CREDENTIAL_TTL_SECONDS: '300',
    },
    inviteRateLimiter: new SlidingWindowRateLimiter(7, 60_000),
  });

  const server = http.createServer(app);
  signaling.attach(server);

  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  const wsUrl = `ws://127.0.0.1:${addr.port}/ws`;
  const origin = `http://127.0.0.1:${addr.port}`;

  return { server, signaling, baseUrl, wsUrl, origin };
}

async function apiJson<T = Record<string, unknown>>(
  baseUrl: string,
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {}
): Promise<{ status: number; data: T; headers: Headers }> {
  const headers: Record<string, string> = {};
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = (await res.json()) as T;
  return { status: res.status, data, headers: res.headers };
}

class WsTestClient {
  public readonly ws: WebSocket;
  public readonly messages: Array<Record<string, unknown>> = [];
  public closeCode: number | null = null;
  public closeReason = '';
  private waiters: Array<{
    predicate: (msg: Record<string, unknown>) => boolean;
    resolve: (msg: Record<string, unknown>) => void;
    reject: (err: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }> = [];
  private closeWaiters: Array<(info: { code: number; reason: string }) => void> = [];

  constructor(ws: WebSocket) {
    this.ws = ws;
    ws.on('message', (raw) => {
      try {
        const parsed = JSON.parse(raw.toString('utf8')) as Record<string, unknown>;
        this.messages.push(parsed);
        for (let i = this.waiters.length - 1; i >= 0; i--) {
          const w = this.waiters[i];
          if (w.predicate(parsed)) {
            clearTimeout(w.timer);
            this.waiters.splice(i, 1);
            w.resolve(parsed);
          }
        }
      } catch {
        // ignore
      }
    });
    ws.on('close', (code, reason) => {
      this.closeCode = code;
      this.closeReason = reason.toString('utf8');
      for (const resolve of this.closeWaiters.splice(0)) {
        resolve({ code, reason: this.closeReason });
      }
    });
  }

  static async connect(wsUrl: string, origin: string): Promise<WsTestClient> {
    const ws = new WebSocket(wsUrl, { headers: { Origin: origin } });
    await new Promise<void>((resolve, reject) => {
      ws.once('open', () => resolve());
      ws.once('error', (err) => reject(err));
    });
    return new WsTestClient(ws);
  }

  send(payload: Record<string, unknown>) {
    this.ws.send(JSON.stringify(payload));
  }

  waitForMessage(
    predicate: (msg: Record<string, unknown>) => boolean,
    timeoutMs = 5_000
  ): Promise<Record<string, unknown>> {
    const idx = this.messages.findIndex(predicate);
    if (idx !== -1) {
      const [found] = this.messages.splice(idx, 1);
      return Promise.resolve(found);
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const i = this.waiters.findIndex((w) => w.timer === timer);
        if (i !== -1) this.waiters.splice(i, 1);
        reject(new Error(`Timed out waiting for WS message. Seen: ${JSON.stringify(this.messages)}`));
      }, timeoutMs);
      this.waiters.push({ predicate, resolve, reject, timer });
    });
  }

  waitForClose(timeoutMs = 5_000): Promise<{ code: number; reason: string }> {
    if (this.closeCode !== null) {
      return Promise.resolve({ code: this.closeCode, reason: this.closeReason });
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timed out waiting for WS close')), timeoutMs);
      this.closeWaiters.push((info) => {
        clearTimeout(timer);
        resolve(info);
      });
    });
  }

  close() {
    if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
      this.ws.close(1000, 'TEST_DONE');
    }
  }
}

async function onboardTestAdult(
  baseUrl: string,
  token: string,
  handle: string,
  displayName: string,
  interestIds: string[]
): Promise<{ userId: string }> {
  const syncRes = await apiJson<{ account: { id: string } }>(baseUrl, '/api/auth/sync', {
    method: 'POST',
    token,
  });
  assert.equal(syncRes.status, 200);

  const dob = `${new Date().getUTCFullYear() - 25}-05-15`;
  const obRes = await apiJson(baseUrl, '/api/onboarding', {
    method: 'POST',
    token,
    body: {
      dateOfBirth: dob,
      username: handle,
      displayName,
      bio: `Phase 4 test account ${displayName}`,
      interestIds,
      preferredBoothModes: ['classic_two_panel'],
      connectionIntent: 'creative_hangout',
      privacy: {
        profileVisibility: 'eligible_discovery',
        showOnlineStatus: 'connections_only',
        allowSessionInvitesFrom: 'connections_only',
        defaultCameraResolution: '720p',
        defaultMicMuted: true,
        requireSaveApproval: true,
      },
    },
  });
  assert.equal(obRes.status, 201, `Onboarding failed for ${handle}: ${JSON.stringify(obRes.data)}`);
  return { userId: syncRes.data.account.id };
}

test('Phase 4 Real-Time Sessions, WebSocket Signaling, ICE/TURN, Reconnection & Block Termination Suite (Cloud SQL)', async () => {
  const suffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const tag = suffix.slice(-7);

  const specs = {
    alice: { token: `p4_alice_${suffix}`, uid: `p4_uid_alice_${suffix}`, handle: `p4a_${tag}` },
    bob: { token: `p4_bob_${suffix}`, uid: `p4_uid_bob_${suffix}`, handle: `p4b_${tag}` },
    cara: { token: `p4_cara_${suffix}`, uid: `p4_uid_cara_${suffix}`, handle: `p4c_${tag}` },
    minor: { token: `p4_minor_${suffix}`, uid: `p4_uid_minor_${suffix}`, handle: `p4m_${tag}` },
  };

  for (const s of Object.values(specs)) {
    TEST_TOKENS.set(s.token, { uid: s.uid, email: `${s.handle}@example.com` });
  }

  const { server, signaling, baseUrl, wsUrl, origin } = await startTestServerWithSignaling();
  const openSockets: WsTestClient[] = [];

  try {
    // Load live seeded interest catalog
    const catalogRes = await apiJson<{ interests: Array<{ id: string }> }>(
      baseUrl,
      '/api/interests'
    );
    assert.equal(catalogRes.status, 200);
    const interestIds = catalogRes.data.interests.slice(0, 3).map((i) => i.id);

    // ------------------------------------------------------------------
    // 1. Unauthorized HTTP & Underage Access Rejection
    // ------------------------------------------------------------------
    const unauthSessions = await apiJson(baseUrl, '/api/sessions');
    assert.equal(unauthSessions.status, 401);

    const unauthInvite = await apiJson(baseUrl, '/api/sessions/invitations', {
      method: 'POST',
      body: { targetUsername: specs.bob.handle },
    });
    assert.equal(unauthInvite.status, 401);

    // Minor user blocked from session routes
    await apiJson(baseUrl, '/api/auth/sync', { method: 'POST', token: specs.minor.token });
    await apiJson(baseUrl, '/api/onboarding', {
      method: 'POST',
      token: specs.minor.token,
      body: {
        dateOfBirth: `${new Date().getUTCFullYear() - 16}-04-10`,
        username: specs.minor.handle,
        displayName: 'Minor User',
        interestIds,
      },
    });
    const minorSessions = await apiJson<{ code: string }>(baseUrl, '/api/sessions', {
      token: specs.minor.token,
    });
    assert.equal(minorSessions.status, 403);
    assert.equal(minorSessions.data.code, 'UNDERAGE_BLOCKED');

    // Onboard 3 adult users: Alice, Bob, Cara
    const alice = await onboardTestAdult(baseUrl, specs.alice.token, specs.alice.handle, 'Alice P4', interestIds);
    const bob = await onboardTestAdult(baseUrl, specs.bob.token, specs.bob.handle, 'Bob P4', interestIds);
    const cara = await onboardTestAdult(baseUrl, specs.cara.token, specs.cara.handle, 'Cara P4', interestIds);

    // ------------------------------------------------------------------
    // 2. WebSocket Origin Validation & Unauthenticated WS Rejection
    // ------------------------------------------------------------------
    await assert.rejects(
      async () => {
        await WsTestClient.connect(wsUrl, 'https://evil-attacker.example');
      },
      (err: unknown) => err instanceof Error && /403/.test(err.message),
      'Foreign Origin must be rejected with HTTP 403 on WebSocket upgrade'
    );

    const badAuthWs = await WsTestClient.connect(wsUrl, origin);
    openSockets.push(badAuthWs);
    badAuthWs.send({ type: 'auth', token: 'invalid-token' });
    const badClose = await badAuthWs.waitForClose();
    assert.equal(badClose.code, 4001);

    const minorWs = await WsTestClient.connect(wsUrl, origin);
    openSockets.push(minorWs);
    minorWs.send({ type: 'auth', token: specs.minor.token });
    const minorClose = await minorWs.waitForClose();
    assert.equal(minorClose.code, 4003);

    // ------------------------------------------------------------------
    // 3. Mutual Connection Requirement & Invitation Creation
    // ------------------------------------------------------------------
    const nonMutualInvite = await apiJson<{ code: string }>(baseUrl, '/api/sessions/invitations', {
      method: 'POST',
      token: specs.alice.token,
      body: { targetUsername: specs.bob.handle, note: 'Not connected yet' },
    });
    assert.equal(nonMutualInvite.status, 403);
    assert.equal(nonMutualInvite.data.code, 'MUTUAL_CONNECTION_REQUIRED');

    // Establish mutual connection between Alice and Bob
    const connReq = await apiJson<{ requestId: string }>(
      baseUrl,
      '/api/connection-requests',
      {
        method: 'POST',
        token: specs.alice.token,
        body: { targetUsername: specs.bob.handle, note: 'Connect for Phase 4' },
      }
    );
    assert.equal(connReq.status, 201);

    const connAccept = await apiJson(
      baseUrl,
      `/api/connection-requests/${connReq.data.requestId}/accept`,
      { method: 'POST', token: specs.bob.token }
    );
    assert.equal(connAccept.status, 200);

    // Connect Alice & Bob over authenticated WebSockets
    const aliceWs = await WsTestClient.connect(wsUrl, origin);
    openSockets.push(aliceWs);
    aliceWs.send({ type: 'auth', token: specs.alice.token });
    const aliceAuthOk = await aliceWs.waitForMessage((m) => m.type === 'auth:ok');
    assert.equal(aliceAuthOk.userId, alice.userId);

    const bobWs = await WsTestClient.connect(wsUrl, origin);
    openSockets.push(bobWs);
    bobWs.send({ type: 'auth', token: specs.bob.token });
    const bobAuthOk = await bobWs.waitForMessage((m) => m.type === 'auth:ok');
    assert.equal(bobAuthOk.userId, bob.userId);

    // Heartbeat ping/pong
    aliceWs.send({ type: 'ping', clientTime: 123456 });
    const pongMsg = await aliceWs.waitForMessage((m) => m.type === 'pong');
    assert.equal(pongMsg.clientTime, 123456);

    // Test reject & cancel lifecycle first
    const cancelInviteRes = await apiJson<{ session: { sessionId: string; status: string } }>(
      baseUrl,
      '/api/sessions/invitations',
      {
        method: 'POST',
        token: specs.alice.token,
        body: { targetUsername: specs.bob.handle, note: 'Will cancel this one' },
      }
    );
    assert.equal(cancelInviteRes.status, 201);
    assert.equal(cancelInviteRes.data.session.status, 'invitation_pending');
    const cancelSessionId = cancelInviteRes.data.session.sessionId;

    // Bob receives real-time invitation:received event over WS
    const bobReceivedInv = await bobWs.waitForMessage(
      (m) => m.type === 'invitation:received' && m.sessionId === cancelSessionId
    );
    assert.equal(bobReceivedInv.note, 'Will cancel this one');

    // Duplicate active session between Alice & Bob must be blocked (409)
    const dupInviteRes = await apiJson<{ code: string }>(baseUrl, '/api/sessions/invitations', {
      method: 'POST',
      token: specs.alice.token,
      body: { targetUsername: specs.bob.handle },
    });
    assert.equal(dupInviteRes.status, 409);
    assert.equal(dupInviteRes.data.code, 'DUPLICATE_ACTIVE_SESSION');

    // Bob cannot cancel Alice's outgoing invitation (403)
    const wrongCancel = await apiJson<{ code: string }>(
      baseUrl,
      `/api/sessions/${cancelSessionId}/cancel`,
      { method: 'POST', token: specs.bob.token }
    );
    assert.equal(wrongCancel.status, 403);

    // Alice cancels the invitation -> transitions to ended
    const cancelRes = await apiJson<{ session: { status: string; endReason: string } }>(
      baseUrl,
      `/api/sessions/${cancelSessionId}/cancel`,
      { method: 'POST', token: specs.alice.token }
    );
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.session.status, 'ended');
    assert.equal(cancelRes.data.session.endReason, 'invitation_canceled');

    // Test Invitation Decline
    const rejectInviteRes = await apiJson<{ session: { sessionId: string } }>(
      baseUrl,
      '/api/sessions/invitations',
      {
        method: 'POST',
        token: specs.alice.token,
        body: { targetUsername: specs.bob.handle, note: 'Will decline this one' },
      }
    );
    assert.equal(rejectInviteRes.status, 201);
    const rejectSessionId = rejectInviteRes.data.session.sessionId;

    const rejectRes = await apiJson<{ session: { status: string; endReason: string } }>(
      baseUrl,
      `/api/sessions/${rejectSessionId}/reject`,
      { method: 'POST', token: specs.bob.token }
    );
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.data.session.status, 'ended');
    assert.equal(rejectRes.data.session.endReason, 'invitation_declined');

    // Test Invitation Expiration Cleanup (backdate invitation_expires_at in DB)
    const expireInviteRes = await apiJson<{ session: { sessionId: string } }>(
      baseUrl,
      '/api/sessions/invitations',
      {
        method: 'POST',
        token: specs.alice.token,
        body: { targetUsername: specs.bob.handle, note: 'Will expire' },
      }
    );
    assert.equal(expireInviteRes.status, 201);
    const expireSessionId = expireInviteRes.data.session.sessionId;
    const pastDate = new Date(Date.now() - 5_000);
    await db
      .update(sessions)
      .set({ invitationExpiresAt: pastDate })
      .where(eq(sessions.id, expireSessionId));
    await db
      .update(sessionInvitations)
      .set({ expiresAt: pastDate })
      .where(eq(sessionInvitations.sessionId, expireSessionId));

    const lateAccept = await apiJson<{ code: string }>(
      baseUrl,
      `/api/sessions/${expireSessionId}/accept`,
      { method: 'POST', token: specs.bob.token }
    );
    assert.equal(lateAccept.status, 409);
    assert.equal(lateAccept.data.code, 'INVITATION_EXPIRED');

    // ------------------------------------------------------------------
    // 4. Full Session Lifecycle, Mutual Consent Gate, SDP/ICE Relay & Diagnostics
    // ------------------------------------------------------------------
    const activeInviteRes = await apiJson<{ session: { sessionId: string; status: string } }>(
      baseUrl,
      '/api/sessions/invitations',
      {
        method: 'POST',
        token: specs.alice.token,
        body: { targetUsername: specs.bob.handle, note: 'Live WebRTC handshake' },
      }
    );
    assert.equal(activeInviteRes.status, 201);
    const sessionId = activeInviteRes.data.session.sessionId;

    // Cara (non-participant) cannot view, accept, or fetch ICE config
    const caraGet = await apiJson<{ code: string }>(baseUrl, `/api/sessions/${sessionId}`, {
      token: specs.cara.token,
    });
    assert.equal(caraGet.status, 403);
    assert.equal(caraGet.data.code, 'NOT_SESSION_PARTICIPANT');

    const caraIce = await apiJson<{ code: string }>(
      baseUrl,
      `/api/sessions/${sessionId}/ice-config`,
      { token: specs.cara.token }
    );
    assert.equal(caraIce.status, 403);

    // Bob accepts -> invitation_accepted
    const acceptRes = await apiJson<{ session: { status: string } }>(
      baseUrl,
      `/api/sessions/${sessionId}/accept`,
      { method: 'POST', token: specs.bob.token }
    );
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.data.session.status, 'invitation_accepted');

    // Both join via WebSocket -> transitions to ready
    aliceWs.send({ type: 'session:join', sessionId });
    await aliceWs.waitForMessage(
      (m) => m.type === 'session:state' && (m.session as { sessionId: string }).sessionId === sessionId
    );
    bobWs.send({ type: 'session:join', sessionId });
    const readyStateMsg = await aliceWs.waitForMessage(
      (m) =>
        m.type === 'session:state' &&
        (m.session as { status: string }).status === 'ready'
    );
    assert.equal((readyStateMsg.session as { bothJoined: boolean }).bothJoined, true);

    // Identity spoofing over WS must be rejected
    aliceWs.send({
      type: 'webrtc:offer',
      sessionId,
      fromUserId: bob.userId,
      sdp: { type: 'offer', sdp: 'v=0\r\no=- 1 1 IN IP4 127.0.0.1\r\n' },
    });
    const spoofErr = await aliceWs.waitForMessage((m) => m.type === 'error');
    assert.equal(spoofErr.code, 'IDENTITY_SPOOF_REJECTED');

    // WebRTC SDP relay BEFORE mutual consent must be blocked by server
    aliceWs.send({
      type: 'webrtc:offer',
      sessionId,
      sdp: { type: 'offer', sdp: 'v=0\r\no=- 1 1 IN IP4 127.0.0.1\r\n' },
    });
    const consentErr = await aliceWs.waitForMessage(
      (m) => m.type === 'error' && m.code === 'MUTUAL_CONSENT_REQUIRED'
    );
    assert.equal(consentErr.code, 'MUTUAL_CONSENT_REQUIRED');

    // Enabling camera without mediaConsentGranted must be rejected (400 CONSENT_REQUIRED_FOR_MEDIA)
    const camWithoutConsent = await apiJson<{ code: string }>(
      baseUrl,
      `/api/sessions/${sessionId}/media-consent`,
      {
        method: 'PATCH',
        token: specs.alice.token,
        body: { cameraEnabled: true },
      }
    );
    assert.equal(camWithoutConsent.status, 400);
    assert.equal(camWithoutConsent.data.code, 'MEDIA_CONSENT_REQUIRED');

    // Both Alice & Bob grant explicit session consent (camera & mic remain default OFF)
    const aliceConsent = await apiJson<{ session: { status: string; bothConsented: boolean } }>(
      baseUrl,
      `/api/sessions/${sessionId}/media-consent`,
      {
        method: 'PATCH',
        token: specs.alice.token,
        body: { mediaConsentGranted: true, readyForTransport: true, cameraEnabled: false, micEnabled: false },
      }
    );
    assert.equal(aliceConsent.status, 200);
    assert.equal(aliceConsent.data.session.bothConsented, false);

    const bobConsent = await apiJson<{ session: { status: string; bothConsented: boolean } }>(
      baseUrl,
      `/api/sessions/${sessionId}/media-consent`,
      {
        method: 'PATCH',
        token: specs.bob.token,
        body: { mediaConsentGranted: true, readyForTransport: true, cameraEnabled: false, micEnabled: false },
      }
    );
    assert.equal(bobConsent.status, 200);
    assert.equal(bobConsent.data.session.bothConsented, true);
    assert.equal(bobConsent.data.session.status, 'connecting');

    // Verify STUN/TURN ICE config endpoint returns ephemeral HMAC-SHA1 TURN credentials and NEVER exposes the secret
    const iceRes = await apiJson<{
      iceServers: Array<{ urls: string | string[]; username?: string; credential?: string }>;
      turnConfigured: boolean;
      credentialMode: string;
      ttlSeconds: number;
    }>(baseUrl, `/api/sessions/${sessionId}/ice-config`, {
      token: specs.alice.token,
    });
    assert.equal(iceRes.status, 200);
    assert.equal(iceRes.headers.get('cache-control'), 'private, no-store');
    assert.equal(iceRes.data.turnConfigured, true);
    assert.equal(iceRes.data.credentialMode, 'ephemeral_hmac');
    assert.equal(iceRes.data.ttlSeconds, 300);
    const serializedIce = JSON.stringify(iceRes.data);
    assert.ok(!serializedIce.includes('super-secret-turn-hmac-key-never-exposed'));
    const turnEntry = iceRes.data.iceServers.find((s) => Boolean(s.username && s.credential));
    assert.ok(turnEntry && turnEntry.username?.includes(':'));

    // Relay real SDP offer, answer, and ICE candidate strictly between Alice & Bob with server-attached fromUserId
    aliceWs.send({
      type: 'webrtc:offer',
      sessionId,
      sdp: { type: 'offer', sdp: 'v=0\r\no=- 100 2 IN IP4 127.0.0.1\r\ns=DuetBooth\r\n' },
    });
    const relayedOffer = await bobWs.waitForMessage((m) => m.type === 'webrtc:offer');
    assert.equal(relayedOffer.fromUserId, alice.userId);
    assert.equal((relayedOffer.sdp as { type: string }).type, 'offer');

    bobWs.send({
      type: 'webrtc:answer',
      sessionId,
      sdp: { type: 'answer', sdp: 'v=0\r\no=- 200 2 IN IP4 127.0.0.1\r\ns=DuetBooth\r\n' },
    });
    const relayedAnswer = await aliceWs.waitForMessage((m) => m.type === 'webrtc:answer');
    assert.equal(relayedAnswer.fromUserId, bob.userId);

    aliceWs.send({
      type: 'webrtc:ice_candidate',
      sessionId,
      candidate: {
        candidate: 'candidate:1 1 UDP 2122252543 127.0.0.1 54321 typ host',
        sdpMid: '0',
        sdpMLineIndex: 0,
      },
    });
    const relayedIce = await bobWs.waitForMessage((m) => m.type === 'webrtc:ice_candidate');
    assert.equal(relayedIce.fromUserId, alice.userId);

    // Client reports WebRTC connected -> authoritative state transitions to connected
    aliceWs.send({ type: 'webrtc:connection_state', sessionId, state: 'connected' });
    const connectedState = await bobWs.waitForMessage(
      (m) =>
        m.type === 'session:state' &&
        (m.session as { status: string }).status === 'connected'
    );
    assert.equal((connectedState.session as { status: string }).status, 'connected');

    // ------------------------------------------------------------------
    // 5. Duplicate WebSocket Connection Prevention (4009)
    // ------------------------------------------------------------------
    const aliceSecondWs = await WsTestClient.connect(wsUrl, origin);
    openSockets.push(aliceSecondWs);
    aliceSecondWs.send({ type: 'auth', token: specs.alice.token });
    await aliceSecondWs.waitForMessage((m) => m.type === 'auth:ok');
    const supersededClose = await aliceWs.waitForClose();
    assert.equal(supersededClose.code, 4009);

    // Re-join active session on Alice's new socket
    aliceSecondWs.send({ type: 'session:join', sessionId });
    await aliceSecondWs.waitForMessage((m) => m.type === 'session:state');

    // ------------------------------------------------------------------
    // 6. Disconnect -> Reconnecting -> Recovery & Timeout Failure
    // ------------------------------------------------------------------
    bobWs.close();
    const reconnectingNotice = await aliceSecondWs.waitForMessage(
      (m) => m.type === 'peer:reconnecting' && m.sessionId === sessionId
    );
    assert.equal(reconnectingNotice.sessionId, sessionId);

    // Bob reconnects within grace window (600ms) -> recovers to connecting
    const bobRecoveredWs = await WsTestClient.connect(wsUrl, origin);
    openSockets.push(bobRecoveredWs);
    bobRecoveredWs.send({ type: 'auth', token: specs.bob.token });
    await bobRecoveredWs.waitForMessage((m) => m.type === 'auth:ok');
    bobRecoveredWs.send({ type: 'session:join', sessionId });
    const recoveredState = await aliceSecondWs.waitForMessage(
      (m) =>
        m.type === 'session:state' &&
        (m.session as { status: string }).status === 'connecting'
    );
    assert.equal((recoveredState.session as { status: string }).status, 'connecting');

    // Now Bob drops and does NOT reconnect -> exceeds 600ms grace -> transitions to failed
    bobRecoveredWs.close();
    const failedTerminated = await aliceSecondWs.waitForMessage(
      (m) =>
        m.type === 'session:terminated' &&
        m.sessionId === sessionId &&
        m.status === 'failed'
    );
    assert.equal(failedTerminated.reason, 'peer_disconnected');

    // Attempting to rejoin or fetch ICE config for a terminal session must be rejected (409)
    const rejoinTerminal = await apiJson<{ code: string }>(
      baseUrl,
      `/api/sessions/${sessionId}/join`,
      { method: 'POST', token: specs.alice.token }
    );
    assert.equal(rejoinTerminal.status, 409);
    assert.equal(rejoinTerminal.data.code, 'SESSION_TERMINAL');

    const iceTerminal = await apiJson<{ code: string }>(
      baseUrl,
      `/api/sessions/${sessionId}/ice-config`,
      { token: specs.alice.token }
    );
    assert.equal(iceTerminal.status, 409);

    // ------------------------------------------------------------------
    // 7. Blocking During Active Session -> Instant Termination & WS Broadcast
    // ------------------------------------------------------------------
    const bobWsForBlock = await WsTestClient.connect(wsUrl, origin);
    openSockets.push(bobWsForBlock);
    bobWsForBlock.send({ type: 'auth', token: specs.bob.token });
    await bobWsForBlock.waitForMessage((m) => m.type === 'auth:ok');

    const blockSessionInvite = await apiJson<{ session: { sessionId: string } }>(
      baseUrl,
      '/api/sessions/invitations',
      {
        method: 'POST',
        token: specs.alice.token,
        body: { targetUsername: specs.bob.handle, note: 'Session to terminate via block' },
      }
    );
    assert.equal(blockSessionInvite.status, 201);
    const blockSessionId = blockSessionInvite.data.session.sessionId;

    await apiJson(baseUrl, `/api/sessions/${blockSessionId}/accept`, {
      method: 'POST',
      token: specs.bob.token,
    });
    aliceSecondWs.send({ type: 'session:join', sessionId: blockSessionId });
    bobWsForBlock.send({ type: 'session:join', sessionId: blockSessionId });
    await aliceSecondWs.waitForMessage((m) => m.type === 'session:state');
    await bobWsForBlock.waitForMessage((m) => m.type === 'session:state');

    // Alice blocks Bob during the active session
    const blockRes = await apiJson(baseUrl, '/api/blocks', {
      method: 'POST',
      token: specs.alice.token,
      body: { targetUsername: specs.bob.handle, reason: 'Safety test during session' },
    });
    assert.equal(blockRes.status, 201);

    // Both Alice & Bob receive immediate WS session:terminated with reason: 'blocked'
    const bobBlockTerm = await bobWsForBlock.waitForMessage(
      (m) => m.type === 'session:terminated' && m.sessionId === blockSessionId
    );
    assert.equal(bobBlockTerm.status, 'ended');
    assert.equal(bobBlockTerm.reason, 'blocked');

    // Verify DB row is ended with reason = 'blocked'
    const [dbSession] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.id, blockSessionId))
      .limit(1);
    assert.equal(dbSession.status, 'ended');
    assert.equal(dbSession.endReason, 'blocked');

    // ------------------------------------------------------------------
    // 8. Invitation Rate Limiting (6th invite in window -> 429)
    // ------------------------------------------------------------------
    // Alice already sent 5 invitations in this test run; 6th attempt triggers 429
    const rateLimitedInvite = await apiJson<{ code: string }>(
      baseUrl,
      '/api/sessions/invitations',
      {
        method: 'POST',
        token: specs.alice.token,
        body: { targetUsername: specs.cara.handle },
      }
    );
    assert.equal(rateLimitedInvite.status, 429);
    assert.equal(rateLimitedInvite.data.code, 'INVITATION_RATE_LIMITED');

    // ------------------------------------------------------------------
    // 9. Account Deletion Cascades Cleanly Across All Session Tables
    // ------------------------------------------------------------------
    const delAlice = await apiJson(baseUrl, '/api/me', {
      method: 'DELETE',
      token: specs.alice.token,
      body: { confirmation: `DELETE @${specs.alice.handle}` },
    });
    assert.equal(delAlice.status, 200);

    const remainingAliceSessions = await db
      .select()
      .from(sessions)
      .where(or(eq(sessions.initiatorId, alice.userId), eq(sessions.inviteeId, alice.userId)));
    assert.equal(remainingAliceSessions.length, 0);

    const remainingAliceParticipants = await db
      .select()
      .from(sessionParticipants)
      .where(eq(sessionParticipants.userId, alice.userId));
    assert.equal(remainingAliceParticipants.length, 0);

    const remainingAliceInvites = await db
      .select()
      .from(sessionInvitations)
      .where(
        or(
          eq(sessionInvitations.senderId, alice.userId),
          eq(sessionInvitations.recipientId, alice.userId)
        )
      );
    assert.equal(remainingAliceInvites.length, 0);

    const remainingAliceEvents = await db
      .select()
      .from(sessionEvents)
      .where(eq(sessionEvents.sessionId, blockSessionId));
    assert.equal(remainingAliceEvents.length, 0);
  } finally {
    for (const sock of openSockets) {
      sock.close();
    }
    await signaling.shutdown();
    await new Promise<void>((resolve) => server.close(() => resolve()));

    // Clean up all test rows from Cloud SQL
    const testUids = Object.values(specs).map((s) => s.uid);
    const dbUsers = await db
      .select({ id: users.id })
      .from(users)
      .where(inArray(users.authUid, testUids));
    const userIds = dbUsers.map((u) => u.id);

    if (userIds.length > 0) {
      await db
        .delete(sessions)
        .where(or(inArray(sessions.initiatorId, userIds), inArray(sessions.inviteeId, userIds)));
      await db
        .delete(reports)
        .where(
          or(
            inArray(reports.reporterId, userIds),
            inArray(reports.reportedUserId, userIds)
          )
        );
      await db
        .delete(connections)
        .where(or(inArray(connections.userAId, userIds), inArray(connections.userBId, userIds)));
      await db
        .delete(connectionRequests)
        .where(
          or(
            inArray(connectionRequests.senderId, userIds),
            inArray(connectionRequests.recipientId, userIds)
          )
        );
      await db
        .delete(blocks)
        .where(or(inArray(blocks.blockerId, userIds), inArray(blocks.blockedId, userIds)));
      await db.delete(users).where(inArray(users.id, userIds));
    }

    for (const s of Object.values(specs)) {
      TEST_TOKENS.delete(s.token);
    }
  }
});
