/**
 * Pure deterministic domain logic for DuetBooth Phase 15:
 * Admin Dashboard & Platform Management (v1.5.0)
 *
 * - Strict administrator-only RBAC evaluation (moderators are excluded)
 * - Role change validation & last-active-admin protection
 * - Account disable / restore eligibility validation (preserving 18+ enforcement)
 * - Pagination, search, date-range, and reason validation
 * - Safe email masking & secret-free system health report shaping
 */

import {
  VALID_ACCOUNT_STATUSES,
  VALID_USER_ROLES,
  isAdminRole,
  type AccountStatus,
  type UserRole,
} from './safety.ts';

export const ADMIN_APP_VERSION = '1.5.0';

export const VALID_ADMIN_ANALYTICS_RANGES = ['7d', '30d', '90d'] as const;
export type AdminAnalyticsRange = (typeof VALID_ADMIN_ANALYTICS_RANGES)[number];

export const VALID_ADMIN_USER_STATUS_FILTERS = [
  'all',
  ...VALID_ACCOUNT_STATUSES,
] as const;
export type AdminUserStatusFilter = (typeof VALID_ADMIN_USER_STATUS_FILTERS)[number];

export const VALID_ADMIN_USER_ACTIONS = [
  'disable_account',
  'restore_account',
] as const;
export type AdminUserAction = (typeof VALID_ADMIN_USER_ACTIONS)[number];

export const VALID_ADMIN_AUDIT_OUTCOMES = [
  'all',
  'allowed',
  'denied',
  'completed',
] as const;
export type AdminAuditOutcomeFilter = (typeof VALID_ADMIN_AUDIT_OUTCOMES)[number];

export const MIN_ADMIN_REASON_LENGTH = 3;
export const MAX_ADMIN_REASON_LENGTH = 1000;
export const MIN_ADMIN_PASSWORD_LENGTH = 8;
export const MAX_ADMIN_PASSWORD_LENGTH = 128;

export type AdminHealthStatus =
  | 'operational'
  | 'degraded'
  | 'unavailable'
  | 'not_configured'
  | 'unknown';

export interface AdminHealthServiceItem {
  id: 'backend_api' | 'database' | 'websocket' | 'firebase_auth' | 'storage';
  name: string;
  status: AdminHealthStatus;
  summary: string;
  metrics?: Record<string, number | string | boolean>;
}

export interface AdminSystemHealthReport {
  overallStatus: AdminHealthStatus;
  appVersion: string;
  checkedAt: string;
  readinessStatus: 'ready' | 'degraded' | 'misconfigured';
  services: AdminHealthServiceItem[];
}

export interface AdminAccessContext {
  role: string;
  accountStatus: string;
  ageVerified18Plus: boolean;
  ageVerificationStatus?: string;
  onboardingCompleted: boolean;
}

export interface AdminPolicyDecision {
  allowed: boolean;
  statusCode?: number;
  code?: string;
  error?: string;
}

/**
 * Evaluates whether a server-verified user context may access `/api/admin/*` endpoints.
 * Moderators are strictly excluded; restricted, disabled, suspended, deleted, or
 * non-18+/non-onboarded accounts are strictly rejected.
 */
export function evaluateAdminAccess(user: AdminAccessContext | null | undefined): AdminPolicyDecision {
  if (!user) {
    return {
      allowed: false,
      statusCode: 401,
      code: 'UNAUTHORIZED',
      error: 'Authentication required.',
    };
  }
  if (!isAdminRole(user.role)) {
    return {
      allowed: false,
      statusCode: 403,
      code: 'ADMIN_FORBIDDEN',
      error: 'Restricted area. Authorized administrator role is required.',
    };
  }
  if (user.accountStatus !== 'active') {
    return {
      allowed: false,
      statusCode: 403,
      code: 'ADMIN_FORBIDDEN',
      error: 'Active administrator standing is required.',
    };
  }
  if (
    user.ageVerificationStatus === 'underage_blocked' ||
    !user.ageVerified18Plus ||
    !user.onboardingCompleted
  ) {
    return {
      allowed: false,
      statusCode: 403,
      code: 'ADMIN_FORBIDDEN',
      error: 'Verified 18+ onboarded administrator standing is required.',
    };
  }
  return { allowed: true };
}

/**
 * Masks an account email for administrative table views so full personal emails
 * are not needlessly exposed in list responses.
 */
