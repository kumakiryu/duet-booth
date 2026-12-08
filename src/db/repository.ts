import { and, asc, eq, inArray, ne, or, sql } from 'drizzle-orm';
import { db, withDbRetry } from './index.ts';
import {
  blocks,
  interests,
  privacyPreferences,
  profiles,
  safetyAuditEvents,
  userInterests,
  users,
} from './schema.ts';
import { parseBootstrapAdminEmails } from '../lib/safety.ts';
import {
  DEFAULT_PROFILE_VISIBILITY,
  resolveDefaultProfileVisibility,
  withOnboardingPrivacyDefaults,
  type AvailabilityStatus,
  type BoothModeId,
  type ConnectionIntent,
  type PrivacyPatchInput,
  projectPublicProfile,
  type PublicProfileProjection,
} from '../lib/validation.ts';

export class DomainError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, code: string, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'DomainError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface AccountBundle {
  account: {
    id: string;
    email: string;
    ageVerified18Plus: boolean;
    ageVerificationStatus: 'unverified' | 'verified_18_plus' | 'underage_blocked';
    onboardingCompleted: boolean;
    accountStatus: 'active' | 'restricted' | 'suspended' | 'disabled' | 'deleted';
    restrictionReason: string | null;
    restrictionExpiresAt: string | null;
    warningCount: number;
    role: 'member' | 'moderator' | 'admin';
    createdAt: string;
  };
  profile: {
    username: string;
    displayName: string;
    bio: string;
    avatarUrl: string | null;
    preferredBoothModes: string[];
    connectionIntent: string;
    availabilityStatus: string;
    updatedAt: string;
  } | null;
  interests: Array<{
    id: string;
    slug: string;
    label: string;
    category: string;
    iconName: string;
  }>;
  privacy: {
    profileVisibility: string;
    showOnlineStatus: string;
    allowSessionInvitesFrom: string;
    defaultCameraResolution: string;
    defaultMicMuted: boolean;
    requireSaveApproval: boolean;
    photoRetentionDays: number | null;
    showReadReceipts: boolean;
    showTypingIndicators: boolean;
    allowMessageRequests: string;
    messageNotificationsEnabled: boolean;
    hideMessagePreviews: boolean;
    showActivityInFeed: boolean;
    activityNotificationsEnabled: boolean;
    updatedAt: string;
  };
  blockedCount: number;
}

function isUniqueViolation(err: unknown): boolean {
  const pgErr = err as { code?: string; cause?: { code?: string } } | null;
  return pgErr?.code === '23505' || pgErr?.cause?.code === '23505';
}

function wrapDbError(message: string, error: unknown): never {
  if (error instanceof DomainError) {
    throw error;
  }
  console.error(message, error);
  throw new DomainError(500, 'DATABASE_ERROR', 'Unable to complete your request right now. Please try again.', {
    cause: error,
  });
}

const LAST_ACTIVE_THROTTLE_MS = 5 * 60 * 1000; // 5 minutes
const lastActiveTouchByUserId = new Map<string, number>();

function touchLastActiveInBackground(userId: string, now: Date) {
  const nowMs = now.getTime();
  const prevMs = lastActiveTouchByUserId.get(userId) ?? 0;
  if (nowMs - prevMs < LAST_ACTIVE_THROTTLE_MS) {
    return;
  }
  if (lastActiveTouchByUserId.size > 2000) {
    lastActiveTouchByUserId.clear();
  }
  lastActiveTouchByUserId.set(userId, nowMs);
  void db
    .update(users)
    .set({ lastActiveAt: now })
    .where(eq(users.id, userId))
    .catch(() => {
      // Non-critical telemetry touch
    });
}

