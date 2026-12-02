import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import WebSocket from 'ws';
import { eq, inArray } from 'drizzle-orm';
import { mountApiRoutes } from './app.ts';
import { SignalingGateway } from './ws-signaling.ts';
import { closeDatabasePool, db } from '../db/index.ts';
import { studioPresets, users } from '../db/schema.ts';
import {
  addPropToStudioConfig,
  applyEnvironmentPreset,
  createDefaultVirtualStudioConfig,
} from '../lib/virtual-studio/catalog.ts';
import type { VerifiedTokenClaims } from './middleware/auth.ts';

const TEST_TOKENS = new Map<string, VerifiedTokenClaims>();

async function apiFetch(
  baseUrl: string,
  token: string | null,
  method: string,
  route: string,
  body?: unknown
) {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  return { status: res.status, json };
}

function connectWs(
  wsUrl: string,
  token: string
): Promise<{
  ws: WebSocket;
  messages: Array<Record<string, unknown>>;
  waitFor: (
    predicate: (msg: Record<string, unknown>) => boolean,
    timeoutMs?: number
  ) => Promise<Record<string, unknown>>;
}> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    const messages: Array<Record<string, unknown>> = [];
    const waiters: Array<{
      predicate: (m: Record<string, unknown>) => boolean;
      resolve: (m: Record<string, unknown>) => void;
    }> = [];

    ws.on('message', (data) => {
      try {
        const parsed = JSON.parse(data.toString('utf8')) as Record<string, unknown>;
        messages.push(parsed);
        for (let i = waiters.length - 1; i >= 0; i -= 1) {
          if (waiters[i].predicate(parsed)) {
            const w = waiters.splice(i, 1)[0];
            w.resolve(parsed);
          }
        }
      } catch {
        // ignore
      }
    });

    const waitFor = (
      predicate: (msg: Record<string, unknown>) => boolean,
      timeoutMs = 5000
    ): Promise<Record<string, unknown>> => {
      const existing = messages.find(predicate);
      if (existing) return Promise.resolve(existing);
      return new Promise((res, rej) => {
        const timer = setTimeout(() => {
          rej(new Error(`Timed out waiting for WS message. Received: ${JSON.stringify(messages)}`));
        }, timeoutMs);
        waiters.push({
          predicate,
          resolve: (m) => {
            clearTimeout(timer);
            res(m);
          },
        });
      });
    };

    ws.on('open', async () => {
      ws.send(JSON.stringify({ type: 'auth', token }));
      try {
        await waitFor((m) => m.type === 'auth:ok');
        resolve({ ws, messages, waitFor });
      } catch (err) {
        reject(err);
      }
    });

    ws.on('error', reject);
  });
}

