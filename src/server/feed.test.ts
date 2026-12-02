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
import { closeDatabasePool, db } from '../db/index.ts';
import {
  blocks,
  connectionRequests,
  connections,
  feedActivityEvents,
  feedNotifications,
  feedPosts,
  moderationActions,
  photoConsents,
  photos,
  postComments,
  postReactions,
  reports,
  safetyAuditEvents,
  users,
} from '../db/schema.ts';
import { SlidingWindowRateLimiter } from '../lib/session.ts';
import type { VerifiedTokenClaims } from './middleware/auth.ts';

const TEST_TOKENS = new Map<string, VerifiedTokenClaims>();

// Valid 16x16 PNG buffer verified by magic bytes & dimensions
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000100000001008060000001ff3ff610000001949444154789c636460f8cf400160c4801831060c180300068201015b58356f0000000049454e44ae426082',
  'hex'
);

async function startFeedTestServer(overrides?: {
  feedPostRateLimiter?: SlidingWindowRateLimiter;
  feedCommentRateLimiter?: SlidingWindowRateLimiter;
  feedReactionRateLimiter?: SlidingWindowRateLimiter;
}) {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'duetbooth-feed-test-'));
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
    feedPostRateLimiter: overrides?.feedPostRateLimiter ?? new SlidingWindowRateLimiter(40, 60_000),
    feedCommentRateLimiter:
      overrides?.feedCommentRateLimiter ?? new SlidingWindowRateLimiter(60, 60_000),
    feedReactionRateLimiter:
      overrides?.feedReactionRateLimiter ?? new SlidingWindowRateLimiter(80, 60_000),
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
  options: { method?: string; token?: string; body?: unknown } = {}
): Promise<{ status: number; data: T; headers: Headers }> {
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}${route}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = (await res.json()) as T;
  return { status: res.status, data, headers: res.headers };
}