export async function upsertUserFromAuth(
  authUid: string,
  email: string,
  options?: { emailVerified?: boolean }
) {
  try {
    return await withDbRetry(async () => {
      const normalizedEmail = email.trim().toLowerCase();
      const bootstrapAdmins = parseBootstrapAdminEmails(process.env.ADMIN_BOOTSTRAP_EMAILS);
      const emailVerified = options?.emailVerified === true;
      const shouldBootstrapAdmin = emailVerified && bootstrapAdmins.has(normalizedEmail);

      const now = new Date();
      const [existing] = await db
        .select()
        .from(users)
        .where(eq(users.authUid, authUid))
        .limit(1);

      let user = existing;
      let bootstrappedReason: 'initial_insert' | 'promoted_from_member' | null = null;
      let relinkedFromUid: string | null = null;

      if (!existing && emailVerified && normalizedEmail) {
        const emailMatches = await db
          .select()
          .from(users)
          .where(
            and(
              sql`lower(${users.email}) = ${normalizedEmail}`,
              ne(users.accountStatus, 'deleted')
            )
          )
          .limit(2);

        // Only re-link when a unique non-deleted account matches the verified email
        if (emailMatches.length === 1) {
          const matched = emailMatches[0];
          const relinked = await db
            .update(users)
            .set({
              authUid,
              email: normalizedEmail,
              lastActiveAt: now,
              updatedAt: now,
            })
            .where(eq(users.id, matched.id))
            .returning();
          if (relinked[0]) {
            user = relinked[0];
            relinkedFromUid = matched.authUid;
          }
        }
      }

      if (!user) {
        const inserted = await db
          .insert(users)
          .values({
            authUid,
            email: normalizedEmail,
            role: shouldBootstrapAdmin ? 'admin' : 'member',
            lastActiveAt: now,
          })
          .onConflictDoUpdate({
            target: users.authUid,
            set: {
              email: normalizedEmail,
              lastActiveAt: now,
              updatedAt: now,
            },
          })
          .returning();
        user = inserted[0];
        if (shouldBootstrapAdmin && user.role === 'admin') {
          bootstrappedReason = 'initial_insert';
        }
      } else if (relinkedFromUid) {
        await db
          .insert(safetyAuditEvents)
          .values({
            eventType: 'auth_identity_relinked',
            actorUserId: user.id,
            targetUserId: user.id,
            outcome: 'completed',
            metadata: {
              reason: 'verified_email_identity_migration',
              emailVerified: true,
            },
          })
          .catch((auditErr) => {
            console.error('Failed to record auth identity relink audit event:', auditErr);
          });
      } else if (existing && existing.email !== normalizedEmail) {
      const updated = await db
        .update(users)
        .set({
          email: normalizedEmail,
          lastActiveAt: now,
          updatedAt: now,
        })
        .where(eq(users.id, existing.id))
        .returning();
      user = updated[0] ?? existing;
    } else {
      // Fast read-only path: avoids PostgreSQL row locks when loading parallel photos/API calls
      touchLastActiveInBackground(existing.id, now);
    }

    // If an explicit server-configured & verified bootstrap admin email signed in while still 'member' and active, promote once server-side
    if (shouldBootstrapAdmin && user.role === 'member' && user.accountStatus === 'active') {
      const promoted = await db
        .update(users)
        .set({ role: 'admin', updatedAt: now })
        .where(eq(users.id, user.id))
        .returning();
      if (promoted[0]) {
        user = promoted[0];
        bootstrappedReason = 'promoted_from_member';
      }
    }

    if (bootstrappedReason) {
      await db
        .insert(safetyAuditEvents)
        .values({
          eventType: 'admin_role_bootstrapped',
          actorUserId: user.id,
          targetUserId: user.id,
          outcome: 'completed',
          metadata: {
            reason: bootstrappedReason,
            emailVerified: true,
            newRole: 'admin',
          },
        })
        .catch((auditErr) => {
          console.error('Failed to record admin bootstrap audit event:', auditErr);
        });
    }

    // Auto-clear expired temporary restriction so standing stays accurate across requests
    if (
      user.accountStatus === 'restricted' &&
      user.restrictionExpiresAt &&
      user.restrictionExpiresAt.getTime() <= now.getTime()
    ) {
      const reinstated = await db
        .update(users)
        .set({
          accountStatus: 'active',
          restrictionReason: null,
          restrictionExpiresAt: null,
          updatedAt: now,
        })
        .where(eq(users.id, user.id))
        .returning();
      if (reinstated[0]) {
        user = reinstated[0];
      }
    }

      // Ensure default privacy row only when creating a new user; getAccountBundle self-heals
      // if a legacy row is ever missing, avoiding an unnecessary write on every API request.
      if (!existing) {
        await db
          .insert(privacyPreferences)
          .values({
            userId: user.id,
            profileVisibility: DEFAULT_PROFILE_VISIBILITY,
          })
          .onConflictDoNothing({ target: privacyPreferences.userId });
      }

      return user;
    });
  } catch (error) {
    wrapDbError('Failed to upsert authenticated user:', error);
  }
}

