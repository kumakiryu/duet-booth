import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { eq, inArray, or } from 'drizzle-orm';
import { mountApiRoutes } from './app.ts';
import { db } from '../db/index.ts';
import { blocks, connectionRequests, connections, reports, users } from '../db/schema.ts';
import type { VerifiedTokenClaims } from './middleware/auth.ts';

const TEST_TOKENS = new Map<string, VerifiedTokenClaims>();
const DELETED_AUTH_UIDS: string[] = [];

async function startTestServer() {
  const app = express();
  mountApiRoutes(app, {
    verifyToken: async (token: string) => {
      const identity = TEST_TOKENS.get(token);
      if (!identity) {
        throw new Error('Invalid or expired test token');
      }
      return identity;
    },
    deleteAuthIdentity: async (uid: string) => {
      DELETED_AUTH_UIDS.push(uid);
    },
  });

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return { server, baseUrl };
}

async function apiJson<T = Record<string, unknown>>(
  baseUrl: string,
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {}
): Promise<{ status: number; data: T }> {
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
  return { status: res.status, data };
}

test('Phase 3 Social Discovery, Connections, Privacy, Blocking & Cascade Suite (Cloud SQL)', async () => {
  const suffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const tag = suffix.slice(-7);

  const specs = {
    alice: { token: `p3_alice_${suffix}`, uid: `p3_uid_alice_${suffix}`, handle: `al_${tag}` },
    bob: { token: `p3_bob_${suffix}`, uid: `p3_uid_bob_${suffix}`, handle: `bo_${tag}` },
    cara: { token: `p3_cara_${suffix}`, uid: `p3_uid_cara_${suffix}`, handle: `ca_${tag}` },
    dan: { token: `p3_dan_${suffix}`, uid: `p3_uid_dan_${suffix}`, handle: `da_${tag}` },
    eva: { token: `p3_eva_${suffix}`, uid: `p3_uid_eva_${suffix}`, handle: `ev_${tag}` },
    minor: { token: `p3_minor_${suffix}`, uid: `p3_uid_minor_${suffix}`, handle: `mi_${tag}` },
    unboarded: { token: `p3_unb_${suffix}`, uid: `p3_uid_unb_${suffix}`, handle: `un_${tag}` },
  };

  for (const s of Object.values(specs)) {
    TEST_TOKENS.set(s.token, { uid: s.uid, email: `${s.handle}@example.com` });
  }

  const { server, baseUrl } = await startTestServer();

  try {
    // Load live seeded interest catalog
    const catalogRes = await apiJson<{
      interests: Array<{ id: string; slug: string; category: string }>;
    }>(baseUrl, '/api/interests');
    assert.equal(catalogRes.status, 200);
    assert.ok(catalogRes.data.interests.length >= 24);

    const allInterests = catalogRes.data.interests;
    const photoInterests = allInterests.filter((i) => i.category === 'Photography & Film').slice(0, 3);
    const musicInterests = allInterests.filter((i) => i.category === 'Music').slice(0, 3);
    const gamingInterests = allInterests.filter((i) => i.category === 'Gaming').slice(0, 3);
    assert.ok(photoInterests.length >= 2 && musicInterests.length >= 2 && gamingInterests.length >= 2);

    // ------------------------------------------------------------------
    // 1. Unauthorized & Underage / Unboarded API Access Rejection
    // ------------------------------------------------------------------
    for (const [method, path] of [
      ['GET', '/api/discover'],
      ['GET', '/api/connection-requests'],
      ['POST', '/api/connection-requests'],
      ['GET', '/api/connections'],
      ['POST', '/api/blocks'],
      ['POST', '/api/reports'],
    ] as const) {
      const res = await apiJson(baseUrl, path, { method, body: method === 'POST' ? {} : undefined });
      assert.equal(res.status, 401, `Expected 401 on unauthenticated ${method} ${path}`);
    }

    // Sync unboarded adult -> must get 403 ONBOARDING_REQUIRED on social routes
    await apiJson(baseUrl, '/api/auth/sync', { method: 'POST', token: specs.unboarded.token });
    const unbDiscover = await apiJson<{ code: string }>(baseUrl, '/api/discover', {
      token: specs.unboarded.token,
    });
    assert.equal(unbDiscover.status, 403);
    assert.equal(unbDiscover.data.code, 'ONBOARDING_REQUIRED');

    // Sync underage user and trigger underage block -> must get 403 UNDERAGE_BLOCKED
    await apiJson(baseUrl, '/api/auth/sync', { method: 'POST', token: specs.minor.token });
    const nowYear = new Date().getUTCFullYear();
    const minorAttempt = await apiJson<{ code: string }>(baseUrl, '/api/onboarding', {
      method: 'POST',
      token: specs.minor.token,
      body: {
        dateOfBirth: `${nowYear - 16}-04-10`,
        username: specs.minor.handle,
        displayName: 'Minor Blocked',
        interestIds: photoInterests.slice(0, 3).map((i) => i.id),
      },
    });
    assert.equal(minorAttempt.status, 403);
    assert.equal(minorAttempt.data.code, 'UNDERAGE_BLOCKED');

    const minorDiscover = await apiJson<{ code: string }>(baseUrl, '/api/discover', {
      token: specs.minor.token,
    });
    assert.equal(minorDiscover.status, 403);
    assert.equal(minorDiscover.data.code, 'UNDERAGE_BLOCKED');

    const minorReqAttempt = await apiJson<{ code: string }>(baseUrl, '/api/connection-requests', {
      method: 'POST',
      token: specs.minor.token,
      body: { targetUsername: specs.alice.handle, note: 'hi' },
    });
    assert.equal(minorReqAttempt.status, 403);
    assert.equal(minorReqAttempt.data.code, 'UNDERAGE_BLOCKED');

    // ------------------------------------------------------------------
    // Onboard 5 adult accounts with varied interests & visibility settings
    // ------------------------------------------------------------------
    async function onboardAdult(
      spec: { token: string; handle: string },
      opts: {
        displayName: string;
        bio: string;
        interestIds: string[];
        boothModes: string[];
        intent: string;
        visibility: 'eligible_discovery' | 'connections_only' | 'hidden';
        showOnlineStatus: 'everyone_eligible' | 'connections_only' | 'nobody';
      }
    ): Promise<string> {
      const res = await apiJson<{ account: { id: string } }>(baseUrl, '/api/onboarding', {
        method: 'POST',
        token: spec.token,
        body: {
          dateOfBirth: '1996-05-12',
          username: spec.handle,
          displayName: opts.displayName,
          bio: opts.bio,
          preferredBoothModes: opts.boothModes,
          connectionIntent: opts.intent,
          interestIds: opts.interestIds,
          privacy: {
            profileVisibility: opts.visibility,
            showOnlineStatus: opts.showOnlineStatus,
            allowSessionInvitesFrom: 'connections_only',
          },
        },
      });
      assert.equal(res.status, 201, `Onboarding failed for ${spec.handle}: ${JSON.stringify(res.data)}`);
      return res.data.account.id;
    }

    // Alice: Photography + 1 Music, classic_two_panel + four_frame_strip, photo_buddies
    const aliceId = await onboardAdult(specs.alice, {
      displayName: 'Alice Lens',
      bio: 'Film photography & golden hour duets',
      interestIds: [photoInterests[0].id, photoInterests[1].id, musicInterests[0].id],
      boothModes: ['classic_two_panel', 'four_frame_strip'],
      intent: 'photo_buddies',
      visibility: 'eligible_discovery',
      showOnlineStatus: 'everyone_eligible',
    });

    // Bob: High overlap with Alice (same 3 interests, same booth modes, same intent)
    const bobId = await onboardAdult(specs.bob, {
      displayName: 'Bob Shutter',
      bio: 'Analog grain and spontaneous photo strips',
      interestIds: [photoInterests[0].id, photoInterests[1].id, musicInterests[0].id],
      boothModes: ['classic_two_panel', 'four_frame_strip'],
      intent: 'photo_buddies',
      visibility: 'eligible_discovery',
      showOnlineStatus: 'connections_only',
    });

    // Cara: Moderate overlap (1 shared music interest, different intent)
    const caraId = await onboardAdult(specs.cara, {
      displayName: 'Cara Synth',
      bio: 'Indie vinyl listener & late night gamer',
      interestIds: [musicInterests[0].id, gamingInterests[0].id, gamingInterests[1].id],
      boothModes: ['polaroid'],
      intent: 'make_friends',
      visibility: 'eligible_discovery',
      showOnlineStatus: 'nobody',
    });

    // Dan: Hidden profile (must never appear in discovery or profile lookup)
    await onboardAdult(specs.dan, {
      displayName: 'Dan Hidden',
      bio: 'Stealth mode',
      interestIds: [photoInterests[0].id, photoInterests[1].id, musicInterests[0].id],
      boothModes: ['classic_two_panel'],
      intent: 'photo_buddies',
      visibility: 'hidden',
      showOnlineStatus: 'nobody',
    });

    // Eva: connections_only profile (excluded from discovery & cold requests)
    const evaId = await onboardAdult(specs.eva, {
      displayName: 'Eva Private',
      bio: 'Friends only studio sessions',
      interestIds: [photoInterests[0].id, photoInterests[1].id, musicInterests[0].id],
      boothModes: ['four_frame_strip'],
      intent: 'creative_hangout',
      visibility: 'connections_only',
      showOnlineStatus: 'connections_only',
    });

    // ------------------------------------------------------------------
    // 2. Discovery Visibility, Recommendations, Filtering & Cursor Pagination
    // ------------------------------------------------------------------
    const discAll = await apiJson<{
      items: Array<{
        userId: string;
        profile: { username: string; availabilityStatus: string | null };
        compatibility: { score: number; sharedInterestIds: string[] };
        sharedInterests: Array<{ id: string }>;
        relationship: string;
      }>;
      nextCursor: string | null;
      totalMatching: number;
    }>(baseUrl, '/api/discover?limit=10', { token: specs.alice.token });

    assert.equal(discAll.status, 200);
    const returnedUsernames = discAll.data.items.map((i) => i.profile.username);
    assert.ok(returnedUsernames.includes(specs.bob.handle), 'Bob should be discoverable');
    assert.ok(returnedUsernames.includes(specs.cara.handle), 'Cara should be discoverable');
    assert.equal(returnedUsernames.includes(specs.alice.handle), false, 'Self excluded');
    assert.equal(returnedUsernames.includes(specs.dan.handle), false, 'Hidden profile excluded');
    assert.equal(returnedUsernames.includes(specs.eva.handle), false, 'connections_only excluded');

    // Bob (100% overlap) must rank strictly ahead of Cara (partial overlap)
    const bobIndex = returnedUsernames.indexOf(specs.bob.handle);
    const caraIndex = returnedUsernames.indexOf(specs.cara.handle);
    assert.ok(bobIndex < caraIndex, 'Higher shared-interest match must rank first');
    assert.equal(discAll.data.items[bobIndex].compatibility.score, 100);
    assert.equal(discAll.data.items[bobIndex].compatibility.sharedInterestIds.length, 3);
    assert.equal(discAll.data.items[bobIndex].sharedInterests.length, 3);
    assert.equal(
      discAll.data.items[bobIndex].profile.availabilityStatus,
      null,
      'Bob online status (connections_only) must be null before mutual connection'
    );
    assert.equal(
      discAll.data.items[caraIndex].profile.availabilityStatus,
      null,
      'Cara online status (nobody) must be null'
    );

    // Visibility checks on /api/profiles/:username
    const danProfile = await apiJson<{ code: string }>(
      baseUrl,
      `/api/profiles/${encodeURIComponent(specs.dan.handle)}`,
      { token: specs.alice.token }
    );
    assert.equal(danProfile.status, 404);

    const evaProfileCold = await apiJson<{ code: string }>(
      baseUrl,
      `/api/profiles/${encodeURIComponent(specs.eva.handle)}`,
      { token: specs.alice.token }
    );
    assert.equal(evaProfileCold.status, 404);

    // Cold request to connections_only Eva must be rejected with 403 VISIBILITY_RESTRICTED
    const coldReqEva = await apiJson<{ code: string }>(baseUrl, '/api/connection-requests', {
      method: 'POST',
      token: specs.alice.token,
      body: { targetUsername: specs.eva.handle, note: 'Can we connect?' },
    });
    assert.equal(coldReqEva.status, 403);
    assert.equal(coldReqEva.data.code, 'VISIBILITY_RESTRICTED');

    // Search & category filter checks
    const searchCara = await apiJson<{ items: Array<{ profile: { username: string } }> }>(
      baseUrl,
      `/api/discover?q=${encodeURIComponent('vinyl')}&category=Gaming`,
      { token: specs.alice.token }
    );
    assert.equal(searchCara.status, 200);
    assert.equal(searchCara.data.items.length, 1);
    assert.equal(searchCara.data.items[0].profile.username, specs.cara.handle);

    // Deterministic cursor pagination (limit=1 -> nextCursor -> page 2, zero duplicates)
    const page1 = await apiJson<{
      items: Array<{ userId: string }>;
      nextCursor: string | null;
      totalMatching: number;
    }>(baseUrl, '/api/discover?limit=1', { token: specs.alice.token });
    assert.equal(page1.status, 200);
    assert.equal(page1.data.items.length, 1);
    assert.ok(page1.data.nextCursor, 'Expected nextCursor when more candidates exist');

    const page2 = await apiJson<{
      items: Array<{ userId: string }>;
      nextCursor: string | null;
    }>(baseUrl, `/api/discover?limit=1&cursor=${encodeURIComponent(page1.data.nextCursor!)}`, {
      token: specs.alice.token,
    });
    assert.equal(page2.status, 200);
    assert.equal(page2.data.items.length, 1);
    assert.notEqual(
      page1.data.items[0].userId,
      page2.data.items[0].userId,
      'Cursor pagination must not return duplicate items'
    );

    // ------------------------------------------------------------------
    // 3. Connection Requests: Self-reject, Duplicate-reject, Cancel, Decline, Transitions
    // ------------------------------------------------------------------
    const selfReq = await apiJson<{ code: string }>(baseUrl, '/api/connection-requests', {
      method: 'POST',
      token: specs.alice.token,
      body: { targetUsername: specs.alice.handle, note: 'self' },
    });
    assert.equal(selfReq.status, 400);
    assert.equal(selfReq.data.code, 'SELF_ACTION');

    // Alice sends request to Cara
    const reqAliceToCara = await apiJson<{
      outcome: string;
      requestId: string;
      status: string;
    }>(baseUrl, '/api/connection-requests', {
      method: 'POST',
      token: specs.alice.token,
      body: { targetUsername: specs.cara.handle, note: 'Love indie vinyl too!' },
    });
    assert.equal(reqAliceToCara.status, 201);
    assert.equal(reqAliceToCara.data.outcome, 'request_sent');
    assert.equal(reqAliceToCara.data.status, 'pending');

    // Duplicate outgoing request rejected with 409
    const dupReq = await apiJson<{ code: string }>(baseUrl, '/api/connection-requests', {
      method: 'POST',
      token: specs.alice.token,
      body: { targetUsername: specs.cara.handle, note: 'Duplicate!' },
    });
    assert.equal(dupReq.status, 409);
    assert.equal(dupReq.data.code, 'DUPLICATE_REQUEST');

    // Sender cannot accept own outgoing request (403)
    const senderAcceptOwn = await apiJson<{ code: string }>(
      baseUrl,
      `/api/connection-requests/${reqAliceToCara.data.requestId}/accept`,
      { method: 'POST', token: specs.alice.token }
    );
    assert.equal(senderAcceptOwn.status, 403);

    // Recipient cannot cancel sender's request (403)
    const recipientCancel = await apiJson<{ code: string }>(
      baseUrl,
      `/api/connection-requests/${reqAliceToCara.data.requestId}/cancel`,
      { method: 'POST', token: specs.cara.token }
    );
    assert.equal(recipientCancel.status, 403);

    // Cara sees incoming request; Alice sees outgoing request
    const caraInbox = await apiJson<{
      incoming: Array<{ id: string; note: string }>;
      counts: { incomingPending: number; outgoingPending: number };
    }>(baseUrl, '/api/connection-requests', { token: specs.cara.token });
    assert.equal(caraInbox.status, 200);
    assert.equal(caraInbox.data.counts.incomingPending, 1);
    assert.equal(caraInbox.data.incoming[0].note, 'Love indie vinyl too!');

    // Cara declines request -> cannot be accepted afterwards (409)
    const caraDecline = await apiJson<{ status: string }>(
      baseUrl,
      `/api/connection-requests/${reqAliceToCara.data.requestId}/decline`,
      { method: 'POST', token: specs.cara.token }
    );
    assert.equal(caraDecline.status, 200);
    assert.equal(caraDecline.data.status, 'declined');

    const acceptAfterDecline = await apiJson<{ code: string }>(
      baseUrl,
      `/api/connection-requests/${reqAliceToCara.data.requestId}/accept`,
      { method: 'POST', token: specs.cara.token }
    );
    assert.equal(acceptAfterDecline.status, 409);

    // Alice sends again, then cancels outgoing request
    const reqCancelTest = await apiJson<{ requestId: string }>(baseUrl, '/api/connection-requests', {
      method: 'POST',
      token: specs.alice.token,
      body: { targetUsername: specs.cara.handle, note: 'Retry to test cancel' },
    });
    assert.equal(reqCancelTest.status, 201);

    const aliceCancel = await apiJson<{ status: string }>(
      baseUrl,
      `/api/connection-requests/${reqCancelTest.data.requestId}/cancel`,
      { method: 'POST', token: specs.alice.token }
    );
    assert.equal(aliceCancel.status, 200);
    assert.equal(aliceCancel.data.status, 'canceled');

    // ------------------------------------------------------------------
    // 4. Request Expiration Cleanup Policy
    // ------------------------------------------------------------------
    const expReq = await apiJson<{ requestId: string }>(baseUrl, '/api/connection-requests', {
      method: 'POST',
      token: specs.alice.token,
      body: { targetUsername: specs.cara.handle, note: 'Will expire' },
    });
    assert.equal(expReq.status, 201);

    // Backdate expires_at into the past in PostgreSQL
    await db
      .update(connectionRequests)
      .set({ expiresAt: new Date(Date.now() - 60_000) })
      .where(eq(connectionRequests.id, expReq.data.requestId));

    // Attempting to accept expired request returns 409 REQUEST_EXPIRED
    const acceptExpired = await apiJson<{ code: string }>(
      baseUrl,
      `/api/connection-requests/${expReq.data.requestId}/accept`,
      { method: 'POST', token: specs.cara.token }
    );
    assert.equal(acceptExpired.status, 409);
    assert.equal(acceptExpired.data.code, 'REQUEST_EXPIRED');

    // Listing requests confirms 0 pending
    const caraInboxAfterExp = await apiJson<{
      counts: { incomingPending: number; outgoingPending: number };
    }>(baseUrl, '/api/connection-requests', { token: specs.cara.token });
    assert.equal(caraInboxAfterExp.data.counts.incomingPending, 0);

    // ------------------------------------------------------------------
    // 5. Mutual Connection Establishment, Favorites, Search & Online Status Visibility
    // ------------------------------------------------------------------
    const reqToBob = await apiJson<{ requestId: string }>(baseUrl, '/api/connection-requests', {
      method: 'POST',
      token: specs.alice.token,
      body: { targetUsername: specs.bob.handle, note: 'Film strip session sometime?' },
    });
    assert.equal(reqToBob.status, 201);

    const bobAccept = await apiJson<{ status: string; connectionId: string | null }>(
      baseUrl,
      `/api/connection-requests/${reqToBob.data.requestId}/accept`,
      { method: 'POST', token: specs.bob.token }
    );
    assert.equal(bobAccept.status, 200);
    assert.equal(bobAccept.data.status, 'accepted');
    assert.ok(bobAccept.data.connectionId, 'Expected established connectionId');

    // Verify canonical ordering in PostgreSQL (user_a_id < user_b_id)
    const [dbConn] = await db
      .select()
      .from(connections)
      .where(eq(connections.id, bobAccept.data.connectionId!));
    assert.ok(dbConn);
    assert.ok(dbConn.userAId < dbConn.userBId, 'Canonical ordering constraint violated');

    // Alice lists connections -> sees Bob with availabilityStatus now visible ('connections_only')
    const aliceConns = await apiJson<{
      connections: Array<{
        connectionId: string;
        isFavorite: boolean;
        profile: { username: string; availabilityStatus: string | null };
      }>;
      totalCount: number;
      favoriteCount: number;
    }>(baseUrl, '/api/connections', { token: specs.alice.token });
    assert.equal(aliceConns.status, 200);
    assert.equal(aliceConns.data.totalCount, 1);
    assert.equal(aliceConns.data.connections[0].profile.username, specs.bob.handle);
    assert.equal(
      aliceConns.data.connections[0].profile.availabilityStatus,
      'online',
      'Established mutual connection should now see connections_only availabilityStatus'
    );

    // Toggle favorite & filter by favoriteOnly + search
    const favOn = await apiJson<{ isFavorite: boolean }>(
      baseUrl,
      `/api/connections/${bobAccept.data.connectionId}/favorite`,
      { method: 'PATCH', token: specs.alice.token, body: { favorite: true } }
    );
    assert.equal(favOn.status, 200);
    assert.equal(favOn.data.isFavorite, true);

    const favFiltered = await apiJson<{
      connections: Array<{ profile: { username: string } }>;
      favoriteCount: number;
    }>(baseUrl, '/api/connections?favoriteOnly=true&q=Shutter', { token: specs.alice.token });
    assert.equal(favFiltered.status, 200);
    assert.equal(favFiltered.data.favoriteCount, 1);
    assert.equal(favFiltered.data.connections.length, 1);

    // ------------------------------------------------------------------
    // 6. Simultaneous Request Race Condition Safety (Alice <-> Cara concurrently)
    // ------------------------------------------------------------------
    const [simA, simC] = await Promise.all([
      apiJson<{ outcome: string; connectionId: string | null }>(baseUrl, '/api/connection-requests', {
        method: 'POST',
        token: specs.alice.token,
        body: { targetUsername: specs.cara.handle, note: 'Simultaneous A->C' },
      }),
      apiJson<{ outcome: string; connectionId: string | null }>(baseUrl, '/api/connection-requests', {
        method: 'POST',
        token: specs.cara.token,
        body: { targetUsername: specs.alice.handle, note: 'Simultaneous C->A' },
      }),
    ]);

    assert.ok([200, 201].includes(simA.status), `Unexpected simA status ${simA.status}`);
    assert.ok([200, 201].includes(simC.status), `Unexpected simC status ${simC.status}`);
    const outcomes = [simA.data.outcome, simC.data.outcome].sort();
    assert.deepEqual(
      outcomes,
      ['mutual_connected', 'request_sent'],
      'Simultaneous pair requests must resolve atomically into one connection'
    );

    // Verify exactly ONE connection row exists between Alice & Cara, and zero pending requests remain
    const aliceCaraPair = aliceId < caraId ? [aliceId, caraId] : [caraId, aliceId];
    const acConnRows = await db
      .select()
      .from(connections)
      .where(eq(connections.userAId, aliceCaraPair[0]));
    const matchingAc = acConnRows.filter((c) => c.userBId === aliceCaraPair[1]);
    assert.equal(matchingAc.length, 1, 'Exactly one canonical connection must exist');

    const pendingAfterSim = await apiJson<{
      counts: { incomingPending: number; outgoingPending: number };
    }>(baseUrl, '/api/connection-requests', { token: specs.alice.token });
    assert.equal(pendingAfterSim.data.counts.incomingPending, 0);
    assert.equal(pendingAfterSim.data.counts.outgoingPending, 0);

    // Cara has showOnlineStatus: 'nobody' -> even connected, Alice sees null
    const caraConnectedProfile = await apiJson<{
      profile: { availabilityStatus: string | null };
      relationship: string;
    }>(baseUrl, `/api/profiles/${encodeURIComponent(specs.cara.handle)}`, {
      token: specs.alice.token,
    });
    assert.equal(caraConnectedProfile.status, 200);
    assert.equal(caraConnectedProfile.data.relationship, 'connected');
    assert.equal(caraConnectedProfile.data.profile.availabilityStatus, null);

    // ------------------------------------------------------------------
    // 7. Connection Removal & Block Independence (Must NOT alter blocks)
    // ------------------------------------------------------------------
    // Pre-create an unrelated block (Alice blocks Eva) so we verify removeConnection never touches blocks
    const blockEva = await apiJson<{ blocked: boolean }>(baseUrl, '/api/blocks', {
      method: 'POST',
      token: specs.alice.token,
      body: { targetUsername: specs.eva.handle, reason: 'Testing block persistence' },
    });
    assert.equal(blockEva.status, 201);

    const removeCaraConn = await apiJson<{ removed: boolean }>(
      baseUrl,
      `/api/connections/${matchingAc[0].id}`,
      { method: 'DELETE', token: specs.alice.token }
    );
    assert.equal(removeCaraConn.status, 200);
    assert.equal(removeCaraConn.data.removed, true);

    // Verify Cara is removed from Alice's connections AND Alice's block of Eva is untouched (and Cara is NOT blocked)
    const aliceBlocksAfterRemove = await apiJson<{ blocks: Array<{ blockedUserId: string }> }>(
      baseUrl,
      '/api/me/blocks',
      { token: specs.alice.token }
    );
    assert.equal(aliceBlocksAfterRemove.status, 200);
    assert.deepEqual(
      aliceBlocksAfterRemove.data.blocks.map((b) => b.blockedUserId),
      [evaId],
      'Removing a connection must neither add nor remove any block entries'
    );

    // Unblock Eva for clean subsequent tests
    const unblockEva = await apiJson(baseUrl, `/api/me/blocks/${evaId}`, {
      method: 'DELETE',
      token: specs.alice.token,
    });
    assert.equal(unblockEva.status, 200);

    // ------------------------------------------------------------------
    // 8. Bidirectional Blocking & Safety Reports (Severing Connection & Pending Requests)
    // ------------------------------------------------------------------
    // Alice & Bob are currently connected; Bob also sends pending request to Cara
    const bobToCara = await apiJson<{ requestId: string }>(baseUrl, '/api/connection-requests', {
      method: 'POST',
      token: specs.bob.token,
      body: { targetUsername: specs.cara.handle, note: 'Pending before block' },
    });
    assert.equal(bobToCara.status, 201);

    // Alice blocks Bob -> must immediately sever Alice-Bob connection
    const aliceBlocksBob = await apiJson<{ blocked: boolean; blockedUserId: string }>(
      baseUrl,
      '/api/blocks',
      {
        method: 'POST',
        token: specs.alice.token,
        body: { targetUsername: specs.bob.handle, reason: 'Unwanted contact' },
      }
    );
    assert.equal(aliceBlocksBob.status, 201);
    assert.equal(aliceBlocksBob.data.blocked, true);

    // Connection immediately gone for both users
    const aliceConnsAfterBlock = await apiJson<{ totalCount: number }>(baseUrl, '/api/connections', {
      token: specs.alice.token,
    });
    assert.equal(aliceConnsAfterBlock.data.totalCount, 0);

    const bobConnsAfterBlock = await apiJson<{ totalCount: number }>(baseUrl, '/api/connections', {
      token: specs.bob.token,
    });
    assert.equal(bobConnsAfterBlock.data.totalCount, 0);

    // Bidirectional hiding in discovery & profile detail
    const bobDiscover = await apiJson<{ items: Array<{ profile: { username: string } }> }>(
      baseUrl,
      '/api/discover',
      { token: specs.bob.token }
    );
    assert.equal(
      bobDiscover.data.items.some((i) => i.profile.username === specs.alice.handle),
      false,
      'Blocker must be hidden from blocked user in discovery'
    );

    const bobProfileLookupAlice = await apiJson<{ code: string }>(
      baseUrl,
      `/api/profiles/${encodeURIComponent(specs.alice.handle)}`,
      { token: specs.bob.token }
    );
    assert.equal(bobProfileLookupAlice.status, 404);

    // Blocked user cannot send new connection request to blocker (403 INTERACTION_BLOCKED)
    const blockedReqAttempt = await apiJson<{ code: string }>(baseUrl, '/api/connection-requests', {
      method: 'POST',
      token: specs.bob.token,
      body: { targetUsername: specs.alice.handle, note: 'Should be blocked' },
    });
    assert.equal(blockedReqAttempt.status, 403);
    assert.equal(blockedReqAttempt.data.code, 'INTERACTION_BLOCKED');

    // Cara submits safety report against Bob with alsoBlock=true -> persists report AND cancels Bob's pending request
    const caraReport = await apiJson<{ reportId: string; status: string; blocked: boolean }>(
      baseUrl,
      '/api/reports',
      {
        method: 'POST',
        token: specs.cara.token,
        body: {
          targetUsername: specs.bob.handle,
          category: 'harassment',
          details: 'Repeated unsolicited messages.',
          alsoBlock: true,
        },
      }
    );
    assert.equal(caraReport.status, 201);
    assert.equal(caraReport.data.status, 'open');
    assert.equal(caraReport.data.blocked, true);

    const [savedReport] = await db
      .select()
      .from(reports)
      .where(eq(reports.id, caraReport.data.reportId));
    assert.ok(savedReport);
    assert.equal(savedReport.category, 'harassment');

    // Verify Bob's pending request to Cara was canceled atomically by alsoBlock
    const [bobReqRow] = await db
      .select()
      .from(connectionRequests)
      .where(eq(connectionRequests.id, bobToCara.data.requestId));
    assert.equal(bobReqRow.status, 'canceled');

    // ------------------------------------------------------------------
    // 9. Account Deletion Cascade Cleanup Across All Phase 3 Tables
    // ------------------------------------------------------------------
    // Re-connect Alice & Cara so Alice has a live connection, a block (Bob), and request history
    const rAC = await apiJson<{ requestId: string }>(baseUrl, '/api/connection-requests', {
      method: 'POST',
      token: specs.alice.token,
      body: { targetUsername: specs.cara.handle, note: 'For cascade check' },
    });
    assert.equal(rAC.status, 201);
    const aAC = await apiJson(baseUrl, `/api/connection-requests/${rAC.data.requestId}/accept`, {
      method: 'POST',
      token: specs.cara.token,
    });
    assert.equal(aAC.status, 200);

    // Delete Bob (who has blocks referencing him, reports referencing him, and connection requests)
    const delBob = await apiJson<{ deleted: boolean }>(baseUrl, '/api/me', {
      method: 'DELETE',
      token: specs.bob.token,
      body: { confirmation: `DELETE @${specs.bob.handle}` },
    });
    assert.equal(delBob.status, 200);
    assert.equal(delBob.data.deleted, true);

    // Delete Alice (who has an active connection with Cara and request history)
    const delAlice = await apiJson<{ deleted: boolean }>(baseUrl, '/api/me', {
      method: 'DELETE',
      token: specs.alice.token,
      body: { confirmation: `DELETE @${specs.alice.handle}` },
    });
    assert.equal(delAlice.status, 200);
    assert.equal(delAlice.data.deleted, true);

    // Verify zero orphaned rows remain in connections, connection_requests, blocks, or reports for Alice or Bob
    const deletedIds = [aliceId, bobId];
    const orphanConns = await db
      .select()
      .from(connections)
      .where(or(inArray(connections.userAId, deletedIds), inArray(connections.userBId, deletedIds)));
    assert.equal(orphanConns.length, 0, 'Connections must cascade delete with user');

    const orphanReqs = await db
      .select()
      .from(connectionRequests)
      .where(
        or(
          inArray(connectionRequests.senderId, deletedIds),
          inArray(connectionRequests.recipientId, deletedIds)
        )
      );
    assert.equal(orphanReqs.length, 0, 'Connection requests must cascade delete with user');

    const orphanBlocks = await db
      .select()
      .from(blocks)
      .where(or(inArray(blocks.blockerId, deletedIds), inArray(blocks.blockedId, deletedIds)));
    assert.equal(orphanBlocks.length, 0, 'Blocks must cascade delete with user');

    const orphanReports = await db
      .select()
      .from(reports)
      .where(
        or(inArray(reports.reporterId, deletedIds), inArray(reports.reportedUserId, deletedIds))
      );
    assert.equal(orphanReports.length, 0, 'Reports must cascade delete with user');
  } finally {
    for (const s of Object.values(specs)) {
      await db.delete(users).where(eq(users.authUid, s.uid));
      TEST_TOKENS.delete(s.token);
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
