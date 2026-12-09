import { and, desc, eq, inArray, lte, or, sql } from 'drizzle-orm';
import { db, withDbRetry } from './index.ts';
import { isTransientPgError } from '../lib/resilience.ts';
import {
  blocks,
  connections,
  privacyPreferences,
  profiles,
  sessionEvents,
  sessionInvitations,
  sessionParticipants,
  sessions,
  userInterests,
  users,
} from './schema.ts';
import { DomainError } from './repository.ts';
import { canonicalConnectionPair } from '../lib/discovery.ts';
import {
  ACTIVE_SESSION_STATES,
  INVITATION_TTL_MS,
  SESSION_MAX_DURATION_MS,
  evaluateSessionTransition,
  isTerminalSessionState,
  type ParticipantJoinStatus,
  type SessionInvitationStatus,
  type SessionStatus,
} from '../lib/session.ts';
import { projectPublicProfile, validateUsername, type PublicProfileProjection } from '../lib/validation.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface SessionParticipantView {
  userId: string;
  role: 'initiator' | 'invitee';
  joinStatus: ParticipantJoinStatus;
  mediaConsentGranted: boolean;
  cameraEnabled: boolean;
  micEnabled: boolean;
  readyForTransport: boolean;
  joinedAt: string | null;
  leftAt: string | null;
  profile: PublicProfileProjection;
}

export interface SessionEventView {
  id: string;
  eventType: string;
  fromStatus: string | null;
  toStatus: string | null;
  actorUserId: string | null;
  createdAt: string;
}

export interface SessionDetailView {
  sessionId: string;
  status: SessionStatus;
  endReason: string | null;
  initiatorId: string;
  inviteeId: string;
  invitationNote: string;
  invitationExpiresAt: string;
  sessionExpiresAt: string;
  startedAt: string | null;
  connectedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
  myRole: 'initiator' | 'invitee';
  me: SessionParticipantView;
  peer: SessionParticipantView;
  bothConsented: boolean;
  bothJoined: boolean;
  bothReadyForTransport: boolean;
  events: SessionEventView[];
}

export interface SessionInvitationSummaryView {
  invitationId: string;
  sessionId: string;
  direction: 'incoming' | 'outgoing';
  status: SessionInvitationStatus;
  sessionStatus: SessionStatus;
  note: string;
  createdAt: string;
  expiresAt: string;
  otherUserId: string;
  otherProfile: PublicProfileProjection;
}

export interface SessionHistoryItemView {
  sessionId: string;
  status: SessionStatus;
  endReason: string | null;
  createdAt: string;
  connectedAt: string | null;
  endedAt: string | null;
  otherUserId: string;
  otherProfile: PublicProfileProjection;
}

function isUniqueViolation(err: unknown): boolean {
  const pgErr = err as { code?: string; cause?: { code?: string } } | null;
  return pgErr?.code === '23505' || pgErr?.cause?.code === '23505';
}

function wrapSessionDbError(message: string, error: unknown): never {
  if (error instanceof DomainError) {
    throw error;
  }
  console.error(message, error);
  throw new DomainError(
    500,
    'DATABASE_ERROR',
    'Unable to complete your session request right now. Please try again.',
    { cause: error }
  );
}

