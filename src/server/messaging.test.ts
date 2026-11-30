import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { WebSocket } from 'ws';
import { eq, inArray, or } from 'drizzle-orm';
import { mountApiRoutes } from './app.ts';
import { SignalingGateway } from './ws-signaling.ts';
import { LocalPrivateDiskStorageAdapter } from './storage/local-private-adapter.ts';
import { db } from '../db/index.ts';
import {
  blocks,
  connectionRequests,
  connections,
  conversationParticipants,
  conversations,
  messageAttachments,
  messageReactions,
  messageRequests,
  messages,
  photoAssets,
  photoConsents,
  photoShares,
  photos,
  reports,
  safetyAuditEvents,
  users,
} from '../db/schema.ts';
import { SlidingWindowRateLimiter } from '../lib/session.ts';
import type { VerifiedTokenClaims } from './middleware/auth.ts';

const TEST_TOKENS = new Map<string, VerifiedTokenClaims>();

// Valid 1x1 PNG buffer (verified by magic bytes & dimensions)
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000100000001008060000001ff3ff610000001949444154789c636460f8cf400160c4801831060c180300068201015b58356f0000000049454e44ae426082',
  'hex'
);

async function startMessagingTestServer() {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'duetbooth-msg-test-'));
  const storage = new LocalPrivateDiskStorageAdapter(tmpDir);
  const app = express();

  const verifyToken = async (token: string) => {
    const claims = TEST_TOKENS.get(token);
    if (!claims) throw new Error('Invalid test token');
    return claims;
  };

  const signaling = new SignalingGateway({
    verifyToken,
    heartbeatIntervalMs: 30_000,
    authTimeoutMs: 2_000,
    reconnectGraceMs: 600,
    expirationSweepMs: 60_000,
    allowMissingOrigin: false,
  });

  mountApiRoutes(app, {
    verifyToken,
    deleteAuthIdentity: async () => {},
    signaling,
    mediaStorage: storage,
    messageSendRateLimiter: new SlidingWindowRateLimiter(30, 60_000),
    messageRequestRateLimiter: new SlidingWindowRateLimiter(3, 60_000),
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

  return {
    server,
    signaling,
    baseUrl,
    wsUrl,
    origin,
    cleanup: async () => {
      await signaling.shutdown();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    },
  };
}

async function apiJson<T = Record<string, unknown>>(
  baseUrl: string,
  route: string,
  options: { method?: string; token?: string; body?: unknown; headers?: Record<string, string> } = {}
): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = { ...(options.headers ?? {}) };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}${route}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = (await res.json()) as T;
  return { status: res.status, data };
}

async function uploadPrivatePhoto(
  baseUrl: string,
  token: string,
  meta: Record<string, unknown> = {}
) {
  const form = new FormData();
  form.set(
    'metadata',
    JSON.stringify({
      title: 'Test Studio Strip',
      caption: 'Private chat attachment test',
      collectionName: 'Studio',
      layoutId: 'four_photo_grid',
      captureMode: 'solo',
      mediaCategory: 'photobooth_composition',
      confirmSaveConsent: true,
      ...meta,
    })
  );
  form.set('primary', new Blob([VALID_PNG_BUFFER], { type: 'image/png' }), 'strip.png');
  const res = await fetch(`${baseUrl}/api/photos`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const data = (await res.json()) as {
    photo: { id: string; primaryAsset: { id: string } };
  };
  return { status: res.status, data };
}

class WsClient {
  public readonly ws: WebSocket;
  public readonly received: Array<Record<string, unknown>> = [];
  private waiters: Array<{
    pred: (msg: Record<string, unknown>) => boolean;
    resolve: (msg: Record<string, unknown>) => void;
    reject: (err: Error) => void;
    timer: ReturnType<typeof setTimeout>;
  }> = [];

  constructor(ws: WebSocket) {
    this.ws = ws;
    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString('utf8')) as Record<string, unknown>;
        this.received.push(msg);
        for (let i = this.waiters.length - 1; i >= 0; i--) {
          const w = this.waiters[i];
          if (w.pred(msg)) {
            clearTimeout(w.timer);
            this.waiters.splice(i, 1);
            w.resolve(msg);
          }
        }
      } catch {
        // Ignore
      }
    });
  }

  send(payload: Record<string, unknown>) {
    this.ws.send(JSON.stringify(payload));
  }

  waitFor(pred: (msg: Record<string, unknown>) => boolean, timeoutMs = 4000) {
    const existing = this.received.find(pred);
    if (existing) return Promise.resolve(existing);
    return new Promise<Record<string, unknown>>((resolve, reject) => {
      const timer = setTimeout(() => {
        const idx = this.waiters.findIndex((w) => w.resolve === resolve);
        if (idx >= 0) this.waiters.splice(idx, 1);
        reject(new Error(`Timed out waiting for WS message. Received: ${JSON.stringify(this.received)}`));
      }, timeoutMs);
      this.waiters.push({ pred, resolve, reject, timer });
    });
  }

  clearReceived() {
    this.received.length = 0;
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // Ignore
    }
  }
}

