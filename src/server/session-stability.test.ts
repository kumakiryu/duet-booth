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
  sessions,
  users,
} from '../db/schema.ts';
import type { VerifiedTokenClaims } from './middleware/auth.ts';

const TOKENS = new Map<string, VerifiedTokenClaims>();

class WsClient {
  public readonly ws: WebSocket;
  public readonly messages: Array<Record<string, unknown>> = [];
  public closeInfo: { code: number; reason: string } | null = null;
  private waiters: Array<{
    pred: (m: Record<string, unknown>) => boolean;
    resolve: (m: Record<string, unknown>) => void;
    timer: ReturnType<typeof setTimeout>;
  }> = [];
  private closeWaiters: Array<(info: { code: number; reason: string }) => void> = [];

  constructor(ws: WebSocket) {
    this.ws = ws;
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw.toString('utf8')) as Record<string, unknown>;
      this.messages.push(msg);
      for (let i = this.waiters.length - 1; i >= 0; i--) {
        if (this.waiters[i].pred(msg)) {
          const w = this.waiters.splice(i, 1)[0];
          clearTimeout(w.timer);
          w.resolve(msg);
        }
      }
    });
    ws.on('close', (code, reason) => {
      this.closeInfo = { code, reason: reason.toString('utf8') };
      for (const fn of this.closeWaiters.splice(0)) fn(this.closeInfo);
    });
  }

  static async connect(wsUrl: string, origin: string): Promise<WsClient> {
    const ws = new WebSocket(wsUrl, { headers: { Origin: origin } });
    await new Promise<void>((resolve, reject) => {
      ws.once('open', () => resolve());
      ws.once('error', reject);
    });
    return new WsClient(ws);
  }

  send(payload: Record<string, unknown>) {
    this.ws.send(JSON.stringify(payload));
  }

  waitFor(pred: (m: Record<string, unknown>) => boolean, timeoutMs = 5_000) {
    const idx = this.messages.findIndex(pred);
    if (idx !== -1) {
      return Promise.resolve(this.messages.splice(idx, 1)[0]);
    }
    return new Promise<Record<string, unknown>>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`WS timeout. Seen: ${JSON.stringify(this.messages)}`)),
        timeoutMs
      );
      this.waiters.push({ pred, resolve, timer });
    });
  }

  waitForClose(timeoutMs = 5_000) {
    if (this.closeInfo) return Promise.resolve(this.closeInfo);
    return new Promise<{ code: number; reason: string }>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('WS close timeout')), timeoutMs);
      this.closeWaiters.push((info) => {
        clearTimeout(timer);
        resolve(info);
      });
    });
  }

  close() {
    if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
      this.ws.close(1000, 'TEST_CLOSE');
    }
  }
}