async function resolveTargetConnectionUser(input: {
  targetUserId?: string;
  targetUsername?: string;
}) {
  if (input.targetUserId) {
    const id = input.targetUserId.trim().toLowerCase();
    if (!UUID_RE.test(id)) {
      throw new DomainError(400, 'INVALID_TARGET', 'Invalid target user ID.');
    }
    const [row] = await db
      .select({
        userId: users.id,
        ageVerified18Plus: users.ageVerified18Plus,
        ageVerificationStatus: users.ageVerificationStatus,
        onboardingCompleted: users.onboardingCompleted,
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
      throw new DomainError(404, 'PROFILE_NOT_FOUND', 'Connection not found.');
    }
    const [row] = await db
      .select({
        userId: users.id,
        ageVerified18Plus: users.ageVerified18Plus,
        ageVerificationStatus: users.ageVerificationStatus,
        onboardingCompleted: users.onboardingCompleted,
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

async function fetchPublicProfileMap(userIds: string[]) {
  const uniqueIds = Array.from(new Set(userIds));
  const map = new Map<string, PublicProfileProjection>();
  if (uniqueIds.length === 0) return map;

  const rows = await db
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
    })
    .from(profiles)
    .innerJoin(privacyPreferences, eq(profiles.userId, privacyPreferences.userId))
    .where(inArray(profiles.userId, uniqueIds));

  for (const row of rows) {
    map.set(
      row.userId,
      projectPublicProfile({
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
        interests: [],
        viewerIsConnection: true,
      })
    );
  }
  return map;
}

let lastSessionExpirationSweepMs = 0;
const SESSION_EXPIRATION_THROTTLE_MS = 10_000;

/**
 * Automatically expires timed-out pending invitations (60s TTL) and over-duration active sessions.
 * Returns IDs of expired sessions so live WebSocket rooms can be notified.
 */
export async function expireStaleSessionsAndInvitations(
  customNow?: Date,
  options?: { backgroundSweep?: boolean; throttled?: boolean }
): Promise<
  Array<{ sessionId: string; initiatorId: string; inviteeId: string; reason: string }>
> {
  const nowMs = Date.now();
  const shouldThrottle = Boolean(options?.throttled) && !customNow && !options?.backgroundSweep;
  if (shouldThrottle && nowMs - lastSessionExpirationSweepMs < SESSION_EXPIRATION_THROTTLE_MS) {
    return [];
  }
  const now = customNow ?? new Date(nowMs);
  lastSessionExpirationSweepMs = nowMs;

  try {
    return await withDbRetry(async () => {
      const expiredNotifications: Array<{
        sessionId: string;
        initiatorId: string;
        inviteeId: string;
        reason: string;
      }> = [];

      // 1. Expire unanswered pending invitations past invitation_expires_at
      const staleInvites = await db
      .select({
        id: sessions.id,
        initiatorId: sessions.initiatorId,
        inviteeId: sessions.inviteeId,
      })
      .from(sessions)
      .where(
        and(eq(sessions.status, 'invitation_pending'), lte(sessions.invitationExpiresAt, now))
      );

    for (const row of staleInvites) {
      await db.transaction(async (tx) => {
        const updated = await tx
          .update(sessions)
          .set({
            status: 'expired',
            endReason: 'invitation_expired',
            endedAt: now,
            updatedAt: now,
          })
          .where(and(eq(sessions.id, row.id), eq(sessions.status, 'invitation_pending')))
          .returning({ id: sessions.id });

        if (updated.length > 0) {
          await tx
            .update(sessionInvitations)
            .set({ status: 'expired', respondedAt: now })
            .where(
              and(
                eq(sessionInvitations.sessionId, row.id),
                eq(sessionInvitations.status, 'pending')
              )
            );
          await tx
            .update(sessionParticipants)
            .set({
              joinStatus: 'left',
              cameraEnabled: false,
              micEnabled: false,
              readyForTransport: false,
              leftAt: now,
              updatedAt: now,
            })
            .where(eq(sessionParticipants.sessionId, row.id));
          await tx.insert(sessionEvents).values({
            sessionId: row.id,
            actorUserId: null,
            eventType: 'invitation_expired',
            fromStatus: 'invitation_pending',
            toStatus: 'expired',
            metadata: {},
          });
          expiredNotifications.push({
            sessionId: row.id,
            initiatorId: row.initiatorId,
            inviteeId: row.inviteeId,
            reason: 'invitation_expired',
          });
        }
      });
    }

    // 2. Expire active sessions past session_expires_at
    const staleActive = await db
      .select({
        id: sessions.id,
        status: sessions.status,
        initiatorId: sessions.initiatorId,
        inviteeId: sessions.inviteeId,
      })
      .from(sessions)
      .where(
        and(
          inArray(sessions.status, [...ACTIVE_SESSION_STATES]),
          lte(sessions.sessionExpiresAt, now)
        )
      );

    for (const row of staleActive) {
      await db.transaction(async (tx) => {
        const updated = await tx
          .update(sessions)
          .set({
            status: 'expired',
            endReason: 'session_timeout',
            endedAt: now,
            updatedAt: now,
          })
          .where(
            and(
              eq(sessions.id, row.id),
              inArray(sessions.status, [...ACTIVE_SESSION_STATES])
            )
          )
          .returning({ id: sessions.id });

        if (updated.length > 0) {
          await tx
            .update(sessionParticipants)
            .set({
              joinStatus: 'left',
              cameraEnabled: false,
              micEnabled: false,
              readyForTransport: false,
              leftAt: now,
              updatedAt: now,
            })
            .where(eq(sessionParticipants.sessionId, row.id));
          await tx.insert(sessionEvents).values({
            sessionId: row.id,
            actorUserId: null,
            eventType: 'session_expired',
            fromStatus: row.status,
            toStatus: 'expired',
            metadata: {},
          });
          expiredNotifications.push({
            sessionId: row.id,
            initiatorId: row.initiatorId,
            inviteeId: row.inviteeId,
            reason: 'session_timeout',
          });
        }
      });
    }

      return expiredNotifications;
    });
  } catch (error) {
    if (options?.backgroundSweep && isTransientPgError(error)) {
      return [];
    }
    wrapSessionDbError('Failed to expire stale sessions:', error);
  }
}

export async function createSessionInvitation(
  senderId: string,
  input: {
    targetUsername?: string;
    targetUserId?: string;
    note: string;
    invitationTtlMs?: number;
    sessionDurationMs?: number;
  }
): Promise<{
  session: SessionDetailView;
  recipientUserId: string;
}> {
  try {
    await expireStaleSessionsAndInvitations();

    const target = await resolveTargetConnectionUser(input);
    if (
      !target ||
      !target.ageVerified18Plus ||
      target.ageVerificationStatus !== 'verified_18_plus' ||
      !target.onboardingCompleted ||
      target.accountStatus !== 'active'
    ) {
      throw new DomainError(404, 'PROFILE_NOT_FOUND', 'This member is not available for a session.');
    }

    if (target.userId === senderId) {
      throw new DomainError(400, 'SELF_ACTION', 'You cannot invite yourself to a two-person session.');
    }

    const pair = canonicalConnectionPair(senderId, target.userId);
    const pairKey = `${pair.userAId}:${pair.userBId}`;

    const createdSessionId = await db.transaction(async (tx) => {
      // Serialize concurrent invitations & block checks on this canonical pair
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pair.lockKey}))`);

      // Bidirectional block check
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
          'Sessions are blocked between these accounts.'
        );
      }

      // Phase 4 strict requirement: ONLY existing mutual connections may initiate sessions
      const [mutualConn] = await tx
        .select({ id: connections.id })
        .from(connections)
        .where(and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId)))
        .limit(1);

      if (!mutualConn) {
        throw new DomainError(
          403,
          'MUTUAL_CONNECTION_REQUIRED',
          'Only mutually accepted connections can start a real-time session.'
        );
      }

      // Prevent duplicate active session for this pair OR either user already busy in an active session
      const existingActive = await tx
        .select({ id: sessions.id, pairKey: sessions.pairKey })
        .from(sessions)
        .where(
          and(
            inArray(sessions.status, [...ACTIVE_SESSION_STATES]),
            or(
              eq(sessions.pairKey, pairKey),
              eq(sessions.initiatorId, senderId),
              eq(sessions.inviteeId, senderId),
              eq(sessions.initiatorId, target.userId),
              eq(sessions.inviteeId, target.userId)
            )
          )
        )
        .limit(1);

      if (existingActive.length > 0) {
        if (existingActive[0].pairKey === pairKey) {
          throw new DomainError(
            409,
            'DUPLICATE_ACTIVE_SESSION',
            'An active session or pending invitation already exists between you and this connection.'
          );
        }
        throw new DomainError(
          409,
          'PARTICIPANT_IN_ACTIVE_SESSION',
          'One of the participants already has an active session or pending invitation.'
        );
      }

      const now = new Date();
      const invExpiresAt = new Date(now.getTime() + (input.invitationTtlMs ?? INVITATION_TTL_MS));
      const sessExpiresAt = new Date(
        now.getTime() + (input.sessionDurationMs ?? SESSION_MAX_DURATION_MS)
      );

      const [sessionRow] = await tx
        .insert(sessions)
        .values({
          initiatorId: senderId,
          inviteeId: target.userId,
          pairKey,
          status: 'invitation_pending',
          invitationExpiresAt: invExpiresAt,
          sessionExpiresAt: sessExpiresAt,
        })
        .returning({ id: sessions.id });

      await tx.insert(sessionInvitations).values({
        sessionId: sessionRow.id,
        senderId,
        recipientId: target.userId,
        status: 'pending',
        note: input.note,
        expiresAt: invExpiresAt,
      });

      await tx.insert(sessionParticipants).values([
        {
          sessionId: sessionRow.id,
          userId: senderId,
          role: 'initiator',
          joinStatus: 'joined',
          mediaConsentGranted: false,
          cameraEnabled: false,
          micEnabled: false,
          readyForTransport: false,
          joinedAt: now,
          lastHeartbeatAt: now,
        },
        {
          sessionId: sessionRow.id,
          userId: target.userId,
          role: 'invitee',
          joinStatus: 'invited',
          mediaConsentGranted: false,
          cameraEnabled: false,
          micEnabled: false,
          readyForTransport: false,
        },
      ]);

      await tx.insert(sessionEvents).values({
        sessionId: sessionRow.id,
        actorUserId: senderId,
        eventType: 'invitation_created',
        fromStatus: null,
        toStatus: 'invitation_pending',
        metadata: { hasNote: input.note.length > 0 },
      });

      return sessionRow.id;
    });

    const detail = await getSessionDetailForUser(senderId, createdSessionId);
    return {
      session: detail,
      recipientUserId: target.userId,
    };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DomainError(
        409,
        'DUPLICATE_ACTIVE_SESSION',
        'An active session or pending invitation already exists for this pair.'
      );
    }
    wrapSessionDbError('Failed to create session invitation:', error);
  }
}

export async function respondToSessionInvitation(
  actorUserId: string,
  sessionId: string,
  action: 'accept' | 'reject' | 'cancel'
): Promise<{
  session: SessionDetailView;
  otherUserId: string;
}> {
  try {
    if (!UUID_RE.test(sessionId.trim())) {
      throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
    }

    await expireStaleSessionsAndInvitations();

    const [lookup] = await db
      .select({
        id: sessions.id,
        initiatorId: sessions.initiatorId,
        inviteeId: sessions.inviteeId,
        pairKey: sessions.pairKey,
      })
      .from(sessions)
      .where(eq(sessions.id, sessionId.trim()))
      .limit(1);

    if (!lookup) {
      throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
    }

    if (lookup.initiatorId !== actorUserId && lookup.inviteeId !== actorUserId) {
      throw new DomainError(403, 'NOT_SESSION_PARTICIPANT', 'You are not a participant in this session.');
    }

    const pair = canonicalConnectionPair(lookup.initiatorId, lookup.inviteeId);
    const otherUserId = lookup.initiatorId === actorUserId ? lookup.inviteeId : lookup.initiatorId;

    await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pair.lockKey}))`);

      const [sess] = await tx
        .select()
        .from(sessions)
        .where(eq(sessions.id, lookup.id))
        .limit(1);

      if (!sess) {
        throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
      }

      const [inv] = await tx
        .select()
        .from(sessionInvitations)
        .where(eq(sessionInvitations.sessionId, sess.id))
        .limit(1);

      if (!inv) {
        throw new DomainError(404, 'INVITATION_NOT_FOUND', 'Session invitation not found.');
      }

      const isInitiator = sess.initiatorId === actorUserId;
      const isInvitee = sess.inviteeId === actorUserId;

      if ((action === 'accept' || action === 'reject') && !isInvitee) {
        throw new DomainError(
          403,
          'FORBIDDEN_ACTION',
          'Only the invited recipient can accept or decline this session invitation.'
        );
      }
      if (action === 'cancel' && !isInitiator) {
        throw new DomainError(
          403,
          'FORBIDDEN_ACTION',
          'Only the sender can cancel a pending session invitation.'
        );
      }

      const now = new Date();
      if (sess.status === 'invitation_pending' && sess.invitationExpiresAt.getTime() <= now.getTime()) {
        await tx
          .update(sessions)
          .set({ status: 'expired', endReason: 'invitation_expired', endedAt: now, updatedAt: now })
          .where(eq(sessions.id, sess.id));
        await tx
          .update(sessionInvitations)
          .set({ status: 'expired', respondedAt: now })
          .where(eq(sessionInvitations.id, inv.id));
        await tx.insert(sessionEvents).values({
          sessionId: sess.id,
          actorUserId: null,
          eventType: 'invitation_expired',
          fromStatus: 'invitation_pending',
          toStatus: 'expired',
          metadata: {},
        });
        throw new DomainError(409, 'INVITATION_EXPIRED', 'This session invitation has expired.');
      }

      if (sess.status !== 'invitation_pending' || inv.status !== 'pending') {
        throw new DomainError(
          409,
          sess.status === 'expired' ? 'INVITATION_EXPIRED' : 'INVALID_SESSION_TRANSITION',
          `This session invitation is already ${sess.status}.`
        );
      }

      if (action === 'accept') {
        // Re-verify zero blocks and active mutual connection at acceptance time
        const [blockRow] = await tx
          .select({ id: blocks.id })
          .from(blocks)
          .where(
            or(
              and(eq(blocks.blockerId, sess.initiatorId), eq(blocks.blockedId, sess.inviteeId)),
              and(eq(blocks.blockerId, sess.inviteeId), eq(blocks.blockedId, sess.initiatorId))
            )
          )
          .limit(1);

        if (blockRow) {
          throw new DomainError(403, 'INTERACTION_BLOCKED', 'Cannot accept a session from a blocked account.');
        }

        const [mutualConn] = await tx
          .select({ id: connections.id })
          .from(connections)
          .where(and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId)))
          .limit(1);

        if (!mutualConn) {
          throw new DomainError(
            403,
            'MUTUAL_CONNECTION_REQUIRED',
            'Mutual connection is required to accept this session.'
          );
        }

        const transition = evaluateSessionTransition(
          sess.status as SessionStatus,
          'invitation_accepted'
        );
        if (!transition.allowed) {
          throw new DomainError(409, transition.code ?? 'INVALID_SESSION_TRANSITION', transition.error!);
        }

        await tx
          .update(sessions)
          .set({
            status: 'invitation_accepted',
            startedAt: now,
            updatedAt: now,
          })
          .where(eq(sessions.id, sess.id));

        await tx
          .update(sessionInvitations)
          .set({ status: 'accepted', respondedAt: now })
          .where(eq(sessionInvitations.id, inv.id));

        await tx
          .update(sessionParticipants)
          .set({
            joinStatus: 'joined',
            joinedAt: now,
            lastHeartbeatAt: now,
            updatedAt: now,
          })
          .where(
            and(
              eq(sessionParticipants.sessionId, sess.id),
              eq(sessionParticipants.userId, actorUserId)
            )
          );

        await tx.insert(sessionEvents).values({
          sessionId: sess.id,
          actorUserId,
          eventType: 'invitation_accepted',
          fromStatus: 'invitation_pending',
          toStatus: 'invitation_accepted',
          metadata: {},
        });
      } else {
        const endReason = action === 'reject' ? 'invitation_declined' : 'invitation_canceled';
        const invStatus: SessionInvitationStatus = action === 'reject' ? 'rejected' : 'canceled';

        await tx
          .update(sessions)
          .set({
            status: 'ended',
            endReason,
            endedAt: now,
            updatedAt: now,
          })
          .where(eq(sessions.id, sess.id));

        await tx
          .update(sessionInvitations)
          .set({ status: invStatus, respondedAt: now })
          .where(eq(sessionInvitations.id, inv.id));

        await tx
          .update(sessionParticipants)
          .set({
            joinStatus: 'left',
            cameraEnabled: false,
            micEnabled: false,
            readyForTransport: false,
            leftAt: now,
            updatedAt: now,
          })
          .where(eq(sessionParticipants.sessionId, sess.id));

        await tx.insert(sessionEvents).values({
          sessionId: sess.id,
          actorUserId,
          eventType: endReason,
          fromStatus: 'invitation_pending',
          toStatus: 'ended',
          metadata: {},
        });
      }
    });

    const detail = await getSessionDetailForUser(actorUserId, lookup.id);
    return { session: detail, otherUserId };
  } catch (error) {
    wrapSessionDbError('Failed to respond to session invitation:', error);
  }
}