test('Phase 13 Virtual Photo Studio — presets CRUD, security isolation, and dual-session WS/REST sync', async () => {
  const runId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const app = express();
  const server = http.createServer(app);
  const verifyToken = async (token: string) => {
    const claims = TEST_TOKENS.get(token);
    if (!claims) throw new Error('Invalid test token');
    return claims;
  };

  const signaling = new SignalingGateway({
    verifyToken,
    allowMissingOrigin: true,
    heartbeatIntervalMs: 60_000,
    expirationSweepMs: 60_000,
  });
  signaling.attach(server);

  mountApiRoutes(app, {
    verifyToken,
    deleteAuthIdentity: async () => {},
    signaling,
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}/api`;
  const wsUrl = `ws://127.0.0.1:${port}/ws`;

  const createdAuthUids: string[] = [];
  const openSockets: WebSocket[] = [];

  async function createOnboardedUser(label: string) {
    const token = `tok_${label}_${runId}`;
    const uid = `uid_${label}_${runId}`;
    const email = `${label}_${runId}@example.test`;
    const suffix = runId.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(-6);
    const username = `vs_${label}_${suffix}`.toLowerCase().slice(0, 22);
    TEST_TOKENS.set(token, { uid, email, emailVerified: true });
    createdAuthUids.push(uid);

    const meRes = await apiFetch(baseUrl, token, 'GET', '/me');
    assert.equal(meRes.status, 200);
    const catalogRes = await apiFetch(baseUrl, token, 'GET', '/interests');
    assert.equal(catalogRes.status, 200);
    const interestIds = ((catalogRes.json?.interests as Array<{ id: string }>) ?? [])
      .slice(0, 3)
      .map((item) => item.id);
    const onboard = await apiFetch(baseUrl, token, 'POST', '/onboarding', {
      dateOfBirth: '1997-04-15',
      username,
      displayName: `Studio ${label}`,
      bio: 'Testing virtual studio',
      connectionIntent: 'creative_hangout',
      interestIds,
    });
    assert.equal(onboard.status, 201, `onboarding failed: ${JSON.stringify(onboard.json)}`);
    const userId = (onboard.json?.account as { id: string }).id;
    return { token, uid, userId, username };
  }

  try {
    // 1. Unauthenticated request blocked
    const unauth = await apiFetch(baseUrl, null, 'GET', '/studio-presets');
    assert.equal(unauth.status, 401);

    const alice = await createOnboardedUser('alice');
    const bob = await createOnboardedUser('bob');
    const charlie = await createOnboardedUser('charlie');

    // 2. Private Studio Presets CRUD + Validation + Cross-User Isolation
    const invalidXss = await apiFetch(baseUrl, alice.token, 'POST', '/studio-presets', {
      name: 'Bad <script>',
      config: createDefaultVirtualStudioConfig('neon_studio'),
    });
    assert.equal(invalidXss.status, 400);

    const invalidProp = await apiFetch(baseUrl, alice.token, 'POST', '/studio-presets', {
      name: 'External URL prop',
      config: {
        ...createDefaultVirtualStudioConfig('neon_studio'),
        props: [{ id: 'p1', propId: 'neon_ring', url: 'https://evil.example/x.svg' }],
      },
    });
    assert.equal(invalidProp.status, 400);

    let aliceConfig = createDefaultVirtualStudioConfig('seasonal_studio', 'four_photo_grid');
    aliceConfig = {
      ...aliceConfig,
      seasonalVariant: 'autumn_amber',
      caption: { text: 'Autumn Memories', position: 'bottom', style: 'film' },
    };
    aliceConfig = addPropToStudioConfig(aliceConfig, 'seasonal_blossom', 'blossom_1');

    const created = await apiFetch(baseUrl, alice.token, 'POST', '/studio-presets', {
      name: 'Autumn Gold Preset',
      config: aliceConfig,
    });
    assert.equal(created.status, 201);
    const presetId = (created.json?.preset as { id: string }).id;
    assert.ok(presetId);

    const aliceList = await apiFetch(baseUrl, alice.token, 'GET', '/studio-presets');
    assert.equal(aliceList.status, 200);
    assert.equal((aliceList.json?.presets as unknown[]).length, 1);

    // Bob cannot see, edit, or delete Alice's private preset (IDOR protection)
    const bobList = await apiFetch(baseUrl, bob.token, 'GET', '/studio-presets');
    assert.equal(bobList.status, 200);
    assert.equal((bobList.json?.presets as unknown[]).length, 0);

    const bobPatch = await apiFetch(baseUrl, bob.token, 'PATCH', `/studio-presets/${presetId}`, {
      name: 'Hijacked',
    });
    assert.equal(bobPatch.status, 404);

    const bobDelete = await apiFetch(baseUrl, bob.token, 'DELETE', `/studio-presets/${presetId}`);
    assert.equal(bobDelete.status, 404);

    // Alice renames & updates preset
    const patched = await apiFetch(baseUrl, alice.token, 'PATCH', `/studio-presets/${presetId}`, {
      name: 'Autumn Gold v2',
      config: applyEnvironmentPreset(aliceConfig, 'neon_studio'),
    });
    assert.equal(patched.status, 200);
    assert.equal((patched.json?.preset as { name: string }).name, 'Autumn Gold v2');
    assert.equal((patched.json?.preset as { environmentId: string }).environmentId, 'neon_studio');

    // 3. Shared Dual Session Virtual Studio Synchronization (REST + WebSocket + Conflict)
    // Connect Alice & Bob first so session invitation is authorized
    const reqConn = await apiFetch(baseUrl, alice.token, 'POST', '/connection-requests', {
      targetUserId: bob.userId,
      note: 'Studio shoot',
    });
    assert.equal(reqConn.status, 201, `connection request failed: ${JSON.stringify(reqConn.json)}`);
    const reqId = reqConn.json?.requestId as string;
    assert.ok(reqId, `missing requestId: ${JSON.stringify(reqConn.json)}`);
    const accConn = await apiFetch(baseUrl, bob.token, 'POST', `/connection-requests/${reqId}/accept`);
    assert.equal(accConn.status, 200);

    const inv = await apiFetch(baseUrl, alice.token, 'POST', '/sessions/invitations', {
      targetUserId: bob.userId,
      note: 'Virtual studio duet',
    });
    assert.equal(inv.status, 201, `session invite failed: ${JSON.stringify(inv.json)}`);
    const sessionId = (inv.json?.session as { sessionId: string }).sessionId;

    const accInv = await apiFetch(baseUrl, bob.token, 'POST', `/sessions/${sessionId}/accept`);
    assert.equal(accInv.status, 200);

    // Connect Alice & Bob via WebSocket and join session
    const wsAlice = await connectWs(wsUrl, alice.token);
    const wsBob = await connectWs(wsUrl, bob.token);
    openSockets.push(wsAlice.ws, wsBob.ws);

    wsAlice.ws.send(JSON.stringify({ type: 'session:join', sessionId }));
    wsBob.ws.send(JSON.stringify({ type: 'session:join', sessionId }));
    await wsAlice.waitFor((m) => m.type === 'session:state');
    await wsBob.waitFor((m) => m.type === 'session:state');

    // Alice pushes a shared Virtual Studio update via WebSocket -> Bob receives rev 1
    const neonCfg = createDefaultVirtualStudioConfig('neon_studio', 'two_photo_horizontal');
    wsAlice.ws.send(
      JSON.stringify({
        type: 'session:studio_update',
        sessionId,
        config: neonCfg,
        expectedRevision: 0,
      })
    );

    const bobReceivedRev1 = await wsBob.waitFor(
      (m) =>
        m.type === 'session:studio_state' &&
        (m.state as { revision: number })?.revision === 1
    );
    assert.equal(
      (bobReceivedRev1.state as { config: { environmentId: string } }).config.environmentId,
      'neon_studio'
    );

    // Bob updates to Sunset Lounge via REST with expectedRevision=1 -> revision 2 broadcast over WS
    const sunsetCfg = applyEnvironmentPreset(neonCfg, 'sunset_lounge');
    const putRev2 = await apiFetch(
      baseUrl,
      bob.token,
      'PUT',
      `/sessions/${sessionId}/virtual-studio`,
      { config: sunsetCfg, expectedRevision: 1 }
    );
    assert.equal(putRev2.status, 200);
    assert.equal((putRev2.json?.state as { revision: number }).revision, 2);

    const aliceReceivedRev2 = await wsAlice.waitFor(
      (m) =>
        m.type === 'session:studio_state' &&
        (m.state as { revision: number })?.revision === 2
    );
    assert.equal(
      (aliceReceivedRev2.state as { config: { environmentId: string } }).config.environmentId,
      'sunset_lounge'
    );

    // Stale conflict test: Alice tries to overwrite using stale expectedRevision=1
    const stalePut = await apiFetch(
      baseUrl,
      alice.token,
      'PUT',
      `/sessions/${sessionId}/virtual-studio`,
      { config: applyEnvironmentPreset(neonCfg, 'arcade_night'), expectedRevision: 1 }
    );
    assert.equal(stalePut.status, 409);
    assert.equal(stalePut.json?.code, 'STUDIO_REVISION_CONFLICT');
    assert.equal((stalePut.json?.state as { revision: number }).revision, 2);

    // Non-participant Charlie is denied access
    const charlieGet = await apiFetch(
      baseUrl,
      charlie.token,
      'GET',
      `/sessions/${sessionId}/virtual-studio`
    );
    assert.equal(charlieGet.status, 403);
    assert.equal(charlieGet.json?.code, 'NOT_SESSION_PARTICIPANT');

    // Reconnect / late-join sync test: Alice reconnects and immediately receives rev 2 on session:join
    const wsAlice2 = await connectWs(wsUrl, alice.token);
    openSockets.push(wsAlice2.ws);
    wsAlice2.ws.send(JSON.stringify({ type: 'session:join', sessionId }));
    const resynced = await wsAlice2.waitFor(
      (m) =>
        m.type === 'session:studio_state' &&
        (m.state as { revision: number })?.revision === 2
    );
    assert.equal(
      (resynced.state as { config: { environmentId: string } }).config.environmentId,
      'sunset_lounge'
    );

    // 4. Account deletion cascade removes Alice's studio_presets cleanly
    const delMe = await apiFetch(baseUrl, alice.token, 'DELETE', '/me', {
      confirmation: `DELETE @${alice.username}`,
    });
    assert.equal(delMe.status, 200, `delete me failed: ${JSON.stringify(delMe.json)}`);
    const remainingPresets = await db
      .select({ id: studioPresets.id })
      .from(studioPresets)
      .where(eq(studioPresets.id, presetId));
    assert.equal(remainingPresets.length, 0);
  } finally {
    for (const s of openSockets) {
      try {
        s.close();
      } catch {
        // ignore
      }
    }
    await signaling.shutdown().catch(() => {});
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (createdAuthUids.length > 0) {
      await db.delete(users).where(inArray(users.authUid, createdAuthUids));
    }
    await closeDatabasePool();
  }
});
