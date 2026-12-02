import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  DEFAULT_MAX_UPLOAD_BYTES,
  DEFAULT_SIGNED_URL_TTL_SECONDS,
  MAX_SIGNED_URL_TTL_SECONDS,
  MIN_SIGNED_URL_TTL_SECONDS,
  clampSignedUrlTtlSeconds,
  computePhotoExpiryDate,
  createSignedMediaToken,
  decodeGalleryCursor,
  encodeGalleryCursor,
  evaluateDeletionTransition,
  evaluatePhotoReadAccess,
  evaluateShareTransition,
  generatePrivateStorageKey,
  inspectAndValidateImageBuffer,
  isValidPrivateStorageKey,
  validateEditRecipePayload,
  validatePhotoMetadata,
  validateShareNote,
  verifySignedMediaToken,
} from './gallery.ts';
import { parseMultipartBuffer } from '../server/multipart.ts';
import {
  LocalPrivateDiskStorageAdapter,
  SupabaseMediaStorageAdapter,
  UnconfiguredMediaStorageAdapter,
  createMediaStorageAdapter,
  validateStorageStartupConfig,
  StorageObjectNotFoundError,
  StorageOperationError,
  StoragePathViolationError,
} from '../server/storage/index.ts';
import type {
  SupabaseBucketFileApi,
  SupabaseStorageClientLike,
} from '../server/storage/supabase-adapter.ts';

/** Builds a minimal, structurally valid 1x1 PNG buffer (header + IHDR + IDAT + IEND) */
function makeValidPngBuffer(width = 64, height = 48): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrLen = Buffer.alloc(4);
  ihdrLen.writeUInt32BE(13, 0);
  const ihdrType = Buffer.from('IHDR', 'ascii');
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 2; // color type RGB
  const ihdrCrc = Buffer.alloc(4);
  const iend = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  return Buffer.concat([sig, ihdrLen, ihdrType, ihdrData, ihdrCrc, iend]);
}

/** Builds a minimal JPEG buffer with SOI + SOF0 marker containing dimensions */
function makeValidJpegBuffer(width = 120, height = 90): Buffer {
  return Buffer.from([
    0xff, 0xd8, // SOI
    0xff, 0xc0, // SOF0
    0x00, 0x11, // length 17
    0x08, // precision
    (height >> 8) & 0xff, height & 0xff,
    (width >> 8) & 0xff, width & 0xff,
    0x03, // components
    0x01, 0x11, 0x00,
    0x02, 0x11, 0x01,
    0x03, 0x11, 0x01,
    0xff, 0xd9, // EOI
  ]);
}

/** Builds a minimal VP8X WebP buffer */
function makeValidWebpBuffer(width = 200, height = 150): Buffer {
  const buf = Buffer.alloc(30);
  buf.write('RIFF', 0, 'ascii');
  buf.writeUInt32LE(22, 4);
  buf.write('WEBP', 8, 'ascii');
  buf.write('VP8X', 12, 'ascii');
  buf.writeUInt32LE(10, 16);
  const wMinus1 = width - 1;
  const hMinus1 = height - 1;
  buf[24] = wMinus1 & 0xff;
  buf[25] = (wMinus1 >> 8) & 0xff;
  buf[26] = (wMinus1 >> 16) & 0xff;
  buf[27] = hMinus1 & 0xff;
  buf[28] = (hMinus1 >> 8) & 0xff;
  buf[29] = (hMinus1 >> 16) & 0xff;
  return buf;
}