export async function getSessionDetailForUser(
  userId: string,
  sessionId: string
): Promise<SessionDetailView> {
  try {
    if (!UUID_RE.test(sessionId.trim())) {
      throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
    }

    await expireStaleSessionsAndInvitations(undefined, { throttled: true });

    const [sess] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.id, sessionId.trim()))
      .limit(1);

    if (!sess) {
      throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
    }

    if (sess.initiatorId !== userId && sess.inviteeId !== userId) {
      throw new DomainError(403, 'NOT_SESSION_PARTICIPANT', 'You are not authorized to access this session.');
    }

    const [[inv], participantRows, eventRows, profileMap] = await Promise.all([
      db
        .select({ note: sessionInvitations.note })
        .from(sessionInvitations)
        .where(eq(sessionInvitations.sessionId, sess.id))
        .limit(1),
      db.select().from(sessionParticipants).where(eq(sessionParticipants.sessionId, sess.id)),
      db
        .select()
        .from(sessionEvents)
        .where(eq(sessionEvents.sessionId, sess.id))
        .orderBy(desc(sessionEvents.createdAt))
        .limit(20),
      fetchPublicProfileMap([sess.initiatorId, sess.inviteeId]),
    ]);

    const fallbackProfile = (uid: string): PublicProfileProjection => ({
      username: uid.slice(0, 8),
      displayName: 'Member',
      bio: '',
      avatarUrl: null,
      preferredBoothModes: [],
      connectionIntent: 'creative_hangout',
      availabilityStatus: null,
      interests: [],
    });

    const toView = (row: (typeof participantRows)[number]): SessionParticipantView => ({
      userId: row.userId,
      role: row.role as 'initiator' | 'invitee',
      joinStatus: row.joinStatus as ParticipantJoinStatus,
      mediaConsentGranted: row.mediaConsentGranted,
      cameraEnabled: row.cameraEnabled,
      micEnabled: row.micEnabled,
      readyForTransport: row.readyForTransport,
      joinedAt: row.joinedAt ? row.joinedAt.toISOString() : null,
      leftAt: row.leftAt ? row.leftAt.toISOString() : null,
      profile: profileMap.get(row.userId) ?? fallbackProfile(row.userId),
    });

    const meRow = participantRows.find((p) => p.userId === userId);
    const peerRow = participantRows.find((p) => p.userId !== userId);

    if (!meRow || !peerRow) {
      throw new DomainError(500, 'SESSION_DATA_INCONSISTENT', 'Session participant records are incomplete.');
    }

    const me = toView(meRow);
    const peer = toView(peerRow);

    return {
      sessionId: sess.id,
      status: sess.status as SessionStatus,
      endReason: sess.endReason,
      initiatorId: sess.initiatorId,
      inviteeId: sess.inviteeId,
      invitationNote: inv?.note ?? '',
      invitationExpiresAt: sess.invitationExpiresAt.toISOString(),
      sessionExpiresAt: sess.sessionExpiresAt.toISOString(),
      startedAt: sess.startedAt ? sess.startedAt.toISOString() : null,
      connectedAt: sess.connectedAt ? sess.connectedAt.toISOString() : null,
      endedAt: sess.endedAt ? sess.endedAt.toISOString() : null,
      createdAt: sess.createdAt.toISOString(),
      updatedAt: sess.updatedAt.toISOString(),
      myRole: me.role,
      me,
      peer,
      bothConsented: me.mediaConsentGranted && peer.mediaConsentGranted,
      bothJoined: me.joinStatus === 'joined' && peer.joinStatus === 'joined',
      bothReadyForTransport:
        me.mediaConsentGranted &&
        peer.mediaConsentGranted &&
        me.readyForTransport &&
        peer.readyForTransport,
      events: eventRows
        .map((e) => ({
          id: e.id,
          eventType: e.eventType,
          fromStatus: e.fromStatus,
          toStatus: e.toStatus,
          actorUserId: e.actorUserId,
          createdAt: e.createdAt.toISOString(),
        }))
        .reverse(),
    };
  } catch (error) {
    wrapSessionDbError('Failed to load session detail:', error);
  }
}

