import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { eq } from 'drizzle-orm';
import { mountApiRoutes } from './app.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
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

test('Phase 2 API integration suite against Cloud SQL PostgreSQL', async () => {
  const suffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const adult1Token = `tok_adult1_${suffix}`;
  const adult2Token = `tok_adult2_${suffix}`;
  const minorToken = `tok_minor_${suffix}`;

  const adult1Uid = `test_uid_adult1_${suffix}`;
  const adult2Uid = `test_uid_adult2_${suffix}`;
  const minorUid = `test_uid_minor_${suffix}`;

  const adult1Handle = `t1_${suffix.slice(-8)}`;
  const adult2Handle = `t2_${suffix.slice(-8)}`;

  TEST_TOKENS.set(adult1Token, { uid: adult1Uid, email: `${adult1Handle}@example.com` });
  TEST_TOKENS.set(adult2Token, { uid: adult2Uid, email: `${adult2Handle}@example.com` });
  TEST_TOKENS.set(minorToken, { uid: minorUid, email: `minor_${suffix}@example.com` });

  const { server, baseUrl } = await startTestServer();

  try {
    // 1. Health & public interest catalog
    const health = await apiJson<{ status: string }>(baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');

    const catalogRes = await apiJson<{ interests: Array<{ id: string; slug: string }> }>(
      baseUrl,
      '/api/interests'
    );
    assert.equal(catalogRes.status, 200);
    assert.ok(catalogRes.data.interests.length >= 24, 'Expected at least 24 seeded interests');
    const interestIds = catalogRes.data.interests.slice(0, 5).map((i) => i.id);

    // 2. Unauthenticated & invalid token rejection (401)
    const noAuthMe = await apiJson(baseUrl, '/api/me');
    assert.equal(noAuthMe.status, 401);

    const badTokenMe = await apiJson(baseUrl, '/api/me', { token: 'forged_token_xyz' });
    assert.equal(badTokenMe.status, 401);

    const noAuthOnboard = await apiJson(baseUrl, '/api/onboarding', {
      method: 'POST',
      body: { dateOfBirth: '1998-05-15' },
    });
    assert.equal(noAuthOnboard.status, 401);

    const noAuthDelete = await apiJson(baseUrl, '/api/me', {
      method: 'DELETE',
      body: { confirmation: 'DELETE' },
    });
    assert.equal(noAuthDelete.status, 401);

    // 3. Underage 18+ enforcement (403 + immutable restriction persisted in PostgreSQL)
    const minorSync = await apiJson<{ account: { ageVerificationStatus: string } }>(
      baseUrl,
      '/api/auth/sync',
      { method: 'POST', token: minorToken }
    );
    assert.equal(minorSync.status, 200);
    assert.equal(minorSync.data.account.ageVerificationStatus, 'unverified');

    const nowYear = new Date().getUTCFullYear();
    const underageDob = `${nowYear - 16}-06-15`;
    const minorOnboard = await apiJson<{ code: string }>(baseUrl, '/api/onboarding', {
      method: 'POST',
      token: minorToken,
      body: {
        dateOfBirth: underageDob,
        username: `minor_${suffix.slice(-6)}`,
        displayName: 'Young User',
        interestIds: interestIds.slice(0, 3),
      },
    });
    assert.equal(minorOnboard.status, 403);
    assert.equal(minorOnboard.data.code, 'UNDERAGE_BLOCKED');

    // Verify retry with adult DOB is STILL blocked once marked underage_blocked
    const minorRetry = await apiJson<{ code: string }>(baseUrl, '/api/onboarding', {
      method: 'POST',
      token: minorToken,
      body: {
        dateOfBirth: '1990-01-01',
        username: `minor_${suffix.slice(-6)}`,
        displayName: 'Young User',
        interestIds: interestIds.slice(0, 3),
      },
    });
    assert.equal(minorRetry.status, 403);
    assert.equal(minorRetry.data.code, 'UNDERAGE_BLOCKED');

    // Verify underage account cannot update profile
    const minorProfileAttempt = await apiJson<{ code: string }>(baseUrl, '/api/me/profile', {
      method: 'PATCH',
      token: minorToken,
      body: { displayName: 'Bypass Attempt' },
    });
    assert.equal(minorProfileAttempt.status, 403);
    assert.equal(minorProfileAttempt.data.code, 'UNDERAGE_BLOCKED');

    // 4. Adult 1 sync, live username check, and atomic onboarding
    const sync1 = await apiJson<{
      account: { onboardingCompleted: boolean };
      privacy: { defaultMicMuted: boolean; allowSessionInvitesFrom: string };
    }>(baseUrl, '/api/auth/sync', { method: 'POST', token: adult1Token });
    assert.equal(sync1.status, 200);
    assert.equal(sync1.data.account.onboardingCompleted, false);
    assert.equal(sync1.data.privacy.defaultMicMuted, true);
    assert.equal(sync1.data.privacy.allowSessionInvitesFrom, 'connections_only');

    const availCheckBefore = await apiJson<{ available: boolean; normalized: string }>(
      baseUrl,
      `/api/usernames/check?username=${encodeURIComponent(adult1Handle)}`,
      { token: adult1Token }
    );
    assert.equal(availCheckBefore.status, 200);
    assert.equal(availCheckBefore.data.available, true);

    const onboard1 = await apiJson<{
      account: { ageVerified18Plus: boolean; onboardingCompleted: boolean };
      profile: { username: string; displayName: string; bio: string };
      interests: Array<{ id: string }>;
    }>(baseUrl, '/api/onboarding', {
      method: 'POST',
      token: adult1Token,
      body: {
        dateOfBirth: '1997-04-20',
        username: adult1Handle,
        displayName: 'Maya Chen',
        bio: '35mm film strips & night portraits',
        preferredBoothModes: ['classic_two_panel', 'four_frame_strip'],
        connectionIntent: 'photo_buddies',
        interestIds: interestIds.slice(0, 3),
        privacy: {
          profileVisibility: 'eligible_discovery',
          showOnlineStatus: 'connections_only',
          allowSessionInvitesFrom: 'connections_only',
          defaultMicMuted: true,
        },
      },
    });
    assert.equal(onboard1.status, 201);
    assert.equal(onboard1.data.account.ageVerified18Plus, true);
    assert.equal(onboard1.data.account.onboardingCompleted, true);
    assert.equal(onboard1.data.profile.username, adult1Handle);
    assert.equal(onboard1.data.interests.length, 3);

    // Re-running onboarding must fail with 409
    const duplicateOnboard = await apiJson<{ code: string }>(baseUrl, '/api/onboarding', {
      method: 'POST',
      token: adult1Token,
      body: {
        dateOfBirth: '1997-04-20',
        username: adult1Handle,
        displayName: 'Maya Chen',
        interestIds: interestIds.slice(0, 3),
      },
    });
    assert.equal(duplicateOnboard.status, 409);
    assert.equal(duplicateOnboard.data.code, 'ALREADY_ONBOARDED');

    // 5. Unique username enforcement across accounts
    const availForUser2 = await apiJson<{ available: boolean }>(
      baseUrl,
      `/api/usernames/check?username=${encodeURIComponent(adult1Handle)}`,
      { token: adult2Token }
    );
    assert.equal(availForUser2.status, 200);
    assert.equal(availForUser2.data.available, false);

    const collideOnboard = await apiJson<{ code: string }>(baseUrl, '/api/onboarding', {
      method: 'POST',
      token: adult2Token,
      body: {
        dateOfBirth: '1995-09-12',
        username: adult1Handle,
        displayName: 'Jordan Lee',
        interestIds: interestIds.slice(0, 3),
      },
    });
    assert.equal(collideOnboard.status, 409);
    assert.equal(collideOnboard.data.code, 'USERNAME_TAKEN');

    // Complete onboarding for adult2 with unique username
    const onboard2 = await apiJson<{ profile: { username: string } }>(baseUrl, '/api/onboarding', {
      method: 'POST',
      token: adult2Token,
      body: {
        dateOfBirth: '1995-09-12',
        username: adult2Handle,
        displayName: 'Jordan Lee',
        interestIds: interestIds.slice(1, 4),
      },
    });
    assert.equal(onboard2.status, 201);
    assert.equal(onboard2.data.profile.username, adult2Handle);

    // 6. Protected-field modification rejection (403 FORBIDDEN_FIELD)
    for (const forbiddenPayload of [
      { role: 'admin' },
      { ageVerified18Plus: false },
      { dateOfBirth: '2012-01-01' },
      { email: 'spoof@example.com' },
      { accountStatus: 'suspended' },
    ]) {
      const forbiddenRes = await apiJson<{ code: string }>(baseUrl, '/api/me/profile', {
        method: 'PATCH',
        token: adult1Token,
        body: forbiddenPayload,
      });
      assert.equal(forbiddenRes.status, 403);
      assert.equal(forbiddenRes.data.code, 'FORBIDDEN_FIELD');
    }

    // Valid profile update & interests update
    const patchProfile = await apiJson<{ profile: { displayName: string; bio: string } }>(
      baseUrl,
      '/api/me/profile',
      {
        method: 'PATCH',
        token: adult1Token,
        body: {
          displayName: 'Maya C.',
          bio: 'Updated bio in Cloud SQL',
        },
      }
    );
    assert.equal(patchProfile.status, 200);
    assert.equal(patchProfile.data.profile.displayName, 'Maya C.');
    assert.equal(patchProfile.data.profile.bio, 'Updated bio in Cloud SQL');

    const badInterests = await apiJson<{ code: string }>(baseUrl, '/api/me/interests', {
      method: 'PUT',
      token: adult1Token,
      body: { interestIds: interestIds.slice(0, 2) },
    });
    assert.equal(badInterests.status, 400);

    const goodInterests = await apiJson<{ interests: Array<{ id: string }> }>(
      baseUrl,
      '/api/me/interests',
      {
        method: 'PUT',
        token: adult1Token,
        body: { interestIds: interestIds.slice(0, 5) },
      }
    );
    assert.equal(goodInterests.status, 200);
    assert.equal(goodInterests.data.interests.length, 5);

    // 7. Public profile PII isolation & privacy visibility enforcement
    const publicView = await apiJson<{ profile: Record<string, unknown> }>(
      baseUrl,
      `/api/profiles/${encodeURIComponent(adult1Handle)}`,
      { token: adult2Token }
    );
    assert.equal(publicView.status, 200);
    assert.equal(publicView.data.profile.username, adult1Handle);
    assert.equal(publicView.data.profile.displayName, 'Maya C.');
    assert.equal(publicView.data.profile.availabilityStatus, null, 'Online status masked for non-connection');
    assert.equal('email' in publicView.data.profile, false);
    assert.equal('dateOfBirth' in publicView.data.profile, false);
    assert.equal('authUid' in publicView.data.profile, false);
    assert.equal('role' in publicView.data.profile, false);

    // Adult 1 switches profileVisibility -> hidden; Adult 2 can no longer view profile
    const hideProfile = await apiJson<{ privacy: { profileVisibility: string; photoRetentionDays: number | null } }>(
      baseUrl,
      '/api/me/privacy',
      {
        method: 'PATCH',
        token: adult1Token,
        body: { profileVisibility: 'hidden', photoRetentionDays: 90 },
      }
    );
    assert.equal(hideProfile.status, 200);
    assert.equal(hideProfile.data.privacy.profileVisibility, 'hidden');
    assert.equal(hideProfile.data.privacy.photoRetentionDays, 90);

    const hiddenView = await apiJson<{ code: string }>(
      baseUrl,
      `/api/profiles/${encodeURIComponent(adult1Handle)}`,
      { token: adult2Token }
    );
    assert.equal(hiddenView.status, 404);
    assert.equal(hiddenView.data.code, 'PROFILE_NOT_FOUND');

    // 8. Confirmed account deletion + PostgreSQL cascade verification
    const wrongConfirm = await apiJson<{ code: string }>(baseUrl, '/api/me', {
      method: 'DELETE',
      token: adult1Token,
      body: { confirmation: 'DELETE' },
    });
    assert.equal(wrongConfirm.status, 400);
    assert.equal(wrongConfirm.data.code, 'CONFIRMATION_MISMATCH');

    const deleteAdult1 = await apiJson<{ deleted: boolean }>(baseUrl, '/api/me', {
      method: 'DELETE',
      token: adult1Token,
      body: { confirmation: `DELETE @${adult1Handle}` },
    });
    assert.equal(deleteAdult1.status, 200);
    assert.equal(deleteAdult1.data.deleted, true);
    assert.ok(DELETED_AUTH_UIDS.includes(adult1Uid), 'Firebase identity cleanup hook invoked');

    // Verify user row is gone and username is immediately released
    const remaining = await db.select({ id: users.id }).from(users).where(eq(users.authUid, adult1Uid));
    assert.equal(remaining.length, 0);

    const releasedCheck = await apiJson<{ available: boolean }>(
      baseUrl,
      `/api/usernames/check?username=${encodeURIComponent(adult1Handle)}`,
      { token: adult2Token }
    );
    assert.equal(releasedCheck.status, 200);
    assert.equal(releasedCheck.data.available, true);
  } finally {
    // Always clean up all remaining test accounts from Cloud SQL
    for (const uid of [adult1Uid, adult2Uid, minorUid]) {
      await db.delete(users).where(eq(users.authUid, uid));
    }
    TEST_TOKENS.delete(adult1Token);
    TEST_TOKENS.delete(adult2Token);
    TEST_TOKENS.delete(minorToken);
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
