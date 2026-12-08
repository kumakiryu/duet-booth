import { and, desc, eq, gte, ilike, inArray, isNotNull, isNull, lte, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  connections,
  feedPosts,
  messages,
  moderationActions,
  photos,
  profiles,
  reports,
  safetyAuditEvents,
  sessions,
  users,
} from './schema.ts';
import { DomainError } from './repository.ts';
import { terminateAllActiveSessionsForUser } from './session-repository.ts';
import {
  evaluateAdminAccountActionPermission,
  evaluateAdminPasswordChangePermission,
  evaluateAdminRoleChangePermission,
  maskEmailForAdminDisplay,
  parseAnalyticsRange,
  type AdminAnalyticsRange,
  type AdminAuditOutcomeFilter,
  type AdminUserAction,
  type AdminUserStatusFilter,
} from '../lib/admin.ts';
import {
  parseBootstrapAdminEmails,
  sanitizeAuditMetadata,
  type AccountStatus,
  type ReportCategory,
  type ReportStatus,
  type ReportTargetType,
  type UserRole,
} from '../lib/safety.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ADMIN_ROLE_LOCK_KEY = 'duetbooth:admin:role_and_status';

const ACTIVE_SESSION_STATUSES = [
  'invitation_pending',
  'invitation_accepted',
  'ready',
  'connecting',
  'connected',
  'reconnecting',
] as const;

const PENDING_REPORT_STATUSES = ['open', 'reviewing', 'needs_more_review'] as const;

function wrapAdminDbError(message: string, error: unknown): never {
  if (error instanceof DomainError) {
    throw error;
  }
  console.error(message, error);
  throw new DomainError(
    500,
    'ADMIN_DATABASE_ERROR',
    'Unable to complete your administrative request right now. Please try again.',
    { cause: error }
  );
}

function toDayString(raw: unknown): string {
  if (raw instanceof Date) {
    return raw.toISOString().slice(0, 10);
  }
  const str = String(raw ?? '');
  return str.length >= 10 ? str.slice(0, 10) : str;
}

export interface AdminActorContext {
  userId: string;
  role: string;
  accountStatus: string;
  ageVerified18Plus: boolean;
  onboardingCompleted: boolean;
}

// --- 1. ADMIN OVERVIEW ---

export interface AdminTimeSeriesPoint {
  date: string;
  count: number;
}

export interface AdminOverviewResponse {
  periodLabel: string;
  periodDays: number;
  generatedAt: string;
  stats: {
    totalRegisteredAccounts: number;
    activeAccounts: number;
    restrictedOrSuspendedAccounts: number;
    disabledAccounts: number;
    newRegistrations7d: number;
    newRegistrations30d: number;
    activeConnections: number;
    currentActiveSessions: number;
    publishedFeedPosts: number;
    pendingReports: number;
  };
  charts: {
    registrationsByDay: AdminTimeSeriesPoint[];
    sessionsByDay: AdminTimeSeriesPoint[];
    postsByDay: AdminTimeSeriesPoint[];
  };
}

export async function getAdminOverview(rangeDays: 7 | 30 = 30): Promise<AdminOverviewResponse> {
  try {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const chartSince = new Date(now.getTime() - rangeDays * 24 * 60 * 60 * 1000);

    const [
      userCountsResult,
      connectionCountResult,
      activeSessionCountResult,
      feedPostCountResult,
      pendingReportCountResult,
      regSeriesRows,
      sessionSeriesRows,
      postSeriesRows,
    ] = await Promise.all([
      db
        .select({
          total: sql<number>`count(*)::int`,
          active: sql<number>`count(*) filter (where ${users.accountStatus} = 'active')::int`,
          restrictedOrSuspended: sql<number>`count(*) filter (where ${users.accountStatus} in ('restricted', 'suspended'))::int`,
          disabled: sql<number>`count(*) filter (where ${users.accountStatus} = 'disabled')::int`,
          new7d: sql<number>`count(*) filter (where ${users.createdAt} >= ${sevenDaysAgo})::int`,
          new30d: sql<number>`count(*) filter (where ${users.createdAt} >= ${thirtyDaysAgo})::int`,
        })
        .from(users),
      db.select({ count: sql<number>`count(*)::int` }).from(connections),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(sessions)
        .where(inArray(sessions.status, [...ACTIVE_SESSION_STATUSES])),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(feedPosts)
        .where(and(isNull(feedPosts.deletedAt), eq(feedPosts.moderationStatus, 'active'))),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(reports)
        .where(inArray(reports.status, [...PENDING_REPORT_STATUSES])),
      db
        .select({
          day: sql<string>`to_char(date_trunc('day', ${users.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`,
          count: sql<number>`count(*)::int`,
        })
        .from(users)
        .where(gte(users.createdAt, chartSince))
        .groupBy(sql`date_trunc('day', ${users.createdAt} at time zone 'UTC')`)
        .orderBy(sql`date_trunc('day', ${users.createdAt} at time zone 'UTC') asc`),
      db
        .select({
          day: sql<string>`to_char(date_trunc('day', ${sessions.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`,
          count: sql<number>`count(*)::int`,
        })
        .from(sessions)
        .where(gte(sessions.createdAt, chartSince))
        .groupBy(sql`date_trunc('day', ${sessions.createdAt} at time zone 'UTC')`)
        .orderBy(sql`date_trunc('day', ${sessions.createdAt} at time zone 'UTC') asc`),
      db
        .select({
          day: sql<string>`to_char(date_trunc('day', ${feedPosts.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`,
          count: sql<number>`count(*)::int`,
        })
        .from(feedPosts)
        .where(and(gte(feedPosts.createdAt, chartSince), isNull(feedPosts.deletedAt)))
        .groupBy(sql`date_trunc('day', ${feedPosts.createdAt} at time zone 'UTC')`)
        .orderBy(sql`date_trunc('day', ${feedPosts.createdAt} at time zone 'UTC') asc`),
    ]);

    const uc = userCountsResult[0];
    return {
      periodLabel: `Last ${rangeDays} days (UTC)`,
      periodDays: rangeDays,
      generatedAt: now.toISOString(),
      stats: {
        totalRegisteredAccounts: uc?.total ?? 0,
        activeAccounts: uc?.active ?? 0,
        restrictedOrSuspendedAccounts: uc?.restrictedOrSuspended ?? 0,
        disabledAccounts: uc?.disabled ?? 0,
        newRegistrations7d: uc?.new7d ?? 0,
        newRegistrations30d: uc?.new30d ?? 0,
        activeConnections: connectionCountResult[0]?.count ?? 0,
        currentActiveSessions: activeSessionCountResult[0]?.count ?? 0,
        publishedFeedPosts: feedPostCountResult[0]?.count ?? 0,
        pendingReports: pendingReportCountResult[0]?.count ?? 0,
      },
      charts: {
        registrationsByDay: regSeriesRows.map((r) => ({
          date: toDayString(r.day),
          count: r.count ?? 0,
        })),
        sessionsByDay: sessionSeriesRows.map((r) => ({
          date: toDayString(r.day),
          count: r.count ?? 0,
        })),
        postsByDay: postSeriesRows.map((r) => ({
          date: toDayString(r.day),
          count: r.count ?? 0,
        })),
      },
    };
  } catch (error) {
    wrapAdminDbError('Failed to query admin overview statistics:', error);
  }
}

