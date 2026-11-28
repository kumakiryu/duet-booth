import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { eq, inArray, like, or } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  connectionRequests,
  interests,
  photoCleanupJobs,
  photos,
  safetyAuditEvents,
  users,
} from '../db/schema.ts';
import { mountApiRoutes } from './app.ts';
import { LocalPrivateDiskStorageAdapter } from './storage/local-private-adapter.ts';
import { UnconfiguredMediaStorageAdapter } from './storage/index.ts';
import { processPendingCleanupJobs } from '../db/gallery-repository.ts';
import crypto from 'node:crypto';
import { createSignedMediaToken } from '../lib/gallery.ts';
import type { MediaStorageAdapter } from './storage/types.ts';

function deriveOwnerBucketId(userId: string): string {
  return crypto
    .createHash('sha256')
    .update(`duetbooth-owner:${userId}`)
    .digest('hex')
    .slice(0, 16);
}

interface TestIdentity {
  uid: string;
  email: string;
  emailVerified?: boolean;
}

const VALID_PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAH0lEQVR42mP8z8BQz0AEYBxVSF+Fww8jAwMDAwMDAwA29AEByf3k0QAAAABJRU5ErkJggg==',
  'base64'
);

function buildMultipartBody(
  fields: Record<string, string>,
  files: Array<{ field: string; filename: string; contentType: string; data: Buffer }>
): { body: Buffer; contentType: string } {
  const boundary = `----DuetBoothQABoundary${Date.now()}${Math.random().toString(16).slice(2)}`;
  const chunks: Buffer[] = [];
  for (const [k, v] of Object.entries(fields)) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`,
        'utf8'
      )
    );
  }
  for (const f of files) {
    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${f.field}"; filename="${f.filename}"\r\nContent-Type: ${f.contentType}\r\n\r\n`,
        'utf8'
      )
    );
    chunks.push(f.data);
    chunks.push(Buffer.from('\r\n', 'utf8'));
  }
  chunks.push(Buffer.from(`--${boundary}--\r\n`, 'utf8'));
  return {
    body: Buffer.concat(chunks),
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}

async function apiJson(
  baseUrl: string,
  method: string,
  urlPath: string,
  token?: string,
  body?: unknown
): Promise<{ status: number; data: Record<string, unknown> }> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = { raw: text };
    }
  }
  return { status: res.status, data };
}