async function api<T = Record<string, unknown>>(
  baseUrl: string,
  path: string,
  opts: { method?: string; token?: string; body?: unknown } = {}
): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = {};
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}${path}`, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  return { status: res.status, data: (await res.json()) as T };
}

test('Online Session Stability & Auth Security Regression: token refresh, identity-switch rejection, revocation, transient WebRTC disconnect recovery, and termination authorization', async () => {
  const suffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const tag = suffix.slice(-7);

  const aliceSpec = {
    tokenV1: `stab_a1_${suffix}`,
    tokenV2: `stab_a2_${suffix}`,
    uid: `stab_uid_a_${suffix}`,
    handle: `sta_${tag}`,
  };
  const bobSpec = {
    tokenV1: `stab_b1_${suffix}`,
    uid: `stab_uid_b_${suffix}`,
    handle: `stb_${tag}`,
  };
  const caraSpec = {
    tokenV1: `stab_c1_${suffix}`,
    uid: `stab_uid_c_${suffix}`,
    handle: `stc_${tag}`,
  };

  TOKENS.set(aliceSpec.tokenV1, { uid: aliceSpec.uid, email: `${aliceSpec.handle}@example.com` });
  TOKENS.set(aliceSpec.tokenV2, { uid: aliceSpec.uid, email: `${aliceSpec.handle}@example.com` });
  TOKENS.set(bobSpec.tokenV1, { uid: bobSpec.uid, email: `${bobSpec.handle}@example.com` });
  TOKENS.set(caraSpec.tokenV1, { uid: caraSpec.uid, email: `${caraSpec.handle}@example.com` });

  const app = express();
  const verifyToken = async (token: string) => {
    const claims = TOKENS.get(token);
    if (!claims) throw new Error('Token invalid or revoked');
    return claims;
  };
  const signaling = new SignalingGateway({
    verifyToken,
    heartbeatIntervalMs: 25_000,
    authTimeoutMs: 3_000,
    reconnectGraceMs: 2_000,
    expirationSweepMs: 60_000,
  });
  mountApiRoutes(app, {
    verifyToken,
    deleteAuthIdentity: async () => {},
    signaling,
  });

  const server = http.createServer(app);
  signaling.attach(server);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const wsUrl = `ws://127.0.0.1:${port}/ws`;
  const origin = baseUrl;

  const sockets: WsClient[] = [];
  const dob = `${new Date().getUTCFullYear() - 24}-06-12`;

  try {
    const { data: cat } = await api<{ interests: Array<{ id: string }> }>(baseUrl, '/api/interests');
    const interestIds = cat.interests.slice(0, 3).map((i) => i.id);

    const onboard = async (token: string, handle: string, displayName: string) => {
      const s = await api<{ account: { id: string } }>(baseUrl, '/api/auth/sync', {
        method: 'POST',
        token,
      });
      assert.equal(s.status, 200);
      const ob = await api(baseUrl, '/api/onboarding', {
        method: 'POST',
        token,
        body: {
          dateOfBirth: dob,
          username: handle,
          displayName,
          interestIds,
          preferredBoothModes: ['four_frame_strip'],
          connectionIntent: 'photo_buddies',
        },
      });
      assert.equal(ob.status, 201);
      return s.data.account.id;
    };

    const aliceId = await onboard(aliceSpec.tokenV1, aliceSpec.handle, 'Alice Stab');
    const bobId = await onboard(bobSpec.tokenV1, bobSpec.handle, 'Bob Stab');
    await onboard(caraSpec.tokenV1, caraSpec.handle, 'Cara Intruder');

    // Connect Alice & Bob mutually
    const reqRes = await api<{ requestId: string }>(baseUrl, '/api/connection-requests', {
      method: 'POST',
      token: aliceSpec.tokenV1,
      body: { targetUsername: bobSpec.handle },
    });
    assert.equal(reqRes.status, 201);
    const accRes = await api(baseUrl, `/api/connection-requests/${reqRes.data.requestId}/accept`, {
      method: 'POST',
      token: bobSpec.tokenV1,
    });
    assert.equal(accRes.status, 200);

    // Start session and reach live 'connected' state
    const invRes = await api<{ session: { sessionId: string } }>(
      baseUrl,
      '/api/sessions/invitations',
      {
        method: 'POST',
        token: aliceSpec.tokenV1,
        body: { targetUsername: bobSpec.handle, note: 'Stability verification' },
      }
    );
    assert.equal(invRes.status, 201);
    const sessionId = invRes.data.session.sessionId;

    await api(baseUrl, `/api/sessions/${sessionId}/accept`, {
      method: 'POST',
      token: bobSpec.tokenV1,
    });

    const aliceWs = await WsClient.connect(wsUrl, origin);
    const bobWs = await WsClient.connect(wsUrl, origin);
    const caraWs = await WsClient.connect(wsUrl, origin);
    sockets.push(aliceWs, bobWs, caraWs);

    aliceWs.send({ type: 'auth', token: aliceSpec.tokenV1 });
    await aliceWs.waitFor((m) => m.type === 'auth:ok');
    bobWs.send({ type: 'auth', token: bobSpec.tokenV1 });
    await bobWs.waitFor((m) => m.type === 'auth:ok');
    caraWs.send({ type: 'auth', token: caraSpec.tokenV1 });
    await caraWs.waitFor((m) => m.type === 'auth:ok');

    aliceWs.send({ type: 'session:join', sessionId });
    bobWs.send({ type: 'session:join', sessionId });
    await aliceWs.waitFor((m) => m.type === 'session:state');
    await bobWs.waitFor((m) => m.type === 'session:state');

    await api(baseUrl, `/api/sessions/${sessionId}/media-consent`, {
      method: 'PATCH',
      token: aliceSpec.tokenV1,
      body: { mediaConsentGranted: true, readyForTransport: true, cameraEnabled: true, micEnabled: false },
    });
    await api(baseUrl, `/api/sessions/${sessionId}/media-consent`, {
      method: 'PATCH',
      token: bobSpec.tokenV1,
      body: { mediaConsentGranted: true, readyForTransport: true, cameraEnabled: true, micEnabled: false },
    });

    aliceWs.send({ type: 'webrtc:connection_state', sessionId, state: 'connected' });
    const connectedMsg = await bobWs.waitFor(
      (m) => m.type === 'session:state' && (m.session as { status: string }).status === 'connected'
    );
    assert.equal((connectedMsg.session as { status: string }).status, 'connected');

    // ------------------------------------------------------------------
    // 1. Live Auth Token Refresh (Same Identity) Must Preserve Active Session
    // ------------------------------------------------------------------
    aliceWs.send({ type: 'auth', token: aliceSpec.tokenV2 });
    const reauthOk = await aliceWs.waitFor((m) => m.type === 'auth:ok');
    assert.equal(reauthOk.userId, aliceId);
    assert.equal(aliceWs.closeInfo, null, 'Valid same-user token refresh must keep WS open');

    // Session stays connected and chat/signaling still works
    aliceWs.send({ type: 'session:chat', sessionId, text: 'Post-refresh ping' });
    const chatAfterRefresh = await bobWs.waitFor(
      (m) => m.type === 'session:chat' && m.text === 'Post-refresh ping'
    );
    assert.equal(chatAfterRefresh.fromUserId, aliceId);

    // ------------------------------------------------------------------
    // 2. Transient WebRTC Disconnect -> Reconnecting -> Connected Recovery
    // ------------------------------------------------------------------
    aliceWs.send({ type: 'webrtc:connection_state', sessionId, state: 'disconnected' });
    const reconnectingState = await bobWs.waitFor(
      (m) => m.type === 'session:state' && (m.session as { status: string }).status === 'reconnecting'
    );
    assert.equal((reconnectingState.session as { status: string }).status, 'reconnecting');

    // ICE restart relay works while reconnecting
    aliceWs.send({ type: 'webrtc:ice_restart', sessionId });
    const restartRelay = await bobWs.waitFor((m) => m.type === 'webrtc:ice_restart');
    assert.equal(restartRelay.fromUserId, aliceId);

    // Recovers back to connected
    aliceWs.send({ type: 'webrtc:connection_state', sessionId, state: 'connected' });
    const recoveredConnected = await bobWs.waitFor(
      (m) => m.type === 'session:state' && (m.session as { status: string }).status === 'connected'
    );
    assert.equal((recoveredConnected.session as { status: string }).status, 'connected');

    // ------------------------------------------------------------------
    // 3. Temporary WS Disconnection -> Reconnect Within Grace -> Full Recovery
    // ------------------------------------------------------------------
    aliceWs.messages.length = 0;
    bobWs.close();
    const peerReconn = await aliceWs.waitFor(
      (m) => m.type === 'peer:reconnecting' && m.sessionId === sessionId
    );
    assert.equal(peerReconn.sessionId, sessionId);

    const bobWs2 = await WsClient.connect(wsUrl, origin);
    sockets.push(bobWs2);
    bobWs2.send({ type: 'auth', token: bobSpec.tokenV1 });
    await bobWs2.waitFor((m) => m.type === 'auth:ok');
    aliceWs.messages.length = 0;
    bobWs2.send({ type: 'session:join', sessionId });
    await aliceWs.waitFor(
      (m) => m.type === 'session:state' && (m.session as { status: string }).status === 'connecting'
    );
    aliceWs.messages.length = 0;
    bobWs2.send({ type: 'webrtc:connection_state', sessionId, state: 'connected' });
    await aliceWs.waitFor(
      (m) => m.type === 'session:state' && (m.session as { status: string }).status === 'connected'
    );

    // ------------------------------------------------------------------
    // 4. Session Termination Authorization (Non-Participant Cara Rejected)
    // ------------------------------------------------------------------
    const caraHttpTerminate = await api<{ code: string }>(
      baseUrl,
      `/api/sessions/${sessionId}/terminate`,
      {
        method: 'POST',
        token: caraSpec.tokenV1,
        body: { reason: 'unauthorized_attempt' },
      }
    );
    assert.equal(caraHttpTerminate.status, 403);
    assert.equal(caraHttpTerminate.data.code, 'NOT_SESSION_PARTICIPANT');

    caraWs.send({ type: 'session:leave', sessionId });
    const caraWsErr = await caraWs.waitFor((m) => m.type === 'error');
    assert.equal(caraWsErr.code, 'NOT_SESSION_PARTICIPANT');

    // Confirm session is still active & connected
    const stillActive = await api<{ session: { status: string } }>(
      baseUrl,
      `/api/sessions/${sessionId}`,
      { token: aliceSpec.tokenV2 }
    );
    assert.equal(stillActive.status, 200);
    assert.equal(stillActive.data.session.status, 'connected');

    // ------------------------------------------------------------------
    // 5. Security: Identity Switch Attempt & Expired/Revoked Token Must Close WS
    // ------------------------------------------------------------------
    // Attempt to send Alice's token over Cara's authenticated socket -> IDENTITY_MISMATCH (4001)
    caraWs.send({ type: 'auth', token: aliceSpec.tokenV2 });
    const mismatchClose = await caraWs.waitForClose();
    assert.equal(mismatchClose.code, 4001);
    assert.equal(mismatchClose.reason, 'IDENTITY_MISMATCH');

    // Connect a fresh socket for Cara, then send an invalid/revoked token -> UNAUTHORIZED (4001)
    const caraWs2 = await WsClient.connect(wsUrl, origin);
    sockets.push(caraWs2);
    caraWs2.send({ type: 'auth', token: caraSpec.tokenV1 });
    await caraWs2.waitFor((m) => m.type === 'auth:ok');
    caraWs2.send({ type: 'auth', token: 'expired_or_revoked_token' });
    const revokedClose = await caraWs2.waitForClose();
    assert.equal(revokedClose.code, 4001);
    assert.equal(revokedClose.reason, 'UNAUTHORIZED');

    // Restrict Bob in DB and send token refresh -> ACCOUNT_RESTRICTED (4003)
    await db
      .update(users)
      .set({ accountStatus: 'restricted' })
      .where(eq(users.id, bobId));
    bobWs2.send({ type: 'auth', token: bobSpec.tokenV1 });
    const restrictedClose = await bobWs2.waitForClose();
    assert.equal(restrictedClose.code, 4003);
    assert.equal(restrictedClose.reason, 'ACCOUNT_RESTRICTED');

    // Restore Bob to active so cleanup runs cleanly, and authorize Alice to end session
    await db
      .update(users)
      .set({ accountStatus: 'active' })
      .where(eq(users.id, bobId));

    const aliceTerm = await api<{ terminated: boolean; status: string }>(
      baseUrl,
      `/api/sessions/${sessionId}/terminate`,
      {
        method: 'POST',
        token: aliceSpec.tokenV2,
        body: { reason: 'participant_left' },
      }
    );
    assert.equal(aliceTerm.status, 200);
    assert.equal(aliceTerm.data.terminated, true);
    assert.equal(aliceTerm.data.status, 'ended');
  } finally {
    for (const s of sockets) s.close();
    await signaling.shutdown();
    await new Promise<void>((r) => server.close(() => r()));

    const testUids = [aliceSpec.uid, bobSpec.uid, caraSpec.uid];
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
    TOKENS.delete(aliceSpec.tokenV1);
    TOKENS.delete(aliceSpec.tokenV2);
    TOKENS.delete(bobSpec.tokenV1);
    TOKENS.delete(caraSpec.tokenV1);
  }
});