// --- 2. USER MANAGEMENT ---

export interface AdminUserListItem {
  userId: string;
  username: string | null;
  displayName: string | null;
  emailMasked: string;
  email?: string;
  role: UserRole;
  accountStatus: AccountStatus;
  ageVerificationStatus: string;
  ageVerified18Plus: boolean;
  onboardingCompleted: boolean;
  warningCount: number;
  restrictionReason: string | null;
  restrictionExpiresAt: string | null;
  openReportCount: number;
  totalReportCount: number;
  createdAt: string;
  lastActiveAt: string | null;
}

export interface AdminUsersListResponse {
  items: AdminUserListItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
}

export async function listAdminUsers(params: {
  search?: string;
  status: AdminUserStatusFilter;
  registeredFrom?: Date | null;
  registeredTo?: Date | null;
  includeEmail?: boolean;
  page: number;
  pageSize: number;
}): Promise<AdminUsersListResponse> {
  try {
    const conditions = [];

    if (params.status !== 'all') {
      conditions.push(eq(users.accountStatus, params.status));
    }

    if (params.registeredFrom) {
      conditions.push(gte(users.createdAt, params.registeredFrom));
    }

    if (params.registeredTo) {
      conditions.push(lte(users.createdAt, params.registeredTo));
    }

    const trimmedSearch = params.search?.trim() ?? '';
    if (trimmedSearch) {
      const likePattern = `%${trimmedSearch.replace(/[%_\\]/g, '\\$&')}%`;
      if (UUID_RE.test(trimmedSearch)) {
        conditions.push(
          or(
            eq(users.id, trimmedSearch),
            ilike(profiles.username, likePattern),
            ilike(profiles.displayName, likePattern)
          )
        );
      } else {
        conditions.push(
          or(
            ilike(profiles.username, likePattern),
            ilike(profiles.displayName, likePattern),
            ilike(users.email, likePattern)
          )
        );
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (params.page - 1) * params.pageSize;

    const [countRows, userRows] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .leftJoin(profiles, eq(users.id, profiles.userId))
        .where(whereClause),
      db
        .select({
          userId: users.id,
          email: users.email,
          role: users.role,
          accountStatus: users.accountStatus,
          ageVerificationStatus: users.ageVerificationStatus,
          ageVerified18Plus: users.ageVerified18Plus,
          onboardingCompleted: users.onboardingCompleted,
          warningCount: users.warningCount,
          restrictionReason: users.restrictionReason,
          restrictionExpiresAt: users.restrictionExpiresAt,
          createdAt: users.createdAt,
          lastActiveAt: users.lastActiveAt,
          username: profiles.username,
          displayName: profiles.displayName,
        })
        .from(users)
        .leftJoin(profiles, eq(users.id, profiles.userId))
        .where(whereClause)
        .orderBy(desc(users.createdAt), desc(users.id))
        .limit(params.pageSize)
        .offset(offset),
    ]);

    const totalCount = countRows[0]?.count ?? 0;
    const totalPages = Math.max(1, Math.ceil(totalCount / params.pageSize));

    const userIds = userRows.map((r) => r.userId);
    const reportCountsMap = new Map<string, { open: number; total: number }>();

    if (userIds.length > 0) {
      const reportCountRows = await db
        .select({
          reportedUserId: reports.reportedUserId,
          total: sql<number>`count(*)::int`,
          open: sql<number>`count(*) filter (where ${reports.status} in ('open', 'reviewing', 'needs_more_review'))::int`,
        })
        .from(reports)
        .where(inArray(reports.reportedUserId, userIds))
        .groupBy(reports.reportedUserId);

      for (const row of reportCountRows) {
        reportCountsMap.set(row.reportedUserId, {
          open: row.open ?? 0,
          total: row.total ?? 0,
        });
      }
    }

    const items: AdminUserListItem[] = userRows.map((row) => {
      const reportCounts = reportCountsMap.get(row.userId) ?? { open: 0, total: 0 };
      return {
        userId: row.userId,
        username: row.username ?? null,
        displayName: row.displayName ?? null,
        emailMasked: maskEmailForAdminDisplay(row.email),
        ...(params.includeEmail === true ? { email: row.email } : {}),
        role: row.role as UserRole,
        accountStatus: row.accountStatus as AccountStatus,
        ageVerificationStatus: row.ageVerificationStatus,
        ageVerified18Plus: row.ageVerified18Plus,
        onboardingCompleted: row.onboardingCompleted,
        warningCount: row.warningCount ?? 0,
        restrictionReason: row.restrictionReason ?? null,
        restrictionExpiresAt: row.restrictionExpiresAt
          ? row.restrictionExpiresAt.toISOString()
          : null,
        openReportCount: reportCounts.open,
        totalReportCount: reportCounts.total,
        createdAt: row.createdAt.toISOString(),
        lastActiveAt: row.lastActiveAt ? row.lastActiveAt.toISOString() : null,
      };
    });

    return {
      items,
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        totalCount,
        totalPages,
      },
    };
  } catch (error) {
    wrapAdminDbError('Failed to list admin users:', error);
  }
}

