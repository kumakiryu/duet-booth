import 'dotenv/config';
import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgSchema,
  pgTable as basePgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

import { resolveDbSchemaName } from './connection-config.ts';

export { resolveDbSchemaName };

export const DB_SCHEMA_NAME = resolveDbSchemaName();
const activeSchema = DB_SCHEMA_NAME === 'public' ? null : pgSchema(DB_SCHEMA_NAME);
const pgTable: typeof basePgTable = activeSchema
  ? (activeSchema.table.bind(activeSchema) as unknown as typeof basePgTable)
  : basePgTable;

/**
 * DuetBooth PostgreSQL Schema — Phases 2 & 3
 * Strictly enforces:
 * - Private account root (users) separated from public social identity (profiles)
 * - Backend-enforced 18+ age verification
 * - Unique lowercase usernames
 * - Granular privacy preferences & bidirectional block records
 * - Mutual-consent connection requests (with no self-request & unique pending pair)
 * - Canonical established connections (user_a_id < user_b_id)
 * - Categorized safety reports
 */

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    authUid: text('auth_uid').notNull().unique(),
    email: text('email').notNull(),
    dateOfBirth: date('date_of_birth'),
    ageVerified18Plus: boolean('age_verified_18_plus').notNull().default(false),
    ageVerificationStatus: text('age_verification_status').notNull().default('unverified'),
    onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
    accountStatus: text('account_status').notNull().default('active'),
    restrictionReason: text('restriction_reason'),
    restrictionExpiresAt: timestamp('restriction_expires_at', { withTimezone: true }),
    warningCount: integer('warning_count').notNull().default(0),
    role: text('role').notNull().default('member'),
    lastActiveAt: timestamp('last_active_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('users_age_status_idx').on(table.ageVerificationStatus, table.accountStatus),
    check(
      'users_age_verification_status_check',
      sql`${table.ageVerificationStatus} IN ('unverified', 'verified_18_plus', 'underage_blocked')`
    ),
    check(
      'users_account_status_v2_check',
      sql`${table.accountStatus} IN ('active', 'restricted', 'suspended', 'disabled', 'deleted')`
    ),
    check('users_warning_count_check', sql`${table.warningCount} >= 0`),
    check('users_role_check', sql`${table.role} IN ('member', 'moderator', 'admin')`),
  ]
);

export const profiles = pgTable(
  'profiles',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    username: text('username').notNull().unique(),
    displayName: text('display_name').notNull(),
    bio: text('bio').notNull().default(''),
    avatarUrl: text('avatar_url'),
    preferredBoothModes: text('preferred_booth_modes')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    connectionIntent: text('connection_intent').notNull().default('creative_hangout'),
    availabilityStatus: text('availability_status').notNull().default('online'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('profiles_availability_idx').on(table.availabilityStatus),
    check(
      'profiles_username_format_check',
      sql`${table.username} ~ '^[a-z0-9_]{3,24}$'`
    ),
    check(
      'profiles_display_name_len_check',
      sql`char_length(${table.displayName}) BETWEEN 1 AND 50`
    ),
    check('profiles_bio_len_check', sql`char_length(${table.bio}) <= 280`),
    check(
      'profiles_availability_check',
      sql`${table.availabilityStatus} IN ('online', 'in_booth', 'away', 'offline')`
    ),
    check(
      'profiles_connection_intent_check',
      sql`${table.connectionIntent} IN ('creative_hangout', 'make_friends', 'photo_buddies', 'shared_hobbies')`
    ),
  ]
);

export const interests = pgTable(
  'interests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(),
    label: text('label').notNull(),
    category: text('category').notNull(),
    iconName: text('icon_name').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [index('interests_category_idx').on(table.category, table.sortOrder)]
);

export const userInterests = pgTable(
  'user_interests',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    interestId: uuid('interest_id')
      .notNull()
      .references(() => interests.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.interestId] }),
    index('user_interests_interest_user_idx').on(table.interestId, table.userId),
  ]
);

export const privacyPreferences = pgTable(
  'privacy_preferences',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    profileVisibility: text('profile_visibility').notNull().default('eligible_discovery'),
    showOnlineStatus: text('show_online_status').notNull().default('connections_only'),
    allowSessionInvitesFrom: text('allow_session_invites_from')
      .notNull()
      .default('connections_only'),
    defaultCameraResolution: text('default_camera_resolution').notNull().default('720p'),
    defaultMicMuted: boolean('default_mic_muted').notNull().default(true),
    requireSaveApproval: boolean('require_save_approval').notNull().default(true),
    photoRetentionDays: integer('photo_retention_days'),
    // Phase 11: Messaging privacy preferences
    showReadReceipts: boolean('show_read_receipts').notNull().default(true),
    showTypingIndicators: boolean('show_typing_indicators').notNull().default(true),
    allowMessageRequests: text('allow_message_requests').notNull().default('everyone_eligible'),
    messageNotificationsEnabled: boolean('message_notifications_enabled').notNull().default(true),
    hideMessagePreviews: boolean('hide_message_previews').notNull().default(false),
    // Phase 14: Activity & Social Feed privacy preferences
    showActivityInFeed: boolean('show_activity_in_feed').notNull().default(true),
    activityNotificationsEnabled: boolean('activity_notifications_enabled').notNull().default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'privacy_profile_visibility_check',
      sql`${table.profileVisibility} IN ('eligible_discovery', 'connections_only', 'hidden')`
    ),
    check(
      'privacy_online_status_check',
      sql`${table.showOnlineStatus} IN ('everyone_eligible', 'connections_only', 'nobody')`
    ),
    check(
      'privacy_session_invites_check',
      sql`${table.allowSessionInvitesFrom} IN ('connections_only', 'compatible_matches')`
    ),
    check(
      'privacy_camera_resolution_check',
      sql`${table.defaultCameraResolution} IN ('480p', '720p', '1080p')`
    ),
    check(
      'privacy_photo_retention_check',
      sql`${table.photoRetentionDays} IS NULL OR ${table.photoRetentionDays} IN (30, 90, 365)`
    ),
    check(
      'privacy_message_requests_check',
      sql`${table.allowMessageRequests} IN ('everyone_eligible', 'connections_only')`
    ),
  ]
);

export const blocks = pgTable(
  'blocks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    blockerId: uuid('blocker_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    blockedId: uuid('blocked_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reason: text('reason'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('blocks_pair_unique_idx').on(table.blockerId, table.blockedId),
    index('blocks_blocker_idx').on(table.blockerId),
    index('blocks_blocked_idx').on(table.blockedId),
    check('blocks_no_self_block_check', sql`${table.blockerId} <> ${table.blockedId}`),
  ]
);