export function maskEmailForAdminDisplay(email: string | null | undefined): string {
  if (!email || typeof email !== 'string') return 'unavailable';
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0 || atIndex === trimmed.length - 1) {
    return 'unavailable';
  }
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const visiblePrefix = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${visiblePrefix}***@${domain}`;
}

export function validateAdminReason(raw: unknown): {
  valid: boolean;
  reason?: string;
  code?: string;
  error?: string;
} {
  if (typeof raw !== 'string') {
    return {
      valid: false,
      code: 'REASON_REQUIRED',
      error: 'An administrative reason is required for auditability.',
    };
  }
  const trimmed = raw.trim();
  if (trimmed.length < MIN_ADMIN_REASON_LENGTH) {
    return {
      valid: false,
      code: 'REASON_REQUIRED',
      error: `Provide a clear administrative reason (at least ${MIN_ADMIN_REASON_LENGTH} characters).`,
    };
  }
  if (trimmed.length > MAX_ADMIN_REASON_LENGTH) {
    return {
      valid: false,
      code: 'INVALID_REASON',
      error: `Administrative reason must be ${MAX_ADMIN_REASON_LENGTH} characters or fewer.`,
    };
  }
  return { valid: true, reason: trimmed };
}

export function validateAdminAccountActionInput(raw: unknown): {
  valid: boolean;
  value?: { reason: string };
  code?: string;
  error?: string;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      valid: false,
      code: 'INVALID_PAYLOAD',
      error: 'Invalid administrative action payload.',
    };
  }
  const body = raw as Record<string, unknown>;
  const reasonCheck = validateAdminReason(body.reason);
  if (!reasonCheck.valid || !reasonCheck.reason) {
    return {
      valid: false,
      code: reasonCheck.code,
      error: reasonCheck.error,
    };
  }
  return { valid: true, value: { reason: reasonCheck.reason } };
}

export function validateAdminRoleUpdateInput(raw: unknown): {
  valid: boolean;
  value?: { nextRole: UserRole; reason: string };
  code?: string;
  error?: string;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      valid: false,
      code: 'INVALID_PAYLOAD',
      error: 'Invalid role assignment payload.',
    };
  }
  const body = raw as Record<string, unknown>;
  if (
    typeof body.role !== 'string' ||
    !VALID_USER_ROLES.includes(body.role as UserRole)
  ) {
    return {
      valid: false,
      code: 'INVALID_ROLE',
      error: 'Role must be one of: member, moderator, admin.',
    };
  }
  const reasonCheck = validateAdminReason(body.reason);
  if (!reasonCheck.valid || !reasonCheck.reason) {
    return {
      valid: false,
      code: reasonCheck.code,
      error: reasonCheck.error,
    };
  }
  return {
    valid: true,
    value: {
      nextRole: body.role as UserRole,
      reason: reasonCheck.reason,
    },
  };
}

export function validateAdminPasswordChangeInput(raw: unknown): {
  valid: boolean;
  value?: { newPassword: string; reason: string; revokeSessions: boolean };
  code?: string;
  error?: string;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      valid: false,
      code: 'INVALID_PAYLOAD',
      error: 'Invalid password change payload.',
    };
  }
  const body = raw as Record<string, unknown>;
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
  if (newPassword.length < MIN_ADMIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      code: 'WEAK_PASSWORD',
      error: `New password must be at least ${MIN_ADMIN_PASSWORD_LENGTH} characters long.`,
    };
  }
  if (newPassword.length > MAX_ADMIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      code: 'INVALID_PASSWORD',
      error: `New password must be ${MAX_ADMIN_PASSWORD_LENGTH} characters or fewer.`,
    };
  }
  if (!newPassword.trim()) {
    return {
      valid: false,
      code: 'WEAK_PASSWORD',
      error: 'New password cannot be blank whitespace.',
    };
  }
  const reasonCheck = validateAdminReason(body.reason);
  if (!reasonCheck.valid || !reasonCheck.reason) {
    return {
      valid: false,
      code: reasonCheck.code,
      error: reasonCheck.error,
    };
  }
  const revokeSessions = body.revokeSessions !== false;
  return {
    valid: true,
    value: {
      newPassword,
      reason: reasonCheck.reason,
      revokeSessions,
    },
  };
}

export function validateAdminPasswordResetEmailInput(raw: unknown): {
  valid: boolean;
  value?: { reason: string };
  code?: string;
  error?: string;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      valid: false,
      code: 'INVALID_PAYLOAD',
      error: 'Invalid password reset email payload.',
    };
  }
  const body = raw as Record<string, unknown>;
  const reasonCheck = validateAdminReason(body.reason);
  if (!reasonCheck.valid || !reasonCheck.reason) {
    return {
      valid: false,
      code: reasonCheck.code,
      error: reasonCheck.error,
    };
  }
  return {
    valid: true,
    value: { reason: reasonCheck.reason },
  };
}

/**
 * Enforces strict server-side rules for administrative password updates:
 * - Actor must be an active, 18+ verified administrator.
 * - Cannot change passwords on deleted accounts.
 * - Prevents horizontal takeover by blocking changes to another administrator's password
 *   (administrators may change members, moderators, or their own account password).
 */
export function evaluateAdminPasswordChangePermission(input: {
  actorUserId: string;
  actorRole: string;
  actorAccountStatus: string;
  actorAgeVerified18Plus: boolean;
  actorOnboardingCompleted?: boolean;
  targetUserId: string;
  targetRole: string;
  targetAccountStatus: string;
}): AdminPolicyDecision {
  const access = evaluateAdminAccess({
    role: input.actorRole,
    accountStatus: input.actorAccountStatus,
    ageVerified18Plus: input.actorAgeVerified18Plus,
    onboardingCompleted: input.actorOnboardingCompleted ?? true,
  });
  if (!access.allowed) {
    return access;
  }

  if (input.targetAccountStatus === 'deleted') {
    return {
      allowed: false,
      statusCode: 409,
      code: 'ACCOUNT_DELETED',
      error: 'Passwords cannot be changed for deleted accounts.',
    };
  }

  if (input.targetRole === 'admin' && input.actorUserId !== input.targetUserId) {
    return {
      allowed: false,
      statusCode: 403,
      code: 'PEER_ADMIN_PASSWORD_FORBIDDEN',
      error: 'Administrators cannot directly change another administrator account password.',
    };
  }

  return { allowed: true };
}

/**
 * Enforces strict server-side rules for role assignments:
 * - Actor must be an active, 18+ verified administrator.
 * - No self-promotion or self-demotion (actorUserId === targetUserId).
 * - Cannot assign roles to deleted or underage-blocked accounts.
 * - Cannot demote the last active administrator (LAST_ADMIN_PROTECTED).
 */
export function evaluateAdminRoleChangePermission(input: {
  actorUserId: string;
  actorRole: string;
  actorAccountStatus: string;
  actorAgeVerified18Plus: boolean;
  actorOnboardingCompleted?: boolean;
  targetUserId: string;
  targetCurrentRole: string;
  targetAccountStatus: string;
  targetAgeVerificationStatus?: string;
  nextRole: UserRole;
  activeAdminCount: number;
}): AdminPolicyDecision {
  const access = evaluateAdminAccess({
    role: input.actorRole,
    accountStatus: input.actorAccountStatus,
    ageVerified18Plus: input.actorAgeVerified18Plus,
    onboardingCompleted: input.actorOnboardingCompleted ?? true,
  });
  if (!access.allowed) {
    return access;
  }

  if (input.actorUserId === input.targetUserId) {
    return {
      allowed: false,
      statusCode: 403,
      code: 'SELF_ROLE_CHANGE_FORBIDDEN',
      error: 'Administrators cannot change their own role.',
    };
  }

  if (input.targetAccountStatus === 'deleted') {
    return {
      allowed: false,
      statusCode: 409,
      code: 'ACCOUNT_DELETED',
      error: 'Roles cannot be changed for deleted accounts.',
    };
  }

  if (
    input.targetAgeVerificationStatus === 'underage_blocked' &&
    input.nextRole !== 'member'
  ) {
    return {
      allowed: false,
      statusCode: 403,
      code: 'UNDERAGE_ROLE_FORBIDDEN',
      error: 'Accounts that failed 18+ eligibility cannot be assigned staff roles.',
    };
  }

  if (input.targetCurrentRole === input.nextRole) {
    return {
      allowed: false,
      statusCode: 400,
      code: 'ROLE_UNCHANGED',
      error: `This account already holds the ${input.nextRole} role.`,
    };
  }

  if (
    input.targetCurrentRole === 'admin' &&
    input.nextRole !== 'admin' &&
    input.targetAccountStatus === 'active' &&
    input.activeAdminCount <= 1
  ) {
    return {
      allowed: false,
      statusCode: 409,
      code: 'LAST_ADMIN_PROTECTED',
      error: 'Cannot remove administrator privileges from the last active administrator.',
    };
  }

  return { allowed: true };
}

/**
 * Enforces strict server-side rules for administrative account disable & restore:
 * - Actor must be an active, 18+ verified administrator.
 * - Administrators cannot disable their own account.
 * - Cannot disable the last active administrator.
 * - Cannot restore deleted or underage_blocked accounts (18+ policy preservation).
 */
export function evaluateAdminAccountActionPermission(input: {
  actorUserId: string;
  actorRole: string;
  actorAccountStatus: string;
  actorAgeVerified18Plus: boolean;
  actorOnboardingCompleted?: boolean;
  targetUserId: string;
  targetRole: string;
  targetAccountStatus: string;
  targetAgeVerificationStatus: string;
  action: AdminUserAction;
  activeAdminCount: number;
}): AdminPolicyDecision {
  const access = evaluateAdminAccess({
    role: input.actorRole,
    accountStatus: input.actorAccountStatus,
    ageVerified18Plus: input.actorAgeVerified18Plus,
    onboardingCompleted: input.actorOnboardingCompleted ?? true,
  });
  if (!access.allowed) {
    return access;
  }

  if (input.actorUserId === input.targetUserId) {
    return {
      allowed: false,
      statusCode: 403,
      code: 'SELF_ACTION_FORBIDDEN',
      error: 'Administrators cannot disable or restore their own account.',
    };
  }

  if (input.action === 'disable_account') {
    if (input.targetAccountStatus === 'deleted') {
      return {
        allowed: false,
        statusCode: 409,
        code: 'ACCOUNT_DELETED',
        error: 'Deleted accounts cannot be disabled.',
      };
    }
    if (input.targetAccountStatus === 'disabled') {
      return {
        allowed: false,
        statusCode: 409,
        code: 'ALREADY_DISABLED',
        error: 'This account is already disabled.',
      };
    }
    if (
      input.targetRole === 'admin' &&
      input.targetAccountStatus === 'active' &&
      input.activeAdminCount <= 1
    ) {
      return {
        allowed: false,
        statusCode: 409,
        code: 'LAST_ADMIN_PROTECTED',
        error: 'Cannot disable the last active administrator account.',
      };
    }
    return { allowed: true };
  }

  // restore_account
  if (input.targetAccountStatus === 'deleted') {
    return {
      allowed: false,
      statusCode: 409,
      code: 'RESTORE_NOT_ELIGIBLE',
      error: 'Deleted accounts cannot be restored.',
    };
  }
  if (input.targetAgeVerificationStatus === 'underage_blocked') {
    return {
      allowed: false,
      statusCode: 403,
      code: 'UNDERAGE_RESTORE_FORBIDDEN',
      error: 'Accounts blocked under 18+ eligibility requirements cannot be restored.',
    };
  }
  if (input.targetAccountStatus === 'active') {
    return {
      allowed: false,
      statusCode: 409,
      code: 'ALREADY_ACTIVE',
      error: 'This account is already active.',
    };
  }

  return { allowed: true };
}

export function parsePaginationParams(
  query: { page?: unknown; pageSize?: unknown },
  options: { defaultPageSize?: number; maxPageSize?: number } = {}
): { page: number; pageSize: number; offset: number } {
  const defaultPageSize = options.defaultPageSize ?? 20;
  const maxPageSize = options.maxPageSize ?? 50;

  const rawPage = typeof query.page === 'string' ? Number(query.page) : Number(query.page ?? 1);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const rawPageSize =
    typeof query.pageSize === 'string'
      ? Number(query.pageSize)
      : Number(query.pageSize ?? defaultPageSize);
  const pageSize =
    Number.isFinite(rawPageSize) && rawPageSize >= 1
      ? Math.min(maxPageSize, Math.floor(rawPageSize))
      : defaultPageSize;

  return {
    page,
    pageSize,
    offset: (page - 1) * pageSize,
  };
}

export function parseAnalyticsRange(raw: unknown): {
  range: AdminAnalyticsRange;
  days: number;
} {
  if (raw === '7d') return { range: '7d', days: 7 };
  if (raw === '90d') return { range: '90d', days: 90 };
  return { range: '30d', days: 30 };
}

export function parseDateQueryParam(raw: unknown, endOfDay = false): Date | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Accept YYYY-MM-DD cleanly in UTC
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const suffix = endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z';
    const parsed = new Date(`${trimmed}${suffix}`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function parseStatusFilter(raw: unknown): AdminUserStatusFilter {
  if (
    typeof raw === 'string' &&
    VALID_ADMIN_USER_STATUS_FILTERS.includes(raw as AdminUserStatusFilter)
  ) {
    return raw as AdminUserStatusFilter;
  }
  return 'all';
}

export function buildAdminSystemHealthReport(input: {
  databaseReachable: boolean;
  databaseLatencyMs: number | null;
  signalingAttached: boolean;
  signalingStats: { connectedUsers: number; activeRooms: number } | null;
  firebaseProjectConfigured: boolean;
  storageProvider: string;
  storageConfigured: boolean;
  storageBucketVerified: boolean | null;
  readinessStatus: 'ready' | 'degraded' | 'misconfigured';
  checkedAt?: Date;
}): AdminSystemHealthReport {
  const checkedAt = (input.checkedAt ?? new Date()).toISOString();

  const dbStatus: AdminHealthStatus = input.databaseReachable ? 'operational' : 'unavailable';
  const wsStatus: AdminHealthStatus = input.signalingAttached ? 'operational' : 'unavailable';
  const firebaseStatus: AdminHealthStatus = input.firebaseProjectConfigured
    ? 'operational'
    : 'not_configured';

  let storageStatus: AdminHealthStatus;
  let storageSummary: string;
  if (!input.storageConfigured) {
    storageStatus = 'not_configured';
    storageSummary = 'Private object storage is not configured in this environment.';
  } else if (input.storageBucketVerified === true) {
    storageStatus = 'operational';
    storageSummary = 'Private media storage bucket is configured and verified private.';
  } else if (input.storageBucketVerified === false) {
    storageStatus = 'degraded';
    storageSummary = 'Storage credentials are present, but private bucket verification failed.';
  } else {
    storageStatus = 'operational';
    storageSummary = 'Private media storage adapter is configured.';
  }

  const services: AdminHealthServiceItem[] = [
    {
      id: 'backend_api',
      name: 'Backend API',
      status: 'operational',
      summary: 'Express REST API responding to authenticated administrative checks.',
      metrics: {
        version: ADMIN_APP_VERSION,
      },
    },
    {
      id: 'database',
      name: 'Cloud SQL PostgreSQL',
      status: dbStatus,
      summary: input.databaseReachable
        ? 'Primary PostgreSQL database responded to live connectivity check.'
        : 'Database connectivity check failed.',
      metrics:
        input.databaseLatencyMs !== null
          ? { latencyMs: Math.max(0, Math.round(input.databaseLatencyMs)) }
          : undefined,
    },
    {
      id: 'websocket',
      name: 'WebSocket Signaling',
      status: wsStatus,
      summary: input.signalingAttached
        ? 'Realtime signaling gateway is attached and accepting authenticated sessions.'
        : 'WebSocket signaling gateway is detached in this process.',
      metrics: input.signalingStats
        ? {
            connectedUsers: input.signalingStats.connectedUsers,
            activeRooms: input.signalingStats.activeRooms,
          }
        : undefined,
    },
    {
      id: 'firebase_auth',
      name: 'Firebase Authentication',
      status: firebaseStatus,
      summary: input.firebaseProjectConfigured
        ? 'Firebase identity verification is configured for server-side token validation.'
        : 'Firebase project configuration is missing.',
    },
    {
      id: 'storage',
      name: 'Supabase Private Storage',
      status: storageStatus,
      summary: storageSummary,
      metrics: {
        provider: input.storageProvider,
        configured: input.storageConfigured,
      },
    },
  ];

  let overallStatus: AdminHealthStatus = 'operational';
  if (!input.databaseReachable) {
    overallStatus = 'unavailable';
  } else if (
    wsStatus !== 'operational' ||
    firebaseStatus !== 'operational' ||
    storageStatus === 'degraded' ||
    storageStatus === 'not_configured'
  ) {
    overallStatus = 'degraded';
  }

  return {
    overallStatus,
    appVersion: ADMIN_APP_VERSION,
    checkedAt,
    readinessStatus: input.readinessStatus,
    services,
  };
}

export function isValidAccountStatus(value: string): value is AccountStatus {
  return VALID_ACCOUNT_STATUSES.includes(value as AccountStatus);
}