/**
 * Builds perspective-specific SessionDetailView payloads for both participants from a single DB query batch.
 */
export async function getSessionDetailsForBothParticipants(
  sessionId: string
): Promise<Map<string, SessionDetailView>> {
  const result = new Map<string, SessionDetailView>();
  if (!UUID_RE.test(sessionId.trim())) {
    return result;
  }

  const [sess] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.id, sessionId.trim()))
    .limit(1);

  if (!sess) return result;

  const firstView = await getSessionDetailForUser(sess.initiatorId, sess.id);
  result.set(sess.initiatorId, firstView);
  result.set(sess.inviteeId, {
    ...firstView,
    myRole: firstView.peer.role,
    me: firstView.peer,
    peer: firstView.me,
  });
  return result;
}

export async function listUserSessionsAndInvitations(userId: string): Promise<{
  activeSession: SessionDetailView | null;
  incomingInvitations: SessionInvitationSummaryView[];
  outgoingInvitations: SessionInvitationSummaryView[];
  recentHistory: SessionHistoryItemView[];
}> {
  try {
    await expireStaleSessionsAndInvitations();

    const userSessions = await db
      .select()
      .from(sessions)
      .where(or(eq(sessions.initiatorId, userId), eq(sessions.inviteeId, userId)))
      .orderBy(desc(sessions.createdAt))
      .limit(25);

    const activeRow = userSessions.find(
      (s) =>
        s.status === 'invitation_accepted' ||
        s.status === 'ready' ||
        s.status === 'connecting' ||
        s.status === 'connected' ||
        s.status === 'reconnecting'
    );

    const activeSession = activeRow ? await getSessionDetailForUser(userId, activeRow.id) : null;

    const pendingInvRows = await db
      .select({
        invitationId: sessionInvitations.id,
        sessionId: sessionInvitations.sessionId,
        senderId: sessionInvitations.senderId,
        recipientId: sessionInvitations.recipientId,
        status: sessionInvitations.status,
        note: sessionInvitations.note,
        createdAt: sessionInvitations.createdAt,
        expiresAt: sessionInvitations.expiresAt,
        sessionStatus: sessions.status,
      })
      .from(sessionInvitations)
      .innerJoin(sessions, eq(sessionInvitations.sessionId, sessions.id))
      .where(
        and(
          eq(sessionInvitations.status, 'pending'),
          eq(sessions.status, 'invitation_pending'),
          or(
            eq(sessionInvitations.recipientId, userId),
            eq(sessionInvitations.senderId, userId)
          )
        )
      )
      .orderBy(desc(sessionInvitations.createdAt));

    const historyRows = userSessions
      .filter((s) => isTerminalSessionState(s.status as SessionStatus))
      .slice(0, 10);

    const otherIds = new Set<string>();
    for (const inv of pendingInvRows) {
      otherIds.add(inv.senderId === userId ? inv.recipientId : inv.senderId);
    }
    for (const h of historyRows) {
      otherIds.add(h.initiatorId === userId ? h.inviteeId : h.initiatorId);
    }

    const profileMap = await fetchPublicProfileMap(Array.from(otherIds));
    const fallbackProfile = (uid: string): PublicProfileProjection => ({
      username: uid.slice(0, 8),
      displayName: 'Member',
      bio: '',
      avatarUrl: null,
      preferredBoothModes: [],
      connectionIntent: 'creative_hangout',
      availabilityStatus: null,
      interests: [],
    });

    const incomingInvitations: SessionInvitationSummaryView[] = [];
    const outgoingInvitations: SessionInvitationSummaryView[] = [];

    for (const inv of pendingInvRows) {
      const isIncoming = inv.recipientId === userId;
      const otherId = isIncoming ? inv.senderId : inv.recipientId;
      const item: SessionInvitationSummaryView = {
        invitationId: inv.invitationId,
        sessionId: inv.sessionId,
        direction: isIncoming ? 'incoming' : 'outgoing',
        status: inv.status as SessionInvitationStatus,
        sessionStatus: inv.sessionStatus as SessionStatus,
        note: inv.note,
        createdAt: inv.createdAt.toISOString(),
        expiresAt: inv.expiresAt.toISOString(),
        otherUserId: otherId,
        otherProfile: profileMap.get(otherId) ?? fallbackProfile(otherId),
      };
      if (isIncoming) {
        incomingInvitations.push(item);
      } else {
        outgoingInvitations.push(item);
      }
    }

    const recentHistory: SessionHistoryItemView[] = historyRows.map((h) => {
      const otherId = h.initiatorId === userId ? h.inviteeId : h.initiatorId;
      return {
        sessionId: h.id,
        status: h.status as SessionStatus,
        endReason: h.endReason,
        createdAt: h.createdAt.toISOString(),
        connectedAt: h.connectedAt ? h.connectedAt.toISOString() : null,
        endedAt: h.endedAt ? h.endedAt.toISOString() : null,
        otherUserId: otherId,
        otherProfile: profileMap.get(otherId) ?? fallbackProfile(otherId),
      };
    });

    return {
      activeSession,
      incomingInvitations,
      outgoingInvitations,
      recentHistory,
    };
  } catch (error) {
    wrapSessionDbError('Failed to list user sessions:', error);
  }
}

