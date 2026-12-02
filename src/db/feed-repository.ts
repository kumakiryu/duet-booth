/**
 * Phase 14 — Activity & Social Feed repository (Cloud SQL PostgreSQL).
 *
 * Enforces strict server-side authorization on every read, publish, reaction,
 * comment, activity event, and notification query. Zero storage keys or
 * permanent private URLs are ever returned.
 */

import { and, asc, desc, eq, gt, inArray, isNull, lt, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  blocks,
  connections,
  feedActivityEvents,
  feedNotifications,
  feedPosts,
  photoConsents,
  photos,
  postComments,
  postReactions,
  privacyPreferences,
  profiles,
  users,
} from './schema.ts';
import { DomainError } from './repository.ts';
import {
  buildNotificationDedupKey,
  canDeleteComment,
  canEditComment,
  canEmitActivityEvent,
  canViewerSeeFeedPost,
  clampFeedLimit,
  decodeKeysetCursor,
  encodeKeysetCursor,
  evaluatePhotoPublishEligibility,
  isValidUuid,
  shouldDeliverFeedNotification,
  validateCommentBody,
  validateFeedFilter,
  validatePostAudience,
  validatePostCaption,
  type ActivityEventType,
  type FeedAudience,
  type FeedFilter,
  type FeedNotificationType,
} from '../lib/feed.ts';

export interface FeedAuthorSummary {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface FeedPostItem {
  id: string;
  photoId: string;
  primaryAssetId: string;
  thumbnailAssetId: string | null;
  caption: string;
  audience: FeedAudience;
  layoutId: string;
  captureMode: 'solo' | 'dual';
  studioEnvironmentId: string | null;
  likeCount: number;
  commentCount: number;
  viewerHasLiked: boolean;
  isOwnPost: boolean;
  createdAt: string;
  updatedAt: string;
  author: FeedAuthorSummary;
}

export interface FeedCommentItem {
  id: string;
  postId: string;
  parentCommentId: string | null;
  bodyText: string;
  editedAt: string | null;
  createdAt: string;
  isOwnComment: boolean;
  canEdit: boolean;
  canDelete: boolean;
  author: FeedAuthorSummary;
}

export interface FeedActivityItem {
  id: string;
  eventType: ActivityEventType;
  postId: string | null;
  summaryText: string;
  createdAt: string;
  actor: FeedAuthorSummary;
}

export interface FeedNotificationItem {
  id: string;
  notificationType: FeedNotificationType;
  postId: string | null;
  commentId: string | null;
  activityEventId: string | null;
  summaryText: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  actor: FeedAuthorSummary;
}

export interface NotificationPushPayload {
  recipientUserId: string;
  notification: FeedNotificationItem;
  unreadCount: number;
}

function wrapFeedDbError(label: string, error: unknown): never {
  if (error instanceof DomainError) {
    throw error;
  }
  console.error(label, error);
  throw new DomainError(
    500,
    'DATABASE_ERROR',
    'Unable to complete the activity feed request right now. Please try again.',
    { cause: error }
  );
}

async function loadViewerSocialSets(viewerUserId: string): Promise<{
  blockedUserIds: Set<string>;
  connectionUserIds: Set<string>;
}> {
  const [blockRows, connRows] = await Promise.all([
    db
      .select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId })
      .from(blocks)
      .where(or(eq(blocks.blockerId, viewerUserId), eq(blocks.blockedId, viewerUserId))),
    db
      .select({ userAId: connections.userAId, userBId: connections.userBId })
      .from(connections)
      .where(or(eq(connections.userAId, viewerUserId), eq(connections.userBId, viewerUserId))),
  ]);

  const blockedUserIds = new Set<string>();
  for (const row of blockRows) {
    if (row.blockerId !== viewerUserId) blockedUserIds.add(row.blockerId);
    if (row.blockedId !== viewerUserId) blockedUserIds.add(row.blockedId);
  }

  const connectionUserIds = new Set<string>();
  for (const row of connRows) {
    const other = row.userAId === viewerUserId ? row.userBId : row.userAId;
    if (!blockedUserIds.has(other)) {
      connectionUserIds.add(other);
    }
  }

  return { blockedUserIds, connectionUserIds };
}

/**
 * Batch-verifies dual-capture co-participant consent for any dual photos in a candidate set.
 * Solo photos or photos without an external co-participant are immediately valid.
 */
async function loadDualConsentValidityMap(
  photoCandidates: Array<{
    photoId: string;
    ownerUserId: string;
    captureMode: string;
    coParticipantUserId: string | null;
  }>
): Promise<Map<string, boolean>> {
  const validity = new Map<string, boolean>();
  const dualToCheck: Array<{ photoId: string; coParticipantUserId: string }> = [];

  for (const candidate of photoCandidates) {
    if (
      candidate.captureMode !== 'dual' ||
      !candidate.coParticipantUserId ||
      candidate.coParticipantUserId === candidate.ownerUserId
    ) {
      validity.set(candidate.photoId, true);
    } else {
      validity.set(candidate.photoId, false);
      dualToCheck.push({
        photoId: candidate.photoId,
        coParticipantUserId: candidate.coParticipantUserId,
      });
    }
  }

  if (dualToCheck.length === 0) {
    return validity;
  }

  const uniquePhotoIds = Array.from(new Set(dualToCheck.map((d) => d.photoId)));
  const consentRows = await db
    .select({
      photoId: photoConsents.photoId,
      actorUserId: photoConsents.actorUserId,
      consentType: photoConsents.consentType,
      decision: photoConsents.decision,
    })
    .from(photoConsents)
    .where(
      and(
        inArray(photoConsents.photoId, uniquePhotoIds),
        inArray(photoConsents.consentType, [
          'dual_save_co_participant',
          'co_participant_share_consent',
        ]),
        eq(photoConsents.decision, 'approved')
      )
    );

  const approvedPairs = new Set(consentRows.map((r) => `${r.photoId}:${r.actorUserId}`));
  for (const item of dualToCheck) {
    if (approvedPairs.has(`${item.photoId}:${item.coParticipantUserId}`)) {
      validity.set(item.photoId, true);
    }
  }

  return validity;
}

export async function isDualPhotoConsentApproved(
  photoId: string,
  ownerUserId: string,
  captureMode: string,
  coParticipantUserId: string | null
): Promise<boolean> {
  const map = await loadDualConsentValidityMap([
    { photoId, ownerUserId, captureMode, coParticipantUserId },
  ]);
  return map.get(photoId) === true;
}

function extractStudioEnvironmentId(editPayload: Record<string, unknown> | null): string | null {
  if (!editPayload || typeof editPayload !== 'object') return null;
  const direct = editPayload.studioEnvironmentId;
  if (typeof direct === 'string' && direct.trim().length > 0 && direct.length <= 64) {
    return direct.trim();
  }
  const nested = editPayload.virtualStudio;
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
    const envId = (nested as Record<string, unknown>).environmentId;
    if (typeof envId === 'string' && envId.trim().length > 0 && envId.length <= 64) {
      return envId.trim();
    }
  }
  return null;
}

