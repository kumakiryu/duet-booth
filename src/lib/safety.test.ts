import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DUPLICATE_REPORT_COOLDOWN_MS,
  deriveNextReportStatusForAction,
  evaluateAccountStanding,
  evaluateModerationPermission,
  isDuplicateOpenReport,
  parseBootstrapAdminEmails,
  sanitizeAuditMetadata,
  validateModerationActionInput,
  validateSafetyReportInput,
} from './safety.ts';

describe('Phase 8 Safety, Moderation & Audit Domain Logic', () => {
  it('validates safety reports across all target types, categories, and optional evidence UUIDs', () => {
    const validSessionReport = validateSafetyReportInput({
      targetType: 'session',
      category: 'privacy_violation',
      details: 'Attempted unauthorized screen recording during booth session.',
      alsoBlock: true,
      sessionId: '11111111-1111-4111-8111-111111111111',
    });
    assert.equal(validSessionReport.valid, true);
    assert.equal(validSessionReport.value?.targetType, 'session');
    assert.equal(validSessionReport.value?.category, 'privacy_violation');
    assert.equal(validSessionReport.value?.sessionId, '11111111-1111-4111-8111-111111111111');
    assert.equal(validSessionReport.value?.alsoBlock, true);

    const invalidTarget = validateSafetyReportInput({
      targetType: 'unknown_target',
      category: 'harassment',
    });
    assert.equal(invalidTarget.valid, false);

    const invalidUuid = validateSafetyReportInput({
      targetType: 'shared_media',
      category: 'non_consensual_sharing',
      photoId: 'not-a-uuid',
    });
    assert.equal(invalidUuid.valid, false);

    const overlongDetails = validateSafetyReportInput({
      targetType: 'profile',
      category: 'spam',
      details: 'x'.repeat(1001),
    });
    assert.equal(overlongDetails.valid, false);
  });

  it('detects duplicate open reports and rapid resubmissions while allowing distinct evidence reports', () => {
    const now = new Date('2026-11-28T10:00:00Z');
    const existingOpen = {
      status: 'open',
      targetType: 'shared_media',
      category: 'non_consensual_sharing',
      sessionId: null,
      photoId: '22222222-2222-4222-8222-222222222222',
      shareId: '33333333-3333-4333-8333-333333333333',
      createdAt: new Date(now.getTime() - 60 * 60 * 1000),
    };

    assert.equal(
      isDuplicateOpenReport(
        existingOpen,
        {
          targetType: 'shared_media',
          category: 'non_consensual_sharing',
          sessionId: null,
          photoId: '22222222-2222-4222-8222-222222222222',
          shareId: '33333333-3333-4333-8333-333333333333',
        },
        now
      ),
      true
    );

    // Different photo evidence is not a duplicate
    assert.equal(
      isDuplicateOpenReport(
        existingOpen,
        {
          targetType: 'shared_media',
          category: 'non_consensual_sharing',
          sessionId: null,
          photoId: '44444444-4444-4444-8444-444444444444',
          shareId: null,
        },
        now
      ),
      false
    );

    // Dismissed report within cooldown window is blocked, but allowed after cooldown
    const dismissedRecent = {
      ...existingOpen,
      status: 'dismissed',
      createdAt: new Date(now.getTime() - DUPLICATE_REPORT_COOLDOWN_MS + 60_000),
    };
    assert.equal(
      isDuplicateOpenReport(
        dismissedRecent,
        {
          targetType: 'shared_media',
          category: 'non_consensual_sharing',
          sessionId: null,
          photoId: '22222222-2222-4222-8222-222222222222',
          shareId: '33333333-3333-4333-8333-333333333333',
        },
        now
      ),
      true
    );

    const dismissedOld = {
      ...existingOpen,
      status: 'dismissed',
      createdAt: new Date(now.getTime() - DUPLICATE_REPORT_COOLDOWN_MS - 1_000),
    };
    assert.equal(
      isDuplicateOpenReport(
        dismissedOld,
        {
          targetType: 'shared_media',
          category: 'non_consensual_sharing',
          sessionId: null,
          photoId: '22222222-2222-4222-8222-222222222222',
          shareId: '33333333-3333-4333-8333-333333333333',
        },
        now
      ),
      false
    );
  });

  it('enforces account standing across active, restricted (with expiry), suspended, disabled, and underage accounts', () => {
    const now = new Date('2026-11-28T10:00:00Z');

    const active = evaluateAccountStanding(
      {
        accountStatus: 'active',
        restrictionExpiresAt: null,
        ageVerified18Plus: true,
        ageVerificationStatus: 'verified_18_plus',
        onboardingCompleted: true,
      },
      now
    );
    assert.equal(active.canAuthenticate, true);
    assert.equal(active.canUseSocialAndSessions, true);
    assert.equal(active.canUploadOrShareMedia, true);

    const restrictedActive = evaluateAccountStanding(
      {
        accountStatus: 'restricted',
        restrictionExpiresAt: new Date(now.getTime() + 3600_000),
        ageVerified18Plus: true,
        ageVerificationStatus: 'verified_18_plus',
        onboardingCompleted: true,
      },
      now
    );
    assert.equal(restrictedActive.effectiveStatus, 'restricted');
    assert.equal(restrictedActive.canAuthenticate, true);
    assert.equal(restrictedActive.canUseSocialAndSessions, false);
    assert.equal(restrictedActive.canUploadOrShareMedia, false);
    assert.equal(restrictedActive.canDeleteOwnAccount, true);
    assert.equal(restrictedActive.blockCode, 'ACCOUNT_RESTRICTED');

    const restrictedExpired = evaluateAccountStanding(
      {
        accountStatus: 'restricted',
        restrictionExpiresAt: new Date(now.getTime() - 1000),
        ageVerified18Plus: true,
        ageVerificationStatus: 'verified_18_plus',
        onboardingCompleted: true,
      },
      now
    );
    assert.equal(restrictedExpired.effectiveStatus, 'active');
    assert.equal(restrictedExpired.restrictionExpired, true);
    assert.equal(restrictedExpired.canUseSocialAndSessions, true);

    const suspended = evaluateAccountStanding(
      {
        accountStatus: 'suspended',
        restrictionExpiresAt: null,
        ageVerified18Plus: true,
        ageVerificationStatus: 'verified_18_plus',
        onboardingCompleted: true,
      },
      now
    );
    assert.equal(suspended.canAuthenticate, false);
    assert.equal(suspended.blockCode, 'ACCOUNT_SUSPENDED');

    const disabled = evaluateAccountStanding(
      {
        accountStatus: 'disabled',
        restrictionExpiresAt: null,
        ageVerified18Plus: true,
        ageVerificationStatus: 'verified_18_plus',
        onboardingCompleted: true,
      },
      now
    );
    assert.equal(disabled.canAuthenticate, false);
    assert.equal(disabled.blockCode, 'ACCOUNT_DISABLED');

    const underage = evaluateAccountStanding(
      {
        accountStatus: 'active',
        restrictionExpiresAt: null,
        ageVerified18Plus: false,
        ageVerificationStatus: 'underage_blocked',
        onboardingCompleted: false,
      },
      now
    );
    assert.equal(underage.canUseSocialAndSessions, false);
    assert.equal(underage.blockCode, 'UNDERAGE_BLOCKED');
  });

  it('enforces strict moderation RBAC (blocks members, self-moderation, admin targeting, and non-admin permanent disable)', () => {
    const memberAttempt = evaluateModerationPermission({
      actorUserId: 'u1',
      actorRole: 'member',
      actorAccountStatus: 'active',
      actorAgeVerified18Plus: true,
      targetUserId: 'u2',
      targetRole: 'member',
      actionType: 'warning',
    });
    assert.equal(memberAttempt.allowed, false);
    assert.equal(memberAttempt.code, 'MODERATION_FORBIDDEN');

    const selfAttempt = evaluateModerationPermission({
      actorUserId: 'u1',
      actorRole: 'admin',
      actorAccountStatus: 'active',
      actorAgeVerified18Plus: true,
      targetUserId: 'u1',
      targetRole: 'admin',
      actionType: 'warning',
    });
    assert.equal(selfAttempt.allowed, false);
    assert.equal(selfAttempt.code, 'SELF_MODERATION_FORBIDDEN');

    const modDisableAttempt = evaluateModerationPermission({
      actorUserId: 'mod1',
      actorRole: 'moderator',
      actorAccountStatus: 'active',
      actorAgeVerified18Plus: true,
      targetUserId: 'u2',
      targetRole: 'member',
      actionType: 'disable_account',
    });
    assert.equal(modDisableAttempt.allowed, false);
    assert.equal(modDisableAttempt.code, 'ADMIN_REQUIRED');

    const modTargetAdmin = evaluateModerationPermission({
      actorUserId: 'mod1',
      actorRole: 'moderator',
      actorAccountStatus: 'active',
      actorAgeVerified18Plus: true,
      targetUserId: 'adm1',
      targetRole: 'admin',
      actionType: 'suspend_account',
    });
    assert.equal(modTargetAdmin.allowed, false);
    assert.equal(modTargetAdmin.code, 'TARGET_PROTECTED');

    const modValid = evaluateModerationPermission({
      actorUserId: 'mod1',
      actorRole: 'moderator',
      actorAccountStatus: 'active',
      actorAgeVerified18Plus: true,
      targetUserId: 'u2',
      targetRole: 'member',
      actionType: 'restrict_account',
    });
    assert.equal(modValid.allowed, true);

    const adminDisableValid = evaluateModerationPermission({
      actorUserId: 'adm1',
      actorRole: 'admin',
      actorAccountStatus: 'active',
      actorAgeVerified18Plus: true,
      targetUserId: 'u2',
      targetRole: 'member',
      actionType: 'disable_account',
    });
    assert.equal(adminDisableValid.allowed, true);
  });

  it('validates moderation actions and derives report statuses accurately', () => {
    const missingReason = validateModerationActionInput({
      actionType: 'warning',
      reason: '   ',
    });
    assert.equal(missingReason.valid, false);
    assert.equal(missingReason.code, 'REASON_REQUIRED');

    const badDuration = validateModerationActionInput({
      actionType: 'restrict_account',
      reason: 'Repeated unsolicited invites.',
      durationHours: 9999,
    });
    assert.equal(badDuration.valid, false);
    assert.equal(badDuration.code, 'INVALID_DURATION');

    const validRestrict = validateModerationActionInput({
      actionType: 'restrict_account',
      reason: 'Temporary 48h cooldown after verified harassment report.',
      durationHours: 48,
    });
    assert.equal(validRestrict.valid, true);
    assert.equal(validRestrict.value?.durationHours, 48);

    assert.equal(deriveNextReportStatusForAction('dismiss_report'), 'dismissed');
    assert.equal(deriveNextReportStatusForAction('mark_reviewed'), 'reviewing');
    assert.equal(deriveNextReportStatusForAction('request_additional_review'), 'needs_more_review');
    assert.equal(deriveNextReportStatusForAction('restrict_media'), 'resolved');
  });

  it('sanitizes audit metadata to guarantee zero secrets, tokens, emails, DOBs, or signed URLs leak', () => {
    const sanitized = sanitizeAuditMetadata({
      category: 'harassment',
      alsoBlock: true,
      durationHours: 24,
      idToken: 'eyJhbGciOi...',
      authorization: 'Bearer super-secret',
      signedUrl: 'https://storage.example/object?token=abc',
      serviceRoleKey: 'sb_secret_123',
      email: 'user@example.com',
      dateOfBirth: '1995-05-05',
      note: 'https://storage.example/file?sig=12345',
      bearerLeak: 'Bearer abcdef',
      summary: 'Bearer abcdef',
      tags: ['safe', 42, true],
    });

    assert.equal(sanitized.category, 'harassment');
    assert.equal(sanitized.alsoBlock, true);
    assert.equal(sanitized.durationHours, 24);
    assert.equal('idToken' in sanitized, false);
    assert.equal('authorization' in sanitized, false);
    assert.equal('signedUrl' in sanitized, false);
    assert.equal('serviceRoleKey' in sanitized, false);
    assert.equal('email' in sanitized, false);
    assert.equal('dateOfBirth' in sanitized, false);
    assert.equal('bearerLeak' in sanitized, false);
    assert.equal(sanitized.note, '[redacted]');
    assert.equal(sanitized.summary, '[redacted]');
    assert.deepEqual(sanitized.tags, ['safe', 42, true]);
  });

  it('parses server-only bootstrap admin emails cleanly', () => {
    const empty = parseBootstrapAdminEmails(undefined);
    assert.equal(empty.size, 0);

    const parsed = parseBootstrapAdminEmails('Admin@Example.com, mod@duetbooth.app, invalid');
    assert.equal(parsed.has('admin@example.com'), true);
    assert.equal(parsed.has('mod@duetbooth.app'), true);
    assert.equal(parsed.has('invalid'), false);
  });
});