export async function getUserById(userId: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('Failed to fetch user by id:', error);
  }
}

export async function getAccountBundle(userId: string): Promise<AccountBundle> {
  try {
    return await withDbRetry(async () => {
      const [[userRow], [profileRow], [existingPrivacyRow], selectedInterests, blockedRows] =
        await Promise.all([
        db.select().from(users).where(eq(users.id, userId)).limit(1),
        db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1),
        db
          .select()
          .from(privacyPreferences)
          .where(eq(privacyPreferences.userId, userId))
          .limit(1),
        db
          .select({
            id: interests.id,
            slug: interests.slug,
            label: interests.label,
            category: interests.category,
            iconName: interests.iconName,
          })
          .from(userInterests)
          .innerJoin(interests, eq(userInterests.interestId, interests.id))
          .where(eq(userInterests.userId, userId))
          .orderBy(asc(interests.sortOrder)),
        db.select({ id: blocks.id }).from(blocks).where(eq(blocks.blockerId, userId)),
      ]);

    if (!userRow) {
      throw new DomainError(404, 'USER_NOT_FOUND', 'Account not found.');
    }

    let privacyRow = existingPrivacyRow;
    if (!privacyRow) {
      await db
        .insert(privacyPreferences)
        .values({
          userId: userRow.id,
          profileVisibility: DEFAULT_PROFILE_VISIBILITY,
        })
        .onConflictDoNothing({ target: privacyPreferences.userId });
      const [created] = await db
        .select()
        .from(privacyPreferences)
        .where(eq(privacyPreferences.userId, userRow.id))
        .limit(1);
      privacyRow = created;
    }

    return {
      account: {
        id: userRow.id,
        email: userRow.email,
        ageVerified18Plus: userRow.ageVerified18Plus,
        ageVerificationStatus: userRow.ageVerificationStatus as AccountBundle['account']['ageVerificationStatus'],
        onboardingCompleted: userRow.onboardingCompleted,
        accountStatus: userRow.accountStatus as AccountBundle['account']['accountStatus'],
        restrictionReason: userRow.restrictionReason ?? null,
        restrictionExpiresAt: userRow.restrictionExpiresAt
          ? userRow.restrictionExpiresAt.toISOString()
          : null,
        warningCount: userRow.warningCount ?? 0,
        role: userRow.role as AccountBundle['account']['role'],
        createdAt: userRow.createdAt.toISOString(),
      },
      profile: profileRow
        ? {
            username: profileRow.username,
            displayName: profileRow.displayName,
            bio: profileRow.bio,
            avatarUrl: profileRow.avatarUrl,
            preferredBoothModes: profileRow.preferredBoothModes,
            connectionIntent: profileRow.connectionIntent,
            availabilityStatus: profileRow.availabilityStatus,
            updatedAt: profileRow.updatedAt.toISOString(),
          }
        : null,
      interests: selectedInterests,
      privacy: {
        profileVisibility: privacyRow.profileVisibility,
        showOnlineStatus: privacyRow.showOnlineStatus,
        allowSessionInvitesFrom: privacyRow.allowSessionInvitesFrom,
        defaultCameraResolution: privacyRow.defaultCameraResolution,
        defaultMicMuted: privacyRow.defaultMicMuted,
        requireSaveApproval: privacyRow.requireSaveApproval,
        photoRetentionDays: privacyRow.photoRetentionDays,
        showReadReceipts: privacyRow.showReadReceipts,
        showTypingIndicators: privacyRow.showTypingIndicators,
        allowMessageRequests: privacyRow.allowMessageRequests,
        messageNotificationsEnabled: privacyRow.messageNotificationsEnabled,
        hideMessagePreviews: privacyRow.hideMessagePreviews,
        showActivityInFeed: privacyRow.showActivityInFeed,
        activityNotificationsEnabled: privacyRow.activityNotificationsEnabled,
        updatedAt: privacyRow.updatedAt.toISOString(),
      },
        blockedCount: blockedRows.length,
      };
    });
  } catch (error) {
    wrapDbError('Failed to load account bundle:', error);
  }
}