async function getUnreadCountForUser(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(feedNotifications)
    .where(and(eq(feedNotifications.recipientUserId, userId), eq(feedNotifications.isRead, false)));
  return row?.count ?? 0;
}

async function fetchAuthorSummary(userId: string): Promise<FeedAuthorSummary> {
  const [row] = await db
    .select({
      userId: profiles.userId,
      username: profiles.username,
      displayName: profiles.displayName,
      avatarUrl: profiles.avatarUrl,
    })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);

  return {
    userId,
    username: row?.username ?? 'member',
    displayName: row?.displayName ?? 'DuetBooth Member',
    avatarUrl: row?.avatarUrl ?? null,
  };
}

/**
 * Loads a single feed post and verifies the viewer is authorized to read it.
 */
async function loadAuthorizedPostContext(viewerUserId: string, postId: string) {
  if (!isValidUuid(postId)) {
    throw new DomainError(404, 'POST_NOT_FOUND', 'Post not found.');
  }

  const [row] = await db
    .select({
      post: feedPosts,
      photoDeletionStatus: photos.deletionStatus,
      photoModerationStatus: photos.moderationStatus,
      photoOwnerUserId: photos.ownerUserId,
      photoCaptureMode: photos.captureMode,
      photoCoParticipantUserId: photos.coParticipantUserId,
      authorAccountStatus: users.accountStatus,
      authorUsername: profiles.username,
      authorDisplayName: profiles.displayName,
      authorAvatarUrl: profiles.avatarUrl,
      authorProfileVisibility: privacyPreferences.profileVisibility,
      authorActivityNotificationsEnabled: privacyPreferences.activityNotificationsEnabled,
    })
    .from(feedPosts)
    .innerJoin(photos, eq(feedPosts.photoId, photos.id))
    .innerJoin(users, eq(feedPosts.authorUserId, users.id))
    .innerJoin(profiles, eq(feedPosts.authorUserId, profiles.userId))
    .leftJoin(privacyPreferences, eq(feedPosts.authorUserId, privacyPreferences.userId))
    .where(eq(feedPosts.id, postId))
    .limit(1);

  if (!row) {
    throw new DomainError(404, 'POST_NOT_FOUND', 'Post not found.');
  }

  const isAuthor = row.post.authorUserId === viewerUserId;
  const [social, dualValid] = await Promise.all([
    isAuthor
      ? Promise.resolve({ blockedUserIds: new Set<string>(), connectionUserIds: new Set<string>() })
      : loadViewerSocialSets(viewerUserId),
    isDualPhotoConsentApproved(
      row.post.photoId,
      row.photoOwnerUserId,
      row.photoCaptureMode,
      row.photoCoParticipantUserId
    ),
  ]);

  const isBlocked = !isAuthor && social.blockedUserIds.has(row.post.authorUserId);
  const isConnection = !isAuthor && social.connectionUserIds.has(row.post.authorUserId);

  const visible = canViewerSeeFeedPost({
    audience: row.post.audience as FeedAudience,
    isAuthor,
    isConnection,
    isBlocked,
    authorAccountStatus: row.authorAccountStatus,
    authorProfileVisibility: row.authorProfileVisibility ?? 'eligible_discovery',
    postModerationStatus: row.post.moderationStatus,
    postDeletedAt: row.post.deletedAt,
    photoDeletionStatus: row.photoDeletionStatus,
    photoModerationStatus: row.photoModerationStatus,
    photoDualConsentValid: dualValid,
  });

  if (!visible) {
    throw new DomainError(404, 'POST_NOT_FOUND', 'Post not found or no longer available.');
  }

  return { row, isAuthor, isBlocked, isConnection };
}

export async function canViewerSeeFeedPostById(
  viewerUserId: string,
  postId: string
): Promise<boolean> {
  try {
    await loadAuthorizedPostContext(viewerUserId, postId);
    return true;
  } catch {
    return false;
  }
}