export const connectionRequests = pgTable(
  'connection_requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    senderId: uuid('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    recipientId: uuid('recipient_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('pending'),
    note: text('note').notNull().default(''),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    respondedAt: timestamp('responded_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('connection_requests_pending_pair_unique_idx')
      .on(table.senderId, table.recipientId)
      .where(sql`${table.status} = 'pending'`),
    index('connection_requests_recipient_status_idx').on(
      table.recipientId,
      table.status,
      table.createdAt
    ),
    index('connection_requests_sender_status_idx').on(
      table.senderId,
      table.status,
      table.createdAt
    ),
    index('connection_requests_expires_idx').on(table.status, table.expiresAt),
    check(
      'connection_requests_no_self_check',
      sql`${table.senderId} <> ${table.recipientId}`
    ),
    check(
      'connection_requests_status_check',
      sql`${table.status} IN ('pending', 'accepted', 'declined', 'canceled', 'expired')`
    ),
    check('connection_requests_note_len_check', sql`char_length(${table.note}) <= 200`),
  ]
);

export const connections = pgTable(
  'connections',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userAId: uuid('user_a_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    userBId: uuid('user_b_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    favoriteByA: boolean('favorite_by_a').notNull().default(false),
    favoriteByB: boolean('favorite_by_b').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('connections_canonical_pair_unique_idx').on(table.userAId, table.userBId),
    index('connections_user_a_idx').on(table.userAId),
    index('connections_user_b_idx').on(table.userBId),
    check('connections_canonical_order_check', sql`${table.userAId} < ${table.userBId}`),
  ]
);



export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    initiatorId: uuid('initiator_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    inviteeId: uuid('invitee_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    pairKey: text('pair_key').notNull(),
    status: text('status').notNull().default('invitation_pending'),
    endReason: text('end_reason'),
    invitationExpiresAt: timestamp('invitation_expires_at', { withTimezone: true }).notNull(),
    sessionExpiresAt: timestamp('session_expires_at', { withTimezone: true }).notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }),
    connectedAt: timestamp('connected_at', { withTimezone: true }),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    virtualStudioState: jsonb('virtual_studio_state').$type<Record<string, unknown> | null>(),
    virtualStudioRevision: integer('virtual_studio_revision').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('sessions_active_pair_unique_idx')
      .on(table.pairKey)
      .where(
        sql`${table.status} IN ('invitation_pending', 'invitation_accepted', 'ready', 'connecting', 'connected', 'reconnecting')`
      ),
    index('sessions_initiator_status_idx').on(table.initiatorId, table.status, table.createdAt),
    index('sessions_invitee_status_idx').on(table.inviteeId, table.status, table.createdAt),
    index('sessions_status_inv_exp_idx').on(table.status, table.invitationExpiresAt),
    index('sessions_status_exp_idx').on(table.status, table.sessionExpiresAt),
    check('sessions_no_self_check', sql`${table.initiatorId} <> ${table.inviteeId}`),
    check(
      'sessions_status_check',
      sql`${table.status} IN ('invitation_pending', 'invitation_accepted', 'ready', 'connecting', 'connected', 'reconnecting', 'ended', 'failed', 'expired')`
    ),
  ]
);

export const sessionInvitations = pgTable(
  'session_invitations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .unique()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    senderId: uuid('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    recipientId: uuid('recipient_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('pending'),
    note: text('note').notNull().default(''),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    respondedAt: timestamp('responded_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('session_invitations_pending_pair_unique_idx')
      .on(table.senderId, table.recipientId)
      .where(sql`${table.status} = 'pending'`),
    index('session_invitations_recipient_status_idx').on(
      table.recipientId,
      table.status,
      table.createdAt
    ),
    index('session_invitations_sender_status_idx').on(
      table.senderId,
      table.status,
      table.createdAt
    ),
    index('session_invitations_expires_idx').on(table.status, table.expiresAt),
    check(
      'session_invitations_no_self_check',
      sql`${table.senderId} <> ${table.recipientId}`
    ),
    check(
      'session_invitations_status_check',
      sql`${table.status} IN ('pending', 'accepted', 'rejected', 'canceled', 'expired')`
    ),
    check('session_invitations_note_len_check', sql`char_length(${table.note}) <= 160`),
  ]
);

export const sessionParticipants = pgTable(
  'session_participants',
  {
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    joinStatus: text('join_status').notNull().default('invited'),
    mediaConsentGranted: boolean('media_consent_granted').notNull().default(false),
    cameraEnabled: boolean('camera_enabled').notNull().default(false),
    micEnabled: boolean('mic_enabled').notNull().default(false),
    readyForTransport: boolean('ready_for_transport').notNull().default(false),
    joinedAt: timestamp('joined_at', { withTimezone: true }),
    leftAt: timestamp('left_at', { withTimezone: true }),
    lastHeartbeatAt: timestamp('last_heartbeat_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.sessionId, table.userId] }),
    index('session_participants_user_status_idx').on(table.userId, table.joinStatus),
    check('session_participants_role_check', sql`${table.role} IN ('initiator', 'invitee')`),
    check(
      'session_participants_join_status_check',
      sql`${table.joinStatus} IN ('invited', 'joined', 'reconnecting', 'left')`
    ),
    check(
      'session_participants_media_consent_check',
      sql`(${table.cameraEnabled} = false AND ${table.micEnabled} = false) OR ${table.mediaConsentGranted} = true`
    ),
  ]
);

export const sessionEvents = pgTable(
  'session_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    actorUserId: uuid('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    eventType: text('event_type').notNull(),
    fromStatus: text('from_status'),
    toStatus: text('to_status'),
    metadata: jsonb('metadata')
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('session_events_session_created_idx').on(table.sessionId, table.createdAt)]
);

// --- PHASE 7: PRIVATE PHOTO STORAGE, GALLERY & DUAL-CONSENT SHARING ---

export const photoAssets = pgTable(
  'photo_assets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerUserId: uuid('owner_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    mediaCategory: text('media_category').notNull(),
    status: text('status').notNull().default('uploaded'),
    mimeType: text('mime_type').notNull(),
    byteSize: integer('byte_size').notNull(),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    storageProvider: text('storage_provider').notNull(),
    storageKey: text('storage_key').notNull().unique(),
    checksumSha256: text('checksum_sha256').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('photo_assets_owner_status_idx').on(table.ownerUserId, table.status, table.createdAt),
    check(
      'photo_assets_category_v2_check',
      sql`${table.mediaCategory} IN ('original_capture', 'photobooth_composition', 'edited_composition', 'exported_image', 'thumbnail', 'avatar', 'profile_banner')`
    ),
    check(
      'photo_assets_status_check',
      sql`${table.status} IN ('pending_upload', 'uploaded', 'deleting', 'deleted', 'cleanup_pending')`
    ),
    check(
      'photo_assets_mime_check',
      sql`${table.mimeType} IN ('image/webp', 'image/png', 'image/jpeg')`
    ),
    check(
      'photo_assets_size_check',
      sql`${table.byteSize} > 0 AND ${table.byteSize} <= 10485760`
    ),
    check(
      'photo_assets_dimensions_check',
      sql`${table.width} >= 16 AND ${table.width} <= 8192 AND ${table.height} >= 16 AND ${table.height} <= 8192`
    ),
    check(
      'photo_assets_storage_provider_check',
      sql`${table.storageProvider} IN ('supabase', 'gcs', 'local_private')`
    ),
  ]
);