export interface AdminUserDetailResponse {
  user: AdminUserListItem & {
    bio: string | null;
    connectionIntent: string | null;
    availabilityStatus: string | null;
  };
  moderationHistory: Array<{
    id: string;
    actionType: string;
    reason: string;
    moderatorUsername: string | null;
    createdAt: string;
  }>;
  recentAuditEvents: Array<{
    id: string;
    eventType: string;
    outcome: string;
    actorUsername: string | null;
    createdAt: string;
  }>;
}

/**
 * Returns safe administrative profile & standing details for a single user.
 * Never returns passwords, tokens, storage keys, private messages, or private gallery photos.
 */
export async function getAdminUserDetail(userId: string): Promise<AdminUserDetailResponse> {
  if (!UUID_RE.test(userId)) {
    throw new DomainError(400, 'INVALID_USER_ID', 'Target user ID must be a valid UUID.');
  }

  try {
    const [row] = await db
      .select({
        userId: users.id,
        email: users.email,
        role: users.role,
        accountStatus: users.accountStatus,
        ageVerificationStatus: users.ageVerificationStatus,
        ageVerified18Plus: users.ageVerified18Plus,
        onboardingCompleted: users.onboardingCompleted,
        warningCount: users.warningCount,
        restrictionReason: users.restrictionReason,
        restrictionExpiresAt: users.restrictionExpiresAt,
        createdAt: users.createdAt,
        lastActiveAt: users.lastActiveAt,
        username: profiles.username,
        displayName: profiles.displayName,
        bio: profiles.bio,
        connectionIntent: profiles.connectionIntent,
        availabilityStatus: profiles.availabilityStatus,
      })
      .from(users)
      .leftJoin(profiles, eq(users.id, profiles.userId))
      .where(eq(users.id, userId))
      .limit(1);

    if (!row) {
      throw new DomainError(404, 'USER_NOT_FOUND', 'Account not found.');
    }

    const [reportSummaryRows, modRows, auditRows] = await Promise.all([
      db
        .select({
          total: sql<number>`count(*)::int`,
          open: sql<number>`count(*) filter (where ${reports.status} in ('open', 'reviewing', 'needs_more_review'))::int`,
        })
        .from(reports)
        .where(eq(reports.reportedUserId, userId)),
      db
        .select({
          id: moderationActions.id,
          actionType: moderationActions.actionType,
          reason: moderationActions.reason,
          moderatorId: moderationActions.moderatorId,
          createdAt: moderationActions.createdAt,
        })
        .from(moderationActions)
        .where(eq(moderationActions.targetUserId, userId))
        .orderBy(desc(moderationActions.createdAt))
        .limit(15),
      db
        .select({
          id: safetyAuditEvents.id,
          eventType: safetyAuditEvents.eventType,
          outcome: safetyAuditEvents.outcome,
          actorUserId: safetyAuditEvents.actorUserId,
          createdAt: safetyAuditEvents.createdAt,
        })
        .from(safetyAuditEvents)
        .where(eq(safetyAuditEvents.targetUserId, userId))
        .orderBy(desc(safetyAuditEvents.createdAt))
        .limit(15),
    ]);

    const actorIds = Array.from(
      new Set(
        [
          ...modRows.map((m) => m.moderatorId),
          ...auditRows.map((a) => a.actorUserId),
        ].filter((id): id is string => Boolean(id))
      )
    );

    const actorProfiles =
      actorIds.length > 0
        ? await db
            .select({ userId: profiles.userId, username: profiles.username })
            .from(profiles)
            .where(inArray(profiles.userId, actorIds))
        : [];
    const actorNameMap = new Map(actorProfiles.map((p) => [p.userId, p.username]));

    const rs = reportSummaryRows[0];

    return {
      user: {
        userId: row.userId,
        username: row.username ?? null,
        displayName: row.displayName ?? null,
        emailMasked: maskEmailForAdminDisplay(row.email),
        role: row.role as UserRole,
        accountStatus: row.accountStatus as AccountStatus,
        ageVerificationStatus: row.ageVerificationStatus,
        ageVerified18Plus: row.ageVerified18Plus,
        onboardingCompleted: row.onboardingCompleted,
        warningCount: row.warningCount ?? 0,
        restrictionReason: row.restrictionReason ?? null,
        restrictionExpiresAt: row.restrictionExpiresAt
          ? row.restrictionExpiresAt.toISOString()
          : null,
        openReportCount: rs?.open ?? 0,
        totalReportCount: rs?.total ?? 0,
        createdAt: row.createdAt.toISOString(),
        lastActiveAt: row.lastActiveAt ? row.lastActiveAt.toISOString() : null,
        bio: row.bio ?? null,
        connectionIntent: row.connectionIntent ?? null,
        availabilityStatus: row.availabilityStatus ?? null,
      },
      moderationHistory: modRows.map((m) => ({
        id: m.id,
        actionType: m.actionType,
        reason: m.reason,
        moderatorUsername: m.moderatorId ? actorNameMap.get(m.moderatorId) ?? null : null,
        createdAt: m.createdAt.toISOString(),
      })),
      recentAuditEvents: auditRows.map((a) => ({
        id: a.id,
        eventType: a.eventType,
        outcome: a.outcome,
        actorUsername: a.actorUserId ? actorNameMap.get(a.actorUserId) ?? null : null,
        createdAt: a.createdAt.toISOString(),
      })),
    };
  } catch (error) {
    wrapAdminDbError('Failed to fetch admin user detail:', error);
  }
}

