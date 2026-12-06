/**
 * Pure deterministic domain logic for DuetBooth Phase 8:
 * - Safety reporting validation & duplicate protection rules
 * - Account standing & restriction expiry evaluation
 * - Role-based moderation access control (RBAC) matrix
 * - Moderation action & report status transition validation
 * - Security & moderation audit metadata sanitization (zero secrets/PII)
 */

import {
  VALID_REPORT_CATEGORIES,
  REPORT_CATEGORY_LABELS,
  type ReportCategory,
} from './discovery.ts';

export { VALID_REPORT_CATEGORIES, REPORT_CATEGORY_LABELS, type ReportCategory };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const VALID_REPORT_TARGET_TYPES = [
  'profile',
  'connection',
  'session',
  'shared_media',
  'message',
  'feed_post',
  'post_comment',
  'privacy_violation',
  'other',
] as const;

export type ReportTargetType = (typeof VALID_REPORT_TARGET_TYPES)[number];

export const REPORT_TARGET_TYPE_LABELS: Record<ReportTargetType, string> = {
  profile: 'Profile',
  connection: 'Connection',
  session: 'Live Session',
  shared_media: 'Shared Media',
  message: 'Direct Message',
  feed_post: 'Feed Post',
  post_comment: 'Post Comment',
  privacy_violation: 'Privacy Violation',
  other: 'Other',
};

export const VALID_REPORT_STATUSES = [
  'open',
  'reviewing',
  'needs_more_review',
  'resolved',
  'dismissed',
] as const;

export type ReportStatus = (typeof VALID_REPORT_STATUSES)[number];

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  open: 'Open',
  reviewing: 'Under Review',
  needs_more_review: 'Additional Review',
  resolved: 'Resolved',
  dismissed: 'Dismissed',
};

export const VALID_ACCOUNT_STATUSES = [
  'active',
  'restricted',
  'suspended',
  'disabled',
  'deleted',
] as const;

export type AccountStatus = (typeof VALID_ACCOUNT_STATUSES)[number];

export const VALID_USER_ROLES = ['member', 'moderator', 'admin'] as const;

export type UserRole = (typeof VALID_USER_ROLES)[number];

export const VALID_MODERATION_ACTION_TYPES = [
  'dismiss_report',
  'mark_reviewed',
  'request_additional_review',
  'warning',
  'restrict_account',
  'suspend_account',
  'disable_account',
  'reinstate_account',
  'restrict_media',
  'restore_media',
  'revoke_share',
  'restrict_post',
  'restore_post',
  'restrict_comment',
  'restore_comment',
] as const;

export type ModerationActionType = (typeof VALID_MODERATION_ACTION_TYPES)[number];

export const MODERATION_ACTION_LABELS: Record<ModerationActionType, string> = {
  dismiss_report: 'Dismiss Report',
  mark_reviewed: 'Mark Under Review',
  request_additional_review: 'Request Additional Review',
  warning: 'Issue Account Warning',
  restrict_account: 'Temporarily Restrict Account',
  suspend_account: 'Suspend Account',
  disable_account: 'Permanently Disable Account',
  reinstate_account: 'Reinstate Account',
  restrict_media: 'Restrict Reported Media',
  restore_media: 'Restore Restricted Media',
  revoke_share: 'Revoke Photo Share Access',
  restrict_post: 'Restrict Reported Feed Post',
  restore_post: 'Restore Restricted Feed Post',
  restrict_comment: 'Restrict Reported Comment',
  restore_comment: 'Restore Restricted Comment',
};

export const CONSEQUENTIAL_MODERATION_ACTIONS = new Set<ModerationActionType>([
  'restrict_account',
  'suspend_account',
  'disable_account',
  'restrict_media',
  'revoke_share',
  'restrict_post',
  'restrict_comment',
]);

export const DUPLICATE_REPORT_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes for identical closed/recent spam
export const MIN_RESTRICTION_HOURS = 1;
export const MAX_RESTRICTION_HOURS = 720; // 30 days
export const MAX_MODERATION_REASON_LENGTH = 1000;
export const MAX_REPORT_DETAILS_LENGTH = 1000;

export interface ValidatedSafetyReportInput {
  targetType: ReportTargetType;
  category: ReportCategory;
  details: string;
  alsoBlock: boolean;
  sessionId: string | null;
  photoId: string | null;
  shareId: string | null;
  conversationId?: string | null;
  messageId?: string | null;
  postId?: string | null;
  commentId?: string | null;
}