export const photos = pgTable(
  'photos',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerUserId: uuid('owner_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id').references(() => sessions.id, { onDelete: 'set null' }),
    coParticipantUserId: uuid('co_participant_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    captureMode: text('capture_mode').notNull().default('solo'),
    mediaCategory: text('media_category').notNull().default('photobooth_composition'),
    layoutId: text('layout_id').notNull(),
    title: text('title').notNull().default(''),
    caption: text('caption').notNull().default(''),
    primaryAssetId: uuid('primary_asset_id')
      .notNull()
      .references(() => photoAssets.id, { onDelete: 'cascade' }),
    thumbnailAssetId: uuid('thumbnail_asset_id').references(() => photoAssets.id, {
      onDelete: 'set null',
    }),
    sourceAssetIds: uuid('source_asset_ids')
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    editRecipe: jsonb('edit_recipe').$type<Record<string, unknown> | null>(),
    isFavorite: boolean('is_favorite').notNull().default(false),
    collectionName: text('collection_name').notNull().default('Unsorted'),
    idempotencyKey: text('idempotency_key'),
    deletionStatus: text('deletion_status').notNull().default('active'),
    moderationStatus: text('moderation_status').notNull().default('active'),
    moderationReason: text('moderation_reason'),
    moderatedAt: timestamp('moderated_at', { withTimezone: true }),
    moderatedByUserId: uuid('moderated_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('photos_owner_created_idx').on(table.ownerUserId, table.deletionStatus, table.createdAt),
    index('photos_owner_favorite_idx').on(table.ownerUserId, table.isFavorite, table.createdAt),
    index('photos_owner_collection_idx').on(
      table.ownerUserId,
      table.collectionName,
      table.createdAt
    ),
    index('photos_session_idx').on(table.sessionId),
    index('photos_moderation_status_idx').on(table.moderationStatus, table.createdAt),
    index('photos_expires_idx')
      .on(table.expiresAt)
      .where(sql`${table.expiresAt} IS NOT NULL`),
    uniqueIndex('photos_owner_idempotency_unique_idx')
      .on(table.ownerUserId, table.idempotencyKey)
      .where(sql`${table.idempotencyKey} IS NOT NULL`),
    check(
      'photos_no_self_coparticipant_check',
      sql`${table.coParticipantUserId} IS NULL OR ${table.coParticipantUserId} <> ${table.ownerUserId}`
    ),
    check(
      'photos_capture_mode_check',
      sql`${table.captureMode} IN ('solo', 'dual', 'upload', 'sample')`
    ),
    check(
      'photos_media_category_check',
      sql`${table.mediaCategory} IN ('photobooth_composition', 'edited_composition', 'exported_image')`
    ),
    check('photos_title_len_check', sql`char_length(${table.title}) <= 120`),
    check('photos_caption_len_check', sql`char_length(${table.caption}) <= 240`),
    check(
      'photos_collection_len_check',
      sql`char_length(${table.collectionName}) BETWEEN 1 AND 60`
    ),
    check(
      'photos_deletion_status_check',
      sql`${table.deletionStatus} IN ('active', 'deleting', 'deleted', 'cleanup_pending')`
    ),
    check(
      'photos_moderation_status_check',
      sql`${table.moderationStatus} IN ('active', 'restricted')`
    ),
  ]
);

export const photoShares = pgTable(
  'photo_shares',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    photoId: uuid('photo_id')
      .notNull()
      .references(() => photos.id, { onDelete: 'cascade' }),
    ownerUserId: uuid('owner_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    recipientUserId: uuid('recipient_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    requiresDualConsent: boolean('requires_dual_consent').notNull().default(false),
    coParticipantUserId: uuid('co_participant_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    status: text('status').notNull().default('pending_consent'),
    note: text('note').notNull().default(''),
    sharedAt: timestamp('shared_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    revokedByUserId: uuid('revoked_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('photo_shares_active_pair_unique_idx')
      .on(table.photoId, table.recipientUserId)
      .where(sql`${table.status} IN ('pending_consent', 'active')`),
    index('photo_shares_recipient_status_idx').on(
      table.recipientUserId,
      table.status,
      table.createdAt
    ),
    index('photo_shares_owner_status_idx').on(table.ownerUserId, table.status, table.createdAt),
    index('photo_shares_coparticipant_status_idx').on(
      table.coParticipantUserId,
      table.status,
      table.createdAt
    ),
    check('photo_shares_no_self_share_check', sql`${table.ownerUserId} <> ${table.recipientUserId}`),
    check(
      'photo_shares_status_check',
      sql`${table.status} IN ('pending_consent', 'active', 'declined', 'revoked', 'removed_by_recipient')`
    ),
    check('photo_shares_note_len_check', sql`char_length(${table.note}) <= 200`),
  ]
);

export const photoConsents = pgTable(
  'photo_consents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    photoId: uuid('photo_id')
      .notNull()
      .references(() => photos.id, { onDelete: 'cascade' }),
    shareId: uuid('share_id').references(() => photoShares.id, { onDelete: 'cascade' }),
    consentType: text('consent_type').notNull(),
    actorUserId: uuid('actor_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    intendedRecipientUserId: uuid('intended_recipient_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    decision: text('decision').notNull().default('pending'),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('photo_consents_share_actor_unique_idx')
      .on(table.photoId, table.shareId, table.consentType, table.actorUserId)
      .where(sql`${table.shareId} IS NOT NULL`),
    uniqueIndex('photo_consents_save_actor_unique_idx')
      .on(table.photoId, table.consentType, table.actorUserId)
      .where(sql`${table.shareId} IS NULL`),
    index('photo_consents_actor_decision_idx').on(
      table.actorUserId,
      table.decision,
      table.createdAt
    ),
    index('photo_consents_share_idx').on(table.shareId),
    check(
      'photo_consents_type_check',
      sql`${table.consentType} IN ('owner_save', 'dual_save_co_participant', 'owner_share', 'recipient_share_consent', 'co_participant_share_consent')`
    ),
    check(
      'photo_consents_decision_check',
      sql`${table.decision} IN ('pending', 'approved', 'declined', 'revoked')`
    ),
  ]
);

export const photoCleanupJobs = pgTable(
  'photo_cleanup_jobs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    storageProvider: text('storage_provider').notNull(),
    storageKey: text('storage_key').notNull(),
    reason: text('reason').notNull(),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    status: text('status').notNull().default('pending'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('photo_cleanup_jobs_status_idx').on(table.status, table.createdAt),
    check(
      'photo_cleanup_jobs_reason_check',
      sql`${table.reason} IN ('upload_rollback', 'photo_delete', 'account_delete', 'retention_expired')`
    ),
    check(
      'photo_cleanup_jobs_status_check',
      sql`${table.status} IN ('pending', 'completed', 'failed')`
    ),
  ]
);

// --- PHASE 8: SAFETY REPORTING, MODERATION ACTIONS & SECURITY AUDIT LOGS ---

export const reports = pgTable(
  'reports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    reporterId: uuid('reporter_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reportedUserId: uuid('reported_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    targetType: text('target_type').notNull().default('profile'),
    category: text('category').notNull(),
    details: text('details').notNull().default(''),
    sessionId: uuid('session_id').references(() => sessions.id, { onDelete: 'set null' }),
    photoId: uuid('photo_id').references(() => photos.id, { onDelete: 'set null' }),
    shareId: uuid('share_id').references(() => photoShares.id, { onDelete: 'set null' }),
    conversationId: uuid('conversation_id'),
    messageId: uuid('message_id'),
    postId: uuid('post_id'),
    commentId: uuid('comment_id'),
    status: text('status').notNull().default('open'),
    resolutionNotes: text('resolution_notes').notNull().default(''),
    reviewedByUserId: uuid('reviewed_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('reports_reporter_idx').on(table.reporterId),
    index('reports_reported_user_idx').on(table.reportedUserId, table.status),
    index('reports_status_created_idx').on(table.status, table.createdAt),
    index('reports_reporter_target_idx').on(table.reporterId, table.reportedUserId, table.status),
    check('reports_no_self_report_check', sql`${table.reporterId} <> ${table.reportedUserId}`),
    check(
      'reports_target_type_v3_check',
      sql`${table.targetType} IN ('profile', 'connection', 'session', 'shared_media', 'message', 'feed_post', 'post_comment', 'privacy_violation', 'other')`
    ),
    check(
      'reports_category_v2_check',
      sql`${table.category} IN ('harassment', 'inappropriate_content', 'underage_concern', 'impersonation', 'spam', 'non_consensual_sharing', 'privacy_violation', 'other')`
    ),
    check(
      'reports_status_v2_check',
      sql`${table.status} IN ('open', 'reviewing', 'needs_more_review', 'resolved', 'dismissed')`
    ),
    check('reports_details_len_check', sql`char_length(${table.details}) <= 1000`),
    check(
      'reports_resolution_notes_len_check',
      sql`char_length(${table.resolutionNotes}) <= 1000`
    ),
  ]
);

// --- PHASE 11: SOCIAL MESSAGING SYSTEM ---

export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userAId: uuid('user_a_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    userBId: uuid('user_b_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('active'),
    theme: text('theme').notNull().default('warm_studio'),
    lastMessageId: uuid('last_message_id'),
    lastMessageAt: timestamp('last_message_at', { withTimezone: true }),
    lastMessagePreview: text('last_message_preview').notNull().default(''),
    lastMessageType: text('last_message_type'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('conversations_canonical_pair_unique_idx').on(table.userAId, table.userBId),
    index('conversations_user_a_last_idx').on(table.userAId, table.lastMessageAt),
    index('conversations_user_b_last_idx').on(table.userBId, table.lastMessageAt),
    check('conversations_canonical_order_check', sql`${table.userAId} < ${table.userBId}`),
    check(
      'conversations_status_check',
      sql`${table.status} IN ('active', 'pending_request', 'archived')`
    ),
    check(
      'conversations_theme_check',
      sql`${table.theme} IN ('warm_studio', 'darkroom', 'lavender', 'midnight', 'soft_peach', 'minimal')`
    ),
  ]
);

export const conversationParticipants = pgTable(
  'conversation_participants',
  {
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
    lastReadMessageId: uuid('last_read_message_id'),
    lastReadAt: timestamp('last_read_at', { withTimezone: true }),
    unreadCount: integer('unread_count').notNull().default(0),
    markedUnread: boolean('marked_unread').notNull().default(false),
    isPinned: boolean('is_pinned').notNull().default(false),
    isMuted: boolean('is_muted').notNull().default(false),
    isArchived: boolean('is_archived').notNull().default(false),
    hiddenBeforeAt: timestamp('hidden_before_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.conversationId, table.userId] }),
    index('conversation_participants_user_idx').on(
      table.userId,
      table.isArchived,
      table.isPinned
    ),
    check('conversation_participants_unread_check', sql`${table.unreadCount} >= 0`),
  ]
);

export const messageRequests = pgTable(
  'message_requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    senderId: uuid('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    recipientId: uuid('recipient_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    conversationId: uuid('conversation_id').references(() => conversations.id, {
      onDelete: 'set null',
    }),
    initialMessage: text('initial_message').notNull(),
    status: text('status').notNull().default('pending'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    respondedAt: timestamp('responded_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('message_requests_pending_pair_unique_idx')
      .on(table.senderId, table.recipientId)
      .where(sql`${table.status} = 'pending'`),
    index('message_requests_recipient_status_idx').on(
      table.recipientId,
      table.status,
      table.createdAt
    ),
    index('message_requests_sender_status_idx').on(table.senderId, table.status, table.createdAt),
    check('message_requests_no_self_check', sql`${table.senderId} <> ${table.recipientId}`),
    check(
      'message_requests_status_check',
      sql`${table.status} IN ('pending', 'accepted', 'declined', 'canceled', 'expired')`
    ),
    check(
      'message_requests_body_len_check',
      sql`char_length(${table.initialMessage}) BETWEEN 1 AND 500`
    ),
  ]
);

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    senderId: uuid('sender_id').references(() => users.id, { onDelete: 'set null' }),
    messageType: text('message_type').notNull().default('text'),
    body: text('body').notNull().default(''),
    replyToMessageId: uuid('reply_to_message_id'),
    idempotencyKey: text('idempotency_key'),
    editedAt: timestamp('edited_at', { withTimezone: true }),
    deletedForEveryoneAt: timestamp('deleted_for_everyone_at', { withTimezone: true }),
    deletedByUserId: uuid('deleted_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    hiddenForUserIds: uuid('hidden_for_user_ids')
      .array()
      .notNull()
      .default(sql`'{}'::uuid[]`),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('messages_conversation_created_idx').on(
      table.conversationId,
      table.createdAt,
      table.id
    ),
    index('messages_sender_created_idx').on(table.senderId, table.createdAt),
    uniqueIndex('messages_idempotency_unique_idx')
      .on(table.conversationId, table.senderId, table.idempotencyKey)
      .where(sql`${table.idempotencyKey} IS NOT NULL`),
    check('messages_type_check', sql`${table.messageType} IN ('text', 'photo', 'system')`),
    check('messages_body_len_check', sql`char_length(${table.body}) <= 2000`),
  ]
);

export const messageReactions = pgTable(
  'message_reactions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    messageId: uuid('message_id')
      .notNull()
      .references(() => messages.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    emoji: text('emoji').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('message_reactions_msg_user_unique_idx').on(table.messageId, table.userId),
    index('message_reactions_message_idx').on(table.messageId),
    check(
      'message_reactions_emoji_check',
      sql`${table.emoji} IN ('❤️', '😂', '😮', '😢', '🔥', '👍', '👎')`
    ),
  ]
);

export const messageAttachments = pgTable(
  'message_attachments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    messageId: uuid('message_id')
      .notNull()
      .references(() => messages.id, { onDelete: 'cascade' }),
    photoId: uuid('photo_id').references(() => photos.id, { onDelete: 'set null' }),
    assetId: uuid('asset_id')
      .notNull()
      .references(() => photoAssets.id, { onDelete: 'cascade' }),
    thumbnailAssetId: uuid('thumbnail_asset_id').references(() => photoAssets.id, {
      onDelete: 'set null',
    }),
    ownerUserId: uuid('owner_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    photoShareId: uuid('photo_share_id').references(() => photoShares.id, {
      onDelete: 'set null',
    }),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('message_attachments_message_idx').on(table.messageId),
    index('message_attachments_asset_idx').on(table.assetId, table.status),
    index('message_attachments_photo_idx').on(table.photoId, table.status),
    check(
      'message_attachments_status_check',
      sql`${table.status} IN ('active', 'revoked', 'deleted')`
    ),
  ]
);

export const moderationActions = pgTable(
  'moderation_actions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    reportId: uuid('report_id').references(() => reports.id, { onDelete: 'set null' }),
    targetUserId: uuid('target_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    targetPhotoId: uuid('target_photo_id').references(() => photos.id, { onDelete: 'set null' }),
    targetShareId: uuid('target_share_id').references(() => photoShares.id, {
      onDelete: 'set null',
    }),
    targetPostId: uuid('target_post_id'),
    targetCommentId: uuid('target_comment_id'),
    moderatorId: uuid('moderator_id').references(() => users.id, { onDelete: 'set null' }),
    actionType: text('action_type').notNull(),
    reason: text('reason').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    metadata: jsonb('metadata')
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('moderation_actions_report_idx').on(table.reportId, table.createdAt),
    index('moderation_actions_target_idx').on(table.targetUserId, table.createdAt),
    index('moderation_actions_moderator_idx').on(table.moderatorId, table.createdAt),
    check(
      'moderation_actions_type_v2_check',
      sql`${table.actionType} IN ('dismiss_report', 'mark_reviewed', 'request_additional_review', 'warning', 'restrict_account', 'suspend_account', 'disable_account', 'reinstate_account', 'restrict_media', 'restore_media', 'revoke_share', 'restrict_post', 'restore_post', 'restrict_comment', 'restore_comment')`
    ),
    check(
      'moderation_actions_reason_len_check',
      sql`char_length(${table.reason}) BETWEEN 1 AND 1000`
    ),
  ]
);

export const safetyAuditEvents = pgTable(
  'safety_audit_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    eventType: text('event_type').notNull(),
    actorUserId: uuid('actor_user_id').references(() => users.id, { onDelete: 'set null' }),
    targetUserId: uuid('target_user_id').references(() => users.id, { onDelete: 'set null' }),
    sessionId: uuid('session_id'),
    photoId: uuid('photo_id'),
    reportId: uuid('report_id'),
    outcome: text('outcome').notNull().default('completed'),
    metadata: jsonb('metadata')
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('safety_audit_events_type_created_idx').on(table.eventType, table.createdAt),
    index('safety_audit_events_actor_created_idx').on(table.actorUserId, table.createdAt),
    index('safety_audit_events_target_created_idx').on(table.targetUserId, table.createdAt),
    check(
      'safety_audit_events_outcome_check',
      sql`${table.outcome} IN ('allowed', 'denied', 'completed')`
    ),
  ]
);

// --- PHASE 12: PROFILE CUSTOMIZATION 2.0 ---

export const profileCustomizations = pgTable(
  'profile_customizations',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    themeId: text('theme_id').notNull().default('warm_studio'),
    layoutId: text('layout_id').notNull().default('classic'),
    introStyle: text('intro_style').notNull().default('minimal'),
    introAccent: text('intro_accent').notNull().default('none'),
    bannerType: text('banner_type').notNull().default('none'),
    bannerPresetId: text('banner_preset_id'),
    bannerAssetId: uuid('banner_asset_id').references(() => photoAssets.id, {
      onDelete: 'set null',
    }),
    bannerPositionX: integer('banner_position_x').notNull().default(50),
    bannerPositionY: integer('banner_position_y').notNull().default(50),
    bannerZoom: integer('banner_zoom').notNull().default(100),
    showBadges: boolean('show_badges').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('profile_customizations_banner_asset_idx').on(table.bannerAssetId),
    check(
      'profile_customizations_theme_check',
      sql`${table.themeId} IN ('warm_studio', 'darkroom', 'lavender_dream', 'soft_peach', 'midnight', 'minimal_editorial', 'vintage_film', 'pastel_scrapbook')`
    ),
    check(
      'profile_customizations_layout_check',
      sql`${table.layoutId} IN ('classic', 'editorial', 'scrapbook', 'gallery', 'creator')`
    ),
    check(
      'profile_customizations_intro_style_check',
      sql`${table.introStyle} IN ('minimal', 'editorial', 'polaroid', 'studio_card')`
    ),
    check(
      'profile_customizations_intro_accent_check',
      sql`${table.introAccent} IN ('none', 'film_sprockets', 'studio_frame', 'spark_rule', 'corner_marks')`
    ),
    check(
      'profile_customizations_banner_type_check',
      sql`${table.bannerType} IN ('none', 'preset', 'custom')`
    ),
    check(
      'profile_customizations_banner_pos_check',
      sql`${table.bannerPositionX} BETWEEN 0 AND 100 AND ${table.bannerPositionY} BETWEEN 0 AND 100 AND ${table.bannerZoom} BETWEEN 100 AND 250`
    ),
  ]
);