/** In-memory fake matching SupabaseStorageClientLike for deterministic adapter testing */
function createFakeSupabaseClient(options?: {
  bucketExists?: boolean;
  bucketPublic?: boolean;
  failUploadCount?: number;
  uploadFailureCode?: number;
  omitInfoMethod?: boolean;
  corruptUploadedSize?: boolean;
}) {
  const store = new Map<string, { data: Buffer; contentType: string; etag: string }>();
  let remainingUploadFails = options?.failUploadCount ?? 0;
  const calls: string[] = [];

  const fileApi: SupabaseBucketFileApi = {
    async upload(key, body, fileOptions) {
      calls.push(`upload:${key}`);
      if (remainingUploadFails > 0) {
        remainingUploadFails -= 1;
        return {
          data: null,
          error: {
            message: 'Temporary storage gateway error',
            statusCode: options?.uploadFailureCode ?? 503,
          },
        };
      }
      const buf = Buffer.isBuffer(body) ? Buffer.from(body) : Buffer.from(body as Uint8Array);
      store.set(key, {
        data: buf,
        contentType: fileOptions?.contentType ?? 'application/octet-stream',
        etag: `"etag-${buf.length}"`,
      });
      return { data: { path: key, fullPath: `duet-booth/${key}` }, error: null };
    },
    async download(key) {
      calls.push(`download:${key}`);
      const item = store.get(key);
      if (!item) {
        return { data: null, error: { message: 'Object not found', statusCode: 404 } };
      }
      return {
        data: new Blob([new Uint8Array(item.data)], { type: item.contentType }),
        error: null,
      };
    },
    async remove(paths) {
      calls.push(`remove:${paths.join(',')}`);
      const removed: Array<{ name: string }> = [];
      for (const p of paths) {
        if (store.delete(p)) {
          removed.push({ name: p });
        }
      }
      return { data: removed, error: null };
    },
    async createSignedUrl(key, expiresIn, opts) {
      calls.push(`sign:${key}:${expiresIn}:${opts?.download ?? ''}`);
      if (!store.has(key)) {
        return { data: null, error: { message: 'Object not found', statusCode: 404 } };
      }
      const dl = opts?.download ? `&download=${encodeURIComponent(String(opts.download))}` : '';
      return {
        data: {
          signedUrl: `https://hxfccpadsbunynignbwn.supabase.co/storage/v1/object/sign/duet-booth/${key}?token=mock_sig&exp=${expiresIn}${dl}`,
        },
        error: null,
      };
    },
    async list(dir = '', opts) {
      calls.push(`list:${dir}:${opts?.search ?? ''}`);
      const prefix = dir ? `${dir}/` : '';
      const entries: Array<{ name: string; metadata?: Record<string, unknown> }> = [];
      for (const [k, v] of store.entries()) {
        if (k.startsWith(prefix)) {
          const rest = k.slice(prefix.length);
          if (!rest.includes('/')) {
            entries.push({
              name: rest,
              metadata: {
                size: options?.corruptUploadedSize ? v.data.length + 13 : v.data.length,
                mimetype: v.contentType,
                eTag: v.etag,
              },
            });
          }
        }
      }
      return { data: entries, error: null };
    },
  };

  if (!options?.omitInfoMethod) {
    fileApi.info = async (key) => {
      calls.push(`info:${key}`);
      const item = store.get(key);
      if (!item) {
        return { data: null, error: { message: 'Object not found', statusCode: 404 } };
      }
      return {
        data: {
          size: options?.corruptUploadedSize ? item.data.length + 99 : item.data.length,
          contentType: item.contentType,
          etag: item.etag,
        },
        error: null,
      };
    };
  }

  const client: SupabaseStorageClientLike = {
    async getBucket(id) {
      calls.push(`getBucket:${id}`);
      if (options?.bucketExists === false) {
        return { data: null, error: { message: 'Bucket not found', statusCode: 404 } };
      }
      return {
        data: {
          id,
          name: id,
          public: options?.bucketPublic === true,
        },
        error: null,
      };
    },
    from(_bucketId) {
      return fileApi;
    },
  };

  return { client, store, calls };
}