export async function joinSessionAsParticipant(
  userId: string,
  sessionId: string
): Promise<SessionDetailView> {
  try {
    if (!UUID_RE.test(sessionId.trim())) {
      throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
    }

    await expireStaleSessionsAndInvitations(undefined, { throttled: true });

    const [lookup] = await db
      .select({
        id: sessions.id,
        initiatorId: sessions.initiatorId,
        inviteeId: sessions.inviteeId,
      })
      .from(sessions)
      .where(eq(sessions.id, sessionId.trim()))
      .limit(1);

    if (!lookup) {
      throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
    }

    if (lookup.initiatorId !== userId && lookup.inviteeId !== userId) {
      throw new DomainError(403, 'NOT_SESSION_PARTICIPANT', 'You are not a participant in this session.');
    }

    const pair = canonicalConnectionPair(lookup.initiatorId, lookup.inviteeId);

    await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pair.lockKey}))`);

      const [sess] = await tx
        .select()
        .from(sessions)
        .where(eq(sessions.id, lookup.id))
        .limit(1);

      if (!sess) {
        throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
      }

      const currentStatus = sess.status as SessionStatus;
      if (isTerminalSessionState(currentStatus)) {
        throw new DomainError(
          409,
          'SESSION_TERMINAL',
          `Cannot join a session that has already ${currentStatus}.`
        );
      }

      if (currentStatus === 'invitation_pending' && sess.inviteeId === userId) {
        throw new DomainError(
          409,
          'INVITATION_NOT_ACCEPTED',
          'Accept the session invitation before joining the room.'
        );
      }

      // Re-verify active adult standing for both participants
      const participantUsers = await tx
        .select({
          id: users.id,
          accountStatus: users.accountStatus,
          ageVerified18Plus: users.ageVerified18Plus,
          onboardingCompleted: users.onboardingCompleted,
        })
        .from(users)
        .where(inArray(users.id, [sess.initiatorId, sess.inviteeId]));

      if (
        participantUsers.length !== 2 ||
        participantUsers.some(
          (u) => u.accountStatus !== 'active' || !u.ageVerified18Plus || !u.onboardingCompleted
        )
      ) {
        throw new DomainError(
          403,
          'ACCOUNT_RESTRICTED',
          'This session cannot proceed because a participant account is restricted or ineligible.'
        );
      }

      // Re-verify zero blocks & mutual connection
      const [blockRow] = await tx
        .select({ id: blocks.id })
        .from(blocks)
        .where(
          or(
            and(eq(blocks.blockerId, sess.initiatorId), eq(blocks.blockedId, sess.inviteeId)),
            and(eq(blocks.blockerId, sess.inviteeId), eq(blocks.blockedId, sess.initiatorId))
          )
        )
        .limit(1);

      if (blockRow) {
        throw new DomainError(403, 'INTERACTION_BLOCKED', 'This session is blocked.');
      }

      const now = new Date();
      await tx
        .update(sessionParticipants)
        .set({
          joinStatus: 'joined',
          joinedAt: sql`COALESCE(${sessionParticipants.joinedAt}, ${now})`,
          lastHeartbeatAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(sessionParticipants.sessionId, sess.id),
            eq(sessionParticipants.userId, userId)
          )
        );

      const parts = await tx
        .select()
        .from(sessionParticipants)
        .where(eq(sessionParticipants.sessionId, sess.id));

      const bothJoined = parts.length === 2 && parts.every((p) => p.joinStatus === 'joined');

      if (currentStatus === 'invitation_accepted' && bothJoined) {
        await tx
          .update(sessions)
          .set({ status: 'ready', updatedAt: now })
          .where(eq(sessions.id, sess.id));
        await tx.insert(sessionEvents).values({
          sessionId: sess.id,
          actorUserId: userId,
          eventType: 'participants_ready',
          fromStatus: 'invitation_accepted',
          toStatus: 'ready',
          metadata: {},
        });
      } else if (currentStatus === 'reconnecting' && bothJoined) {
        await tx
          .update(sessions)
          .set({ status: 'connecting', updatedAt: now })
          .where(eq(sessions.id, sess.id));
        await tx.insert(sessionEvents).values({
          sessionId: sess.id,
          actorUserId: userId,
          eventType: 'participant_rejoined',
          fromStatus: 'reconnecting',
          toStatus: 'connecting',
          metadata: {},
        });
      }
    });

    return getSessionDetailForUser(userId, lookup.id);
  } catch (error) {
    wrapSessionDbError('Failed to join session:', error);
  }
}

export async function updateParticipantMediaAndConsent(
  userId: string,
  sessionId: string,
  patch: {
    mediaConsentGranted?: boolean;
    cameraEnabled?: boolean;
    micEnabled?: boolean;
    readyForTransport?: boolean;
  }
): Promise<SessionDetailView> {
  try {
    if (!UUID_RE.test(sessionId.trim())) {
      throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
    }

    await expireStaleSessionsAndInvitations(undefined, { throttled: true });

    const [lookup] = await db
      .select({
        id: sessions.id,
        initiatorId: sessions.initiatorId,
        inviteeId: sessions.inviteeId,
      })
      .from(sessions)
      .where(eq(sessions.id, sessionId.trim()))
      .limit(1);

    if (!lookup) {
      throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
    }
    if (lookup.initiatorId !== userId && lookup.inviteeId !== userId) {
      throw new DomainError(403, 'NOT_SESSION_PARTICIPANT', 'You are not a participant in this session.');
    }

    const pair = canonicalConnectionPair(lookup.initiatorId, lookup.inviteeId);

    await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pair.lockKey}))`);

      const [sess] = await tx
        .select()
        .from(sessions)
        .where(eq(sessions.id, lookup.id))
        .limit(1);

      if (!sess) {
        throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
      }

      const currentStatus = sess.status as SessionStatus;
      if (isTerminalSessionState(currentStatus)) {
        throw new DomainError(409, 'SESSION_TERMINAL', 'Cannot update media state on an ended session.');
      }
      if (currentStatus === 'invitation_pending') {
        throw new DomainError(
          409,
          'INVITATION_NOT_ACCEPTED',
          'Both participants must accept the session before granting media consent.'
        );
      }

      const [mePart] = await tx
        .select()
        .from(sessionParticipants)
        .where(
          and(
            eq(sessionParticipants.sessionId, sess.id),
            eq(sessionParticipants.userId, userId)
          )
        )
        .limit(1);

      if (!mePart) {
        throw new DomainError(403, 'NOT_SESSION_PARTICIPANT', 'Participant record not found.');
      }

      const nextConsent =
        patch.mediaConsentGranted !== undefined
          ? patch.mediaConsentGranted
          : mePart.mediaConsentGranted;
      const nextCamera =
        patch.cameraEnabled !== undefined ? patch.cameraEnabled : mePart.cameraEnabled;
      const nextMic = patch.micEnabled !== undefined ? patch.micEnabled : mePart.micEnabled;
      const nextReady =
        patch.readyForTransport !== undefined
          ? patch.readyForTransport
          : nextConsent
            ? mePart.readyForTransport
            : false;

      if (!nextConsent && (nextCamera || nextMic || nextReady)) {
        throw new DomainError(
          400,
          'MEDIA_CONSENT_REQUIRED',
          'Explicit session media consent is required before enabling camera, microphone, or peer transport.'
        );
      }

      const now = new Date();
      await tx
        .update(sessionParticipants)
        .set({
          mediaConsentGranted: nextConsent,
          cameraEnabled: nextConsent ? nextCamera : false,
          micEnabled: nextConsent ? nextMic : false,
          readyForTransport: nextConsent ? nextReady : false,
          lastHeartbeatAt: now,
          updatedAt: now,
        })
        .where(
          and(
            eq(sessionParticipants.sessionId, sess.id),
            eq(sessionParticipants.userId, userId)
          )
        );

      const parts = await tx
        .select()
        .from(sessionParticipants)
        .where(eq(sessionParticipants.sessionId, sess.id));

      const bothReady =
        parts.length === 2 &&
        parts.every((p) => p.mediaConsentGranted && p.readyForTransport);

      if (bothReady && (currentStatus === 'invitation_accepted' || currentStatus === 'ready')) {
        await tx
          .update(sessions)
          .set({ status: 'connecting', updatedAt: now })
          .where(eq(sessions.id, sess.id));
        await tx.insert(sessionEvents).values({
          sessionId: sess.id,
          actorUserId: userId,
          eventType: 'transport_connecting',
          fromStatus: currentStatus,
          toStatus: 'connecting',
          metadata: {},
        });
      } else if (
        currentStatus === 'invitation_accepted' &&
        parts.length === 2 &&
        parts.every((p) => p.joinStatus === 'joined')
      ) {
        await tx
          .update(sessions)
          .set({ status: 'ready', updatedAt: now })
          .where(eq(sessions.id, sess.id));
      }
    });

    return getSessionDetailForUser(userId, lookup.id);
  } catch (error) {
    wrapSessionDbError('Failed to update participant media state:', error);
  }
}