export async function listInterestsCatalog() {
  try {
    return await db.select().from(interests).orderBy(asc(interests.sortOrder));
  } catch (error) {
    wrapDbError('Failed to fetch interests catalog:', error);
  }
}

export async function isUsernameAvailable(normalizedUsername: string, excludeUserId?: string) {
  try {
    const condition = excludeUserId
      ? and(eq(profiles.username, normalizedUsername), ne(profiles.userId, excludeUserId))
      : eq(profiles.username, normalizedUsername);
    const existing = await db
      .select({ userId: profiles.userId })
      .from(profiles)
      .where(condition)
      .limit(1);
    return existing.length === 0;
  } catch (error) {
    wrapDbError('Failed to check username availability:', error);
  }
}

export async function markUserUnderageBlocked(userId: string, normalizedDob: string) {
  try {
    await db
      .update(users)
      .set({
        dateOfBirth: normalizedDob,
        ageVerified18Plus: false,
        ageVerificationStatus: 'underage_blocked',
        onboardingCompleted: false,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  } catch (error) {
    wrapDbError('Failed to record underage restriction:', error);
  }
}

export async function completeOnboardingTransaction(input: {
  userId: string;
  normalizedDob: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  preferredBoothModes: BoothModeId[];
  connectionIntent: ConnectionIntent;
  interestIds: string[];
  privacyPatch: PrivacyPatchInput;
}) {
  try {
    await db.transaction(async (tx) => {
      const [currentUser] = await tx
        .select()
        .from(users)
        .where(eq(users.id, input.userId))
        .limit(1);

      if (!currentUser) {
        throw new DomainError(404, 'USER_NOT_FOUND', 'Account not found.');
      }

      if (currentUser.ageVerificationStatus === 'underage_blocked') {
        throw new DomainError(
          403,
          'UNDERAGE_BLOCKED',
          'This account does not meet the eligibility requirement to complete setup.'
        );
      }

      if (currentUser.onboardingCompleted) {
        throw new DomainError(
          409,
          'ALREADY_ONBOARDED',
          'Onboarding is already complete. Edit your profile or privacy settings instead.'
        );
      }

      const validInterests = await tx
        .select({ id: interests.id })
        .from(interests)
        .where(inArray(interests.id, input.interestIds));

      if (validInterests.length !== input.interestIds.length) {
        throw new DomainError(
          400,
          'INVALID_INTERESTS',
          'One or more selected interests are invalid.'
        );
      }

      await tx
        .update(users)
        .set({
          dateOfBirth: input.normalizedDob,
          ageVerified18Plus: true,
          ageVerificationStatus: 'verified_18_plus',
          onboardingCompleted: true,
          updatedAt: new Date(),
        })
        .where(eq(users.id, input.userId));

      await tx
        .insert(profiles)
        .values({
          userId: input.userId,
          username: input.username,
          displayName: input.displayName,
          bio: input.bio,
          avatarUrl: input.avatarUrl,
          preferredBoothModes: input.preferredBoothModes,
          connectionIntent: input.connectionIntent,
          availabilityStatus: 'online',
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: profiles.userId,
          set: {
            username: input.username,
            displayName: input.displayName,
            bio: input.bio,
            avatarUrl: input.avatarUrl,
            preferredBoothModes: input.preferredBoothModes,
            connectionIntent: input.connectionIntent,
            updatedAt: new Date(),
          },
        });

      await tx.delete(userInterests).where(eq(userInterests.userId, input.userId));
      await tx.insert(userInterests).values(
        input.interestIds.map((interestId) => ({
          userId: input.userId,
          interestId,
        }))
      );

      const resolvedPrivacyPatch = withOnboardingPrivacyDefaults(input.privacyPatch);
      await tx
        .insert(privacyPreferences)
        .values({
          userId: input.userId,
          ...resolvedPrivacyPatch,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: privacyPreferences.userId,
          set: {
            ...resolvedPrivacyPatch,
            updatedAt: new Date(),
          },
        });
    });

    return await getAccountBundle(input.userId);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DomainError(
        409,
        'USERNAME_TAKEN',
        'That username is already taken. Please choose another handle.'
      );
    }
    wrapDbError('Failed to complete onboarding:', error);
  }
}

export async function updateUserProfile(
  userId: string,
  patch: {
    username?: string;
    displayName?: string;
    bio?: string;
    avatarUrl?: string | null;
    preferredBoothModes?: BoothModeId[];
    connectionIntent?: ConnectionIntent;
    availabilityStatus?: AvailabilityStatus;
  }
) {
  try {
    const updateSet: Record<string, unknown> = {
      updatedAt: new Date(),
    };
    if (patch.username !== undefined) updateSet.username = patch.username;
    if (patch.displayName !== undefined) updateSet.displayName = patch.displayName;
    if (patch.bio !== undefined) updateSet.bio = patch.bio;
    if (patch.avatarUrl !== undefined) updateSet.avatarUrl = patch.avatarUrl;
    if (patch.preferredBoothModes !== undefined) {
      updateSet.preferredBoothModes = patch.preferredBoothModes;
    }
    if (patch.connectionIntent !== undefined) updateSet.connectionIntent = patch.connectionIntent;
    if (patch.availabilityStatus !== undefined) {
      updateSet.availabilityStatus = patch.availabilityStatus;
    }

    const updated = await db
      .update(profiles)
      .set(updateSet)
      .where(eq(profiles.userId, userId))
      .returning();

    if (updated.length === 0) {
      throw new DomainError(404, 'PROFILE_NOT_FOUND', 'Complete onboarding before updating your profile.');
    }

    return await getAccountBundle(userId);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new DomainError(
        409,
        'USERNAME_TAKEN',
        'That username is already in use. Choose another handle.'
      );
    }
    wrapDbError('Failed to update user profile:', error);
  }
}