export async function listFeedPosts(
  viewerUserId: string,
  options: {
    filter?: unknown;
    cursor?: unknown;
    limit?: unknown;
  }
): Promise<{
  posts: FeedPostItem[];
  nextCursor: string | null;
  hasMore: boolean;
  recentActivity: FeedActivityItem[];
  unreadNotificationCount: number;
}> {
  try {
    const filter: FeedFilter = validateFeedFilter(options.filter);
    const limit = clampFeedLimit(options.limit);
    const cursor = decodeKeysetCursor(options.cursor);

    const [{ blockedUserIds, connectionUserIds }, unreadNotificationCount] = await Promise.all([
      loadViewerSocialSets(viewerUserId),
      getUnreadCountForUser(viewerUserId),
    ]);

    const connectionIds = Array.from(connectionUserIds);
    const blockedIds = Array.from(blockedUserIds);

    // Base SQL predicates push filtering into PostgreSQL before keyset paging
    const conditions = [
      isNull(feedPosts.deletedAt),
      eq(feedPosts.moderationStatus, 'active'),
      eq(photos.deletionStatus, 'active'),
      eq(photos.moderationStatus, 'active'),
      eq(users.accountStatus, 'active'),
    ];

    if (blockedIds.length > 0) {
      conditions.push(sql`${feedPosts.authorUserId} NOT IN (${sql.join(blockedIds.map((id) => sql`${id}::uuid`), sql`, `)})`);
    }

    if (filter === 'mine') {
      conditions.push(eq(feedPosts.authorUserId, viewerUserId));
    } else if (filter === 'connections') {
      if (connectionIds.length === 0) {
        return {
          posts: [],
          nextCursor: null,
          hasMore: false,
          recentActivity: [],
          unreadNotificationCount,
        };
      }
      conditions.push(inArray(feedPosts.authorUserId, connectionIds));
      conditions.push(inArray(feedPosts.audience, ['connections_only', 'everyone']));
    } else {
      // filter === 'all': own posts + connections' posts + eligible 'everyone' posts
      const visibilityBranches = [eq(feedPosts.authorUserId, viewerUserId)];
      if (connectionIds.length > 0) {
        visibilityBranches.push(
          and(
            inArray(feedPosts.authorUserId, connectionIds),
            inArray(feedPosts.audience, ['connections_only', 'everyone'])
          )!
        );
      }
      visibilityBranches.push(
        and(
          eq(feedPosts.audience, 'everyone'),
          eq(privacyPreferences.profileVisibility, 'eligible_discovery')
        )!
      );
      conditions.push(or(...visibilityBranches)!);
    }

    if (cursor) {
      const cursorDate = new Date(cursor.createdAt);
      conditions.push(
        or(
          lt(feedPosts.createdAt, cursorDate),
          and(eq(feedPosts.createdAt, cursorDate), lt(feedPosts.id, cursor.id))
        )!
      );
    }

    // Over-fetch slightly in case a dual-capture photo fails live consent re-verification
    const fetchLimit = limit + 6;
    const rawRows = await db
      .select({
        post: feedPosts,
        photoDeletionStatus: photos.deletionStatus,
        photoModerationStatus: photos.moderationStatus,
        photoOwnerUserId: photos.ownerUserId,
        photoCaptureMode: photos.captureMode,
        photoCoParticipantUserId: photos.coParticipantUserId,
        authorAccountStatus: users.accountStatus,
        authorUsername: profiles.username,
        authorDisplayName: profiles.displayName,
        authorAvatarUrl: profiles.avatarUrl,
        authorProfileVisibility: privacyPreferences.profileVisibility,
      })
      .from(feedPosts)
      .innerJoin(photos, eq(feedPosts.photoId, photos.id))
      .innerJoin(users, eq(feedPosts.authorUserId, users.id))
      .innerJoin(profiles, eq(feedPosts.authorUserId, profiles.userId))
      .leftJoin(privacyPreferences, eq(feedPosts.authorUserId, privacyPreferences.userId))
      .where(and(...conditions))
      .orderBy(desc(feedPosts.createdAt), desc(feedPosts.id))
      .limit(fetchLimit);

    const dualConsentMap = await loadDualConsentValidityMap(
      rawRows.map((r) => ({
        photoId: r.post.photoId,
        ownerUserId: r.photoOwnerUserId,
        captureMode: r.photoCaptureMode,
        coParticipantUserId: r.photoCoParticipantUserId,
      }))
    );

    const authorizedRows = rawRows.filter((r) => {
      const isAuthor = r.post.authorUserId === viewerUserId;
      return canViewerSeeFeedPost({
        audience: r.post.audience as FeedAudience,
        isAuthor,
        isConnection: !isAuthor && connectionUserIds.has(r.post.authorUserId),
        isBlocked: !isAuthor && blockedUserIds.has(r.post.authorUserId),
        authorAccountStatus: r.authorAccountStatus,
        authorProfileVisibility: r.authorProfileVisibility ?? 'eligible_discovery',
        postModerationStatus: r.post.moderationStatus,
        postDeletedAt: r.post.deletedAt,
        photoDeletionStatus: r.photoDeletionStatus,
        photoModerationStatus: r.photoModerationStatus,
        photoDualConsentValid: dualConsentMap.get(r.post.photoId) === true,
      });
    });

    const hasMore = authorizedRows.length > limit;
    const pageRows = authorizedRows.slice(0, limit);
    const postIds = pageRows.map((r) => r.post.id);

    // Single batched query for viewer likes (zero N+1)
    const likedPostIds = new Set<string>();
    if (postIds.length > 0) {
      const likes = await db
        .select({ postId: postReactions.postId })
        .from(postReactions)
        .where(
          and(eq(postReactions.userId, viewerUserId), inArray(postReactions.postId, postIds))
        );
      for (const like of likes) {
        likedPostIds.add(like.postId);
      }
    }

    const posts: FeedPostItem[] = pageRows.map((r) => ({
      id: r.post.id,
      photoId: r.post.photoId,
      primaryAssetId: r.post.primaryAssetId,
      thumbnailAssetId: r.post.thumbnailAssetId,
      caption: r.post.caption,
      audience: r.post.audience as FeedAudience,
      layoutId: r.post.layoutId,
      captureMode: r.post.captureMode as 'solo' | 'dual',
      studioEnvironmentId: r.post.studioEnvironmentId,
      likeCount: r.post.likeCount,
      commentCount: r.post.commentCount,
      viewerHasLiked: likedPostIds.has(r.post.id),
      isOwnPost: r.post.authorUserId === viewerUserId,
      createdAt: r.post.createdAt.toISOString(),
      updatedAt: r.post.updatedAt.toISOString(),
      author: {
        userId: r.post.authorUserId,
        username: r.authorUsername,
        displayName: r.authorDisplayName,
        avatarUrl: r.authorAvatarUrl,
      },
    }));

    const lastPost = pageRows[pageRows.length - 1]?.post;
    const nextCursor = hasMore && lastPost ? encodeKeysetCursor(lastPost.createdAt, lastPost.id) : null;

    // Fetch lightweight connection activity only on initial page (not subsequent cursor loads)
    let recentActivity: FeedActivityItem[] = [];
    if (!cursor && connectionIds.length > 0) {
      const activityRows = await db
        .select({
          event: feedActivityEvents,
          username: profiles.username,
          displayName: profiles.displayName,
          avatarUrl: profiles.avatarUrl,
          showActivityInFeed: privacyPreferences.showActivityInFeed,
          postDeletedAt: feedPosts.deletedAt,
          postModerationStatus: feedPosts.moderationStatus,
        })
        .from(feedActivityEvents)
        .innerJoin(users, eq(feedActivityEvents.actorUserId, users.id))
        .innerJoin(profiles, eq(feedActivityEvents.actorUserId, profiles.userId))
        .leftJoin(privacyPreferences, eq(feedActivityEvents.actorUserId, privacyPreferences.userId))
        .leftJoin(feedPosts, eq(feedActivityEvents.postId, feedPosts.id))
        .where(
          and(
            inArray(feedActivityEvents.actorUserId, connectionIds),
            eq(users.accountStatus, 'active'),
            eq(privacyPreferences.showActivityInFeed, true)
          )
        )
        .orderBy(desc(feedActivityEvents.createdAt), desc(feedActivityEvents.id))
        .limit(12);

      recentActivity = activityRows
        .filter((r) => {
          if (r.event.postId) {
            return r.postDeletedAt === null && r.postModerationStatus === 'active';
          }
          return true;
        })
        .slice(0, 8)
        .map((r) => ({
          id: r.event.id,
          eventType: r.event.eventType as ActivityEventType,
          postId: r.event.postId,
          summaryText: r.event.summaryText,
          createdAt: r.event.createdAt.toISOString(),
          actor: {
            userId: r.event.actorUserId,
            username: r.username,
            displayName: r.displayName,
            avatarUrl: r.avatarUrl,
          },
        }));
    }

    return {
      posts,
      nextCursor,
      hasMore,
      recentActivity,
      unreadNotificationCount,
    };
  } catch (error) {
    wrapFeedDbError('Failed to list activity feed posts:', error);
  }
}

export async function getFeedPostById(
  viewerUserId: string,
  postId: string
): Promise<FeedPostItem> {
  try {
    const { row, isAuthor } = await loadAuthorizedPostContext(viewerUserId, postId);
    const [likeRow] = await db
      .select({ id: postReactions.id })
      .from(postReactions)
      .where(and(eq(postReactions.postId, postId), eq(postReactions.userId, viewerUserId)))
      .limit(1);

    return {
      id: row.post.id,
      photoId: row.post.photoId,
      primaryAssetId: row.post.primaryAssetId,
      thumbnailAssetId: row.post.thumbnailAssetId,
      caption: row.post.caption,
      audience: row.post.audience as FeedAudience,
      layoutId: row.post.layoutId,
      captureMode: row.post.captureMode as 'solo' | 'dual',
      studioEnvironmentId: row.post.studioEnvironmentId,
      likeCount: row.post.likeCount,
      commentCount: row.post.commentCount,
      viewerHasLiked: Boolean(likeRow),
      isOwnPost: isAuthor,
      createdAt: row.post.createdAt.toISOString(),
      updatedAt: row.post.updatedAt.toISOString(),
      author: {
        userId: row.post.authorUserId,
        username: row.authorUsername,
        displayName: row.authorDisplayName,
        avatarUrl: row.authorAvatarUrl,
      },
    };
  } catch (error) {
    wrapFeedDbError('Failed to load feed post:', error);
  }
}