export async function recordSessionTransportTransition(params: {
  sessionId: string;
  actorUserId: string | null;
  targetStatus: SessionStatus;
  eventType: string;
  endReason?: string;
  markActorReconnecting?: boolean;
}): Promise<SessionDetailView | null> {
  try {
    const [lookup] = await db
      .select({
        id: sessions.id,
        initiatorId: sessions.initiatorId,
        inviteeId: sessions.inviteeId,
      })
      .from(sessions)
      .where(eq(sessions.id, params.sessionId))
      .limit(1);

    if (!lookup) return null;

    const pair = canonicalConnectionPair(lookup.initiatorId, lookup.inviteeId);

    const changed = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pair.lockKey}))`);

      const [sess] = await tx
        .select()
        .from(sessions)
        .where(eq(sessions.id, lookup.id))
        .limit(1);
      if (!sess) return false;

      const currentStatus = sess.status as SessionStatus;
      const transition = evaluateSessionTransition(currentStatus, params.targetStatus);
      if (!transition.allowed) {
        return false;
      }

      const now = new Date();
      const updateSet: Partial<typeof sessions.$inferInsert> = {
        status: params.targetStatus,
        updatedAt: now,
      };
      if (params.targetStatus === 'connected' && !sess.connectedAt) {
        updateSet.connectedAt = now;
      }
      if (isTerminalSessionState(params.targetStatus)) {
        updateSet.endedAt = now;
        updateSet.endReason = params.endReason ?? 'session_ended';
      }

      await tx.update(sessions).set(updateSet).where(eq(sessions.id, sess.id));

      if (params.markActorReconnecting && params.actorUserId) {
        await tx
          .update(sessionParticipants)
          .set({ joinStatus: 'reconnecting', updatedAt: now })
          .where(
            and(
              eq(sessionParticipants.sessionId, sess.id),
              eq(sessionParticipants.userId, params.actorUserId)
            )
          );
      }

      if (isTerminalSessionState(params.targetStatus)) {
        await tx
          .update(sessionParticipants)
          .set({
            joinStatus: 'left',
            cameraEnabled: false,
            micEnabled: false,
            readyForTransport: false,
            leftAt: now,
            updatedAt: now,
          })
          .where(eq(sessionParticipants.sessionId, sess.id));
      }

      if (currentStatus !== params.targetStatus) {
        await tx.insert(sessionEvents).values({
          sessionId: sess.id,
          actorUserId: params.actorUserId,
          eventType: params.eventType,
          fromStatus: currentStatus,
          toStatus: params.targetStatus,
          metadata: params.endReason ? { endReason: params.endReason } : {},
        });
      }

      return true;
    });

    if (!changed) return null;
    const viewUser = params.actorUserId ?? lookup.initiatorId;
    return getSessionDetailForUser(viewUser, lookup.id);
  } catch (error) {
    wrapSessionDbError('Failed to transition session transport state:', error);
  }
}

export async function terminateSessionForParticipant(
  actorUserId: string,
  sessionId: string,
  reason = 'participant_left'
): Promise<{
  sessionId: string;
  status: SessionStatus;
  endReason: string;
  participantIds: [string, string];
}> {
  try {
    if (!UUID_RE.test(sessionId.trim())) {
      throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
    }

    const [lookup] = await db
      .select({
        id: sessions.id,
        initiatorId: sessions.initiatorId,
        inviteeId: sessions.inviteeId,
      })
      .from(sessions)
      .where(eq(sessions.id, sessionId.trim()))
      .limit(1);

    if (!lookup) {
      throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
    }

    if (lookup.initiatorId !== actorUserId && lookup.inviteeId !== actorUserId) {
      throw new DomainError(
        403,
        'NOT_SESSION_PARTICIPANT',
        'You are not authorized to terminate this session.'
      );
    }

    const pair = canonicalConnectionPair(lookup.initiatorId, lookup.inviteeId);

    const result = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pair.lockKey}))`);

      const [sess] = await tx
        .select()
        .from(sessions)
        .where(eq(sessions.id, lookup.id))
        .limit(1);

      if (!sess) {
        throw new DomainError(404, 'SESSION_NOT_FOUND', 'Session not found.');
      }

      const currentStatus = sess.status as SessionStatus;
      if (isTerminalSessionState(currentStatus)) {
        return {
          sessionId: sess.id,
          status: currentStatus,
          endReason: sess.endReason ?? reason,
          participantIds: [sess.initiatorId, sess.inviteeId] as [string, string],
        };
      }

      const now = new Date();
      await tx
        .update(sessions)
        .set({
          status: 'ended',
          endReason: reason,
          endedAt: now,
          updatedAt: now,
        })
        .where(eq(sessions.id, sess.id));

      await tx
        .update(sessionInvitations)
        .set({
          status: sess.initiatorId === actorUserId ? 'canceled' : 'rejected',
          respondedAt: now,
        })
        .where(
          and(
            eq(sessionInvitations.sessionId, sess.id),
            eq(sessionInvitations.status, 'pending')
          )
        );

      await tx
        .update(sessionParticipants)
        .set({
          joinStatus: 'left',
          cameraEnabled: false,
          micEnabled: false,
          readyForTransport: false,
          leftAt: now,
          updatedAt: now,
        })
        .where(eq(sessionParticipants.sessionId, sess.id));

      await tx.insert(sessionEvents).values({
        sessionId: sess.id,
        actorUserId,
        eventType: 'session_terminated',
        fromStatus: currentStatus,
        toStatus: 'ended',
        metadata: { reason },
      });

      return {
        sessionId: sess.id,
        status: 'ended' as SessionStatus,
        endReason: reason,
        participantIds: [sess.initiatorId, sess.inviteeId] as [string, string],
      };
    });

    return result;
  } catch (error) {
    wrapSessionDbError('Failed to terminate session:', error);
  }
}

