import { and, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  blocks,
  connectionRequests,
  connections,
  conversations,
  feedNotifications,
  feedPosts,
  messageRequests,
  messages,
  moderationActions,
  photoAssets,
  photoShares,
  photos,
  postComments,
  profiles,
  reports,
  safetyAuditEvents,
  sessions,
  users,
} from './schema.ts';
import { DomainError } from './repository.ts';
import { canonicalConnectionPair, type ReportCategory } from '../lib/discovery.ts';
import {
  deriveNextReportStatusForAction,
  evaluateModerationPermission,
  isDuplicateOpenReport,
  sanitizeAuditMetadata,
  type AccountStatus,
  type ModerationActionType,
  type ReportStatus,
  type ReportTargetType,
  type UserRole,
  type ValidatedModerationActionInput,
  type ValidatedSafetyReportInput,
} from '../lib/safety.ts';
import { validateUsername } from '../lib/validation.ts';
import { terminateAllActiveSessionsForUser } from './session-repository.ts';
import { revokeAllSharesBetweenUsers } from './gallery-repository.ts';
import { canViewerSeeFeedPostById } from './feed-repository.ts';
import type { MediaStorageAdapter } from '../server/storage/types.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function wrapSafetyDbError(message: string, error: unknown): never {
  if (error instanceof DomainError) {
    throw error;
  }
  console.error(message, error);
  throw new DomainError(
    500,
    'SAFETY_DATABASE_ERROR',
    'Unable to complete your safety request right now. Please try again.',
    { cause: error }
  );
}

export interface AuditEventInput {
  eventType: string;
  actorUserId?: string | null;
  targetUserId?: string | null;
  sessionId?: string | null;
  photoId?: string | null;
  reportId?: string | null;
  outcome?: 'allowed' | 'denied' | 'completed';
  metadata?: Record<string, unknown>;
}

/**
 * Records a structured security or moderation audit event with server-generated
 * timestamps and strictly sanitized metadata (never secrets, tokens, or signed URLs).
 */
export async function recordSafetyAuditEvent(input: AuditEventInput): Promise<void> {
  try {
    await db.insert(safetyAuditEvents).values({
      eventType: input.eventType.slice(0, 80),
      actorUserId: input.actorUserId && UUID_RE.test(input.actorUserId) ? input.actorUserId : null,
      targetUserId:
        input.targetUserId && UUID_RE.test(input.targetUserId) ? input.targetUserId : null,
      sessionId: input.sessionId && UUID_RE.test(input.sessionId) ? input.sessionId : null,
      photoId: input.photoId && UUID_RE.test(input.photoId) ? input.photoId : null,
      reportId: input.reportId && UUID_RE.test(input.reportId) ? input.reportId : null,
      outcome: input.outcome ?? 'completed',
      metadata: sanitizeAuditMetadata(input.metadata),
    });
  } catch (err) {
    // Audit write failures are logged to server stderr without leaking payload secrets
    console.error('Failed to persist safety_audit_events row:', (err as Error)?.message ?? err);
  }
}

async function resolveReportTarget(input: { targetUsername?: string; targetUserId?: string }) {
  if (input.targetUserId) {
    const id = input.targetUserId.trim().toLowerCase();
    if (!UUID_RE.test(id)) {
      throw new DomainError(400, 'INVALID_TARGET', 'Invalid target user ID.');
    }
    const [row] = await db
      .select({
        userId: users.id,
        accountStatus: users.accountStatus,
        username: profiles.username,
      })
      .from(users)
      .leftJoin(profiles, eq(users.id, profiles.userId))
      .where(eq(users.id, id))
      .limit(1);
    return row ?? null;
  }

  if (input.targetUsername) {
    const check = validateUsername(input.targetUsername);
    if (!check.valid) {
      throw new DomainError(404, 'PROFILE_NOT_FOUND', 'Account not found.');
    }
    const [row] = await db
      .select({
        userId: users.id,
        accountStatus: users.accountStatus,
        username: profiles.username,
      })
      .from(profiles)
      .innerJoin(users, eq(profiles.userId, users.id))
      .where(eq(profiles.username, check.normalized))
      .limit(1);
    return row ?? null;
  }

  throw new DomainError(400, 'INVALID_TARGET', 'Specify a targetUsername or targetUserId.');
}

export interface SubmitSafetyReportResult {
  reportId: string;
  status: ReportStatus;
  targetType: ReportTargetType;
  category: ReportCategory;
  blocked: boolean;
  reportedUserId: string;
  createdAt: string;
}

/**
 * Transactional safety report submission with:
 * - Target resolution & self-report prevention
 * - Optional evidence reference validation (session membership, photo/share relationship)
 * - Duplicate open-report protection
 * - Optional atomic bidirectional block + connection/request severing
 * - Structured safety audit logging
 */