export async function executeAdminAccountAction(params: {
  actor: AdminActorContext;
  targetUserId: string;
  action: AdminUserAction;
  reason: string;
}): Promise<{
  userId: string;
  targetAuthUid: string;
  previousStatus: AccountStatus;
  nextStatus: AccountStatus;
  terminatedSessions: Array<{ sessionId: string; participantIds: [string, string] }>;
  shouldDisconnectUserWs: boolean;
}> {
  if (!UUID_RE.test(params.targetUserId)) {
    throw new DomainError(400, 'INVALID_USER_ID', 'Target user ID must be a valid UUID.');
  }

  try {
    const now = new Date();
    const txResult = await db.transaction(async (tx) => {
      // Serialize administrative role/status transitions to guarantee last-admin invariant
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${ADMIN_ROLE_LOCK_KEY}))`);

      const [targetUser] = await tx
        .select({
          id: users.id,
          authUid: users.authUid,
          role: users.role,
          accountStatus: users.accountStatus,
          ageVerificationStatus: users.ageVerificationStatus,
        })
        .from(users)
        .where(eq(users.id, params.targetUserId))
        .limit(1);

      if (!targetUser) {
        throw new DomainError(404, 'USER_NOT_FOUND', 'Target account not found.');
      }

      const [activeAdminRow] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(and(eq(users.role, 'admin'), eq(users.accountStatus, 'active')));

      const activeAdminCount = activeAdminRow?.count ?? 0;

      const decision = evaluateAdminAccountActionPermission({
        actorUserId: params.actor.userId,
        actorRole: params.actor.role,
        actorAccountStatus: params.actor.accountStatus,
        actorAgeVerified18Plus: params.actor.ageVerified18Plus,
        actorOnboardingCompleted: params.actor.onboardingCompleted,
        targetUserId: targetUser.id,
        targetRole: targetUser.role,
        targetAccountStatus: targetUser.accountStatus,
        targetAgeVerificationStatus: targetUser.ageVerificationStatus,
        action: params.action,
        activeAdminCount,
      });

      if (!decision.allowed) {
        throw new DomainError(
          decision.statusCode ?? 403,
          decision.code ?? 'ADMIN_ACTION_FORBIDDEN',
          decision.error ?? 'Administrative action is not permitted.'
        );
      }

      const nextStatus: AccountStatus =
        params.action === 'disable_account' ? 'disabled' : 'active';

      await tx
        .update(users)
        .set({
          accountStatus: nextStatus,
          restrictionReason: params.action === 'disable_account' ? params.reason : null,
          restrictionExpiresAt: null,
          updatedAt: now,
        })
        .where(eq(users.id, targetUser.id));

      await tx.insert(moderationActions).values({
        reportId: null,
        targetUserId: targetUser.id,
        moderatorId: params.actor.userId,
        actionType: params.action === 'disable_account' ? 'disable_account' : 'reinstate_account',
        reason: params.reason,
        metadata: sanitizeAuditMetadata({
          source: 'admin_dashboard',
          previousStatus: targetUser.accountStatus,
          nextStatus,
        }),
        createdAt: now,
      });

      await tx.insert(safetyAuditEvents).values({
        eventType:
          params.action === 'disable_account'
            ? 'admin_account_disabled'
            : 'admin_account_restored',
        actorUserId: params.actor.userId,
        targetUserId: targetUser.id,
        outcome: 'completed',
        metadata: sanitizeAuditMetadata({
          source: 'admin_dashboard',
          previousStatus: targetUser.accountStatus,
          nextStatus,
          reason: params.reason,
        }),
        createdAt: now,
      });

      return {
        userId: targetUser.id,
        targetAuthUid: targetUser.authUid,
        previousStatus: targetUser.accountStatus as AccountStatus,
        nextStatus,
      };
    });

    let terminatedSessions: Array<{ sessionId: string; participantIds: [string, string] }> = [];
    if (params.action === 'disable_account') {
      terminatedSessions = await terminateAllActiveSessionsForUser(
        txResult.userId,
        params.actor.userId,
        'admin_account_disabled'
      );
    }

    return {
      ...txResult,
      terminatedSessions,
      shouldDisconnectUserWs: params.action === 'disable_account',
    };
  } catch (error) {
    wrapAdminDbError('Failed to execute admin account action:', error);
  }
}

export async function revealAdminUserEmail(params: {
  actor: AdminActorContext;
  targetUserId: string;
}): Promise<{ userId: string; email: string; emailMasked: string }> {
  if (!UUID_RE.test(params.targetUserId)) {
    throw new DomainError(400, 'INVALID_USER_ID', 'Target user ID must be a valid UUID.');
  }

  try {
    const [row] = await db
      .select({
        id: users.id,
        email: users.email,
      })
      .from(users)
      .where(eq(users.id, params.targetUserId))
      .limit(1);

    if (!row) {
      throw new DomainError(404, 'USER_NOT_FOUND', 'Account not found.');
    }

    await db.insert(safetyAuditEvents).values({
      eventType: 'admin_email_viewed',
      actorUserId: params.actor.userId,
      targetUserId: row.id,
      outcome: 'completed',
      metadata: sanitizeAuditMetadata({
        source: 'admin_dashboard',
      }),
      createdAt: new Date(),
    });

    return {
      userId: row.id,
      email: row.email,
      emailMasked: maskEmailForAdminDisplay(row.email),
    };
  } catch (error) {
    wrapAdminDbError('Failed to reveal user email for admin:', error);
  }
}

export async function prepareAdminPasswordChange(params: {
  actor: AdminActorContext;
  targetUserId: string;
}): Promise<{
  userId: string;
  targetAuthUid: string;
  email: string;
  targetRole: UserRole;
  targetAccountStatus: AccountStatus;
}> {
  if (!UUID_RE.test(params.targetUserId)) {
    throw new DomainError(400, 'INVALID_USER_ID', 'Target user ID must be a valid UUID.');
  }

  try {
    const [targetUser] = await db
      .select({
        id: users.id,
        authUid: users.authUid,
        email: users.email,
        role: users.role,
        accountStatus: users.accountStatus,
      })
      .from(users)
      .where(eq(users.id, params.targetUserId))
      .limit(1);

    if (!targetUser) {
      throw new DomainError(404, 'USER_NOT_FOUND', 'Target account not found.');
    }

    const decision = evaluateAdminPasswordChangePermission({
      actorUserId: params.actor.userId,
      actorRole: params.actor.role,
      actorAccountStatus: params.actor.accountStatus,
      actorAgeVerified18Plus: params.actor.ageVerified18Plus,
      actorOnboardingCompleted: params.actor.onboardingCompleted,
      targetUserId: targetUser.id,
      targetRole: targetUser.role,
      targetAccountStatus: targetUser.accountStatus,
    });

    if (!decision.allowed) {
      throw new DomainError(
        decision.statusCode ?? 403,
        decision.code ?? 'ADMIN_ACTION_FORBIDDEN',
        decision.error ?? 'Administrative password update is not permitted.'
      );
    }

    return {
      userId: targetUser.id,
      targetAuthUid: targetUser.authUid,
      email: targetUser.email,
      targetRole: targetUser.role as UserRole,
      targetAccountStatus: targetUser.accountStatus as AccountStatus,
    };
  } catch (error) {
    wrapAdminDbError('Failed to validate admin password change target:', error);
  }
}

export async function recordAdminPasswordChanged(params: {
  actor: AdminActorContext;
  targetUserId: string;
  reason: string;
  revokeSessions: boolean;
}): Promise<void> {
  try {
    await db.insert(safetyAuditEvents).values({
      eventType: 'admin_password_changed',
      actorUserId: params.actor.userId,
      targetUserId: params.targetUserId,
      outcome: 'completed',
      metadata: sanitizeAuditMetadata({
        source: 'admin_dashboard',
        reason: params.reason,
        sessionsRevoked: params.revokeSessions,
      }),
      createdAt: new Date(),
    });
  } catch (error) {
    wrapAdminDbError('Failed to audit admin password change:', error);
  }
}

export async function recordAdminPasswordResetEmailSent(params: {
  actor: AdminActorContext;
  targetUserId: string;
  reason: string;
}): Promise<void> {
  try {
    await db.insert(safetyAuditEvents).values({
      eventType: 'admin_password_reset_email_sent',
      actorUserId: params.actor.userId,
      targetUserId: params.targetUserId,
      outcome: 'completed',
      metadata: sanitizeAuditMetadata({
        source: 'admin_dashboard',
        reason: params.reason,
        delivery: 'firebase_password_reset_email',
      }),
      createdAt: new Date(),
    });
  } catch (error) {
    wrapAdminDbError('Failed to audit admin password reset email:', error);
  }
}

// --- 3. STAFF & ROLES ---

export interface AdminStaffMemberItem {
  userId: string;
  username: string | null;
  displayName: string | null;
  emailMasked: string;
  role: 'admin' | 'moderator';
  accountStatus: AccountStatus;
  ageVerified18Plus: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
  lastActiveAt: string | null;
  lastStaffAction: {
    eventType: string;
    createdAt: string;
  } | null;
}

export interface AdminStaffListResponse {
  staff: AdminStaffMemberItem[];
  summary: {
    totalAdmins: number;
    activeAdmins: number;
    totalModerators: number;
    bootstrapConfiguredCount: number;
  };
}

export async function listAdminStaff(): Promise<AdminStaffListResponse> {
  try {
    const staffRows = await db
      .select({
        userId: users.id,
        email: users.email,
        role: users.role,
        accountStatus: users.accountStatus,
        ageVerified18Plus: users.ageVerified18Plus,
        onboardingCompleted: users.onboardingCompleted,
        createdAt: users.createdAt,
        lastActiveAt: users.lastActiveAt,
        username: profiles.username,
        displayName: profiles.displayName,
      })
      .from(users)
      .leftJoin(profiles, eq(users.id, profiles.userId))
      .where(inArray(users.role, ['admin', 'moderator']))
      .orderBy(
        sql`case when ${users.role} = 'admin' then 0 else 1 end asc`,
        desc(users.createdAt)
      );

    const staffIds = staffRows.map((s) => s.userId);
    const lastActionMap = new Map<string, { eventType: string; createdAt: string }>();

    if (staffIds.length > 0) {
      // Single batched query using PostgreSQL DISTINCT ON via Drizzle so custom SQL_SCHEMA (e.g. duetbooth) is always qualified
      const latestActionRows = await db
        .selectDistinctOn([safetyAuditEvents.actorUserId], {
          actorUserId: safetyAuditEvents.actorUserId,
          eventType: safetyAuditEvents.eventType,
          createdAt: safetyAuditEvents.createdAt,
        })
        .from(safetyAuditEvents)
        .where(inArray(safetyAuditEvents.actorUserId, staffIds))
        .orderBy(safetyAuditEvents.actorUserId, desc(safetyAuditEvents.createdAt));

      for (const r of latestActionRows) {
        if (!r.actorUserId) continue;
        const createdAtIso =
          r.createdAt instanceof Date
            ? r.createdAt.toISOString()
            : new Date(String(r.createdAt)).toISOString();
        lastActionMap.set(r.actorUserId, {
          eventType: r.eventType,
          createdAt: createdAtIso,
        });
      }
    }

    const bootstrapSet = parseBootstrapAdminEmails(process.env.ADMIN_BOOTSTRAP_EMAILS);

    const staff: AdminStaffMemberItem[] = staffRows.map((row) => ({
      userId: row.userId,
      username: row.username ?? null,
      displayName: row.displayName ?? null,
      emailMasked: maskEmailForAdminDisplay(row.email),
      role: row.role as 'admin' | 'moderator',
      accountStatus: row.accountStatus as AccountStatus,
      ageVerified18Plus: row.ageVerified18Plus,
      onboardingCompleted: row.onboardingCompleted,
      createdAt: row.createdAt.toISOString(),
      lastActiveAt: row.lastActiveAt ? row.lastActiveAt.toISOString() : null,
      lastStaffAction: lastActionMap.get(row.userId) ?? null,
    }));

    const totalAdmins = staff.filter((s) => s.role === 'admin').length;
    const activeAdmins = staff.filter(
      (s) => s.role === 'admin' && s.accountStatus === 'active'
    ).length;
    const totalModerators = staff.filter((s) => s.role === 'moderator').length;

    return {
      staff,
      summary: {
        totalAdmins,
        activeAdmins,
        totalModerators,
        bootstrapConfiguredCount: bootstrapSet.size,
      },
    };
  } catch (error) {
    wrapAdminDbError('Failed to list admin staff:', error);
  }
}

export async function updateAdminUserRole(params: {
  actor: AdminActorContext;
  targetUserId: string;
  nextRole: UserRole;
  reason: string;
}): Promise<{
  userId: string;
  targetAuthUid: string;
  previousRole: UserRole;
  nextRole: UserRole;
}> {
  if (!UUID_RE.test(params.targetUserId)) {
    throw new DomainError(400, 'INVALID_USER_ID', 'Target user ID must be a valid UUID.');
  }

  try {
    const now = new Date();
    return await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${ADMIN_ROLE_LOCK_KEY}))`);

      const [targetUser] = await tx
        .select({
          id: users.id,
          authUid: users.authUid,
          role: users.role,
          accountStatus: users.accountStatus,
          ageVerificationStatus: users.ageVerificationStatus,
        })
        .from(users)
        .where(eq(users.id, params.targetUserId))
        .limit(1);

      if (!targetUser) {
        throw new DomainError(404, 'USER_NOT_FOUND', 'Target account not found.');
      }

      const [activeAdminRow] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(and(eq(users.role, 'admin'), eq(users.accountStatus, 'active')));

      const activeAdminCount = activeAdminRow?.count ?? 0;

      const decision = evaluateAdminRoleChangePermission({
        actorUserId: params.actor.userId,
        actorRole: params.actor.role,
        actorAccountStatus: params.actor.accountStatus,
        actorAgeVerified18Plus: params.actor.ageVerified18Plus,
        actorOnboardingCompleted: params.actor.onboardingCompleted,
        targetUserId: targetUser.id,
        targetCurrentRole: targetUser.role,
        targetAccountStatus: targetUser.accountStatus,
        targetAgeVerificationStatus: targetUser.ageVerificationStatus,
        nextRole: params.nextRole,
        activeAdminCount,
      });

      if (!decision.allowed) {
        throw new DomainError(
          decision.statusCode ?? 403,
          decision.code ?? 'ROLE_CHANGE_FORBIDDEN',
          decision.error ?? 'Role change is not permitted.'
        );
      }

      await tx
        .update(users)
        .set({
          role: params.nextRole,
          updatedAt: now,
        })
        .where(eq(users.id, targetUser.id));

      await tx.insert(safetyAuditEvents).values({
        eventType: 'admin_role_updated',
        actorUserId: params.actor.userId,
        targetUserId: targetUser.id,
        outcome: 'completed',
        metadata: sanitizeAuditMetadata({
          previousRole: targetUser.role,
          nextRole: params.nextRole,
          reason: params.reason,
        }),
        createdAt: now,
      });

      return {
        userId: targetUser.id,
        targetAuthUid: targetUser.authUid,
        previousRole: targetUser.role as UserRole,
        nextRole: params.nextRole,
      };
    });
  } catch (error) {
    wrapAdminDbError('Failed to update user role:', error);
  }
}

