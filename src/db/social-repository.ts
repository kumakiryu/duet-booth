import { and, asc, desc, eq, inArray, isNull, lte, ne, or, sql } from 'drizzle-orm';
import { db, withDbRetry } from './index.ts';
import {
  blocks,
  connectionRequests,
  connections,
  interests,
  privacyPreferences,
  profiles,
  reports,
  userInterests,
  users,
} from './schema.ts';
import { DomainError } from './repository.ts';
import {
  DEFAULT_PROFILE_VISIBILITY,
  projectPublicProfile,
  resolveDefaultProfileVisibility,
  validateUsername,
  type PublicProfileProjection,
} from '../lib/validation.ts';
import {
  REQUEST_TTL_MS,
  canonicalConnectionPair,
  compareDiscoveryBySort,
  computeCompatibility,
  decodeDiscoveryCursor,
  encodeDiscoveryCursor,
  evaluateRequestTransition,
  isAfterDiscoveryCursor,
  type CompatibilityBreakdown,
  type ConnectionRequestStatus,
  type DiscoveryScope,
  type DiscoverySort,
  type RelationshipState,
  type ReportCategory,
} from '../lib/discovery.ts';
import type { ResolvedProfileCustomization } from '../lib/profile-customization.ts';
import { getResolvedProfileCustomizationForViewer } from './profile-customization-repository.ts';

export interface DiscoveryCardItem {
  userId: string;
  profile: PublicProfileProjection;
  compatibility: CompatibilityBreakdown;
  sharedInterests: Array<{ id: string; slug: string; label: string; category: string }>;
  relationship: RelationshipState;
  pendingRequestId: string | null;
  connectionId: string | null;
  canInviteToSession: boolean;
  isOnlineNow?: boolean;
  joinedAt?: string;
}

export interface DetailedProfileView extends DiscoveryCardItem {
  isSelf: boolean;
  connectionsCount: number;
  customization: ResolvedProfileCustomization;
}

export interface ConnectionRequestView {
  id: string;
  direction: 'incoming' | 'outgoing';
  status: ConnectionRequestStatus;
  note: string;
  createdAt: string;
  expiresAt: string;
  otherUserId: string;
  profile: PublicProfileProjection;
  compatibility: CompatibilityBreakdown;
  sharedInterests: Array<{ id: string; slug: string; label: string; category: string }>;
}

export interface EstablishedConnectionView {
  connectionId: string;
  connectedAt: string;
  isFavorite: boolean;
  otherUserId: string;
  profile: PublicProfileProjection;
  compatibility: CompatibilityBreakdown;
  sharedInterests: Array<{ id: string; slug: string; label: string; category: string }>;
  canInviteToSession: boolean;
}

function isUniqueViolation(err: unknown): boolean {
  const pgErr = err as { code?: string; cause?: { code?: string } } | null;
  return pgErr?.code === '23505' || pgErr?.cause?.code === '23505';
}

