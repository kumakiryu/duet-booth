import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { eq, inArray, like, or } from 'drizzle-orm';
import { mountApiRoutes } from './app.ts';
import { db } from '../db/index.ts';
import { photoAssets, photoCleanupJobs, photos, users } from '../db/schema.ts';
import { processPendingCleanupJobs } from '../db/gallery-repository.ts';
import {
  LocalPrivateDiskStorageAdapter,
  StorageOperationError,
  type DeletePrivateObjectResult,
  type MediaStorageAdapter,
  type PutPrivateObjectParams,
  type RetrievedPrivateObject,
  type StorageHealthStatus,
  type StoredObjectMetadata,
} from './storage/index.ts';
import type { VerifiedTokenClaims } from './middleware/auth.ts';

const TEST_TOKENS = new Map<string, VerifiedTokenClaims>();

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

/** Controllable wrapper around LocalPrivateDiskStorageAdapter to test rollback & cleanup job queueing */
class FaultInjectableStorageAdapter implements MediaStorageAdapter {
  readonly provider = 'local_private' as const;
  readonly isProductionCloudProvider = false;
  failNextPut = false;
  failNextDelete = false;
  private inner: LocalPrivateDiskStorageAdapter;

  constructor(rootDir: string) {
    this.inner = new LocalPrivateDiskStorageAdapter(rootDir);
  }

  async putPrivateObject(params: PutPrivateObjectParams): Promise<StoredObjectMetadata> {
    if (this.failNextPut) {
      this.failNextPut = false;
      throw new StorageOperationError('Simulated storage write failure');
    }
    return this.inner.putPrivateObject(params);
  }

  async getPrivateObject(storageKey: string): Promise<RetrievedPrivateObject> {
    return this.inner.getPrivateObject(storageKey);
  }

  async headPrivateObject(storageKey: string): Promise<StoredObjectMetadata | null> {
    return this.inner.headPrivateObject(storageKey);
  }

  async deletePrivateObject(storageKey: string): Promise<DeletePrivateObjectResult> {
    if (this.failNextDelete) {
      this.failNextDelete = false;
      throw new StorageOperationError('Simulated transient storage delete failure');
    }
    return this.inner.deletePrivateObject(storageKey);
  }

  healthStatus(): StorageHealthStatus {
    return this.inner.healthStatus();
  }
}