// --- 4. REPORTS & MODERATION INTEGRATION SUMMARY ---

export interface AdminModerationSummaryResponse {
  countsByStatus: Record<ReportStatus, number>;
  pendingReportCount: number;
  restrictedAccountsCount: number;
  suspendedAccountsCount: number;
  disabledAccountsCount: number;
  recentReports: Array<{
    reportId: string;
    status: ReportStatus;
    category: ReportCategory;
    targetType: ReportTargetType;
    reportedUsername: string | null;
    reporterUsername: string | null;
    createdAt: string;
    updatedAt: string;
  }>;
}

/**
 * Returns privacy-conscious moderation summary metadata for the Admin Dashboard.
 * Never exposes private message bodies, private media URLs, or report evidence blobs.
 */
export async function getAdminModerationSummary(): Promise<AdminModerationSummaryResponse> {
  try {
    const [statusRows, standingRows, recentReportRows] = await Promise.all([
      db
        .select({
          status: reports.status,
          count: sql<number>`count(*)::int`,
        })
        .from(reports)
        .groupBy(reports.status),
      db
        .select({
          restricted: sql<number>`count(*) filter (where ${users.accountStatus} = 'restricted')::int`,
          suspended: sql<number>`count(*) filter (where ${users.accountStatus} = 'suspended')::int`,
          disabled: sql<number>`count(*) filter (where ${users.accountStatus} = 'disabled')::int`,
        })
        .from(users),
      db
        .select({
          id: reports.id,
          status: reports.status,
          category: reports.category,
          targetType: reports.targetType,
          reporterId: reports.reporterId,
          reportedUserId: reports.reportedUserId,
          createdAt: reports.createdAt,
          updatedAt: reports.updatedAt,
        })
        .from(reports)
        .orderBy(desc(reports.createdAt))
        .limit(10),
    ]);

    const countsByStatus: Record<ReportStatus, number> = {
      open: 0,
      reviewing: 0,
      needs_more_review: 0,
      resolved: 0,
      dismissed: 0,
    };

    for (const row of statusRows) {
      if (row.status in countsByStatus) {
        countsByStatus[row.status as ReportStatus] = row.count ?? 0;
      }
    }

    const userIds = Array.from(
      new Set(
        recentReportRows
          .flatMap((r) => [r.reporterId, r.reportedUserId])
          .filter((id): id is string => Boolean(id))
      )
    );

    const profileRows =
      userIds.length > 0
        ? await db
            .select({ userId: profiles.userId, username: profiles.username })
            .from(profiles)
            .where(inArray(profiles.userId, userIds))
        : [];
    const nameMap = new Map(profileRows.map((p) => [p.userId, p.username]));

    const standing = standingRows[0];

    return {
      countsByStatus,
      pendingReportCount:
        countsByStatus.open + countsByStatus.reviewing + countsByStatus.needs_more_review,
      restrictedAccountsCount: standing?.restricted ?? 0,
      suspendedAccountsCount: standing?.suspended ?? 0,
      disabledAccountsCount: standing?.disabled ?? 0,
      recentReports: recentReportRows.map((r) => ({
        reportId: r.id,
        status: r.status as ReportStatus,
        category: r.category as ReportCategory,
        targetType: r.targetType as ReportTargetType,
        reportedUsername: nameMap.get(r.reportedUserId) ?? null,
        reporterUsername: nameMap.get(r.reporterId) ?? null,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
      })),
    };
  } catch (error) {
    wrapAdminDbError('Failed to fetch admin moderation summary:', error);
  }
}