test('Magic-byte image inspection validates PNG/JPEG/WebP and rejects SVG/HTML/EXE/spoofed MIME/oversize', () => {
  const png = inspectAndValidateImageBuffer(makeValidPngBuffer(640, 480), {
    declaredMime: 'image/png',
  });
  assert.equal(png.valid, true);
  assert.equal(png.detectedMime, 'image/png');
  assert.equal(png.width, 640);
  assert.equal(png.height, 480);
  assert.equal(png.sha256?.length, 64);

  const jpg = inspectAndValidateImageBuffer(makeValidJpegBuffer(800, 600), {
    declaredMime: 'image/jpeg',
  });
  assert.equal(jpg.valid, true);
  assert.equal(jpg.detectedMime, 'image/jpeg');
  assert.equal(jpg.width, 800);
  assert.equal(jpg.height, 600);

  const webp = inspectAndValidateImageBuffer(makeValidWebpBuffer(320, 240), {
    declaredMime: 'image/webp',
  });
  assert.equal(webp.valid, true);
  assert.equal(webp.detectedMime, 'image/webp');
  assert.equal(webp.width, 320);
  assert.equal(webp.height, 240);

  // Reject SVG XSS payload even if claimed as image/png
  const svg = inspectAndValidateImageBuffer(
    Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
    { declaredMime: 'image/png' }
  );
  assert.equal(svg.valid, false);

  // Reject HTML disguised as JPEG
  const html = inspectAndValidateImageBuffer(Buffer.from('<!doctype html><html></html>'), {
    declaredMime: 'image/jpeg',
  });
  assert.equal(html.valid, false);

  // Reject ELF executable bytes
  const elf = inspectAndValidateImageBuffer(Buffer.from([0x7f, 0x45, 0x4c, 0x46, 0x02, 0x01]), {
    declaredMime: 'image/png',
  });
  assert.equal(elf.valid, false);

  // Reject spoofed declared MIME mismatch (PNG bytes declared as image/jpeg)
  const spoofed = inspectAndValidateImageBuffer(makeValidPngBuffer(64, 64), {
    declaredMime: 'image/jpeg',
  });
  assert.equal(spoofed.valid, false);

  // Reject oversized buffer
  const oversize = inspectAndValidateImageBuffer(makeValidPngBuffer(64, 64), {
    declaredMime: 'image/png',
    maxBytes: 10,
  });
  assert.equal(oversize.valid, false);
  assert.ok(DEFAULT_MAX_UPLOAD_BYTES === 10 * 1024 * 1024);
});

test('Private storage key generation, validation, cursor pagination, metadata & recipe validation', () => {
  const userId = '11111111-1111-4111-8111-111111111111';
  const k1 = generatePrivateStorageKey({
    ownerUserId: userId,
    mediaCategory: 'photobooth_composition',
    mimeType: 'image/png',
  });
  const k2 = generatePrivateStorageKey({
    ownerUserId: userId,
    mediaCategory: 'photobooth_composition',
    mimeType: 'image/png',
  });
  assert.notEqual(k1, k2);
  assert.equal(isValidPrivateStorageKey(k1), true);
  assert.equal(isValidPrivateStorageKey('../etc/passwd'), false);
  assert.equal(isValidPrivateStorageKey('private/user/../../secret.png'), false);
  assert.equal(isValidPrivateStorageKey('private/a/b/c.svg'), false);

  // Metadata & notes
  const meta = validatePhotoMetadata({
    title: '  Golden Hour  ',
    caption: 'Fun strip',
    collectionName: 'Dual Sessions',
    layoutId: 'four_photo_grid',
  });
  assert.equal(meta.valid, true);
  assert.equal(meta.value?.title, 'Golden Hour');
  assert.equal(meta.value?.collectionName, 'Dual Sessions');

  assert.equal(validateShareNote('x'.repeat(201)).valid, false);
  assert.equal(validateShareNote('Love this strip!').valid, true);

  assert.equal(validateEditRecipePayload({ version: 1, layoutId: 'four_photo_grid' }).valid, true);
  assert.equal(
    validateEditRecipePayload({
      version: 1,
      layoutId: 'four_photo_vertical_strip',
      boothFilterId: 'warm',
      boothFrameId: 'hello_kitty',
    }).valid,
    true
  );
  assert.equal(
    validateEditRecipePayload({
      version: 1,
      layoutId: 'four_photo_vertical_strip',
      boothFrameId: 'unknown_frame_slug',
    }).valid,
    false
  );
  assert.equal(
    validateEditRecipePayload({
      version: 1,
      layoutId: 'four_photo_vertical_strip',
      boothFilterId: 'unknown_filter_slug',
    }).valid,
    false
  );
  assert.equal(validateEditRecipePayload(['bad']).valid, false);

  // Cursor roundtrip
  const createdAt = new Date('2026-11-28T00:00:00.000Z');
  const encoded = encodeGalleryCursor({ createdAt: createdAt.toISOString(), id: userId });
  const decoded = decodeGalleryCursor(encoded);
  assert.equal(decoded?.id, userId);
  assert.equal(decoded?.createdAt, createdAt.toISOString());
  assert.equal(decodeGalleryCursor('not-valid-base64!!!'), null);

  // Retention expiry
  assert.equal(computePhotoExpiryDate(null, createdAt), null);
  const thirty = computePhotoExpiryDate(30, createdAt);
  assert.ok(thirty && thirty.getTime() - createdAt.getTime() === 30 * 86400 * 1000);
});