export async function submitSafetyReport(
  reporterId: string,
  input: ValidatedSafetyReportInput & {
    targetUsername?: string;
    targetUserId?: string;
  }
): Promise<SubmitSafetyReportResult> {
  try {
    const target = await resolveReportTarget({
      targetUsername: input.targetUsername,
      targetUserId: input.targetUserId,
    });
    if (!target) {
      throw new DomainError(404, 'PROFILE_NOT_FOUND', 'Account not found.');
    }
    if (target.userId === reporterId) {
      throw new DomainError(400, 'SELF_ACTION', 'You cannot report your own account.');
    }

    // Validate optional evidence references belong to a real interaction involving reporter & target
    if (input.sessionId) {
      const [sess] = await db
        .select({
          id: sessions.id,
          initiatorId: sessions.initiatorId,
          inviteeId: sessions.inviteeId,
        })
        .from(sessions)
        .where(eq(sessions.id, input.sessionId))
        .limit(1);

      const involvesBoth =
        sess &&
        ((sess.initiatorId === reporterId && sess.inviteeId === target.userId) ||
          (sess.initiatorId === target.userId && sess.inviteeId === reporterId));
      if (!involvesBoth) {
        throw new DomainError(
          403,
          'INVALID_EVIDENCE_REFERENCE',
          'You can only attach a session reference from a session you shared with the reported account.'
        );
      }
    }

    if (input.shareId) {
      const [share] = await db
        .select({
          id: photoShares.id,
          photoId: photoShares.photoId,
          ownerUserId: photoShares.ownerUserId,
          recipientUserId: photoShares.recipientUserId,
          coParticipantUserId: photoShares.coParticipantUserId,
        })
        .from(photoShares)
        .where(eq(photoShares.id, input.shareId))
        .limit(1);

      const reporterInShare =
        share &&
        (share.ownerUserId === reporterId ||
          share.recipientUserId === reporterId ||
          share.coParticipantUserId === reporterId);
      const targetInShare =
        share &&
        (share.ownerUserId === target.userId ||
          share.recipientUserId === target.userId ||
          share.coParticipantUserId === target.userId);

      if (!reporterInShare || !targetInShare) {
        throw new DomainError(
          403,
          'INVALID_EVIDENCE_REFERENCE',
          'You can only attach a shared media reference that involves both accounts.'
        );
      }
      if (input.photoId && share.photoId !== input.photoId) {
        throw new DomainError(
          400,
          'INVALID_EVIDENCE_REFERENCE',
          'The provided photoId does not match the referenced share.'
        );
      }
    } else if (input.photoId) {
      const [photo] = await db
        .select({
          id: photos.id,
          ownerUserId: photos.ownerUserId,
          coParticipantUserId: photos.coParticipantUserId,
        })
        .from(photos)
        .where(eq(photos.id, input.photoId))
        .limit(1);

      if (!photo) {
        throw new DomainError(404, 'INVALID_EVIDENCE_REFERENCE', 'Referenced photo was not found.');
      }

      // Reporter must be owner, co-participant, or share recipient of the photo
      let reporterHasAccess =
        photo.ownerUserId === reporterId || photo.coParticipantUserId === reporterId;
      if (!reporterHasAccess) {
        const [shareRow] = await db
          .select({ id: photoShares.id })
          .from(photoShares)
          .where(and(eq(photoShares.photoId, photo.id), eq(photoShares.recipientUserId, reporterId)))
          .limit(1);
        reporterHasAccess = Boolean(shareRow);
      }
      if (!reporterHasAccess) {
        throw new DomainError(
          403,
          'INVALID_EVIDENCE_REFERENCE',
          'You can only attach photo evidence from media you have authorized access to.'
        );
      }
    }

    let resolvedConversationId = input.conversationId ?? null;
    if (input.messageId) {
      const [msgRow] = await db
        .select({
          id: messages.id,
          conversationId: messages.conversationId,
        })
        .from(messages)
        .where(eq(messages.id, input.messageId))
        .limit(1);

      if (!msgRow) {
        throw new DomainError(404, 'INVALID_EVIDENCE_REFERENCE', 'Referenced message was not found.');
      }
      if (resolvedConversationId && resolvedConversationId !== msgRow.conversationId) {
        throw new DomainError(
          400,
          'INVALID_EVIDENCE_REFERENCE',
          'The referenced message does not belong to the specified conversation.'
        );
      }
      resolvedConversationId = msgRow.conversationId;
    }

    if (resolvedConversationId) {
      const [conv] = await db
        .select({
          id: conversations.id,
          userAId: conversations.userAId,
          userBId: conversations.userBId,
        })
        .from(conversations)
        .where(eq(conversations.id, resolvedConversationId))
        .limit(1);

      const involvesBoth =
        conv &&
        ((conv.userAId === reporterId && conv.userBId === target.userId) ||
          (conv.userAId === target.userId && conv.userBId === reporterId));
      if (!involvesBoth) {
        throw new DomainError(
          403,
          'INVALID_EVIDENCE_REFERENCE',
          'You can only attach a conversation or message reference shared with the reported account.'
        );
      }
    }

    let resolvedPostId = input.postId ?? null;
    const resolvedCommentId = input.commentId ?? null;
    if (resolvedCommentId) {
      const [commentRow] = await db
        .select({
          id: postComments.id,
          postId: postComments.postId,
          authorUserId: postComments.authorUserId,
          deletedAt: postComments.deletedAt,
        })
        .from(postComments)
        .where(eq(postComments.id, resolvedCommentId))
        .limit(1);

      if (!commentRow || commentRow.deletedAt !== null) {
        throw new DomainError(404, 'INVALID_EVIDENCE_REFERENCE', 'Referenced comment was not found.');
      }
      if (commentRow.authorUserId !== target.userId) {
        throw new DomainError(
          400,
          'INVALID_EVIDENCE_REFERENCE',
          'Referenced comment does not belong to the reported account.'
        );
      }
      if (resolvedPostId && resolvedPostId !== commentRow.postId) {
        throw new DomainError(
          400,
          'INVALID_EVIDENCE_REFERENCE',
          'Referenced comment does not belong to the specified feed post.'
        );
      }
      resolvedPostId = commentRow.postId;
    }

    if (resolvedPostId) {
      const [postRow] = await db
        .select({
          id: feedPosts.id,
          authorUserId: feedPosts.authorUserId,
          photoId: feedPosts.photoId,
          deletedAt: feedPosts.deletedAt,
        })
        .from(feedPosts)
        .where(eq(feedPosts.id, resolvedPostId))
        .limit(1);

      if (!postRow || postRow.deletedAt !== null) {
        throw new DomainError(404, 'INVALID_EVIDENCE_REFERENCE', 'Referenced feed post was not found.');
      }
      if (!resolvedCommentId && postRow.authorUserId !== target.userId) {
        throw new DomainError(
          400,
          'INVALID_EVIDENCE_REFERENCE',
          'Referenced feed post does not belong to the reported account.'
        );
      }
      const canSeePost = await canViewerSeeFeedPostById(reporterId, resolvedPostId);
      if (!canSeePost) {
        throw new DomainError(
          403,
          'INVALID_EVIDENCE_REFERENCE',
          'You can only report feed posts or comments you are authorized to view.'
        );
      }
    }

    const pair = canonicalConnectionPair(reporterId, target.userId);
    const now = new Date();

    const created = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pair.lockKey}))`);

      // Duplicate open/recent report protection
      const existingReports = await tx
        .select({
          id: reports.id,
          status: reports.status,
          targetType: reports.targetType,
          category: reports.category,
          sessionId: reports.sessionId,
          photoId: reports.photoId,
          shareId: reports.shareId,
          createdAt: reports.createdAt,
        })
        .from(reports)
        .where(and(eq(reports.reporterId, reporterId), eq(reports.reportedUserId, target.userId)))
        .orderBy(desc(reports.createdAt))
        .limit(20);

      const dup = existingReports.find((row) =>
        isDuplicateOpenReport(
          row,
          {
            targetType: input.targetType,
            category: input.category,
            sessionId: input.sessionId,
            photoId: input.photoId,
            shareId: input.shareId,
          },
          now
        )
      );

      if (dup) {
        throw new DomainError(
          409,
          'DUPLICATE_REPORT',
          'You already have an active or recently submitted report for this issue. Our trust team has received it.'
        );
      }

      const [inserted] = await tx
        .insert(reports)
        .values({
          reporterId,
          reportedUserId: target.userId,
          targetType: input.targetType,
          category: input.category,
          details: input.details,
          sessionId: input.sessionId,
          photoId: input.photoId,
          shareId: input.shareId,
          conversationId: resolvedConversationId,
          messageId: input.messageId ?? null,
          postId: resolvedPostId,
          commentId: resolvedCommentId,
          status: 'open',
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      if (input.alsoBlock) {
        await tx
          .insert(blocks)
          .values({
            blockerId: reporterId,
            blockedId: target.userId,
            reason: `Reported: ${input.category}`,
          })
          .onConflictDoNothing({
            target: [blocks.blockerId, blocks.blockedId],
          });

        await tx
          .delete(connections)
          .where(
            and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId))
          );

        await tx
          .update(connectionRequests)
          .set({
            status: 'canceled',
            respondedAt: now,
          })
          .where(
            and(
              eq(connectionRequests.status, 'pending'),
              or(
                and(
                  eq(connectionRequests.senderId, reporterId),
                  eq(connectionRequests.recipientId, target.userId)
                ),
                and(
                  eq(connectionRequests.senderId, target.userId),
                  eq(connectionRequests.recipientId, reporterId)
                )
              )
            )
          );

        await tx
          .update(messageRequests)
          .set({
            status: 'canceled',
            respondedAt: now,
            updatedAt: now,
          })
          .where(
            and(
              eq(messageRequests.status, 'pending'),
              or(
                and(
                  eq(messageRequests.senderId, reporterId),
                  eq(messageRequests.recipientId, target.userId)
                ),
                and(
                  eq(messageRequests.senderId, target.userId),
                  eq(messageRequests.recipientId, reporterId)
                )
              )
            )
          );

        // Phase 14: Remove any pending feed notifications between blocked pair
        await tx
          .delete(feedNotifications)
          .where(
            or(
              and(
                eq(feedNotifications.recipientUserId, reporterId),
                eq(feedNotifications.actorUserId, target.userId)
              ),
              and(
                eq(feedNotifications.recipientUserId, target.userId),
                eq(feedNotifications.actorUserId, reporterId)
              )
            )
          );
      }

      return inserted;
    });

    await recordSafetyAuditEvent({
      eventType: 'report_submitted',
      actorUserId: reporterId,
      targetUserId: target.userId,
      sessionId: input.sessionId,
      photoId: input.photoId,
      reportId: created.id,
      outcome: 'completed',
      metadata: {
        targetType: input.targetType,
        category: input.category,
        alsoBlock: input.alsoBlock,
        hasSessionRef: Boolean(input.sessionId),
        hasPhotoRef: Boolean(input.photoId),
        hasShareRef: Boolean(input.shareId),
        hasConversationRef: Boolean(resolvedConversationId),
        hasMessageRef: Boolean(input.messageId),
        hasPostRef: Boolean(resolvedPostId),
        hasCommentRef: Boolean(resolvedCommentId),
      },
    });

    if (input.alsoBlock) {
      await recordSafetyAuditEvent({
        eventType: 'block_created',
        actorUserId: reporterId,
        targetUserId: target.userId,
        reportId: created.id,
        outcome: 'completed',
        metadata: { source: 'report_also_block', category: input.category },
      });
    }

    return {
      reportId: created.id,
      status: created.status as ReportStatus,
      targetType: created.targetType as ReportTargetType,
      category: created.category as ReportCategory,
      blocked: input.alsoBlock,
      reportedUserId: target.userId,
      createdAt: created.createdAt.toISOString(),
    };
  } catch (error) {
    wrapSafetyDbError('Failed to submit safety report:', error);
  }
}

export interface MySubmittedReportItem {
  reportId: string;
  targetType: ReportTargetType;
  category: ReportCategory;
  status: ReportStatus;
  reportedUsername: string;
  detailsPreview: string;
  hasSessionRef: boolean;
  hasMediaRef: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Returns only the authenticated user's own submitted reports.
 * Never exposes internal moderation notes, moderator identities, or target PII.
 */
export async function listMySubmittedReports(reporterId: string): Promise<MySubmittedReportItem[]> {
  try {
    const rows = await db
      .select({
        id: reports.id,
        targetType: reports.targetType,
        category: reports.category,
        status: reports.status,
        details: reports.details,
        sessionId: reports.sessionId,
        photoId: reports.photoId,
        shareId: reports.shareId,
        createdAt: reports.createdAt,
        updatedAt: reports.updatedAt,
        reportedUsername: profiles.username,
      })
      .from(reports)
      .leftJoin(profiles, eq(reports.reportedUserId, profiles.userId))
      .where(eq(reports.reporterId, reporterId))
      .orderBy(desc(reports.createdAt))
      .limit(50);

    return rows.map((row) => ({
      reportId: row.id,
      targetType: row.targetType as ReportTargetType,
      category: row.category as ReportCategory,
      status: row.status as ReportStatus,
      reportedUsername: row.reportedUsername ?? 'account_unavailable',
      detailsPreview: row.details.length > 140 ? `${row.details.slice(0, 140)}…` : row.details,
      hasSessionRef: Boolean(row.sessionId),
      hasMediaRef: Boolean(row.photoId || row.shareId),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
  } catch (error) {
    wrapSafetyDbError('Failed to list submitted reports:', error);
  }
}

// --- RESTRICTED MODERATION WORKSPACE QUERIES & ACTIONS ---

export interface ModerationUserSnapshot {
  userId: string;
  username: string;
  displayName: string;
  role: UserRole;
  accountStatus: AccountStatus;
  ageVerificationStatus: string;
  warningCount: number;
  restrictionReason: string | null;
  restrictionExpiresAt: string | null;
  createdAt: string;
}

export interface ModerationQueueItem {
  reportId: string;
  status: ReportStatus;
  targetType: ReportTargetType;
  category: ReportCategory;
  details: string;
  resolutionNotes: string;
  reporter: {
    userId: string;
    username: string;
    displayName: string;
  };
  reportedUser: ModerationUserSnapshot;
  sessionId: string | null;
  photoId: string | null;
  shareId: string | null;
  reviewedByUsername: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ModerationActionHistoryItem {
  id: string;
  reportId: string | null;
  actionType: ModerationActionType;
  reason: string;
  expiresAt: string | null;
  moderatorId: string | null;
  moderatorUsername: string;
  targetPhotoId: string | null;
  targetShareId: string | null;
  createdAt: string;
}

export interface ModerationReportDetailView extends ModerationQueueItem {
  sessionEvidence: {
    sessionId: string;
    status: string;
    endReason: string | null;
    createdAt: string;
    endedAt: string | null;
  } | null;
  mediaEvidence: {
    photoId: string;
    primaryAssetId: string;
    thumbnailAssetId: string | null;
    title: string;
    captureMode: string;
    deletionStatus: string;
    moderationStatus: string;
    moderationReason: string | null;
    ownerUserId: string;
    createdAt: string;
  } | null;
  shareEvidence: {
    shareId: string;
    status: string;
    requiresDualConsent: boolean;
    ownerUserId: string;
    recipientUserId: string;
    sharedAt: string | null;
    revokedAt: string | null;
  } | null;
  postEvidence: {
    postId: string;
    photoId: string;
    caption: string;
    audience: string;
    moderationStatus: string;
    moderationReason: string | null;
    deletedAt: string | null;
    createdAt: string;
  } | null;
  commentEvidence: {
    commentId: string;
    postId: string;
    bodyText: string;
    moderationStatus: string;
    moderationReason: string | null;
    deletedAt: string | null;
    createdAt: string;
  } | null;
  priorReportCountAgainstUser: number;
  actionsHistory: ModerationActionHistoryItem[];
}

export async function listModerationQueue(filters: {
  status?: string;
  category?: string;
  targetType?: string;
  limit?: number;
}): Promise<{
  items: ModerationQueueItem[];
  countsByStatus: Record<ReportStatus, number>;
}> {
  try {
    const limit = Math.max(1, Math.min(100, filters.limit ?? 40));

    const countRows = await db
      .select({
        status: reports.status,
        count: sql<number>`count(*)::int`,
      })
      .from(reports)
      .groupBy(reports.status);

    const countsByStatus: Record<ReportStatus, number> = {
      open: 0,
      reviewing: 0,
      needs_more_review: 0,
      resolved: 0,
      dismissed: 0,
    };
    for (const r of countRows) {
      if (r.status in countsByStatus) {
        countsByStatus[r.status as ReportStatus] = Number(r.count) || 0;
      }
    }

    const conditions = [];
    if (filters.status && filters.status !== 'all') {
      conditions.push(eq(reports.status, filters.status));
    }
    if (filters.category && filters.category !== 'all') {
      conditions.push(eq(reports.category, filters.category));
    }
    if (filters.targetType && filters.targetType !== 'all') {
      conditions.push(eq(reports.targetType, filters.targetType));
    }

    const reportRows = await db
      .select()
      .from(reports)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(reports.createdAt))
      .limit(limit);

    const userIds = Array.from(
      new Set(
        reportRows.flatMap((r) => [
          r.reporterId,
          r.reportedUserId,
          ...(r.reviewedByUserId ? [r.reviewedByUserId] : []),
        ])
      )
    );

    const userRows =
      userIds.length > 0
        ? await db
            .select({
              id: users.id,
              role: users.role,
              accountStatus: users.accountStatus,
              ageVerificationStatus: users.ageVerificationStatus,
              warningCount: users.warningCount,
              restrictionReason: users.restrictionReason,
              restrictionExpiresAt: users.restrictionExpiresAt,
              createdAt: users.createdAt,
              username: profiles.username,
              displayName: profiles.displayName,
            })
            .from(users)
            .leftJoin(profiles, eq(users.id, profiles.userId))
            .where(inArray(users.id, userIds))
        : [];

    const userMap = new Map(userRows.map((u) => [u.id, u]));

    const items: ModerationQueueItem[] = reportRows.map((row) => {
      const reporter = userMap.get(row.reporterId);
      const target = userMap.get(row.reportedUserId);
      const reviewer = row.reviewedByUserId ? userMap.get(row.reviewedByUserId) : null;

      return {
        reportId: row.id,
        status: row.status as ReportStatus,
        targetType: row.targetType as ReportTargetType,
        category: row.category as ReportCategory,
        details: row.details,
        resolutionNotes: row.resolutionNotes,
        reporter: {
          userId: row.reporterId,
          username: reporter?.username ?? 'unknown_member',
          displayName: reporter?.displayName ?? 'Member',
        },
        reportedUser: {
          userId: row.reportedUserId,
          username: target?.username ?? 'unknown_member',
          displayName: target?.displayName ?? 'Member',
          role: (target?.role ?? 'member') as UserRole,
          accountStatus: (target?.accountStatus ?? 'active') as AccountStatus,
          ageVerificationStatus: target?.ageVerificationStatus ?? 'unverified',
          warningCount: target?.warningCount ?? 0,
          restrictionReason: target?.restrictionReason ?? null,
          restrictionExpiresAt: target?.restrictionExpiresAt
            ? target.restrictionExpiresAt.toISOString()
            : null,
          createdAt: target?.createdAt ? target.createdAt.toISOString() : row.createdAt.toISOString(),
        },
        sessionId: row.sessionId,
        photoId: row.photoId,
        shareId: row.shareId,
        reviewedByUsername: reviewer?.username ?? null,
        reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      };
    });

    return { items, countsByStatus };
  } catch (error) {
    wrapSafetyDbError('Failed to list moderation queue:', error);
  }
}

export async function getModerationReportDetail(reportId: string): Promise<ModerationReportDetailView> {
  if (!UUID_RE.test(reportId)) {
    throw new DomainError(404, 'REPORT_NOT_FOUND', 'Report not found.');
  }
  try {
    const [row] = await db.select().from(reports).where(eq(reports.id, reportId)).limit(1);
    if (!row) {
      throw new DomainError(404, 'REPORT_NOT_FOUND', 'Report not found.');
    }

    const actionRows = await db
      .select()
      .from(moderationActions)
      .where(
        or(
          eq(moderationActions.reportId, row.id),
          eq(moderationActions.targetUserId, row.reportedUserId)
        )
      )
      .orderBy(desc(moderationActions.createdAt))
      .limit(30);

    const userIds = Array.from(
      new Set([
        row.reporterId,
        row.reportedUserId,
        ...(row.reviewedByUserId ? [row.reviewedByUserId] : []),
        ...actionRows.map((a) => a.moderatorId).filter((id): id is string => Boolean(id)),
      ])
    );

    const userRows = await db
      .select({
        id: users.id,
        role: users.role,
        accountStatus: users.accountStatus,
        ageVerificationStatus: users.ageVerificationStatus,
        warningCount: users.warningCount,
        restrictionReason: users.restrictionReason,
        restrictionExpiresAt: users.restrictionExpiresAt,
        createdAt: users.createdAt,
        username: profiles.username,
        displayName: profiles.displayName,
      })
      .from(users)
      .leftJoin(profiles, eq(users.id, profiles.userId))
      .where(inArray(users.id, userIds));

    const userMap = new Map(userRows.map((u) => [u.id, u]));
    const reporter = userMap.get(row.reporterId);
    const target = userMap.get(row.reportedUserId);
    const reviewer = row.reviewedByUserId ? userMap.get(row.reviewedByUserId) : null;

    const [priorCountRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(reports)
      .where(eq(reports.reportedUserId, row.reportedUserId));

    let sessionEvidence: ModerationReportDetailView['sessionEvidence'] = null;
    if (row.sessionId) {
      const [sess] = await db
        .select({
          id: sessions.id,
          status: sessions.status,
          endReason: sessions.endReason,
          createdAt: sessions.createdAt,
          endedAt: sessions.endedAt,
        })
        .from(sessions)
        .where(eq(sessions.id, row.sessionId))
        .limit(1);
      if (sess) {
        sessionEvidence = {
          sessionId: sess.id,
          status: sess.status,
          endReason: sess.endReason,
          createdAt: sess.createdAt.toISOString(),
          endedAt: sess.endedAt ? sess.endedAt.toISOString() : null,
        };
      }
    }

    let shareEvidence: ModerationReportDetailView['shareEvidence'] = null;
    let resolvedPhotoId = row.photoId;
    if (row.shareId) {
      const [share] = await db
        .select()
        .from(photoShares)
        .where(eq(photoShares.id, row.shareId))
        .limit(1);
      if (share) {
        shareEvidence = {
          shareId: share.id,
          status: share.status,
          requiresDualConsent: share.requiresDualConsent,
          ownerUserId: share.ownerUserId,
          recipientUserId: share.recipientUserId,
          sharedAt: share.sharedAt ? share.sharedAt.toISOString() : null,
          revokedAt: share.revokedAt ? share.revokedAt.toISOString() : null,
        };
        if (!resolvedPhotoId) {
          resolvedPhotoId = share.photoId;
        }
      }
    }

    let mediaEvidence: ModerationReportDetailView['mediaEvidence'] = null;
    if (resolvedPhotoId) {
      const [photo] = await db
        .select()
        .from(photos)
        .where(eq(photos.id, resolvedPhotoId))
        .limit(1);
      if (photo) {
        mediaEvidence = {
          photoId: photo.id,
          primaryAssetId: photo.primaryAssetId,
          thumbnailAssetId: photo.thumbnailAssetId,
          title: photo.title,
          captureMode: photo.captureMode,
          deletionStatus: photo.deletionStatus,
          moderationStatus: photo.moderationStatus,
          moderationReason: photo.moderationReason,
          ownerUserId: photo.ownerUserId,
          createdAt: photo.createdAt.toISOString(),
        };
      }
    }

    let postEvidence: ModerationReportDetailView['postEvidence'] = null;
    if (row.postId) {
      const [post] = await db.select().from(feedPosts).where(eq(feedPosts.id, row.postId)).limit(1);
      if (post) {
        postEvidence = {
          postId: post.id,
          photoId: post.photoId,
          caption: post.caption,
          audience: post.audience,
          moderationStatus: post.moderationStatus,
          moderationReason: post.moderationReason,
          deletedAt: post.deletedAt ? post.deletedAt.toISOString() : null,
          createdAt: post.createdAt.toISOString(),
        };
      }
    }

    let commentEvidence: ModerationReportDetailView['commentEvidence'] = null;
    if (row.commentId) {
      const [comment] = await db
        .select()
        .from(postComments)
        .where(eq(postComments.id, row.commentId))
        .limit(1);
      if (comment) {
        commentEvidence = {
          commentId: comment.id,
          postId: comment.postId,
          bodyText: comment.bodyText,
          moderationStatus: comment.moderationStatus,
          moderationReason: comment.moderationReason,
          deletedAt: comment.deletedAt ? comment.deletedAt.toISOString() : null,
          createdAt: comment.createdAt.toISOString(),
        };
      }
    }

    return {
      reportId: row.id,
      status: row.status as ReportStatus,
      targetType: row.targetType as ReportTargetType,
      category: row.category as ReportCategory,
      details: row.details,
      resolutionNotes: row.resolutionNotes,
      reporter: {
        userId: row.reporterId,
        username: reporter?.username ?? 'unknown_member',
        displayName: reporter?.displayName ?? 'Member',
      },
      reportedUser: {
        userId: row.reportedUserId,
        username: target?.username ?? 'unknown_member',
        displayName: target?.displayName ?? 'Member',
        role: (target?.role ?? 'member') as UserRole,
        accountStatus: (target?.accountStatus ?? 'active') as AccountStatus,
        ageVerificationStatus: target?.ageVerificationStatus ?? 'unverified',
        warningCount: target?.warningCount ?? 0,
        restrictionReason: target?.restrictionReason ?? null,
        restrictionExpiresAt: target?.restrictionExpiresAt
          ? target.restrictionExpiresAt.toISOString()
          : null,
        createdAt: target?.createdAt ? target.createdAt.toISOString() : row.createdAt.toISOString(),
      },
      sessionId: row.sessionId,
      photoId: resolvedPhotoId,
      shareId: row.shareId,
      reviewedByUsername: reviewer?.username ?? null,
      reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      sessionEvidence,
      mediaEvidence,
      shareEvidence,
      postEvidence,
      commentEvidence,
      priorReportCountAgainstUser: Number(priorCountRow?.count ?? 1),
      actionsHistory: actionRows.map((a) => {
        const mod = a.moderatorId ? userMap.get(a.moderatorId) : null;
        return {
          id: a.id,
          reportId: a.reportId,
          actionType: a.actionType as ModerationActionType,
          reason: a.reason,
          expiresAt: a.expiresAt ? a.expiresAt.toISOString() : null,
          moderatorId: a.moderatorId,
          moderatorUsername: mod?.username ?? 'trust_team',
          targetPhotoId: a.targetPhotoId,
          targetShareId: a.targetShareId,
          createdAt: a.createdAt.toISOString(),
        };
      }),
    };
  } catch (error) {
    wrapSafetyDbError('Failed to fetch moderation report detail:', error);
  }
}

export interface ExecuteModerationActionResult {
  actionId: string;
  report: ModerationReportDetailView;
  affectedUserId: string;
  terminatedSessions: Array<{ sessionId: string; participantIds: [string, string] }>;
  shouldDisconnectUserWs: boolean;
}

/**
 * Executes a verified, audited moderation action on a report.
 * Enforces RBAC, self-moderation block, transactional DB updates,
 * media restriction/share revocation, and session termination on account enforcement.
 */
export async function executeModerationAction(
  actor: {
    userId: string;
    role: string;
    accountStatus: string;
    ageVerified18Plus: boolean;
  },
  reportId: string,
  input: ValidatedModerationActionInput
): Promise<ExecuteModerationActionResult> {
  if (!UUID_RE.test(reportId)) {
    throw new DomainError(404, 'REPORT_NOT_FOUND', 'Report not found.');
  }

  try {
    const [reportRow] = await db.select().from(reports).where(eq(reports.id, reportId)).limit(1);
    if (!reportRow) {
      throw new DomainError(404, 'REPORT_NOT_FOUND', 'Report not found.');
    }

    const [targetUser] = await db
      .select({
        id: users.id,
        role: users.role,
        accountStatus: users.accountStatus,
        warningCount: users.warningCount,
      })
      .from(users)
      .where(eq(users.id, reportRow.reportedUserId))
      .limit(1);

    if (!targetUser) {
      throw new DomainError(404, 'USER_NOT_FOUND', 'Reported user account no longer exists.');
    }

    const perm = evaluateModerationPermission({
      actorUserId: actor.userId,
      actorRole: actor.role,
      actorAccountStatus: actor.accountStatus,
      actorAgeVerified18Plus: actor.ageVerified18Plus,
      targetUserId: targetUser.id,
      targetRole: targetUser.role,
      actionType: input.actionType,
    });

    if (!perm.allowed) {
      await recordSafetyAuditEvent({
        eventType: 'moderation_action_denied',
        actorUserId: actor.userId,
        targetUserId: targetUser.id,
        reportId: reportRow.id,
        outcome: 'denied',
        metadata: { actionType: input.actionType, code: perm.code ?? 'FORBIDDEN' },
      });
      throw new DomainError(403, perm.code ?? 'MODERATION_FORBIDDEN', perm.error ?? 'Forbidden.');
    }

    const now = new Date();
    const expiresAt =
      input.actionType === 'restrict_account' && input.durationHours
        ? new Date(now.getTime() + input.durationHours * 60 * 60 * 1000)
        : null;

    const effectivePhotoId = input.targetPhotoId ?? reportRow.photoId;
    const effectiveShareId = input.targetShareId ?? reportRow.shareId;
    const effectivePostId = input.targetPostId ?? reportRow.postId;
    const effectiveCommentId = input.targetCommentId ?? reportRow.commentId;
    const nextReportStatus = deriveNextReportStatusForAction(input.actionType);

    const txResult = await db.transaction(async (tx) => {
      let resolvedPhotoId = effectivePhotoId;
      if (!resolvedPhotoId && effectiveShareId) {
        const [shareRow] = await tx
          .select({ photoId: photoShares.photoId })
          .from(photoShares)
          .where(eq(photoShares.id, effectiveShareId))
          .limit(1);
        resolvedPhotoId = shareRow?.photoId ?? null;
      }

      if (input.actionType === 'warning') {
        await tx
          .update(users)
          .set({
            warningCount: sql`${users.warningCount} + 1`,
            updatedAt: now,
          })
          .where(eq(users.id, targetUser.id));
      } else if (input.actionType === 'restrict_account') {
        await tx
          .update(users)
          .set({
            accountStatus: 'restricted',
            restrictionReason: input.reason,
            restrictionExpiresAt: expiresAt,
            updatedAt: now,
          })
          .where(eq(users.id, targetUser.id));
      } else if (input.actionType === 'suspend_account') {
        await tx
          .update(users)
          .set({
            accountStatus: 'suspended',
            restrictionReason: input.reason,
            restrictionExpiresAt: null,
            updatedAt: now,
          })
          .where(eq(users.id, targetUser.id));
      } else if (input.actionType === 'disable_account') {
        await tx
          .update(users)
          .set({
            accountStatus: 'disabled',
            restrictionReason: input.reason,
            restrictionExpiresAt: null,
            updatedAt: now,
          })
          .where(eq(users.id, targetUser.id));
      } else if (input.actionType === 'reinstate_account') {
        await tx
          .update(users)
          .set({
            accountStatus: 'active',
            restrictionReason: null,
            restrictionExpiresAt: null,
            updatedAt: now,
          })
          .where(eq(users.id, targetUser.id));
      } else if (input.actionType === 'restrict_media') {
        if (!resolvedPhotoId) {
          throw new DomainError(
            400,
            'MEDIA_TARGET_REQUIRED',
            'This report does not reference a photo to restrict.'
          );
        }
        const updatedPhotos = await tx
          .update(photos)
          .set({
            moderationStatus: 'restricted',
            moderationReason: input.reason,
            moderatedAt: now,
            moderatedByUserId: actor.userId,
            updatedAt: now,
          })
          .where(eq(photos.id, resolvedPhotoId))
          .returning({ id: photos.id });

        if (updatedPhotos.length === 0) {
          throw new DomainError(404, 'PHOTO_NOT_FOUND', 'Referenced photo no longer exists.');
        }

        // Immediately revoke all active/pending shares of restricted media
        await tx
          .update(photoShares)
          .set({
            status: 'revoked',
            revokedAt: now,
            revokedByUserId: actor.userId,
            updatedAt: now,
          })
          .where(
            and(
              eq(photoShares.photoId, resolvedPhotoId),
              inArray(photoShares.status, ['pending_consent', 'active'])
            )
          );
      } else if (input.actionType === 'restore_media') {
        if (!resolvedPhotoId) {
          throw new DomainError(
            400,
            'MEDIA_TARGET_REQUIRED',
            'This report does not reference a photo to restore.'
          );
        }
        await tx
          .update(photos)
          .set({
            moderationStatus: 'active',
            moderationReason: null,
            moderatedAt: now,
            moderatedByUserId: actor.userId,
            updatedAt: now,
          })
          .where(eq(photos.id, resolvedPhotoId));
      } else if (input.actionType === 'revoke_share') {
        if (!effectiveShareId && !resolvedPhotoId) {
          throw new DomainError(
            400,
            'SHARE_TARGET_REQUIRED',
            'This report does not reference a photo share to revoke.'
          );
        }
        if (effectiveShareId) {
          await tx
            .update(photoShares)
            .set({
              status: 'revoked',
              revokedAt: now,
              revokedByUserId: actor.userId,
              updatedAt: now,
            })
            .where(
              and(
                eq(photoShares.id, effectiveShareId),
                inArray(photoShares.status, ['pending_consent', 'active'])
              )
            );
        } else if (resolvedPhotoId) {
          await tx
            .update(photoShares)
            .set({
              status: 'revoked',
              revokedAt: now,
              revokedByUserId: actor.userId,
              updatedAt: now,
            })
            .where(
              and(
                eq(photoShares.photoId, resolvedPhotoId),
                inArray(photoShares.status, ['pending_consent', 'active'])
              )
            );
        }
      } else if (input.actionType === 'restrict_post') {
        if (!effectivePostId) {
          throw new DomainError(
            400,
            'POST_TARGET_REQUIRED',
            'This report does not reference a feed post to restrict.'
          );
        }
        const updatedPosts = await tx
          .update(feedPosts)
          .set({
            moderationStatus: 'restricted',
            moderationReason: input.reason,
            updatedAt: now,
          })
          .where(eq(feedPosts.id, effectivePostId))
          .returning({ id: feedPosts.id });
        if (updatedPosts.length === 0) {
          throw new DomainError(404, 'POST_NOT_FOUND', 'Referenced feed post no longer exists.');
        }
      } else if (input.actionType === 'restore_post') {
        if (!effectivePostId) {
          throw new DomainError(
            400,
            'POST_TARGET_REQUIRED',
            'This report does not reference a feed post to restore.'
          );
        }
        await tx
          .update(feedPosts)
          .set({
            moderationStatus: 'active',
            moderationReason: null,
            updatedAt: now,
          })
          .where(eq(feedPosts.id, effectivePostId));
      } else if (input.actionType === 'restrict_comment' || input.actionType === 'restore_comment') {
        if (!effectiveCommentId) {
          throw new DomainError(
            400,
            'COMMENT_TARGET_REQUIRED',
            'This report does not reference a post comment to moderate.'
          );
        }
        const nextStatus = input.actionType === 'restrict_comment' ? 'restricted' : 'active';
        const updatedComments = await tx
          .update(postComments)
          .set({
            moderationStatus: nextStatus,
            moderationReason: nextStatus === 'restricted' ? input.reason : null,
            updatedAt: now,
          })
          .where(eq(postComments.id, effectiveCommentId))
          .returning({ id: postComments.id, postId: postComments.postId });
        if (updatedComments.length === 0) {
          throw new DomainError(404, 'COMMENT_NOT_FOUND', 'Referenced comment no longer exists.');
        }
        const targetPostId = updatedComments[0].postId;
        const [countRow] = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(postComments)
          .where(
            and(
              eq(postComments.postId, targetPostId),
              isNull(postComments.deletedAt),
              eq(postComments.moderationStatus, 'active')
            )
          );
        await tx
          .update(feedPosts)
          .set({ commentCount: countRow?.count ?? 0, updatedAt: now })
          .where(eq(feedPosts.id, targetPostId));
      }

      await tx
        .update(reports)
        .set({
          status: nextReportStatus,
          resolutionNotes: input.resolutionNotes,
          reviewedByUserId: actor.userId,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(eq(reports.id, reportRow.id));

      const [actionRow] = await tx
        .insert(moderationActions)
        .values({
          reportId: reportRow.id,
          targetUserId: targetUser.id,
          targetPhotoId: resolvedPhotoId,
          targetShareId: effectiveShareId,
          targetPostId: effectivePostId,
          targetCommentId: effectiveCommentId,
          moderatorId: actor.userId,
          actionType: input.actionType,
          reason: input.reason,
          expiresAt,
          metadata: sanitizeAuditMetadata({
            nextReportStatus,
            durationHours: input.durationHours,
            targetPostId: effectivePostId,
            targetCommentId: effectiveCommentId,
          }),
          createdAt: now,
        })
        .returning({ id: moderationActions.id });

      return { actionId: actionRow.id, resolvedPhotoId };
    });

    const isAccountRestrictionAction =
      input.actionType === 'restrict_account' ||
      input.actionType === 'suspend_account' ||
      input.actionType === 'disable_account';

    let terminatedSessions: Array<{ sessionId: string; participantIds: [string, string] }> = [];
    if (isAccountRestrictionAction) {
      terminatedSessions = await terminateAllActiveSessionsForUser(
        targetUser.id,
        actor.userId,
        `moderation_${input.actionType}`
      );
    }

    if (input.actionType === 'suspend_account' || input.actionType === 'disable_account') {
      // Also revoke any active photo shares between target and reporter immediately
      await revokeAllSharesBetweenUsers(targetUser.id, reportRow.reporterId).catch(
        () => {}
      );
    }

    await recordSafetyAuditEvent({
      eventType: `moderation_${input.actionType}`,
      actorUserId: actor.userId,
      targetUserId: targetUser.id,
      photoId: txResult.resolvedPhotoId,
      reportId: reportRow.id,
      outcome: 'completed',
      metadata: {
        actionId: txResult.actionId,
        actionType: input.actionType,
        nextReportStatus,
        durationHours: input.durationHours,
        terminatedSessionCount: terminatedSessions.length,
      },
    });

    const detail = await getModerationReportDetail(reportRow.id);
    return {
      actionId: txResult.actionId,
      report: detail,
      affectedUserId: targetUser.id,
      terminatedSessions,
      shouldDisconnectUserWs: isAccountRestrictionAction,
    };
  } catch (error) {
    wrapSafetyDbError('Failed to execute moderation action:', error);
  }
}

/**
 * Allows an active moderator or admin to inspect ONLY the private media asset
 * explicitly linked to a specific safety report (never arbitrary user galleries,
 * never creating public URLs). Every access is written to safety_audit_events.
 */
export async function readReportedMediaForModerator(
  actor: {
    userId: string;
    role: string;
    accountStatus: string;
    ageVerified18Plus: boolean;
  },
  reportId: string,
  assetId: string,
  storage: MediaStorageAdapter
) {
  if (!UUID_RE.test(reportId) || !UUID_RE.test(assetId)) {
    throw new DomainError(404, 'MEDIA_NOT_FOUND', 'Reported media asset not found.');
  }

  try {
    const [reportRow] = await db.select().from(reports).where(eq(reports.id, reportId)).limit(1);
    if (!reportRow) {
      throw new DomainError(404, 'REPORT_NOT_FOUND', 'Report not found.');
    }

    let linkedPhotoId = reportRow.photoId;
    if (!linkedPhotoId && reportRow.shareId) {
      const [shareRow] = await db
        .select({ photoId: photoShares.photoId })
        .from(photoShares)
        .where(eq(photoShares.id, reportRow.shareId))
        .limit(1);
      linkedPhotoId = shareRow?.photoId ?? null;
    }

    if (!linkedPhotoId) {
      throw new DomainError(
        403,
        'NO_LINKED_MEDIA',
        'This report does not have an attached media evidence item.'
      );
    }

    const [photo] = await db
      .select()
      .from(photos)
      .where(eq(photos.id, linkedPhotoId))
      .limit(1);

    if (!photo || (photo.primaryAssetId !== assetId && photo.thumbnailAssetId !== assetId)) {
      await recordSafetyAuditEvent({
        eventType: 'moderator_media_access_denied',
        actorUserId: actor.userId,
        targetUserId: reportRow.reportedUserId,
        reportId: reportRow.id,
        photoId: linkedPhotoId,
        outcome: 'denied',
        metadata: { reason: 'asset_not_linked_to_report' },
      });
      throw new DomainError(
        403,
        'MEDIA_NOT_LINKED_TO_REPORT',
        'Moderators may only inspect the exact media asset referenced by an active safety report.'
      );
    }

    const [asset] = await db
      .select()
      .from(photoAssets)
      .where(eq(photoAssets.id, assetId))
      .limit(1);

    if (!asset || asset.status !== 'uploaded') {
      throw new DomainError(404, 'ASSET_NOT_FOUND', 'Reported media asset is no longer stored.');
    }

    const obj = await storage.getPrivateObject(asset.storageKey);

    await recordSafetyAuditEvent({
      eventType: 'moderator_media_viewed',
      actorUserId: actor.userId,
      targetUserId: reportRow.reportedUserId,
      reportId: reportRow.id,
      photoId: photo.id,
      outcome: 'allowed',
      metadata: {
        actorRole: actor.role,
        moderationStatus: photo.moderationStatus,
      },
    });

    return {
      buffer: obj.buffer,
      mimeType: asset.mimeType,
      byteSize: obj.byteSize,
    };
  } catch (error) {
    wrapSafetyDbError('Failed to stream reported media for moderator review:', error);
  }
}

export interface SafetyAuditEventItem {
  id: string;
  eventType: string;
  outcome: 'allowed' | 'denied' | 'completed';
  actorUserId: string | null;
  actorUsername: string | null;
  targetUserId: string | null;
  targetUsername: string | null;
  sessionId: string | null;
  photoId: string | null;
  reportId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export async function listSafetyAuditEvents(filters: {
  eventType?: string;
  limit?: number;
}): Promise<SafetyAuditEventItem[]> {
  try {
    const limit = Math.max(1, Math.min(100, filters.limit ?? 50));
    const rows = await db
      .select()
      .from(safetyAuditEvents)
      .where(
        filters.eventType && filters.eventType !== 'all'
          ? eq(safetyAuditEvents.eventType, filters.eventType)
          : undefined
      )
      .orderBy(desc(safetyAuditEvents.createdAt))
      .limit(limit);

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

    return rows.map((row) => ({
      id: row.id,
      eventType: row.eventType,
      outcome: row.outcome as 'allowed' | 'denied' | 'completed',
      actorUserId: row.actorUserId,
      actorUsername: row.actorUserId ? nameMap.get(row.actorUserId) ?? null : null,
      targetUserId: row.targetUserId,
      targetUsername: row.targetUserId ? nameMap.get(row.targetUserId) ?? null : null,
      sessionId: row.sessionId,
      photoId: row.photoId,
      reportId: row.reportId,
      metadata: row.metadata ?? {},
      createdAt: row.createdAt.toISOString(),
    }));
  } catch (error) {
    wrapSafetyDbError('Failed to query safety audit events:', error);
  }
}