export async function replaceUserInterests(userId: string, interestIds: string[]) {
  try {
    await db.transaction(async (tx) => {
      const validInterests = await tx
        .select({ id: interests.id })
        .from(interests)
        .where(inArray(interests.id, interestIds));

      if (validInterests.length !== interestIds.length) {
        throw new DomainError(
          400,
          'INVALID_INTERESTS',
          'One or more selected interests are invalid.'
        );
      }

      await tx.delete(userInterests).where(eq(userInterests.userId, userId));
      await tx.insert(userInterests).values(
        interestIds.map((interestId) => ({
          userId,
          interestId,
        }))
      );
    });

    return await getAccountBundle(userId);
  } catch (error) {
    wrapDbError('Failed to update user interests:', error);
  }
}

export async function updateUserPrivacy(userId: string, patch: PrivacyPatchInput) {
  try {
    await db
      .insert(privacyPreferences)
      .values({
        userId,
        ...patch,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: privacyPreferences.userId,
        set: {
          ...patch,
          updatedAt: new Date(),
        },
      });

    return await getAccountBundle(userId);
  } catch (error) {
    wrapDbError('Failed to update privacy preferences:', error);
  }
}

export async function listBlockedAccounts(userId: string) {
  try {
    const rows = await db
      .select({
        blockedUserId: blocks.blockedId,
        username: profiles.username,
        displayName: profiles.displayName,
        reason: blocks.reason,
        createdAt: blocks.createdAt,
      })
      .from(blocks)
      .leftJoin(profiles, eq(blocks.blockedId, profiles.userId))
      .where(eq(blocks.blockerId, userId));

    return rows.map((row) => ({
      blockedUserId: row.blockedUserId,
      username: row.username ?? 'deactivated_user',
      displayName: row.displayName ?? 'Blocked Member',
      reason: row.reason ?? null,
      createdAt: row.createdAt.toISOString(),
    }));
  } catch (error) {
    wrapDbError('Failed to fetch blocked users:', error);
  }
}