test('Signed media URL TTL clamping and HMAC token verification / tamper / expiry checks', () => {
  assert.equal(clampSignedUrlTtlSeconds(undefined), DEFAULT_SIGNED_URL_TTL_SECONDS);
  assert.equal(clampSignedUrlTtlSeconds(5), MIN_SIGNED_URL_TTL_SECONDS);
  assert.equal(clampSignedUrlTtlSeconds(99999), MAX_SIGNED_URL_TTL_SECONDS);

  const secret = 'test-signing-secret-12345';
  const viewerUuid = '33333333-3333-4333-8333-333333333333';
  const nowMs = Date.UTC(2026, 10, 28, 12, 0, 0);
  const signed = createSignedMediaToken({
    assetId: 'asset-abc',
    viewerUserId: viewerUuid,
    ttlSeconds: 120,
    download: true,
    secret,
    nowMs,
  });

  const ok = verifySignedMediaToken({
    token: signed.token,
    expectedAssetId: 'asset-abc',
    secret,
    nowMs: nowMs + 60_000,
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.viewerUserId, viewerUuid);
  assert.equal(ok.download, true);

  // Tampered asset mismatch
  const wrongAsset = verifySignedMediaToken({
    token: signed.token,
    expectedAssetId: 'asset-other',
    secret,
    nowMs: nowMs + 60_000,
  });
  assert.equal(wrongAsset.valid, false);

  // Tampered signature
  const tampered = verifySignedMediaToken({
    token: `${signed.token.slice(0, -4)}AAAA`,
    expectedAssetId: 'asset-abc',
    secret,
    nowMs: nowMs + 60_000,
  });
  assert.equal(tampered.valid, false);

  // Expired
  const expired = verifySignedMediaToken({
    token: signed.token,
    expectedAssetId: 'asset-abc',
    secret,
    nowMs: nowMs + 125_000,
  });
  assert.equal(expired.valid, false);
  assert.equal(expired.expired, true);
});

test('Pure Gallery access, dual-consent share transition, and deletion state evaluators', () => {
  // Read access
  assert.equal(
    evaluatePhotoReadAccess({
      viewerUserId: 'owner-1',
      ownerUserId: 'owner-1',
      deletionStatus: 'active',
    }).allowed,
    true
  );

  // Stranger rejected
  assert.equal(
    evaluatePhotoReadAccess({
      viewerUserId: 'stranger-1',
      ownerUserId: 'owner-1',
      deletionStatus: 'active',
      shareStatusForViewer: null,
    }).allowed,
    false
  );

  // Blocked shared recipient rejected immediately
  assert.equal(
    evaluatePhotoReadAccess({
      viewerUserId: 'recip-1',
      ownerUserId: 'owner-1',
      deletionStatus: 'active',
      shareStatusForViewer: 'active',
      isBlockedBetweenParties: true,
    }).allowed,
    false
  );

  // Share transitions
  assert.equal(
    evaluateShareTransition({
      currentStatus: 'pending_consent',
      requiresDualConsent: true,
      ownerConsent: 'approved',
      secondPartyConsent: 'approved',
      action: 'approve',
      actorRole: 'co_participant',
    }).nextStatus,
    'active'
  );
  assert.equal(
    evaluateShareTransition({
      currentStatus: 'pending_consent',
      requiresDualConsent: true,
      ownerConsent: 'approved',
      secondPartyConsent: 'declined',
      action: 'decline',
      actorRole: 'co_participant',
    }).nextStatus,
    'declined'
  );
  assert.equal(
    evaluateShareTransition({
      currentStatus: 'active',
      requiresDualConsent: true,
      ownerConsent: 'approved',
      secondPartyConsent: 'approved',
      action: 'revoke',
      actorRole: 'owner',
    }).nextStatus,
    'revoked'
  );
  assert.equal(
    evaluateShareTransition({
      currentStatus: 'revoked',
      requiresDualConsent: true,
      ownerConsent: 'approved',
      secondPartyConsent: 'approved',
      action: 'approve',
      actorRole: 'co_participant',
    }).allowed,
    false
  );

  // Deletion transitions
  assert.equal(evaluateDeletionTransition('active', 'deleting'), true);
  assert.equal(evaluateDeletionTransition('deleting', 'cleanup_pending'), true);
  assert.equal(evaluateDeletionTransition('cleanup_pending', 'deleted'), true);
  assert.equal(evaluateDeletionTransition('deleted', 'active'), false);
});

test('Multipart parser extracts fields and files and enforces byte limits', () => {
  const boundary = '----DuetBoundary777';
  const png = makeValidPngBuffer(32, 32);
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="metadata"\r\n\r\n{"title":"Hi"}\r\n`),
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="primary"; filename="pic.png"\r\nContent-Type: image/png\r\n\r\n`),
    png,
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);

  const parsed = parseMultipartBuffer(body, `multipart/form-data; boundary=${boundary}`, 4);
  assert.equal(parsed.fields.metadata, '{"title":"Hi"}');
  assert.equal(parsed.files.length, 1);
  assert.equal(parsed.files[0].fieldName, 'primary');
  assert.deepEqual(parsed.files[0].buffer, png);
});