export const profileWidgets = pgTable(
  'profile_widgets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    widgetType: text('widget_type').notNull(),
    enabled: boolean('enabled').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    visibility: text('visibility').notNull().default('everyone'),
    appearance: text('appearance').notNull().default('default'),
    config: jsonb('config')
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('profile_widgets_user_order_idx').on(table.userId, table.sortOrder),
    check(
      'profile_widgets_type_check',
      sql`${table.widgetType} IN ('about_me', 'featured_photos', 'featured_albums', 'interests', 'favorite_memories', 'profile_stats', 'achievement_badges', 'custom_text')`
    ),
    check(
      'profile_widgets_visibility_check',
      sql`${table.visibility} IN ('everyone', 'connections_only', 'only_me')`
    ),
    check(
      'profile_widgets_appearance_check',
      sql`${table.appearance} IN ('default', 'elevated', 'outline', 'soft')`
    ),
    check(
      'profile_widgets_sort_order_check',
      sql`${table.sortOrder} BETWEEN 0 AND 50`
    ),
  ]
);

export const profileFeaturedItems = pgTable(
  'profile_featured_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    itemType: text('item_type').notNull(),
    photoId: uuid('photo_id').references(() => photos.id, { onDelete: 'cascade' }),
    albumName: text('album_name'),
    audience: text('audience').notNull().default('connections_only'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('profile_featured_items_user_order_idx').on(table.userId, table.sortOrder),
    index('profile_featured_items_photo_idx').on(table.photoId),
    check(
      'profile_featured_items_type_check',
      sql`${table.itemType} IN ('photo', 'album')`
    ),
    check(
      'profile_featured_items_audience_check',
      sql`${table.audience} IN ('connections_only', 'eligible_discovery')`
    ),
    check(
      'profile_featured_items_target_check',
      sql`(${table.itemType} = 'photo' AND ${table.photoId} IS NOT NULL) OR (${table.itemType} = 'album' AND ${table.albumName} IS NOT NULL AND char_length(${table.albumName}) BETWEEN 1 AND 60)`
    ),
  ]
);

