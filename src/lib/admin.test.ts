import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_APP_VERSION,
  buildAdminSystemHealthReport,
  evaluateAdminAccess,
  evaluateAdminAccountActionPermission,
  evaluateAdminPasswordChangePermission,
  evaluateAdminRoleChangePermission,
  maskEmailForAdminDisplay,
  parseAnalyticsRange,
  parseDateQueryParam,
  parsePaginationParams,
  parseStatusFilter,
  validateAdminAccountActionInput,
  validateAdminPasswordChangeInput,
  validateAdminPasswordResetEmailInput,
  validateAdminReason,
  validateAdminRoleUpdateInput,
} from './admin.ts';
import { isAdminRole } from './safety.ts';

test('isAdminRole strictly grants admin only (never member or moderator)', () => {
  assert.equal(isAdminRole('admin'), true);
  assert.equal(isAdminRole('moderator'), false);
  assert.equal(isAdminRole('member'), false);
  assert.equal(isAdminRole('superadmin'), false);
});

test('evaluateAdminAccess enforces active, 18+, onboarded admin standing', () => {
  assert.equal(evaluateAdminAccess(null).statusCode, 401);

  const member = evaluateAdminAccess({
    role: 'member',
    accountStatus: 'active',
    ageVerified18Plus: true,
    onboardingCompleted: true,
  });
  assert.equal(member.allowed, false);
  assert.equal(member.code, 'ADMIN_FORBIDDEN');

  const moderator = evaluateAdminAccess({
    role: 'moderator',
    accountStatus: 'active',
    ageVerified18Plus: true,
    onboardingCompleted: true,
  });
  assert.equal(moderator.allowed, false);
  assert.equal(moderator.code, 'ADMIN_FORBIDDEN');

  const restrictedAdmin = evaluateAdminAccess({
    role: 'admin',
    accountStatus: 'restricted',
    ageVerified18Plus: true,
    onboardingCompleted: true,
  });
  assert.equal(restrictedAdmin.allowed, false);

  const underageAdmin = evaluateAdminAccess({
    role: 'admin',
    accountStatus: 'active',
    ageVerified18Plus: false,
    ageVerificationStatus: 'underage_blocked',
    onboardingCompleted: true,
  });
  assert.equal(underageAdmin.allowed, false);

  const validAdmin = evaluateAdminAccess({
    role: 'admin',
    accountStatus: 'active',
    ageVerified18Plus: true,
    ageVerificationStatus: 'verified_adult',
    onboardingCompleted: true,
  });
  assert.equal(validAdmin.allowed, true);
});

test('evaluateAdminRoleChangePermission blocks self-change, non-admins, and removing last active admin', () => {
  const selfPromote = evaluateAdminRoleChangePermission({
    actorUserId: 'u-1',
    actorRole: 'admin',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'u-1',
    targetCurrentRole: 'admin',
    targetAccountStatus: 'active',
    nextRole: 'member',
    activeAdminCount: 2,
  });
  assert.equal(selfPromote.allowed, false);
  assert.equal(selfPromote.code, 'SELF_ROLE_CHANGE_FORBIDDEN');

  const modAttempt = evaluateAdminRoleChangePermission({
    actorUserId: 'mod-1',
    actorRole: 'moderator',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'u-2',
    targetCurrentRole: 'member',
    targetAccountStatus: 'active',
    nextRole: 'admin',
    activeAdminCount: 1,
  });
  assert.equal(modAttempt.allowed, false);
  assert.equal(modAttempt.code, 'ADMIN_FORBIDDEN');

  const lastAdminDemote = evaluateAdminRoleChangePermission({
    actorUserId: 'admin-actor',
    actorRole: 'admin',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'last-admin',
    targetCurrentRole: 'admin',
    targetAccountStatus: 'active',
    nextRole: 'moderator',
    activeAdminCount: 1,
  });
  assert.equal(lastAdminDemote.allowed, false);
  assert.equal(lastAdminDemote.statusCode, 409);
  assert.equal(lastAdminDemote.code, 'LAST_ADMIN_PROTECTED');

  const underagePromote = evaluateAdminRoleChangePermission({
    actorUserId: 'admin-1',
    actorRole: 'admin',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'u-minor',
    targetCurrentRole: 'member',
    targetAccountStatus: 'active',
    targetAgeVerificationStatus: 'underage_blocked',
    nextRole: 'moderator',
    activeAdminCount: 2,
  });
  assert.equal(underagePromote.allowed, false);
  assert.equal(underagePromote.code, 'UNDERAGE_ROLE_FORBIDDEN');

  const allowedDemote = evaluateAdminRoleChangePermission({
    actorUserId: 'admin-1',
    actorRole: 'admin',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'admin-2',
    targetCurrentRole: 'admin',
    targetAccountStatus: 'active',
    nextRole: 'moderator',
    activeAdminCount: 2,
  });
  assert.equal(allowedDemote.allowed, true);
});