// --- 5. ACTIVITY & ANALYTICS (AGGREGATE ONLY, ZERO PRIVATE CONTENT) ---

export interface AdminAnalyticsResponse {
  range: AdminAnalyticsRange;
  days: number;
  periodLabel: string;
  generatedAt: string;
  totals: {
    registrations: number;
    activeUsersInPeriod: number;
    connections: number;
    sessions: number;
    photoboothCaptures: number;
    soloCaptures: number;
    dualCaptures: number;
    feedPosts: number;
    messagesSent: number;
  };
  series: {
    registrations: AdminTimeSeriesPoint[];
    dailyActiveUsers: AdminTimeSeriesPoint[];
    connections: AdminTimeSeriesPoint[];
    sessions: AdminTimeSeriesPoint[];
    photoboothCaptures: AdminTimeSeriesPoint[];
    feedPosts: AdminTimeSeriesPoint[];
    messages: AdminTimeSeriesPoint[];
  };
  methodologyNotes: {
    dailyActiveUsers: string;
    messages: string;
  };
}

export async function getAdminAnalytics(rawRange: unknown): Promise<AdminAnalyticsResponse> {
  try {
    const { range, days } = parseAnalyticsRange(rawRange);
    const now = new Date();
    const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    const [
      regSeries,
      dauSeries,
      connSeries,
      sessSeries,
      photoSeries,
      photoModeTotals,
      postSeries,
      msgSeries,
      activeInPeriodRow,
    ] = await Promise.all([
      db
        .select({
          day: sql<string>`to_char(date_trunc('day', ${users.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`,
          count: sql<number>`count(*)::int`,
        })
        .from(users)
        .where(gte(users.createdAt, since))
        .groupBy(sql`date_trunc('day', ${users.createdAt} at time zone 'UTC')`)
        .orderBy(sql`date_trunc('day', ${users.createdAt} at time zone 'UTC') asc`),
      db
        .select({
          day: sql<string>`to_char(date_trunc('day', ${users.lastActiveAt} at time zone 'UTC'), 'YYYY-MM-DD')`,
          count: sql<number>`count(*)::int`,
        })
        .from(users)
        .where(and(isNotNull(users.lastActiveAt), gte(users.lastActiveAt, since)))
        .groupBy(sql`date_trunc('day', ${users.lastActiveAt} at time zone 'UTC')`)
        .orderBy(sql`date_trunc('day', ${users.lastActiveAt} at time zone 'UTC') asc`),
      db
        .select({
          day: sql<string>`to_char(date_trunc('day', ${connections.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`,
          count: sql<number>`count(*)::int`,
        })
        .from(connections)
        .where(gte(connections.createdAt, since))
        .groupBy(sql`date_trunc('day', ${connections.createdAt} at time zone 'UTC')`)
        .orderBy(sql`date_trunc('day', ${connections.createdAt} at time zone 'UTC') asc`),
      db
        .select({
          day: sql<string>`to_char(date_trunc('day', ${sessions.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`,
          count: sql<number>`count(*)::int`,
        })
        .from(sessions)
        .where(gte(sessions.createdAt, since))
        .groupBy(sql`date_trunc('day', ${sessions.createdAt} at time zone 'UTC')`)
        .orderBy(sql`date_trunc('day', ${sessions.createdAt} at time zone 'UTC') asc`),
      db
        .select({
          day: sql<string>`to_char(date_trunc('day', ${photos.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`,
          count: sql<number>`count(*)::int`,
        })
        .from(photos)
        .where(and(gte(photos.createdAt, since), eq(photos.deletionStatus, 'active')))
        .groupBy(sql`date_trunc('day', ${photos.createdAt} at time zone 'UTC')`)
        .orderBy(sql`date_trunc('day', ${photos.createdAt} at time zone 'UTC') asc`),
      db
        .select({
          total: sql<number>`count(*)::int`,
          solo: sql<number>`count(*) filter (where ${photos.captureMode} = 'solo')::int`,
          dual: sql<number>`count(*) filter (where ${photos.captureMode} = 'dual')::int`,
        })
        .from(photos)
        .where(and(gte(photos.createdAt, since), eq(photos.deletionStatus, 'active'))),
      db
        .select({
          day: sql<string>`to_char(date_trunc('day', ${feedPosts.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`,
          count: sql<number>`count(*)::int`,
        })
        .from(feedPosts)
        .where(and(gte(feedPosts.createdAt, since), isNull(feedPosts.deletedAt)))
        .groupBy(sql`date_trunc('day', ${feedPosts.createdAt} at time zone 'UTC')`)
        .orderBy(sql`date_trunc('day', ${feedPosts.createdAt} at time zone 'UTC') asc`),
      db
        .select({
          day: sql<string>`to_char(date_trunc('day', ${messages.createdAt} at time zone 'UTC'), 'YYYY-MM-DD')`,
          count: sql<number>`count(*)::int`,
        })
        .from(messages)
        .where(and(gte(messages.createdAt, since), isNull(messages.deletedForEveryoneAt)))
        .groupBy(sql`date_trunc('day', ${messages.createdAt} at time zone 'UTC')`)
        .orderBy(sql`date_trunc('day', ${messages.createdAt} at time zone 'UTC') asc`),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(users)
        .where(and(isNotNull(users.lastActiveAt), gte(users.lastActiveAt, since))),
    ]);

    const mapSeries = (rows: Array<{ day: string; count: number }>): AdminTimeSeriesPoint[] =>
      rows.map((r) => ({ date: toDayString(r.day), count: r.count ?? 0 }));

    const sumSeries = (rows: AdminTimeSeriesPoint[]): number =>
      rows.reduce((acc, item) => acc + item.count, 0);

    const registrations = mapSeries(regSeries);
    const dailyActiveUsers = mapSeries(dauSeries);
    const connectionsSeries = mapSeries(connSeries);
    const sessionsSeries = mapSeries(sessSeries);
    const photoboothCaptures = mapSeries(photoSeries);
    const feedPostsSeries = mapSeries(postSeries);
    const messagesSeries = mapSeries(msgSeries);

    const pm = photoModeTotals[0];

    return {
      range,
      days,
      periodLabel: `Last ${days} days (UTC)`,
      generatedAt: now.toISOString(),
      totals: {
        registrations: sumSeries(registrations),
        activeUsersInPeriod: activeInPeriodRow[0]?.count ?? 0,
        connections: sumSeries(connectionsSeries),
        sessions: sumSeries(sessionsSeries),
        photoboothCaptures: pm?.total ?? 0,
        soloCaptures: pm?.solo ?? 0,
        dualCaptures: pm?.dual ?? 0,
        feedPosts: sumSeries(feedPostsSeries),
        messagesSent: sumSeries(messagesSeries),
      },
      series: {
        registrations,
        dailyActiveUsers,
        connections: connectionsSeries,
        sessions: sessionsSeries,
        photoboothCaptures,
        feedPosts: feedPostsSeries,
        messages: messagesSeries,
      },
      methodologyNotes: {
        dailyActiveUsers:
          'Derived from accounts whose most recent recorded activity timestamp (users.last_active_at) falls on each UTC day.',
        messages:
          'Aggregate non-deleted message row counts only. Private message bodies are never inspected or exported.',
      },
    };
  } catch (error) {
    wrapAdminDbError('Failed to fetch admin analytics:', error);
  }
}