function wrapSocialDbError(message: string, error: unknown): never {
  if (error instanceof DomainError) {
    throw error;
  }
  console.error(message, error);
  throw new DomainError(
    500,
    'DATABASE_ERROR',
    'Unable to complete your request right now. Please try again.',
    { cause: error }
  );
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getViewerProfileContext(viewerId: string) {
  const [[viewerProfile], viewerInterestRows] = await Promise.all([
    db
      .select({
        preferredBoothModes: profiles.preferredBoothModes,
        connectionIntent: profiles.connectionIntent,
      })
      .from(profiles)
      .where(eq(profiles.userId, viewerId))
      .limit(1),
    db
      .select({ interestId: userInterests.interestId })
      .from(userInterests)
      .where(eq(userInterests.userId, viewerId)),
  ]);

  return {
    preferredBoothModes: viewerProfile?.preferredBoothModes ?? [],
    connectionIntent: viewerProfile?.connectionIntent ?? 'creative_hangout',
    interestIds: viewerInterestRows.map((row) => row.interestId),
  };
}

async function getBlockedUserIdSet(userId: string): Promise<Set<string>> {
  const rows = await db
    .select({
      blockerId: blocks.blockerId,
      blockedId: blocks.blockedId,
    })
    .from(blocks)
    .where(or(eq(blocks.blockerId, userId), eq(blocks.blockedId, userId)));

  const blockedSet = new Set<string>();
  for (const row of rows) {
    if (row.blockerId !== userId) blockedSet.add(row.blockerId);
    if (row.blockedId !== userId) blockedSet.add(row.blockedId);
  }
  return blockedSet;
}

async function fetchInterestsByUserIds(userIds: string[]) {
  const map = new Map<
    string,
    Array<{ id: string; slug: string; label: string; category: string }>
  >();
  if (userIds.length === 0) return map;

  const rows = await db
    .select({
      userId: userInterests.userId,
      id: interests.id,
      slug: interests.slug,
      label: interests.label,
      category: interests.category,
    })
    .from(userInterests)
    .innerJoin(interests, eq(userInterests.interestId, interests.id))
    .where(inArray(userInterests.userId, userIds))
    .orderBy(asc(interests.sortOrder));

  for (const row of rows) {
    const list = map.get(row.userId) ?? [];
    list.push({
      id: row.id,
      slug: row.slug,
      label: row.label,
      category: row.category,
    });
    map.set(row.userId, list);
  }
  return map;
}

let lastRequestExpirationSweepMs = 0;
const REQUEST_EXPIRATION_THROTTLE_MS = 15_000;

export async function expireStaleConnectionRequests(force = true) {
  const nowMs = Date.now();
  if (!force && nowMs - lastRequestExpirationSweepMs < REQUEST_EXPIRATION_THROTTLE_MS) {
    return;
  }
  lastRequestExpirationSweepMs = nowMs;
  await withDbRetry(() =>
    db
      .update(connectionRequests)
      .set({
        status: 'expired',
        respondedAt: new Date(nowMs),
      })
      .where(
        and(
          eq(connectionRequests.status, 'pending'),
          lte(connectionRequests.expiresAt, new Date(nowMs))
        )
      )
  );
}

async function resolveTargetUser(input: { targetUserId?: string; targetUsername?: string }) {
  if (input.targetUserId) {
    const id = input.targetUserId.trim().toLowerCase();
    if (!UUID_RE.test(id)) {
      throw new DomainError(400, 'INVALID_TARGET', 'Invalid target user identifier.');
    }
    const [row] = await db
      .select({
        userId: users.id,
        ageVerified18Plus: users.ageVerified18Plus,
        ageVerificationStatus: users.ageVerificationStatus,
        onboardingCompleted: users.onboardingCompleted,
        accountStatus: users.accountStatus,
        username: profiles.username,
        profileVisibility: privacyPreferences.profileVisibility,
      })
      .from(users)
      .leftJoin(profiles, eq(users.id, profiles.userId))
      .leftJoin(privacyPreferences, eq(users.id, privacyPreferences.userId))
      .where(eq(users.id, id))
      .limit(1);
    return row ?? null;
  }

  if (input.targetUsername) {
    const check = validateUsername(input.targetUsername);
    if (!check.valid) {
      throw new DomainError(404, 'PROFILE_NOT_FOUND', 'Profile not found.');
    }
    const [row] = await db
      .select({
        userId: users.id,
        ageVerified18Plus: users.ageVerified18Plus,
        ageVerificationStatus: users.ageVerificationStatus,
        onboardingCompleted: users.onboardingCompleted,
        accountStatus: users.accountStatus,
        username: profiles.username,
        profileVisibility: privacyPreferences.profileVisibility,
      })
      .from(profiles)
      .innerJoin(users, eq(profiles.userId, users.id))
      .leftJoin(privacyPreferences, eq(users.id, privacyPreferences.userId))
      .where(eq(profiles.username, check.normalized))
      .limit(1);
    return row ?? null;
  }

  throw new DomainError(400, 'INVALID_TARGET', 'Specify a target username or user ID.');
}

export async function discoverProfiles(
  viewerId: string,
  params: {
    q?: string;
    category?: string;
    interestSlug?: string;
    boothMode?: string;
    intent?: string;
    onlyShared?: boolean;
    scope?: DiscoveryScope;
    sort?: DiscoverySort;
    onlineUserIds?: ReadonlySet<string>;
    limit?: number;
    cursor?: string;
  }
): Promise<{
  items: DiscoveryCardItem[];
  nextCursor: string | null;
  totalMatching: number;
  totalOnline: number;
  totalAppMembers: number;
}> {
  try {
    await expireStaleConnectionRequests(false);

    const limit = Math.max(1, Math.min(100, params.limit ?? 50));
    const decodedCursor = decodeDiscoveryCursor(params.cursor);
    const scope: DiscoveryScope = params.scope ?? 'all';
    const sort: DiscoverySort = params.sort ?? 'best_match';
    const onlineSet = params.onlineUserIds ?? new Set<string>();

    // Run independent discovery queries in parallel for fast response times
    const [viewer, blockedIds, candidateRows, existingConnections, pendingRequests] =
      await Promise.all([
        getViewerProfileContext(viewerId),
        getBlockedUserIdSet(viewerId),
        db
          .select({
            userId: profiles.userId,
            username: profiles.username,
            displayName: profiles.displayName,
            bio: profiles.bio,
            avatarUrl: profiles.avatarUrl,
            preferredBoothModes: profiles.preferredBoothModes,
            connectionIntent: profiles.connectionIntent,
            availabilityStatus: profiles.availabilityStatus,
            joinedAt: users.createdAt,
            profileVisibility: privacyPreferences.profileVisibility,
            showOnlineStatus: privacyPreferences.showOnlineStatus,
            allowSessionInvitesFrom: privacyPreferences.allowSessionInvitesFrom,
          })
          .from(profiles)
          .innerJoin(users, eq(profiles.userId, users.id))
          .leftJoin(privacyPreferences, eq(profiles.userId, privacyPreferences.userId))
          .where(
            and(
              ne(profiles.userId, viewerId),
              eq(users.ageVerified18Plus, true),
              eq(users.ageVerificationStatus, 'verified_18_plus'),
              eq(users.onboardingCompleted, true),
              eq(users.accountStatus, 'active'),
              or(
                isNull(privacyPreferences.profileVisibility),
                ne(privacyPreferences.profileVisibility, 'hidden')
              )
            )
          ),
        db
          .select({
            id: connections.id,
            userAId: connections.userAId,
            userBId: connections.userBId,
          })
          .from(connections)
          .where(or(eq(connections.userAId, viewerId), eq(connections.userBId, viewerId))),
        db
          .select({
            id: connectionRequests.id,
            senderId: connectionRequests.senderId,
            recipientId: connectionRequests.recipientId,
          })
          .from(connectionRequests)
          .where(
            and(
              eq(connectionRequests.status, 'pending'),
              or(
                eq(connectionRequests.senderId, viewerId),
                eq(connectionRequests.recipientId, viewerId)
              )
            )
          ),
      ]);

    const connectionByOtherUser = new Map<string, string>();
    for (const conn of existingConnections) {
      const otherId = conn.userAId === viewerId ? conn.userBId : conn.userAId;
      connectionByOtherUser.set(otherId, conn.id);
    }

    // Include all eligible_discovery (or default) members across the app, plus already-connected friends
    // even if they set profileVisibility='connections_only'. Cold connections_only strangers and hidden users stay excluded.
    const eligibleRows = candidateRows
      .filter((row) => {
        if (blockedIds.has(row.userId)) return false;
        const vis = row.profileVisibility ?? DEFAULT_PROFILE_VISIBILITY;
        if (vis === 'hidden') return false;
        if (vis === 'connections_only' && !connectionByOtherUser.has(row.userId)) {
          return false;
        }
        return true;
      })
      .map((row) => ({
        ...row,
        showOnlineStatus: row.showOnlineStatus ?? 'connections_only',
        allowSessionInvitesFrom: row.allowSessionInvitesFrom ?? 'connections_only',
      }));

    if (eligibleRows.length === 0) {
      return {
        items: [],
        nextCursor: null,
        totalMatching: 0,
        totalOnline: 0,
        totalAppMembers: 0,
      };
    }

    const eligibleUserIds = eligibleRows.map((row) => row.userId);
    const interestsByUser = await fetchInterestsByUserIds(eligibleUserIds);

    const pendingByOtherUser = new Map<
      string,
      { id: string; direction: 'pending_outgoing' | 'pending_incoming' }
    >();
    for (const req of pendingRequests) {
      if (req.senderId === viewerId) {
        pendingByOtherUser.set(req.recipientId, {
          id: req.id,
          direction: 'pending_outgoing',
        });
      } else {
        pendingByOtherUser.set(req.senderId, {
          id: req.id,
          direction: 'pending_incoming',
        });
      }
    }

    const q = (params.q ?? '').trim().toLowerCase();
    const categoryFilter = (params.category ?? '').trim().toLowerCase();
    const interestSlugFilter = (params.interestSlug ?? '').trim().toLowerCase();
    const boothModeFilter = (params.boothMode ?? '').trim();
    const intentFilter = (params.intent ?? '').trim();

    const cards: DiscoveryCardItem[] = [];
    let totalAppOnline = 0;

    for (const row of eligibleRows) {
      const candidateInterests = interestsByUser.get(row.userId) ?? [];
      const connectionId = connectionByOtherUser.get(row.userId) ?? null;
      const pending = pendingByOtherUser.get(row.userId) ?? null;
      const viewerIsConnection = Boolean(connectionId);

      // Genuine real-time online presence gated by the member's privacy preference
      const canShowPresence =
        row.showOnlineStatus === 'everyone_eligible' ||
        (row.showOnlineStatus === 'connections_only' && viewerIsConnection);
      const isOnlineNow = canShowPresence && onlineSet.has(row.userId);
      if (isOnlineNow) {
        totalAppOnline += 1;
      }

      if (scope === 'online' && !isOnlineNow) {
        continue;
      }
      if (scope === 'connected' && !viewerIsConnection) {
        continue;
      }
      if (scope === 'not_connected' && viewerIsConnection) {
        continue;
      }

      if (
        categoryFilter &&
        categoryFilter !== 'all' &&
        !candidateInterests.some((item) => item.category.toLowerCase() === categoryFilter)
      ) {
        continue;
      }

      if (
        interestSlugFilter &&
        !candidateInterests.some((item) => item.slug.toLowerCase() === interestSlugFilter)
      ) {
        continue;
      }

      if (boothModeFilter && !row.preferredBoothModes.includes(boothModeFilter)) {
        continue;
      }

      if (intentFilter && row.connectionIntent !== intentFilter) {
        continue;
      }

      if (q) {
        const haystack = [
          row.username,
          row.displayName,
          row.bio,
          ...candidateInterests.map((i) => `${i.label} ${i.category}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) {
          continue;
        }
      }

      const compatibility = computeCompatibility(viewer, {
        interestIds: candidateInterests.map((i) => i.id),
        preferredBoothModes: row.preferredBoothModes,
        connectionIntent: row.connectionIntent,
      });

      if (params.onlyShared && compatibility.sharedInterestIds.length === 0) {
        continue;
      }

      let relationship: RelationshipState = 'none';
      if (connectionId) {
        relationship = 'connected';
      } else if (pending) {
        relationship = pending.direction;
      }

      const sharedIdSet = new Set(compatibility.sharedInterestIds);
      const sharedInterests = candidateInterests.filter((i) => sharedIdSet.has(i.id));

      const publicProfile = projectPublicProfile({
        profile: {
          username: row.username,
          displayName: row.displayName,
          bio: row.bio,
          avatarUrl: row.avatarUrl,
          preferredBoothModes: row.preferredBoothModes,
          connectionIntent: row.connectionIntent,
          availabilityStatus: row.availabilityStatus,
        },
        privacy: { showOnlineStatus: row.showOnlineStatus },
        interests: candidateInterests,
        viewerIsConnection,
      });

      const canInviteToSession =
        viewerIsConnection ||
        (row.allowSessionInvitesFrom === 'compatible_matches' &&
          compatibility.sharedInterestIds.length > 0);

      cards.push({
        userId: row.userId,
        profile: publicProfile,
        compatibility,
        sharedInterests,
        relationship,
        pendingRequestId: pending?.id ?? null,
        connectionId,
        canInviteToSession,
        isOnlineNow,
        joinedAt: row.joinedAt.toISOString(),
      });
    }

    cards.sort((a, b) => compareDiscoveryBySort(a, b, sort));

    const totalMatching = cards.length;
    let pageItems: DiscoveryCardItem[];
    let hasMore: boolean;
    let nextOffset = 0;

    if (sort === 'best_match') {
      const afterCursor = decodedCursor
        ? cards.filter((item) => isAfterDiscoveryCursor(item, decodedCursor))
        : cards;
      pageItems = afterCursor.slice(0, limit);
      hasMore = afterCursor.length > limit;
    } else {
      const startOffset =
        decodedCursor && decodedCursor.m === sort && typeof decodedCursor.o === 'number'
          ? decodedCursor.o
          : 0;
      pageItems = cards.slice(startOffset, startOffset + limit);
      nextOffset = startOffset + pageItems.length;
      hasMore = nextOffset < cards.length;
    }

    const nextCursor =
      hasMore && pageItems.length > 0
        ? encodeDiscoveryCursor(pageItems[pageItems.length - 1], { sort, nextOffset })
        : null;

    return {
      items: pageItems,
      nextCursor,
      totalMatching,
      totalOnline: totalAppOnline,
      totalAppMembers: eligibleRows.length,
    };
  } catch (error) {
    wrapSocialDbError('Failed to run discovery query:', error);
  }
}

export async function getDetailedPublicProfile(
  viewerId: string,
  normalizedUsername: string
): Promise<DetailedProfileView> {
  try {
    await expireStaleConnectionRequests();

    const [target] = await db
      .select({
        userId: profiles.userId,
        username: profiles.username,
        displayName: profiles.displayName,
        bio: profiles.bio,
        avatarUrl: profiles.avatarUrl,
        preferredBoothModes: profiles.preferredBoothModes,
        connectionIntent: profiles.connectionIntent,
        availabilityStatus: profiles.availabilityStatus,
        ageVerified18Plus: users.ageVerified18Plus,
        ageVerificationStatus: users.ageVerificationStatus,
        onboardingCompleted: users.onboardingCompleted,
        accountStatus: users.accountStatus,
        profileVisibility: privacyPreferences.profileVisibility,
        showOnlineStatus: privacyPreferences.showOnlineStatus,
        allowSessionInvitesFrom: privacyPreferences.allowSessionInvitesFrom,
      })
      .from(profiles)
      .innerJoin(users, eq(profiles.userId, users.id))
      .leftJoin(privacyPreferences, eq(profiles.userId, privacyPreferences.userId))
      .where(eq(profiles.username, normalizedUsername))
      .limit(1);

    if (
      !target ||
      !target.ageVerified18Plus ||
      target.ageVerificationStatus !== 'verified_18_plus' ||
      !target.onboardingCompleted ||
      target.accountStatus !== 'active'
    ) {
      throw new DomainError(404, 'PROFILE_NOT_FOUND', 'Profile not found.');
    }

    const effectiveVisibility = resolveDefaultProfileVisibility(target.profileVisibility);
    const effectiveOnlineStatus = target.showOnlineStatus ?? 'connections_only';
    const effectiveInvitePolicy = target.allowSessionInvitesFrom ?? 'connections_only';

    const isSelf = target.userId === viewerId;
    let connectionId: string | null = null;
    let pendingRequestId: string | null = null;
    let relationship: RelationshipState = isSelf ? 'self' : 'none';

    if (!isSelf) {
      // Bidirectional block check
      const [blockRow] = await db
        .select({ id: blocks.id })
        .from(blocks)
        .where(
          or(
            and(eq(blocks.blockerId, viewerId), eq(blocks.blockedId, target.userId)),
            and(eq(blocks.blockerId, target.userId), eq(blocks.blockedId, viewerId))
          )
        )
        .limit(1);

      if (blockRow) {
        throw new DomainError(404, 'PROFILE_NOT_FOUND', 'Profile not found.');
      }

      const pair = canonicalConnectionPair(viewerId, target.userId);
      const [connRow] = await db
        .select({ id: connections.id })
        .from(connections)
        .where(
          and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId))
        )
        .limit(1);

      connectionId = connRow?.id ?? null;

      if (effectiveVisibility === 'hidden') {
        throw new DomainError(404, 'PROFILE_NOT_FOUND', 'Profile not found.');
      }
      if (effectiveVisibility === 'connections_only' && !connectionId) {
        throw new DomainError(404, 'PROFILE_NOT_FOUND', 'Profile not found.');
      }

      if (connectionId) {
        relationship = 'connected';
      } else {
        const [reqRow] = await db
          .select({
            id: connectionRequests.id,
            senderId: connectionRequests.senderId,
          })
          .from(connectionRequests)
          .where(
            and(
              eq(connectionRequests.status, 'pending'),
              or(
                and(
                  eq(connectionRequests.senderId, viewerId),
                  eq(connectionRequests.recipientId, target.userId)
                ),
                and(
                  eq(connectionRequests.senderId, target.userId),
                  eq(connectionRequests.recipientId, viewerId)
                )
              )
            )
          )
          .limit(1);

        if (reqRow) {
          pendingRequestId = reqRow.id;
          relationship = reqRow.senderId === viewerId ? 'pending_outgoing' : 'pending_incoming';
        }
      }
    }

    const viewer = await getViewerProfileContext(viewerId);
    const targetInterests = (await fetchInterestsByUserIds([target.userId])).get(target.userId) ?? [];

    const compatibility = computeCompatibility(viewer, {
      interestIds: targetInterests.map((i) => i.id),
      preferredBoothModes: target.preferredBoothModes,
      connectionIntent: target.connectionIntent,
    });
    const sharedIdSet = new Set(compatibility.sharedInterestIds);
    const sharedInterests = targetInterests.filter((i) => sharedIdSet.has(i.id));

    const viewerIsConnection = isSelf || Boolean(connectionId);
    const profile = projectPublicProfile({
      profile: {
        username: target.username,
        displayName: target.displayName,
        bio: target.bio,
        avatarUrl: target.avatarUrl,
        preferredBoothModes: target.preferredBoothModes,
        connectionIntent: target.connectionIntent,
        availabilityStatus: target.availabilityStatus,
      },
      privacy: { showOnlineStatus: effectiveOnlineStatus },
      interests: targetInterests,
      viewerIsConnection,
    });

    const [connCountRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(connections)
      .where(
        or(eq(connections.userAId, target.userId), eq(connections.userBId, target.userId))
      );

    const canInviteToSession =
      !isSelf &&
      (Boolean(connectionId) ||
        (effectiveInvitePolicy === 'compatible_matches' &&
          compatibility.sharedInterestIds.length > 0));

    const customization = await getResolvedProfileCustomizationForViewer(target.userId, viewerId, {
      isSelf,
      isConnection: Boolean(connectionId),
      profileVisibility: effectiveVisibility,
    });

    return {
      userId: target.userId,
      isSelf,
      connectionsCount: connCountRow?.count ?? 0,
      customization,
      profile,
      compatibility,
      sharedInterests,
      relationship,
      pendingRequestId,
      connectionId,
      canInviteToSession,
    };
  } catch (error) {
    wrapSocialDbError('Failed to fetch detailed public profile:', error);
  }
}

export async function sendConnectionRequest(
  senderId: string,
  input: { targetUsername?: string; targetUserId?: string; note: string }
): Promise<{
  outcome: 'request_sent' | 'mutual_connected';
  requestId: string;
  connectionId: string | null;
  status: ConnectionRequestStatus;
  expiresAt: string;
}> {
  try {
    const target = await resolveTargetUser(input);
    if (
      !target ||
      !target.ageVerified18Plus ||
      target.ageVerificationStatus !== 'verified_18_plus' ||
      !target.onboardingCompleted ||
      target.accountStatus !== 'active'
    ) {
      throw new DomainError(404, 'PROFILE_NOT_FOUND', 'This account is not available to connect.');
    }

    if (target.userId === senderId) {
      throw new DomainError(400, 'SELF_ACTION', 'You cannot send a connection request to yourself.');
    }

    const pair = canonicalConnectionPair(senderId, target.userId);

    return await db.transaction(async (tx) => {
      // Deterministic pair-level advisory lock prevents race conditions on simultaneous requests
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pair.lockKey}))`);

      // Bidirectional block check inside transaction
      const [blockRow] = await tx
        .select({ id: blocks.id })
        .from(blocks)
        .where(
          or(
            and(eq(blocks.blockerId, senderId), eq(blocks.blockedId, target.userId)),
            and(eq(blocks.blockerId, target.userId), eq(blocks.blockedId, senderId))
          )
        )
        .limit(1);

      if (blockRow) {
        throw new DomainError(
          403,
          'INTERACTION_BLOCKED',
          'Unable to send a connection request to this account.'
        );
      }

      // Expire stale pending requests between this pair
      await tx
        .update(connectionRequests)
        .set({ status: 'expired', respondedAt: new Date() })
        .where(
          and(
            eq(connectionRequests.status, 'pending'),
            lte(connectionRequests.expiresAt, new Date()),
            or(
              and(
                eq(connectionRequests.senderId, senderId),
                eq(connectionRequests.recipientId, target.userId)
              ),
              and(
                eq(connectionRequests.senderId, target.userId),
                eq(connectionRequests.recipientId, senderId)
              )
            )
          )
        );

      // Already connected?
      const [existingConn] = await tx
        .select({ id: connections.id })
        .from(connections)
        .where(
          and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId))
        )
        .limit(1);

      if (existingConn) {
        throw new DomainError(409, 'ALREADY_CONNECTED', 'You are already connected with this member.');
      }

      // Check for simultaneous inverse pending request (target -> sender)
      const [inverseReq] = await tx
        .select({
          id: connectionRequests.id,
          expiresAt: connectionRequests.expiresAt,
        })
        .from(connectionRequests)
        .where(
          and(
            eq(connectionRequests.senderId, target.userId),
            eq(connectionRequests.recipientId, senderId),
            eq(connectionRequests.status, 'pending')
          )
        )
        .limit(1);

      if (inverseReq) {
        // Mutual intent confirmed! Atomically accept inverse request and establish canonical connection.
        await tx
          .update(connectionRequests)
          .set({
            status: 'accepted',
            respondedAt: new Date(),
          })
          .where(eq(connectionRequests.id, inverseReq.id));

        const [createdConn] = await tx
          .insert(connections)
          .values({
            userAId: pair.userAId,
            userBId: pair.userBId,
          })
          .onConflictDoNothing({
            target: [connections.userAId, connections.userBId],
          })
          .returning({ id: connections.id });

        let connectionId = createdConn?.id ?? null;
        if (!connectionId) {
          const [refetched] = await tx
            .select({ id: connections.id })
            .from(connections)
            .where(
              and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId))
            )
            .limit(1);
          connectionId = refetched?.id ?? null;
        }

        return {
          outcome: 'mutual_connected' as const,
          requestId: inverseReq.id,
          connectionId,
          status: 'accepted' as const,
          expiresAt: inverseReq.expiresAt.toISOString(),
        };
      }

      // Visibility check for cold outgoing requests (hidden or connections_only cannot receive cold requests)
      if (target.profileVisibility === 'hidden') {
        throw new DomainError(404, 'PROFILE_NOT_FOUND', 'This account is not available to connect.');
      }
      if (target.profileVisibility === 'connections_only') {
        throw new DomainError(
          403,
          'VISIBILITY_RESTRICTED',
          'This member only accepts interactions from existing connections.'
        );
      }

      // Duplicate outgoing pending request check
      const [existingOutgoing] = await tx
        .select({ id: connectionRequests.id })
        .from(connectionRequests)
        .where(
          and(
            eq(connectionRequests.senderId, senderId),
            eq(connectionRequests.recipientId, target.userId),
            eq(connectionRequests.status, 'pending')
          )
        )
        .limit(1);

      if (existingOutgoing) {
        throw new DomainError(
          409,
          'DUPLICATE_REQUEST',
          'You already have a pending connection request to this member.'
        );
      }

      const expiresAt = new Date(Date.now() + REQUEST_TTL_MS);
      const [inserted] = await tx
        .insert(connectionRequests)
        .values({
          senderId,
          recipientId: target.userId,
          status: 'pending',
          note: input.note,
          expiresAt,
        })
        .returning({
          id: connectionRequests.id,
          status: connectionRequests.status,
          expiresAt: connectionRequests.expiresAt,
        });

      return {
        outcome: 'request_sent' as const,
        requestId: inserted.id,
        connectionId: null,
        status: inserted.status as ConnectionRequestStatus,
        expiresAt: inserted.expiresAt.toISOString(),
      };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DomainError(
        409,
        'DUPLICATE_REQUEST',
        'A pending connection request already exists.'
      );
    }
    wrapSocialDbError('Failed to send connection request:', error);
  }
}