export const profileDecorations = pgTable(
  'profile_decorations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    decorationId: text('decoration_id').notNull(),
    placement: text('placement').notNull().default('banner'),
    posX: integer('pos_x').notNull().default(50),
    posY: integer('pos_y').notNull().default(50),
    scale: integer('scale').notNull().default(100),
    rotation: integer('rotation').notNull().default(0),
    zIndex: integer('z_index').notNull().default(2),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('profile_decorations_user_idx').on(table.userId),
    check(
      'profile_decorations_id_check',
      sql`${table.decorationId} IN ('film_roll', 'instant_frame', 'shutter_mark', 'tape_strip', 'heart_stamp', 'vintage_ticket', 'flower_doodle', 'date_badge', 'corner_bracket', 'prism_arc', 'spark_glint', 'twinkle_halo')`
    ),
    check(
      'profile_decorations_placement_check',
      sql`${table.placement} IN ('banner', 'header')`
    ),
    check(
      'profile_decorations_bounds_check',
      sql`${table.posX} BETWEEN 0 AND 100 AND ${table.posY} BETWEEN 0 AND 100 AND ${table.scale} BETWEEN 50 AND 200 AND ${table.rotation} BETWEEN -45 AND 45 AND ${table.zIndex} BETWEEN 1 AND 10`
    ),
  ]
);