test('SupabaseMediaStorageAdapter: private bucket check, upload verification, transient retry, signed URL & delete', async () => {
  const fake = createFakeSupabaseClient({
    bucketExists: true,
    bucketPublic: false,
    failUploadCount: 1, // First upload fails with 503, retry succeeds
    uploadFailureCode: 503,
  });

  const adapter = new SupabaseMediaStorageAdapter({
    supabaseUrl: 'https://hxfccpadsbunynignbwn.supabase.co',
    serviceRoleKey: 'test-service-role-key',
    bucketName: 'duet-booth',
    maxRetries: 2,
    retryDelayMs: 1,
    storageClient: fake.client,
  });

  // 1. Verify private bucket succeeds
  const privacy = await adapter.verifyBucketPrivacy();
  assert.equal(privacy.bucketExists, true);
  assert.equal(privacy.isPrivate, true);
  assert.equal(adapter.healthStatus().configured, true);
  assert.equal(adapter.healthStatus().bucketPrivacyVerified, true);

  // 2. Upload with transient 503 retry + post-upload verification
  const png = makeValidPngBuffer(100, 100);
  const key = generatePrivateStorageKey({
    ownerUserId: '11111111-1111-4111-8111-111111111111',
    mediaCategory: 'photobooth_composition',
    mimeType: 'image/png',
  });
  const stored = await adapter.putPrivateObject({
    storageKey: key,
    buffer: png,
    mimeType: 'image/png',
    sha256: 'a'.repeat(64),
    ownerUserId: '11111111-1111-4111-8111-111111111111',
    mediaCategory: 'photobooth_composition',
  });
  assert.equal(stored.provider, 'supabase');
  assert.equal(stored.byteSize, png.length);
  assert.equal(fake.calls.filter((c) => c.startsWith('upload:')).length, 2);

  // 3. Download returns exact bytes
  const downloaded = await adapter.getPrivateObject(key);
  assert.deepEqual(downloaded.buffer, png);

  // 4. Short-lived signed URL generation (clamps TTL & supports download filename)
  const signed = await adapter.generateShortLivedReadUrl(key, 3600, {
    downloadFilename: 'duetbooth strip!.png',
  });
  assert.ok(signed);
  assert.equal(signed.mode, 'supabase_signed_url');
  assert.equal(signed.ttlSeconds, MAX_SIGNED_URL_TTL_SECONDS);
  assert.ok(signed.url.includes('duet-booth'));
  assert.ok(signed.url.includes('download=duetbooth_strip_.png'));

  // 5. Delete removes object and second delete reports alreadyMissing
  const del1 = await adapter.deletePrivateObject(key);
  assert.equal(del1.deleted, true);
  assert.equal(del1.alreadyMissing, false);

  const del2 = await adapter.deletePrivateObject(key);
  assert.equal(del2.deleted, true);
  assert.equal(del2.alreadyMissing, true);

  await assert.rejects(() => adapter.getPrivateObject(key), StorageObjectNotFoundError);

  // 6. Rejects unsafe path traversal keys
  await assert.rejects(() => adapter.getPrivateObject('../escape.png'), StoragePathViolationError);
});