export async function respondToConnectionRequest(
  actorUserId: string,
  requestId: string,
  action: 'accept' | 'decline' | 'cancel'
): Promise<{
  requestId: string;
  status: ConnectionRequestStatus;
  connectionId: string | null;
}> {
  try {
    if (!UUID_RE.test(requestId.trim())) {
      throw new DomainError(404, 'REQUEST_NOT_FOUND', 'Connection request not found.');
    }

    // Look up pair first so we can acquire the canonical pair advisory lock cleanly
    const [initialRow] = await db
      .select({
        id: connectionRequests.id,
        senderId: connectionRequests.senderId,
        recipientId: connectionRequests.recipientId,
      })
      .from(connectionRequests)
      .where(eq(connectionRequests.id, requestId.trim()))
      .limit(1);

    if (!initialRow) {
      throw new DomainError(404, 'REQUEST_NOT_FOUND', 'Connection request not found.');
    }

    const pair = canonicalConnectionPair(initialRow.senderId, initialRow.recipientId);

    return await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pair.lockKey}))`);

      const [reqRow] = await tx
        .select()
        .from(connectionRequests)
        .where(eq(connectionRequests.id, initialRow.id))
        .limit(1);

      if (!reqRow) {
        throw new DomainError(404, 'REQUEST_NOT_FOUND', 'Connection request not found.');
      }

      const actorRole =
        reqRow.senderId === actorUserId
          ? 'sender'
          : reqRow.recipientId === actorUserId
            ? 'recipient'
            : 'none';

      let currentStatus = reqRow.status as ConnectionRequestStatus;
      if (currentStatus === 'pending' && reqRow.expiresAt.getTime() <= Date.now()) {
        await tx
          .update(connectionRequests)
          .set({ status: 'expired', respondedAt: new Date() })
          .where(eq(connectionRequests.id, reqRow.id));
        currentStatus = 'expired';
      }

      const transition = evaluateRequestTransition(currentStatus, action, actorRole);
      if (!transition.allowed || !transition.nextStatus) {
        const statusCode = transition.code === 'FORBIDDEN' ? 403 : 409;
        throw new DomainError(
          statusCode,
          transition.code ?? 'INVALID_STATE_TRANSITION',
          transition.error ?? 'Invalid request action.'
        );
      }

      if (action === 'accept') {
        // Re-verify neither user is blocked and both accounts remain active 18+ onboarded
        const [blockRow] = await tx
          .select({ id: blocks.id })
          .from(blocks)
          .where(
            or(
              and(eq(blocks.blockerId, reqRow.senderId), eq(blocks.blockedId, reqRow.recipientId)),
              and(eq(blocks.blockerId, reqRow.recipientId), eq(blocks.blockedId, reqRow.senderId))
            )
          )
          .limit(1);

        if (blockRow) {
          throw new DomainError(
            403,
            'INTERACTION_BLOCKED',
            'Cannot accept a request from a blocked account.'
          );
        }

        const [senderRow] = await tx
          .select({
            ageVerified18Plus: users.ageVerified18Plus,
            onboardingCompleted: users.onboardingCompleted,
            accountStatus: users.accountStatus,
          })
          .from(users)
          .where(eq(users.id, reqRow.senderId))
          .limit(1);

        if (
          !senderRow ||
          !senderRow.ageVerified18Plus ||
          !senderRow.onboardingCompleted ||
          senderRow.accountStatus !== 'active'
        ) {
          throw new DomainError(
            409,
            'ACCOUNT_INELIGIBLE',
            'The requesting account is no longer eligible to connect.'
          );
        }
      }

      await tx
        .update(connectionRequests)
        .set({
          status: transition.nextStatus,
          respondedAt: new Date(),
        })
        .where(eq(connectionRequests.id, reqRow.id));

      let connectionId: string | null = null;
      if (action === 'accept') {
        const [insertedConn] = await tx
          .insert(connections)
          .values({
            userAId: pair.userAId,
            userBId: pair.userBId,
          })
          .onConflictDoNothing({
            target: [connections.userAId, connections.userBId],
          })
          .returning({ id: connections.id });

        if (insertedConn) {
          connectionId = insertedConn.id;
        } else {
          const [existingConn] = await tx
            .select({ id: connections.id })
            .from(connections)
            .where(
              and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId))
            )
            .limit(1);
          connectionId = existingConn?.id ?? null;
        }
      }

      return {
        requestId: reqRow.id,
        status: transition.nextStatus,
        connectionId,
      };
    });
  } catch (error) {
    wrapSocialDbError('Failed to update connection request:', error);
  }
}

export async function listConnectionRequests(userId: string): Promise<{
  incoming: ConnectionRequestView[];
  outgoing: ConnectionRequestView[];
  counts: { incomingPending: number; outgoingPending: number };
}> {
  try {
    await expireStaleConnectionRequests();

    const viewer = await getViewerProfileContext(userId);
    const blockedIds = await getBlockedUserIdSet(userId);

    const rows = await db
      .select()
      .from(connectionRequests)
      .where(
        and(
          eq(connectionRequests.status, 'pending'),
          or(
            eq(connectionRequests.recipientId, userId),
            eq(connectionRequests.senderId, userId)
          )
        )
      )
      .orderBy(desc(connectionRequests.createdAt));

    const filteredRows = rows.filter((row) => {
      const otherId = row.senderId === userId ? row.recipientId : row.senderId;
      return !blockedIds.has(otherId);
    });

    const otherIds = Array.from(
      new Set(
        filteredRows.map((row) => (row.senderId === userId ? row.recipientId : row.senderId))
      )
    );

    if (otherIds.length === 0) {
      return {
        incoming: [],
        outgoing: [],
        counts: { incomingPending: 0, outgoingPending: 0 },
      };
    }

    const otherProfiles = await db
      .select({
        userId: profiles.userId,
        username: profiles.username,
        displayName: profiles.displayName,
        bio: profiles.bio,
        avatarUrl: profiles.avatarUrl,
        preferredBoothModes: profiles.preferredBoothModes,
        connectionIntent: profiles.connectionIntent,
        availabilityStatus: profiles.availabilityStatus,
        showOnlineStatus: privacyPreferences.showOnlineStatus,
        accountStatus: users.accountStatus,
        ageVerified18Plus: users.ageVerified18Plus,
      })
      .from(profiles)
      .innerJoin(users, eq(profiles.userId, users.id))
      .innerJoin(privacyPreferences, eq(profiles.userId, privacyPreferences.userId))
      .where(inArray(profiles.userId, otherIds));

    const profileMap = new Map(otherProfiles.map((p) => [p.userId, p]));
    const interestsByUser = await fetchInterestsByUserIds(otherIds);

    const incoming: ConnectionRequestView[] = [];
    const outgoing: ConnectionRequestView[] = [];

    for (const row of filteredRows) {
      const isIncoming = row.recipientId === userId;
      const otherId = isIncoming ? row.senderId : row.recipientId;
      const target = profileMap.get(otherId);
      if (!target || target.accountStatus !== 'active' || !target.ageVerified18Plus) {
        continue;
      }

      const targetInterests = interestsByUser.get(otherId) ?? [];
      const compatibility = computeCompatibility(viewer, {
        interestIds: targetInterests.map((i) => i.id),
        preferredBoothModes: target.preferredBoothModes,
        connectionIntent: target.connectionIntent,
      });
      const sharedIdSet = new Set(compatibility.sharedInterestIds);
      const sharedInterests = targetInterests.filter((i) => sharedIdSet.has(i.id));

      const view: ConnectionRequestView = {
        id: row.id,
        direction: isIncoming ? 'incoming' : 'outgoing',
        status: row.status as ConnectionRequestStatus,
        note: row.note,
        createdAt: row.createdAt.toISOString(),
        expiresAt: row.expiresAt.toISOString(),
        otherUserId: otherId,
        profile: projectPublicProfile({
          profile: {
            username: target.username,
            displayName: target.displayName,
            bio: target.bio,
            avatarUrl: target.avatarUrl,
            preferredBoothModes: target.preferredBoothModes,
            connectionIntent: target.connectionIntent,
            availabilityStatus: target.availabilityStatus,
          },
          privacy: { showOnlineStatus: target.showOnlineStatus },
          interests: targetInterests,
          viewerIsConnection: false,
        }),
        compatibility,
        sharedInterests,
      };

      if (isIncoming) {
        incoming.push(view);
      } else {
        outgoing.push(view);
      }
    }

    return {
      incoming,
      outgoing,
      counts: {
        incomingPending: incoming.length,
        outgoingPending: outgoing.length,
      },
    };
  } catch (error) {
    wrapSocialDbError('Failed to list connection requests:', error);
  }
}

export async function listConnections(
  userId: string,
  filters: {
    q?: string;
    favoriteOnly?: boolean;
    boothMode?: string;
    intent?: string;
  }
): Promise<{
  connections: EstablishedConnectionView[];
  totalCount: number;
  favoriteCount: number;
}> {
  try {
    const viewer = await getViewerProfileContext(userId);
    const blockedIds = await getBlockedUserIdSet(userId);

    const rows = await db
      .select()
      .from(connections)
      .where(or(eq(connections.userAId, userId), eq(connections.userBId, userId)))
      .orderBy(desc(connections.createdAt));

    const validRows = rows.filter((row) => {
      const otherId = row.userAId === userId ? row.userBId : row.userAId;
      return !blockedIds.has(otherId);
    });

    const otherIds = validRows.map((row) =>
      row.userAId === userId ? row.userBId : row.userAId
    );

    if (otherIds.length === 0) {
      return { connections: [], totalCount: 0, favoriteCount: 0 };
    }

    const otherProfiles = await db
      .select({
        userId: profiles.userId,
        username: profiles.username,
        displayName: profiles.displayName,
        bio: profiles.bio,
        avatarUrl: profiles.avatarUrl,
        preferredBoothModes: profiles.preferredBoothModes,
        connectionIntent: profiles.connectionIntent,
        availabilityStatus: profiles.availabilityStatus,
        showOnlineStatus: privacyPreferences.showOnlineStatus,
        allowSessionInvitesFrom: privacyPreferences.allowSessionInvitesFrom,
        accountStatus: users.accountStatus,
        ageVerified18Plus: users.ageVerified18Plus,
      })
      .from(profiles)
      .innerJoin(users, eq(profiles.userId, users.id))
      .innerJoin(privacyPreferences, eq(profiles.userId, privacyPreferences.userId))
      .where(inArray(profiles.userId, otherIds));

    const profileMap = new Map(otherProfiles.map((p) => [p.userId, p]));
    const interestsByUser = await fetchInterestsByUserIds(otherIds);

    const allViews: EstablishedConnectionView[] = [];
    for (const row of validRows) {
      const isUserA = row.userAId === userId;
      const otherId = isUserA ? row.userBId : row.userAId;
      const target = profileMap.get(otherId);
      if (!target || target.accountStatus !== 'active' || !target.ageVerified18Plus) {
        continue;
      }

      const targetInterests = interestsByUser.get(otherId) ?? [];
      const compatibility = computeCompatibility(viewer, {
        interestIds: targetInterests.map((i) => i.id),
        preferredBoothModes: target.preferredBoothModes,
        connectionIntent: target.connectionIntent,
      });
      const sharedIdSet = new Set(compatibility.sharedInterestIds);
      const sharedInterests = targetInterests.filter((i) => sharedIdSet.has(i.id));

      allViews.push({
        connectionId: row.id,
        connectedAt: row.createdAt.toISOString(),
        isFavorite: isUserA ? row.favoriteByA : row.favoriteByB,
        otherUserId: otherId,
        profile: projectPublicProfile({
          profile: {
            username: target.username,
            displayName: target.displayName,
            bio: target.bio,
            avatarUrl: target.avatarUrl,
            preferredBoothModes: target.preferredBoothModes,
            connectionIntent: target.connectionIntent,
            availabilityStatus: target.availabilityStatus,
          },
          privacy: { showOnlineStatus: target.showOnlineStatus },
          interests: targetInterests,
          viewerIsConnection: true,
        }),
        compatibility,
        sharedInterests,
        canInviteToSession: true,
      });
    }

    const totalCount = allViews.length;
    const favoriteCount = allViews.filter((c) => c.isFavorite).length;

    const q = (filters.q ?? '').trim().toLowerCase();
    const boothMode = (filters.boothMode ?? '').trim();
    const intent = (filters.intent ?? '').trim();

    const filtered = allViews.filter((item) => {
      if (filters.favoriteOnly && !item.isFavorite) return false;
      if (boothMode && !item.profile.preferredBoothModes.includes(boothMode)) return false;
      if (intent && item.profile.connectionIntent !== intent) return false;
      if (q) {
        const haystack = [
          item.profile.username,
          item.profile.displayName,
          item.profile.bio,
          ...item.profile.interests.map((i) => `${i.label} ${i.category}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    // Favorites pinned first, then most recently connected
    filtered.sort((a, b) => {
      if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
      return b.connectedAt.localeCompare(a.connectedAt);
    });

    return {
      connections: filtered,
      totalCount,
      favoriteCount,
    };
  } catch (error) {
    wrapSocialDbError('Failed to list connections:', error);
  }
}