export async function unblockAccount(userId: string, blockedUserId: string) {
  try {
    await db
      .delete(blocks)
      .where(and(eq(blocks.blockerId, userId), eq(blocks.blockedId, blockedUserId)));
    return { unblocked: true };
  } catch (error) {
    wrapDbError('Failed to unblock user:', error);
  }
}

export async function getPublicProfileByUsername(
  normalizedUsername: string,
  viewerUserId: string
): Promise<PublicProfileProjection> {
  try {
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
        accountStatus: users.accountStatus,
        profileVisibility: privacyPreferences.profileVisibility,
        showOnlineStatus: privacyPreferences.showOnlineStatus,
      })
      .from(profiles)
      .innerJoin(users, eq(profiles.userId, users.id))
      .leftJoin(privacyPreferences, eq(profiles.userId, privacyPreferences.userId))
      .where(eq(profiles.username, normalizedUsername))
      .limit(1);

    if (!target || !target.ageVerified18Plus || target.accountStatus !== 'active') {
      throw new DomainError(404, 'PROFILE_NOT_FOUND', 'Profile not found.');
    }

    const effectiveVisibility = resolveDefaultProfileVisibility(target.profileVisibility);
    const effectiveOnlineStatus = target.showOnlineStatus ?? 'connections_only';

    const isSelf = target.userId === viewerUserId;
    if (!isSelf) {
      const [blockRow] = await db
        .select({ id: blocks.id })
        .from(blocks)
        .where(
          or(
            and(eq(blocks.blockerId, viewerUserId), eq(blocks.blockedId, target.userId)),
            and(eq(blocks.blockerId, target.userId), eq(blocks.blockedId, viewerUserId))
          )
        )
        .limit(1);

      if (blockRow || effectiveVisibility !== 'eligible_discovery') {
        throw new DomainError(404, 'PROFILE_NOT_FOUND', 'Profile not found.');
      }
    }

    const targetInterests = await db
      .select({
        id: interests.id,
        slug: interests.slug,
        label: interests.label,
        category: interests.category,
      })
      .from(userInterests)
      .innerJoin(interests, eq(userInterests.interestId, interests.id))
      .where(eq(userInterests.userId, target.userId))
      .orderBy(asc(interests.sortOrder));

    return projectPublicProfile({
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
      viewerIsConnection: isSelf,
    });
  } catch (error) {
    wrapDbError('Failed to fetch public profile:', error);
  }
}

export async function deleteUserAccountRecord(userId: string) {
  try {
    const deleted = await db
      .delete(users)
      .where(eq(users.id, userId))
      .returning({ id: users.id, authUid: users.authUid });

    if (deleted.length === 0) {
      throw new DomainError(404, 'USER_NOT_FOUND', 'Account not found.');
    }
    return deleted[0];
  } catch (error) {
    wrapDbError('Failed to delete account:', error);
  }
}