test('SupabaseMediaStorageAdapter fails closed on PUBLIC bucket, missing bucket, non-retryable 400, and size mismatch', async () => {
  const key = generatePrivateStorageKey({
    ownerUserId: '11111111-1111-4111-8111-111111111111',
    mediaCategory: 'photobooth_composition',
    mimeType: 'image/png',
  });
  const png = makeValidPngBuffer(40, 40);

  // PUBLIC bucket must fail closed with Dashboard remediation
  const pubFake = createFakeSupabaseClient({ bucketExists: true, bucketPublic: true });
  const pubAdapter = new SupabaseMediaStorageAdapter({
    supabaseUrl: 'https://hxfccpadsbunynignbwn.supabase.co',
    serviceRoleKey: 'test-key',
    bucketName: 'duet-booth',
    retryDelayMs: 0,
    storageClient: pubFake.client,
  });
  const pubCheck = await pubAdapter.verifyBucketPrivacy();
  assert.equal(pubCheck.isPrivate, false);
  assert.ok(pubCheck.remediation?.includes('Public bucket'));
  assert.equal(pubAdapter.healthStatus().configured, false);
  await assert.rejects(
    () =>
      pubAdapter.putPrivateObject({
        storageKey: key,
        buffer: png,
        mimeType: 'image/png',
        sha256: 'b'.repeat(64),
        ownerUserId: '11111111-1111-4111-8111-111111111111',
        mediaCategory: 'photobooth_composition',
      }),
    StorageOperationError
  );

  // Missing bucket fails closed
  const missingFake = createFakeSupabaseClient({ bucketExists: false });
  const missingAdapter = new SupabaseMediaStorageAdapter({
    supabaseUrl: 'https://hxfccpadsbunynignbwn.supabase.co',
    serviceRoleKey: 'test-key',
    bucketName: 'duet-booth',
    retryDelayMs: 0,
    storageClient: missingFake.client,
  });
  const missCheck = await missingAdapter.verifyBucketPrivacy();
  assert.equal(missCheck.bucketExists, false);

  // Non-retryable 400 error does NOT retry
  const badReqFake = createFakeSupabaseClient({
    bucketExists: true,
    bucketPublic: false,
    failUploadCount: 3,
    uploadFailureCode: 400,
  });
  const badReqAdapter = new SupabaseMediaStorageAdapter({
    supabaseUrl: 'https://hxfccpadsbunynignbwn.supabase.co',
    serviceRoleKey: 'test-key',
    bucketName: 'duet-booth',
    maxRetries: 2,
    retryDelayMs: 0,
    storageClient: badReqFake.client,
  });
  await assert.rejects(
    () =>
      badReqAdapter.putPrivateObject({
        storageKey: key,
        buffer: png,
        mimeType: 'image/png',
        sha256: 'c'.repeat(64),
        ownerUserId: '11111111-1111-4111-8111-111111111111',
        mediaCategory: 'photobooth_composition',
      }),
    StorageOperationError
  );
  assert.equal(badReqFake.calls.filter((c) => c.startsWith('upload:')).length, 1);

  // Size mismatch rolls back uploaded object automatically + list fallback works without .info()
  const corruptFake = createFakeSupabaseClient({
    bucketExists: true,
    bucketPublic: false,
    omitInfoMethod: true,
    corruptUploadedSize: true,
  });
  const corruptAdapter = new SupabaseMediaStorageAdapter({
    supabaseUrl: 'https://hxfccpadsbunynignbwn.supabase.co',
    serviceRoleKey: 'test-key',
    bucketName: 'duet-booth',
    retryDelayMs: 0,
    storageClient: corruptFake.client,
  });
  await assert.rejects(
    () =>
      corruptAdapter.putPrivateObject({
        storageKey: key,
        buffer: png,
        mimeType: 'image/png',
        sha256: 'd'.repeat(64),
        ownerUserId: '11111111-1111-4111-8111-111111111111',
        mediaCategory: 'photobooth_composition',
      }),
    StorageOperationError
  );
  assert.equal(corruptFake.store.size, 0);
});