export async function toggleConnectionFavorite(
  userId: string,
  connectionId: string,
  favorite: boolean
): Promise<{ connectionId: string; isFavorite: boolean }> {
  try {
    if (!UUID_RE.test(connectionId.trim())) {
      throw new DomainError(404, 'CONNECTION_NOT_FOUND', 'Connection not found.');
    }

    const [conn] = await db
      .select()
      .from(connections)
      .where(eq(connections.id, connectionId.trim()))
      .limit(1);

    if (!conn || (conn.userAId !== userId && conn.userBId !== userId)) {
      throw new DomainError(404, 'CONNECTION_NOT_FOUND', 'Connection not found.');
    }

    const updateFields =
      conn.userAId === userId ? { favoriteByA: favorite } : { favoriteByB: favorite };

    await db.update(connections).set(updateFields).where(eq(connections.id, conn.id));

    return { connectionId: conn.id, isFavorite: favorite };
  } catch (error) {
    wrapSocialDbError('Failed to update connection favorite state:', error);
  }
}

/**
 * Removes an established connection only. Explicitly does NOT touch blocks table
 * (removing a connection must never unblock or block either user).
 */
export async function removeConnection(
  userId: string,
  connectionId: string
): Promise<{ removed: boolean; connectionId: string }> {
  try {
    if (!UUID_RE.test(connectionId.trim())) {
      throw new DomainError(404, 'CONNECTION_NOT_FOUND', 'Connection not found.');
    }

    return await db.transaction(async (tx) => {
      const [conn] = await tx
        .select()
        .from(connections)
        .where(eq(connections.id, connectionId.trim()))
        .limit(1);

      if (!conn || (conn.userAId !== userId && conn.userBId !== userId)) {
        throw new DomainError(404, 'CONNECTION_NOT_FOUND', 'Connection not found.');
      }

      await tx.delete(connections).where(eq(connections.id, conn.id));
      return { removed: true, connectionId: conn.id };
    });
  } catch (error) {
    wrapSocialDbError('Failed to remove connection:', error);
  }
}