/**
 * Immediately terminates any active session or pending invitation between two users.
 * Invoked atomically when one user blocks another (or submits a report with alsoBlock).
 */
export async function terminateActiveSessionsBetweenUsers(
  userAId: string,
  userBId: string,
  actorUserId: string,
  reason = 'blocked'
): Promise<Array<{ sessionId: string; participantIds: [string, string] }>> {
  try {
    const pair = canonicalConnectionPair(userAId, userBId);
    const pairKey = `${pair.userAId}:${pair.userBId}`;

    return await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pair.lockKey}))`);

      const activeRows = await tx
        .select({
          id: sessions.id,
          status: sessions.status,
          initiatorId: sessions.initiatorId,
          inviteeId: sessions.inviteeId,
        })
        .from(sessions)
        .where(
          and(
            eq(sessions.pairKey, pairKey),
            inArray(sessions.status, [...ACTIVE_SESSION_STATES])
          )
        );

      if (activeRows.length === 0) return [];

      const now = new Date();
      const terminated: Array<{ sessionId: string; participantIds: [string, string] }> = [];

      for (const row of activeRows) {
        await tx
          .update(sessions)
          .set({
            status: 'ended',
            endReason: reason,
            endedAt: now,
            updatedAt: now,
          })
          .where(eq(sessions.id, row.id));

        await tx
          .update(sessionInvitations)
          .set({ status: 'canceled', respondedAt: now })
          .where(
            and(
              eq(sessionInvitations.sessionId, row.id),
              eq(sessionInvitations.status, 'pending')
            )
          );

        await tx
          .update(sessionParticipants)
          .set({
            joinStatus: 'left',
            cameraEnabled: false,
            micEnabled: false,
            readyForTransport: false,
            leftAt: now,
            updatedAt: now,
          })
          .where(eq(sessionParticipants.sessionId, row.id));

        await tx.insert(sessionEvents).values({
          sessionId: row.id,
          actorUserId,
          eventType: 'session_terminated_by_block',
          fromStatus: row.status,
          toStatus: 'ended',
          metadata: { reason },
        });

        terminated.push({
          sessionId: row.id,
          participantIds: [row.initiatorId, row.inviteeId],
        });
      }

      return terminated;
    });
  } catch (error) {
    wrapSessionDbError('Failed to terminate sessions between blocked users:', error);
  }
}

/**
 * Verifies whether a user can currently send/receive WebRTC signaling for a session.
 * Enforces: active participant membership, non-terminal negotiable state, mutual consent, and zero blocks.
 */
export async function verifySignalingAuthorization(
  senderUserId: string,
  sessionId: string
): Promise<
  | {
      allowed: true;
      sessionStatus: SessionStatus;
      peerUserId: string;
      bothConsented: boolean;
    }
  | {
      allowed: false;
      code: string;
      error: string;
    }
> {
  try {
    const [sess] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.id, sessionId))
      .limit(1);

    if (!sess) {
      return { allowed: false, code: 'SESSION_NOT_FOUND', error: 'Session not found.' };
    }

    if (sess.initiatorId !== senderUserId && sess.inviteeId !== senderUserId) {
      return {
        allowed: false,
        code: 'NOT_SESSION_PARTICIPANT',
        error: 'Not a participant in this session.',
      };
    }

    const peerUserId = sess.initiatorId === senderUserId ? sess.inviteeId : sess.initiatorId;
    const status = sess.status as SessionStatus;

    if (isTerminalSessionState(status)) {
      return {
        allowed: false,
        code: 'SESSION_TERMINAL',
        error: `Session has already ${status}.`,
      };
    }

    const now = new Date();
    if (
      (status === 'invitation_pending' && sess.invitationExpiresAt <= now) ||
      sess.sessionExpiresAt <= now
    ) {
      await expireStaleSessionsAndInvitations(now);
      return {
        allowed: false,
        code: 'SESSION_TERMINAL',
        error: 'Session has expired.',
      };
    }

    const participantUsers = await db
      .select({
        id: users.id,
        accountStatus: users.accountStatus,
        ageVerified18Plus: users.ageVerified18Plus,
      })
      .from(users)
      .where(inArray(users.id, [senderUserId, peerUserId]));

    if (
      participantUsers.length !== 2 ||
      participantUsers.some((u) => u.accountStatus !== 'active' || !u.ageVerified18Plus)
    ) {
      return {
        allowed: false,
        code: 'ACCOUNT_RESTRICTED',
        error: 'Signaling is blocked because a participant account is restricted or ineligible.',
      };
    }

    const [blockRow] = await db
      .select({ id: blocks.id })
      .from(blocks)
      .where(
        or(
          and(eq(blocks.blockerId, senderUserId), eq(blocks.blockedId, peerUserId)),
          and(eq(blocks.blockerId, peerUserId), eq(blocks.blockedId, senderUserId))
        )
      )
      .limit(1);

    if (blockRow) {
      return {
        allowed: false,
        code: 'INTERACTION_BLOCKED',
        error: 'Signaling blocked between accounts.',
      };
    }

    const parts = await db
      .select({
        userId: sessionParticipants.userId,
        mediaConsentGranted: sessionParticipants.mediaConsentGranted,
      })
      .from(sessionParticipants)
      .where(eq(sessionParticipants.sessionId, sess.id));

    const bothConsented = parts.length === 2 && parts.every((p) => p.mediaConsentGranted);

    return {
      allowed: true,
      sessionStatus: status,
      peerUserId,
      bothConsented,
    };
  } catch (error) {
    wrapSessionDbError('Failed to verify signaling authorization:', error);
  }
}

export async function getActiveSessionIdsForUser(userId: string): Promise<
  Array<{ sessionId: string; participantIds: [string, string] }>
> {
  try {
    const rows = await db
      .select({
        id: sessions.id,
        initiatorId: sessions.initiatorId,
        inviteeId: sessions.inviteeId,
      })
      .from(sessions)
      .where(
        and(
          inArray(sessions.status, [...ACTIVE_SESSION_STATES]),
          or(eq(sessions.initiatorId, userId), eq(sessions.inviteeId, userId))
        )
      );
    return rows.map((r) => ({
      sessionId: r.id,
      participantIds: [r.initiatorId, r.inviteeId],
    }));
  } catch (error) {
    wrapSessionDbError('Failed to query active sessions for user:', error);
  }
}

/**
 * Terminates all active sessions & pending invitations for a user who was just
 * restricted, suspended, or disabled by moderation enforcement.
 */
export async function terminateAllActiveSessionsForUser(
  targetUserId: string,
  actorUserId: string,
  reason = 'account_restricted'
): Promise<Array<{ sessionId: string; participantIds: [string, string] }>> {
  try {
    const active = await getActiveSessionIdsForUser(targetUserId);
    const terminated: Array<{ sessionId: string; participantIds: [string, string] }> = [];
    for (const item of active) {
      const otherId =
        item.participantIds[0] === targetUserId ? item.participantIds[1] : item.participantIds[0];
      const closed = await terminateActiveSessionsBetweenUsers(
        targetUserId,
        otherId,
        actorUserId,
        reason
      );
      terminated.push(...closed);
    }
    return terminated;
  } catch (error) {
    wrapSessionDbError('Failed to terminate all active sessions for restricted user:', error);
  }
}

export interface RandomMatchParticipantContext {
  blockedUserIds: string[];
  interestIds: string[];
  activeSessionId: string | null;
}

/**
 * Loads a user's bidirectional block list, interest IDs, and any currently active session
 * so the server-authoritative RandomMatchQueue never pairs blocked or busy users.
 */
export async function getRandomMatchParticipantContext(
  userId: string
): Promise<RandomMatchParticipantContext> {
  try {
    await expireStaleSessionsAndInvitations();

    const [blockRows, interestRows, activeRows] = await Promise.all([
      db
        .select({
          blockerId: blocks.blockerId,
          blockedId: blocks.blockedId,
        })
        .from(blocks)
        .where(or(eq(blocks.blockerId, userId), eq(blocks.blockedId, userId))),
      db
        .select({ interestId: userInterests.interestId })
        .from(userInterests)
        .where(eq(userInterests.userId, userId)),
      db
        .select({ id: sessions.id })
        .from(sessions)
        .where(
          and(
            inArray(sessions.status, [...ACTIVE_SESSION_STATES]),
            or(eq(sessions.initiatorId, userId), eq(sessions.inviteeId, userId))
          )
        )
        .limit(1),
    ]);

    const blockedSet = new Set<string>();
    for (const row of blockRows) {
      if (row.blockerId !== userId) blockedSet.add(row.blockerId);
      if (row.blockedId !== userId) blockedSet.add(row.blockedId);
    }

    return {
      blockedUserIds: Array.from(blockedSet),
      interestIds: interestRows.map((row) => row.interestId),
      activeSessionId: activeRows[0]?.id ?? null,
    };
  } catch (error) {
    wrapSessionDbError('Failed to load random match participant context:', error);
  }
}

/**
 * Atomically creates an instant live session for two matched users from the Random Match queue.
 * Enforces active verified accounts, zero bidirectional blocks, and no concurrent active sessions.
 * Pre-marks both participants as joined and ready so live chat and voice/video start immediately
 * (cameras & microphones still remain off until explicitly enabled by each user).
 */
export async function createInstantRandomMatchSession(
  initiatorId: string,
  inviteeId: string
): Promise<{
  sessionId: string;
  initiatorSession: SessionDetailView;
  inviteeSession: SessionDetailView;
}> {
  try {
    if (initiatorId === inviteeId) {
      throw new DomainError(400, 'SELF_MATCH_INVALID', 'Cannot match a user with themselves.');
    }

    await expireStaleSessionsAndInvitations();

    const pair = canonicalConnectionPair(initiatorId, inviteeId);
    const pairKey = `${pair.userAId}:${pair.userBId}`;

    const createdSessionId = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${pair.lockKey}))`);

      // Verify both accounts remain active, verified, and onboarded
      const userRows = await tx
        .select({
          id: users.id,
          accountStatus: users.accountStatus,
          ageVerified18Plus: users.ageVerified18Plus,
          onboardingCompleted: users.onboardingCompleted,
        })
        .from(users)
        .where(inArray(users.id, [initiatorId, inviteeId]));

      if (
        userRows.length !== 2 ||
        userRows.some(
          (u) => u.accountStatus !== 'active' || !u.ageVerified18Plus || !u.onboardingCompleted
        )
      ) {
        throw new DomainError(
          403,
          'ACCOUNT_INELIGIBLE',
          'One of the matched accounts is not eligible for live sessions.'
        );
      }

      // Enforce zero bidirectional blocks
      const [blockRow] = await tx
        .select({ id: blocks.id })
        .from(blocks)
        .where(
          or(
            and(eq(blocks.blockerId, initiatorId), eq(blocks.blockedId, inviteeId)),
            and(eq(blocks.blockerId, inviteeId), eq(blocks.blockedId, initiatorId))
          )
        )
        .limit(1);

      if (blockRow) {
        throw new DomainError(403, 'INTERACTION_BLOCKED', 'Matched users have an active block.');
      }

      // Ensure neither user already has an active session
      const existingActive = await tx
        .select({ id: sessions.id })
        .from(sessions)
        .where(
          and(
            inArray(sessions.status, [...ACTIVE_SESSION_STATES]),
            or(
              eq(sessions.pairKey, pairKey),
              eq(sessions.initiatorId, initiatorId),
              eq(sessions.inviteeId, initiatorId),
              eq(sessions.initiatorId, inviteeId),
              eq(sessions.inviteeId, inviteeId)
            )
          )
        )
        .limit(1);

      if (existingActive.length > 0) {
        throw new DomainError(
          409,
          'PARTICIPANT_IN_ACTIVE_SESSION',
          'One of the matched participants already has an active session.'
        );
      }

      const now = new Date();
      const sessExpiresAt = new Date(now.getTime() + SESSION_MAX_DURATION_MS);

      const [sessionRow] = await tx
        .insert(sessions)
        .values({
          initiatorId,
          inviteeId,
          pairKey,
          status: 'connecting',
          startedAt: now,
          invitationExpiresAt: now,
          sessionExpiresAt: sessExpiresAt,
        })
        .returning({ id: sessions.id });

      await tx.insert(sessionInvitations).values({
        sessionId: sessionRow.id,
        senderId: initiatorId,
        recipientId: inviteeId,
        status: 'accepted',
        note: 'Random Match',
        expiresAt: now,
        respondedAt: now,
      });

      await tx.insert(sessionParticipants).values([
        {
          sessionId: sessionRow.id,
          userId: initiatorId,
          role: 'initiator',
          joinStatus: 'joined',
          mediaConsentGranted: true,
          cameraEnabled: false,
          micEnabled: false,
          readyForTransport: true,
          joinedAt: now,
          lastHeartbeatAt: now,
        },
        {
          sessionId: sessionRow.id,
          userId: inviteeId,
          role: 'invitee',
          joinStatus: 'joined',
          mediaConsentGranted: true,
          cameraEnabled: false,
          micEnabled: false,
          readyForTransport: true,
          joinedAt: now,
          lastHeartbeatAt: now,
        },
      ]);

      await tx.insert(sessionEvents).values({
        sessionId: sessionRow.id,
        actorUserId: initiatorId,
        eventType: 'random_match_created',
        fromStatus: null,
        toStatus: 'connecting',
        metadata: { source: 'random_match' },
      });

      return sessionRow.id;
    });

    const [initiatorSession, inviteeSession] = await Promise.all([
      getSessionDetailForUser(initiatorId, createdSessionId),
      getSessionDetailForUser(inviteeId, createdSessionId),
    ]);

    return {
      sessionId: createdSessionId,
      initiatorSession,
      inviteeSession,
    };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DomainError(
        409,
        'DUPLICATE_ACTIVE_SESSION',
        'An active session already exists for this pair.'
      );
    }
    wrapSessionDbError('Failed to create instant random match session:', error);
  }
}