export function validateSafetyReportInput(raw: unknown): {
  valid: boolean;
  value?: ValidatedSafetyReportInput;
  code?: string;
  error?: string;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, code: 'INVALID_REPORT', error: 'Invalid report payload.' };
  }

  const input = raw as Record<string, unknown>;

  if (
    typeof input.category !== 'string' ||
    !VALID_REPORT_CATEGORIES.includes(input.category as ReportCategory)
  ) {
    return {
      valid: false,
      code: 'INVALID_REPORT',
      error: 'Select a valid report category.',
    };
  }

  const rawTargetType = input.targetType ?? 'profile';
  if (
    typeof rawTargetType !== 'string' ||
    !VALID_REPORT_TARGET_TYPES.includes(rawTargetType as ReportTargetType)
  ) {
    return {
      valid: false,
      code: 'INVALID_REPORT',
      error: 'Select a valid report target type.',
    };
  }

  const rawDetails = input.details ?? '';
  if (typeof rawDetails !== 'string') {
    return {
      valid: false,
      code: 'INVALID_REPORT',
      error: 'Report details must be text.',
    };
  }

  const details = rawDetails.trim();
  if (details.length > MAX_REPORT_DETAILS_LENGTH) {
    return {
      valid: false,
      code: 'INVALID_REPORT',
      error: `Report details must be ${MAX_REPORT_DETAILS_LENGTH} characters or fewer.`,
    };
  }

  const parseOptionalUuid = (
    field: string,
    val: unknown
  ): { ok: true; id: string | null } | { ok: false; error: string } => {
    if (val === undefined || val === null || val === '') {
      return { ok: true, id: null };
    }
    if (typeof val !== 'string' || !UUID_RE.test(val.trim())) {
      return { ok: false, error: `${field} must be a valid UUID.` };
    }
    return { ok: true, id: val.trim().toLowerCase() };
  };

  const sessionCheck = parseOptionalUuid('sessionId', input.sessionId);
  if (!sessionCheck.ok) {
    return { valid: false, code: 'INVALID_REPORT', error: sessionCheck.error };
  }
  const photoCheck = parseOptionalUuid('photoId', input.photoId);
  if (!photoCheck.ok) {
    return { valid: false, code: 'INVALID_REPORT', error: photoCheck.error };
  }
  const shareCheck = parseOptionalUuid('shareId', input.shareId);
  if (!shareCheck.ok) {
    return { valid: false, code: 'INVALID_REPORT', error: shareCheck.error };
  }
  const conversationCheck = parseOptionalUuid('conversationId', input.conversationId);
  if (!conversationCheck.ok) {
    return { valid: false, code: 'INVALID_REPORT', error: conversationCheck.error };
  }
  const messageCheck = parseOptionalUuid('messageId', input.messageId);
  if (!messageCheck.ok) {
    return { valid: false, code: 'INVALID_REPORT', error: messageCheck.error };
  }
  const postCheck = parseOptionalUuid('postId', input.postId);
  if (!postCheck.ok) {
    return { valid: false, code: 'INVALID_REPORT', error: postCheck.error };
  }
  const commentCheck = parseOptionalUuid('commentId', input.commentId);
  if (!commentCheck.ok) {
    return { valid: false, code: 'INVALID_REPORT', error: commentCheck.error };
  }

  return {
    valid: true,
    value: {
      targetType: rawTargetType as ReportTargetType,
      category: input.category as ReportCategory,
      details,
      alsoBlock: input.alsoBlock === true,
      sessionId: sessionCheck.id,
      photoId: photoCheck.id,
      shareId: shareCheck.id,
      conversationId: conversationCheck.id,
      messageId: messageCheck.id,
      postId: postCheck.id,
      commentId: commentCheck.id,
    },
  };
}

/**
 * Checks whether an incoming report duplicates an already-open report for the
 * exact same reporter, target user, targetType, category, and linked evidence IDs.
 */
export function isDuplicateOpenReport(
  existing: {
    status: string;
    targetType: string;
    category: string;
    sessionId: string | null;
    photoId: string | null;
    shareId: string | null;
    createdAt: Date;
  },
  incoming: {
    targetType: ReportTargetType;
    category: ReportCategory;
    sessionId: string | null;
    photoId: string | null;
    shareId: string | null;
  },
  now = new Date()
): boolean {
  const sameSubject =
    existing.targetType === incoming.targetType &&
    existing.category === incoming.category &&
    (existing.sessionId ?? null) === (incoming.sessionId ?? null) &&
    (existing.photoId ?? null) === (incoming.photoId ?? null) &&
    (existing.shareId ?? null) === (incoming.shareId ?? null);

  if (!sameSubject) return false;

  if (
    existing.status === 'open' ||
    existing.status === 'reviewing' ||
    existing.status === 'needs_more_review'
  ) {
    return true;
  }

  // Also guard against rapid duplicate submissions within cooldown window
  return now.getTime() - existing.createdAt.getTime() < DUPLICATE_REPORT_COOLDOWN_MS;
}