/**
 * Blocks a user atomically: creates the block record, removes any established connection,
 * and cancels/declines all pending connection requests in either direction.
 */
export async function blockUserAccount(
  blockerId: string,
  input: { targetUsername?: string; targetUserId?: string; reason: string | null }
): Promise<{ blocked: boolean; blockedUserId: string }> {
  try {
    const target = await resolveTargetUser(input);
    if (!target) {
      throw new DomainError(404, 'PROFILE_NOT_FOUND', 'Account not found.');
    }
    if (target.userId === blockerId) {
      throw new DomainError(400, 'SELF_ACTION', 'You cannot block your own account.');
    }

    const pair = canonicalConnectionPair(blockerId, target.userId);

    return await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pair.lockKey}))`);

      await tx
        .insert(blocks)
        .values({
          blockerId,
          blockedId: target.userId,
          reason: input.reason,
        })
        .onConflictDoNothing({
          target: [blocks.blockerId, blocks.blockedId],
        });

      // Immediately sever any established connection between the two users
      await tx
        .delete(connections)
        .where(
          and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId))
        );

      // Immediately terminate all pending requests in both directions
      await tx
        .update(connectionRequests)
        .set({
          status: 'canceled',
          respondedAt: new Date(),
        })
        .where(
          and(
            eq(connectionRequests.status, 'pending'),
            or(
              and(
                eq(connectionRequests.senderId, blockerId),
                eq(connectionRequests.recipientId, target.userId)
              ),
              and(
                eq(connectionRequests.senderId, target.userId),
                eq(connectionRequests.recipientId, blockerId)
              )
            )
          )
        );

      return { blocked: true, blockedUserId: target.userId };
    });
  } catch (error) {
    wrapSocialDbError('Failed to block account:', error);
  }
}

export async function createSafetyReport(
  reporterId: string,
  input: {
    targetUsername?: string;
    targetUserId?: string;
    category: ReportCategory;
    details: string;
    alsoBlock: boolean;
  }
): Promise<{ reportId: string; status: string; blocked: boolean; reportedUserId: string }> {
  try {
    const target = await resolveTargetUser(input);
    if (!target) {
      throw new DomainError(404, 'PROFILE_NOT_FOUND', 'Account not found.');
    }
    if (target.userId === reporterId) {
      throw new DomainError(400, 'SELF_ACTION', 'You cannot report your own account.');
    }

    const pair = canonicalConnectionPair(reporterId, target.userId);

    return await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pair.lockKey}))`);

      const [inserted] = await tx
        .insert(reports)
        .values({
          reporterId,
          reportedUserId: target.userId,
          category: input.category,
          details: input.details,
          status: 'open',
        })
        .returning({ id: reports.id, status: reports.status });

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
            respondedAt: new Date(),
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
      }

      return {
        reportId: inserted.id,
        status: inserted.status,
        blocked: input.alsoBlock,
        reportedUserId: target.userId,
      };
    });
  } catch (error) {
    wrapSocialDbError('Failed to submit safety report:', error);
  }
}