test('Phase 9 QA Regression — Admin Bootstrap Hardening, Error Recovery, IDOR & Concurrency (Cloud SQL)', async (t) => {
  const runId = `qa9_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const createdUids: string[] = [];
  const createdUserIds: string[] = [];
  const savedBootstrapEnv = process.env.ADMIN_BOOTSTRAP_EMAILS;

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), `duetbooth-${runId}-`));
  const baseStorage = new LocalPrivateDiskStorageAdapter(tmpDir);
  let failStorageDeletes = false;
  let failAuthDelete = false;

  const wrappedStorage: MediaStorageAdapter = {
    provider: baseStorage.provider,
    isProductionCloudProvider: baseStorage.isProductionCloudProvider,
    healthStatus: () => baseStorage.healthStatus(),
    putPrivateObject: (input) => baseStorage.putPrivateObject(input),
    getPrivateObject: (key) => baseStorage.getPrivateObject(key),
    headPrivateObject: (key) => baseStorage.headPrivateObject(key),
    deletePrivateObject: async (key) => {
      if (failStorageDeletes) {
        throw new Error('Simulated transient storage outage on delete');
      }
      return baseStorage.deletePrivateObject(key);
    },
  };

  const identities = new Map<string, TestIdentity>();
  const registerIdentity = (
    token: string,
    suffix: string,
    emailVerified = true
  ): TestIdentity => {
    const id: TestIdentity = {
      uid: `${runId}_${suffix}`,
      email: `${runId}_${suffix}@example.test`,
      emailVerified,
    };
    identities.set(token, id);
    createdUids.push(id.uid);
    return id;
  };

  const app = express();
  const signingSecret = `qa9-secret-${runId}`;
  mountApiRoutes(app, {
    verifyToken: async (token) => {
      const found = identities.get(token);
      if (!found) throw new Error('Unknown test token');
      return found;
    },
    deleteAuthIdentity: async () => {
      if (failAuthDelete) {
        throw new Error('Simulated Firebase Admin deleteUser failure');
      }
    },
    mediaStorage: wrappedStorage,
    mediaSigningSecret: signingSecret,
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const interestRows = await db.select({ id: interests.id }).from(interests).limit(4);
  assert.ok(interestRows.length >= 3, 'Seeded interests must exist');
  const seedInterestIds = interestRows.slice(0, 3).map((r) => r.id);

  async function onboardAdult(token: string, username: string, displayName: string): Promise<string> {
    const sync = await apiJson(baseUrl, 'POST', '/api/auth/sync', token);
    assert.equal(sync.status, 200);
    const userId = (sync.data.account as { id: string }).id;
    createdUserIds.push(userId);
    const res = await apiJson(baseUrl, 'POST', '/api/onboarding', token, {
      dateOfBirth: '1994-06-15',
      username,
      displayName,
      bio: 'Phase 9 QA verified adult user.',
      preferredBoothModes: ['classic_two_panel', 'four_frame_strip'],
      connectionIntent: 'creative_hangout',
      interestIds: seedInterestIds,
    });
    assert.equal(res.status, 201, `Onboarding failed: ${JSON.stringify(res.data)}`);
    return userId;
  }

  try {
    await t.test('1. ADMIN_BOOTSTRAP_EMAILS requires verified email, logs audit event, and preserves staff roles', async () => {
      const unverified = registerIdentity('tok-unverified-boot', 'unverified_admin', false);
      const verified = registerIdentity('tok-verified-boot', 'verified_admin', true);

      process.env.ADMIN_BOOTSTRAP_EMAILS = `  ${unverified.email.toUpperCase()} , ${verified.email.toUpperCase()} `;

      // Unverified email MUST remain member
      const unvSync = await apiJson(baseUrl, 'POST', '/api/auth/sync', 'tok-unverified-boot');
      assert.equal(unvSync.status, 200);
      const unvAccount = unvSync.data.account as { id: string; role: string };
      createdUserIds.push(unvAccount.id);
      assert.equal(
        unvAccount.role,
        'member',
        'Unverified email must NEVER receive bootstrap admin privileges'
      );

      // Verified email receives admin + writes admin_role_bootstrapped audit event
      const verSync = await apiJson(baseUrl, 'POST', '/api/auth/sync', 'tok-verified-boot');
      assert.equal(verSync.status, 200);
      const verAccount = verSync.data.account as { id: string; role: string };
      createdUserIds.push(verAccount.id);
      assert.equal(verAccount.role, 'admin', 'Verified bootstrap email should receive admin role');

      const audits = await db
        .select()
        .from(safetyAuditEvents)
        .where(eq(safetyAuditEvents.actorUserId, verAccount.id));
      assert.ok(
        audits.some((a) => a.eventType === 'admin_role_bootstrapped' && a.outcome === 'completed'),
        'Admin bootstrap must record admin_role_bootstrapped audit event'
      );

      // Clearing ADMIN_BOOTSTRAP_EMAILS must not demote an existing admin
      process.env.ADMIN_BOOTSTRAP_EMAILS = '';
      const reSync = await apiJson(baseUrl, 'POST', '/api/auth/sync', 'tok-verified-boot');
      assert.equal(reSync.status, 200);
      assert.equal((reSync.data.account as { role: string }).role, 'admin');
    });

    await t.test('2. POST /api/onboarding rejects & audits client attempts to pass protected role/status fields', async () => {
      registerIdentity('tok-onboard-probe', 'onboard_probe', true);
      const sync = await apiJson(baseUrl, 'POST', '/api/auth/sync', 'tok-onboard-probe');
      assert.equal(sync.status, 200);
      const probeId = (sync.data.account as { id: string }).id;
      createdUserIds.push(probeId);

      const attempt = await apiJson(baseUrl, 'POST', '/api/onboarding', 'tok-onboard-probe', {
        dateOfBirth: '1995-03-10',
        username: `${runId}_probe`.slice(0, 24),
        displayName: 'Probe User',
        role: 'admin',
        preferredBoothModes: ['classic_two_panel'],
        connectionIntent: 'make_friends',
        interestIds: seedInterestIds,
      });
      assert.equal(attempt.status, 403);
      assert.equal(attempt.data.code, 'FORBIDDEN_FIELD');

      const audits = await db
        .select()
        .from(safetyAuditEvents)
        .where(eq(safetyAuditEvents.actorUserId, probeId));
      assert.ok(
        audits.some((a) => a.eventType === 'protected_field_mutation_denied' && a.outcome === 'denied'),
        'Protected field attempt on onboarding must be audited'
      );
    });

    await t.test('3. Malformed UUID params return 400/404 (never 500 DATABASE_ERROR) & IDOR boundaries hold', async () => {
      registerIdentity('tok-alice', 'alice', true);
      registerIdentity('tok-bob', 'bob', true);
      const aliceId = await onboardAdult('tok-alice', `${runId}_a`.slice(0, 24), 'Alice QA');
      const bobId = await onboardAdult('tok-bob', `${runId}_b`.slice(0, 24), 'Bob QA');

      // Non-UUID block removal returns 400 INVALID_USER_ID (not 500)
      const badBlock = await apiJson(baseUrl, 'DELETE', '/api/me/blocks/not-a-valid-uuid', 'tok-alice');
      assert.equal(badBlock.status, 400);
      assert.equal(badBlock.data.code, 'INVALID_USER_ID');

      // Non-UUID photo / session lookups return 404 (not 500)
      const badPhoto = await apiJson(baseUrl, 'GET', '/api/photos/not-a-valid-uuid', 'tok-alice');
      assert.equal(badPhoto.status, 404);
      const badSession = await apiJson(baseUrl, 'GET', '/api/sessions/not-a-valid-uuid', 'tok-alice');
      assert.equal(badSession.status, 404);

      // Alice uploads a private photo
      const multipart = buildMultipartBody(
        {
          metadata: JSON.stringify({
            title: 'Alice Private Strip',
            caption: 'QA private test',
            collectionName: 'QA Tests',
            layoutId: 'four_photo_grid',
            captureMode: 'solo',
            mediaCategory: 'photobooth_composition',
            confirmSaveConsent: true,
          }),
        },
        [
          {
            field: 'primary',
            filename: 'strip.png',
            contentType: 'image/png',
            data: VALID_PNG_BYTES,
          },
        ]
      );

      const uploadRes = await fetch(`${baseUrl}/api/photos`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-alice',
          'Content-Type': multipart.contentType,
          'Idempotency-Key': `qa9-upload-${runId}`,
        },
        body: new Uint8Array(multipart.body),
      });
      assert.equal(uploadRes.status, 201);
      const uploadJson = (await uploadRes.json()) as {
        photo: { id: string; primaryAsset: { id: string } };
      };
      const photoId = uploadJson.photo.id;
      const assetId = uploadJson.photo.primaryAsset.id;

      // Bob cannot read, mutate, delete, or fetch binary of Alice's private photo
      const bobDetail = await apiJson(baseUrl, 'GET', `/api/photos/${photoId}`, 'tok-bob');
      assert.ok(bobDetail.status === 403 || bobDetail.status === 404);

      const bobPatch = await apiJson(baseUrl, 'PATCH', `/api/photos/${photoId}`, 'tok-bob', {
        title: 'Tampered',
      });
      assert.equal(bobPatch.status, 403);

      const bobDelete = await apiJson(baseUrl, 'DELETE', `/api/photos/${photoId}`, 'tok-bob');
      assert.equal(bobDelete.status, 403);

      const bobMedia = await fetch(`${baseUrl}/api/media/${assetId}`, {
        headers: { Authorization: 'Bearer tok-bob' },
      });
      assert.ok(bobMedia.status === 403 || bobMedia.status === 404);

      // Expired signed URL returns 401 SIGNED_URL_EXPIRED
      const expiredToken = createSignedMediaToken({
        assetId,
        viewerUserId: aliceId,
        secret: signingSecret,
        ttlSeconds: 30,
        nowMs: Date.now() - 120_000,
      }).token;
      const expiredRes = await fetch(
        `${baseUrl}/api/media/${assetId}/signed?token=${encodeURIComponent(expiredToken)}`
      );
      assert.equal(expiredRes.status, 401);
      const expiredBody = (await expiredRes.json()) as { code: string };
      assert.equal(expiredBody.code, 'SIGNED_URL_EXPIRED');

      // Moderator restricts photo -> GET /api/photos list projection immediately reflects moderationStatus='restricted'
      await db
        .update(photos)
        .set({ moderationStatus: 'restricted', moderationReason: 'QA restriction check' })
        .where(eq(photos.id, photoId));
      const aliceList = await apiJson(baseUrl, 'GET', '/api/photos?filter=all', 'tok-alice');
      assert.equal(aliceList.status, 200);
      const items = aliceList.data.items as Array<{
        id: string;
        moderationStatus?: string;
        moderationReason?: string | null;
      }>;
      const restrictedItem = items.find((item) => item.id === photoId);
      assert.ok(restrictedItem, 'Owner still sees restricted photo in own gallery list');
      assert.equal(restrictedItem.moderationStatus, 'restricted');
      assert.equal(restrictedItem.moderationReason, 'QA restriction check');

      // Concurrent duplicate connection requests between Alice & Bob must never create duplicate pending rows
      const bobHandle = `${runId}_b`.slice(0, 24);
      const [req1, req2] = await Promise.all([
        apiJson(baseUrl, 'POST', '/api/connection-requests', 'tok-alice', {
          targetUsername: bobHandle,
          note: 'Concurrent test 1',
        }),
        apiJson(baseUrl, 'POST', '/api/connection-requests', 'tok-alice', {
          targetUsername: bobHandle,
          note: 'Concurrent test 2',
        }),
      ]);
      const statuses = [req1.status, req2.status].sort();
      assert.equal(statuses[0], 201, `Expected one 201, got ${JSON.stringify([req1, req2])}`);
      assert.ok(
        statuses[1] === 409 || statuses[1] === 201,
        'Second concurrent request should reject duplicate cleanly without 500'
      );
      const pendingRows = await db
        .select()
        .from(connectionRequests)
        .where(eq(connectionRequests.senderId, aliceId));
      assert.equal(pendingRows.length, 1, 'Database must enforce single pending request row');
    });

    await t.test('4. DELETE /api/me reports partial failures honestly (auth delete failure + storage cleanup retry)', async () => {
      registerIdentity('tok-partial', 'partial', true);
      const partialUserId = await onboardAdult(
        'tok-partial',
        `${runId}_p`.slice(0, 24),
        'Partial Delete QA'
      );

      // Upload one private photo so storage delete is exercised
      const mp = buildMultipartBody(
        {
          metadata: JSON.stringify({
            title: 'Cleanup Retry Photo',
            caption: '',
            collectionName: 'General',
            layoutId: 'four_photo_grid',
            captureMode: 'solo',
            mediaCategory: 'photobooth_composition',
            confirmSaveConsent: true,
          }),
        },
        [
          {
            field: 'primary',
            filename: 'cleanup.png',
            contentType: 'image/png',
            data: VALID_PNG_BYTES,
          },
        ]
      );
      const up = await fetch(`${baseUrl}/api/photos`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer tok-partial',
          'Content-Type': mp.contentType,
          'Idempotency-Key': `qa9-partial-${runId}`,
        },
        body: new Uint8Array(mp.body),
      });
      assert.equal(up.status, 201);

      // Simulate BOTH Firebase deleteAuthIdentity failure AND storage object delete outage
      failStorageDeletes = true;
      failAuthDelete = true;
      const delRes = await apiJson(baseUrl, 'DELETE', '/api/me', 'tok-partial', {
        confirmation: `DELETE @${`${runId}_p`.slice(0, 24)}`,
      });
      failStorageDeletes = false;
      failAuthDelete = false;

      assert.equal(delRes.status, 202, 'Partial deletion failure must return 202, not silent 200');
      assert.equal(delRes.data.deleted, true);
      assert.equal(delRes.data.authIdentityDeleted, false);
      assert.equal(delRes.data.cleanupPending, true);
      assert.equal(delRes.data.partialFailure, true);
      assert.ok(
        Array.isArray(delRes.data.warnings) && delRes.data.warnings.length === 2,
        'Warnings must explain both auth identity and storage cleanup pending status'
      );

      // Verify cleanup job was queued and completes once storage recovers
      const bucket = deriveOwnerBucketId(partialUserId);
      const pendingJobs = await db
        .select()
        .from(photoCleanupJobs)
        .where(like(photoCleanupJobs.storageKey, `private/v1/${bucket}/%`));
      assert.equal(pendingJobs.length, 1);
      assert.equal(pendingJobs[0].status, 'pending');

      const retry = await processPendingCleanupJobs(baseStorage, 10);
      assert.ok(retry.completed >= 1, 'Pending cleanup job must succeed after storage recovers');
    });

    await t.test('5. Unconfigured storage fails closed with HTTP 503 STORAGE_NOT_CONFIGURED', async () => {
      const unconfApp = express();
      mountApiRoutes(unconfApp, {
        verifyToken: async (token) => {
          const found = identities.get(token);
          if (!found) throw new Error('Unknown token');
          return found;
        },
        deleteAuthIdentity: async () => {},
        mediaStorage: new UnconfiguredMediaStorageAdapter(
          ['SUPABASE_URL', 'SUPABASE_STORAGE_BUCKET', 'SUPABASE_SERVICE_ROLE_KEY'],
          'Supabase Storage not configured.'
        ),
      });
      const unconfServer = http.createServer(unconfApp);
      await new Promise<void>((resolve) => unconfServer.listen(0, '127.0.0.1', () => resolve()));
      const addr = unconfServer.address();
      assert.ok(addr && typeof addr !== 'string');
      const unconfUrl = `http://127.0.0.1:${addr.port}`;

      try {
        const statusRes = await apiJson(unconfUrl, 'GET', '/api/gallery/storage-status', 'tok-alice');
        assert.equal(statusRes.status, 200);
        assert.equal(statusRes.data.configured, false);
        assert.equal(statusRes.data.provider, 'unconfigured');

        const mp = buildMultipartBody(
          {
            metadata: JSON.stringify({
              title: 'Should Fail Closed',
              caption: '',
              collectionName: 'General',
              layoutId: 'four_photo_grid',
              captureMode: 'solo',
              mediaCategory: 'photobooth_composition',
              confirmSaveConsent: true,
            }),
          },
          [
            {
              field: 'primary',
              filename: 'blocked.png',
              contentType: 'image/png',
              data: VALID_PNG_BYTES,
            },
          ]
        );
        const upRes = await fetch(`${unconfUrl}/api/photos`, {
          method: 'POST',
          headers: {
            Authorization: 'Bearer tok-alice',
            'Content-Type': mp.contentType,
            'Idempotency-Key': `qa9-unconf-${runId}`,
          },
          body: new Uint8Array(mp.body),
        });
        assert.equal(upRes.status, 503);
        const upJson = (await upRes.json()) as { code: string };
        assert.equal(upJson.code, 'STORAGE_NOT_CONFIGURED');
      } finally {
        await new Promise<void>((resolve) => unconfServer.close(() => resolve()));
      }
    });
  } finally {
    if (savedBootstrapEnv === undefined) {
      delete process.env.ADMIN_BOOTSTRAP_EMAILS;
    } else {
      process.env.ADMIN_BOOTSTRAP_EMAILS = savedBootstrapEnv;
    }

    await new Promise<void>((resolve) => server.close(() => resolve()));

    // Clean up all test rows from Cloud SQL (including non-FK audit & cleanup rows)
    const uniqueUserIds = Array.from(new Set(createdUserIds));
    if (uniqueUserIds.length > 0) {
      const bucketPredicates = uniqueUserIds.map((uid) =>
        like(photoCleanupJobs.storageKey, `private/v1/${deriveOwnerBucketId(uid)}/%`)
      );
      await db.delete(photoCleanupJobs).where(or(...bucketPredicates));
      await db
        .delete(safetyAuditEvents)
        .where(
          or(
            inArray(safetyAuditEvents.actorUserId, uniqueUserIds),
            inArray(safetyAuditEvents.targetUserId, uniqueUserIds)
          )
        );
    }
    await db
      .delete(safetyAuditEvents)
      .where(eq(safetyAuditEvents.eventType, 'account_delete_partial_failure'));
    if (createdUids.length > 0) {
      await db.delete(users).where(inArray(users.authUid, createdUids));
    }
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