// --- 6. READ-ONLY AUDIT LOGS ---

export interface AdminAuditLogItem {
  id: string;
  eventType: string;
  outcome: 'allowed' | 'denied' | 'completed';
  actorUserId: string | null;
  actorUsername: string | null;
  targetUserId: string | null;
  targetUsername: string | null;
  reportId: string | null;
  sessionId: string | null;
  photoId: string | null;
  reason: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdminAuditLogsResponse {
  items: AdminAuditLogItem[];
  availableEventTypes: string[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
}

export async function listAdminAuditLogs(params: {
  eventType?: string;
  outcome?: AdminAuditOutcomeFilter;
  actorQuery?: string;
  fromDate?: Date | null;
  toDate?: Date | null;
  page: number;
  pageSize: number;
}): Promise<AdminAuditLogsResponse> {
  try {
    const conditions = [];

    if (params.eventType && params.eventType !== 'all') {
      conditions.push(eq(safetyAuditEvents.eventType, params.eventType));
    }

    if (params.outcome && params.outcome !== 'all') {
      conditions.push(eq(safetyAuditEvents.outcome, params.outcome));
    }

    if (params.fromDate) {
      conditions.push(gte(safetyAuditEvents.createdAt, params.fromDate));
    }

    if (params.toDate) {
      conditions.push(lte(safetyAuditEvents.createdAt, params.toDate));
    }

    const trimmedActor = params.actorQuery?.trim() ?? '';
    if (trimmedActor) {
      if (UUID_RE.test(trimmedActor)) {
        conditions.push(
          or(
            eq(safetyAuditEvents.actorUserId, trimmedActor),
            eq(safetyAuditEvents.targetUserId, trimmedActor)
          )
        );
      } else {
        const likePattern = `%${trimmedActor.replace(/[%_\\]/g, '\\$&')}%`;
        const matchingProfiles = await db
          .select({ userId: profiles.userId })
          .from(profiles)
          .where(or(ilike(profiles.username, likePattern), ilike(profiles.displayName, likePattern)))
          .limit(50);

        const matchedIds = matchingProfiles.map((p) => p.userId);
        if (matchedIds.length === 0) {
          return {
            items: [],
            availableEventTypes: [],
            pagination: {
              page: params.page,
              pageSize: params.pageSize,
              totalCount: 0,
              totalPages: 1,
            },
          };
        }
        conditions.push(
          or(
            inArray(safetyAuditEvents.actorUserId, matchedIds),
            inArray(safetyAuditEvents.targetUserId, matchedIds)
          )
        );
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (params.page - 1) * params.pageSize;

    const [countRows, rows, distinctEventRows] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(safetyAuditEvents)
        .where(whereClause),
      db
        .select()
        .from(safetyAuditEvents)
        .where(whereClause)
        .orderBy(desc(safetyAuditEvents.createdAt), desc(safetyAuditEvents.id))
        .limit(params.pageSize)
        .offset(offset),
      db
        .selectDistinct({ eventType: safetyAuditEvents.eventType })
        .from(safetyAuditEvents)
        .orderBy(safetyAuditEvents.eventType)
        .limit(100),
    ]);

    const totalCount = countRows[0]?.count ?? 0;
    const totalPages = Math.max(1, Math.ceil(totalCount / params.pageSize));

    const userIds = Array.from(
      new Set(
        rows
          .flatMap((r) => [r.actorUserId, r.targetUserId])
          .filter((id): id is string => Boolean(id))
      )
    );

    const profileRows =
      userIds.length > 0
        ? await db
            .select({ userId: profiles.userId, username: profiles.username })
            .from(profiles)
            .where(inArray(profiles.userId, userIds))
        : [];
    const nameMap = new Map(profileRows.map((p) => [p.userId, p.username]));

    const items: AdminAuditLogItem[] = rows.map((row) => {
      const metadata = (row.metadata ?? {}) as Record<string, unknown>;
      const reason = typeof metadata.reason === 'string' ? metadata.reason : null;
      return {
        id: row.id,
        eventType: row.eventType,
        outcome: row.outcome as 'allowed' | 'denied' | 'completed',
        actorUserId: row.actorUserId,
        actorUsername: row.actorUserId ? nameMap.get(row.actorUserId) ?? null : null,
        targetUserId: row.targetUserId,
        targetUsername: row.targetUserId ? nameMap.get(row.targetUserId) ?? null : null,
        reportId: row.reportId,
        sessionId: row.sessionId,
        photoId: row.photoId,
        reason,
        metadata,
        createdAt: row.createdAt.toISOString(),
      };
    });

    return {
      items,
      availableEventTypes: distinctEventRows.map((r) => r.eventType),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        totalCount,
        totalPages,
      },
    };
  } catch (error) {
    wrapAdminDbError('Failed to list admin audit logs:', error);
  }
}