export interface AccountStandingInput {
  accountStatus: string;
  restrictionExpiresAt: Date | null;
  ageVerified18Plus: boolean;
  ageVerificationStatus: string;
  onboardingCompleted: boolean;
}

export interface AccountStandingEvaluation {
  effectiveStatus: AccountStatus;
  restrictionExpired: boolean;
  canAuthenticate: boolean;
  canUseSocialAndSessions: boolean;
  canAccessPrivateGalleryRead: boolean;
  canUploadOrShareMedia: boolean;
  canDeleteOwnAccount: boolean;
  blockCode: string | null;
  blockReason: string | null;
}

/**
 * Deterministic backend policy evaluator for user standing.
 * - Underage-blocked accounts remain strictly barred from adult features.
 * - Suspended, disabled, and deleted accounts cannot authenticate or use any social/session/media endpoints.
 * - Temporarily restricted accounts auto-recover once restrictionExpiresAt passes.
 * - Active temporary restrictions block discovery, connection requests, sessions, uploads, and sharing,
 *   while allowing the user to view their standing (/api/me, /safety) or delete their own account.
 */
export function evaluateAccountStanding(
  input: AccountStandingInput,
  now = new Date()
): AccountStandingEvaluation {
  const rawStatus = VALID_ACCOUNT_STATUSES.includes(input.accountStatus as AccountStatus)
    ? (input.accountStatus as AccountStatus)
    : 'suspended';

  const restrictionExpired =
    rawStatus === 'restricted' &&
    input.restrictionExpiresAt !== null &&
    input.restrictionExpiresAt.getTime() <= now.getTime();

  const effectiveStatus: AccountStatus = restrictionExpired ? 'active' : rawStatus;

  if (
    effectiveStatus === 'suspended' ||
    effectiveStatus === 'disabled' ||
    effectiveStatus === 'deleted'
  ) {
    return {
      effectiveStatus,
      restrictionExpired: false,
      canAuthenticate: false,
      canUseSocialAndSessions: false,
      canAccessPrivateGalleryRead: false,
      canUploadOrShareMedia: false,
      canDeleteOwnAccount: false,
      blockCode:
        effectiveStatus === 'disabled'
          ? 'ACCOUNT_DISABLED'
          : effectiveStatus === 'suspended'
            ? 'ACCOUNT_SUSPENDED'
            : 'ACCOUNT_RESTRICTED',
      blockReason:
        effectiveStatus === 'disabled'
          ? 'This account has been permanently disabled due to a safety policy violation.'
          : 'This account is currently suspended and cannot access DuetBooth.',
    };
  }

  if (input.ageVerificationStatus === 'underage_blocked') {
    return {
      effectiveStatus,
      restrictionExpired,
      canAuthenticate: true,
      canUseSocialAndSessions: false,
      canAccessPrivateGalleryRead: false,
      canUploadOrShareMedia: false,
      canDeleteOwnAccount: true,
      blockCode: 'UNDERAGE_BLOCKED',
      blockReason: 'This account does not meet the eligibility requirement for this feature.',
    };
  }

  if (!input.ageVerified18Plus || !input.onboardingCompleted) {
    return {
      effectiveStatus,
      restrictionExpired,
      canAuthenticate: true,
      canUseSocialAndSessions: false,
      canAccessPrivateGalleryRead: false,
      canUploadOrShareMedia: false,
      canDeleteOwnAccount: true,
      blockCode: 'ONBOARDING_REQUIRED',
      blockReason: 'Complete your profile setup to access this feature.',
    };
  }

  if (effectiveStatus === 'restricted') {
    return {
      effectiveStatus,
      restrictionExpired: false,
      canAuthenticate: true,
      canUseSocialAndSessions: false,
      canAccessPrivateGalleryRead: true,
      canUploadOrShareMedia: false,
      canDeleteOwnAccount: true,
      blockCode: 'ACCOUNT_RESTRICTED',
      blockReason:
        'Your account is temporarily restricted from social discovery, sessions, uploads, and sharing.',
    };
  }

  return {
    effectiveStatus: 'active',
    restrictionExpired,
    canAuthenticate: true,
    canUseSocialAndSessions: true,
    canAccessPrivateGalleryRead: true,
    canUploadOrShareMedia: true,
    canDeleteOwnAccount: true,
    blockCode: null,
    blockReason: null,
  };
}