async function connectWs(wsUrl: string, origin: string, token: string): Promise<WsClient> {
  const ws = new WebSocket(wsUrl, { headers: { origin } });
  await new Promise<void>((resolve, reject) => {
    ws.once('open', () => resolve());
    ws.once('error', (err) => reject(err));
  });
  const client = new WsClient(ws);
  client.send({ type: 'auth', token });
  await client.waitFor((m) => m.type === 'auth:ok');
  client.clearReceived();
  return client;
}

test('Phase 11 Social Messaging end-to-end persistence, real-time WS, privacy, photo security & IDOR suite', async () => {
  const srv = await startMessagingTestServer();
  const suffix = Math.random().toString(36).slice(2, 8);
  const createdUserIds: string[] = [];
  const wsClients: WsClient[] = [];

  try {
    // Load 3 real interest IDs from catalog
    const interestsRes = await apiJson<{ interests: Array<{ id: string }> }>(
      srv.baseUrl,
      '/api/interests'
    );
    assert.equal(interestsRes.status, 200);
    const interestIds = interestsRes.data.interests.slice(0, 3).map((i) => i.id);
    assert.ok(interestIds.length >= 3);

    async function createOnboardedUser(label: string, dob = '1995-05-15') {
      const token = `tok_${label}_${suffix}`;
      const uid = `uid_${label}_${suffix}`;
      const email = `${label}_${suffix}@duetbooth.test`;
      const username = `${label}_${suffix}`.toLowerCase();
      TEST_TOKENS.set(token, { uid, email, emailVerified: true });

      const syncRes = await apiJson<{ account: { id: string } }>(srv.baseUrl, '/api/auth/sync', {
        method: 'POST',
        token,
      });
      assert.equal(syncRes.status, 200);
      const userId = syncRes.data.account.id;
      createdUserIds.push(userId);

      const onboardRes = await apiJson(srv.baseUrl, '/api/onboarding', {
        method: 'POST',
        token,
        body: {
          dateOfBirth: dob,
          username,
          displayName: `Member ${label.toUpperCase()}`,
          bio: 'Studio test member',
          preferredBoothModes: ['classic_two_panel'],
          connectionIntent: 'creative_hangout',
          interestIds,
        },
      });
      return { token, uid, userId, username, onboardStatus: onboardRes.status };
    }

    const alice = await createOnboardedUser('alice');
    const bob = await createOnboardedUser('bob');
    const charlie = await createOnboardedUser('charlie');
    const minor = await createOnboardedUser('minor', '2015-01-01');
    assert.equal(alice.onboardStatus, 201);
    assert.equal(bob.onboardStatus, 201);
    assert.equal(charlie.onboardStatus, 201);
    assert.equal(minor.onboardStatus, 403);

    // 1. Auth & 18+ eligibility enforcement
    const unauthRes = await apiJson(srv.baseUrl, '/api/messages/conversations');
    assert.equal(unauthRes.status, 401);

    const minorConvRes = await apiJson(srv.baseUrl, '/api/messages/conversations', {
      token: minor.token,
    });
    assert.equal(minorConvRes.status, 403);

    // 2. Non-connected users CANNOT start a direct conversation (message-request policy)
    const directNonConn = await apiJson<{ code: string }>(
      srv.baseUrl,
      '/api/messages/conversations',
      {
        method: 'POST',
        token: alice.token,
        body: { targetUserId: bob.userId },
      }
    );
    assert.equal(directNonConn.status, 403);
    assert.equal(directNonConn.data.code, 'MESSAGE_REQUEST_REQUIRED');

    // Self-conversation rejected
    const selfConv = await apiJson<{ code: string }>(srv.baseUrl, '/api/messages/conversations', {
      method: 'POST',
      token: alice.token,
      body: { targetUserId: alice.userId },
    });
    assert.equal(selfConv.status, 400);
    assert.equal(selfConv.data.code, 'SELF_CONVERSATION');

    // 3. Message request privacy toggle ('connections_only') blocks non-connected request
    const bobPrivOff = await apiJson(srv.baseUrl, '/api/me/privacy', {
      method: 'PATCH',
      token: bob.token,
      body: { allowMessageRequests: 'connections_only' },
    });
    assert.equal(bobPrivOff.status, 200);

    const reqDisabled = await apiJson<{ code: string }>(srv.baseUrl, '/api/messages/requests', {
      method: 'POST',
      token: alice.token,
      body: { targetUsername: bob.username, message: 'Hey Bob, want to shoot a strip?' },
    });
    assert.equal(reqDisabled.status, 403);
    assert.equal(reqDisabled.data.code, 'MESSAGE_REQUESTS_DISABLED');

    // Re-enable message requests for Bob
    await apiJson(srv.baseUrl, '/api/me/privacy', {
      method: 'PATCH',
      token: bob.token,
      body: { allowMessageRequests: 'everyone_eligible' },
    });

    // Send message request Alice -> Bob
    const reqCreate = await apiJson<{ outcome: string; request: { id: string } }>(
      srv.baseUrl,
      '/api/messages/requests',
      {
        method: 'POST',
        token: alice.token,
        body: { targetUserId: bob.userId, message: 'Hey Bob! Loved your analog film shots.' },
      }
    );
    assert.equal(reqCreate.status, 201);
    assert.equal(reqCreate.data.outcome, 'pending');
    const requestId = reqCreate.data.request.id;

    // Duplicate message request prevented
    const reqDup = await apiJson<{ code: string }>(srv.baseUrl, '/api/messages/requests', {
      method: 'POST',
      token: alice.token,
      body: { targetUserId: bob.userId, message: 'Duplicate request' },
    });
    assert.equal(reqDup.status, 409);
    assert.equal(reqDup.data.code, 'REQUEST_ALREADY_PENDING');

    // Sender cannot accept own request; outsider cannot accept or cancel
    const senderAccept = await apiJson(
      srv.baseUrl,
      `/api/messages/requests/${requestId}/accept`,
      { method: 'POST', token: alice.token }
    );
    assert.equal(senderAccept.status, 403);

    const charlieCancel = await apiJson(
      srv.baseUrl,
      `/api/messages/requests/${requestId}/cancel`,
      { method: 'POST', token: charlie.token }
    );
    assert.equal(charlieCancel.status, 403);

    // Bob sees incoming request and accepts it -> opens active conversation
    const bobReqs = await apiJson<{ incoming: Array<{ id: string }> }>(
      srv.baseUrl,
      '/api/messages/requests',
      { token: bob.token }
    );
    assert.equal(bobReqs.status, 200);
    assert.equal(bobReqs.data.incoming.length, 1);

    const acceptRes = await apiJson<{ status: string; conversationId: string }>(
      srv.baseUrl,
      `/api/messages/requests/${requestId}/accept`,
      { method: 'POST', token: bob.token }
    );
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.data.status, 'accepted');
    const conversationId = acceptRes.data.conversationId;
    assert.ok(conversationId);

    // Duplicate conversation prevention: opening again from Alice returns the exact same ID
    const reopen = await apiJson<{ conversation: { id: string }; created: boolean }>(
      srv.baseUrl,
      '/api/messages/conversations',
      {
        method: 'POST',
        token: alice.token,
        body: { targetUserId: bob.userId },
      }
    );
    assert.equal(reopen.status, 200);
    assert.equal(reopen.data.conversation.id, conversationId);
    assert.equal(reopen.data.created, false);

    // 4. IDOR protection: Charlie (outsider) cannot view, send, or mutate Alice<->Bob conversation
    const charlieDetail = await apiJson(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}`,
      { token: charlie.token }
    );
    assert.equal(charlieDetail.status, 404);

    const charlieMsgs = await apiJson(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages`,
      { token: charlie.token }
    );
    assert.equal(charlieMsgs.status, 404);

    const charlieSend = await apiJson(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages`,
      { method: 'POST', token: charlie.token, body: { text: 'Unauthorized intrusion' } }
    );
    assert.equal(charlieSend.status, 404);

    // 5. Real-time WebSocket messaging, identity-spoof rejection, idempotency, typing, read receipts
    const aliceWs = await connectWs(srv.wsUrl, srv.origin, alice.token);
    const bobWs = await connectWs(srv.wsUrl, srv.origin, bob.token);
    wsClients.push(aliceWs, bobWs);

    // Identity spoof attempt over WS rejected
    aliceWs.send({
      type: 'message:send',
      conversationId,
      senderId: bob.userId,
      text: 'Spoofed sender',
    });
    const spoofErr = await aliceWs.waitFor((m) => m.type === 'error');
    assert.equal(spoofErr.code, 'IDENTITY_SPOOF_REJECTED');
    aliceWs.clearReceived();

    // Send real-time message over WS with idempotencyKey
    const idemKey = `ws-msg-${suffix}-1`;
    aliceWs.send({
      type: 'message:send',
      conversationId,
      text: 'Live over WebSocket!',
      idempotencyKey: idemKey,
    });

    const [ackMsg, bobCreated] = await Promise.all([
      aliceWs.waitFor((m) => m.type === 'message:acknowledged'),
      bobWs.waitFor((m) => m.type === 'message:created'),
    ]);
    assert.equal(ackMsg.deduplicated, false);
    const wsMessageId = (ackMsg.message as { id: string }).id;
    assert.equal((bobCreated.message as { id: string }).id, wsMessageId);
    assert.equal((bobCreated.message as { body: string }).body, 'Live over WebSocket!');

    // Retry exact same idempotencyKey -> deduplicated=true, same message ID, no duplicate DB row
    aliceWs.clearReceived();
    aliceWs.send({
      type: 'message:send',
      conversationId,
      text: 'Live over WebSocket!',
      idempotencyKey: idemKey,
    });
    const dupAck = await aliceWs.waitFor((m) => m.type === 'message:acknowledged');
    assert.equal(dupAck.deduplicated, true);
    assert.equal((dupAck.message as { id: string }).id, wsMessageId);

    // Typing indicator delivered ephemerally when enabled
    bobWs.clearReceived();
    aliceWs.send({ type: 'message:typing', conversationId });
    const typingEvt = await bobWs.waitFor((m) => m.type === 'message:typing');
    assert.equal(typingEvt.fromUserId, alice.userId);

    // Disable typing indicators for Alice -> typing event suppressed
    await apiJson(srv.baseUrl, '/api/me/privacy', {
      method: 'PATCH',
      token: alice.token,
      body: { showTypingIndicators: false },
    });
    bobWs.clearReceived();
    aliceWs.send({ type: 'message:typing', conversationId });
    await new Promise((r) => setTimeout(r, 120));
    assert.equal(
      bobWs.received.some((m) => m.type === 'message:typing'),
      false
    );

    // Read receipt delivered when both allow it
    aliceWs.clearReceived();
    bobWs.send({ type: 'message:read', conversationId, upToMessageId: wsMessageId });
    const readEvt = await aliceWs.waitFor((m) => m.type === 'message:read');
    assert.equal(readEvt.readerUserId, bob.userId);
    assert.equal(readEvt.lastReadMessageId, wsMessageId);

    // Disable read receipts for Bob -> peerLastReadMessageId hidden from Alice!
    await apiJson(srv.baseUrl, '/api/me/privacy', {
      method: 'PATCH',
      token: bob.token,
      body: { showReadReceipts: false },
    });
    const detailNoReceipts = await apiJson<{
      conversation: { canShowReadReceipts: boolean; peerLastReadMessageId: string | null };
    }>(srv.baseUrl, `/api/messages/conversations/${conversationId}`, { token: alice.token });
    assert.equal(detailNoReceipts.data.conversation.canShowReadReceipts, false);
    assert.equal(detailNoReceipts.data.conversation.peerLastReadMessageId, null);

    // 6. Edit, Reply, React, Delete for Me, Delete for Everyone, Theme, Search & Pagination
    const editRes = await apiJson<{ message: { body: string; editedAt: string | null } }>(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages/${wsMessageId}`,
      { method: 'PATCH', token: alice.token, body: { text: 'Live over WebSocket! (edited)' } }
    );
    assert.equal(editRes.status, 200);
    assert.equal(editRes.data.message.body, 'Live over WebSocket! (edited)');
    assert.ok(editRes.data.message.editedAt);

    // Bob cannot edit Alice's message
    const bobEdit = await apiJson(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages/${wsMessageId}`,
      { method: 'PATCH', token: bob.token, body: { text: 'Hijacked' } }
    );
    assert.equal(bobEdit.status, 403);

    // Bob replies to Alice's message & reacts
    const replyRes = await apiJson<{
      message: { id: string; replyTo: { id: string; bodyPreview: string } | null };
    }>(srv.baseUrl, `/api/messages/conversations/${conversationId}/messages`, {
      method: 'POST',
      token: bob.token,
      body: { text: 'Count me in for a 4-frame strip!', replyToMessageId: wsMessageId },
    });
    assert.equal(replyRes.status, 201);
    assert.equal(replyRes.data.message.replyTo?.id, wsMessageId);
    const replyMsgId = replyRes.data.message.id;

    const reactAdd = await apiJson<{ reactions: Array<{ emoji: string; count: number }> }>(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages/${wsMessageId}/reaction`,
      { method: 'PUT', token: bob.token, body: { emoji: '🔥' } }
    );
    assert.equal(reactAdd.status, 200);
    assert.equal(reactAdd.data.reactions[0]?.emoji, '🔥');
    assert.equal(reactAdd.data.reactions[0]?.count, 1);

    // Toggle same reaction off
    const reactToggleOff = await apiJson<{ reactions: Array<{ emoji: string }> }>(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages/${wsMessageId}/reaction`,
      { method: 'PUT', token: bob.token, body: { emoji: '🔥' } }
    );
    assert.equal(reactToggleOff.status, 200);
    assert.equal(reactToggleOff.data.reactions.length, 0);

    // Delete for me (Alice hides Bob's reply; Bob still sees it)
    const delForMe = await apiJson(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages/${replyMsgId}?scope=me`,
      { method: 'DELETE', token: alice.token }
    );
    assert.equal(delForMe.status, 200);

    const aliceHistory = await apiJson<{ messages: Array<{ id: string }> }>(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages`,
      { token: alice.token }
    );
    assert.equal(
      aliceHistory.data.messages.some((m) => m.id === replyMsgId),
      false
    );

    const bobHistory = await apiJson<{ messages: Array<{ id: string }> }>(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages`,
      { token: bob.token }
    );
    assert.equal(
      bobHistory.data.messages.some((m) => m.id === replyMsgId),
      true
    );

    // Bob cannot delete Alice's message for everyone
    const bobDelEveryone = await apiJson(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages/${wsMessageId}?scope=everyone`,
      { method: 'DELETE', token: bob.token }
    );
    assert.equal(bobDelEveryone.status, 403);

    // Alice deletes her own message for everyone
    const aliceDelEveryone = await apiJson(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages/${wsMessageId}?scope=everyone`,
      { method: 'DELETE', token: alice.token }
    );
    assert.equal(aliceDelEveryone.status, 200);

    const bobAfterDel = await apiJson<{
      messages: Array<{ id: string; body: string; isDeletedForEveryone: boolean }>;
    }>(srv.baseUrl, `/api/messages/conversations/${conversationId}/messages`, { token: bob.token });
    const redacted = bobAfterDel.data.messages.find((m) => m.id === wsMessageId);
    assert.equal(redacted?.isDeletedForEveryone, true);
    assert.equal(redacted?.body, '');

    // Theme update & broadcast
    bobWs.clearReceived();
    const themeRes = await apiJson<{ conversation: { theme: string } }>(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}`,
      { method: 'PATCH', token: alice.token, body: { theme: 'lavender', isPinned: true } }
    );
    assert.equal(themeRes.status, 200);
    assert.equal(themeRes.data.conversation.theme, 'lavender');
    const themeWsEvt = await bobWs.waitFor((m) => m.type === 'conversation:updated');
    assert.equal(themeWsEvt.theme, 'lavender');

    // 7. Private Photo Attachment Security + Dual-Capture Consent + Revocation on Delete
    const uploadedSolo = await uploadPrivatePhoto(srv.baseUrl, alice.token, {
      captureMode: 'solo',
      title: 'Alice Solo Strip',
    });
    assert.equal(uploadedSolo.status, 201);
    const soloPhotoId = uploadedSolo.data.photo.id;
    const soloAssetId = uploadedSolo.data.photo.primaryAsset.id;

    // Before attaching, Bob CANNOT fetch Alice's private media
    const bobPreAttach = await fetch(`${srv.baseUrl}/api/media/${soloAssetId}`, {
      headers: { Authorization: `Bearer ${bob.token}` },
    });
    assert.equal(bobPreAttach.status, 403);

    // Bob CANNOT attach Alice's photo
    const bobStealPhoto = await apiJson<{ code: string }>(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages`,
      { method: 'POST', token: bob.token, body: { photoId: soloPhotoId } }
    );
    assert.equal(bobStealPhoto.status, 403);
    assert.equal(bobStealPhoto.data.code, 'PHOTO_ACCESS_DENIED');

    // Alice attaches her solo photo to the chat
    const photoMsgRes = await apiJson<{
      message: { id: string; messageType: string; attachments: Array<{ assetId: string }> };
    }>(srv.baseUrl, `/api/messages/conversations/${conversationId}/messages`, {
      method: 'POST',
      token: alice.token,
      body: { photoId: soloPhotoId, text: 'Check out this booth strip!' },
    });
    assert.equal(photoMsgRes.status, 201);
    assert.equal(photoMsgRes.data.message.messageType, 'photo');
    assert.equal(photoMsgRes.data.message.attachments[0]?.assetId, soloAssetId);

    // Now Bob CAN read the private media asset, while outsider Charlie STILL gets 403!
    const bobMedia = await fetch(`${srv.baseUrl}/api/media/${soloAssetId}`, {
      headers: { Authorization: `Bearer ${bob.token}` },
    });
    assert.equal(bobMedia.status, 200);

    const charlieMedia = await fetch(`${srv.baseUrl}/api/media/${soloAssetId}`, {
      headers: { Authorization: `Bearer ${charlie.token}` },
    });
    assert.equal(charlieMedia.status, 403);

    // Dual-capture photo with Charlie CANNOT be sent to Bob without Charlie's consent
    const uploadedDual = await uploadPrivatePhoto(srv.baseUrl, alice.token, {
      captureMode: 'solo',
      title: 'Alice + Charlie Strip',
    });
    assert.equal(uploadedDual.status, 201);
    await db
      .update(photos)
      .set({ captureMode: 'dual', coParticipantUserId: charlie.userId })
      .where(eq(photos.id, uploadedDual.data.photo.id));
    const dualSendToBob = await apiJson<{ code: string }>(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages`,
      { method: 'POST', token: alice.token, body: { photoId: uploadedDual.data.photo.id } }
    );
    assert.equal(dualSendToBob.status, 403);
    assert.equal(dualSendToBob.data.code, 'DUAL_CONSENT_REQUIRED');

    // Deleting Alice's solo photo immediately revokes Bob's media access
    const delPhotoRes = await apiJson(srv.baseUrl, `/api/photos/${soloPhotoId}`, {
      method: 'DELETE',
      token: alice.token,
    });
    assert.equal(delPhotoRes.status, 200);

    const bobPostDeleteMedia = await fetch(`${srv.baseUrl}/api/media/${soloAssetId}`, {
      headers: { Authorization: `Bearer ${bob.token}` },
    });
    assert.ok(bobPostDeleteMedia.status === 403 || bobPostDeleteMedia.status === 404);

    // 8. Report message + Block enforcement mid-conversation
    const reportMsgRes = await apiJson<{ reportId: string; targetType: string }>(
      srv.baseUrl,
      '/api/reports',
      {
        method: 'POST',
        token: bob.token,
        body: {
          targetUserId: alice.userId,
          targetType: 'message',
          category: 'spam',
          details: 'Automated message safety report test.',
          conversationId,
          messageId: photoMsgRes.data.message.id,
          alsoBlock: false,
        },
      }
    );
    assert.equal(reportMsgRes.status, 201);
    assert.equal(reportMsgRes.data.targetType, 'message');

    // Block Alice -> neither user can send messages anymore
    const blockRes = await apiJson(srv.baseUrl, '/api/blocks', {
      method: 'POST',
      token: bob.token,
      body: { targetUserId: alice.userId, reason: 'Messaging block test' },
    });
    assert.equal(blockRes.status, 201);

    const sendAfterBlock = await apiJson<{ code: string }>(
      srv.baseUrl,
      `/api/messages/conversations/${conversationId}/messages`,
      { method: 'POST', token: alice.token, body: { text: 'Should be blocked' } }
    );
    assert.equal(sendAfterBlock.status, 403);
    assert.equal(sendAfterBlock.data.code, 'USER_BLOCKED');

    // 9. Message request rate limiting (configured to 3 / 60s for test)
    const r1 = await apiJson(srv.baseUrl, '/api/messages/requests', {
      method: 'POST',
      token: charlie.token,
      body: { targetUserId: bob.userId, message: 'Hello Bob 1' },
    });
    assert.equal(r1.status, 201);
    const req1Id = (r1.data as { request: { id: string } }).request.id;
    await apiJson(srv.baseUrl, `/api/messages/requests/${req1Id}/cancel`, {
      method: 'POST',
      token: charlie.token,
    });
    const r2 = await apiJson(srv.baseUrl, '/api/messages/requests', {
      method: 'POST',
      token: charlie.token,
      body: { targetUserId: bob.userId, message: 'Hello Bob 2' },
    });
    assert.equal(r2.status, 201);
    await apiJson(
      srv.baseUrl,
      `/api/messages/requests/${(r2.data as { request: { id: string } }).request.id}/cancel`,
      { method: 'POST', token: charlie.token }
    );
    const r3 = await apiJson(srv.baseUrl, '/api/messages/requests', {
      method: 'POST',
      token: charlie.token,
      body: { targetUserId: bob.userId, message: 'Hello Bob 3' },
    });
    assert.equal(r3.status, 201);
    const r4 = await apiJson<{ code: string }>(srv.baseUrl, '/api/messages/requests', {
      method: 'POST',
      token: charlie.token,
      body: { targetUserId: alice.userId, message: 'Rate limited 4th' },
    });
    assert.equal(r4.status, 429);
    assert.equal(r4.data.code, 'MESSAGE_REQUEST_RATE_LIMITED');
  } finally {
    for (const c of wsClients) c.close();
    await srv.cleanup();
    if (createdUserIds.length > 0) {
      await db
        .delete(safetyAuditEvents)
        .where(
          or(
            inArray(safetyAuditEvents.actorUserId, createdUserIds),
            inArray(safetyAuditEvents.targetUserId, createdUserIds)
          )
        )
        .catch(() => {});
      await db
        .delete(reports)
        .where(
          or(
            inArray(reports.reporterId, createdUserIds),
            inArray(reports.reportedUserId, createdUserIds)
          )
        )
        .catch(() => {});
      await db
        .delete(messageAttachments)
        .where(inArray(messageAttachments.ownerUserId, createdUserIds))
        .catch(() => {});
      await db
        .delete(messageReactions)
        .where(inArray(messageReactions.userId, createdUserIds))
        .catch(() => {});
      await db
        .delete(messageRequests)
        .where(
          or(
            inArray(messageRequests.senderId, createdUserIds),
            inArray(messageRequests.recipientId, createdUserIds)
          )
        )
        .catch(() => {});
      await db
        .delete(conversationParticipants)
        .where(inArray(conversationParticipants.userId, createdUserIds))
        .catch(() => {});
      await db
        .delete(conversations)
        .where(
          or(
            inArray(conversations.userAId, createdUserIds),
            inArray(conversations.userBId, createdUserIds)
          )
        )
        .catch(() => {});
      await db
        .delete(messages)
        .where(inArray(messages.senderId, createdUserIds))
        .catch(() => {});
      await db
        .delete(photoConsents)
        .where(inArray(photoConsents.actorUserId, createdUserIds))
        .catch(() => {});
      await db
        .delete(photoShares)
        .where(
          or(
            inArray(photoShares.ownerUserId, createdUserIds),
            inArray(photoShares.recipientUserId, createdUserIds)
          )
        )
        .catch(() => {});
      await db.delete(photos).where(inArray(photos.ownerUserId, createdUserIds)).catch(() => {});
      await db
        .delete(photoAssets)
        .where(inArray(photoAssets.ownerUserId, createdUserIds))
        .catch(() => {});
      await db
        .delete(blocks)
        .where(
          or(inArray(blocks.blockerId, createdUserIds), inArray(blocks.blockedId, createdUserIds))
        )
        .catch(() => {});
      await db
        .delete(connections)
        .where(
          or(
            inArray(connections.userAId, createdUserIds),
            inArray(connections.userBId, createdUserIds)
          )
        )
        .catch(() => {});
      await db
        .delete(connectionRequests)
        .where(
          or(
            inArray(connectionRequests.senderId, createdUserIds),
            inArray(connectionRequests.recipientId, createdUserIds)
          )
        )
        .catch(() => {});
      await db.delete(users).where(inArray(users.id, createdUserIds)).catch(() => {});
    }
  }
});