// --- PHASE 13: VIRTUAL PHOTO STUDIO ---

export const studioPresets = pgTable(
  'studio_presets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    environmentId: text('environment_id').notNull(),
    layoutId: text('layout_id').notNull().default('classic_vertical_strip'),
    config: jsonb('config').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('studio_presets_user_updated_idx').on(table.userId, table.updatedAt),
    check(
      'studio_presets_name_len_check',
      sql`char_length(${table.name}) BETWEEN 1 AND 60`
    ),
    check(
      'studio_presets_environment_check',
      sql`${table.environmentId} IN ('neon_studio', 'cozy_room', 'dreamy_pastel', 'vintage_film_room', 'minimal_white_studio', 'sunset_lounge', 'arcade_night', 'seasonal_studio')`
    ),
    check(
      'studio_presets_layout_check',
      sql`${table.layoutId} IN ('classic_vertical_strip', 'two_photo_horizontal', 'three_photo_vertical', 'four_photo_grid', 'four_photo_vertical_strip', 'asymmetric_editorial', 'two_column_collage', 'premium_six_story')`
    ),
  ]
);

// --- PHASE 14: ACTIVITY & SOCIAL FEED ---

export const feedPosts = pgTable(
  'feed_posts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    authorUserId: uuid('author_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    photoId: uuid('photo_id')
      .notNull()
      .references(() => photos.id, { onDelete: 'cascade' }),
    primaryAssetId: uuid('primary_asset_id')
      .notNull()
      .references(() => photoAssets.id, { onDelete: 'cascade' }),
    thumbnailAssetId: uuid('thumbnail_asset_id').references(() => photoAssets.id, {
      onDelete: 'set null',
    }),
    caption: text('caption').notNull().default(''),
    audience: text('audience').notNull().default('connections_only'),
    layoutId: text('layout_id').notNull().default('classic_vertical_strip'),
    captureMode: text('capture_mode').notNull().default('solo'),
    studioEnvironmentId: text('studio_environment_id'),
    moderationStatus: text('moderation_status').notNull().default('active'),
    moderationReason: text('moderation_reason'),
    likeCount: integer('like_count').notNull().default(0),
    commentCount: integer('comment_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => [
    index('feed_posts_created_id_idx').on(table.createdAt, table.id),
    index('feed_posts_author_created_idx').on(table.authorUserId, table.createdAt),
    index('feed_posts_photo_idx').on(table.photoId),
    index('feed_posts_audience_mod_created_idx').on(
      table.audience,
      table.moderationStatus,
      table.createdAt
    ),
    check(
      'feed_posts_audience_check',
      sql`${table.audience} IN ('connections_only', 'everyone', 'only_me')`
    ),
    check(
      'feed_posts_capture_mode_check',
      sql`${table.captureMode} IN ('solo', 'dual')`
    ),
    check(
      'feed_posts_moderation_status_check',
      sql`${table.moderationStatus} IN ('active', 'restricted')`
    ),
    check('feed_posts_caption_len_check', sql`char_length(${table.caption}) <= 500`),
    check('feed_posts_counts_nonneg_check', sql`${table.likeCount} >= 0 AND ${table.commentCount} >= 0`),
  ]
);