async function onboardTestUser(
  baseUrl: string,
  opts: {
    token: string;
    uid: string;
    email: string;
    username: string;
    displayName: string;
    role?: 'member' | 'moderator' | 'admin';
  }
) {
  TEST_TOKENS.set(opts.token, {
    uid: opts.uid,
    email: opts.email,
    emailVerified: true,
  });

  const syncRes = await apiJson<{ account: { id: string } }>(baseUrl, '/api/auth/sync', {
    method: 'POST',
    token: opts.token,
  });
  assert.equal(syncRes.status, 200, `Expected auth/sync 200 for ${opts.username}: ${JSON.stringify(syncRes.data)}`);

  const interestsRes = await apiJson<{ interests: Array<{ id: string }> }>(baseUrl, '/api/interests');
  assert.equal(interestsRes.status, 200);
  const interestIds = interestsRes.data.interests.slice(0, 3).map((i) => i.id);

  const reg = await apiJson<{ account: { id: string } }>(baseUrl, '/api/onboarding', {
    method: 'POST',
    token: opts.token,
    body: {
      dateOfBirth: '1997-04-12',
      username: opts.username,
      displayName: opts.displayName,
      bio: `${opts.displayName} studio feed profile`,
      preferredBoothModes: ['classic_two_panel'],
      connectionIntent: 'creative_hangout',
      interestIds,
    },
  });
  assert.equal(reg.status, 201, `Expected onboarding 201 for ${opts.username}: ${JSON.stringify(reg.data)}`);

  const userId = syncRes.data.account.id;
  if (opts.role && opts.role !== 'member') {
    await db
      .update(users)
      .set({ role: opts.role })
      .where(eq(users.id, userId));
  }

  return {
    userId,
    token: opts.token,
    username: opts.username,
    displayName: opts.displayName,
  };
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
      title: 'Feed Test Strip',
      caption: 'Captured inside DuetBooth',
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
  assert.equal(res.status, 201, `Expected photo upload 201: ${JSON.stringify(data)}`);
  return data.photo;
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

test('Phase 14 Activity & Social Feed end-to-end persistence, privacy, consent, reactions, comments, notifications, moderation & cleanup suite', async () => {
  const srv = await startFeedTestServer();
  const suffix = Math.random().toString(36).slice(2, 8);
  const createdUserIds: string[] = [];
  const wsClients: WsClient[] = [];

  try {
    // Provision 4 users: Alice (author), Bob (mutual connection), Cara (non-connection), Mod (moderator)
    const alice = await onboardTestUser(srv.baseUrl, {
      token: `tok-alice-${suffix}`,
      uid: `uid-alice-${suffix}`,
      email: `alice_${suffix}@feed.test`,
      username: `alice_f_${suffix}`,
      displayName: 'Alice Studio',
    });
    const bob = await onboardTestUser(srv.baseUrl, {
      token: `tok-bob-${suffix}`,
      uid: `uid-bob-${suffix}`,
      email: `bob_${suffix}@feed.test`,
      username: `bob_f_${suffix}`,
      displayName: 'Bob Film',
    });
    const cara = await onboardTestUser(srv.baseUrl, {
      token: `tok-cara-${suffix}`,
      uid: `uid-cara-${suffix}`,
      email: `cara_${suffix}@feed.test`,
      username: `cara_f_${suffix}`,
      displayName: 'Cara Lens',
    });
    const mod = await onboardTestUser(srv.baseUrl, {
      token: `tok-mod-${suffix}`,
      uid: `uid-mod-${suffix}`,
      email: `mod_${suffix}@feed.test`,
      username: `mod_f_${suffix}`,
      displayName: 'Mod Trust',
      role: 'moderator',
    });
    createdUserIds.push(alice.userId, bob.userId, cara.userId, mod.userId);

    // Connect Alice <-> Bob mutually
    const reqConn = await apiJson<{ requestId?: string; outcome?: string }>(
      srv.baseUrl,
      '/api/connection-requests',
      {
        method: 'POST',
        token: alice.token,
        body: { targetUsername: bob.username, note: 'Let us connect!' },
      }
    );
    assert.equal(reqConn.status, 201);
    const accConn = await apiJson(
      srv.baseUrl,
      `/api/connection-requests/${reqConn.data.requestId}/accept`,
      { method: 'POST', token: bob.token }
    );
    assert.equal(accConn.status, 200);

    // Connect WS clients for Alice and Bob to verify live feed notification delivery
    const aliceWs = await connectWs(srv.wsUrl, srv.origin, alice.token);
    const bobWs = await connectWs(srv.wsUrl, srv.origin, bob.token);
    wsClients.push(aliceWs, bobWs);

    // Upload private gallery photos for Alice
    const photoConnOnly = await uploadPrivatePhoto(srv.baseUrl, alice.token, {
      title: 'Connections Strip',
      editRecipe: {
        version: 1,
        layoutId: 'four_photo_grid',
        virtualStudio: { environmentId: 'neon_studio' },
      },
    });
    const photoEveryone = await uploadPrivatePhoto(srv.baseUrl, alice.token, {
      title: 'Public Gallery Strip',
    });
    const photoOnlyMe = await uploadPrivatePhoto(srv.baseUrl, alice.token, {
      title: 'Private Archive Strip',
    });

    // 1. Photo ownership validation: Bob cannot publish Alice's photo
    const stolenPublish = await apiJson(srv.baseUrl, '/api/feed/posts', {
      method: 'POST',
      token: bob.token,
      body: {
        photoId: photoConnOnly.id,
        caption: 'Attempting to post someone else photo',
        audience: 'connections_only',
      },
    });
    assert.equal(stolenPublish.status, 403, 'Non-owner must be rejected when publishing another user photo');

    // 2. Hidden profile cannot publish an 'everyone' post
    const hideAlice = await apiJson(srv.baseUrl, '/api/me/privacy', {
      method: 'PATCH',
      token: alice.token,
      body: { profileVisibility: 'hidden' },
    });
    assert.equal(hideAlice.status, 200);
    const hiddenEveryoneAttempt = await apiJson<{ code?: string }>(srv.baseUrl, '/api/feed/posts', {
      method: 'POST',
      token: alice.token,
      body: {
        photoId: photoEveryone.id,
        caption: 'Should be rejected while hidden',
        audience: 'everyone',
      },
    });
    assert.equal(hiddenEveryoneAttempt.status, 400);
    assert.equal(hiddenEveryoneAttempt.data.code, 'HIDDEN_PROFILE_PUBLIC_POST_DISALLOWED');

    // Restore Alice visibility to eligible_discovery
    await apiJson(srv.baseUrl, '/api/me/privacy', {
      method: 'PATCH',
      token: alice.token,
      body: { profileVisibility: 'eligible_discovery' },
    });

    // 3. Publish posts across all 3 audiences (explicitly, never auto-published on upload)
    const feedBeforePublish = await apiJson<{ posts: unknown[] }>(srv.baseUrl, '/api/feed', {
      token: alice.token,
    });
    assert.equal(feedBeforePublish.status, 200);
    assert.equal(
      feedBeforePublish.data.posts.length,
      0,
      'Uploaded private gallery photos must NEVER auto-publish to feed'
    );

    const createConnPost = await apiJson<{ post: Record<string, unknown> }>(
      srv.baseUrl,
      '/api/feed/posts',
      {
        method: 'POST',
        token: alice.token,
        body: {
          photoId: photoConnOnly.id,
          caption: 'Golden hour booth strip with connections',
          audience: 'connections_only',
        },
      }
    );
    assert.equal(createConnPost.status, 201);
    const connPostId = createConnPost.data.post.id as string;
    // Never expose storage keys or permanent private URLs
    const serializedPost = JSON.stringify(createConnPost.data.post);
    assert.ok(!serializedPost.includes('storageKey') && !serializedPost.includes('storage_key'));
    assert.equal(createConnPost.data.post.studioEnvironmentId, 'neon_studio');

    const createEveryonePost = await apiJson<{ post: { id: string } }>(
      srv.baseUrl,
      '/api/feed/posts',
      {
        method: 'POST',
        token: alice.token,
        body: {
          photoId: photoEveryone.id,
          caption: 'Public eligible community strip',
          audience: 'everyone',
        },
      }
    );
    assert.equal(createEveryonePost.status, 201);
    const everyonePostId = createEveryonePost.data.post.id;

    const createOnlyMePost = await apiJson<{ post: { id: string } }>(
      srv.baseUrl,
      '/api/feed/posts',
      {
        method: 'POST',
        token: alice.token,
        body: {
          photoId: photoOnlyMe.id,
          caption: 'Private only-me journal entry',
          audience: 'only_me',
        },
      }
    );
    assert.equal(createOnlyMePost.status, 201);
    const onlyMePostId = createOnlyMePost.data.post.id;

    // 4. Audience enforcement & authenticated media delivery checks
    // Alice (owner) sees all 3 in reverse chronological order
    const aliceFeed = await apiJson<{ posts: Array<{ id: string }> }>(
      srv.baseUrl,
      '/api/feed?filter=all&limit=10',
      { token: alice.token }
    );
    assert.equal(aliceFeed.status, 200);
    assert.deepEqual(
      aliceFeed.data.posts.map((p) => p.id),
      [onlyMePostId, everyonePostId, connPostId]
    );

    // Bob (connection) sees everyone + connections_only, NEVER only_me
    const bobFeed = await apiJson<{ posts: Array<{ id: string }> }>(
      srv.baseUrl,
      '/api/feed?filter=all&limit=10',
      { token: bob.token }
    );
    assert.equal(bobFeed.status, 200);
    assert.ok(bobFeed.data.posts.some((p) => p.id === connPostId));
    assert.ok(bobFeed.data.posts.some((p) => p.id === everyonePostId));
    assert.ok(!bobFeed.data.posts.some((p) => p.id === onlyMePostId));

    const bobGetOnlyMe = await apiJson(srv.baseUrl, `/api/feed/posts/${onlyMePostId}`, {
      token: bob.token,
    });
    assert.equal(bobGetOnlyMe.status, 404, 'Connection must not access only_me post');

    // Authenticated media proxy: Bob CAN fetch connPost media, CANNOT fetch onlyMe media
    const bobConnMedia = await fetch(
      `${srv.baseUrl}/api/media/${photoConnOnly.primaryAsset.id}`,
      { headers: { Authorization: `Bearer ${bob.token}` } }
    );
    assert.equal(bobConnMedia.status, 200, 'Connection must be authorized to stream feed post media');
    const bobOnlyMeMedia = await fetch(
      `${srv.baseUrl}/api/media/${photoOnlyMe.primaryAsset.id}`,
      { headers: { Authorization: `Bearer ${bob.token}` } }
    );
    assert.equal(bobOnlyMeMedia.status, 403, 'Connection must be denied media for only_me post');

    // Cara (non-connection) sees everyone, CANNOT see connections_only or only_me, and is denied connPost media
    const caraFeed = await apiJson<{ posts: Array<{ id: string }> }>(
      srv.baseUrl,
      '/api/feed?filter=all&limit=10',
      { token: cara.token }
    );
    assert.equal(caraFeed.status, 200);
    assert.ok(caraFeed.data.posts.some((p) => p.id === everyonePostId));
    assert.ok(!caraFeed.data.posts.some((p) => p.id === connPostId));
    assert.ok(!caraFeed.data.posts.some((p) => p.id === onlyMePostId));

    const caraConnMedia = await fetch(
      `${srv.baseUrl}/api/media/${photoConnOnly.primaryAsset.id}`,
      { headers: { Authorization: `Bearer ${cara.token}` } }
    );
    assert.equal(caraConnMedia.status, 403, 'Non-connection must be denied connections_only media');
    const caraEveryoneMedia = await fetch(
      `${srv.baseUrl}/api/media/${photoEveryone.primaryAsset.id}`,
      { headers: { Authorization: `Bearer ${cara.token}` } }
    );
    assert.equal(caraEveryoneMedia.status, 200, 'Eligible viewer must be allowed everyone post media');

    // 5. Dual-capture co-participant consent enforcement
    const dualPhoto = await uploadPrivatePhoto(srv.baseUrl, alice.token, {
      title: 'Dual Capture Strip',
      captureMode: 'dual',
    });
    // Mark photo as having Bob as co-participant without approved co-participant consent
    await db
      .update(photos)
      .set({ coParticipantUserId: bob.userId })
      .where(eq(photos.id, dualPhoto.id));

    const dualPublishRejected = await apiJson<{ code?: string }>(srv.baseUrl, '/api/feed/posts', {
      method: 'POST',
      token: alice.token,
      body: {
        photoId: dualPhoto.id,
        caption: 'Dual strip before consent',
        audience: 'connections_only',
      },
    });
    assert.equal(dualPublishRejected.status, 400);
    assert.equal(dualPublishRejected.data.code, 'DUAL_CONSENT_REQUIRED');

    // Record co-participant approval consent and verify publish now succeeds
    await db.insert(photoConsents).values({
      photoId: dualPhoto.id,
      actorUserId: bob.userId,
      consentType: 'dual_save_co_participant',
      decision: 'approved',
    });
    const dualPublishOk = await apiJson<{ post: { id: string } }>(srv.baseUrl, '/api/feed/posts', {
      method: 'POST',
      token: alice.token,
      body: {
        photoId: dualPhoto.id,
        caption: 'Dual strip with mutual approval',
        audience: 'connections_only',
      },
    });
    assert.equal(dualPublishOk.status, 201);

    // 6. Likes, unlike, duplicate reaction prevention & WS live notification + deduplication
    aliceWs.clearReceived();
    const bobLike1 = await apiJson<{ likeCount: number; viewerHasLiked: boolean }>(
      srv.baseUrl,
      `/api/feed/posts/${connPostId}/like`,
      { method: 'POST', token: bob.token }
    );
    assert.equal(bobLike1.status, 200);
    assert.equal(bobLike1.data.likeCount, 1);
    assert.equal(bobLike1.data.viewerHasLiked, true);

    // Alice receives live WS feed:notification for Bob's like
    const likeWsEvent = await aliceWs.waitFor((m) => m.type === 'feed:notification');
    assert.equal(likeWsEvent.type, 'feed:notification');

    // Duplicate POST /like is idempotent (no duplicate row, count stays 1)
    const bobLikeDup = await apiJson<{ likeCount: number; viewerHasLiked: boolean }>(
      srv.baseUrl,
      `/api/feed/posts/${connPostId}/like`,
      { method: 'POST', token: bob.token }
    );
    assert.equal(bobLikeDup.status, 200);
    assert.equal(bobLikeDup.data.likeCount, 1);

    // Unlike -> count drops to 0, re-like -> count back to 1, notifications deduplicated (only 1 like notification)
    const bobUnlike = await apiJson<{ likeCount: number; viewerHasLiked: boolean }>(
      srv.baseUrl,
      `/api/feed/posts/${connPostId}/like`,
      { method: 'DELETE', token: bob.token }
    );
    assert.equal(bobUnlike.status, 200);
    assert.equal(bobUnlike.data.likeCount, 0);
    assert.equal(bobUnlike.data.viewerHasLiked, false);

    await apiJson(srv.baseUrl, `/api/feed/posts/${connPostId}/like`, {
      method: 'POST',
      token: bob.token,
    });
    // Self-like by Alice must NEVER create a self-notification
    const aliceSelfLike = await apiJson<{ likeCount: number }>(
      srv.baseUrl,
      `/api/feed/posts/${connPostId}/like`,
      { method: 'POST', token: alice.token }
    );
    assert.equal(aliceSelfLike.data.likeCount, 2);

    const aliceNotifsAfterLike = await apiJson<{
      notifications: Array<{ id: string; notificationType: string; actor: { userId: string } }>;
      unreadCount: number;
    }>(srv.baseUrl, '/api/notifications', { token: alice.token });
    const likeNotifs = aliceNotifsAfterLike.data.notifications.filter(
      (n) => n.notificationType === 'post_liked'
    );
    assert.equal(likeNotifs.length, 1, 'Repeated like/unlike/like must deduplicate into 1 notification');
    assert.equal(likeNotifs[0].actor.userId, bob.userId, 'No self-notification should be created');

    // Mark notifications read and confirm WS feed:unread_updated
    aliceWs.clearReceived();
    const markReadRes = await apiJson<{ unreadCount: number }>(
      srv.baseUrl,
      '/api/notifications/read',
      { method: 'POST', token: alice.token, body: {} }
    );
    assert.equal(markReadRes.status, 200);
    assert.equal(markReadRes.data.unreadCount, 0);
    const unreadWsEvent = await aliceWs.waitFor((m) => m.type === 'feed:unread_updated');
    assert.equal(unreadWsEvent.unreadCount, 0);

    // 7. Comments: HTML/script rejection, creation, chronological ordering, edit, reply, and owner/post-owner delete
    const xssComment = await apiJson(srv.baseUrl, `/api/feed/posts/${connPostId}/comments`, {
      method: 'POST',
      token: bob.token,
      body: { bodyText: '<script>alert(1)</script> nice photo' },
    });
    assert.equal(xssComment.status, 400, 'HTML/script tags in comments must be rejected');

    const bobComment1 = await apiJson<{ comment: { id: string; bodyText: string }; commentCount: number }>(
      srv.baseUrl,
      `/api/feed/posts/${connPostId}/comments`,
      {
        method: 'POST',
        token: bob.token,
        body: { bodyText: 'Love the Tokyo lighting on this strip!' },
      }
    );
    assert.equal(bobComment1.status, 201);
    assert.equal(bobComment1.data.commentCount, 1);
    const comment1Id = bobComment1.data.comment.id;

    // Owner edits their own comment within 15-minute window
    const editComment1 = await apiJson<{ comment: { bodyText: string; editedAt: string | null } }>(
      srv.baseUrl,
      `/api/feed/comments/${comment1Id}`,
      {
        method: 'PATCH',
        token: bob.token,
        body: { bodyText: 'Love the warm Tokyo booth lighting on this strip!' },
      }
    );
    assert.equal(editComment1.status, 200);
    assert.ok(editComment1.data.comment.editedAt);

    // Alice replies to Bob's comment -> Bob gets live WS notification
    bobWs.clearReceived();
    const aliceReply = await apiJson<{ comment: { id: string; parentCommentId: string | null }; commentCount: number }>(
      srv.baseUrl,
      `/api/feed/posts/${connPostId}/comments`,
      {
        method: 'POST',
        token: alice.token,
        body: { bodyText: 'Thank you! Let us shoot a duet soon.', parentCommentId: comment1Id },
      }
    );
    assert.equal(aliceReply.status, 201);
    assert.equal(aliceReply.data.comment.parentCommentId, comment1Id);
    assert.equal(aliceReply.data.commentCount, 2);

    const replyWsEvent = await bobWs.waitFor((m) => m.type === 'feed:notification');
    assert.equal(replyWsEvent.type, 'feed:notification');

    // Chronological comment ordering check
    const listedComments = await apiJson<{ comments: Array<{ id: string }> }>(
      srv.baseUrl,
      `/api/feed/posts/${connPostId}/comments`,
      { token: bob.token }
    );
    assert.equal(listedComments.status, 200);
    assert.deepEqual(
      listedComments.data.comments.map((c) => c.id),
      [comment1Id, aliceReply.data.comment.id]
    );

    // Test activityNotificationsEnabled = false stops new notifications to Alice
    await apiJson(srv.baseUrl, '/api/me/privacy', {
      method: 'PATCH',
      token: alice.token,
      body: { activityNotificationsEnabled: false },
    });
    const beforeMutedCount = (
      await apiJson<{ unreadCount: number }>(srv.baseUrl, '/api/notifications/summary', {
        token: alice.token,
      })
    ).data.unreadCount;
    const bobComment2 = await apiJson<{ comment: { id: string } }>(
      srv.baseUrl,
      `/api/feed/posts/${connPostId}/comments`,
      {
        method: 'POST',
        token: bob.token,
        body: { bodyText: 'Second comment while Alice muted notifications' },
      }
    );
    assert.equal(bobComment2.status, 201);
    const afterMutedCount = (
      await apiJson<{ unreadCount: number }>(srv.baseUrl, '/api/notifications/summary', {
        token: alice.token,
      })
    ).data.unreadCount;
    assert.equal(
      afterMutedCount,
      beforeMutedCount,
      'Muted activityNotificationsEnabled must suppress new feed notifications'
    );
    await apiJson(srv.baseUrl, '/api/me/privacy', {
      method: 'PATCH',
      token: alice.token,
      body: { activityNotificationsEnabled: true },
    });

    // Post owner (Alice) can delete Bob's second comment
    const delByPostOwner = await apiJson<{ deleted: boolean; commentCount: number }>(
      srv.baseUrl,
      `/api/feed/comments/${bobComment2.data.comment.id}`,
      { method: 'DELETE', token: alice.token }
    );
    assert.equal(delByPostOwner.status, 200);
    assert.equal(delByPostOwner.data.deleted, true);
    assert.equal(delByPostOwner.data.commentCount, 2);

    // 8. Cursor-based pagination with zero duplicates across pages
    const page1 = await apiJson<{
      posts: Array<{ id: string }>;
      nextCursor: string | null;
      hasMore: boolean;
    }>(srv.baseUrl, '/api/feed?filter=all&limit=2', { token: alice.token });
    assert.equal(page1.status, 200);
    assert.equal(page1.data.posts.length, 2);
    assert.equal(page1.data.hasMore, true);
    assert.ok(page1.data.nextCursor);

    const page2 = await apiJson<{
      posts: Array<{ id: string }>;
      nextCursor: string | null;
      hasMore: boolean;
    }>(
      srv.baseUrl,
      `/api/feed?filter=all&limit=2&cursor=${encodeURIComponent(page1.data.nextCursor!)}`,
      { token: alice.token }
    );
    assert.equal(page2.status, 200);
    const allPagedIds = [...page1.data.posts, ...page2.data.posts].map((p) => p.id);
    assert.equal(new Set(allPagedIds).size, allPagedIds.length, 'Cursor pagination must produce zero duplicates');

    // 9. Post & comment reporting + forged report rejection + moderation restrict/restore
    // Cara cannot report Alice's connections_only post (she cannot see it)
    const forgedReport = await apiJson(srv.baseUrl, '/api/reports', {
      method: 'POST',
      token: cara.token,
      body: {
        targetUsername: alice.username,
        targetType: 'feed_post',
        category: 'harassment',
        details: 'Forged post report',
        alsoBlock: false,
        postId: connPostId,
      },
    });
    assert.equal(forgedReport.status, 403, 'Unauthorized viewer must not be able to report inaccessible post');

    // Cara CAN report Alice's 'everyone' post
    const postReport = await apiJson<{ reportId: string }>(srv.baseUrl, '/api/reports', {
      method: 'POST',
      token: cara.token,
      body: {
        targetUsername: alice.username,
        targetType: 'feed_post',
        category: 'inappropriate_content',
        details: 'Reporting public feed post for review',
        alsoBlock: false,
        postId: everyonePostId,
      },
    });
    assert.equal(postReport.status, 201);

    // Moderator inspects report detail and restricts the post
    const reportDetail = await apiJson<{
      report: { postEvidence: { postId: string; moderationStatus: string } | null };
    }>(srv.baseUrl, `/api/moderation/reports/${postReport.data.reportId}`, {
      token: mod.token,
    });
    assert.equal(reportDetail.status, 200);
    assert.equal(reportDetail.data.report.postEvidence?.postId, everyonePostId);

    const restrictPostRes = await apiJson(
      srv.baseUrl,
      `/api/moderation/reports/${postReport.data.reportId}/actions`,
      {
        method: 'POST',
        token: mod.token,
        body: {
          actionType: 'restrict_post',
          reason: 'Restricted during safety review',
          targetPostId: everyonePostId,
        },
      }
    );
    assert.equal(restrictPostRes.status, 200);

    // Restricted post disappears from Cara's feed AND media proxy denies access
    const caraFeedAfterRestrict = await apiJson<{ posts: Array<{ id: string }> }>(
      srv.baseUrl,
      '/api/feed?filter=all&limit=10',
      { token: cara.token }
    );
    assert.ok(!caraFeedAfterRestrict.data.posts.some((p) => p.id === everyonePostId));
    const caraMediaAfterRestrict = await fetch(
      `${srv.baseUrl}/api/media/${photoEveryone.primaryAsset.id}`,
      { headers: { Authorization: `Bearer ${cara.token}` } }
    );
    assert.equal(caraMediaAfterRestrict.status, 403, 'Restricted post media must be denied immediately');

    // Moderator restores the post -> Cara can see it again
    const restorePostRes = await apiJson(
      srv.baseUrl,
      `/api/moderation/reports/${postReport.data.reportId}/actions`,
      {
        method: 'POST',
        token: mod.token,
        body: {
          actionType: 'restore_post',
          reason: 'Cleared after review',
          targetPostId: everyonePostId,
        },
      }
    );
    assert.equal(restorePostRes.status, 200);
    const caraFeedAfterRestore = await apiJson<{ posts: Array<{ id: string }> }>(
      srv.baseUrl,
      '/api/feed?filter=all&limit=10',
      { token: cara.token }
    );
    assert.ok(caraFeedAfterRestore.data.posts.some((p) => p.id === everyonePostId));

    // Comment report & moderation restrict_comment
    const commentReport = await apiJson<{ reportId: string }>(srv.baseUrl, '/api/reports', {
      method: 'POST',
      token: alice.token,
      body: {
        targetUsername: bob.username,
        targetType: 'post_comment',
        category: 'spam',
        details: 'Reporting comment for moderation check',
        alsoBlock: false,
        postId: connPostId,
        commentId: comment1Id,
      },
    });
    assert.equal(commentReport.status, 201);
    const restrictCommentRes = await apiJson(
      srv.baseUrl,
      `/api/moderation/reports/${commentReport.data.reportId}/actions`,
      {
        method: 'POST',
        token: mod.token,
        body: {
          actionType: 'restrict_comment',
          reason: 'Comment violates community guidelines',
          targetCommentId: comment1Id,
        },
      }
    );
    assert.equal(restrictCommentRes.status, 200);
    const commentsAfterRestrict = await apiJson<{ comments: Array<{ id: string }> }>(
      srv.baseUrl,
      `/api/feed/posts/${connPostId}/comments`,
      { token: alice.token }
    );
    assert.ok(!commentsAfterRestrict.data.comments.some((c) => c.id === comment1Id));

    // 10. Blocking exclusion: Bob blocks Alice -> immediately hides all posts, media, and purges notifications
    const blockRes = await apiJson(srv.baseUrl, '/api/blocks', {
      method: 'POST',
      token: bob.token,
      body: { targetUsername: alice.username, reason: 'No longer want to interact' },
    });
    assert.equal(blockRes.status, 201);

    const bobFeedAfterBlock = await apiJson<{ posts: Array<{ id: string }> }>(
      srv.baseUrl,
      '/api/feed?filter=all&limit=10',
      { token: bob.token }
    );
    assert.equal(bobFeedAfterBlock.data.posts.length, 0, 'Blocked author posts must disappear immediately');

    const bobMediaAfterBlock = await fetch(
      `${srv.baseUrl}/api/media/${photoEveryone.primaryAsset.id}`,
      { headers: { Authorization: `Bearer ${bob.token}` } }
    );
    assert.equal(bobMediaAfterBlock.status, 403, 'Blocked user must immediately lose media access');

    const aliceNotifsAfterBlock = await apiJson<{
      notifications: Array<{ actor: { userId: string } }>;
    }>(srv.baseUrl, '/api/notifications', { token: alice.token });
    assert.ok(
      !aliceNotifsAfterBlock.data.notifications.some((n) => n.actor.userId === bob.userId),
      'Notifications from/to blocked users must be purged'
    );

    // 11. Gallery photo deletion immediately hides referencing feed post
    const delPhotoRes = await apiJson(srv.baseUrl, `/api/photos/${photoEveryone.id}`, {
      method: 'DELETE',
      token: alice.token,
    });
    assert.equal(delPhotoRes.status, 200);
    const caraFeedAfterPhotoDel = await apiJson<{ posts: Array<{ id: string }> }>(
      srv.baseUrl,
      '/api/feed?filter=all&limit=10',
      { token: cara.token }
    );
    assert.ok(
      !caraFeedAfterPhotoDel.data.posts.some((p) => p.id === everyonePostId),
      'Deleting underlying gallery photo must immediately remove referencing feed post'
    );

    // 12. Account deletion (DELETE /api/me) cascades all feed rows cleanly
    const delAliceRes = await apiJson<{ deleted: boolean }>(srv.baseUrl, '/api/me', {
      method: 'DELETE',
      token: alice.token,
      body: { confirmation: `DELETE @${alice.username}` },
    });
    assert.equal(delAliceRes.status, 200);
    assert.equal(delAliceRes.data.deleted, true);

    const remainingPosts = await db
      .select({ id: feedPosts.id })
      .from(feedPosts)
      .where(eq(feedPosts.authorUserId, alice.userId));
    assert.equal(remainingPosts.length, 0, 'Account deletion must cascade all feed_posts');
    const remainingComments = await db
      .select({ id: postComments.id })
      .from(postComments)
      .where(eq(postComments.authorUserId, alice.userId));
    assert.equal(remainingComments.length, 0, 'Account deletion must cascade all post_comments');
    const remainingReactions = await db
      .select({ id: postReactions.id })
      .from(postReactions)
      .where(eq(postReactions.userId, alice.userId));
    assert.equal(remainingReactions.length, 0, 'Account deletion must cascade all post_reactions');
    const remainingNotifs = await db
      .select({ id: feedNotifications.id })
      .from(feedNotifications)
      .where(
        or(
          eq(feedNotifications.recipientUserId, alice.userId),
          eq(feedNotifications.actorUserId, alice.userId)
        )
      );
    assert.equal(remainingNotifs.length, 0, 'Account deletion must cascade all feed_notifications');
    const remainingActivity = await db
      .select({ id: feedActivityEvents.id })
      .from(feedActivityEvents)
      .where(eq(feedActivityEvents.actorUserId, alice.userId));
    assert.equal(remainingActivity.length, 0, 'Account deletion must cascade all feed_activity_events');
  } finally {
    for (const c of wsClients) c.close();
    await srv.cleanup();
    if (createdUserIds.length > 0) {
      await db
        .delete(moderationActions)
        .where(
          or(
            inArray(moderationActions.targetUserId, createdUserIds),
            inArray(moderationActions.moderatorId, createdUserIds)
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
        .delete(safetyAuditEvents)
        .where(
          or(
            inArray(safetyAuditEvents.actorUserId, createdUserIds),
            inArray(safetyAuditEvents.targetUserId, createdUserIds)
          )
        )
        .catch(() => {});
      await db
        .delete(blocks)
        .where(
          or(
            inArray(blocks.blockerId, createdUserIds),
            inArray(blocks.blockedId, createdUserIds)
          )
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

test('Phase 14 rate limiting enforces 429 + Retry-After on post creation, reactions, and comments', async () => {
  const srv = await startFeedTestServer({
    feedPostRateLimiter: new SlidingWindowRateLimiter(1, 60_000),
    feedReactionRateLimiter: new SlidingWindowRateLimiter(1, 60_000),
    feedCommentRateLimiter: new SlidingWindowRateLimiter(1, 60_000),
  });
  const suffix = Math.random().toString(36).slice(2, 8);
  const createdUserIds: string[] = [];

  try {
    const user = await onboardTestUser(srv.baseUrl, {
      token: `tok-rl-${suffix}`,
      uid: `uid-rl-${suffix}`,
      email: `rl_${suffix}@feed.test`,
      username: `rl_f_${suffix}`,
      displayName: 'Rate Limit Tester',
    });
    createdUserIds.push(user.userId);

    const photo1 = await uploadPrivatePhoto(srv.baseUrl, user.token, { title: 'RL Strip 1' });
    const photo2 = await uploadPrivatePhoto(srv.baseUrl, user.token, { title: 'RL Strip 2' });

    const p1 = await apiJson<{ post: { id: string } }>(srv.baseUrl, '/api/feed/posts', {
      method: 'POST',
      token: user.token,
      body: { photoId: photo1.id, caption: 'First post', audience: 'only_me' },
    });
    assert.equal(p1.status, 201);
    const postId = p1.data.post.id;

    // 2nd post triggers 429 + Retry-After
    const p2 = await apiJson<{ code: string }>(srv.baseUrl, '/api/feed/posts', {
      method: 'POST',
      token: user.token,
      body: { photoId: photo2.id, caption: 'Second post blocked', audience: 'only_me' },
    });
    assert.equal(p2.status, 429);
    assert.equal(p2.data.code, 'FEED_POST_RATE_LIMITED');
    assert.ok(Number(p2.headers.get('retry-after')) >= 1);

    // 1st reaction ok, 2nd triggers 429
    const r1 = await apiJson(srv.baseUrl, `/api/feed/posts/${postId}/like`, {
      method: 'POST',
      token: user.token,
    });
    assert.equal(r1.status, 200);
    const r2 = await apiJson<{ code: string }>(srv.baseUrl, `/api/feed/posts/${postId}/like`, {
      method: 'DELETE',
      token: user.token,
    });
    assert.equal(r2.status, 429);
    assert.equal(r2.data.code, 'FEED_REACTION_RATE_LIMITED');
    assert.ok(Number(r2.headers.get('retry-after')) >= 1);

    // 1st comment ok, 2nd triggers 429
    const c1 = await apiJson(srv.baseUrl, `/api/feed/posts/${postId}/comments`, {
      method: 'POST',
      token: user.token,
      body: { bodyText: 'First comment' },
    });
    assert.equal(c1.status, 201);
    const c2 = await apiJson<{ code: string }>(srv.baseUrl, `/api/feed/posts/${postId}/comments`, {
      method: 'POST',
      token: user.token,
      body: { bodyText: 'Second comment blocked' },
    });
    assert.equal(c2.status, 429);
    assert.equal(c2.data.code, 'FEED_COMMENT_RATE_LIMITED');
    assert.ok(Number(c2.headers.get('retry-after')) >= 1);
  } finally {
    await srv.cleanup();
    if (createdUserIds.length > 0) {
      await db.delete(users).where(inArray(users.id, createdUserIds)).catch(() => {});
    }
    await closeDatabasePool();
  }
});