export async function createFeedPost(
  authorUserId: string,
  input: {
    photoId: unknown;
    caption?: unknown;
    audience?: unknown;
  }
): Promise<{
  post: FeedPostItem;
  notificationsToEmit: NotificationPushPayload[];
}> {
  if (!isValidUuid(input.photoId)) {
    throw new DomainError(400, 'INVALID_PHOTO_ID', 'Select a valid saved gallery photo to share.');
  }

  const captionCheck = validatePostCaption(input.caption);
  if (!captionCheck.valid) {
    throw new DomainError(400, 'INVALID_CAPTION', captionCheck.error ?? 'Invalid caption.');
  }

  const audienceCheck = validatePostAudience(input.audience);
  if (!audienceCheck.valid) {
    throw new DomainError(400, 'INVALID_AUDIENCE', audienceCheck.error ?? 'Invalid audience.');
  }

  try {
    const [[photoRow], [privacyRow], authorSummary] = await Promise.all([
      db.select().from(photos).where(eq(photos.id, input.photoId)).limit(1),
      db
        .select()
        .from(privacyPreferences)
        .where(eq(privacyPreferences.userId, authorUserId))
        .limit(1),
      fetchAuthorSummary(authorUserId),
    ]);

    if (!photoRow) {
      throw new DomainError(404, 'PHOTO_NOT_FOUND', 'Gallery photo not found.');
    }

    const dualConsentApproved = await isDualPhotoConsentApproved(
      photoRow.id,
      photoRow.ownerUserId,
      photoRow.captureMode,
      photoRow.coParticipantUserId
    );

    const authorProfileVisibility = privacyRow?.profileVisibility ?? 'eligible_discovery';
    const eligibility = evaluatePhotoPublishEligibility({
      ownerUserId: photoRow.ownerUserId,
      actorUserId: authorUserId,
      deletionStatus: photoRow.deletionStatus,
      moderationStatus: photoRow.moderationStatus,
      captureMode: photoRow.captureMode,
      coParticipantUserId: photoRow.coParticipantUserId,
      coParticipantConsentApproved: dualConsentApproved,
      audience: audienceCheck.value,
      authorProfileVisibility,
    });

    if (!eligibility.allowed) {
      const status = eligibility.code === 'PHOTO_OWNERSHIP_REQUIRED' ? 403 : 400;
      throw new DomainError(
        status,
        eligibility.code ?? 'POST_NOT_ELIGIBLE',
        eligibility.reason ?? 'This photo cannot be published to the feed.'
      );
    }

    const studioEnvironmentId = extractStudioEnvironmentId(
      (photoRow.editRecipe as Record<string, unknown> | null) ?? null
    );
    const now = new Date();
    const showActivity = privacyRow?.showActivityInFeed ?? true;

    const { createdPost, createdActivityEvent } = await db.transaction(async (tx) => {
      const [insertedPost] = await tx
        .insert(feedPosts)
        .values({
          authorUserId,
          photoId: photoRow.id,
          primaryAssetId: photoRow.primaryAssetId,
          thumbnailAssetId: photoRow.thumbnailAssetId,
          caption: captionCheck.value,
          audience: audienceCheck.value,
          layoutId: photoRow.layoutId,
          captureMode: photoRow.captureMode,
          studioEnvironmentId,
          moderationStatus: 'active',
          likeCount: 0,
          commentCount: 0,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      let activityEvent: typeof feedActivityEvents.$inferSelect | null = null;
      if (
        canEmitActivityEvent({
          showActivityInFeed: showActivity,
          audience: audienceCheck.value,
          profileVisibility: authorProfileVisibility,
        })
      ) {
        const [insertedEvent] = await tx
          .insert(feedActivityEvents)
          .values({
            actorUserId: authorUserId,
            eventType: 'post_published',
            audience: audienceCheck.value === 'everyone' ? 'everyone' : 'connections_only',
            postId: insertedPost.id,
            summaryText: `shared a new ${photoRow.captureMode === 'dual' ? 'dual ' : ''}photobooth moment`,
            metadata: {
              layoutId: photoRow.layoutId,
              studioEnvironmentId,
            },
            createdAt: now,
          })
          .returning();
        activityEvent = insertedEvent;
      }

      return { createdPost: insertedPost, createdActivityEvent: activityEvent };
    });

    // Fan out deduplicated connection activity notifications to eligible non-blocked connections
    const notificationsToEmit: NotificationPushPayload[] = [];
    if (createdActivityEvent && audienceCheck.value !== 'only_me') {
      const { blockedUserIds, connectionUserIds } = await loadViewerSocialSets(authorUserId);
      const targetIds = Array.from(connectionUserIds).filter((id) => !blockedUserIds.has(id));
      if (targetIds.length > 0) {
        const recipients = await db
          .select({
            userId: users.id,
            accountStatus: users.accountStatus,
            activityNotificationsEnabled: privacyPreferences.activityNotificationsEnabled,
          })
          .from(users)
          .leftJoin(privacyPreferences, eq(users.id, privacyPreferences.userId))
          .where(inArray(users.id, targetIds));

        const eligibleRecipients = recipients.filter((r) =>
          shouldDeliverFeedNotification({
            recipientUserId: r.userId,
            actorUserId: authorUserId,
            isBlocked: blockedUserIds.has(r.userId),
            recipientActivityNotificationsEnabled: r.activityNotificationsEnabled ?? true,
            recipientAccountStatus: r.accountStatus,
          })
        );

        for (const recipient of eligibleRecipients) {
          const dedupKey = buildNotificationDedupKey({
            recipientUserId: recipient.userId,
            actorUserId: authorUserId,
            notificationType: 'connection_activity',
            postId: createdPost.id,
            activityEventId: createdActivityEvent.id,
          });
          const summaryText = `${authorSummary.displayName} shared a new photobooth post`;
          const [notif] = await db
            .insert(feedNotifications)
            .values({
              recipientUserId: recipient.userId,
              actorUserId: authorUserId,
              notificationType: 'connection_activity',
              postId: createdPost.id,
              activityEventId: createdActivityEvent.id,
              dedupKey,
              summaryText,
              isRead: false,
              createdAt: now,
              updatedAt: now,
            })
            .onConflictDoNothing({ target: feedNotifications.dedupKey })
            .returning();

          if (notif) {
            const unreadCount = await getUnreadCountForUser(recipient.userId);
            notificationsToEmit.push({
              recipientUserId: recipient.userId,
              unreadCount,
              notification: {
                id: notif.id,
                notificationType: 'connection_activity',
                postId: notif.postId,
                commentId: null,
                activityEventId: notif.activityEventId,
                summaryText: notif.summaryText,
                isRead: false,
                readAt: null,
                createdAt: notif.createdAt.toISOString(),
                actor: authorSummary,
              },
            });
          }
        }
      }
    }

    return {
      post: {
        id: createdPost.id,
        photoId: createdPost.photoId,
        primaryAssetId: createdPost.primaryAssetId,
        thumbnailAssetId: createdPost.thumbnailAssetId,
        caption: createdPost.caption,
        audience: createdPost.audience as FeedAudience,
        layoutId: createdPost.layoutId,
        captureMode: createdPost.captureMode as 'solo' | 'dual',
        studioEnvironmentId: createdPost.studioEnvironmentId,
        likeCount: 0,
        commentCount: 0,
        viewerHasLiked: false,
        isOwnPost: true,
        createdAt: createdPost.createdAt.toISOString(),
        updatedAt: createdPost.updatedAt.toISOString(),
        author: authorSummary,
      },
      notificationsToEmit,
    };
  } catch (error) {
    wrapFeedDbError('Failed to publish feed post:', error);
  }
}

export async function updateFeedPost(
  authorUserId: string,
  postId: string,
  patch: { caption?: unknown; audience?: unknown }
): Promise<FeedPostItem> {
  if (!isValidUuid(postId)) {
    throw new DomainError(404, 'POST_NOT_FOUND', 'Post not found.');
  }

  const updates: Partial<typeof feedPosts.$inferInsert> = {
    updatedAt: new Date(),
  };

  if ('caption' in patch) {
    const captionCheck = validatePostCaption(patch.caption);
    if (!captionCheck.valid) {
      throw new DomainError(400, 'INVALID_CAPTION', captionCheck.error ?? 'Invalid caption.');
    }
    updates.caption = captionCheck.value;
  }

  let nextAudience: FeedAudience | null = null;
  if ('audience' in patch) {
    const audienceCheck = validatePostAudience(patch.audience);
    if (!audienceCheck.valid) {
      throw new DomainError(400, 'INVALID_AUDIENCE', audienceCheck.error ?? 'Invalid audience.');
    }
    nextAudience = audienceCheck.value;
    updates.audience = nextAudience;
  }

  try {
    const [existing] = await db
      .select()
      .from(feedPosts)
      .where(and(eq(feedPosts.id, postId), isNull(feedPosts.deletedAt)))
      .limit(1);

    if (!existing) {
      throw new DomainError(404, 'POST_NOT_FOUND', 'Post not found.');
    }
    if (existing.authorUserId !== authorUserId) {
      throw new DomainError(403, 'FORBIDDEN', 'Only the post author can edit this post.');
    }
    if (existing.moderationStatus !== 'active') {
      throw new DomainError(403, 'POST_RESTRICTED', 'Restricted posts cannot be edited.');
    }

    if (nextAudience === 'everyone') {
      const [privacyRow] = await db
        .select({ profileVisibility: privacyPreferences.profileVisibility })
        .from(privacyPreferences)
        .where(eq(privacyPreferences.userId, authorUserId))
        .limit(1);
      if ((privacyRow?.profileVisibility ?? 'eligible_discovery') === 'hidden') {
        throw new DomainError(
          400,
          'HIDDEN_PROFILE_PUBLIC_POST_DISALLOWED',
          'Hidden profiles cannot change a post audience to Everyone.'
        );
      }
    }

    await db.update(feedPosts).set(updates).where(eq(feedPosts.id, postId));
    return await getFeedPostById(authorUserId, postId);
  } catch (error) {
    wrapFeedDbError('Failed to update feed post:', error);
  }
}

export async function deleteFeedPost(
  actorUserId: string,
  actorRole: string,
  postId: string
): Promise<{ deleted: boolean; postId: string }> {
  if (!isValidUuid(postId)) {
    throw new DomainError(404, 'POST_NOT_FOUND', 'Post not found.');
  }

  try {
    const [existing] = await db
      .select()
      .from(feedPosts)
      .where(and(eq(feedPosts.id, postId), isNull(feedPosts.deletedAt)))
      .limit(1);

    if (!existing) {
      throw new DomainError(404, 'POST_NOT_FOUND', 'Post not found.');
    }

    const isStaff = actorRole === 'moderator' || actorRole === 'admin';
    if (existing.authorUserId !== actorUserId && !isStaff) {
      throw new DomainError(403, 'FORBIDDEN', 'You do not have permission to delete this post.');
    }

    const now = new Date();
    await db
      .update(feedPosts)
      .set({ deletedAt: now, updatedAt: now })
      .where(eq(feedPosts.id, postId));

    return { deleted: true, postId };
  } catch (error) {
    wrapFeedDbError('Failed to delete feed post:', error);
  }
}

export async function setPostLikeState(
  viewerUserId: string,
  postId: string,
  shouldLike: boolean
): Promise<{
  postId: string;
  likeCount: number;
  viewerHasLiked: boolean;
  notificationToEmit: NotificationPushPayload | null;
}> {
  try {
    const { row, isBlocked } = await loadAuthorizedPostContext(viewerUserId, postId);
    const now = new Date();

    const { likeCount, createdNewLike } = await db.transaction(async (tx) => {
      let inserted = false;
      if (shouldLike) {
        const res = await tx
          .insert(postReactions)
          .values({
            postId,
            userId: viewerUserId,
            reactionType: 'like',
            createdAt: now,
          })
          .onConflictDoNothing({
            target: [postReactions.postId, postReactions.userId],
          })
          .returning({ id: postReactions.id });
        inserted = res.length > 0;
      } else {
        await tx
          .delete(postReactions)
          .where(and(eq(postReactions.postId, postId), eq(postReactions.userId, viewerUserId)));
      }

      const [countRow] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(postReactions)
        .where(eq(postReactions.postId, postId));
      const exactCount = countRow?.count ?? 0;

      await tx
        .update(feedPosts)
        .set({ likeCount: exactCount, updatedAt: now })
        .where(eq(feedPosts.id, postId));

      return { likeCount: exactCount, createdNewLike: inserted };
    });

    let notificationToEmit: NotificationPushPayload | null = null;
    if (
      shouldLike &&
      createdNewLike &&
      shouldDeliverFeedNotification({
        recipientUserId: row.post.authorUserId,
        actorUserId: viewerUserId,
        isBlocked,
        recipientActivityNotificationsEnabled: row.authorActivityNotificationsEnabled ?? true,
        recipientAccountStatus: row.authorAccountStatus,
      })
    ) {
      const actorSummary = await fetchAuthorSummary(viewerUserId);
      const dedupKey = buildNotificationDedupKey({
        recipientUserId: row.post.authorUserId,
        actorUserId: viewerUserId,
        notificationType: 'post_liked',
        postId,
      });

      const [notif] = await db
        .insert(feedNotifications)
        .values({
          recipientUserId: row.post.authorUserId,
          actorUserId: viewerUserId,
          notificationType: 'post_liked',
          postId,
          dedupKey,
          summaryText: `${actorSummary.displayName} liked your photobooth post`,
          isRead: false,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing({ target: feedNotifications.dedupKey })
        .returning();

      if (notif) {
        const unreadCount = await getUnreadCountForUser(row.post.authorUserId);
        notificationToEmit = {
          recipientUserId: row.post.authorUserId,
          unreadCount,
          notification: {
            id: notif.id,
            notificationType: 'post_liked',
            postId: notif.postId,
            commentId: null,
            activityEventId: null,
            summaryText: notif.summaryText,
            isRead: false,
            readAt: null,
            createdAt: notif.createdAt.toISOString(),
            actor: actorSummary,
          },
        };
      }
    }

    return {
      postId,
      likeCount,
      viewerHasLiked: shouldLike,
      notificationToEmit,
    };
  } catch (error) {
    wrapFeedDbError('Failed to update post reaction:', error);
  }
}

export async function listPostComments(
  viewerUserId: string,
  viewerRole: string,
  postId: string,
  options: { cursor?: unknown; limit?: unknown }
): Promise<{
  comments: FeedCommentItem[];
  nextCursor: string | null;
  hasMore: boolean;
}> {
  try {
    const { row: postCtx } = await loadAuthorizedPostContext(viewerUserId, postId);
    const { blockedUserIds } = await loadViewerSocialSets(viewerUserId);
    const limit = clampFeedLimit(options.limit, 20, 50);
    const cursor = decodeKeysetCursor(options.cursor);

    const conditions = [
      eq(postComments.postId, postId),
      isNull(postComments.deletedAt),
      eq(postComments.moderationStatus, 'active'),
      eq(users.accountStatus, 'active'),
    ];

    const blockedIds = Array.from(blockedUserIds);
    if (blockedIds.length > 0) {
      conditions.push(
        sql`${postComments.authorUserId} NOT IN (${sql.join(blockedIds.map((id) => sql`${id}::uuid`), sql`, `)})`
      );
    }

    if (cursor) {
      const cursorDate = new Date(cursor.createdAt);
      conditions.push(
        or(
          gt(postComments.createdAt, cursorDate),
          and(eq(postComments.createdAt, cursorDate), gt(postComments.id, cursor.id))
        )!
      );
    }

    const rows = await db
      .select({
        comment: postComments,
        username: profiles.username,
        displayName: profiles.displayName,
        avatarUrl: profiles.avatarUrl,
      })
      .from(postComments)
      .innerJoin(users, eq(postComments.authorUserId, users.id))
      .innerJoin(profiles, eq(postComments.authorUserId, profiles.userId))
      .where(and(...conditions))
      .orderBy(asc(postComments.createdAt), asc(postComments.id))
      .limit(limit + 1);

    const hasMore = rows.length > limit;
    const pageRows = rows.slice(0, limit);
    const now = new Date();

    const comments: FeedCommentItem[] = pageRows.map((r) => ({
      id: r.comment.id,
      postId: r.comment.postId,
      parentCommentId: r.comment.parentCommentId,
      bodyText: r.comment.bodyText,
      editedAt: r.comment.editedAt ? r.comment.editedAt.toISOString() : null,
      createdAt: r.comment.createdAt.toISOString(),
      isOwnComment: r.comment.authorUserId === viewerUserId,
      canEdit: canEditComment({
        actorUserId: viewerUserId,
        commentAuthorUserId: r.comment.authorUserId,
        commentDeletedAt: r.comment.deletedAt,
        commentModerationStatus: r.comment.moderationStatus,
        createdAt: r.comment.createdAt,
        now,
      }).allowed,
      canDelete: canDeleteComment({
        actorUserId: viewerUserId,
        actorRole: viewerRole,
        commentAuthorUserId: r.comment.authorUserId,
        postAuthorUserId: postCtx.post.authorUserId,
      }),
      author: {
        userId: r.comment.authorUserId,
        username: r.username,
        displayName: r.displayName,
        avatarUrl: r.avatarUrl,
      },
    }));

    const last = pageRows[pageRows.length - 1]?.comment;
    const nextCursor = hasMore && last ? encodeKeysetCursor(last.createdAt, last.id) : null;

    return { comments, nextCursor, hasMore };
  } catch (error) {
    wrapFeedDbError('Failed to list post comments:', error);
  }
}

export async function createPostComment(
  authorUserId: string,
  authorRole: string,
  postId: string,
  input: { bodyText: unknown; parentCommentId?: unknown }
): Promise<{
  comment: FeedCommentItem;
  commentCount: number;
  notificationsToEmit: NotificationPushPayload[];
}> {
  const bodyCheck = validateCommentBody(input.bodyText);
  if (!bodyCheck.valid) {
    throw new DomainError(400, 'INVALID_COMMENT', bodyCheck.error ?? 'Invalid comment.');
  }

  let parentCommentId: string | null = null;
  if (input.parentCommentId !== undefined && input.parentCommentId !== null && input.parentCommentId !== '') {
    if (!isValidUuid(input.parentCommentId)) {
      throw new DomainError(400, 'INVALID_PARENT_COMMENT', 'Invalid parent comment reference.');
    }
    parentCommentId = input.parentCommentId;
  }

  try {
    const { row: postCtx, isBlocked } = await loadAuthorizedPostContext(authorUserId, postId);
    const { blockedUserIds } = await loadViewerSocialSets(authorUserId);
    const actorSummary = await fetchAuthorSummary(authorUserId);

    let parentAuthorUserId: string | null = null;
    if (parentCommentId) {
      const [parentRow] = await db
        .select({
          id: postComments.id,
          postId: postComments.postId,
          authorUserId: postComments.authorUserId,
          deletedAt: postComments.deletedAt,
          moderationStatus: postComments.moderationStatus,
        })
        .from(postComments)
        .where(eq(postComments.id, parentCommentId))
        .limit(1);

      if (
        !parentRow ||
        parentRow.postId !== postId ||
        parentRow.deletedAt !== null ||
        parentRow.moderationStatus !== 'active' ||
        blockedUserIds.has(parentRow.authorUserId)
      ) {
        throw new DomainError(404, 'PARENT_COMMENT_NOT_FOUND', 'Comment you are replying to was not found.');
      }
      parentAuthorUserId = parentRow.authorUserId;
    }

    const now = new Date();
    const { created, commentCount } = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(postComments)
        .values({
          postId,
          authorUserId,
          parentCommentId,
          bodyText: bodyCheck.value,
          moderationStatus: 'active',
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      const [countRow] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(postComments)
        .where(
          and(
            eq(postComments.postId, postId),
            isNull(postComments.deletedAt),
            eq(postComments.moderationStatus, 'active')
          )
        );
      const exactCount = countRow?.count ?? 0;

      await tx
        .update(feedPosts)
        .set({ commentCount: exactCount, updatedAt: now })
        .where(eq(feedPosts.id, postId));

      return { created: inserted, commentCount: exactCount };
    });

    const notificationsToEmit: NotificationPushPayload[] = [];

    // Notify post author (unless self or blocked or disabled)
    if (
      shouldDeliverFeedNotification({
        recipientUserId: postCtx.post.authorUserId,
        actorUserId: authorUserId,
        isBlocked,
        recipientActivityNotificationsEnabled: postCtx.authorActivityNotificationsEnabled ?? true,
        recipientAccountStatus: postCtx.authorAccountStatus,
      })
    ) {
      const dedupKey = buildNotificationDedupKey({
        recipientUserId: postCtx.post.authorUserId,
        actorUserId: authorUserId,
        notificationType: 'post_commented',
        postId,
        commentId: created.id,
      });
      const [notif] = await db
        .insert(feedNotifications)
        .values({
          recipientUserId: postCtx.post.authorUserId,
          actorUserId: authorUserId,
          notificationType: 'post_commented',
          postId,
          commentId: created.id,
          dedupKey,
          summaryText: `${actorSummary.displayName} commented on your photobooth post`,
          isRead: false,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing({ target: feedNotifications.dedupKey })
        .returning();

      if (notif) {
        const unreadCount = await getUnreadCountForUser(postCtx.post.authorUserId);
        notificationsToEmit.push({
          recipientUserId: postCtx.post.authorUserId,
          unreadCount,
          notification: {
            id: notif.id,
            notificationType: 'post_commented',
            postId: notif.postId,
            commentId: notif.commentId,
            activityEventId: null,
            summaryText: notif.summaryText,
            isRead: false,
            readAt: null,
            createdAt: notif.createdAt.toISOString(),
            actor: actorSummary,
          },
        });
      }
    }

    // Notify parent comment author if replying to a different person than the post author
    if (
      parentAuthorUserId &&
      parentAuthorUserId !== authorUserId &&
      parentAuthorUserId !== postCtx.post.authorUserId &&
      !blockedUserIds.has(parentAuthorUserId)
    ) {
      const [parentUserRow] = await db
        .select({
          accountStatus: users.accountStatus,
          activityNotificationsEnabled: privacyPreferences.activityNotificationsEnabled,
        })
        .from(users)
        .leftJoin(privacyPreferences, eq(users.id, privacyPreferences.userId))
        .where(eq(users.id, parentAuthorUserId))
        .limit(1);

      if (
        parentUserRow &&
        shouldDeliverFeedNotification({
          recipientUserId: parentAuthorUserId,
          actorUserId: authorUserId,
          isBlocked: false,
          recipientActivityNotificationsEnabled: parentUserRow.activityNotificationsEnabled ?? true,
          recipientAccountStatus: parentUserRow.accountStatus,
        })
      ) {
        const dedupKey = buildNotificationDedupKey({
          recipientUserId: parentAuthorUserId,
          actorUserId: authorUserId,
          notificationType: 'comment_replied',
          postId,
          commentId: created.id,
        });
        const [notif] = await db
          .insert(feedNotifications)
          .values({
            recipientUserId: parentAuthorUserId,
            actorUserId: authorUserId,
            notificationType: 'comment_replied',
            postId,
            commentId: created.id,
            dedupKey,
            summaryText: `${actorSummary.displayName} replied to your comment`,
            isRead: false,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing({ target: feedNotifications.dedupKey })
          .returning();

        if (notif) {
          const unreadCount = await getUnreadCountForUser(parentAuthorUserId);
          notificationsToEmit.push({
            recipientUserId: parentAuthorUserId,
            unreadCount,
            notification: {
              id: notif.id,
              notificationType: 'comment_replied',
              postId: notif.postId,
              commentId: notif.commentId,
              activityEventId: null,
              summaryText: notif.summaryText,
              isRead: false,
              readAt: null,
              createdAt: notif.createdAt.toISOString(),
              actor: actorSummary,
            },
          });
        }
      }
    }

    return {
      comment: {
        id: created.id,
        postId: created.postId,
        parentCommentId: created.parentCommentId,
        bodyText: created.bodyText,
        editedAt: null,
        createdAt: created.createdAt.toISOString(),
        isOwnComment: true,
        canEdit: true,
        canDelete: canDeleteComment({
          actorUserId: authorUserId,
          actorRole: authorRole,
          commentAuthorUserId: authorUserId,
          postAuthorUserId: postCtx.post.authorUserId,
        }),
        author: actorSummary,
      },
      commentCount,
      notificationsToEmit,
    };
  } catch (error) {
    wrapFeedDbError('Failed to create post comment:', error);
  }
}

export async function updatePostComment(
  actorUserId: string,
  actorRole: string,
  commentId: string,
  bodyText: unknown
): Promise<FeedCommentItem> {
  if (!isValidUuid(commentId)) {
    throw new DomainError(404, 'COMMENT_NOT_FOUND', 'Comment not found.');
  }
  const bodyCheck = validateCommentBody(bodyText);
  if (!bodyCheck.valid) {
    throw new DomainError(400, 'INVALID_COMMENT', bodyCheck.error ?? 'Invalid comment.');
  }

  try {
    const [existing] = await db
      .select({
        comment: postComments,
        postAuthorUserId: feedPosts.authorUserId,
      })
      .from(postComments)
      .innerJoin(feedPosts, eq(postComments.postId, feedPosts.id))
      .where(eq(postComments.id, commentId))
      .limit(1);

    if (!existing) {
      throw new DomainError(404, 'COMMENT_NOT_FOUND', 'Comment not found.');
    }

    const now = new Date();
    const decision = canEditComment({
      actorUserId,
      commentAuthorUserId: existing.comment.authorUserId,
      commentDeletedAt: existing.comment.deletedAt,
      commentModerationStatus: existing.comment.moderationStatus,
      createdAt: existing.comment.createdAt,
      now,
    });

    if (!decision.allowed) {
      const status = decision.code === 'FORBIDDEN' ? 403 : 400;
      throw new DomainError(status, decision.code ?? 'CANNOT_EDIT', decision.reason ?? 'Cannot edit comment.');
    }

    const [updated] = await db
      .update(postComments)
      .set({ bodyText: bodyCheck.value, editedAt: now, updatedAt: now })
      .where(eq(postComments.id, commentId))
      .returning();

    const authorSummary = await fetchAuthorSummary(updated.authorUserId);

    return {
      id: updated.id,
      postId: updated.postId,
      parentCommentId: updated.parentCommentId,
      bodyText: updated.bodyText,
      editedAt: updated.editedAt ? updated.editedAt.toISOString() : null,
      createdAt: updated.createdAt.toISOString(),
      isOwnComment: true,
      canEdit: true,
      canDelete: canDeleteComment({
        actorUserId,
        actorRole,
        commentAuthorUserId: updated.authorUserId,
        postAuthorUserId: existing.postAuthorUserId,
      }),
      author: authorSummary,
    };
  } catch (error) {
    wrapFeedDbError('Failed to update post comment:', error);
  }
}

export async function deletePostComment(
  actorUserId: string,
  actorRole: string,
  commentId: string
): Promise<{ deleted: boolean; commentId: string; postId: string; commentCount: number }> {
  if (!isValidUuid(commentId)) {
    throw new DomainError(404, 'COMMENT_NOT_FOUND', 'Comment not found.');
  }

  try {
    const [existing] = await db
      .select({
        comment: postComments,
        postAuthorUserId: feedPosts.authorUserId,
      })
      .from(postComments)
      .innerJoin(feedPosts, eq(postComments.postId, feedPosts.id))
      .where(and(eq(postComments.id, commentId), isNull(postComments.deletedAt)))
      .limit(1);

    if (!existing) {
      throw new DomainError(404, 'COMMENT_NOT_FOUND', 'Comment not found.');
    }

    if (
      !canDeleteComment({
        actorUserId,
        actorRole,
        commentAuthorUserId: existing.comment.authorUserId,
        postAuthorUserId: existing.postAuthorUserId,
      })
    ) {
      throw new DomainError(403, 'FORBIDDEN', 'You do not have permission to delete this comment.');
    }

    const now = new Date();
    const commentCount = await db.transaction(async (tx) => {
      await tx
        .update(postComments)
        .set({ deletedAt: now, updatedAt: now })
        .where(eq(postComments.id, commentId));

      const [countRow] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(postComments)
        .where(
          and(
            eq(postComments.postId, existing.comment.postId),
            isNull(postComments.deletedAt),
            eq(postComments.moderationStatus, 'active')
          )
        );
      const exactCount = countRow?.count ?? 0;

      await tx
        .update(feedPosts)
        .set({ commentCount: exactCount, updatedAt: now })
        .where(eq(feedPosts.id, existing.comment.postId));

      return exactCount;
    });

    return {
      deleted: true,
      commentId,
      postId: existing.comment.postId,
      commentCount,
    };
  } catch (error) {
    wrapFeedDbError('Failed to delete post comment:', error);
  }
}

export async function listFeedNotifications(
  userId: string,
  options: { cursor?: unknown; limit?: unknown } = {}
): Promise<{
  notifications: FeedNotificationItem[];
  unreadCount: number;
  nextCursor: string | null;
  hasMore: boolean;
}> {
  try {
    const limit = clampFeedLimit(options.limit, 25, 50);
    const cursor = decodeKeysetCursor(options.cursor);
    const [{ blockedUserIds }, unreadCount] = await Promise.all([
      loadViewerSocialSets(userId),
      getUnreadCountForUser(userId),
    ]);

    const conditions = [
      eq(feedNotifications.recipientUserId, userId),
      eq(users.accountStatus, 'active'),
    ];

    const blockedIds = Array.from(blockedUserIds);
    if (blockedIds.length > 0) {
      conditions.push(
        sql`${feedNotifications.actorUserId} NOT IN (${sql.join(blockedIds.map((id) => sql`${id}::uuid`), sql`, `)})`
      );
    }

    if (cursor) {
      const cursorDate = new Date(cursor.createdAt);
      conditions.push(
        or(
          lt(feedNotifications.createdAt, cursorDate),
          and(eq(feedNotifications.createdAt, cursorDate), lt(feedNotifications.id, cursor.id))
        )!
      );
    }

    const rows = await db
      .select({
        notif: feedNotifications,
        username: profiles.username,
        displayName: profiles.displayName,
        avatarUrl: profiles.avatarUrl,
      })
      .from(feedNotifications)
      .innerJoin(users, eq(feedNotifications.actorUserId, users.id))
      .innerJoin(profiles, eq(feedNotifications.actorUserId, profiles.userId))
      .where(and(...conditions))
      .orderBy(desc(feedNotifications.createdAt), desc(feedNotifications.id))
      .limit(limit + 1);

    const hasMore = rows.length > limit;
    const pageRows = rows.slice(0, limit);
    const last = pageRows[pageRows.length - 1]?.notif;

    return {
      notifications: pageRows.map((r) => ({
        id: r.notif.id,
        notificationType: r.notif.notificationType as FeedNotificationType,
        postId: r.notif.postId,
        commentId: r.notif.commentId,
        activityEventId: r.notif.activityEventId,
        summaryText: r.notif.summaryText,
        isRead: r.notif.isRead,
        readAt: r.notif.readAt ? r.notif.readAt.toISOString() : null,
        createdAt: r.notif.createdAt.toISOString(),
        actor: {
          userId: r.notif.actorUserId,
          username: r.username,
          displayName: r.displayName,
          avatarUrl: r.avatarUrl,
        },
      })),
      unreadCount,
      nextCursor: hasMore && last ? encodeKeysetCursor(last.createdAt, last.id) : null,
      hasMore,
    };
  } catch (error) {
    wrapFeedDbError('Failed to list activity notifications:', error);
  }
}

export async function getFeedNotificationSummary(userId: string): Promise<{ unreadCount: number }> {
  try {
    const unreadCount = await getUnreadCountForUser(userId);
    return { unreadCount };
  } catch (error) {
    wrapFeedDbError('Failed to load notification summary:', error);
  }
}

export async function markFeedNotificationsRead(
  userId: string,
  notificationIds?: unknown
): Promise<{ unreadCount: number }> {
  try {
    const now = new Date();
    if (Array.isArray(notificationIds) && notificationIds.length > 0) {
      const validIds = notificationIds.filter((id): id is string => isValidUuid(id));
      if (validIds.length > 0) {
        await db
          .update(feedNotifications)
          .set({ isRead: true, readAt: now, updatedAt: now })
          .where(
            and(
              eq(feedNotifications.recipientUserId, userId),
              inArray(feedNotifications.id, validIds),
              eq(feedNotifications.isRead, false)
            )
          );
      }
    } else {
      await db
        .update(feedNotifications)
        .set({ isRead: true, readAt: now, updatedAt: now })
        .where(
          and(eq(feedNotifications.recipientUserId, userId), eq(feedNotifications.isRead, false))
        );
    }

    const unreadCount = await getUnreadCountForUser(userId);
    return { unreadCount };
  } catch (error) {
    wrapFeedDbError('Failed to mark activity notifications read:', error);
  }
}

/**
 * Lightweight hook for non-post connection activity (e.g., profile theme updated or album featured).
 * Respects showActivityInFeed and never records private/hidden updates.
 */
export async function recordConnectionActivityEvent(
  actorUserId: string,
  input: {
    eventType: Exclude<ActivityEventType, 'post_published'>;
    audience: 'connections_only' | 'everyone';
    summaryText: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  try {
    const [privacyRow] = await db
      .select({
        profileVisibility: privacyPreferences.profileVisibility,
        showActivityInFeed: privacyPreferences.showActivityInFeed,
      })
      .from(privacyPreferences)
      .where(eq(privacyPreferences.userId, actorUserId))
      .limit(1);

    if (
      !canEmitActivityEvent({
        showActivityInFeed: privacyRow?.showActivityInFeed ?? true,
        audience: input.audience,
        profileVisibility: privacyRow?.profileVisibility ?? 'eligible_discovery',
      })
    ) {
      return;
    }

    await db.insert(feedActivityEvents).values({
      actorUserId,
      eventType: input.eventType,
      audience: input.audience,
      summaryText: input.summaryText.trim().slice(0, 200),
      metadata: input.metadata ?? {},
    });
  } catch (err) {
    // Best-effort lightweight activity log; never break the primary user action
    console.warn('Non-fatal: failed to record connection activity event:', err);
  }
}

export async function purgeFeedNotificationsBetweenUsers(
  userAId: string,
  userBId: string
): Promise<void> {
  await db
    .delete(feedNotifications)
    .where(
      or(
        and(
          eq(feedNotifications.recipientUserId, userAId),
          eq(feedNotifications.actorUserId, userBId)
        ),
        and(
          eq(feedNotifications.recipientUserId, userBId),
          eq(feedNotifications.actorUserId, userAId)
        )
      )
    );
}