export const postReactions = pgTable(
  'post_reactions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    postId: uuid('post_id')
      .notNull()
      .references(() => feedPosts.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reactionType: text('reaction_type').notNull().default('like'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('post_reactions_post_user_unique_idx').on(table.postId, table.userId),
    index('post_reactions_post_created_idx').on(table.postId, table.createdAt),
    index('post_reactions_user_created_idx').on(table.userId, table.createdAt),
    check('post_reactions_type_check', sql`${table.reactionType} IN ('like')`),
  ]
);

export const postComments = pgTable(
  'post_comments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    postId: uuid('post_id')
      .notNull()
      .references(() => feedPosts.id, { onDelete: 'cascade' }),
    authorUserId: uuid('author_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    parentCommentId: uuid('parent_comment_id'),
    bodyText: text('body_text').notNull(),
    moderationStatus: text('moderation_status').notNull().default('active'),
    moderationReason: text('moderation_reason'),
    editedAt: timestamp('edited_at', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('post_comments_post_created_id_idx').on(table.postId, table.createdAt, table.id),
    index('post_comments_author_idx').on(table.authorUserId, table.createdAt),
    check('post_comments_body_len_check', sql`char_length(${table.bodyText}) BETWEEN 1 AND 500`),
    check(
      'post_comments_moderation_status_check',
      sql`${table.moderationStatus} IN ('active', 'restricted')`
    ),
  ]
);

export const feedActivityEvents = pgTable(
  'feed_activity_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    actorUserId: uuid('actor_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(),
    audience: text('audience').notNull().default('connections_only'),
    postId: uuid('post_id').references(() => feedPosts.id, { onDelete: 'cascade' }),
    summaryText: text('summary_text').notNull(),
    metadata: jsonb('metadata')
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('feed_activity_events_actor_created_idx').on(table.actorUserId, table.createdAt),
    index('feed_activity_events_created_id_idx').on(table.createdAt, table.id),
    check(
      'feed_activity_events_type_check',
      sql`${table.eventType} IN ('post_published', 'album_shared', 'profile_updated')`
    ),
    check(
      'feed_activity_events_audience_check',
      sql`${table.audience} IN ('connections_only', 'everyone')`
    ),
    check('feed_activity_events_summary_len_check', sql`char_length(${table.summaryText}) BETWEEN 1 AND 200`),
  ]
);

export const feedNotifications = pgTable(
  'feed_notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    recipientUserId: uuid('recipient_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    actorUserId: uuid('actor_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    notificationType: text('notification_type').notNull(),
    postId: uuid('post_id').references(() => feedPosts.id, { onDelete: 'cascade' }),
    commentId: uuid('comment_id').references(() => postComments.id, { onDelete: 'cascade' }),
    activityEventId: uuid('activity_event_id').references(() => feedActivityEvents.id, {
      onDelete: 'cascade',
    }),
    dedupKey: text('dedup_key').notNull(),
    summaryText: text('summary_text').notNull(),
    isRead: boolean('is_read').notNull().default(false),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('feed_notifications_dedup_key_unique_idx').on(table.dedupKey),
    index('feed_notifications_recipient_read_created_idx').on(
      table.recipientUserId,
      table.isRead,
      table.createdAt
    ),
    index('feed_notifications_actor_idx').on(table.actorUserId),
    check(
      'feed_notifications_no_self_check',
      sql`${table.recipientUserId} <> ${table.actorUserId}`
    ),
    check(
      'feed_notifications_type_check',
      sql`${table.notificationType} IN ('post_liked', 'post_commented', 'comment_replied', 'connection_activity')`
    ),
    check('feed_notifications_summary_len_check', sql`char_length(${table.summaryText}) BETWEEN 1 AND 240`),
  ]
);

// Drizzle ORM Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(profiles, {
    fields: [users.id],
    references: [profiles.userId],
  }),
  privacy: one(privacyPreferences, {
    fields: [users.id],
    references: [privacyPreferences.userId],
  }),
  interests: many(userInterests),
  blocksInitiated: many(blocks, { relationName: 'blocker' }),
  blocksReceived: many(blocks, { relationName: 'blocked' }),
  requestsSent: many(connectionRequests, { relationName: 'requestSender' }),
  requestsReceived: many(connectionRequests, { relationName: 'requestRecipient' }),
  connectionsAsA: many(connections, { relationName: 'connectionA' }),
  connectionsAsB: many(connections, { relationName: 'connectionB' }),
  reportsSubmitted: many(reports, { relationName: 'reporter' }),
  reportsReceived: many(reports, { relationName: 'reportedUser' }),
  sessionsInitiated: many(sessions, { relationName: 'sessionInitiator' }),
  sessionsInvited: many(sessions, { relationName: 'sessionInvitee' }),
  sessionParticipations: many(sessionParticipants),
  photoAssetsOwned: many(photoAssets),
  photosOwned: many(photos, { relationName: 'photoOwner' }),
  sharesSent: many(photoShares, { relationName: 'shareOwner' }),
  sharesReceived: many(photoShares, { relationName: 'shareRecipient' }),
  photoConsents: many(photoConsents),
  studioPresets: many(studioPresets),
}));

export const profilesRelations = relations(profiles, ({ one }) => ({
  user: one(users, {
    fields: [profiles.userId],
    references: [users.id],
  }),
}));

export const privacyPreferencesRelations = relations(privacyPreferences, ({ one }) => ({
  user: one(users, {
    fields: [privacyPreferences.userId],
    references: [users.id],
  }),
}));

export const interestsRelations = relations(interests, ({ many }) => ({
  userInterests: many(userInterests),
}));

export const userInterestsRelations = relations(userInterests, ({ one }) => ({
  user: one(users, {
    fields: [userInterests.userId],
    references: [users.id],
  }),
  interest: one(interests, {
    fields: [userInterests.interestId],
    references: [interests.id],
  }),
}));

export const blocksRelations = relations(blocks, ({ one }) => ({
  blocker: one(users, {
    fields: [blocks.blockerId],
    references: [users.id],
    relationName: 'blocker',
  }),
  blocked: one(users, {
    fields: [blocks.blockedId],
    references: [users.id],
    relationName: 'blocked',
  }),
}));

export const connectionRequestsRelations = relations(connectionRequests, ({ one }) => ({
  sender: one(users, {
    fields: [connectionRequests.senderId],
    references: [users.id],
    relationName: 'requestSender',
  }),
  recipient: one(users, {
    fields: [connectionRequests.recipientId],
    references: [users.id],
    relationName: 'requestRecipient',
  }),
}));

