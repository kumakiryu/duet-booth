import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { eq, inArray, or } from 'drizzle-orm';
import { mountApiRoutes } from './app.ts';
import { LocalPrivateDiskStorageAdapter } from './storage/local-private-adapter.ts';
import { db } from '../db/index.ts';
import {
  blocks,
  connectionRequests,
  connections,
  photoAssets,
  photoConsents,
  photoShares,
  photos,
  profileCustomizations,
  profileDecorations,
  profileFeaturedItems,
  profileWidgets,
  users,
} from '../db/schema.ts';
import type { VerifiedTokenClaims } from './middleware/auth.ts';

const TEST_TOKENS = new Map<string, VerifiedTokenClaims>();

// Generate a real minimal valid PNG with arbitrary width/height (passes magic bytes & IHDR checks)
function makeValidPngBuffer(width: number, height: number): Buffer {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf: Buffer) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i += 1) {
      c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  };
  const makeChunk = (type: string, data: Buffer) => {
    const typeBuf = Buffer.from(type, 'ascii');
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32BE(data.length, 0);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
  };

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // Minimal 1-byte filter + RGB scanline per row compressed with deflate
  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height, 0);
  const idat = zlib.deflateSync(raw);

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

const SMALL_PNG_BUFFER = makeValidPngBuffer(16, 16);
const BANNER_PNG_BUFFER = makeValidPngBuffer(400, 160);

async function startTestServer() {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'duetbooth-p12-test-'));
  const storage = new LocalPrivateDiskStorageAdapter(tmpDir);
  const app = express();

  const verifyToken = async (token: string) => {
    const claims = TEST_TOKENS.get(token);
    if (!claims) throw new Error('Invalid test token');
    return claims;
  };

  mountApiRoutes(app, {
    verifyToken,
    deleteAuthIdentity: async () => {},
    mediaStorage: storage,
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    baseUrl,
    storage,
    cleanup: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    },
  };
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