test('validateStorageStartupConfig & createMediaStorageAdapter enforce fail-closed cloud rules and dev fallback', async () => {
  // Supabase fully configured
  const supaCfg = validateStorageStartupConfig({
    NODE_ENV: 'production',
    MEDIA_STORAGE_PROVIDER: 'supabase',
    SUPABASE_URL: 'https://hxfccpadsbunynignbwn.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'secret-placeholder',
    SUPABASE_STORAGE_BUCKET: 'duet-booth',
    MEDIA_SIGNED_URL_TTL_SEC: '600',
  });
  assert.equal(supaCfg.provider, 'supabase');
  assert.equal(supaCfg.signedUrlTtlSeconds, 600);
  assert.equal(supaCfg.missingConfiguration.length, 0);

  // Explicit supabase missing key -> fail-closed UnconfiguredMediaStorageAdapter
  const missingKeyAdapter = createMediaStorageAdapter({
    NODE_ENV: 'development',
    MEDIA_STORAGE_PROVIDER: 'supabase',
    SUPABASE_URL: 'https://hxfccpadsbunynignbwn.supabase.co',
    SUPABASE_STORAGE_BUCKET: 'duet-booth',
  });
  assert.ok(missingKeyAdapter instanceof UnconfiguredMediaStorageAdapter);
  assert.equal(missingKeyAdapter.healthStatus().configured, false);

  // Production without credentials -> fail-closed
  const prodMissing = createMediaStorageAdapter({ NODE_ENV: 'production' });
  assert.ok(prodMissing instanceof UnconfiguredMediaStorageAdapter);

  // Non-HTTPS URL rejected
  const badUrlCfg = validateStorageStartupConfig({
    MEDIA_STORAGE_PROVIDER: 'supabase',
    SUPABASE_URL: 'http://insecure.supabase.co',
    SUPABASE_SERVICE_ROLE_KEY: 'key',
    SUPABASE_STORAGE_BUCKET: 'duet-booth',
  });
  assert.equal(badUrlCfg.provider, 'unconfigured');
  assert.ok(badUrlCfg.validationErrors.length > 0);

  // Local private disk adapter works cleanly in non-prod dev and blocks path traversal
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'duetbooth-local-test-'));
  try {
    const localAdapter = new LocalPrivateDiskStorageAdapter(tmpDir);
    const key = generatePrivateStorageKey({
      ownerUserId: '22222222-2222-4222-8222-222222222222',
      mediaCategory: 'photobooth_composition',
      mimeType: 'image/png',
    });
    const png = makeValidPngBuffer(48, 48);
    await localAdapter.putPrivateObject({
      storageKey: key,
      buffer: png,
      mimeType: 'image/png',
      sha256: 'e'.repeat(64),
      ownerUserId: '22222222-2222-4222-8222-222222222222',
      mediaCategory: 'photobooth_composition',
    });
    const got = await localAdapter.getPrivateObject(key);
    assert.deepEqual(got.buffer, png);
    const deleted = await localAdapter.deletePrivateObject(key);
    assert.equal(deleted.deleted, true);
    await assert.rejects(() => localAdapter.getPrivateObject('../outside.png'), StoragePathViolationError);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
