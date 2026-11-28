import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { WebSocket } from 'ws';
import { eq, inArray, like, or } from 'drizzle-orm';
import { mountApiRoutes } from './app.ts';
import { SignalingGateway } from './ws-signaling.ts';
import { LocalPrivateDiskStorageAdapter } from './storage/index.ts';
import { SlidingWindowRateLimiter } from '../lib/session.ts';
import type { VerifiedTokenClaims } from './middleware/auth.ts';
import { db } from '../db/index.ts';
import {
  blocks,
  connectionRequests,
  connections,
  moderationActions,
  photoAssets,
  photoCleanupJobs,
  photoShares,
  photos,
  reports,
  safetyAuditEvents,
  sessions,
  users,
} from '../db/schema.ts';

const TEST_TOKENS = new Map<string, VerifiedTokenClaims>();
const DELETED_AUTH_UIDS: string[] = [];

function makeValidPngBuffer(width = 160, height = 120): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrLen = Buffer.alloc(4);
  ihdrLen.writeUInt32BE(13, 0);
  const ihdrType = Buffer.from('IHDR', 'ascii');
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;
  ihdrData[9] = 2;
  const ihdrCrc = Buffer.alloc(4);
  const iend = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  return Buffer.concat([sig, ihdrLen, ihdrType, ihdrData, ihdrCrc, iend]);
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

async function uploadPhoto(
  baseUrl: string,
  token: string,
  metadata: Record<string, unknown>,
  primary = makeValidPngBuffer()
): Promise<{ status: number; data: Record<string, unknown> }> {
  const form = new FormData();
  form.append('metadata', JSON.stringify(metadata));
  form.append('primary', new Blob([new Uint8Array(primary)], { type: 'image/png' }), 'shot.png');
  const res = await fetch(`${baseUrl}/api/photos`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const data = (await res.json()) as Record<string, unknown>;
  return { status: res.status, data };
}

async function onboardAdult(
  baseUrl: string,
  token: string,
  uid: string,
  email: string,
  username: string,
  displayName: string,
  interestIds: string[],
  createdUserIds: string[]
): Promise<string> {
  TEST_TOKENS.set(token, { uid, email });
  const syncRes = await apiJson<{ account: { id: string } }>(baseUrl, '/api/auth/sync', {
    method: 'POST',
    token,
  });
  assert.equal(syncRes.status, 200);
  createdUserIds.push(syncRes.data.account.id);
  const onboardRes = await apiJson(baseUrl, '/api/onboarding', {
    method: 'POST',
    token,
    body: {
      dateOfBirth: '1994-06-15',
      username,
      displayName,
      bio: 'Phase 8 safety integration test member.',
      interestIds,
      preferredBoothModes: ['classic_two_panel'],
      connectionIntent: 'creative_hangout',
      profileVisibility: 'everyone',
      allowSessionInvitesFrom: 'connections_only',
    },
  });
  assert.equal(onboardRes.status, 201, JSON.stringify(onboardRes.data));
  return syncRes.data.account.id;
}

async function makeMutualConnection(
  baseUrl: string,
  tokenA: string,
  usernameB: string,
  tokenB: string
): Promise<void> {
  const reqRes = await apiJson<{ requestId: string }>(baseUrl, '/api/connection-requests', {
    method: 'POST',
    token: tokenA,
    body: { targetUsername: usernameB, message: 'Let us connect!' },
  });
  assert.equal(reqRes.status, 201, JSON.stringify(reqRes.data));
  const acceptRes = await apiJson(
    baseUrl,
    `/api/connection-requests/${reqRes.data.requestId}/accept`,
    {
      method: 'POST',
      token: tokenB,
    }
  );
  assert.equal(acceptRes.status, 200, JSON.stringify(acceptRes.data));
}

function connectWsAndAuth(
  wsUrl: string,
  origin: string,
  token: string
): Promise<{
  ws: WebSocket;
  messages: Array<Record<string, unknown>>;
  waitFor: (predicate: (msg: Record<string, unknown>) => boolean, timeoutMs?: number) => Promise<Record<string, unknown>>;
  waitForClose: (timeoutMs?: number) => Promise<{ code: number; reason: string }>;
}> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl, { headers: { Origin: origin } });
    const messages: Array<Record<string, unknown>> = [];
    const waiters: Array<{
      predicate: (m: Record<string, unknown>) => boolean;
      resolve: (m: Record<string, unknown>) => void;
    }> = [];
    let closedInfo: { code: number; reason: string } | null = null;
    const closeWaiters: Array<(info: { code: number; reason: string }) => void> = [];

    ws.on('message', (raw) => {
      const parsed = JSON.parse(raw.toString()) as Record<string, unknown>;
      messages.push(parsed);
      for (let i = waiters.length - 1; i >= 0; i--) {
        if (waiters[i].predicate(parsed)) {
          const w = waiters.splice(i, 1)[0];
          w.resolve(parsed);
        }
      }
    });

    ws.on('close', (code, reasonBuf) => {
      closedInfo = { code, reason: reasonBuf.toString() };
      while (closeWaiters.length > 0) {
        closeWaiters.shift()!(closedInfo);
      }
    });

    const waitFor = (
      predicate: (msg: Record<string, unknown>) => boolean,
      timeoutMs = 3000
    ): Promise<Record<string, unknown>> => {
      const existing = messages.find(predicate);
      if (existing) return Promise.resolve(existing);
      return new Promise((res, rej) => {
        const timer = setTimeout(() => rej(new Error('Timed out waiting for WS message')), timeoutMs);
        waiters.push({
          predicate,
          resolve: (m) => {
            clearTimeout(timer);
            res(m);
          },
        });
      });
    };

    const waitForClose = (timeoutMs = 3000): Promise<{ code: number; reason: string }> => {
      if (closedInfo) return Promise.resolve(closedInfo);
      return new Promise((res, rej) => {
        const timer = setTimeout(() => rej(new Error('Timed out waiting for WS close')), timeoutMs);
        closeWaiters.push((info) => {
          clearTimeout(timer);
          res(info);
        });
      });
    };

    ws.on('error', (err) => reject(err));
    ws.on('open', async () => {
      ws.send(JSON.stringify({ type: 'auth', token }));
      try {
        await waitFor((m) => m.type === 'auth:ok');
        resolve({ ws, messages, waitFor, waitForClose });
      } catch (err) {
        reject(err);
      }
    });
  });
}