async function createOnboardedUser(
  baseUrl: string,
  suffix: string,
  options?: { underage?: boolean; profileVisibility?: string }
) {
  const token = `tok-p12-${suffix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const uid = `uid-p12-${suffix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const email = `p12.${suffix}.${Math.random().toString(36).slice(2, 7)}@example.test`;
  const username = `p12_${suffix}_${Math.random().toString(36).slice(2, 6)}`;

  TEST_TOKENS.set(token, { uid, email, emailVerified: true });

  const syncRes = await apiJson<{ account: { id: string } }>(baseUrl, '/api/auth/sync', {
    method: 'POST',
    token,
    body: {},
  });
  assert.equal(syncRes.status, 200);
  const userId = syncRes.data.account.id;

  const catalogRes = await apiJson<{ interests: Array<{ id: string }> }>(
    baseUrl,
    '/api/interests',
    { token }
  );
  const interestIds = catalogRes.data.interests.slice(0, 3).map((i) => i.id);

  const dob = options?.underage ? '2015-05-10' : '1997-06-15';
  const onboardRes = await apiJson(baseUrl, '/api/onboarding', {
    method: 'POST',
    token,
    body: {
      dateOfBirth: dob,
      username,
      displayName: `Studio ${suffix}`,
      bio: `Creative photobooth bio for ${suffix}`,
      interestIds,
      preferredBoothModes: ['classic_two_panel'],
      connectionIntent: 'creative_hangout',
      profileVisibility: options?.profileVisibility ?? 'eligible_discovery',
    },
  });

  if (options?.underage) {
    assert.equal(onboardRes.status, 403);
  } else {
    assert.equal(onboardRes.status, 201);
  }

  return { token, uid, userId, username, email };
}

async function uploadPhoto(
  baseUrl: string,
  token: string,
  meta: Record<string, unknown> = {}
) {
  const form = new FormData();
  form.append('primary', new Blob([new Uint8Array(SMALL_PNG_BUFFER)], { type: 'image/png' }), 'strip.png');
  form.append(
    'metadata',
    JSON.stringify({
      title: 'Studio Strip',
      caption: 'Phase 12 test',
      collectionName: 'Unsorted',
      layoutId: 'four_photo_grid',
      captureMode: 'solo',
      mediaCategory: 'photobooth_composition',
      confirmSaveConsent: true,
      ...meta,
    })
  );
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

async function cleanupTestUsers(userIds: string[]) {
  if (userIds.length === 0) return;
  await db.delete(profileDecorations).where(inArray(profileDecorations.userId, userIds));
  await db.delete(profileFeaturedItems).where(inArray(profileFeaturedItems.userId, userIds));
  await db.delete(profileWidgets).where(inArray(profileWidgets.userId, userIds));
  await db.delete(profileCustomizations).where(inArray(profileCustomizations.userId, userIds));
  await db.delete(photoConsents).where(inArray(photoConsents.actorUserId, userIds));
  await db
    .delete(photoShares)
    .where(or(inArray(photoShares.ownerUserId, userIds), inArray(photoShares.recipientUserId, userIds)));
  await db.delete(photos).where(inArray(photos.ownerUserId, userIds));
  await db.delete(photoAssets).where(inArray(photoAssets.ownerUserId, userIds));
  await db
    .delete(blocks)
    .where(or(inArray(blocks.blockerId, userIds), inArray(blocks.blockedId, userIds)));
  await db
    .delete(connectionRequests)
    .where(
      or(
        inArray(connectionRequests.senderId, userIds),
        inArray(connectionRequests.recipientId, userIds)
      )
    );
  await db
    .delete(connections)
    .where(or(inArray(connections.userAId, userIds), inArray(connections.userBId, userIds)));
  await db.delete(users).where(inArray(users.id, userIds));
}

test('Phase 12 Profile Customization 2.0 end-to-end integration & security suite', async () => {
  const srv = await startTestServer();
  const createdUserIds: string[] = [];

  try {
    const alice = await createOnboardedUser(srv.baseUrl, 'alice');
    const bob = await createOnboardedUser(srv.baseUrl, 'bob');
    const carol = await createOnboardedUser(srv.baseUrl, 'carol');
    const underage = await createOnboardedUser(srv.baseUrl, 'minor', { underage: true });
    createdUserIds.push(alice.userId, bob.userId, carol.userId, underage.userId);

    // 1. Unauthenticated and underage access denied
    const unauthRes = await apiJson(srv.baseUrl, '/api/me/profile-customization');
    assert.equal(unauthRes.status, 401);

    const minorRes = await apiJson(srv.baseUrl, '/api/me/profile-customization', {
      token: underage.token,
    });
    assert.equal(minorRes.status, 403);

    // 2. Default workspace load & 0 fabricated badges for brand-new user
    const initialWs = await apiJson<{
      customization: {
        themeId: string;
        layoutId: string;
        badges: Array<{ id: string; earned: boolean }>;
        stats: { stripsCount: number; connectionsCount: number };
      };
    }>(srv.baseUrl, '/api/me/profile-customization', { token: alice.token });
    assert.equal(initialWs.status, 200);
    assert.equal(initialWs.data.customization.themeId, 'warm_studio');
    assert.equal(initialWs.data.customization.layoutId, 'classic');
    assert.equal(
      initialWs.data.customization.badges.filter((b) => b.earned).length,
      0,
      'New user should not have fabricated badges'
    );

    // 3. Reject invalid theme, raw <script> markup, and external decoration URL
    const badTheme = await apiJson(srv.baseUrl, '/api/me/profile-customization', {
      method: 'PUT',
      token: alice.token,
      body: { themeId: 'arbitrary_css_inject' },
    });
    assert.equal(badTheme.status, 400);

    const xssWidget = await apiJson(srv.baseUrl, '/api/me/profile-customization', {
      method: 'PUT',
      token: alice.token,
      body: {
        themeId: 'darkroom',
        layoutId: 'editorial',
        widgets: [
          {
            widgetType: 'custom_text',
            enabled: true,
            visibility: 'everyone',
            appearance: 'default',
            config: { title: 'Note', body: '<script>window.pwn=1</script>' },
          },
        ],
      },
    });
    assert.equal(xssWidget.status, 400);

    const extDecoration = await apiJson(srv.baseUrl, '/api/me/profile-customization', {
      method: 'PUT',
      token: alice.token,
      body: {
        themeId: 'darkroom',
        layoutId: 'editorial',
        decorations: [
          { decorationId: 'film_roll', url: 'https://evil.example/a.svg', posX: 20, posY: 20 },
        ],
      },
    });
    assert.equal(extDecoration.status, 400);

    // 4. Connect Alice <-> Bob mutually (Carol stays a non-connected eligible viewer)
    const reqSend = await apiJson<{ requestId: string }>(
      srv.baseUrl,
      '/api/connection-requests',
      {
        method: 'POST',
        token: alice.token,
        body: { targetUsername: bob.username, note: 'Booth buddies' },
      }
    );
    assert.equal(reqSend.status, 201);
    const reqAccept = await apiJson(
      srv.baseUrl,
      `/api/connection-requests/${reqSend.data.requestId}/accept`,
      { method: 'POST', token: bob.token }
    );
    assert.equal(reqAccept.status, 200);

    // 5. Alice uploads a solo strip (Album: "Night Out") and Bob uploads his own photo
    const aliceSolo = await uploadPhoto(srv.baseUrl, alice.token, {
      title: 'Midnight Strip',
      collectionName: 'Night Out',
      captureMode: 'solo',
    });
    assert.equal(aliceSolo.status, 201);
    const aliceSoloId = aliceSolo.data.photo.id;
    const aliceSoloAssetId = aliceSolo.data.photo.primaryAsset.id;

    // Also insert a dual-capture photo for Alice depicting Bob (without sharing it to Carol)
    const aliceDual = await uploadPhoto(srv.baseUrl, alice.token, {
      title: 'Dual Booth With Bob',
      collectionName: 'Unsorted',
      captureMode: 'solo',
    });
    assert.equal(aliceDual.status, 201);
    const aliceDualId = aliceDual.data.photo.id;
    const aliceDualAssetId = aliceDual.data.photo.primaryAsset.id;
    await db
      .update(photos)
      .set({ captureMode: 'dual', coParticipantUserId: bob.userId })
      .where(eq(photos.id, aliceDualId));

    const bobOwnPhoto = await uploadPhoto(srv.baseUrl, bob.token, { title: 'Bob Private' });
    assert.equal(bobOwnPhoto.status, 201);

    // 6. Owner cannot feature another user's photo (IDOR check)
    const idorFeature = await apiJson(srv.baseUrl, '/api/me/profile-customization', {
      method: 'PUT',
      token: alice.token,
      body: {
        themeId: 'lavender_dream',
        layoutId: 'scrapbook',
        featuredItems: [
          { itemType: 'photo', photoId: bobOwnPhoto.data.photo.id, audience: 'eligible_discovery' },
        ],
      },
    });
    assert.equal(idorFeature.status, 403);

    // 7. Save valid customization for Alice (including attempted spoofed userId & badges ignored)
    const saveRes = await apiJson<{
      customization: {
        themeId: string;
        layoutId: string;
        introStyle: string;
        introAccent: string;
        badges: Array<{ id: string; earned: boolean }>;
        decorations: Array<{ decorationId: string }>;
      };
    }>(srv.baseUrl, '/api/me/profile-customization', {
      method: 'PUT',
      token: alice.token,
      body: {
        userId: bob.userId, // Must be ignored
        badges: [{ id: 'memory_collector', earned: true }], // Must be ignored
        themeId: 'lavender_dream',
        layoutId: 'scrapbook',
        introStyle: 'studio_card',
        introAccent: 'corner_marks',
        bannerType: 'preset',
        bannerPresetId: 'lavender_mist',
        showBadges: true,
        widgets: [
          { widgetType: 'about_me', enabled: true, visibility: 'everyone', appearance: 'elevated', config: {} },
          { widgetType: 'featured_photos', enabled: true, visibility: 'everyone', appearance: 'default', config: { maxItems: 6 } },
          { widgetType: 'featured_albums', enabled: true, visibility: 'everyone', appearance: 'default', config: { maxItems: 6 } },
          { widgetType: 'profile_stats', enabled: true, visibility: 'only_me', appearance: 'soft', config: {} },
          {
            widgetType: 'custom_text',
            enabled: true,
            visibility: 'connections_only',
            appearance: 'soft',
            config: { title: 'Friends Note', body: 'Meet me in the booth at 9!' },
          },
          { widgetType: 'achievement_badges', enabled: true, visibility: 'everyone', appearance: 'default', config: {} },
        ],
        featuredItems: [
          { itemType: 'photo', photoId: aliceSoloId, audience: 'connections_only' },
          { itemType: 'photo', photoId: aliceDualId, audience: 'eligible_discovery' },
          { itemType: 'album', albumName: 'Night Out', audience: 'connections_only' },
        ],
        decorations: [
          { decorationId: 'film_roll', placement: 'banner', posX: 18, posY: 42, scale: 110, rotation: -8, zIndex: 3 },
          { decorationId: 'spark_glint', placement: 'header', posX: 84, posY: 20, scale: 95, rotation: 5, zIndex: 4 },
        ],
      },
    });
    assert.equal(saveRes.status, 200);
    assert.equal(saveRes.data.customization.themeId, 'lavender_dream');
    assert.equal(saveRes.data.customization.layoutId, 'scrapbook');
    assert.equal(saveRes.data.customization.decorations.length, 2);

    // Server-side verifiable badges: Alice earned first_photobooth & community_member, NOT memory_collector!
    const badgeMap = new Map(saveRes.data.customization.badges.map((b) => [b.id, b.earned]));
    assert.equal(badgeMap.get('first_photobooth'), true);
    assert.equal(badgeMap.get('community_member'), true);
    assert.equal(badgeMap.get('memory_collector'), false, 'Client spoofed badge must be ignored');

    // Verify Bob's own customization was untouched by Alice's spoofed userId
    const bobCheck = await apiJson<{ customization: { themeId: string } }>(
      srv.baseUrl,
      '/api/me/profile-customization',
      { token: bob.token }
    );
    assert.equal(bobCheck.data.customization.themeId, 'warm_studio');

    // 8. Audience & widget visibility checks: Bob (connection) vs Carol (non-connection)
    const bobView = await apiJson<{
      customization: {
        widgets: Array<{ widgetType: string }>;
        featuredPhotos: Array<{ photoId: string }>;
        featuredAlbums: Array<{ albumName: string }>;
      };
    }>(srv.baseUrl, `/api/profiles/${alice.username}`, { token: bob.token });
    assert.equal(bobView.status, 200);
    const bobWidgetTypes = bobView.data.customization.widgets.map((w) => w.widgetType);
    assert.ok(!bobWidgetTypes.includes('profile_stats'), 'only_me widget hidden from Bob');
    assert.ok(bobWidgetTypes.includes('custom_text'), 'connections_only widget visible to Bob');
    assert.ok(
      bobView.data.customization.featuredPhotos.some((p) => p.photoId === aliceSoloId),
      'connections_only featured photo visible to Bob'
    );
    assert.ok(
      bobView.data.customization.featuredPhotos.some((p) => p.photoId === aliceDualId),
      'co-participant Bob can view featured dual photo'
    );
    assert.equal(bobView.data.customization.featuredAlbums.length, 1);

    // Bob can fetch featured photo binary via /api/media/:assetId
    const bobSoloMedia = await fetch(`${srv.baseUrl}/api/media/${aliceSoloAssetId}`, {
      headers: { Authorization: `Bearer ${bob.token}` },
    });
    assert.equal(bobSoloMedia.status, 200);

    // Carol (non-connection) MUST NOT see connections_only widgets, connections_only featured photo/album,
    // OR the dual-capture photo depicting Bob!
    const carolView = await apiJson<{
      customization: {
        widgets: Array<{ widgetType: string }>;
        featuredPhotos: Array<{ photoId: string }>;
        featuredAlbums: Array<{ albumName: string }>;
      };
    }>(srv.baseUrl, `/api/profiles/${alice.username}`, { token: carol.token });
    assert.equal(carolView.status, 200);
    const carolWidgetTypes = carolView.data.customization.widgets.map((w) => w.widgetType);
    assert.ok(!carolWidgetTypes.includes('profile_stats'));
    assert.ok(!carolWidgetTypes.includes('custom_text'));
    assert.equal(
      carolView.data.customization.featuredPhotos.length,
      0,
      'Carol must not see connections_only solo strip or unconsented dual strip'
    );
    assert.equal(carolView.data.customization.featuredAlbums.length, 0);

    // Direct media endpoint MUST also deny Carol for both strips
    const carolSoloMedia = await fetch(`${srv.baseUrl}/api/media/${aliceSoloAssetId}`, {
      headers: { Authorization: `Bearer ${carol.token}` },
    });
    assert.equal(carolSoloMedia.status, 403);
    const carolDualMedia = await fetch(`${srv.baseUrl}/api/media/${aliceDualAssetId}`, {
      headers: { Authorization: `Bearer ${carol.token}` },
    });
    assert.equal(carolDualMedia.status, 403);

    // 9. Private Custom Banner Upload validation & authorization
    // 9a. Spoofed MIME / non-image rejected
    const badBannerForm = new FormData();
    badBannerForm.append(
      'banner',
      new Blob([Buffer.from('not-a-png-file')], { type: 'image/png' }),
      'fake.png'
    );
    const badBannerRes = await fetch(`${srv.baseUrl}/api/me/profile-customization/banner`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${alice.token}` },
      body: badBannerForm,
    });
    assert.equal(badBannerRes.status, 400);

    // 9b. Undersized 16x16 PNG rejected
    const tinyBannerForm = new FormData();
    tinyBannerForm.append(
      'banner',
      new Blob([new Uint8Array(SMALL_PNG_BUFFER)], { type: 'image/png' }),
      'tiny.png'
    );
    const tinyBannerRes = await fetch(`${srv.baseUrl}/api/me/profile-customization/banner`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${alice.token}` },
      body: tinyBannerForm,
    });
    assert.equal(tinyBannerRes.status, 400);

    // 9c. Valid 400x160 PNG accepted & stored privately
    const goodBannerForm = new FormData();
    goodBannerForm.append(
      'banner',
      new Blob([new Uint8Array(BANNER_PNG_BUFFER)], { type: 'image/png' }),
      'banner.png'
    );
    goodBannerForm.append('crop', JSON.stringify({ positionX: 40, positionY: 60, zoom: 120 }));
    const goodBannerRes = await fetch(`${srv.baseUrl}/api/me/profile-customization/banner`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${alice.token}` },
      body: goodBannerForm,
    });
    assert.equal(goodBannerRes.status, 201);
    const bannerData = (await goodBannerRes.json()) as { bannerAssetId: string };
    assert.ok(bannerData.bannerAssetId);

    // Owner and eligible viewer (Carol) can load private banner via authenticated media proxy
    const aliceBannerFetch = await fetch(`${srv.baseUrl}/api/media/${bannerData.bannerAssetId}`, {
      headers: { Authorization: `Bearer ${alice.token}` },
    });
    assert.equal(aliceBannerFetch.status, 200);
    const carolBannerFetch = await fetch(`${srv.baseUrl}/api/media/${bannerData.bannerAssetId}`, {
      headers: { Authorization: `Bearer ${carol.token}` },
    });
    assert.equal(carolBannerFetch.status, 200);

    // Unauthenticated request to banner asset MUST fail
    const unauthBannerFetch = await fetch(`${srv.baseUrl}/api/media/${bannerData.bannerAssetId}`);
    assert.equal(unauthBannerFetch.status, 401);

    // 10. Immediate revocation on photo deletion & blocking
    const delSolo = await apiJson(srv.baseUrl, `/api/photos/${aliceSoloId}`, {
      method: 'DELETE',
      token: alice.token,
    });
    assert.equal(delSolo.status, 200);

    const bobAfterDel = await apiJson<{
      customization: {
        featuredPhotos: Array<{ photoId: string }>;
        featuredAlbums: Array<{ albumName: string }>;
      };
    }>(srv.baseUrl, `/api/profiles/${alice.username}`, { token: bob.token });
    assert.ok(!bobAfterDel.data.customization.featuredPhotos.some((p) => p.photoId === aliceSoloId));
    assert.equal(bobAfterDel.data.customization.featuredAlbums.length, 0);

    // Alice blocks Carol -> Carol immediately denied profile AND custom banner media!
    const blockCarol = await apiJson(srv.baseUrl, '/api/blocks', {
      method: 'POST',
      token: alice.token,
      body: { targetUsername: carol.username, reason: 'Privacy boundary' },
    });
    assert.equal(blockCarol.status, 201);

    const carolBlockedProfile = await apiJson(srv.baseUrl, `/api/profiles/${alice.username}`, {
      token: carol.token,
    });
    assert.equal(carolBlockedProfile.status, 404);
    const carolBlockedBanner = await fetch(`${srv.baseUrl}/api/media/${bannerData.bannerAssetId}`, {
      headers: { Authorization: `Bearer ${carol.token}` },
    });
    assert.equal(carolBlockedBanner.status, 403);

    // 11. Reset to defaults removes custom banner and restores defaults
    const resetRes = await apiJson<{
      customization: { themeId: string; layoutId: string; bannerType: string; decorations: unknown[] };
    }>(srv.baseUrl, '/api/me/profile-customization/reset', {
      method: 'POST',
      token: alice.token,
    });
    assert.equal(resetRes.status, 200);
    assert.equal(resetRes.data.customization.themeId, 'warm_studio');
    assert.equal(resetRes.data.customization.layoutId, 'classic');
    assert.equal(resetRes.data.customization.bannerType, 'none');
    assert.equal(resetRes.data.customization.decorations.length, 0);

    // Old banner asset must now return 404
    const oldBannerAfterReset = await fetch(`${srv.baseUrl}/api/media/${bannerData.bannerAssetId}`, {
      headers: { Authorization: `Bearer ${alice.token}` },
    });
    assert.equal(oldBannerAfterReset.status, 404);

    // 12. Account deletion cleans up customization tables & custom banners
    const delAccount = await apiJson<{ deleted: boolean }>(srv.baseUrl, '/api/me', {
      method: 'DELETE',
      token: alice.token,
      body: { confirmation: `DELETE @${alice.username}` },
    });
    assert.equal(delAccount.status, 200);
    assert.equal(delAccount.data.deleted, true);
    const remainingCustomRows = await db
      .select()
      .from(profileCustomizations)
      .where(eq(profileCustomizations.userId, alice.userId));
    assert.equal(remainingCustomRows.length, 0);
  } finally {
    await cleanupTestUsers(createdUserIds);
    await srv.cleanup();
  }
});