async function apiJson<T = Record<string, unknown>>(
  baseUrl: string,
  route: string,
  options: { method?: string; token?: string; body?: unknown } = {}
): Promise<{ status: number; data: T }> {
  const headers: Record<string, string> = {};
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

async function uploadPhoto(
  baseUrl: string,
  token: string,
  params: {
    metadata: Record<string, unknown>;
    primary: Buffer;
    primaryMime?: string;
    thumbnail?: Buffer;
    sources?: Buffer[];
    idempotencyKey?: string;
  }
): Promise<{ status: number; data: Record<string, unknown> }> {
  const form = new FormData();
  form.append('metadata', JSON.stringify(params.metadata));
  form.append(
    'primary',
    new Blob([new Uint8Array(params.primary)], { type: params.primaryMime ?? 'image/png' }),
    'composition.png'
  );
  if (params.thumbnail) {
    form.append('thumbnail', new Blob([new Uint8Array(params.thumbnail)], { type: 'image/png' }), 'thumb.png');
  }
  if (params.sources) {
    params.sources.forEach((buf, idx) => {
      form.append(`source_${idx}`, new Blob([new Uint8Array(buf)], { type: 'image/png' }), `s${idx}.png`);
    });
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (params.idempotencyKey) {
    headers['Idempotency-Key'] = params.idempotencyKey;
  }

  const res = await fetch(`${baseUrl}/api/photos`, {
    method: 'POST',
    headers,
    body: form,
  });
  const data = (await res.json()) as Record<string, unknown>;
  return { status: res.status, data };
}

test('Phase 7 Private Gallery, Dual-Consent Sharing, Revocation, Blocking & Cleanup Integration Suite (Cloud SQL)', async () => {
  const suffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const tag = suffix.slice(-7);
  const tmpMediaDir = await fs.mkdtemp(path.join(os.tmpdir(), 'duetbooth-p7-int-'));
  const storage = new FaultInjectableStorageAdapter(tmpMediaDir);

  const specs = {
    alice: { token: `p7_alice_${suffix}`, uid: `p7_uid_alice_${suffix}`, handle: `p7a_${tag}` },
    bob: { token: `p7_bob_${suffix}`, uid: `p7_uid_bob_${suffix}`, handle: `p7b_${tag}` },
    cara: { token: `p7_cara_${suffix}`, uid: `p7_uid_cara_${suffix}`, handle: `p7c_${tag}` },
    minor: { token: `p7_minor_${suffix}`, uid: `p7_uid_minor_${suffix}`, handle: `p7m_${tag}` },
  };
  for (const s of Object.values(specs)) {
    TEST_TOKENS.set(s.token, { uid: s.uid, email: `${s.handle}@example.com` });
  }

  const app = express();
  mountApiRoutes(app, {
    verifyToken: async (token: string) => {
      const claim = TEST_TOKENS.get(token);
      if (!claim) throw new Error('Invalid token');
      return claim;
    },
    deleteAuthIdentity: async () => {},
    mediaStorage: storage,
    mediaSigningSecret: 'p7-integration-test-secret',
  });

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const createdUserIds: string[] = [];

  try {
    // Load interests for onboarding
    const cat = await apiJson<{ interests: Array<{ id: string }> }>(baseUrl, '/api/interests');
    const interestIds = cat.data.interests.slice(0, 3).map((i) => i.id);

    // 1. Unauthenticated requests rejected with 401
    for (const route of ['/api/photos', '/api/photo-shares', '/api/gallery/storage-status']) {
      const unauth = await apiJson(baseUrl, route);
      assert.equal(unauth.status, 401);
    }

    // 2. Underage user blocked from gallery (403)
    const minorSync = await apiJson<{ account: { id: string } }>(baseUrl, '/api/auth/sync', {
      method: 'POST',
      token: specs.minor.token,
    });
    createdUserIds.push(minorSync.data.account.id);
    const minorOnboard = await apiJson(baseUrl, '/api/onboarding', {
      method: 'POST',
      token: specs.minor.token,
      body: {
        dateOfBirth: '2014-05-01',
        username: specs.minor.handle,
        displayName: 'Minor User',
        interestIds,
      },
    });
    assert.equal(minorOnboard.status, 403);
    const minorGallery = await apiJson(baseUrl, '/api/photos', { token: specs.minor.token });
    assert.equal(minorGallery.status, 403);

    // Onboard Alice, Bob, Cara
    const onboardAdult = async (s: typeof specs.alice, name: string) => {
      const sync = await apiJson<{ account: { id: string } }>(baseUrl, '/api/auth/sync', {
        method: 'POST',
        token: s.token,
      });
      createdUserIds.push(sync.data.account.id);
      const ob = await apiJson(baseUrl, '/api/onboarding', {
        method: 'POST',
        token: s.token,
        body: {
          dateOfBirth: '1996-06-15',
          username: s.handle,
          displayName: name,
          interestIds,
        },
      });
      assert.equal(ob.status, 201);
      return sync.data.account.id;
    };

    const aliceId = await onboardAdult(specs.alice, 'Alice Studio');
    const bobId = await onboardAdult(specs.bob, 'Bob Frames');
    const caraId = await onboardAdult(specs.cara, 'Cara Prints');

    // Connect Alice <-> Bob AND Alice <-> Cara
    const connectPair = async (fromToken: string, toToken: string, toHandle: string) => {
      const reqRes = await apiJson<{ requestId: string }>(
        baseUrl,
        '/api/connection-requests',
        {
          method: 'POST',
          token: fromToken,
          body: { targetUsername: toHandle },
        }
      );
      assert.equal(reqRes.status, 201);
      const accRes = await apiJson(
        baseUrl,
        `/api/connection-requests/${reqRes.data.requestId}/accept`,
        { method: 'POST', token: toToken }
      );
      assert.equal(accRes.status, 200);
    };
    await connectPair(specs.alice.token, specs.bob.token, specs.bob.handle);
    await connectPair(specs.alice.token, specs.cara.token, specs.cara.handle);

    // Create a real session between Alice & Bob so dual-capture photo links to a genuine session
    const sessCreate = await apiJson<{ session: { sessionId: string } }>(
      baseUrl,
      '/api/sessions/invitations',
      {
        method: 'POST',
        token: specs.alice.token,
        body: { targetUsername: specs.bob.handle },
      }
    );
    assert.equal(sessCreate.status, 201);
    const sessionId = sessCreate.data.session.sessionId;
    await apiJson(baseUrl, `/api/sessions/${sessionId}/accept`, {
      method: 'POST',
      token: specs.bob.token,
    });

    // 3. Reject malicious SVG upload even with image/png declared MIME
    const badSvg = await uploadPhoto(baseUrl, specs.alice.token, {
      metadata: {
        title: 'XSS attempt',
        layoutId: 'four_photo_grid',
        captureMode: 'solo',
        mediaCategory: 'photobooth_composition',
        confirmSaveConsent: true,
      },
      primary: Buffer.from('<svg><script>alert(1)</script></svg>'),
      primaryMime: 'image/png',
    });
    assert.equal(badSvg.status, 400);

    // 4. Storage write failure rolls back cleanly (zero DB rows, zero orphan files)
    storage.failNextPut = true;
    const failedUp = await uploadPhoto(baseUrl, specs.alice.token, {
      metadata: {
        title: 'Should Rollback',
        layoutId: 'four_photo_grid',
        captureMode: 'solo',
        mediaCategory: 'photobooth_composition',
        confirmSaveConsent: true,
      },
      primary: makeValidPngBuffer(100, 80),
    });
    assert.equal(failedUp.status, 502);
    const afterFailList = await apiJson<{ items: unknown[] }>(baseUrl, '/api/photos', {
      token: specs.alice.token,
    });
    assert.equal(afterFailList.data.items.length, 0);

    // 5. Upload Dual-Session Photo + Idempotency-Key deduplication
    const png1 = makeValidPngBuffer(240, 180);
    const thumb1 = makeValidPngBuffer(80, 60);
    const idemKey = `idem_${suffix}`;
    const up1 = await uploadPhoto(baseUrl, specs.alice.token, {
      idempotencyKey: idemKey,
      metadata: {
        title: 'Alice & Bob Strip',
        caption: 'Evening session',
        collectionName: 'Dual Sessions',
        layoutId: 'four_photo_grid',
        captureMode: 'dual',
        mediaCategory: 'edited_composition',
        sessionId,
        coParticipantUserId: bobId,
        editRecipe: { version: 1, layoutId: 'four_photo_grid', filterId: 'warm_film' },
        confirmSaveConsent: true,
      },
      primary: png1,
      thumbnail: thumb1,
      sources: [makeValidPngBuffer(120, 90)],
    });
    assert.equal(up1.status, 201);
    assert.equal(up1.data.deduplicated, false);
    const dualPhoto = up1.data.photo as {
      id: string;
      primaryAsset: { id: string };
      sourceAssets: Array<{ id: string }>;
    };
    assert.equal(dualPhoto.sourceAssets.length, 1);

    // Retry with identical Idempotency-Key -> deduplicated 200, same photoId
    const up1Retry = await uploadPhoto(baseUrl, specs.alice.token, {
      idempotencyKey: idemKey,
      metadata: {
        title: 'Alice & Bob Strip',
        layoutId: 'four_photo_grid',
        captureMode: 'dual',
        mediaCategory: 'edited_composition',
        sessionId,
        coParticipantUserId: bobId,
        confirmSaveConsent: true,
      },
      primary: png1,
    });
    assert.equal(up1Retry.status, 200);
    assert.equal(up1Retry.data.deduplicated, true);
    assert.equal((up1Retry.data.photo as { id: string }).id, dualPhoto.id);

    // 6. Private-by-default enforcement: Owner 200, Stranger/Cara 403, Unshared Co-participant Bob 403
    const ownerMedia = await fetch(`${baseUrl}/api/media/${dualPhoto.primaryAsset.id}`, {
      headers: { Authorization: `Bearer ${specs.alice.token}` },
    });
    assert.equal(ownerMedia.status, 200);
    assert.equal(ownerMedia.headers.get('cache-control'), 'private, no-store');
    assert.equal(ownerMedia.headers.get('x-content-type-options'), 'nosniff');

    const caraMedia = await fetch(`${baseUrl}/api/media/${dualPhoto.primaryAsset.id}`, {
      headers: { Authorization: `Bearer ${specs.cara.token}` },
    });
    assert.equal(caraMedia.status, 403);

    const bobUnshared = await fetch(`${baseUrl}/api/media/${dualPhoto.primaryAsset.id}`, {
      headers: { Authorization: `Bearer ${specs.bob.token}` },
    });
    assert.equal(bobUnshared.status, 403);

    // 7. Dual-Consent Sharing Workflow: Alice shares dual photo with Cara -> Bob must approve!
    const shareToCara = await apiJson<{ share: { shareId: string; status: string; requiresDualConsent: boolean } }>(
      baseUrl,
      `/api/photos/${dualPhoto.id}/shares`,
      {
        method: 'POST',
        token: specs.alice.token,
        body: { recipientUserId: caraId, note: 'Check out our strip!', confirmConsent: true },
      }
    );
    assert.equal(shareToCara.status, 201);
    assert.equal(shareToCara.data.share.status, 'pending_consent');
    assert.equal(shareToCara.data.share.requiresDualConsent, true);
    const shareId = shareToCara.data.share.shareId;

    // Cara still blocked while pending_consent
    const caraPending = await fetch(`${baseUrl}/api/media/${dualPhoto.primaryAsset.id}`, {
      headers: { Authorization: `Bearer ${specs.cara.token}` },
    });
    assert.equal(caraPending.status, 403);

    // Bob sees pending consent request & declines first -> Alice's photo remains intact
    const bobShares = await apiJson<{ pendingConsents: Array<{ shareId: string }> }>(
      baseUrl,
      '/api/photo-shares',
      { token: specs.bob.token }
    );
    assert.ok(bobShares.data.pendingConsents.some((c) => c.shareId === shareId));

    const bobDecline = await apiJson<{ share: { status: string } }>(
      baseUrl,
      `/api/photo-shares/${shareId}/respond`,
      { method: 'POST', token: specs.bob.token, body: { decision: 'declined' } }
    );
    assert.equal(bobDecline.status, 200);
    assert.equal(bobDecline.data.share.status, 'declined');

    // Alice re-requests share to Cara; Bob approves -> Cara gets active access + signed URL!
    const shareToCara2 = await apiJson<{ share: { shareId: string; status: string } }>(
      baseUrl,
      `/api/photos/${dualPhoto.id}/shares`,
      {
        method: 'POST',
        token: specs.alice.token,
        body: { recipientUserId: caraId, note: 'Now with Bob approval', confirmConsent: true },
      }
    );
    assert.equal(shareToCara2.status, 201);
    const shareId2 = shareToCara2.data.share.shareId;

    const bobApprove = await apiJson<{ share: { status: string } }>(
      baseUrl,
      `/api/photo-shares/${shareId2}/respond`,
      { method: 'POST', token: specs.bob.token, body: { decision: 'approved' } }
    );
    assert.equal(bobApprove.status, 200);
    assert.equal(bobApprove.data.share.status, 'active');

    // Cara can now view & request a short-lived signed URL
    const caraOk = await fetch(`${baseUrl}/api/media/${dualPhoto.primaryAsset.id}`, {
      headers: { Authorization: `Bearer ${specs.cara.token}` },
    });
    assert.equal(caraOk.status, 200);

    const caraSigned = await apiJson<{ url: string; mode: string }>(
      baseUrl,
      `/api/media/${dualPhoto.primaryAsset.id}/signed-url`,
      { method: 'POST', token: specs.cara.token, body: { ttlSeconds: 120 } }
    );
    assert.equal(caraSigned.status, 200);
    const signedGetBeforeRevoke = await fetch(`${baseUrl}${caraSigned.data.url}`);
    assert.equal(signedGetBeforeRevoke.status, 200);

    // 8. Instant Revocation cuts off BOTH /api/media/:id AND previously issued non-expired signed URL!
    const revokeRes = await apiJson<{ share: { status: string } }>(
      baseUrl,
      `/api/photo-shares/${shareId2}/revoke`,
      { method: 'POST', token: specs.alice.token }
    );
    assert.equal(revokeRes.status, 200);
    assert.equal(revokeRes.data.share.status, 'revoked');

    const caraAfterRevoke = await fetch(`${baseUrl}/api/media/${dualPhoto.primaryAsset.id}`, {
      headers: { Authorization: `Bearer ${specs.cara.token}` },
    });
    assert.equal(caraAfterRevoke.status, 403);

    const signedAfterRevoke = await fetch(`${baseUrl}${caraSigned.data.url}`);
    assert.equal(signedAfterRevoke.status, 403);

    // 9. Share solo photo to Cara -> Blocking Cara immediately revokes share
    const soloUp = await uploadPhoto(baseUrl, specs.alice.token, {
      metadata: {
        title: 'Alice Solo Strip',
        layoutId: 'two_photo_horizontal',
        captureMode: 'solo',
        mediaCategory: 'photobooth_composition',
        confirmSaveConsent: true,
      },
      primary: makeValidPngBuffer(100, 100),
    });
    assert.equal(soloUp.status, 201);
    const soloPhoto = soloUp.data.photo as { id: string; primaryAsset: { id: string } };

    const soloShare = await apiJson<{ share: { shareId: string; status: string } }>(
      baseUrl,
      `/api/photos/${soloPhoto.id}/shares`,
      {
        method: 'POST',
        token: specs.alice.token,
        body: { recipientUserId: caraId, confirmConsent: true },
      }
    );
    assert.equal(soloShare.status, 201);
    assert.equal(soloShare.data.share.status, 'active');

    // Recipient reference removal preserves owner photo
    const rmRef = await apiJson(
      baseUrl,
      `/api/photo-shares/${soloShare.data.share.shareId}/reference`,
      { method: 'DELETE', token: specs.cara.token }
    );
    assert.equal(rmRef.status, 200);
    const ownerStillHasSolo = await apiJson(baseUrl, `/api/photos/${soloPhoto.id}`, {
      token: specs.alice.token,
    });
    assert.equal(ownerStillHasSolo.status, 200);

    // Re-share solo photo to Cara, then block Cara -> instant 403
    const soloShare2 = await apiJson<{ share: { shareId: string; status: string } }>(
      baseUrl,
      `/api/photos/${soloPhoto.id}/shares`,
      {
        method: 'POST',
        token: specs.alice.token,
        body: { recipientUserId: caraId, confirmConsent: true },
      }
    );
    assert.equal(soloShare2.status, 201);
    const blockRes = await apiJson(baseUrl, '/api/blocks', {
      method: 'POST',
      token: specs.alice.token,
      body: { targetUsername: specs.cara.handle },
    });
    assert.equal(blockRes.status, 201);
    const caraAfterBlock = await fetch(`${baseUrl}/api/media/${soloPhoto.primaryAsset.id}`, {
      headers: { Authorization: `Bearer ${specs.cara.token}` },
    });
    assert.equal(caraAfterBlock.status, 403);

    // 10. Storage delete failure returns 202 cleanupPending + enqueues photo_cleanup_jobs -> retry clears it
    storage.failNextDelete = true;
    const delPending = await apiJson<{ deleted: boolean; cleanupPending: boolean }>(
      baseUrl,
      `/api/photos/${soloPhoto.id}`,
      { method: 'DELETE', token: specs.alice.token }
    );
    assert.equal(delPending.status, 202);
    assert.equal(delPending.data.cleanupPending, true);

    const aliceBucket = crypto
      .createHash('sha256')
      .update(`duetbooth-owner:${aliceId}`)
      .digest('hex')
      .slice(0, 16);
    const cleanupJobsBefore = await db
      .select()
      .from(photoCleanupJobs)
      .where(like(photoCleanupJobs.storageKey, `private/v1/${aliceBucket}/%`));
    assert.equal(cleanupJobsBefore.length, 1);
    assert.equal(cleanupJobsBefore[0].status, 'pending');

    // Run background cleanup processor -> succeeds now
    const sweep = await processPendingCleanupJobs(storage, 25);
    assert.ok(sweep.completed >= 1);

    // 11. Account deletion (DELETE /api/me) purges Alice's storage objects while leaving Bob's photos untouched
    const bobUp = await uploadPhoto(baseUrl, specs.bob.token, {
      metadata: {
        title: 'Bob Private Keep',
        layoutId: 'two_photo_horizontal',
        captureMode: 'solo',
        mediaCategory: 'photobooth_composition',
        confirmSaveConsent: true,
      },
      primary: makeValidPngBuffer(110, 90),
    });
    assert.equal(bobUp.status, 201);
    const bobPhoto = bobUp.data.photo as { id: string; primaryAsset: { id: string } };

    const delAlice = await apiJson<{
      deleted: boolean;
      mediaCleanup: { deletedObjectCount: number; failedObjectCount: number };
    }>(baseUrl, '/api/me', {
      method: 'DELETE',
      token: specs.alice.token,
      body: { confirmation: `DELETE @${specs.alice.handle}` },
    });
    assert.equal(delAlice.status, 200);
    assert.equal(delAlice.data.deleted, true);
    assert.ok(delAlice.data.mediaCleanup.deletedObjectCount >= 1);
    assert.equal(delAlice.data.mediaCleanup.failedObjectCount, 0);

    // Bob's photo & binary are completely unaffected
    const bobStillOk = await fetch(`${baseUrl}/api/media/${bobPhoto.primaryAsset.id}`, {
      headers: { Authorization: `Bearer ${specs.bob.token}` },
    });
    assert.equal(bobStillOk.status, 200);

    // Clean up Bob's photo cleanly
    const delBobPhoto = await apiJson(baseUrl, `/api/photos/${bobPhoto.id}`, {
      method: 'DELETE',
      token: specs.bob.token,
    });
    assert.equal(delBobPhoto.status, 200);

    // Verify Alice's DB rows are gone
    const aliceRemainingPhotos = await db.select().from(photos).where(eq(photos.ownerUserId, aliceId));
    assert.equal(aliceRemainingPhotos.length, 0);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (createdUserIds.length > 0) {
      const cleanupPredicates = createdUserIds.map((uid) => {
        const bucket = crypto
          .createHash('sha256')
          .update(`duetbooth-owner:${uid}`)
          .digest('hex')
          .slice(0, 16);
        return like(photoCleanupJobs.storageKey, `private/v1/${bucket}/%`);
      });
      if (cleanupPredicates.length > 0) {
        await db.delete(photoCleanupJobs).where(or(...cleanupPredicates));
      }
      await db.delete(photos).where(inArray(photos.ownerUserId, createdUserIds));
      await db.delete(photoAssets).where(inArray(photoAssets.ownerUserId, createdUserIds));
      await db.delete(users).where(inArray(users.id, createdUserIds));
    }
    await fs.rm(tmpMediaDir, { recursive: true, force: true });
    for (const s of Object.values(specs)) {
      TEST_TOKENS.delete(s.token);
    }
  }
});