test('evaluateAdminAccountActionPermission enforces self-protection, last-admin protection, and 18+ restore rules', () => {
  const selfDisable = evaluateAdminAccountActionPermission({
    actorUserId: 'admin-1',
    actorRole: 'admin',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'admin-1',
    targetRole: 'admin',
    targetAccountStatus: 'active',
    targetAgeVerificationStatus: 'verified_adult',
    action: 'disable_account',
    activeAdminCount: 2,
  });
  assert.equal(selfDisable.allowed, false);
  assert.equal(selfDisable.code, 'SELF_ACTION_FORBIDDEN');

  const lastAdminDisable = evaluateAdminAccountActionPermission({
    actorUserId: 'admin-other',
    actorRole: 'admin',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'only-admin',
    targetRole: 'admin',
    targetAccountStatus: 'active',
    targetAgeVerificationStatus: 'verified_adult',
    action: 'disable_account',
    activeAdminCount: 1,
  });
  assert.equal(lastAdminDisable.allowed, false);
  assert.equal(lastAdminDisable.code, 'LAST_ADMIN_PROTECTED');

  const underageRestore = evaluateAdminAccountActionPermission({
    actorUserId: 'admin-1',
    actorRole: 'admin',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'u-underage',
    targetRole: 'member',
    targetAccountStatus: 'disabled',
    targetAgeVerificationStatus: 'underage_blocked',
    action: 'restore_account',
    activeAdminCount: 2,
  });
  assert.equal(underageRestore.allowed, false);
  assert.equal(underageRestore.code, 'UNDERAGE_RESTORE_FORBIDDEN');

  const deletedRestore = evaluateAdminAccountActionPermission({
    actorUserId: 'admin-1',
    actorRole: 'admin',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'u-deleted',
    targetRole: 'member',
    targetAccountStatus: 'deleted',
    targetAgeVerificationStatus: 'verified_adult',
    action: 'restore_account',
    activeAdminCount: 2,
  });
  assert.equal(deletedRestore.allowed, false);
  assert.equal(deletedRestore.code, 'RESTORE_NOT_ELIGIBLE');

  const validRestore = evaluateAdminAccountActionPermission({
    actorUserId: 'admin-1',
    actorRole: 'admin',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'u-disabled',
    targetRole: 'member',
    targetAccountStatus: 'disabled',
    targetAgeVerificationStatus: 'verified_adult',
    action: 'restore_account',
    activeAdminCount: 2,
  });
  assert.equal(validRestore.allowed, true);
});

test('validators and parsers enforce clean inputs and safe defaults', () => {
  assert.equal(validateAdminReason('').valid, false);
  assert.equal(validateAdminReason('no').valid, false);
  assert.equal(validateAdminReason('Policy violation confirmed').valid, true);

  assert.equal(validateAdminAccountActionInput({}).valid, false);
  assert.equal(
    validateAdminAccountActionInput({ reason: 'Account compromised; temporary lock' }).valid,
    true
  );

  assert.equal(validateAdminRoleUpdateInput({ role: 'superadmin', reason: 'Invalid role' }).valid, false);
  assert.equal(validateAdminRoleUpdateInput({ role: 'moderator', reason: '' }).valid, false);
  assert.equal(
    validateAdminRoleUpdateInput({ role: 'moderator', reason: 'Trusted safety reviewer' }).valid,
    true
  );

  assert.equal(maskEmailForAdminDisplay('alex.rivera@example.com'), 'al***@example.com');
  assert.equal(maskEmailForAdminDisplay('a@b.co'), 'a***@b.co');
  assert.equal(maskEmailForAdminDisplay('invalid'), 'unavailable');

  assert.deepEqual(parsePaginationParams({ page: '-2', pageSize: '500' }), {
    page: 1,
    pageSize: 50,
    offset: 0,
  });
  assert.deepEqual(parsePaginationParams({ page: '3', pageSize: '15' }), {
    page: 3,
    pageSize: 15,
    offset: 30,
  });

  assert.deepEqual(parseAnalyticsRange('7d'), { range: '7d', days: 7 });
  assert.deepEqual(parseAnalyticsRange('90d'), { range: '90d', days: 90 });
  assert.deepEqual(parseAnalyticsRange('invalid'), { range: '30d', days: 30 });

  assert.equal(parseStatusFilter('disabled'), 'disabled');
  assert.equal(parseStatusFilter('nonexistent'), 'all');

  const start = parseDateQueryParam('2026-11-01', false);
  const end = parseDateQueryParam('2026-11-01', true);
  assert.ok(start && end && end.getTime() > start.getTime());
  assert.equal(parseDateQueryParam('not-a-date'), null);
});