export function isStaffRole(role: string): role is 'moderator' | 'admin' {
  return role === 'moderator' || role === 'admin';
}

export function isAdminRole(role: string): role is 'admin' {
  return role === 'admin';
}

export interface ModerationPermissionCheck {
  allowed: boolean;
  code?: string;
  error?: string;
}

/**
 * Enforces strict server-side RBAC for moderation actions:
 * - Only active, 18+ verified staff ('moderator' | 'admin') may execute actions.
 * - Never allows self-moderation (actorUserId === targetUserId).
 * - Only 'admin' may permanently disable or reinstate a disabled account, or act on another moderator.
 * - Nobody may moderate an 'admin' account via standard moderation queue (prevents privilege abuse).
 */
export function evaluateModerationPermission(input: {
  actorUserId: string;
  actorRole: string;
  actorAccountStatus: string;
  actorAgeVerified18Plus: boolean;
  targetUserId: string;
  targetRole: string;
  actionType: ModerationActionType;
}): ModerationPermissionCheck {
  if (!isStaffRole(input.actorRole)) {
    return {
      allowed: false,
      code: 'MODERATION_FORBIDDEN',
      error: 'Moderator or administrator privileges are required.',
    };
  }

  if (input.actorAccountStatus !== 'active' || !input.actorAgeVerified18Plus) {
    return {
      allowed: false,
      code: 'MODERATION_FORBIDDEN',
      error: 'Active, verified staff standing is required for moderation actions.',
    };
  }

  if (input.actorUserId === input.targetUserId) {
    return {
      allowed: false,
      code: 'SELF_MODERATION_FORBIDDEN',
      error: 'You cannot execute moderation actions against your own account.',
    };
  }

  if (input.targetRole === 'admin') {
    return {
      allowed: false,
      code: 'TARGET_PROTECTED',
      error: 'Administrator accounts cannot be modified through the report queue.',
    };
  }

  if (input.targetRole === 'moderator' && input.actorRole !== 'admin') {
    return {
      allowed: false,
      code: 'ADMIN_REQUIRED',
      error: 'Only administrators may take moderation actions against moderator accounts.',
    };
  }

  if (input.actionType === 'disable_account' && input.actorRole !== 'admin') {
    return {
      allowed: false,
      code: 'ADMIN_REQUIRED',
      error: 'Only administrators can permanently disable an account.',
    };
  }

  return { allowed: true };
}

export interface ValidatedModerationActionInput {
  actionType: ModerationActionType;
  reason: string;
  resolutionNotes: string;
  durationHours: number | null;
  targetPhotoId: string | null;
  targetShareId: string | null;
  targetPostId?: string | null;
  targetCommentId?: string | null;
}