export const connectionsRelations = relations(connections, ({ one }) => ({
  userA: one(users, {
    fields: [connections.userAId],
    references: [users.id],
    relationName: 'connectionA',
  }),
  userB: one(users, {
    fields: [connections.userBId],
    references: [users.id],
    relationName: 'connectionB',
  }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  reporter: one(users, {
    fields: [reports.reporterId],
    references: [users.id],
    relationName: 'reporter',
  }),
  reportedUser: one(users, {
    fields: [reports.reportedUserId],
    references: [users.id],
    relationName: 'reportedUser',
  }),
}));

export const sessionsRelations = relations(sessions, ({ one, many }) => ({
  initiator: one(users, {
    fields: [sessions.initiatorId],
    references: [users.id],
    relationName: 'sessionInitiator',
  }),
  invitee: one(users, {
    fields: [sessions.inviteeId],
    references: [users.id],
    relationName: 'sessionInvitee',
  }),
  invitation: one(sessionInvitations, {
    fields: [sessions.id],
    references: [sessionInvitations.sessionId],
  }),
  participants: many(sessionParticipants),
  events: many(sessionEvents),
}));

export const sessionInvitationsRelations = relations(sessionInvitations, ({ one }) => ({
  session: one(sessions, {
    fields: [sessionInvitations.sessionId],
    references: [sessions.id],
  }),
  sender: one(users, {
    fields: [sessionInvitations.senderId],
    references: [users.id],
  }),
  recipient: one(users, {
    fields: [sessionInvitations.recipientId],
    references: [users.id],
  }),
}));

export const sessionParticipantsRelations = relations(sessionParticipants, ({ one }) => ({
  session: one(sessions, {
    fields: [sessionParticipants.sessionId],
    references: [sessions.id],
  }),
  user: one(users, {
    fields: [sessionParticipants.userId],
    references: [users.id],
  }),
}));

export const sessionEventsRelations = relations(sessionEvents, ({ one }) => ({
  session: one(sessions, {
    fields: [sessionEvents.sessionId],
    references: [sessions.id],
  }),
  actor: one(users, {
    fields: [sessionEvents.actorUserId],
    references: [users.id],
  }),
}));

export const photoAssetsRelations = relations(photoAssets, ({ one }) => ({
  owner: one(users, {
    fields: [photoAssets.ownerUserId],
    references: [users.id],
  }),
}));

export const photosRelations = relations(photos, ({ one, many }) => ({
  owner: one(users, {
    fields: [photos.ownerUserId],
    references: [users.id],
    relationName: 'photoOwner',
  }),
  coParticipant: one(users, {
    fields: [photos.coParticipantUserId],
    references: [users.id],
  }),
  session: one(sessions, {
    fields: [photos.sessionId],
    references: [sessions.id],
  }),
  primaryAsset: one(photoAssets, {
    fields: [photos.primaryAssetId],
    references: [photoAssets.id],
  }),
  thumbnailAsset: one(photoAssets, {
    fields: [photos.thumbnailAssetId],
    references: [photoAssets.id],
  }),
  shares: many(photoShares),
  consents: many(photoConsents),
}));

export const photoSharesRelations = relations(photoShares, ({ one, many }) => ({
  photo: one(photos, {
    fields: [photoShares.photoId],
    references: [photos.id],
  }),
  owner: one(users, {
    fields: [photoShares.ownerUserId],
    references: [users.id],
    relationName: 'shareOwner',
  }),
  recipient: one(users, {
    fields: [photoShares.recipientUserId],
    references: [users.id],
    relationName: 'shareRecipient',
  }),
  coParticipant: one(users, {
    fields: [photoShares.coParticipantUserId],
    references: [users.id],
  }),
  consents: many(photoConsents),
}));

export const photoConsentsRelations = relations(photoConsents, ({ one }) => ({
  photo: one(photos, {
    fields: [photoConsents.photoId],
    references: [photos.id],
  }),
  share: one(photoShares, {
    fields: [photoConsents.shareId],
    references: [photoShares.id],
  }),
  actor: one(users, {
    fields: [photoConsents.actorUserId],
    references: [users.id],
  }),
}));

export const moderationActionsRelations = relations(moderationActions, ({ one }) => ({
  report: one(reports, {
    fields: [moderationActions.reportId],
    references: [reports.id],
  }),
  targetUser: one(users, {
    fields: [moderationActions.targetUserId],
    references: [users.id],
  }),
  moderator: one(users, {
    fields: [moderationActions.moderatorId],
    references: [users.id],
  }),
}));

export const safetyAuditEventsRelations = relations(safetyAuditEvents, ({ one }) => ({
  actor: one(users, {
    fields: [safetyAuditEvents.actorUserId],
    references: [users.id],
  }),
  targetUser: one(users, {
    fields: [safetyAuditEvents.targetUserId],
    references: [users.id],
  }),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  userA: one(users, {
    fields: [conversations.userAId],
    references: [users.id],
  }),
  userB: one(users, {
    fields: [conversations.userBId],
    references: [users.id],
  }),
  participants: many(conversationParticipants),
  messages: many(messages),
  requests: many(messageRequests),
}));

export const conversationParticipantsRelations = relations(conversationParticipants, ({ one }) => ({
  conversation: one(conversations, {
    fields: [conversationParticipants.conversationId],
    references: [conversations.id],
  }),
  user: one(users, {
    fields: [conversationParticipants.userId],
    references: [users.id],
  }),
}));

export const messageRequestsRelations = relations(messageRequests, ({ one }) => ({
  sender: one(users, {
    fields: [messageRequests.senderId],
    references: [users.id],
  }),
  recipient: one(users, {
    fields: [messageRequests.recipientId],
    references: [users.id],
  }),
  conversation: one(conversations, {
    fields: [messageRequests.conversationId],
    references: [conversations.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one, many }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
  sender: one(users, {
    fields: [messages.senderId],
    references: [users.id],
  }),
  reactions: many(messageReactions),
  attachments: many(messageAttachments),
}));

export const messageReactionsRelations = relations(messageReactions, ({ one }) => ({
  message: one(messages, {
    fields: [messageReactions.messageId],
    references: [messages.id],
  }),
  user: one(users, {
    fields: [messageReactions.userId],
    references: [users.id],
  }),
}));

export const messageAttachmentsRelations = relations(messageAttachments, ({ one }) => ({
  message: one(messages, {
    fields: [messageAttachments.messageId],
    references: [messages.id],
  }),
  photo: one(photos, {
    fields: [messageAttachments.photoId],
    references: [photos.id],
  }),
  asset: one(photoAssets, {
    fields: [messageAttachments.assetId],
    references: [photoAssets.id],
  }),
  owner: one(users, {
    fields: [messageAttachments.ownerUserId],
    references: [users.id],
  }),
}));

export const profileCustomizationsRelations = relations(profileCustomizations, ({ one }) => ({
  user: one(users, {
    fields: [profileCustomizations.userId],
    references: [users.id],
  }),
  bannerAsset: one(photoAssets, {
    fields: [profileCustomizations.bannerAssetId],
    references: [photoAssets.id],
  }),
}));

export const profileWidgetsRelations = relations(profileWidgets, ({ one }) => ({
  user: one(users, {
    fields: [profileWidgets.userId],
    references: [users.id],
  }),
}));

export const profileFeaturedItemsRelations = relations(profileFeaturedItems, ({ one }) => ({
  user: one(users, {
    fields: [profileFeaturedItems.userId],
    references: [users.id],
  }),
  photo: one(photos, {
    fields: [profileFeaturedItems.photoId],
    references: [photos.id],
  }),
}));

export const profileDecorationsRelations = relations(profileDecorations, ({ one }) => ({
  user: one(users, {
    fields: [profileDecorations.userId],
    references: [users.id],
  }),
}));

export const feedPostsRelations = relations(feedPosts, ({ one, many }) => ({
  author: one(users, {
    fields: [feedPosts.authorUserId],
    references: [users.id],
  }),
  photo: one(photos, {
    fields: [feedPosts.photoId],
    references: [photos.id],
  }),
  reactions: many(postReactions),
  comments: many(postComments),
}));

export const postReactionsRelations = relations(postReactions, ({ one }) => ({
  post: one(feedPosts, {
    fields: [postReactions.postId],
    references: [feedPosts.id],
  }),
  user: one(users, {
    fields: [postReactions.userId],
    references: [users.id],
  }),
}));

export const postCommentsRelations = relations(postComments, ({ one }) => ({
  post: one(feedPosts, {
    fields: [postComments.postId],
    references: [feedPosts.id],
  }),
  author: one(users, {
    fields: [postComments.authorUserId],
    references: [users.id],
  }),
}));

export const feedActivityEventsRelations = relations(feedActivityEvents, ({ one }) => ({
  actor: one(users, {
    fields: [feedActivityEvents.actorUserId],
    references: [users.id],
  }),
  post: one(feedPosts, {
    fields: [feedActivityEvents.postId],
    references: [feedPosts.id],
  }),
}));

export const feedNotificationsRelations = relations(feedNotifications, ({ one }) => ({
  recipient: one(users, {
    fields: [feedNotifications.recipientUserId],
    references: [users.id],
  }),
  actor: one(users, {
    fields: [feedNotifications.actorUserId],
    references: [users.id],
  }),
  post: one(feedPosts, {
    fields: [feedNotifications.postId],
    references: [feedPosts.id],
  }),
}));