test('Phase 8 Safety, Moderation, RBAC, Media Restriction, Rate Limits & Audit Integrity', async (t) => {
  const runId = crypto.randomBytes(4).toString('hex');
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), `duetbooth-p8-${runId}-`));
  const storage = new LocalPrivateDiskStorageAdapter(tmpDir);

  const verifyToken = async (token: string) => {
    const identity = TEST_TOKENS.get(token);
    if (!identity) throw new Error('Invalid test token');
    return identity;
  };

  const signaling = new SignalingGateway({
    verifyToken,
    heartbeatIntervalMs: 30_000,
    authTimeoutMs: 2_000,
    reconnectGraceMs: 500,
    expirationSweepMs: 60_000,
    allowMissingOrigin: false,
  });

  const app = express();
  mountApiRoutes(app, {
    verifyToken,
    deleteAuthIdentity: async (uid: string) => {
      DELETED_AUTH_UIDS.push(uid);
    },
    signaling,
    mediaStorage: storage,
    mediaSigningSecret: `p8-test-secret-${runId}`,
    // Tight deterministic limiters for explicit rate-limit verification
    reportRateLimiter: new SlidingWindowRateLimiter(12, 60_000),
    connectionRequestRateLimiter: new SlidingWindowRateLimiter(15, 60_000),
    discoverRateLimiter: new SlidingWindowRateLimiter(30, 60_000),
    blockRateLimiter: new SlidingWindowRateLimiter(15, 60_000),
    moderationRateLimiter: new SlidingWindowRateLimiter(40, 60_000),
  });

  const server = http.createServer(app);
  signaling.attach(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  const wsUrl = `ws://127.0.0.1:${addr.port}/ws`;
  const origin = `http://127.0.0.1:${addr.port}`;

  const createdUserIds: string[] = [];
  const prefix = `p8_${runId}`;
  const tokAlice = `tok_${prefix}_alice`;
  const tokBob = `tok_${prefix}_bob`;
  const tokCharlie = `tok_${prefix}_charlie`;
  const tokMod = `tok_${prefix}_mod`;
  const tokAdmin = `tok_${prefix}_admin`;
  const tokUnderage = `tok_${prefix}_minor`;

  const userAlice = `${prefix}_alice`;
  const userBob = `${prefix}_bob`;
  const userCharlie = `${prefix}_charlie`;
  const userMod = `${prefix}_mod`;
  const userAdmin = `${prefix}_admin`;

  let aliceId = '';
  let bobId = '';
  let charlieId = '';
  let modId = '';
  let adminId = '';
  let minorId = '';

  const openSockets: WebSocket[] = [];

  try {
    const interestsRes = await apiJson<{ interests: Array<{ id: string }> }>(
      baseUrl,
      '/api/interests'
    );
    assert.equal(interestsRes.status, 200);
    const interestIds = interestsRes.data.interests.slice(0, 3).map((i) => i.id);
    assert.equal(interestIds.length, 3);

    // 1. Seed 5 adult users + 1 underage user and assign DB roles strictly via PostgreSQL
    aliceId = await onboardAdult(baseUrl, tokAlice, `uid_${userAlice}`, `${userAlice}@example.test`, userAlice, 'Alice Safety', interestIds, createdUserIds);
    bobId = await onboardAdult(baseUrl, tokBob, `uid_${userBob}`, `${userBob}@example.test`, userBob, 'Bob Safety', interestIds, createdUserIds);
    charlieId = await onboardAdult(baseUrl, tokCharlie, `uid_${userCharlie}`, `${userCharlie}@example.test`, userCharlie, 'Charlie Safety', interestIds, createdUserIds);
    modId = await onboardAdult(baseUrl, tokMod, `uid_${userMod}`, `${userMod}@example.test`, userMod, 'Morgan Moderator', interestIds, createdUserIds);
    adminId = await onboardAdult(baseUrl, tokAdmin, `uid_${userAdmin}`, `${userAdmin}@example.test`, userAdmin, 'Alex Admin', interestIds, createdUserIds);

    // Promote mod & admin directly in DB (never via client API!)
    await db.update(users).set({ role: 'moderator' }).where(eq(users.id, modId));
    await db.update(users).set({ role: 'admin' }).where(eq(users.id, adminId));

    // Underage user attempt
    TEST_TOKENS.set(tokUnderage, { uid: `uid_${prefix}_minor`, email: `${prefix}_minor@example.test` });
    const minorSync = await apiJson<{ account: { id: string } }>(baseUrl, '/api/auth/sync', {
      method: 'POST',
      token: tokUnderage,
    });
    minorId = minorSync.data.account.id;
    createdUserIds.push(minorId);

    const minorOnboard = await apiJson(baseUrl, '/api/onboarding', {
      method: 'POST',
      token: tokUnderage,
      body: {
        dateOfBirth: '2012-03-10',
        username: `${prefix}_minor`,
        displayName: 'Minor Test',
        interestIds,
        preferredBoothModes: ['classic_two_panel'],
        connectionIntent: 'creative_hangout',
      },
    });
    assert.equal(minorOnboard.status, 403);
    assert.equal(minorOnboard.data.code, 'UNDERAGE_BLOCKED');

    await t.test('1. Underage & unauthenticated access strictly rejected across safety/social/moderation routes', async () => {
      assert.equal((await apiJson(baseUrl, '/api/discover')).status, 401);
      assert.equal((await apiJson(baseUrl, '/api/moderation/reports')).status, 401);

      const minorDiscover = await apiJson(baseUrl, '/api/discover', { token: tokUnderage });
      assert.equal(minorDiscover.status, 403);
      assert.equal(minorDiscover.data.code, 'UNDERAGE_BLOCKED');

      const minorReport = await apiJson(baseUrl, '/api/reports', {
        method: 'POST',
        token: tokUnderage,
        body: { targetUsername: userBob, category: 'harassment' },
      });
      assert.equal(minorReport.status, 403);

      const minorMod = await apiJson(baseUrl, '/api/moderation/reports', { token: tokUnderage });
      assert.equal(minorMod.status, 403);
    });

    await t.test('2. Role escalation via profile PATCH & unauthorized moderation access denied + audited', async () => {
      const escalate = await apiJson(baseUrl, '/api/me/profile', {
        method: 'PATCH',
        token: tokAlice,
        body: { role: 'admin', displayName: 'Hacker Alice' },
      });
      assert.equal(escalate.status, 403);
      assert.equal(escalate.data.code, 'FORBIDDEN_FIELD');

      const memberModQueue = await apiJson(baseUrl, '/api/moderation/reports', { token: tokAlice });
      assert.equal(memberModQueue.status, 403);
      assert.equal(memberModQueue.data.code, 'MODERATION_FORBIDDEN');

      const memberAudit = await apiJson(baseUrl, '/api/moderation/audit-events', { token: tokAlice });
      assert.equal(memberAudit.status, 403);
      assert.equal(memberAudit.data.code, 'MODERATION_FORBIDDEN');

      // Verify both denials were recorded in safety_audit_events
      const auditRes = await apiJson<{ events: Array<{ eventType: string; outcome: string; actorUserId: string }> }>(
        baseUrl,
        '/api/moderation/audit-events?limit=30',
        { token: tokMod }
      );
      assert.equal(auditRes.status, 200);
      assert.ok(
        auditRes.data.events.some(
          (e) => e.eventType === 'protected_field_escalation_denied' && e.actorUserId === aliceId && e.outcome === 'denied'
        ),
        'Expected protected_field_escalation_denied audit event'
      );
      assert.ok(
        auditRes.data.events.some(
          (e) => e.eventType === 'moderation_access_denied' && e.actorUserId === aliceId && e.outcome === 'denied'
        ),
        'Expected moderation_access_denied audit event'
      );
    });

    // Establish Alice <-> Bob and Alice <-> Charlie mutual connections
    await makeMutualConnection(baseUrl, tokAlice, userBob, tokBob);
    await makeMutualConnection(baseUrl, tokAlice, userCharlie, tokCharlie);

    // Create an active session between Alice & Bob
    const invBob = await apiJson<{ session: { sessionId: string } }>(baseUrl, '/api/sessions/invitations', {
      method: 'POST',
      token: tokAlice,
      body: { targetUsername: userBob },
    });
    assert.equal(invBob.status, 201, JSON.stringify(invBob.data));
    const sessionAliceBobId = invBob.data.session.sessionId;
    const accBob = await apiJson<{ session: { sessionId: string } }>(
      baseUrl,
      `/api/sessions/${sessionAliceBobId}/accept`,
      { method: 'POST', token: tokBob }
    );
    assert.equal(accBob.status, 200, JSON.stringify(accBob.data));

    // Upload a private photo by Bob and share it with Alice (and an unlinked private photo by Bob)
    const bobPhotoRes = await uploadPhoto(baseUrl, tokBob, {
      title: 'Shared Booth Strip',
      captureMode: 'solo',
      layoutId: 'four_photo_grid',
      mediaCategory: 'photobooth_composition',
      confirmSaveConsent: true,
    });
    assert.equal(bobPhotoRes.status, 201, JSON.stringify(bobPhotoRes.data));
    const sharedPhoto = bobPhotoRes.data.photo as { id: string; primaryAsset: { id: string } };

    const bobUnlinkedPhotoRes = await uploadPhoto(baseUrl, tokBob, {
      title: 'Private Unrelated Shot',
      captureMode: 'solo',
      layoutId: 'four_photo_grid',
      mediaCategory: 'photobooth_composition',
      confirmSaveConsent: true,
    });
    assert.equal(bobUnlinkedPhotoRes.status, 201, JSON.stringify(bobUnlinkedPhotoRes.data));
    const unlinkedPhoto = bobUnlinkedPhotoRes.data.photo as { id: string; primaryAsset: { id: string } };

    // Share sharedPhoto with Alice
    const shareRes = await apiJson<{ share: { id: string; status: string } }>(
      baseUrl,
      `/api/photos/${sharedPhoto.id}/shares`,
      {
        method: 'POST',
        token: tokBob,
        body: { recipientUsername: userAlice, confirmConsent: true },
      }
    );
    assert.equal(shareRes.status, 201, JSON.stringify(shareRes.data));
    const shareId = shareRes.data.share.id;

    // Issue a signed URL to Alice BEFORE moderation restricts the photo (to prove enforcement invalidates active signed URLs too!)
    const preSignedRes = await apiJson<{ url: string }>(
      baseUrl,
      `/api/media/${sharedPhoto.primaryAsset.id}/signed-url`,
      { method: 'POST', token: tokAlice }
    );
    assert.equal(preSignedRes.status, 200, JSON.stringify(preSignedRes.data));
    const preIssuedSignedUrl = preSignedRes.data.url;
    assert.ok(preIssuedSignedUrl.startsWith('/api/media/'));
    const preSignedFetch = await fetch(`${baseUrl}${preIssuedSignedUrl}`);
    assert.equal(preSignedFetch.status, 200);

    let mediaReportId = '';
    let sessionReportId = '';

    await t.test('3. Camera/mic consent DB invariant preserved before & during sessions', async () => {
      const joinAlice = await apiJson(baseUrl, `/api/sessions/${sessionAliceBobId}/join`, {
        method: 'POST',
        token: tokAlice,
      });
      assert.equal(joinAlice.status, 200);

      // Attempting to enable camera without explicit mediaConsentGranted=true must fail
      const noConsentCam = await apiJson(baseUrl, `/api/sessions/${sessionAliceBobId}/media-consent`, {
        method: 'PATCH',
        token: tokAlice,
        body: { mediaConsentGranted: false, cameraEnabled: true, micEnabled: false },
      });
      assert.equal(noConsentCam.status, 400);
      assert.equal(noConsentCam.data.code, 'MEDIA_CONSENT_REQUIRED');
    });

    await t.test('4. Safety reporting with forged evidence rejected, valid shared-media report accepted, duplicate prevented, reporter-scoped history clean', async () => {
      // Forged photo reference (Alice has no relationship to bob's unlinked private photo)
      const forged = await apiJson(baseUrl, '/api/reports', {
        method: 'POST',
        token: tokAlice,
        body: {
          targetUsername: userBob,
          targetType: 'shared_media',
          category: 'non_consensual_sharing',
          photoId: unlinkedPhoto.id,
          details: 'Trying to reference a photo I never saw.',
        },
      });
      assert.equal(forged.status, 403);
      assert.equal(forged.data.code, 'INVALID_EVIDENCE_REFERENCE');

      // Valid shared-media report with photoId + shareId (alsoBlock=false first so we test moderation media restriction!)
      const validMediaReport = await apiJson<{ reportId: string; status: string }>(
        baseUrl,
        '/api/reports',
        {
          method: 'POST',
          token: tokAlice,
          body: {
            targetUsername: userBob,
            targetType: 'shared_media',
            category: 'privacy_violation',
            photoId: sharedPhoto.id,
            shareId,
            details: 'Shared without permission.',
            alsoBlock: false,
          },
        }
      );
      assert.equal(validMediaReport.status, 201, JSON.stringify(validMediaReport.data));
      mediaReportId = validMediaReport.data.reportId;

      // Duplicate open report with identical target/category/evidence rejected with 409
      const dup = await apiJson(baseUrl, '/api/reports', {
        method: 'POST',
        token: tokAlice,
        body: {
          targetUsername: userBob,
          targetType: 'shared_media',
          category: 'privacy_violation',
          photoId: sharedPhoto.id,
          shareId,
          details: 'Duplicate submission.',
        },
      });
      assert.equal(dup.status, 409);
      assert.equal(dup.data.code, 'DUPLICATE_REPORT');

      // Reporter-scoped history returns Alice's report and zero internal notes; Bob sees none
      const aliceMine = await apiJson<{ reports: Array<Record<string, unknown>> }>(
        baseUrl,
        '/api/reports/mine',
        { token: tokAlice }
      );
      assert.equal(aliceMine.status, 200);
      assert.equal(aliceMine.data.reports.length, 1);
      assert.equal('resolutionNotes' in aliceMine.data.reports[0], false);

      const bobMine = await apiJson<{ reports: Array<Record<string, unknown>> }>(
        baseUrl,
        '/api/reports/mine',
        { token: tokBob }
      );
      assert.equal(bobMine.status, 200);
      assert.equal(bobMine.data.reports.length, 0);
    });

    await t.test('5. Moderator report-scoped private media inspection, media restriction enforcement & RBAC guardrails', async () => {
      // Moderator inspects linked reported media -> 200
      const modMediaOk = await fetch(
        `${baseUrl}/api/moderation/reports/${mediaReportId}/media/${sharedPhoto.primaryAsset.id}`,
        { headers: { Authorization: `Bearer ${tokMod}` } }
      );
      assert.equal(modMediaOk.status, 200);
      assert.equal(modMediaOk.headers.get('cache-control'), 'private, no-store');

      // Moderator attempts to inspect Bob's UNLINKED private photo via this report -> 403 MEDIA_NOT_LINKED_TO_REPORT
      const modMediaDenied = await apiJson(
        baseUrl,
        `/api/moderation/reports/${mediaReportId}/media/${unlinkedPhoto.primaryAsset.id}`,
        { token: tokMod }
      );
      assert.equal(modMediaDenied.status, 403);
      assert.equal(modMediaDenied.data.code, 'MEDIA_NOT_LINKED_TO_REPORT');

      // Moderator cannot permanently disable account (admin-only) -> 403 ADMIN_REQUIRED
      const modDisableDenied = await apiJson(
        baseUrl,
        `/api/moderation/reports/${mediaReportId}/actions`,
        {
          method: 'POST',
          token: tokMod,
          body: { actionType: 'disable_account', reason: 'Moderator trying permanent disable' },
        }
      );
      assert.equal(modDisableDenied.status, 403);
      assert.equal(modDisableDenied.data.code, 'ADMIN_REQUIRED');

      // Moderator executes restrict_media -> blocks owner stream, recipient stream, signed URL vending, AND pre-issued signed URL!
      const restrictMediaRes = await apiJson(
        baseUrl,
        `/api/moderation/reports/${mediaReportId}/actions`,
        {
          method: 'POST',
          token: tokMod,
          body: {
            actionType: 'restrict_media',
            reason: 'Confirmed privacy violation on shared composition.',
            targetPhotoId: sharedPhoto.id,
          },
        }
      );
      assert.equal(restrictMediaRes.status, 200, JSON.stringify(restrictMediaRes.data));

      const ownerStreamBlocked = await apiJson(baseUrl, `/api/media/${sharedPhoto.primaryAsset.id}`, {
        token: tokBob,
      });
      assert.equal(ownerStreamBlocked.status, 403);
      assert.equal(ownerStreamBlocked.data.code, 'MEDIA_RESTRICTED');

      const recipientStreamBlocked = await apiJson(
        baseUrl,
        `/api/media/${sharedPhoto.primaryAsset.id}`,
        { token: tokAlice }
      );
      assert.equal(recipientStreamBlocked.status, 403);

      const signedUrlVendBlocked = await apiJson(
        baseUrl,
        `/api/media/${sharedPhoto.primaryAsset.id}/signed-url`,
        { method: 'POST', token: tokBob }
      );
      assert.equal(signedUrlVendBlocked.status, 403);
      assert.equal(signedUrlVendBlocked.data.code, 'MEDIA_RESTRICTED');

      // Previously issued signed URL must ALSO fail now!
      const preSignedNowBlocked = await fetch(`${baseUrl}${preIssuedSignedUrl}`);
      assert.equal(preSignedNowBlocked.status, 403);
    });

    await t.test('6. Session report with alsoBlock scopes session termination strictly to reported peer and enforces bidirectional block', async () => {
      const wsBob = await connectWsAndAuth(wsUrl, origin, tokBob);
      openSockets.push(wsBob.ws);
      wsBob.ws.send(JSON.stringify({ type: 'session:join', sessionId: sessionAliceBobId }));
      await wsBob.waitFor((m) => m.type === 'session:state');

      // First: Alice reports & blocks an UNRELATED member (Charlie) while in an active session with Bob.
      // Alice<->Bob session MUST stay active (proves alsoBlock is peer-scoped, not reporter-wide!).
      const reportCharlieRes = await apiJson<{ reportId: string; blocked: boolean }>(
        baseUrl,
        '/api/reports',
        {
          method: 'POST',
          token: tokAlice,
          body: {
            targetUsername: userCharlie,
            targetType: 'profile',
            category: 'spam',
            details: 'Unrelated spam profile report with alsoBlock.',
            alsoBlock: true,
          },
        }
      );
      assert.equal(reportCharlieRes.status, 201, JSON.stringify(reportCharlieRes.data));
      const [bobSessStillActive] = await db.select().from(sessions).where(eq(sessions.id, sessionAliceBobId));
      assert.notEqual(
        bobSessStillActive.status,
        'ended',
        'Reporting/blocking Charlie must NOT terminate Alice<->Bob active session'
      );

      // Unblock Charlie so Charlie can be used cleanly in rate-limit test later
      const unblockCharlie = await apiJson(baseUrl, `/api/me/blocks/${charlieId}`, {
        method: 'DELETE',
        token: tokAlice,
      });
      assert.equal(unblockCharlie.status, 200);

      // Now Alice reports & blocks Bob inside their active session -> Bob session MUST terminate immediately!
      const reportSessionRes = await apiJson<{ reportId: string; blocked: boolean }>(
        baseUrl,
        '/api/reports',
        {
          method: 'POST',
          token: tokAlice,
          body: {
            targetUsername: userBob,
            targetType: 'session',
            category: 'harassment',
            sessionId: sessionAliceBobId,
            details: 'Inappropriate behavior during live booth.',
            alsoBlock: true,
          },
        }
      );
      assert.equal(reportSessionRes.status, 201, JSON.stringify(reportSessionRes.data));
      assert.equal(reportSessionRes.data.blocked, true);
      sessionReportId = reportSessionRes.data.reportId;

      // Bob receives session:terminated immediately
      await wsBob.waitFor((m) => m.type === 'session:terminated' && m.sessionId === sessionAliceBobId);

      // Verify Alice <-> Bob session is ended
      const [bobSessRow] = await db.select().from(sessions).where(eq(sessions.id, sessionAliceBobId));
      assert.equal(bobSessRow.status, 'ended');

      // Blocked user cannot send connection request or discover blocker
      const bobReRequest = await apiJson(baseUrl, '/api/connection-requests', {
        method: 'POST',
        token: tokBob,
        body: { targetUsername: userAlice },
      });
      assert.equal(bobReRequest.status, 403);
      assert.equal(bobReRequest.data.code, 'INTERACTION_BLOCKED');

      const bobDiscover = await apiJson<{ items: Array<{ username: string }> }>(
        baseUrl,
        `/api/discover?q=${encodeURIComponent(userAlice)}`,
        { token: tokBob }
      );
      assert.equal(bobDiscover.status, 200);
      assert.equal(bobDiscover.data.items.some((p) => p.username === userAlice), false);

      wsBob.ws.close();
    });

    await t.test('7. Account enforcement lifecycle: warning -> temporary restrict (+ WS disconnect) -> suspend -> disable (admin) -> reinstate', async () => {
      // Warning increments warningCount
      const warnRes = await apiJson(baseUrl, `/api/moderation/reports/${sessionReportId}/actions`, {
        method: 'POST',
        token: tokMod,
        body: { actionType: 'warning', reason: 'First formal warning for harassment.' },
      });
      assert.equal(warnRes.status, 200);

      const bobMeAfterWarn = await apiJson<{ account: { warningCount: number } }>(
        baseUrl,
        '/api/me',
        { token: tokBob }
      );
      assert.equal(bobMeAfterWarn.status, 200);
      assert.equal(bobMeAfterWarn.data.account.warningCount, 1);

      // Connect Bob via WS before restricting to confirm server closes his WS with 4003
      const wsBobLive = await connectWsAndAuth(wsUrl, origin, tokBob);
      openSockets.push(wsBobLive.ws);
      const closePromise = wsBobLive.waitForClose();

      const restrictRes = await apiJson(
        baseUrl,
        `/api/moderation/reports/${sessionReportId}/actions`,
        {
          method: 'POST',
          token: tokMod,
          body: {
            actionType: 'restrict_account',
            durationHours: 12,
            reason: 'Temporary 12h restriction following session harassment report.',
          },
        }
      );
      assert.equal(restrictRes.status, 200, JSON.stringify(restrictRes.data));

      const closeInfo = await closePromise;
      assert.equal(closeInfo.code, 4003);

      // Restricted Bob can still view /api/me and /api/reports/mine, but is blocked from discover/requests/uploads
      const bobMeRestricted = await apiJson<{ account: { accountStatus: string; restrictionReason: string } }>(
        baseUrl,
        '/api/me',
        { token: tokBob }
      );
      assert.equal(bobMeRestricted.status, 200);
      assert.equal(bobMeRestricted.data.account.accountStatus, 'restricted');

      const bobDiscoverBlocked = await apiJson(baseUrl, '/api/discover', { token: tokBob });
      assert.equal(bobDiscoverBlocked.status, 403);
      assert.equal(bobDiscoverBlocked.data.code, 'ACCOUNT_RESTRICTED');

      const bobUploadBlocked = await uploadPhoto(baseUrl, tokBob, {
        title: 'Blocked Upload',
        captureMode: 'solo',
        layoutId: 'polaroid',
        mediaCategory: 'photobooth_composition',
        confirmSaveConsent: true,
      });
      assert.equal(bobUploadBlocked.status, 403);
      assert.equal(bobUploadBlocked.data.code, 'ACCOUNT_RESTRICTED');

      // Admin permanently disables Bob -> blocks /api/me with 403 ACCOUNT_DISABLED
      const disableRes = await apiJson(
        baseUrl,
        `/api/moderation/reports/${sessionReportId}/actions`,
        {
          method: 'POST',
          token: tokAdmin,
          body: {
            actionType: 'disable_account',
            reason: 'Confirmed severe policy violation.',
          },
        }
      );
      assert.equal(disableRes.status, 200);

      const bobDisabledMe = await apiJson(baseUrl, '/api/me', { token: tokBob });
      assert.equal(bobDisabledMe.status, 403);
      assert.equal(bobDisabledMe.data.code, 'ACCOUNT_DISABLED');

      // Admin reinstates Bob -> active access restored
      const reinstateRes = await apiJson(
        baseUrl,
        `/api/moderation/reports/${sessionReportId}/actions`,
        {
          method: 'POST',
          token: tokAdmin,
          body: {
            actionType: 'reinstate_account',
            reason: 'Appeal approved after review.',
          },
        }
      );
      assert.equal(reinstateRes.status, 200);

      const bobReinstatedDiscover = await apiJson(baseUrl, '/api/discover', { token: tokBob });
      assert.equal(bobReinstatedDiscover.status, 200);
    });

    await t.test('8. Self-moderation & admin targeting strictly blocked server-side', async () => {
      // Alice reports Admin -> moderator attempts to warn Admin -> 403 TARGET_PROTECTED
      const reportAdmin = await apiJson<{ reportId: string }>(baseUrl, '/api/reports', {
        method: 'POST',
        token: tokAlice,
        body: {
          targetUsername: userAdmin,
          targetType: 'profile',
          category: 'other',
          details: 'Testing admin target protection.',
        },
      });
      assert.equal(reportAdmin.status, 201, JSON.stringify(reportAdmin.data));

      const modTargetAdmin = await apiJson(
        baseUrl,
        `/api/moderation/reports/${reportAdmin.data.reportId}/actions`,
        {
          method: 'POST',
          token: tokMod,
          body: { actionType: 'warning', reason: 'Attempt against admin' },
        }
      );
      assert.equal(modTargetAdmin.status, 403);
      assert.equal(modTargetAdmin.data.code, 'TARGET_PROTECTED');

      // Alice reports Mod -> Mod tries to dismiss own report -> 403 SELF_MODERATION_FORBIDDEN
      const reportMod = await apiJson<{ reportId: string }>(baseUrl, '/api/reports', {
        method: 'POST',
        token: tokAlice,
        body: {
          targetUsername: userMod,
          targetType: 'profile',
          category: 'other',
          details: 'Testing self-moderation protection.',
        },
      });
      assert.equal(reportMod.status, 201, JSON.stringify(reportMod.data));

      const modSelfDismiss = await apiJson(
        baseUrl,
        `/api/moderation/reports/${reportMod.data.reportId}/actions`,
        {
          method: 'POST',
          token: tokMod,
          body: { actionType: 'dismiss_report', reason: 'Trying to dismiss report against myself' },
        }
      );
      assert.equal(modSelfDismiss.status, 403);
      assert.equal(modSelfDismiss.data.code, 'SELF_MODERATION_FORBIDDEN');
    });

    await t.test('9. Account deletion purges private storage, cascades DB records, terminates sessions & writes audit log', async () => {
      // Confirm Bob's unlinked photo object exists on disk prior to deletion
      const [assetBefore] = await db
        .select()
        .from(photoAssets)
        .where(eq(photoAssets.id, unlinkedPhoto.primaryAsset.id));
      assert.ok(assetBefore);
      assert.ok(await storage.headPrivateObject(assetBefore.storageKey));

      const delRes = await apiJson(baseUrl, '/api/me', {
        method: 'DELETE',
        token: tokBob,
        body: { confirmation: `DELETE @${userBob}` },
      });
      assert.equal(delRes.status, 200, JSON.stringify(delRes.data));

      // Storage object deleted
      assert.equal(await storage.headPrivateObject(assetBefore.storageKey), null);

      // User row deleted
      const [bobRow] = await db.select().from(users).where(eq(users.id, bobId));
      assert.equal(bobRow, undefined);

      // account_deleted audit event persisted (target/actor nullified cleanly via ON DELETE SET NULL or metadata)
      const delAudits = await apiJson<{ events: Array<{ eventType: string }> }>(
        baseUrl,
        '/api/moderation/audit-events?eventType=account_deleted&limit=10',
        { token: tokAdmin }
      );
      assert.equal(delAudits.status, 200);
      assert.ok(delAudits.data.events.some((e) => e.eventType === 'account_deleted'));
    });

    await t.test('10. Server-side HTTP rate limiting & WebSocket per-user signaling rate limiting enforced', async () => {
      // Trigger HTTP rate limit on /api/reports using a separate tight-limit Express instance
      const tightApp = express();
      mountApiRoutes(tightApp, {
        verifyToken,
        deleteAuthIdentity: async () => {},
        mediaStorage: storage,
        reportRateLimiter: new SlidingWindowRateLimiter(2, 60_000),
      });
      const tightServer = http.createServer(tightApp);
      await new Promise<void>((resolve) => tightServer.listen(0, '127.0.0.1', () => resolve()));
      const tightUrl = `http://127.0.0.1:${(tightServer.address() as AddressInfo).port}`;

      try {
        await apiJson(tightUrl, '/api/reports', {
          method: 'POST',
          token: tokCharlie,
          body: { targetUsername: userAlice, category: 'spam' },
        });
        await apiJson(tightUrl, '/api/reports', {
          method: 'POST',
          token: tokCharlie,
          body: { targetUsername: userAlice, category: 'harassment' },
        });
        const third = await apiJson(tightUrl, '/api/reports', {
          method: 'POST',
          token: tokCharlie,
          body: { targetUsername: userAlice, category: 'other' },
        });
        assert.equal(third.status, 429);
        assert.equal(third.data.code, 'REPORT_RATE_LIMITED');
        assert.ok(third.headers.get('retry-after'), 'Expected Retry-After header on 429');
      } finally {
        await new Promise<void>((resolve) => tightServer.close(() => resolve()));
      }

      // Trigger WS signaling rate limit (> 60 non-heartbeat signaling messages within 10s)
      const wsCharlie = await connectWsAndAuth(wsUrl, origin, tokCharlie);
      openSockets.push(wsCharlie.ws);
      const dummySessionId = '00000000-0000-4000-8000-000000000001';
      for (let i = 0; i < 65; i++) {
        wsCharlie.ws.send(JSON.stringify({ type: 'session:leave', sessionId: dummySessionId }));
      }
      const rateLimitMsg = await wsCharlie.waitFor(
        (m) => m.type === 'error' && m.code === 'WS_RATE_LIMITED'
      );
      assert.equal(rateLimitMsg.code, 'WS_RATE_LIMITED');
      wsCharlie.ws.close();
    });

    await t.test('11. Audit event integrity: server timestamps present, zero secrets/tokens/emails/signed URLs leaked', async () => {
      const auditRes = await apiJson<{ events: Array<Record<string, unknown>> }>(
        baseUrl,
        '/api/moderation/audit-events?limit=50',
        { token: tokAdmin }
      );
      assert.equal(auditRes.status, 200);
      assert.ok(auditRes.data.events.length >= 5);

      const serialized = JSON.stringify(auditRes.data.events);
      assert.equal(serialized.includes('p8-test-secret'), false, 'Signing secret leaked into audit log');
      assert.equal(serialized.includes(tokAlice), false, 'Auth token leaked into audit log');
      assert.equal(serialized.includes('@example.test'), false, 'Raw email leaked into audit log');
      assert.equal(serialized.includes('1994-06-15'), false, 'Raw DOB leaked into audit log');
      assert.equal(serialized.includes('sig='), false, 'Signed URL signature leaked into audit log');
    });
  } finally {
    for (const s of openSockets) {
      try {
        s.terminate();
      } catch {
        // ignore
      }
    }
    await signaling.shutdown().catch(() => {});
    await new Promise<void>((resolve) => server.close(() => resolve()));

    // Clean up all test rows created in live Cloud SQL PostgreSQL
    const remainingIds = createdUserIds.filter(Boolean);
    if (remainingIds.length > 0) {
      await db
        .delete(safetyAuditEvents)
        .where(
          or(
            inArray(safetyAuditEvents.actorUserId, remainingIds),
            inArray(safetyAuditEvents.targetUserId, remainingIds)
          )
        )
        .catch(() => {});
      await db
        .delete(moderationActions)
        .where(
          or(
            inArray(moderationActions.moderatorId, remainingIds),
            inArray(moderationActions.targetUserId, remainingIds)
          )
        )
        .catch(() => {});
      await db
        .delete(reports)
        .where(
          or(
            inArray(reports.reporterId, remainingIds),
            inArray(reports.reportedUserId, remainingIds)
          )
        )
        .catch(() => {});
      await db
        .delete(photoShares)
        .where(
          or(
            inArray(photoShares.ownerUserId, remainingIds),
            inArray(photoShares.recipientUserId, remainingIds)
          )
        )
        .catch(() => {});
      await db
        .delete(photoCleanupJobs)
        .where(like(photoCleanupJobs.storageKey, `%${prefix}%`))
        .catch(() => {});
      await db.delete(photos).where(inArray(photos.ownerUserId, remainingIds)).catch(() => {});
      await db.delete(photoAssets).where(inArray(photoAssets.ownerUserId, remainingIds)).catch(() => {});
      await db
        .delete(sessions)
        .where(
          or(
            inArray(sessions.initiatorId, remainingIds),
            inArray(sessions.inviteeId, remainingIds)
          )
        )
        .catch(() => {});
      await db
        .delete(blocks)
        .where(
          or(inArray(blocks.blockerId, remainingIds), inArray(blocks.blockedId, remainingIds))
        )
        .catch(() => {});
      await db
        .delete(connectionRequests)
        .where(
          or(
            inArray(connectionRequests.senderId, remainingIds),
            inArray(connectionRequests.recipientId, remainingIds)
          )
        )
        .catch(() => {});
      await db
        .delete(connections)
        .where(
          or(inArray(connections.userAId, remainingIds), inArray(connections.userBId, remainingIds))
        )
        .catch(() => {});
      await db.delete(users).where(inArray(users.id, remainingIds)).catch(() => {});
    }
    // Also remove any orphaned audit events created during this test run (whose user FKs became NULL on deletion)
    await db
      .delete(safetyAuditEvents)
      .where(
        or(
          eq(safetyAuditEvents.eventType, 'account_deleted'),
          eq(safetyAuditEvents.eventType, 'moderation_access_denied')
        )
      )
      .catch(() => {});

    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
});