export function validateModerationActionInput(raw: unknown): {
  valid: boolean;
  value?: ValidatedModerationActionInput;
  code?: string;
  error?: string;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, code: 'INVALID_MODERATION_ACTION', error: 'Invalid action payload.' };
  }
  const input = raw as Record<string, unknown>;

  if (
    typeof input.actionType !== 'string' ||
    !VALID_MODERATION_ACTION_TYPES.includes(input.actionType as ModerationActionType)
  ) {
    return {
      valid: false,
      code: 'INVALID_MODERATION_ACTION',
      error: 'Unsupported moderation action type.',
    };
  }
  const actionType = input.actionType as ModerationActionType;

  if (typeof input.reason !== 'string' || !input.reason.trim()) {
    return {
      valid: false,
      code: 'REASON_REQUIRED',
      error: 'A clear moderation reason is required for auditability.',
    };
  }
  const reason = input.reason.trim();
  if (reason.length > MAX_MODERATION_REASON_LENGTH) {
    return {
      valid: false,
      code: 'INVALID_MODERATION_ACTION',
      error: `Moderation reason must be ${MAX_MODERATION_REASON_LENGTH} characters or fewer.`,
    };
  }

  const rawNotes = input.resolutionNotes ?? reason;
  if (typeof rawNotes !== 'string') {
    return {
      valid: false,
      code: 'INVALID_MODERATION_ACTION',
      error: 'Resolution notes must be text.',
    };
  }
  const resolutionNotes = rawNotes.trim();
  if (resolutionNotes.length > MAX_MODERATION_REASON_LENGTH) {
    return {
      valid: false,
      code: 'INVALID_MODERATION_ACTION',
      error: `Resolution notes must be ${MAX_MODERATION_REASON_LENGTH} characters or fewer.`,
    };
  }

  let durationHours: number | null = null;
  if (actionType === 'restrict_account') {
    const rawHours = input.durationHours ?? 24;
    if (
      typeof rawHours !== 'number' ||
      !Number.isFinite(rawHours) ||
      !Number.isInteger(rawHours) ||
      rawHours < MIN_RESTRICTION_HOURS ||
      rawHours > MAX_RESTRICTION_HOURS
    ) {
      return {
        valid: false,
        code: 'INVALID_DURATION',
        error: `Temporary restriction duration must be an integer between ${MIN_RESTRICTION_HOURS} and ${MAX_RESTRICTION_HOURS} hours.`,
      };
    }
    durationHours = rawHours;
  }

  const parseOptionalId = (val: unknown): { ok: true; id: string | null } | { ok: false } => {
    if (val === undefined || val === null || val === '') return { ok: true, id: null };
    if (typeof val !== 'string' || !UUID_RE.test(val.trim())) return { ok: false };
    return { ok: true, id: val.trim().toLowerCase() };
  };

  const photoParsed = parseOptionalId(input.targetPhotoId);
  if (!photoParsed.ok) {
    return {
      valid: false,
      code: 'INVALID_MODERATION_ACTION',
      error: 'targetPhotoId must be a valid UUID.',
    };
  }
  const shareParsed = parseOptionalId(input.targetShareId);
  if (!shareParsed.ok) {
    return {
      valid: false,
      code: 'INVALID_MODERATION_ACTION',
      error: 'targetShareId must be a valid UUID.',
    };
  }
  const postParsed = parseOptionalId(input.targetPostId);
  if (!postParsed.ok) {
    return {
      valid: false,
      code: 'INVALID_MODERATION_ACTION',
      error: 'targetPostId must be a valid UUID.',
    };
  }
  const commentParsed = parseOptionalId(input.targetCommentId);
  if (!commentParsed.ok) {
    return {
      valid: false,
      code: 'INVALID_MODERATION_ACTION',
      error: 'targetCommentId must be a valid UUID.',
    };
  }

  return {
    valid: true,
    value: {
      actionType,
      reason,
      resolutionNotes,
      durationHours,
      targetPhotoId: photoParsed.id,
      targetShareId: shareParsed.id,
      targetPostId: postParsed.id,
      targetCommentId: commentParsed.id,
    },
  };
}

export function deriveNextReportStatusForAction(actionType: ModerationActionType): ReportStatus {
  switch (actionType) {
    case 'dismiss_report':
      return 'dismissed';
    case 'mark_reviewed':
      return 'reviewing';
    case 'request_additional_review':
      return 'needs_more_review';
    case 'warning':
    case 'restrict_account':
    case 'suspend_account':
    case 'disable_account':
    case 'reinstate_account':
    case 'restrict_media':
    case 'restore_media':
    case 'revoke_share':
    case 'restrict_post':
    case 'restore_post':
    case 'restrict_comment':
    case 'restore_comment':
      return 'resolved';
  }
}

const SENSITIVE_KEY_RE =
  /token|secret|password|authorization|signed.?url|private.?key|service.?role|cookie|bearer|email|dob|birth/i;

/**
 * Strips sensitive keys, URLs with query tokens, and oversized values before
 * writing structured metadata into safety_audit_events.
 */
export function sanitizeAuditMetadata(
  input: Record<string, unknown> | undefined | null
): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {};
  }

  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(input)) {
    if (SENSITIVE_KEY_RE.test(key)) {
      continue;
    }
    if (val === undefined) continue;
    if (val === null || typeof val === 'boolean' || typeof val === 'number') {
      clean[key] = val;
      continue;
    }
    if (typeof val === 'string') {
      // Never log raw signed URLs or bearer strings inside values
      if (/https?:\/\/.*(token|sig|signature|key)=/i.test(val) || /^bearer\s+/i.test(val)) {
        clean[key] = '[redacted]';
      } else {
        clean[key] = val.slice(0, 240);
      }
      continue;
    }
    if (Array.isArray(val)) {
      clean[key] = val
        .slice(0, 12)
        .filter((item) => typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean')
        .map((item) => (typeof item === 'string' ? item.slice(0, 80) : item));
    }
  }
  return clean;
}

/**
 * Resolves the server-only list of bootstrap administrator emails from environment.
 * Client requests can NEVER pass or override this list.
 */
export function parseBootstrapAdminEmails(envValue: string | undefined): Set<string> {
  const raw = envValue?.trim();
  if (!raw) {
    return new Set<string>();
  }
  return new Set(
    raw
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter((entry) => entry.includes('@'))
  );
}