test('buildAdminSystemHealthReport outputs safe statuses without secrets', () => {
  const report = buildAdminSystemHealthReport({
    databaseReachable: true,
    databaseLatencyMs: 12.4,
    signalingAttached: true,
    signalingStats: { connectedUsers: 4, activeRooms: 2 },
    firebaseProjectConfigured: true,
    storageProvider: 'supabase',
    storageConfigured: true,
    storageBucketVerified: true,
    readinessStatus: 'ready',
    checkedAt: new Date('2026-12-05T12:00:00.000Z'),
  });

  assert.equal(report.overallStatus, 'operational');
  assert.equal(report.appVersion, ADMIN_APP_VERSION);
  assert.equal(report.services.length, 5);

  const serialized = JSON.stringify(report).toLowerCase();
  assert.equal(serialized.includes('password'), false);
  assert.equal(serialized.includes('secret'), false);
  assert.equal(serialized.includes('service_role'), false);

  const degraded = buildAdminSystemHealthReport({
    databaseReachable: false,
    databaseLatencyMs: null,
    signalingAttached: true,
    signalingStats: { connectedUsers: 0, activeRooms: 0 },
    firebaseProjectConfigured: true,
    storageProvider: 'unconfigured',
    storageConfigured: false,
    storageBucketVerified: null,
    readinessStatus: 'misconfigured',
  });
  assert.equal(degraded.overallStatus, 'unavailable');
});

test('validateAdminPasswordChangeInput enforces length, non-whitespace, and required reason', () => {
  assert.equal(validateAdminPasswordChangeInput({}).valid, false);
  assert.equal(
    validateAdminPasswordChangeInput({ newPassword: 'short', reason: 'User requested reset' }).valid,
    false
  );
  assert.equal(
    validateAdminPasswordChangeInput({ newPassword: '        ', reason: 'Whitespace password' }).valid,
    false
  );
  assert.equal(
    validateAdminPasswordChangeInput({ newPassword: 'ValidPass123!', reason: '' }).valid,
    false
  );
  assert.equal(
    validateAdminPasswordChangeInput({
      newPassword: 'a'.repeat(129),
      reason: 'Exceeds max length',
    }).valid,
    false
  );

  const validDefault = validateAdminPasswordChangeInput({
    newPassword: 'StrongTempPass!2026',
    reason: 'Account recovery verified via support ticket',
  });
  assert.equal(validDefault.valid, true);
  assert.equal(validDefault.value?.newPassword, 'StrongTempPass!2026');
  assert.equal(validDefault.value?.revokeSessions, true);

  const keepSessions = validateAdminPasswordChangeInput({
    newPassword: 'StrongTempPass!2026',
    reason: 'Scheduled credential rotation',
    revokeSessions: false,
  });
  assert.equal(keepSessions.valid, true);
  assert.equal(keepSessions.value?.revokeSessions, false);
});

test('validateAdminPasswordResetEmailInput requires a valid administrative reason', () => {
  assert.equal(validateAdminPasswordResetEmailInput(null).valid, false);
  assert.equal(validateAdminPasswordResetEmailInput({}).valid, false);
  assert.equal(validateAdminPasswordResetEmailInput({ reason: 'ok' }).valid, false);

  const valid = validateAdminPasswordResetEmailInput({
    reason: '  User requested password recovery email via support  ',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.value?.reason, 'User requested password recovery email via support');
});

test('evaluateAdminPasswordChangePermission blocks non-admins, deleted accounts, and peer admins while allowing members and self', () => {
  const modAttempt = evaluateAdminPasswordChangePermission({
    actorUserId: 'mod-1',
    actorRole: 'moderator',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'member-1',
    targetRole: 'member',
    targetAccountStatus: 'active',
  });
  assert.equal(modAttempt.allowed, false);
  assert.equal(modAttempt.code, 'ADMIN_FORBIDDEN');

  const deletedTarget = evaluateAdminPasswordChangePermission({
    actorUserId: 'admin-1',
    actorRole: 'admin',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'member-del',
    targetRole: 'member',
    targetAccountStatus: 'deleted',
  });
  assert.equal(deletedTarget.allowed, false);
  assert.equal(deletedTarget.code, 'ACCOUNT_DELETED');

  const peerAdmin = evaluateAdminPasswordChangePermission({
    actorUserId: 'admin-1',
    actorRole: 'admin',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'admin-2',
    targetRole: 'admin',
    targetAccountStatus: 'active',
  });
  assert.equal(peerAdmin.allowed, false);
  assert.equal(peerAdmin.code, 'PEER_ADMIN_PASSWORD_FORBIDDEN');

  const memberAllowed = evaluateAdminPasswordChangePermission({
    actorUserId: 'admin-1',
    actorRole: 'admin',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'member-1',
    targetRole: 'member',
    targetAccountStatus: 'active',
  });
  assert.equal(memberAllowed.allowed, true);

  const selfAllowed = evaluateAdminPasswordChangePermission({
    actorUserId: 'admin-1',
    actorRole: 'admin',
    actorAccountStatus: 'active',
    actorAgeVerified18Plus: true,
    targetUserId: 'admin-1',
    targetRole: 'admin',
    targetAccountStatus: 'active',
  });
  assert.equal(selfAllowed.allowed, true);
});

