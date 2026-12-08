import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { eq, inArray, or } from 'drizzle-orm';
import { mountApiRoutes } from './app.ts';
import { SignalingGateway } from './ws-signaling.ts';
import { SlidingWindowRateLimiter } from '../lib/session.ts';
import type { VerifiedTokenClaims } from './middleware/auth.ts';
import { db } from '../db/index.ts';
import {
  moderationActions,
  reports,
  safetyAuditEvents,
  sessions,
  users,
} from '../db/schema.ts';

const TEST_TOKENS = new Map<string, VerifiedTokenClaims>();
const INVALIDATED_UIDS: string[] = [];
const PASSWORD_UPDATES: Array<{ uid: string; newPassword: string; revokeSessions: boolean }> = [];
const RESET_EMAILS_SENT: Array<{ email: string; continueUrl?: string }> = [];

async function apiJson<T = Record<string, unknown>>(
  baseUrl: string,
  route: string,
  options: {
    method?: string;
    token?: string;
    body?: unknown;
    extraHeaders?: Record<string, string>;
  } = {}
): Promise<{ status: number; data: T; headers: Headers }> {
  const headers: Record<string, string> = { ...(options.extraHeaders ?? {}) };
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

async function createOnboardedUser(
  baseUrl: string,
  token: string,
  uid: string,
  email: string,
  username: string,
  displayName: string,
  interestIds: string[],
  createdUserIds: string[]
): Promise<string> {
  TEST_TOKENS.set(token, { uid, email, emailVerified: true });
  const syncRes = await apiJson<{ account: { id: string } }>(baseUrl, '/api/auth/sync', {
    method: 'POST',
    token,
  });
  assert.equal(syncRes.status, 200, `sync failed for ${username}`);
  const userId = syncRes.data.account.id;
  createdUserIds.push(userId);

  const onboardRes = await apiJson(baseUrl, '/api/onboarding', {
    method: 'POST',
    token,
    body: {
      dateOfBirth: '1995-05-15',
      username,
      displayName,
      bio: `QA test profile for ${username}`,
      interestIds,
      preferredBoothModes: ['classic_two_panel'],
      connectionIntent: 'make_friends',
      profileVisibility: 'everyone',
      allowSessionInvitesFrom: 'connections_only',
    },
  });
  assert.equal(onboardRes.status, 201, `onboarding failed for ${username}: ${JSON.stringify(onboardRes.data)}`);
  return userId;
}

test('Phase 15 Admin Dashboard API — full RBAC, user management, staff roles, analytics, health & audit suite', async () => {
  const runSuffix = crypto.randomBytes(3).toString('hex');
  const createdUserIds: string[] = [];

  const app = express();
  const signaling = new SignalingGateway({
    verifyToken: async (token) => {
      const claims = TEST_TOKENS.get(token);
      if (!claims) throw new Error('Invalid token');
      return claims;
    },
    allowMissingOrigin: true,
  });

  mountApiRoutes(app, {
    verifyToken: async (token) => {
      const claims = TEST_TOKENS.get(token);
      if (!claims) throw new Error('Invalid token');
      return claims;
    },
    invalidateUserTokenCache: (uid) => {
      INVALIDATED_UIDS.push(uid);
    },
    isFirebaseConfigured: () => true,
    deleteAuthIdentity: async () => {},
    updateAuthUserPassword: async (uid, newPassword, options) => {
      PASSWORD_UPDATES.push({
        uid,
        newPassword,
        revokeSessions: options?.revokeSessions !== false,
      });
    },
    sendAdminPasswordResetEmail: async (email, continueUrl) => {
      RESET_EMAILS_SENT.push({ email, continueUrl });
    },
    signaling,
    adminReadRateLimiter: new SlidingWindowRateLimiter(500, 60_000),
    adminMutationRateLimiter: new SlidingWindowRateLimiter(100, 60_000),
    moderationRateLimiter: new SlidingWindowRateLimiter(200, 60_000),
  });

  const server = http.createServer(app);
  signaling.attach(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const interestsRes = await apiJson<{ interests: Array<{ id: string }> }>(
      baseUrl,
      '/api/interests'
    );
    assert.equal(interestsRes.status, 200);
    const interestIds = interestsRes.data.interests.slice(0, 3).map((i) => i.id);
    assert.ok(interestIds.length >= 3);

    const adminToken = `tok-admin-${runSuffix}`;
    const admin2Token = `tok-admin2-${runSuffix}`;
    const modToken = `tok-mod-${runSuffix}`;
    const memberToken = `tok-member-${runSuffix}`;
    const restrictedAdminToken = `tok-radmin-${runSuffix}`;
    const underageToken = `tok-underage-${runSuffix}`;

    const adminUid = `uid_adm_${runSuffix}`;
    const admin2Uid = `uid_adm2_${runSuffix}`;
    const modUid = `uid_mod_${runSuffix}`;
    const memberUid = `uid_mem_${runSuffix}`;
    const restrictedAdminUid = `uid_radm_${runSuffix}`;
    const underageUid = `uid_min_${runSuffix}`;

    const adminId = await createOnboardedUser(
      baseUrl,
      adminToken,
      adminUid,
      `adm_${runSuffix}@example.com`,
      `adm_${runSuffix}`,
      'Primary QA Admin',
      interestIds,
      createdUserIds
    );
    const admin2Id = await createOnboardedUser(
      baseUrl,
      admin2Token,
      admin2Uid,
      `adm2_${runSuffix}@example.com`,
      `adm2_${runSuffix}`,
      'Secondary QA Admin',
      interestIds,
      createdUserIds
    );
    const modId = await createOnboardedUser(
      baseUrl,
      modToken,
      modUid,
      `mod_${runSuffix}@example.com`,
      `mod_${runSuffix}`,
      'QA Moderator',
      interestIds,
      createdUserIds
    );
    const memberId = await createOnboardedUser(
      baseUrl,
      memberToken,
      memberUid,
      `mem_${runSuffix}@example.com`,
      `mem_${runSuffix}`,
      'QA Ordinary Member',
      interestIds,
      createdUserIds
    );
    const restrictedAdminId = await createOnboardedUser(
      baseUrl,
      restrictedAdminToken,
      restrictedAdminUid,
      `radm_${runSuffix}@example.com`,
      `radm_${runSuffix}`,
      'QA Restricted Admin',
      interestIds,
      createdUserIds
    );

    // Create an underage-blocked test account
    TEST_TOKENS.set(underageToken, {
      uid: underageUid,
      email: `min_${runSuffix}@example.com`,
      emailVerified: true,
    });
    const underageSync = await apiJson<{ account: { id: string } }>(baseUrl, '/api/auth/sync', {
      method: 'POST',
      token: underageToken,
    });
    const underageId = underageSync.data.account.id;
    createdUserIds.push(underageId);
    await db
      .update(users)
      .set({
        ageVerified18Plus: false,
        ageVerificationStatus: 'underage_blocked',
        accountStatus: 'disabled',
      })
      .where(eq(users.id, underageId));

    // Set server-side DB roles
    await db.update(users).set({ role: 'admin' }).where(eq(users.id, adminId));
    await db.update(users).set({ role: 'admin' }).where(eq(users.id, admin2Id));
    await db.update(users).set({ role: 'moderator' }).where(eq(users.id, modId));
    await db
      .update(users)
      .set({
        role: 'admin',
        accountStatus: 'restricted',
        restrictionReason: 'QA restricted admin check',
      })
      .where(eq(users.id, restrictedAdminId));

    const adminReadRoutes = [
      '/api/admin/overview',
      '/api/admin/users',
      `/api/admin/users/${memberId}`,
      '/api/admin/staff',
      '/api/admin/moderation/summary',
      '/api/admin/analytics?range=30d',
      '/api/admin/health',
      '/api/admin/audit-logs',
    ];

    // 1. Unauthenticated requests rejected (401)
    for (const route of adminReadRoutes) {
      const res = await apiJson(baseUrl, route);
      assert.equal(res.status, 401, `Unauthenticated ${route} must return 401`);
    }

    // 2. Ordinary member rejected (403) even with spoofed headers
    for (const route of adminReadRoutes) {
      const res = await apiJson(baseUrl, route, {
        token: memberToken,
        extraHeaders: { 'x-role': 'admin', 'x-admin': 'true' },
      });
      assert.equal(res.status, 403, `Member ${route} must return 403`);
      assert.equal(res.data.code, 'ADMIN_FORBIDDEN');
    }

    // Member also blocked from write endpoints (self-promotion attempt)
    const memberSelfPromote = await apiJson(baseUrl, `/api/admin/staff/${memberId}/role`, {
      method: 'POST',
      token: memberToken,
      body: { role: 'admin', reason: 'Trying to escalate privilege' },
    });
    assert.equal(memberSelfPromote.status, 403);
    assert.equal(memberSelfPromote.data.code, 'ADMIN_FORBIDDEN');

    // 3. Moderator rejected (403) from /api/admin/* while retaining /api/moderation/* access (200)
    for (const route of adminReadRoutes) {
      const res = await apiJson(baseUrl, route, { token: modToken });
      assert.equal(res.status, 403, `Moderator ${route} must return 403`);
      assert.equal(res.data.code, 'ADMIN_FORBIDDEN');
    }
    const modConsoleCheck = await apiJson(baseUrl, '/api/moderation/reports', {
      token: modToken,
    });
    assert.equal(
      modConsoleCheck.status,
      200,
      'Existing /api/moderation/reports must remain accessible to moderators'
    );

    // 4. Restricted admin rejected (403)
    const restrictedOverview = await apiJson(baseUrl, '/api/admin/overview', {
      token: restrictedAdminToken,
    });
    assert.equal(restrictedOverview.status, 403);
    assert.equal(restrictedOverview.data.code, 'ADMIN_FORBIDDEN');

    // 5. Authorized Admin accesses Overview
    const overviewRes = await apiJson<{
      stats: { totalRegisteredAccounts: number; activeAccounts: number };
      charts: { registrationsByDay: unknown[] };
    }>(baseUrl, '/api/admin/overview?days=7', { token: adminToken });
    assert.equal(overviewRes.status, 200);
    assert.ok(overviewRes.data.stats.totalRegisteredAccounts >= 5);
    assert.ok(Array.isArray(overviewRes.data.charts.registrationsByDay));

    // 6. Users search, status filter, pagination, and safe field redaction (no authUid / raw email / private messages)
    const usersSearch = await apiJson<{
      items: Array<Record<string, unknown>>;
      pagination: { page: number; pageSize: number; totalCount: number; totalPages: number };
    }>(baseUrl, `/api/admin/users?search=mem_${runSuffix}&status=active&page=1&pageSize=10`, {
      token: adminToken,
    });
    assert.equal(usersSearch.status, 200);
    assert.equal(usersSearch.data.items.length, 1);
    const listedMember = usersSearch.data.items[0];
    assert.equal(listedMember.userId, memberId);
    assert.equal(listedMember.username, `mem_${runSuffix}`);
    assert.ok(String(listedMember.emailMasked).includes('***@example.com'));
    assert.equal('email' in listedMember, false, 'raw email must be omitted by default');
    assert.equal('authUid' in listedMember, false, 'authUid must never be exposed');
    assert.equal('dateOfBirth' in listedMember, false, 'dateOfBirth must never be exposed');

    // 6b. Opt-in full email listing & audited reveal-email endpoint
    const usersWithEmail = await apiJson<{
      items: Array<Record<string, unknown>>;
    }>(
      baseUrl,
      `/api/admin/users?search=mem_${runSuffix}&status=active&includeEmail=true`,
      { token: adminToken }
    );
    assert.equal(usersWithEmail.status, 200);
    assert.equal(usersWithEmail.data.items[0]?.email, `mem_${runSuffix}@example.com`);

    const memberRevealDenied = await apiJson(baseUrl, `/api/admin/users/${memberId}/reveal-email`, {
      method: 'POST',
      token: memberToken,
    });
    assert.equal(memberRevealDenied.status, 403);

    const modRevealDenied = await apiJson(baseUrl, `/api/admin/users/${memberId}/reveal-email`, {
      method: 'POST',
      token: modToken,
    });
    assert.equal(modRevealDenied.status, 403);

    const adminRevealOk = await apiJson<{ userId: string; email: string; emailMasked: string }>(
      baseUrl,
      `/api/admin/users/${memberId}/reveal-email`,
      { method: 'POST', token: adminToken }
    );
    assert.equal(adminRevealOk.status, 200);
    assert.equal(adminRevealOk.data.userId, memberId);
    assert.equal(adminRevealOk.data.email, `mem_${runSuffix}@example.com`);

    // 6c. Admin password change — RBAC, validation, peer-admin block, and zero plaintext password logging
    const memberPwDenied = await apiJson(baseUrl, `/api/admin/users/${memberId}/password`, {
      method: 'POST',
      token: memberToken,
      body: { newPassword: 'ValidPassword123!', reason: 'Not authorized' },
    });
    assert.equal(memberPwDenied.status, 403);

    const modPwDenied = await apiJson(baseUrl, `/api/admin/users/${memberId}/password`, {
      method: 'POST',
      token: modToken,
      body: { newPassword: 'ValidPassword123!', reason: 'Moderators cannot change passwords' },
    });
    assert.equal(modPwDenied.status, 403);

    const weakPwRes = await apiJson(baseUrl, `/api/admin/users/${memberId}/password`, {
      method: 'POST',
      token: adminToken,
      body: { newPassword: 'short', reason: 'Weak password test' },
    });
    assert.equal(weakPwRes.status, 400);

    const noReasonPwRes = await apiJson(baseUrl, `/api/admin/users/${memberId}/password`, {
      method: 'POST',
      token: adminToken,
      body: { newPassword: 'ValidPassword123!', reason: '' },
    });
    assert.equal(noReasonPwRes.status, 400);

    const peerAdminPwRes = await apiJson(baseUrl, `/api/admin/users/${admin2Id}/password`, {
      method: 'POST',
      token: adminToken,
      body: { newPassword: 'ValidPassword123!', reason: 'Peer admin must be blocked' },
    });
    assert.equal(peerAdminPwRes.status, 403);
    assert.equal(peerAdminPwRes.data.code, 'PEER_ADMIN_PASSWORD_FORBIDDEN');

    PASSWORD_UPDATES.length = 0;
    INVALIDATED_UIDS.length = 0;
    const secretTestPassword = `TempPass_${runSuffix}_99!`;
    const adminPwOk = await apiJson<{
      userId: string;
      passwordUpdated: boolean;
      sessionsRevoked: boolean;
    }>(baseUrl, `/api/admin/users/${memberId}/password`, {
      method: 'POST',
      token: adminToken,
      body: {
        newPassword: secretTestPassword,
        reason: 'QA verified account recovery request',
        revokeSessions: true,
      },
    });
    assert.equal(adminPwOk.status, 200);
    assert.equal(adminPwOk.data.userId, memberId);
    assert.equal(adminPwOk.data.passwordUpdated, true);
    assert.equal(adminPwOk.data.sessionsRevoked, true);
    assert.equal(PASSWORD_UPDATES.length, 1);
    assert.deepEqual(PASSWORD_UPDATES[0], {
      uid: memberUid,
      newPassword: secretTestPassword,
      revokeSessions: true,
    });
    assert.ok(INVALIDATED_UIDS.includes(memberUid), 'Token cache must be invalidated on password change');

    // Admin Send Password Reset Email (works without Firebase Admin service account credentials)
    const modResetDenied = await apiJson(
      baseUrl,
      `/api/admin/users/${memberId}/password-reset-email`,
      {
        method: 'POST',
        token: modToken,
        body: { reason: 'Moderator should be blocked from sending admin reset emails' },
      }
    );
    assert.equal(modResetDenied.status, 403);

    const resetMissingReason = await apiJson(
      baseUrl,
      `/api/admin/users/${memberId}/password-reset-email`,
      {
        method: 'POST',
        token: adminToken,
        body: { reason: '' },
      }
    );
    assert.equal(resetMissingReason.status, 400);

    RESET_EMAILS_SENT.length = 0;
    const resetEmailOk = await apiJson<{
      userId: string;
      resetEmailSent: boolean;
      emailMasked: string;
    }>(baseUrl, `/api/admin/users/${memberId}/password-reset-email`, {
      method: 'POST',
      token: adminToken,
      body: { reason: 'User requested password reset email via support' },
    });
    assert.equal(resetEmailOk.status, 200);
    assert.equal(resetEmailOk.data.userId, memberId);
    assert.equal(resetEmailOk.data.resetEmailSent, true);
    assert.equal(RESET_EMAILS_SENT.length, 1);
    assert.equal(RESET_EMAILS_SENT[0].email, `mem_${runSuffix}@example.com`);

    // IDOR & invalid UUID check on user detail
    const badUuidRes = await apiJson(baseUrl, '/api/admin/users/not-a-uuid', {
      token: adminToken,
    });
    assert.equal(badUuidRes.status, 400);
    assert.equal(badUuidRes.data.code, 'INVALID_USER_ID');

    const missingUserRes = await apiJson(
      baseUrl,
      '/api/admin/users/00000000-0000-4000-8000-000000000000',
      { token: adminToken }
    );
    assert.equal(missingUserRes.status, 404);

    // 7. Disable account requires reason, enforces immediate auth block, invalidates token cache, and audits
    const disableNoReason = await apiJson(baseUrl, `/api/admin/users/${memberId}/disable`, {
      method: 'POST',
      token: adminToken,
      body: { reason: '' },
    });
    assert.equal(disableNoReason.status, 400);

    INVALIDATED_UIDS.length = 0;
    const disableOk = await apiJson<{ accountStatus: string }>(
      baseUrl,
      `/api/admin/users/${memberId}/disable`,
      {
        method: 'POST',
        token: adminToken,
        body: { reason: 'QA administrative disable verification' },
      }
    );
    assert.equal(disableOk.status, 200);
    assert.equal(disableOk.data.accountStatus, 'disabled');
    assert.ok(INVALIDATED_UIDS.includes(memberUid), 'Token cache must be invalidated on disable');

    // Disabled user is immediately blocked from authenticated endpoints
    const disabledMeCheck = await apiJson(baseUrl, '/api/me', { token: memberToken });
    assert.equal(disabledMeCheck.status, 403);
    assert.equal(disabledMeCheck.data.code, 'ACCOUNT_DISABLED');

    // 8. Underage-blocked account cannot be restored (18+ enforcement preserved)
    const underageRestoreRes = await apiJson(baseUrl, `/api/admin/users/${underageId}/restore`, {
      method: 'POST',
      token: adminToken,
      body: { reason: 'Attempting underage restore should fail' },
    });
    assert.equal(underageRestoreRes.status, 403);
    assert.equal(underageRestoreRes.data.code, 'UNDERAGE_RESTORE_FORBIDDEN');

    // 9. Restore eligible disabled adult account & verify restored user can authenticate again
    const restoreOk = await apiJson<{ accountStatus: string }>(
      baseUrl,
      `/api/admin/users/${memberId}/restore`,
      {
        method: 'POST',
        token: adminToken,
        body: { reason: 'QA appeal approved and standing restored' },
      }
    );
    assert.equal(restoreOk.status, 200);
    assert.equal(restoreOk.data.accountStatus, 'active');

    const restoredMeCheck = await apiJson(baseUrl, '/api/me', { token: memberToken });
    assert.equal(restoredMeCheck.status, 200);

    // 10. Staff & Roles — list, promote, self-change block, demote back
    const staffRes = await apiJson<{
      staff: Array<{ userId: string; role: string }>;
      summary: { activeAdmins: number };
    }>(baseUrl, '/api/admin/staff', { token: adminToken });
    assert.equal(staffRes.status, 200);
    assert.ok(staffRes.data.staff.some((s) => s.userId === adminId && s.role === 'admin'));
    assert.ok(staffRes.data.staff.some((s) => s.userId === modId && s.role === 'moderator'));
    assert.ok(staffRes.data.summary.activeAdmins >= 2);

    // Self role change blocked
    const selfRoleChange = await apiJson(baseUrl, `/api/admin/staff/${adminId}/role`, {
      method: 'POST',
      token: adminToken,
      body: { role: 'moderator', reason: 'Self-demotion must be blocked' },
    });
    assert.equal(selfRoleChange.status, 403);
    assert.equal(selfRoleChange.data.code, 'SELF_ROLE_CHANGE_FORBIDDEN');

    // Promote member -> moderator, then demote admin2 -> moderator, then restore member -> member
    const promoteToMod = await apiJson<{ role: string }>(
      baseUrl,
      `/api/admin/staff/${memberId}/role`,
      {
        method: 'POST',
        token: adminToken,
        body: { role: 'moderator', reason: 'QA promotion to moderator' },
      }
    );
    assert.equal(promoteToMod.status, 200);
    assert.equal(promoteToMod.data.role, 'moderator');

    const demoteAdmin2 = await apiJson<{ role: string }>(
      baseUrl,
      `/api/admin/staff/${admin2Id}/role`,
      {
        method: 'POST',
        token: adminToken,
        body: { role: 'moderator', reason: 'QA rotation off admin' },
      }
    );
    assert.equal(demoteAdmin2.status, 200);
    assert.equal(demoteAdmin2.data.role, 'moderator');

    // Demote member back to member
    const demoteMember = await apiJson<{ role: string }>(
      baseUrl,
      `/api/admin/staff/${memberId}/role`,
      {
        method: 'POST',
        token: adminToken,
        body: { role: 'member', reason: 'QA cleanup back to member' },
      }
    );
    assert.equal(demoteMember.status, 200);
    assert.equal(demoteMember.data.role, 'member');

    // 11. Moderation Summary & Analytics
    const modSummary = await apiJson<{
      pendingReportCount: number;
      countsByStatus: Record<string, number>;
      recentReports: unknown[];
    }>(baseUrl, '/api/admin/moderation/summary', { token: adminToken });
    assert.equal(modSummary.status, 200);
    assert.equal(typeof modSummary.data.pendingReportCount, 'number');
    assert.ok(Array.isArray(modSummary.data.recentReports));

    const analyticsRes = await apiJson<{
      range: string;
      totals: { registrations: number; messagesSent: number };
      series: { registrations: unknown[]; messages: unknown[] };
    }>(baseUrl, '/api/admin/analytics?range=90d', { token: adminToken });
    assert.equal(analyticsRes.status, 200);
    assert.equal(analyticsRes.data.range, '90d');
    assert.equal(typeof analyticsRes.data.totals.messagesSent, 'number');

    // 12. System Health & secret sanitization check
    const healthRes = await apiJson<{
      overallStatus: string;
      appVersion: string;
      checkedAt: string;
      services: Array<{ id: string; status: string }>;
    }>(baseUrl, '/api/admin/health', { token: adminToken });
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.data.appVersion, '1.5.0');
    assert.ok(healthRes.data.services.some((s) => s.id === 'database' && s.status === 'operational'));
    assert.ok(healthRes.data.services.some((s) => s.id === 'websocket' && s.status === 'operational'));

    const healthJson = JSON.stringify(healthRes.data);
    for (const forbiddenSecret of [
      process.env.DATABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      process.env.MEDIA_SIGNING_SECRET,
      process.env.SMTP_PASS,
      process.env.ADMIN_BOOTSTRAP_EMAILS,
    ]) {
      if (forbiddenSecret && forbiddenSecret.length > 4) {
        assert.equal(
          healthJson.includes(forbiddenSecret),
          false,
          'Health endpoint must never leak environment secrets'
        );
      }
    }

    // 13. Audit Logs — verifies admin actions & denied attempts were persisted and endpoint is read-only
    const auditLogsRes = await apiJson<{
      items: Array<{ eventType: string; outcome: string; targetUserId: string | null }>;
      pagination: { totalCount: number };
    }>(baseUrl, `/api/admin/audit-logs?actor=adm_${runSuffix}&page=1&pageSize=25`, {
      token: adminToken,
    });
    assert.equal(auditLogsRes.status, 200);
    const eventTypes = new Set(auditLogsRes.data.items.map((i) => i.eventType));
    assert.ok(eventTypes.has('admin_email_viewed'));
    assert.ok(eventTypes.has('admin_password_changed'));
    assert.ok(eventTypes.has('admin_password_reset_email_sent'));
    assert.ok(eventTypes.has('admin_account_disabled'));
    assert.ok(eventTypes.has('admin_account_restored'));
    assert.ok(eventTypes.has('admin_role_updated'));
    assert.equal(
      JSON.stringify(auditLogsRes.data).includes(secretTestPassword),
      false,
      'Plaintext password must never appear in audit logs'
    );

    // Audit logs cannot be deleted or edited
    const deleteAuditRes = await apiJson(baseUrl, '/api/admin/audit-logs', {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(deleteAuditRes.status, 404);

    // 14. Account switch isolation check (member token on same server immediately denied)
    const switchedMemberRes = await apiJson(baseUrl, '/api/admin/overview', {
      token: memberToken,
    });
    assert.equal(switchedMemberRes.status, 403);
    assert.equal(switchedMemberRes.data.code, 'ADMIN_FORBIDDEN');
  } finally {
    await signaling.shutdown();
    await new Promise<void>((resolve) => server.close(() => resolve()));

    // Clean up all temporary test rows cleanly
    if (createdUserIds.length > 0) {
      await db
        .delete(safetyAuditEvents)
        .where(
          or(
            inArray(safetyAuditEvents.actorUserId, createdUserIds),
            inArray(safetyAuditEvents.targetUserId, createdUserIds)
          )
        );
      await db
        .delete(moderationActions)
        .where(
          or(
            inArray(moderationActions.moderatorId, createdUserIds),
            inArray(moderationActions.targetUserId, createdUserIds)
          )
        );
      await db
        .delete(reports)
        .where(
          or(
            inArray(reports.reporterId, createdUserIds),
            inArray(reports.reportedUserId, createdUserIds)
          )
        );
      await db
        .delete(sessions)
        .where(
          or(
            inArray(sessions.initiatorId, createdUserIds),
            inArray(sessions.inviteeId, createdUserIds)
          )
        );
      await db.delete(users).where(inArray(users.id, createdUserIds));
    }
  }
});
