import { and, desc, eq, inArray, isNull, lt, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  blocks,
  connections,
  conversations,
  feedPosts,
  messageAttachments,
  messages,
  photoAssets,
  photoCleanupJobs,
  photoConsents,
  photoShares,
  photos,
  privacyPreferences,
  profileCustomizations,
  profileFeaturedItems,
  profiles,
  sessions,
  users,
} from './schema.ts';
import { DomainError } from './repository.ts';
import { canonicalConnectionPair } from '../lib/discovery.ts';
import {
  canViewerSeeFeaturedAudience,
  isPhotoEligibleForProfileFeaturing,
  type FeaturedAudience,
} from '../lib/profile-customization.ts';
import { canViewerSeeFeedPost, type FeedAudience } from '../lib/feed.ts';
import { isDualPhotoConsentApproved } from './feed-repository.ts';
import {
  DEFAULT_MAX_UPLOAD_BYTES,
  MAX_SOURCE_FRAMES_PER_PHOTO,
  computePhotoExpiryDate,
  decodeGalleryCursor,
  encodeGalleryCursor,
  evaluateDeletionTransition,
  evaluatePhotoReadAccess,
  evaluateShareTransition,
  generatePrivateStorageKey,
  inspectAndValidateImageBuffer,
  validateEditRecipePayload,
  validatePhotoMetadata,
  validateShareNote,
  type AllowedMediaMimeType,
  type MediaAssetCategory,
  type PhotoCaptureMode,
  type PhotoConsentDecision,
  type PhotoDeletionStatus,
  type PhotoMediaCategory,
  type PhotoShareStatus,
} from '../lib/gallery.ts';
import {
  StorageNotConfiguredError,
  StorageObjectNotFoundError,
  StorageOperationError,
  type ConcreteStorageProviderId,
  type MediaStorageAdapter,
} from '../server/storage/types.ts';
import { validateUsername } from '../lib/validation.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface GalleryUserSummary {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface PhotoAssetSummary {
  id: string;
  mediaCategory: MediaAssetCategory;
  mimeType: AllowedMediaMimeType;
  byteSize: number;
  width: number;
  height: number;
  storageProvider: ConcreteStorageProviderId;
  createdAt: string;
}

export interface PhotoShareView {
  shareId: string;
  photoId: string;
  status: PhotoShareStatus;
  requiresDualConsent: boolean;
  note: string;
  owner: GalleryUserSummary;
  recipient: GalleryUserSummary;
  coParticipant: GalleryUserSummary | null;
  sharedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  consents: Array<{
    consentType: string;
    actorUserId: string;
    decision: PhotoConsentDecision;
    decidedAt: string | null;
  }>;
}

export interface OwnedPhotoListItem {
  id: string;
  ownerUserId: string;
  sessionId: string | null;
  coParticipant: GalleryUserSummary | null;
  captureMode: PhotoCaptureMode;
  mediaCategory: PhotoMediaCategory;
  layoutId: string;
  title: string;
  caption: string;
  collectionName: string;
  isFavorite: boolean;
  hasEditRecipe: boolean;
  primaryAsset: PhotoAssetSummary;
  thumbnailAssetId: string | null;
  sourceAssetCount: number;
  activeShareCount: number;
  pendingShareCount: number;
  moderationStatus?: 'active' | 'restricted';
  moderationReason?: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthorizedPhotoDetailView extends OwnedPhotoListItem {
  accessRole: 'owner' | 'shared_recipient';
  owner: GalleryUserSummary;
  editRecipe: Record<string, unknown> | null;
  sourceAssets: PhotoAssetSummary[];
  shares: PhotoShareView[];
  recipientShare?: {
    shareId: string;
    sharedAt: string | null;
    note: string;
    requiresDualConsent: boolean;
  };
}

export interface SharedWithMeItem {
  shareId: string;
  photoId: string;
  status: PhotoShareStatus;
  requiresDualConsent: boolean;
  note: string;
  sharedAt: string | null;
  createdAt: string;
  owner: GalleryUserSummary;
  coParticipant: GalleryUserSummary | null;
  photo: {
    id: string;
    title: string;
    caption: string;
    layoutId: string;
    captureMode: PhotoCaptureMode;
    mediaCategory: PhotoMediaCategory;
    primaryAsset: PhotoAssetSummary;
    thumbnailAssetId: string | null;
    createdAt: string;
  };
}

export interface PendingConsentRequestView {
  shareId: string;
  photoId: string;
  consentType: 'recipient_share_consent' | 'co_participant_share_consent';
  owner: GalleryUserSummary;
  recipient: GalleryUserSummary;
  coParticipant: GalleryUserSummary | null;
  note: string;
  photoTitle: string;
  layoutId: string;
  captureMode: PhotoCaptureMode;
  photoCreatedAt: string;
  createdAt: string;
}

export interface SavePhotoUploadInput {
  ownerUserId: string;
  sessionId?: string | null;
  coParticipantUserId?: string | null;
  title?: string;
  caption?: string;
  collectionName?: string;
  layoutId: string;
  captureMode: PhotoCaptureMode;
  mediaCategory: PhotoMediaCategory;
  editRecipe?: Record<string, unknown> | null;
  idempotencyKey?: string | null;
  confirmSaveConsent: boolean;
  primaryFile: { buffer: Buffer; declaredMime?: string };
  thumbnailFile?: { buffer: Buffer; declaredMime?: string } | null;
  sourceFiles?: Array<{ buffer: Buffer; declaredMime?: string }>;
  maxUploadBytes?: number;
}

function wrapGalleryDbError(message: string, error: unknown): never {
  if (error instanceof DomainError) {
    throw error;
  }
  if (error instanceof StorageNotConfiguredError) {
    throw new DomainError(503, 'STORAGE_NOT_CONFIGURED', error.message, { cause: error });
  }
  if (error instanceof StorageOperationError) {
    throw new DomainError(
      502,
      'STORAGE_UNAVAILABLE',
      'Private photo storage is temporarily unavailable. Your photo was not partially saved; please retry.',
      { cause: error }
    );
  }
  if (error instanceof StorageObjectNotFoundError) {
    throw new DomainError(404, 'MEDIA_OBJECT_NOT_FOUND', 'The requested media file is no longer available.', {
      cause: error,
    });
  }
  console.error(message, error);
  throw new DomainError(
    500,
    'GALLERY_ERROR',
    'Unable to complete your photo gallery request right now. Please try again.',
    { cause: error }
  );
}

async function fetchUserSummaries(userIds: string[]): Promise<Map<string, GalleryUserSummary>> {
  const unique = Array.from(new Set(userIds.filter((id) => UUID_RE.test(id))));
  const map = new Map<string, GalleryUserSummary>();
  if (unique.length === 0) return map;

  const rows = await db
    .select({
      userId: profiles.userId,
      username: profiles.username,
      displayName: profiles.displayName,
      avatarUrl: profiles.avatarUrl,
    })
    .from(profiles)
    .where(inArray(profiles.userId, unique));

  for (const row of rows) {
    map.set(row.userId, {
      userId: row.userId,
      username: row.username,
      displayName: row.displayName,
      avatarUrl: row.avatarUrl,
    });
  }
  return map;
}

function fallbackUserSummary(userId: string): GalleryUserSummary {
  return {
    userId,
    username: 'former_member',
    displayName: 'Former Member',
    avatarUrl: null,
  };
}

async function isBlockedBetween(userAId: string, userBId: string): Promise<boolean> {
  if (userAId === userBId) return false;
  const rows = await db
    .select({ id: blocks.id })
    .from(blocks)
    .where(
      or(
        and(eq(blocks.blockerId, userAId), eq(blocks.blockedId, userBId)),
        and(eq(blocks.blockerId, userBId), eq(blocks.blockedId, userAId))
      )
    )
    .limit(1);
  return rows.length > 0;
}

async function areMutuallyConnected(userAId: string, userBId: string): Promise<boolean> {
  const pair = canonicalConnectionPair(userAId, userBId);
  const rows = await db
    .select({ id: connections.id })
    .from(connections)
    .where(and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId)))
    .limit(1);
  return rows.length > 0;
}

function mapAssetSummary(row: typeof photoAssets.$inferSelect): PhotoAssetSummary {
  return {
    id: row.id,
    mediaCategory: row.mediaCategory as MediaAssetCategory,
    mimeType: row.mimeType as AllowedMediaMimeType,
    byteSize: row.byteSize,
    width: row.width,
    height: row.height,
    storageProvider: row.storageProvider as ConcreteStorageProviderId,
    createdAt: row.createdAt.toISOString(),
  };
}

async function recordCleanupJob(
  storageProvider: string,
  storageKey: string,
  reason: 'upload_rollback' | 'photo_delete' | 'account_delete' | 'retention_expired',
  lastError: string
) {
  try {
    await db.insert(photoCleanupJobs).values({
      storageProvider,
      storageKey,
      reason,
      attempts: 1,
      lastError: lastError.slice(0, 500),
      status: 'pending',
    });
  } catch (err) {
    console.error('Failed to persist photo cleanup job record:', err);
  }
}

/**
 * Validates and uploads a capture or edited composition to private object storage,
 * verifies upload completion, and transactionally persists metadata + owner save consent.
 * Automatically rolls back & cleans up storage objects on any partial failure.
 */
export async function savePhotoWithMedia(
  input: SavePhotoUploadInput,
  storage: MediaStorageAdapter
): Promise<{ photo: AuthorizedPhotoDetailView; deduplicated: boolean }> {
  if (!input.confirmSaveConsent) {
    throw new DomainError(
      400,
      'SAVE_CONSENT_REQUIRED',
      'Explicit confirmation is required before saving photos to your private gallery.'
    );
  }

  const health = storage.healthStatus();
  if (
    !health.configured ||
    (health.provider !== 'supabase' &&
      health.provider !== 'gcs' &&
      health.provider !== 'local_private')
  ) {
    throw new DomainError(503, 'STORAGE_NOT_CONFIGURED', health.notice);
  }

  const metaCheck = validatePhotoMetadata({
    title: input.title,
    caption: input.caption,
    collectionName: input.collectionName,
    layoutId: input.layoutId,
    captureMode: input.captureMode,
    mediaCategory: input.mediaCategory,
    idempotencyKey: input.idempotencyKey,
  });
  if (!metaCheck.valid || !metaCheck.value) {
    throw new DomainError(400, 'INVALID_PHOTO_METADATA', metaCheck.error ?? 'Invalid photo metadata.');
  }
  const meta = metaCheck.value;

  const recipeCheck = validateEditRecipePayload(input.editRecipe);
  if (!recipeCheck.valid) {
    throw new DomainError(400, 'INVALID_EDIT_RECIPE', recipeCheck.error ?? 'Invalid edit recipe.');
  }

  // Idempotency check: prevent duplicate uploads on client retry
  if (meta.idempotencyKey) {
    const [existing] = await db
      .select({ id: photos.id, deletionStatus: photos.deletionStatus })
      .from(photos)
      .where(
        and(
          eq(photos.ownerUserId, input.ownerUserId),
          eq(photos.idempotencyKey, meta.idempotencyKey)
        )
      )
      .limit(1);

    if (existing && existing.deletionStatus === 'active') {
      const detail = await getAuthorizedPhotoDetail(input.ownerUserId, existing.id);
      return { photo: detail, deduplicated: true };
    }
  }

  // Verify session ownership & derive authoritative coParticipantUserId
  let verifiedSessionId: string | null = null;
  let verifiedCoParticipantId: string | null = null;

  if (input.sessionId) {
    if (!UUID_RE.test(input.sessionId)) {
      throw new DomainError(400, 'INVALID_SESSION_ID', 'Invalid session identifier.');
    }
    const [sessionRow] = await db
      .select({
        id: sessions.id,
        initiatorId: sessions.initiatorId,
        inviteeId: sessions.inviteeId,
      })
      .from(sessions)
      .where(eq(sessions.id, input.sessionId))
      .limit(1);

    if (
      !sessionRow ||
      (sessionRow.initiatorId !== input.ownerUserId && sessionRow.inviteeId !== input.ownerUserId)
    ) {
      throw new DomainError(
        403,
        'SESSION_OWNERSHIP_DENIED',
        'You can only attach photos to sessions you participated in.'
      );
    }
    verifiedSessionId = sessionRow.id;
    verifiedCoParticipantId =
      sessionRow.initiatorId === input.ownerUserId ? sessionRow.inviteeId : sessionRow.initiatorId;
  } else if (input.coParticipantUserId) {
    if (!UUID_RE.test(input.coParticipantUserId) || input.coParticipantUserId === input.ownerUserId) {
      throw new DomainError(400, 'INVALID_COPARTICIPANT', 'Invalid co-participant user.');
    }
    const connected = await areMutuallyConnected(input.ownerUserId, input.coParticipantUserId);
    if (!connected) {
      throw new DomainError(
        403,
        'NOT_CONNECTED',
        'Co-participant attribution requires an active mutual connection or verified session.'
      );
    }
    verifiedCoParticipantId = input.coParticipantUserId;
  }

  // Validate primary, optional thumbnail, and optional source capture buffers (magic bytes + dimensions)
  const maxBytes = input.maxUploadBytes ?? DEFAULT_MAX_UPLOAD_BYTES;
  const primaryCheck = inspectAndValidateImageBuffer(input.primaryFile.buffer, {
    declaredMime: input.primaryFile.declaredMime,
    maxBytes,
  });
  if (!primaryCheck.valid || !primaryCheck.detectedMime) {
    throw new DomainError(400, 'INVALID_PRIMARY_IMAGE', primaryCheck.error ?? 'Invalid primary image.');
  }

  let thumbCheck: ReturnType<typeof inspectAndValidateImageBuffer> | null = null;
  if (input.thumbnailFile) {
    thumbCheck = inspectAndValidateImageBuffer(input.thumbnailFile.buffer, {
      declaredMime: input.thumbnailFile.declaredMime,
      maxBytes: Math.min(maxBytes, 2 * 1024 * 1024),
    });
    if (!thumbCheck.valid || !thumbCheck.detectedMime) {
      throw new DomainError(
        400,
        'INVALID_THUMBNAIL_IMAGE',
        thumbCheck.error ?? 'Invalid thumbnail image.'
      );
    }
  }

  const sourceFiles = (input.sourceFiles ?? []).slice(0, MAX_SOURCE_FRAMES_PER_PHOTO);
  const validatedSources: Array<{
    buffer: Buffer;
    detectedMime: AllowedMediaMimeType;
    width: number;
    height: number;
    byteSize: number;
    sha256: string;
  }> = [];

  for (let i = 0; i < sourceFiles.length; i += 1) {
    const srcCheck = inspectAndValidateImageBuffer(sourceFiles[i].buffer, {
      declaredMime: sourceFiles[i].declaredMime,
      maxBytes,
    });
    if (!srcCheck.valid || !srcCheck.detectedMime) {
      throw new DomainError(
        400,
        'INVALID_SOURCE_IMAGE',
        `Source frame ${i + 1}: ${srcCheck.error ?? 'Invalid image.'}`
      );
    }
    validatedSources.push({
      buffer: sourceFiles[i].buffer,
      detectedMime: srcCheck.detectedMime,
      width: srcCheck.width!,
      height: srcCheck.height!,
      byteSize: srcCheck.byteSize!,
      sha256: srcCheck.sha256!,
    });
  }

  // Upload objects to private storage and track keys for atomic rollback on any error
  const uploadedKeys: Array<{ provider: ConcreteStorageProviderId; key: string }> = [];

  try {
    const primaryKey = generatePrivateStorageKey({
      ownerUserId: input.ownerUserId,
      mediaCategory: meta.mediaCategory,
      mimeType: primaryCheck.detectedMime,
    });
    const primaryStored = await storage.putPrivateObject({
      storageKey: primaryKey,
      buffer: input.primaryFile.buffer,
      mimeType: primaryCheck.detectedMime,
      sha256: primaryCheck.sha256!,
      ownerUserId: input.ownerUserId,
      mediaCategory: meta.mediaCategory,
    });
    uploadedKeys.push({ provider: primaryStored.provider, key: primaryKey });

    // Confirm upload completion via head metadata check before persisting DB record
    const verifiedHead = await storage.headPrivateObject(primaryKey);
    if (!verifiedHead || verifiedHead.byteSize !== primaryCheck.byteSize) {
      throw new DomainError(
        502,
        'UPLOAD_VERIFICATION_FAILED',
        'Uploaded image could not be verified in private storage. Please retry.'
      );
    }

    let thumbStored: { key: string; provider: ConcreteStorageProviderId } | null = null;
    if (input.thumbnailFile && thumbCheck?.valid && thumbCheck.detectedMime) {
      const thumbKey = generatePrivateStorageKey({
        ownerUserId: input.ownerUserId,
        mediaCategory: 'thumbnail',
        mimeType: thumbCheck.detectedMime,
      });
      const res = await storage.putPrivateObject({
        storageKey: thumbKey,
        buffer: input.thumbnailFile.buffer,
        mimeType: thumbCheck.detectedMime,
        sha256: thumbCheck.sha256!,
        ownerUserId: input.ownerUserId,
        mediaCategory: 'thumbnail',
      });
      uploadedKeys.push({ provider: res.provider, key: thumbKey });
      thumbStored = { key: thumbKey, provider: res.provider };
    }

    const uploadedSources: Array<{
      key: string;
      provider: ConcreteStorageProviderId;
      mimeType: AllowedMediaMimeType;
      byteSize: number;
      width: number;
      height: number;
      sha256: string;
    }> = [];

    for (const src of validatedSources) {
      const srcKey = generatePrivateStorageKey({
        ownerUserId: input.ownerUserId,
        mediaCategory: 'original_capture',
        mimeType: src.detectedMime,
      });
      const res = await storage.putPrivateObject({
        storageKey: srcKey,
        buffer: src.buffer,
        mimeType: src.detectedMime,
        sha256: src.sha256,
        ownerUserId: input.ownerUserId,
        mediaCategory: 'original_capture',
      });
      uploadedKeys.push({ provider: res.provider, key: srcKey });
      uploadedSources.push({
        key: srcKey,
        provider: res.provider,
        mimeType: src.detectedMime,
        byteSize: src.byteSize,
        width: src.width,
        height: src.height,
        sha256: src.sha256,
      });
    }

    // Persist metadata & owner save consent transactionally
    const createdPhotoId = await db.transaction(async (tx) => {
      const [privacyRow] = await tx
        .select({ photoRetentionDays: privacyPreferences.photoRetentionDays })
        .from(privacyPreferences)
        .where(eq(privacyPreferences.userId, input.ownerUserId))
        .limit(1);

      const expiresAt = computePhotoExpiryDate(privacyRow?.photoRetentionDays ?? null);

      const [primaryAssetRow] = await tx
        .insert(photoAssets)
        .values({
          ownerUserId: input.ownerUserId,
          mediaCategory: meta.mediaCategory,
          status: 'uploaded',
          mimeType: primaryCheck.detectedMime!,
          byteSize: primaryCheck.byteSize!,
          width: primaryCheck.width!,
          height: primaryCheck.height!,
          storageProvider: primaryStored.provider,
          storageKey: primaryKey,
          checksumSha256: primaryCheck.sha256!,
        })
        .returning({ id: photoAssets.id });

      let thumbnailAssetId: string | null = null;
      if (thumbStored && thumbCheck?.valid) {
        const [thumbRow] = await tx
          .insert(photoAssets)
          .values({
            ownerUserId: input.ownerUserId,
            mediaCategory: 'thumbnail',
            status: 'uploaded',
            mimeType: thumbCheck.detectedMime!,
            byteSize: thumbCheck.byteSize!,
            width: thumbCheck.width!,
            height: thumbCheck.height!,
            storageProvider: thumbStored.provider,
            storageKey: thumbStored.key,
            checksumSha256: thumbCheck.sha256!,
          })
          .returning({ id: photoAssets.id });
        thumbnailAssetId = thumbRow.id;
      }

      const sourceAssetIds: string[] = [];
      for (const src of uploadedSources) {
        const [srcRow] = await tx
          .insert(photoAssets)
          .values({
            ownerUserId: input.ownerUserId,
            mediaCategory: 'original_capture',
            status: 'uploaded',
            mimeType: src.mimeType,
            byteSize: src.byteSize,
            width: src.width,
            height: src.height,
            storageProvider: src.provider,
            storageKey: src.key,
            checksumSha256: src.sha256,
          })
          .returning({ id: photoAssets.id });
        sourceAssetIds.push(srcRow.id);
      }

      const [photoRow] = await tx
        .insert(photos)
        .values({
          ownerUserId: input.ownerUserId,
          sessionId: verifiedSessionId,
          coParticipantUserId: verifiedCoParticipantId,
          captureMode: meta.captureMode,
          mediaCategory: meta.mediaCategory,
          layoutId: meta.layoutId,
          title: meta.title,
          caption: meta.caption,
          primaryAssetId: primaryAssetRow.id,
          thumbnailAssetId,
          sourceAssetIds,
          editRecipe: recipeCheck.recipe,
          collectionName: meta.collectionName,
          idempotencyKey: meta.idempotencyKey,
          deletionStatus: 'active',
          expiresAt,
        })
        .returning({ id: photos.id });

      await tx.insert(photoConsents).values({
        photoId: photoRow.id,
        shareId: null,
        consentType: 'owner_save',
        actorUserId: input.ownerUserId,
        intendedRecipientUserId: null,
        decision: 'approved',
        decidedAt: new Date(),
      });

      return photoRow.id;
    });

    const detail = await getAuthorizedPhotoDetail(input.ownerUserId, createdPhotoId);
    return { photo: detail, deduplicated: false };
  } catch (error) {
    // Clean up any storage objects uploaded before failure to prevent orphans
    for (const item of uploadedKeys) {
      try {
        await storage.deletePrivateObject(item.key);
      } catch (cleanupErr) {
        await recordCleanupJob(
          item.provider,
          item.key,
          'upload_rollback',
          cleanupErr instanceof Error ? cleanupErr.message : 'Rollback delete failed'
        );
      }
    }

    // Handle concurrent idempotency race gracefully
    const pgErr = error as { code?: string; cause?: { code?: string } } | null;
    if (meta.idempotencyKey && (pgErr?.code === '23505' || pgErr?.cause?.code === '23505')) {
      const [existing] = await db
        .select({ id: photos.id })
        .from(photos)
        .where(
          and(
            eq(photos.ownerUserId, input.ownerUserId),
            eq(photos.idempotencyKey, meta.idempotencyKey),
            eq(photos.deletionStatus, 'active')
          )
        )
        .limit(1);
      if (existing) {
        const detail = await getAuthorizedPhotoDetail(input.ownerUserId, existing.id);
        return { photo: detail, deduplicated: true };
      }
    }

    wrapGalleryDbError('Failed to save private photo:', error);
  }
}

export async function listOwnedPhotos(
  ownerUserId: string,
  options?: {
    filter?: 'all' | 'sessions' | 'favorites' | 'edited';
    collectionName?: string;
    limit?: number;
    cursor?: string;
  }
): Promise<{
  items: OwnedPhotoListItem[];
  nextCursor: string | null;
  collections: Array<{ name: string; count: number }>;
  totalActiveCount: number;
}> {
  try {
    const limit = Math.max(1, Math.min(48, options?.limit ?? 18));
    const decodedCursor = decodeGalleryCursor(options?.cursor);

    const baseConditions = [
      eq(photos.ownerUserId, ownerUserId),
      eq(photos.deletionStatus, 'active'),
    ];

    const queryConditions = [...baseConditions];
    if (options?.filter === 'favorites') {
      queryConditions.push(eq(photos.isFavorite, true));
    } else if (options?.filter === 'sessions') {
      queryConditions.push(or(eq(photos.captureMode, 'dual'), sql`${photos.sessionId} IS NOT NULL`)!);
    } else if (options?.filter === 'edited') {
      queryConditions.push(eq(photos.mediaCategory, 'edited_composition'));
    }

    if (options?.collectionName && options.collectionName !== 'ALL') {
      queryConditions.push(eq(photos.collectionName, options.collectionName));
    }

    if (decodedCursor) {
      const cursorDate = new Date(decodedCursor.createdAt);
      queryConditions.push(
        or(
          lt(photos.createdAt, cursorDate),
          and(eq(photos.createdAt, cursorDate), lt(photos.id, decodedCursor.id))
        )!
      );
    }

    // Fetch collection counts and paginated photo rows in parallel
    const [allOwnedMeta, rows] = await Promise.all([
      db
        .select({
          collectionName: photos.collectionName,
        })
        .from(photos)
        .where(and(...baseConditions)),
      db
        .select()
        .from(photos)
        .where(and(...queryConditions))
        .orderBy(desc(photos.createdAt), desc(photos.id))
        .limit(limit + 1),
    ]);

    const collectionCounts = new Map<string, number>();
    for (const row of allOwnedMeta) {
      collectionCounts.set(row.collectionName, (collectionCounts.get(row.collectionName) ?? 0) + 1);
    }
    const collections = Array.from(collectionCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => (a.name === 'Unsorted' ? -1 : b.name === 'Unsorted' ? 1 : a.name.localeCompare(b.name)));

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;

    const primaryAssetIds = pageRows.map((r) => r.primaryAssetId);
    const photoIds = pageRows.map((r) => r.id);
    const coParticipantIds = pageRows
      .map((r) => r.coParticipantUserId)
      .filter((id): id is string => Boolean(id));

    // Fetch assets, share summaries, and co-participants concurrently
    const [assetRows, shareRows, userMap] = await Promise.all([
      primaryAssetIds.length > 0
        ? db.select().from(photoAssets).where(inArray(photoAssets.id, primaryAssetIds))
        : Promise.resolve([]),
      photoIds.length > 0
        ? db
            .select({
              photoId: photoShares.photoId,
              status: photoShares.status,
            })
            .from(photoShares)
            .where(inArray(photoShares.photoId, photoIds))
        : Promise.resolve([]),
      fetchUserSummaries(coParticipantIds),
    ]);

    const assetMap = new Map(assetRows.map((a) => [a.id, a]));

    const activeShareCounts = new Map<string, number>();
    const pendingShareCounts = new Map<string, number>();
    for (const s of shareRows) {
      if (s.status === 'active') {
        activeShareCounts.set(s.photoId, (activeShareCounts.get(s.photoId) ?? 0) + 1);
      } else if (s.status === 'pending_consent') {
        pendingShareCounts.set(s.photoId, (pendingShareCounts.get(s.photoId) ?? 0) + 1);
      }
    }

    const items: OwnedPhotoListItem[] = [];
    for (const row of pageRows) {
      const primaryAsset = assetMap.get(row.primaryAssetId);
      if (!primaryAsset) continue;
      items.push({
        id: row.id,
        ownerUserId: row.ownerUserId,
        sessionId: row.sessionId,
        coParticipant: row.coParticipantUserId
          ? userMap.get(row.coParticipantUserId) ?? fallbackUserSummary(row.coParticipantUserId)
          : null,
        captureMode: row.captureMode as PhotoCaptureMode,
        mediaCategory: row.mediaCategory as PhotoMediaCategory,
        layoutId: row.layoutId,
        title: row.title,
        caption: row.caption,
        collectionName: row.collectionName,
        isFavorite: row.isFavorite,
        hasEditRecipe: row.editRecipe !== null,
        primaryAsset: mapAssetSummary(primaryAsset),
        thumbnailAssetId: row.thumbnailAssetId,
        sourceAssetCount: row.sourceAssetIds.length,
        activeShareCount: activeShareCounts.get(row.id) ?? 0,
        pendingShareCount: pendingShareCounts.get(row.id) ?? 0,
        moderationStatus: row.moderationStatus as 'active' | 'restricted',
        moderationReason: row.moderationReason ?? null,
        expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      });
    }

    const last = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && last
        ? encodeGalleryCursor({ createdAt: last.createdAt.toISOString(), id: last.id })
        : null;

    return {
      items,
      nextCursor,
      collections,
      totalActiveCount: allOwnedMeta.length,
    };
  } catch (error) {
    wrapGalleryDbError('Failed to list owned photos:', error);
  }
}

export async function getAuthorizedPhotoDetail(
  viewerUserId: string,
  photoId: string
): Promise<AuthorizedPhotoDetailView> {
  if (!UUID_RE.test(photoId)) {
    throw new DomainError(404, 'PHOTO_NOT_FOUND', 'Photo not found.');
  }
  try {
    const [photo] = await db.select().from(photos).where(eq(photos.id, photoId)).limit(1);
    if (!photo) {
      throw new DomainError(404, 'PHOTO_NOT_FOUND', 'Photo not found.');
    }

    const isOwner = photo.ownerUserId === viewerUserId;
    let viewerShareRow: typeof photoShares.$inferSelect | null = null;
    let blocked = false;

    if (!isOwner) {
      blocked = await isBlockedBetween(viewerUserId, photo.ownerUserId);
      if (!blocked && photo.coParticipantUserId && photo.coParticipantUserId !== viewerUserId) {
        blocked = await isBlockedBetween(viewerUserId, photo.coParticipantUserId);
      }
      const shareMatches = await db
        .select()
        .from(photoShares)
        .where(
          and(eq(photoShares.photoId, photo.id), eq(photoShares.recipientUserId, viewerUserId))
        )
        .orderBy(desc(photoShares.createdAt))
        .limit(1);
      viewerShareRow = shareMatches[0] ?? null;
    }

    const access = evaluatePhotoReadAccess({
      viewerUserId,
      ownerUserId: photo.ownerUserId,
      deletionStatus: photo.deletionStatus as PhotoDeletionStatus,
      shareStatusForViewer: viewerShareRow ? (viewerShareRow.status as PhotoShareStatus) : null,
      isBlockedBetweenParties: blocked,
    });

    if (!access.allowed || access.role === 'none') {
      throw new DomainError(403, 'PHOTO_ACCESS_DENIED', access.reason ?? 'Access denied.');
    }

    const assetIdsToFetch = [photo.primaryAssetId, ...photo.sourceAssetIds];
    const assetRows = await db
      .select()
      .from(photoAssets)
      .where(inArray(photoAssets.id, assetIdsToFetch));
    const assetMap = new Map(assetRows.map((a) => [a.id, a]));

    const primaryAsset = assetMap.get(photo.primaryAssetId);
    if (!primaryAsset) {
      throw new DomainError(404, 'ASSET_NOT_FOUND', 'Primary photo asset metadata is missing.');
    }

    const sourceAssets = photo.sourceAssetIds
      .map((id) => assetMap.get(id))
      .filter((a): a is typeof photoAssets.$inferSelect => Boolean(a))
      .map(mapAssetSummary);

    // Owner sees full share list + consents; shared recipient only sees their own share summary
    const rawShares = isOwner
      ? await db
          .select()
          .from(photoShares)
          .where(eq(photoShares.photoId, photo.id))
          .orderBy(desc(photoShares.createdAt))
      : viewerShareRow
        ? [viewerShareRow]
        : [];

    const shareIds = rawShares.map((s) => s.id);
    const consentRows =
      shareIds.length > 0
        ? await db.select().from(photoConsents).where(inArray(photoConsents.shareId, shareIds))
        : [];
    const consentsByShare = new Map<string, typeof consentRows>();
    for (const c of consentRows) {
      if (!c.shareId) continue;
      const list = consentsByShare.get(c.shareId) ?? [];
      list.push(c);
      consentsByShare.set(c.shareId, list);
    }

    const allUserIds = [
      photo.ownerUserId,
      ...(photo.coParticipantUserId ? [photo.coParticipantUserId] : []),
      ...rawShares.flatMap((s) => [
        s.ownerUserId,
        s.recipientUserId,
        ...(s.coParticipantUserId ? [s.coParticipantUserId] : []),
      ]),
    ];
    const userMap = await fetchUserSummaries(allUserIds);

    const shares: PhotoShareView[] = rawShares.map((s) => ({
      shareId: s.id,
      photoId: s.photoId,
      status: s.status as PhotoShareStatus,
      requiresDualConsent: s.requiresDualConsent,
      note: s.note,
      owner: userMap.get(s.ownerUserId) ?? fallbackUserSummary(s.ownerUserId),
      recipient: userMap.get(s.recipientUserId) ?? fallbackUserSummary(s.recipientUserId),
      coParticipant: s.coParticipantUserId
        ? userMap.get(s.coParticipantUserId) ?? fallbackUserSummary(s.coParticipantUserId)
        : null,
      sharedAt: s.sharedAt ? s.sharedAt.toISOString() : null,
      revokedAt: s.revokedAt ? s.revokedAt.toISOString() : null,
      createdAt: s.createdAt.toISOString(),
      consents: (consentsByShare.get(s.id) ?? []).map((c) => ({
        consentType: c.consentType,
        actorUserId: c.actorUserId,
        decision: c.decision as PhotoConsentDecision,
        decidedAt: c.decidedAt ? c.decidedAt.toISOString() : null,
      })),
    }));

    return {
      id: photo.id,
      ownerUserId: photo.ownerUserId,
      sessionId: photo.sessionId,
      coParticipant: photo.coParticipantUserId
        ? userMap.get(photo.coParticipantUserId) ?? fallbackUserSummary(photo.coParticipantUserId)
        : null,
      captureMode: photo.captureMode as PhotoCaptureMode,
      mediaCategory: photo.mediaCategory as PhotoMediaCategory,
      layoutId: photo.layoutId,
      title: photo.title,
      caption: photo.caption,
      collectionName: photo.collectionName,
      isFavorite: photo.isFavorite,
      hasEditRecipe: photo.editRecipe !== null,
      primaryAsset: mapAssetSummary(primaryAsset),
      thumbnailAssetId: photo.thumbnailAssetId,
      sourceAssetCount: sourceAssets.length,
      activeShareCount: rawShares.filter((s) => s.status === 'active').length,
      pendingShareCount: rawShares.filter((s) => s.status === 'pending_consent').length,
      moderationStatus: photo.moderationStatus as 'active' | 'restricted',
      moderationReason: isOwner ? photo.moderationReason ?? null : null,
      expiresAt: photo.expiresAt ? photo.expiresAt.toISOString() : null,
      createdAt: photo.createdAt.toISOString(),
      updatedAt: photo.updatedAt.toISOString(),
      accessRole: access.role,
      owner: userMap.get(photo.ownerUserId) ?? fallbackUserSummary(photo.ownerUserId),
      editRecipe: isOwner ? photo.editRecipe : null,
      sourceAssets: isOwner ? sourceAssets : [],
      shares: isOwner ? shares : [],
      recipientShare:
        !isOwner && viewerShareRow
          ? {
              shareId: viewerShareRow.id,
              sharedAt: viewerShareRow.sharedAt ? viewerShareRow.sharedAt.toISOString() : null,
              note: viewerShareRow.note,
              requiresDualConsent: viewerShareRow.requiresDualConsent,
            }
          : undefined,
    };
  } catch (error) {
    wrapGalleryDbError('Failed to retrieve authorized photo detail:', error);
  }
}

export async function updateOwnedPhotoMetadata(
  ownerUserId: string,
  photoId: string,
  patch: {
    title?: unknown;
    caption?: unknown;
    collectionName?: unknown;
    isFavorite?: unknown;
  }
): Promise<AuthorizedPhotoDetailView> {
  if (!UUID_RE.test(photoId)) {
    throw new DomainError(404, 'PHOTO_NOT_FOUND', 'Photo not found.');
  }
  try {
    const [existing] = await db.select().from(photos).where(eq(photos.id, photoId)).limit(1);
    if (!existing || existing.deletionStatus !== 'active') {
      throw new DomainError(404, 'PHOTO_NOT_FOUND', 'Photo not found.');
    }
    if (existing.ownerUserId !== ownerUserId) {
      throw new DomainError(403, 'FORBIDDEN', 'Only the photo owner can update photo metadata.');
    }

    const updateSet: Record<string, unknown> = { updatedAt: new Date() };
    if ('title' in patch) {
      if (typeof patch.title !== 'string' || patch.title.trim().length > 120) {
        throw new DomainError(400, 'INVALID_TITLE', 'Title must be text up to 120 characters.');
      }
      updateSet.title = patch.title.trim();
    }
    if ('caption' in patch) {
      if (typeof patch.caption !== 'string' || patch.caption.trim().length > 240) {
        throw new DomainError(400, 'INVALID_CAPTION', 'Caption must be text up to 240 characters.');
      }
      updateSet.caption = patch.caption.trim();
    }
    if ('collectionName' in patch) {
      if (
        typeof patch.collectionName !== 'string' ||
        patch.collectionName.trim().length < 1 ||
        patch.collectionName.trim().length > 60
      ) {
        throw new DomainError(
          400,
          'INVALID_COLLECTION',
          'Collection name must be between 1 and 60 characters.'
        );
      }
      updateSet.collectionName = patch.collectionName.trim();
    }
    if ('isFavorite' in patch) {
      if (typeof patch.isFavorite !== 'boolean') {
        throw new DomainError(400, 'INVALID_FAVORITE', 'isFavorite must be a boolean.');
      }
      updateSet.isFavorite = patch.isFavorite;
    }

    await db.update(photos).set(updateSet).where(eq(photos.id, photoId));
    return await getAuthorizedPhotoDetail(ownerUserId, photoId);
  } catch (error) {
    wrapGalleryDbError('Failed to update photo metadata:', error);
  }
}

/**
 * Authorizes a user to read a specific private media asset.
 * Re-verifies live DB ownership, active share status, block status, and non-deleted state
 * on EVERY request (including signed URL requests so revocation is instantaneous).
 */
export async function authorizeAssetAccess(
  viewerUserId: string,
  assetId: string
): Promise<{
  asset: typeof photoAssets.$inferSelect;
  photo: typeof photos.$inferSelect | null;
  role: 'owner' | 'shared_recipient';
}> {
  if (!UUID_RE.test(assetId)) {
    throw new DomainError(404, 'ASSET_NOT_FOUND', 'Media asset not found.');
  }

  const [asset] = await db.select().from(photoAssets).where(eq(photoAssets.id, assetId)).limit(1);
  if (!asset || asset.status !== 'uploaded') {
    throw new DomainError(404, 'ASSET_NOT_FOUND', 'Media asset not found.');
  }

  // Re-verify viewer account standing on every media read / signed URL fetch
  const [viewerRow] = await db
    .select({
      accountStatus: users.accountStatus,
      ageVerified18Plus: users.ageVerified18Plus,
      onboardingCompleted: users.onboardingCompleted,
    })
    .from(users)
    .where(eq(users.id, viewerUserId))
    .limit(1);

  if (
    !viewerRow ||
    !viewerRow.ageVerified18Plus ||
    !viewerRow.onboardingCompleted ||
    viewerRow.accountStatus === 'suspended' ||
    viewerRow.accountStatus === 'disabled' ||
    viewerRow.accountStatus === 'deleted'
  ) {
    throw new DomainError(
      403,
      'ACCOUNT_RESTRICTED',
      'Your account is not permitted to access private media.'
    );
  }

  // Phase 12: Private Profile Banner asset authorization (zero public URLs; live visibility & block check)
  if (asset.mediaCategory === 'profile_banner') {
    const [customRow] = await db
      .select({
        userId: profileCustomizations.userId,
        bannerType: profileCustomizations.bannerType,
        bannerAssetId: profileCustomizations.bannerAssetId,
      })
      .from(profileCustomizations)
      .where(eq(profileCustomizations.bannerAssetId, asset.id))
      .limit(1);

    if (!customRow || customRow.bannerType !== 'custom' || customRow.userId !== asset.ownerUserId) {
      throw new DomainError(404, 'ASSET_NOT_FOUND', 'Banner asset is no longer active.');
    }

    if (asset.ownerUserId === viewerUserId) {
      return { asset, photo: null, role: 'owner' };
    }

    const blocked = await isBlockedBetween(viewerUserId, asset.ownerUserId);
    if (blocked) {
      throw new DomainError(403, 'MEDIA_ACCESS_DENIED', 'Access denied.');
    }

    const [ownerRow] = await db
      .select({
        accountStatus: users.accountStatus,
        ageVerified18Plus: users.ageVerified18Plus,
        onboardingCompleted: users.onboardingCompleted,
        profileVisibility: privacyPreferences.profileVisibility,
      })
      .from(users)
      .innerJoin(privacyPreferences, eq(users.id, privacyPreferences.userId))
      .where(eq(users.id, asset.ownerUserId))
      .limit(1);

    if (
      !ownerRow ||
      !ownerRow.ageVerified18Plus ||
      !ownerRow.onboardingCompleted ||
      ownerRow.accountStatus !== 'active' ||
      ownerRow.profileVisibility === 'hidden'
    ) {
      throw new DomainError(403, 'MEDIA_ACCESS_DENIED', 'Access denied.');
    }

    if (ownerRow.profileVisibility === 'connections_only') {
      const pair = canonicalConnectionPair(viewerUserId, asset.ownerUserId);
      const [connRow] = await db
        .select({ id: connections.id })
        .from(connections)
        .where(and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId)))
        .limit(1);
      if (!connRow) {
        throw new DomainError(403, 'MEDIA_ACCESS_DENIED', 'Access denied.');
      }
    }

    return { asset, photo: null, role: 'shared_recipient' };
  }

  // Locate the photo referencing this asset (primary, thumbnail, or source capture)
  const [photo] = await db
    .select()
    .from(photos)
    .where(
      or(
        eq(photos.primaryAssetId, assetId),
        eq(photos.thumbnailAssetId, assetId),
        sql`${assetId}::uuid = ANY(${photos.sourceAssetIds})`
      )
    )
    .limit(1);

  if (!photo) {
    // Only owner can read an unlinked asset if any exists
    if (asset.ownerUserId !== viewerUserId) {
      throw new DomainError(403, 'MEDIA_ACCESS_DENIED', 'You do not have permission to access this asset.');
    }
    throw new DomainError(404, 'PHOTO_NOT_FOUND', 'Associated photo record no longer exists.');
  }

  // Enforce media moderation restrictions BEFORE streaming or issuing signed URLs
  if (photo.moderationStatus === 'restricted') {
    throw new DomainError(
      403,
      'MEDIA_RESTRICTED',
      'This photo is currently restricted pending or following a safety moderation review.'
    );
  }

  const isOwner = photo.ownerUserId === viewerUserId;

  // Source raw capture frames are strictly owner-only (recipients only view composed primary/thumbnail)
  const isSourceOnlyAsset =
    !isOwner &&
    asset.id !== photo.primaryAssetId &&
    asset.id !== photo.thumbnailAssetId &&
    photo.sourceAssetIds.includes(asset.id);
  if (isSourceOnlyAsset) {
    throw new DomainError(
      403,
      'SOURCE_FRAME_PRIVATE',
      'Original source capture frames are private to the photo owner.'
    );
  }

  let viewerShareStatus: PhotoShareStatus | null = null;
  let blocked = false;

  if (!isOwner) {
    blocked = await isBlockedBetween(viewerUserId, photo.ownerUserId);
    if (!blocked && photo.coParticipantUserId && photo.coParticipantUserId !== viewerUserId) {
      blocked = await isBlockedBetween(viewerUserId, photo.coParticipantUserId);
    }

    const shareRows = await db
      .select({ status: photoShares.status })
      .from(photoShares)
      .where(and(eq(photoShares.photoId, photo.id), eq(photoShares.recipientUserId, viewerUserId)))
      .orderBy(desc(photoShares.createdAt))
      .limit(1);
    viewerShareStatus = shareRows[0] ? (shareRows[0].status as PhotoShareStatus) : null;

    // Phase 11: Authorize active non-blocked conversation participants who received this photo as a chat attachment
    if (!blocked && viewerShareStatus !== 'active' && photo.deletionStatus === 'active') {
      const attachmentRows = await db
        .select({
          attachmentId: messageAttachments.id,
          deletedForEveryoneAt: messages.deletedForEveryoneAt,
          hiddenForUserIds: messages.hiddenForUserIds,
        })
        .from(messageAttachments)
        .innerJoin(messages, eq(messageAttachments.messageId, messages.id))
        .innerJoin(conversations, eq(messages.conversationId, conversations.id))
        .where(
          and(
            eq(messageAttachments.photoId, photo.id),
            eq(messageAttachments.status, 'active'),
            eq(conversations.status, 'active'),
            or(eq(conversations.userAId, viewerUserId), eq(conversations.userBId, viewerUserId))
          )
        )
        .limit(10);

      const hasVisibleAttachment = attachmentRows.some(
        (row) =>
          row.deletedForEveryoneAt === null &&
          !row.hiddenForUserIds.includes(viewerUserId)
      );
      if (hasVisibleAttachment) {
        viewerShareStatus = 'active';
      }
    }

    // Phase 12: Live re-authorization for explicitly featured profile photos & albums (never raw source frames)
    if (!blocked && viewerShareStatus !== 'active' && photo.deletionStatus === 'active') {
      const eligibleForFeaturing = isPhotoEligibleForProfileFeaturing({
        deletionStatus: photo.deletionStatus,
        moderationStatus: photo.moderationStatus,
        captureMode: photo.captureMode,
        coParticipantUserId: photo.coParticipantUserId,
        ownerUserId: photo.ownerUserId,
        viewerUserId,
        hasExplicitViewerShare: false,
      });

      if (eligibleForFeaturing) {
        const featuredMatches = await db
          .select({
            itemType: profileFeaturedItems.itemType,
            photoId: profileFeaturedItems.photoId,
            albumName: profileFeaturedItems.albumName,
            audience: profileFeaturedItems.audience,
          })
          .from(profileFeaturedItems)
          .where(eq(profileFeaturedItems.userId, photo.ownerUserId));

        const photoAlbumLower = (photo.collectionName ?? '').trim().toLowerCase();
        const matchingFeatured = featuredMatches.filter(
          (item) =>
            (item.itemType === 'photo' && item.photoId === photo.id) ||
            (item.itemType === 'album' &&
              item.albumName &&
              item.albumName.trim().toLowerCase() === photoAlbumLower)
        );

        if (matchingFeatured.length > 0) {
          const [ownerPrivacyRow] = await db
            .select({
              accountStatus: users.accountStatus,
              profileVisibility: privacyPreferences.profileVisibility,
            })
            .from(users)
            .innerJoin(privacyPreferences, eq(users.id, privacyPreferences.userId))
            .where(eq(users.id, photo.ownerUserId))
            .limit(1);

          if (
            ownerPrivacyRow &&
            ownerPrivacyRow.accountStatus === 'active' &&
            ownerPrivacyRow.profileVisibility !== 'hidden'
          ) {
            const pair = canonicalConnectionPair(viewerUserId, photo.ownerUserId);
            const [connRow] = await db
              .select({ id: connections.id })
              .from(connections)
              .where(and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId)))
              .limit(1);
            const isConnection = Boolean(connRow);

            const viewerAuthorized = matchingFeatured.some((item) =>
              canViewerSeeFeaturedAudience({
                audience: item.audience as FeaturedAudience,
                isSelf: false,
                isConnection,
                profileVisibility: ownerPrivacyRow.profileVisibility as
                  | 'eligible_discovery'
                  | 'connections_only'
                  | 'hidden',
              })
            );
            if (viewerAuthorized) {
              viewerShareStatus = 'active';
            }
          }
        }
      }
    }

    // Phase 14: Also verify if this asset is the primary/thumbnail render of an active,
    // authorized feed_post (never exposes raw source frames; live checks dual consent,
    // blocks, author standing, moderation status, and post audience on every request).
    if (!viewerShareStatus && !blocked && photo.deletionStatus === 'active' && photo.moderationStatus === 'active') {
      const isPrimaryOrThumb =
        photo.primaryAssetId === asset.id || photo.thumbnailAssetId === asset.id;
      if (isPrimaryOrThumb) {
        const activePosts = await db
          .select({
            id: feedPosts.id,
            audience: feedPosts.audience,
            moderationStatus: feedPosts.moderationStatus,
            deletedAt: feedPosts.deletedAt,
          })
          .from(feedPosts)
          .where(
            and(
              eq(feedPosts.photoId, photo.id),
              eq(feedPosts.authorUserId, photo.ownerUserId),
              eq(feedPosts.moderationStatus, 'active'),
              isNull(feedPosts.deletedAt)
            )
          )
          .limit(5);

        if (activePosts.length > 0) {
          const [ownerRow, connRow, dualValid] = await Promise.all([
            db
              .select({
                accountStatus: users.accountStatus,
                profileVisibility: privacyPreferences.profileVisibility,
              })
              .from(users)
              .leftJoin(privacyPreferences, eq(users.id, privacyPreferences.userId))
              .where(eq(users.id, photo.ownerUserId))
              .limit(1)
              .then((rows) => rows[0] ?? null),
            (() => {
              const pair = canonicalConnectionPair(viewerUserId, photo.ownerUserId);
              return db
                .select({ id: connections.id })
                .from(connections)
                .where(
                  and(eq(connections.userAId, pair.userAId), eq(connections.userBId, pair.userBId))
                )
                .limit(1)
                .then((rows) => rows[0] ?? null);
            })(),
            isDualPhotoConsentApproved(
              photo.id,
              photo.ownerUserId,
              photo.captureMode,
              photo.coParticipantUserId
            ),
          ]);

          if (ownerRow && dualValid) {
            const viewerAuthorized = activePosts.some((post) =>
              canViewerSeeFeedPost({
                audience: post.audience as FeedAudience,
                isAuthor: false,
                isConnection: Boolean(connRow),
                isBlocked: blocked,
                authorAccountStatus: ownerRow.accountStatus,
                authorProfileVisibility: ownerRow.profileVisibility ?? 'eligible_discovery',
                postModerationStatus: post.moderationStatus,
                postDeletedAt: post.deletedAt,
                photoDeletionStatus: photo.deletionStatus,
                photoModerationStatus: photo.moderationStatus,
                photoDualConsentValid: dualValid,
              })
            );
            if (viewerAuthorized) {
              viewerShareStatus = 'active';
            }
          }
        }
      }
    }
  }

  const decision = evaluatePhotoReadAccess({
    viewerUserId,
    ownerUserId: photo.ownerUserId,
    deletionStatus: photo.deletionStatus as PhotoDeletionStatus,
    shareStatusForViewer: viewerShareStatus,
    isBlockedBetweenParties: blocked,
  });

  if (!decision.allowed || decision.role === 'none') {
    throw new DomainError(403, 'MEDIA_ACCESS_DENIED', decision.reason ?? 'Access denied.');
  }

  return { asset, photo, role: decision.role };
}

export async function readAuthorizedAssetBinary(
  viewerUserId: string,
  assetId: string,
  storage: MediaStorageAdapter
) {
  try {
    const authz = await authorizeAssetAccess(viewerUserId, assetId);
    try {
      const obj = await storage.getPrivateObject(authz.asset.storageKey);
      const fileSlug = authz.photo
        ? authz.photo.id.slice(0, 8)
        : `banner-${authz.asset.id.slice(0, 8)}`;
      return {
        buffer: obj.buffer,
        mimeType: authz.asset.mimeType,
        byteSize: obj.byteSize,
        etag: obj.etag ?? `"${authz.asset.checksumSha256.slice(0, 32)}"`,
        filename: `duetbooth-${fileSlug}.${authz.asset.mimeType === 'image/png' ? 'png' : authz.asset.mimeType === 'image/jpeg' ? 'jpg' : 'webp'}`,
      };
    } catch (err) {
      if (err instanceof StorageObjectNotFoundError) {
        throw new DomainError(
          404,
          'STORAGE_OBJECT_MISSING',
          'The underlying private media object is missing from storage.'
        );
      }
      throw err;
    }
  } catch (error) {
    wrapGalleryDbError('Failed to read private media object:', error);
  }
}

/**
 * Initiates a private photo share request with an accepted mutual connection.
 * - Requires explicit owner confirmation (`confirmConsent === true`).
 * - Dual-capture photos ALWAYS require explicit second-party consent before becoming 'active'.
 * - Never reuses prior consents across unrelated photos.
 */
export async function createPhotoShareRequest(
  ownerUserId: string,
  photoId: string,
  input: {
    recipientUserId?: string;
    recipientUsername?: string;
    note?: unknown;
    confirmConsent: boolean;
    requireRecipientConsent?: boolean;
  }
): Promise<PhotoShareView> {
  if (!UUID_RE.test(photoId)) {
    throw new DomainError(404, 'PHOTO_NOT_FOUND', 'Photo not found.');
  }
  if (!input.confirmConsent) {
    throw new DomainError(
      400,
      'SHARE_CONSENT_REQUIRED',
      'You must explicitly confirm sharing this specific photo with the selected recipient.'
    );
  }
  const noteCheck = validateShareNote(input.note);
  if (!noteCheck.valid) {
    throw new DomainError(400, 'INVALID_NOTE', noteCheck.error ?? 'Invalid share note.');
  }

  try {
    // Resolve recipient user
    let recipientId: string | null = null;
    if (input.recipientUserId && UUID_RE.test(input.recipientUserId)) {
      recipientId = input.recipientUserId;
    } else if (input.recipientUsername) {
      const check = validateUsername(input.recipientUsername);
      if (check.valid) {
        const [p] = await db
          .select({ userId: profiles.userId })
          .from(profiles)
          .where(eq(profiles.username, check.normalized))
          .limit(1);
        recipientId = p?.userId ?? null;
      }
    }
    if (!recipientId) {
      throw new DomainError(404, 'RECIPIENT_NOT_FOUND', 'Selected recipient could not be found.');
    }
    if (recipientId === ownerUserId) {
      throw new DomainError(400, 'SELF_SHARE_FORBIDDEN', 'You already own this photo.');
    }

    const [recipientUser] = await db
      .select({
        id: users.id,
        ageVerified18Plus: users.ageVerified18Plus,
        onboardingCompleted: users.onboardingCompleted,
        accountStatus: users.accountStatus,
      })
      .from(users)
      .where(eq(users.id, recipientId))
      .limit(1);

    if (
      !recipientUser ||
      !recipientUser.ageVerified18Plus ||
      !recipientUser.onboardingCompleted ||
      recipientUser.accountStatus !== 'active'
    ) {
      throw new DomainError(403, 'RECIPIENT_INELIGIBLE', 'Recipient is not eligible for photo sharing.');
    }

    if (await isBlockedBetween(ownerUserId, recipientId)) {
      throw new DomainError(403, 'USER_BLOCKED', 'Cannot share photos with a blocked user.');
    }

    if (!(await areMutuallyConnected(ownerUserId, recipientId))) {
      throw new DomainError(
        403,
        'MUTUAL_CONNECTION_REQUIRED',
        'You can only share private photos with accepted mutual connections.'
      );
    }

    const shareId = await db.transaction(async (tx) => {
      const [photo] = await tx.select().from(photos).where(eq(photos.id, photoId)).limit(1);
      if (!photo || photo.deletionStatus !== 'active') {
        throw new DomainError(404, 'PHOTO_NOT_FOUND', 'Photo not found.');
      }
      if (photo.ownerUserId !== ownerUserId) {
        throw new DomainError(403, 'FORBIDDEN', 'Only the photo owner can share this photo.');
      }
      if (photo.moderationStatus === 'restricted') {
        throw new DomainError(
          403,
          'MEDIA_RESTRICTED',
          'Restricted media cannot be shared with other members.'
        );
      }

      // Check existing active or pending share for same photo + recipient
      const [existingShare] = await tx
        .select({ id: photoShares.id, status: photoShares.status })
        .from(photoShares)
        .where(
          and(
            eq(photoShares.photoId, photo.id),
            eq(photoShares.recipientUserId, recipientId!),
            inArray(photoShares.status, ['pending_consent', 'active'])
          )
        )
        .limit(1);

      if (existingShare) {
        throw new DomainError(
          409,
          'SHARE_ALREADY_EXISTS',
          existingShare.status === 'active'
            ? 'This photo is already actively shared with this connection.'
            : 'A consent request is already pending for this photo and recipient.'
        );
      }

      const isDualPhoto = photo.captureMode === 'dual' || photo.coParticipantUserId !== null;
      const requiresDualConsent = isDualPhoto || Boolean(input.requireRecipientConsent);

      // If dual photo has a third-party co-participant, check they are not blocked with owner/recipient
      if (photo.coParticipantUserId && photo.coParticipantUserId !== recipientId) {
        const coBlocked = await isBlockedBetween(photo.coParticipantUserId, recipientId!);
        if (coBlocked) {
          throw new DomainError(
            403,
            'COPARTICIPANT_BLOCKED',
            'Sharing is unavailable due to a safety block between participants.'
          );
        }
      }

      const initialStatus: PhotoShareStatus = requiresDualConsent ? 'pending_consent' : 'active';
      const now = new Date();

      const [createdShare] = await tx
        .insert(photoShares)
        .values({
          photoId: photo.id,
          ownerUserId,
          recipientUserId: recipientId!,
          requiresDualConsent,
          coParticipantUserId: photo.coParticipantUserId ?? (isDualPhoto ? recipientId! : null),
          status: initialStatus,
          note: noteCheck.value,
          sharedAt: initialStatus === 'active' ? now : null,
        })
        .returning();

      // Always record owner's explicit share consent bound to this specific photo + share + recipient
      await tx.insert(photoConsents).values({
        photoId: photo.id,
        shareId: createdShare.id,
        consentType: 'owner_share',
        actorUserId: ownerUserId,
        intendedRecipientUserId: recipientId!,
        decision: 'approved',
        decidedAt: now,
      });

      if (requiresDualConsent) {
        const isThirdPartyDualShare =
          Boolean(photo.coParticipantUserId) && photo.coParticipantUserId !== recipientId;
        const secondActorId = isThirdPartyDualShare ? photo.coParticipantUserId! : recipientId!;
        const secondConsentType = isThirdPartyDualShare
          ? 'co_participant_share_consent'
          : 'recipient_share_consent';

        await tx.insert(photoConsents).values({
          photoId: photo.id,
          shareId: createdShare.id,
          consentType: secondConsentType,
          actorUserId: secondActorId,
          intendedRecipientUserId: recipientId!,
          decision: 'pending',
          decidedAt: null,
        });
      }

      return createdShare.id;
    });

    return await getPhotoShareView(shareId);
  } catch (error) {
    wrapGalleryDbError('Failed to create photo share request:', error);
  }
}

async function getPhotoShareView(shareId: string): Promise<PhotoShareView> {
  const [share] = await db.select().from(photoShares).where(eq(photoShares.id, shareId)).limit(1);
  if (!share) {
    throw new DomainError(404, 'SHARE_NOT_FOUND', 'Share record not found.');
  }
  const consentRows = await db
    .select()
    .from(photoConsents)
    .where(eq(photoConsents.shareId, share.id));
  const userMap = await fetchUserSummaries([
    share.ownerUserId,
    share.recipientUserId,
    ...(share.coParticipantUserId ? [share.coParticipantUserId] : []),
  ]);

  return {
    shareId: share.id,
    photoId: share.photoId,
    status: share.status as PhotoShareStatus,
    requiresDualConsent: share.requiresDualConsent,
    note: share.note,
    owner: userMap.get(share.ownerUserId) ?? fallbackUserSummary(share.ownerUserId),
    recipient: userMap.get(share.recipientUserId) ?? fallbackUserSummary(share.recipientUserId),
    coParticipant: share.coParticipantUserId
      ? userMap.get(share.coParticipantUserId) ?? fallbackUserSummary(share.coParticipantUserId)
      : null,
    sharedAt: share.sharedAt ? share.sharedAt.toISOString() : null,
    revokedAt: share.revokedAt ? share.revokedAt.toISOString() : null,
    createdAt: share.createdAt.toISOString(),
    consents: consentRows.map((c) => ({
      consentType: c.consentType,
      actorUserId: c.actorUserId,
      decision: c.decision as PhotoConsentDecision,
      decidedAt: c.decidedAt ? c.decidedAt.toISOString() : null,
    })),
  };
}

/**
 * Records the second participant's explicit approval or decline on a pending dual-consent share.
 * Backend independently verifies BOTH consent records inside a transaction before activating access.
 */
export async function respondToPhotoShareConsent(
  actorUserId: string,
  shareId: string,
  decision: 'approved' | 'declined'
): Promise<PhotoShareView> {
  if (!UUID_RE.test(shareId)) {
    throw new DomainError(404, 'SHARE_NOT_FOUND', 'Share consent request not found.');
  }
  try {
    await db.transaction(async (tx) => {
      const [share] = await tx
        .select()
        .from(photoShares)
        .where(eq(photoShares.id, shareId))
        .limit(1);

      if (!share) {
        throw new DomainError(404, 'SHARE_NOT_FOUND', 'Share consent request not found.');
      }

      const [photo] = await tx
        .select()
        .from(photos)
        .where(eq(photos.id, share.photoId))
        .limit(1);
      if (!photo || photo.deletionStatus !== 'active') {
        throw new DomainError(404, 'PHOTO_NOT_FOUND', 'Associated photo is no longer available.');
      }

      // Find the pending consent row explicitly assigned to actorUserId
      const consentRows = await tx
        .select()
        .from(photoConsents)
        .where(eq(photoConsents.shareId, share.id));

      const actorConsent = consentRows.find(
        (c) =>
          c.actorUserId === actorUserId &&
          (c.consentType === 'co_participant_share_consent' ||
            c.consentType === 'recipient_share_consent')
      );

      if (!actorConsent) {
        throw new DomainError(
          403,
          'CONSENT_ACTOR_MISMATCH',
          'You are not the designated participant for this consent request.'
        );
      }

      if (await isBlockedBetween(share.ownerUserId, share.recipientUserId)) {
        throw new DomainError(403, 'USER_BLOCKED', 'Sharing is blocked between these accounts.');
      }

      const ownerConsent = consentRows.find(
        (c) => c.consentType === 'owner_share' && c.actorUserId === share.ownerUserId
      );

      const actorRole =
        actorConsent.consentType === 'co_participant_share_consent'
          ? 'co_participant'
          : 'recipient';

      const transition = evaluateShareTransition({
        currentStatus: share.status as PhotoShareStatus,
        requiresDualConsent: share.requiresDualConsent,
        ownerConsent: (ownerConsent?.decision as PhotoConsentDecision) ?? 'pending',
        secondPartyConsent: decision,
        action: decision === 'approved' ? 'approve' : 'decline',
        actorRole,
      });

      if (!transition.allowed || !transition.nextStatus) {
        throw new DomainError(
          409,
          'INVALID_CONSENT_TRANSITION',
          transition.error ?? 'Unable to apply consent decision.'
        );
      }

      const now = new Date();
      await tx
        .update(photoConsents)
        .set({
          decision,
          decidedAt: now,
          updatedAt: now,
        })
        .where(eq(photoConsents.id, actorConsent.id));

      // Re-verify both consent records independently from DB before activating
      if (transition.nextStatus === 'active') {
        const verifiedRows = await tx
          .select({ decision: photoConsents.decision, actorUserId: photoConsents.actorUserId })
          .from(photoConsents)
          .where(eq(photoConsents.shareId, share.id));
        const approvedActors = new Set(
          verifiedRows.filter((r) => r.decision === 'approved').map((r) => r.actorUserId)
        );
        if (approvedActors.size < 2) {
          throw new DomainError(
            409,
            'DUAL_CONSENT_INCOMPLETE',
            'Independent approval from both participants is required before sharing activates.'
          );
        }
      }

      await tx
        .update(photoShares)
        .set({
          status: transition.nextStatus,
          sharedAt: transition.nextStatus === 'active' ? now : share.sharedAt,
          updatedAt: now,
        })
        .where(eq(photoShares.id, share.id));
    });

    return await getPhotoShareView(shareId);
  } catch (error) {
    wrapGalleryDbError('Failed to record share consent response:', error);
  }
}

/**
 * Revokes an active or pending photo share. Allowed by either the photo owner
 * or the depicted co-participant on a dual photo. Takes effect immediately.
 */
export async function revokePhotoShare(actorUserId: string, shareId: string): Promise<PhotoShareView> {
  if (!UUID_RE.test(shareId)) {
    throw new DomainError(404, 'SHARE_NOT_FOUND', 'Share record not found.');
  }
  try {
    await db.transaction(async (tx) => {
      const [share] = await tx
        .select()
        .from(photoShares)
        .where(eq(photoShares.id, shareId))
        .limit(1);

      if (!share) {
        throw new DomainError(404, 'SHARE_NOT_FOUND', 'Share record not found.');
      }

      const actorRole =
        share.ownerUserId === actorUserId
          ? 'owner'
          : share.coParticipantUserId === actorUserId
            ? 'co_participant'
            : 'recipient';

      const transition = evaluateShareTransition({
        currentStatus: share.status as PhotoShareStatus,
        requiresDualConsent: share.requiresDualConsent,
        ownerConsent: 'approved',
        secondPartyConsent: null,
        action: 'revoke',
        actorRole,
      });

      if (!transition.allowed || !transition.nextStatus) {
        throw new DomainError(
          actorRole === 'recipient' ? 403 : 409,
          'REVOKE_DENIED',
          transition.error ?? 'Unable to revoke share.'
        );
      }

      const now = new Date();
      await tx
        .update(photoShares)
        .set({
          status: 'revoked',
          revokedAt: now,
          revokedByUserId: actorUserId,
          updatedAt: now,
        })
        .where(eq(photoShares.id, share.id));

      await tx
        .update(photoConsents)
        .set({
          decision: 'revoked',
          decidedAt: now,
          updatedAt: now,
        })
        .where(
          and(eq(photoConsents.shareId, share.id), eq(photoConsents.actorUserId, actorUserId))
        );
    });

    return await getPhotoShareView(shareId);
  } catch (error) {
    wrapGalleryDbError('Failed to revoke photo share:', error);
  }
}

/**
 * Removes a shared photo reference from the recipient's Shared With Me list.
 * NEVER deletes or modifies the owner's photo or underlying storage objects.
 */
export async function removeSharedReference(
  recipientUserId: string,
  shareId: string
): Promise<{ removed: true; shareId: string }> {
  if (!UUID_RE.test(shareId)) {
    throw new DomainError(404, 'SHARE_NOT_FOUND', 'Shared reference not found.');
  }
  try {
    const [share] = await db.select().from(photoShares).where(eq(photoShares.id, shareId)).limit(1);
    if (!share) {
      throw new DomainError(404, 'SHARE_NOT_FOUND', 'Shared reference not found.');
    }
    if (share.recipientUserId !== recipientUserId) {
      throw new DomainError(
        403,
        'FORBIDDEN',
        'Only the recipient can remove this shared reference from their view.'
      );
    }

    const transition = evaluateShareTransition({
      currentStatus: share.status as PhotoShareStatus,
      requiresDualConsent: share.requiresDualConsent,
      ownerConsent: 'approved',
      secondPartyConsent: 'approved',
      action: 'remove_reference',
      actorRole: 'recipient',
    });
    if (!transition.allowed) {
      throw new DomainError(409, 'INVALID_TRANSITION', transition.error ?? 'Cannot remove reference.');
    }

    await db
      .update(photoShares)
      .set({
        status: 'removed_by_recipient',
        updatedAt: new Date(),
      })
      .where(eq(photoShares.id, share.id));

    return { removed: true, shareId: share.id };
  } catch (error) {
    wrapGalleryDbError('Failed to remove shared reference:', error);
  }
}

export async function listSharedPhotosAndConsents(userId: string): Promise<{
  sharedWithMe: SharedWithMeItem[];
  pendingConsents: PendingConsentRequestView[];
  outgoingShares: PhotoShareView[];
}> {
  try {
    // 1. Active shares where user is recipient
    const receivedShares = await db
      .select()
      .from(photoShares)
      .where(and(eq(photoShares.recipientUserId, userId), eq(photoShares.status, 'active')))
      .orderBy(desc(photoShares.sharedAt), desc(photoShares.createdAt));

    // 2. Pending consent items assigned to userId
    const myPendingConsents = await db
      .select()
      .from(photoConsents)
      .where(
        and(
          eq(photoConsents.actorUserId, userId),
          eq(photoConsents.decision, 'pending'),
          inArray(photoConsents.consentType, [
            'recipient_share_consent',
            'co_participant_share_consent',
          ])
        )
      )
      .orderBy(desc(photoConsents.createdAt));

    const pendingShareIds = myPendingConsents
      .map((c) => c.shareId)
      .filter((id): id is string => Boolean(id));

    const pendingShares =
      pendingShareIds.length > 0
        ? await db
            .select()
            .from(photoShares)
            .where(
              and(
                inArray(photoShares.id, pendingShareIds),
                eq(photoShares.status, 'pending_consent')
              )
            )
        : [];
    const pendingShareMap = new Map(pendingShares.map((s) => [s.id, s]));

    // 3. Outgoing shares initiated by userId (pending or active)
    const outgoingRaw = await db
      .select()
      .from(photoShares)
      .where(
        and(
          eq(photoShares.ownerUserId, userId),
          inArray(photoShares.status, ['pending_consent', 'active'])
        )
      )
      .orderBy(desc(photoShares.createdAt));

    // Collect all referenced photoIds & userIds
    const allPhotoIds = Array.from(
      new Set([
        ...receivedShares.map((s) => s.photoId),
        ...pendingShares.map((s) => s.photoId),
        ...outgoingRaw.map((s) => s.photoId),
      ])
    );

    const photoRows =
      allPhotoIds.length > 0
        ? await db
            .select()
            .from(photos)
            .where(
              and(
                inArray(photos.id, allPhotoIds),
                eq(photos.deletionStatus, 'active'),
                eq(photos.moderationStatus, 'active')
              )
            )
        : [];
    const photoMap = new Map(photoRows.map((p) => [p.id, p]));

    const primaryAssetIds = photoRows.map((p) => p.primaryAssetId);
    const assetRows =
      primaryAssetIds.length > 0
        ? await db.select().from(photoAssets).where(inArray(photoAssets.id, primaryAssetIds))
        : [];
    const assetMap = new Map(assetRows.map((a) => [a.id, a]));

    const blockedRows = await db
      .select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId })
      .from(blocks)
      .where(or(eq(blocks.blockerId, userId), eq(blocks.blockedId, userId)));
    const blockedSet = new Set<string>();
    for (const b of blockedRows) {
      blockedSet.add(b.blockerId === userId ? b.blockedId : b.blockerId);
    }

    const userIds = new Set<string>();
    for (const s of [...receivedShares, ...pendingShares, ...outgoingRaw]) {
      userIds.add(s.ownerUserId);
      userIds.add(s.recipientUserId);
      if (s.coParticipantUserId) userIds.add(s.coParticipantUserId);
    }
    const userMap = await fetchUserSummaries(Array.from(userIds));

    const sharedWithMe: SharedWithMeItem[] = [];
    for (const s of receivedShares) {
      if (blockedSet.has(s.ownerUserId)) continue;
      if (s.coParticipantUserId && s.coParticipantUserId !== userId && blockedSet.has(s.coParticipantUserId)) {
        continue;
      }
      const photo = photoMap.get(s.photoId);
      if (!photo) continue;
      const primaryAsset = assetMap.get(photo.primaryAssetId);
      if (!primaryAsset) continue;

      sharedWithMe.push({
        shareId: s.id,
        photoId: s.photoId,
        status: s.status as PhotoShareStatus,
        requiresDualConsent: s.requiresDualConsent,
        note: s.note,
        sharedAt: s.sharedAt ? s.sharedAt.toISOString() : null,
        createdAt: s.createdAt.toISOString(),
        owner: userMap.get(s.ownerUserId) ?? fallbackUserSummary(s.ownerUserId),
        coParticipant: s.coParticipantUserId
          ? userMap.get(s.coParticipantUserId) ?? fallbackUserSummary(s.coParticipantUserId)
          : null,
        photo: {
          id: photo.id,
          title: photo.title,
          caption: photo.caption,
          layoutId: photo.layoutId,
          captureMode: photo.captureMode as PhotoCaptureMode,
          mediaCategory: photo.mediaCategory as PhotoMediaCategory,
          primaryAsset: mapAssetSummary(primaryAsset),
          thumbnailAssetId: photo.thumbnailAssetId,
          createdAt: photo.createdAt.toISOString(),
        },
      });
    }

    const pendingConsents: PendingConsentRequestView[] = [];
    for (const c of myPendingConsents) {
      if (!c.shareId) continue;
      const share = pendingShareMap.get(c.shareId);
      if (!share) continue;
      if (blockedSet.has(share.ownerUserId)) continue;
      const photo = photoMap.get(share.photoId);
      if (!photo) continue;

      pendingConsents.push({
        shareId: share.id,
        photoId: share.photoId,
        consentType: c.consentType as 'recipient_share_consent' | 'co_participant_share_consent',
        owner: userMap.get(share.ownerUserId) ?? fallbackUserSummary(share.ownerUserId),
        recipient: userMap.get(share.recipientUserId) ?? fallbackUserSummary(share.recipientUserId),
        coParticipant: share.coParticipantUserId
          ? userMap.get(share.coParticipantUserId) ?? fallbackUserSummary(share.coParticipantUserId)
          : null,
        note: share.note,
        photoTitle: photo.title,
        layoutId: photo.layoutId,
        captureMode: photo.captureMode as PhotoCaptureMode,
        photoCreatedAt: photo.createdAt.toISOString(),
        createdAt: share.createdAt.toISOString(),
      });
    }

    const outgoingShareIds = outgoingRaw.map((s) => s.id);
    const outgoingConsents =
      outgoingShareIds.length > 0
        ? await db
            .select()
            .from(photoConsents)
            .where(inArray(photoConsents.shareId, outgoingShareIds))
        : [];
    const outgoingConsentMap = new Map<string, typeof outgoingConsents>();
    for (const c of outgoingConsents) {
      if (!c.shareId) continue;
      const arr = outgoingConsentMap.get(c.shareId) ?? [];
      arr.push(c);
      outgoingConsentMap.set(c.shareId, arr);
    }

    const outgoingShares: PhotoShareView[] = outgoingRaw
      .filter((s) => photoMap.has(s.photoId))
      .map((s) => ({
        shareId: s.id,
        photoId: s.photoId,
        status: s.status as PhotoShareStatus,
        requiresDualConsent: s.requiresDualConsent,
        note: s.note,
        owner: userMap.get(s.ownerUserId) ?? fallbackUserSummary(s.ownerUserId),
        recipient: userMap.get(s.recipientUserId) ?? fallbackUserSummary(s.recipientUserId),
        coParticipant: s.coParticipantUserId
          ? userMap.get(s.coParticipantUserId) ?? fallbackUserSummary(s.coParticipantUserId)
          : null,
        sharedAt: s.sharedAt ? s.sharedAt.toISOString() : null,
        revokedAt: s.revokedAt ? s.revokedAt.toISOString() : null,
        createdAt: s.createdAt.toISOString(),
        consents: (outgoingConsentMap.get(s.id) ?? []).map((c) => ({
          consentType: c.consentType,
          actorUserId: c.actorUserId,
          decision: c.decision as PhotoConsentDecision,
          decidedAt: c.decidedAt ? c.decidedAt.toISOString() : null,
        })),
      }));

    return { sharedWithMe, pendingConsents, outgoingShares };
  } catch (error) {
    wrapGalleryDbError('Failed to list shared photos and consents:', error);
  }
}

/**
 * Owner-initiated permanent photo deletion.
 * - Immediately transitions photo to 'deleting' and revokes all shares so concurrent reads fail.
 * - Deletes primary, thumbnail, and unreferenced source capture objects from private storage.
 * - Never silently claims full cleanup if storage deletion fails: enqueues photo_cleanup_jobs and
 *   marks deletionStatus='cleanup_pending' while keeping the photo inaccessible.
 */
export async function deleteOwnedPhoto(
  ownerUserId: string,
  photoId: string,
  storage: MediaStorageAdapter
): Promise<{
  deleted: boolean;
  cleanupPending: boolean;
  deletedObjectCount: number;
  alreadyMissingObjectCount: number;
  failedObjectCount: number;
  revokedShareCount: number;
}> {
  if (!UUID_RE.test(photoId)) {
    throw new DomainError(404, 'PHOTO_NOT_FOUND', 'Photo not found.');
  }
  try {
    const prep = await db.transaction(async (tx) => {
      const [photo] = await tx.select().from(photos).where(eq(photos.id, photoId)).limit(1);
      if (!photo) {
        throw new DomainError(404, 'PHOTO_NOT_FOUND', 'Photo not found.');
      }
      if (photo.ownerUserId !== ownerUserId) {
        throw new DomainError(403, 'FORBIDDEN', 'Only the photo owner can delete this photo.');
      }
      if (
        photo.deletionStatus === 'deleted' ||
        !evaluateDeletionTransition(photo.deletionStatus as PhotoDeletionStatus, 'deleting')
      ) {
        if (photo.deletionStatus !== 'cleanup_pending') {
          throw new DomainError(409, 'ALREADY_DELETING', 'Photo deletion is already in progress.');
        }
      }

      const now = new Date();
      await tx
        .update(photos)
        .set({ deletionStatus: 'deleting', updatedAt: now })
        .where(eq(photos.id, photo.id));

      const revokedShares = await tx
        .update(photoShares)
        .set({
          status: 'revoked',
          revokedAt: now,
          revokedByUserId: ownerUserId,
          updatedAt: now,
        })
        .where(
          and(
            eq(photoShares.photoId, photo.id),
            inArray(photoShares.status, ['pending_consent', 'active'])
          )
        )
        .returning({ id: photoShares.id });

      // Phase 11: Mark any active chat attachments referencing this photo as deleted immediately
      await tx
        .update(messageAttachments)
        .set({ status: 'deleted', updatedAt: now })
        .where(
          and(
            eq(messageAttachments.photoId, photo.id),
            eq(messageAttachments.status, 'active')
          )
        );

      // Phase 12: Immediately remove any featured profile entries referencing this deleted photo
      await tx
        .delete(profileFeaturedItems)
        .where(eq(profileFeaturedItems.photoId, photo.id));

      // Phase 14: Immediately soft-delete any active feed posts referencing this deleted photo
      await tx
        .update(feedPosts)
        .set({ deletedAt: now, updatedAt: now })
        .where(and(eq(feedPosts.photoId, photo.id), isNull(feedPosts.deletedAt)));

      const candidateAssetIds = Array.from(
        new Set([
          photo.primaryAssetId,
          ...(photo.thumbnailAssetId ? [photo.thumbnailAssetId] : []),
          ...photo.sourceAssetIds,
        ])
      );

      // Ensure we do not delete any asset referenced by another active photo of this owner
      const otherPhotos = await tx
        .select({
          primaryAssetId: photos.primaryAssetId,
          thumbnailAssetId: photos.thumbnailAssetId,
          sourceAssetIds: photos.sourceAssetIds,
        })
        .from(photos)
        .where(
          and(
            eq(photos.ownerUserId, ownerUserId),
            sql`${photos.id} <> ${photo.id}`,
            eq(photos.deletionStatus, 'active')
          )
        );

      const stillReferenced = new Set<string>();
      for (const other of otherPhotos) {
        stillReferenced.add(other.primaryAssetId);
        if (other.thumbnailAssetId) stillReferenced.add(other.thumbnailAssetId);
        for (const sid of other.sourceAssetIds) stillReferenced.add(sid);
      }

      const assetIdsToDelete = candidateAssetIds.filter((id) => !stillReferenced.has(id));
      const assetsToDelete =
        assetIdsToDelete.length > 0
          ? await tx
              .select()
              .from(photoAssets)
              .where(
                and(
                  inArray(photoAssets.id, assetIdsToDelete),
                  eq(photoAssets.ownerUserId, ownerUserId)
                )
              )
          : [];

      return {
        photoId: photo.id,
        revokedShareCount: revokedShares.length,
        assetsToDelete,
      };
    });

    let deletedObjectCount = 0;
    let alreadyMissingObjectCount = 0;
    let failedObjectCount = 0;
    const deletedAssetIds: string[] = [];

    for (const asset of prep.assetsToDelete) {
      try {
        const res = await storage.deletePrivateObject(asset.storageKey);
        if (res.alreadyMissing) {
          alreadyMissingObjectCount += 1;
        } else {
          deletedObjectCount += 1;
        }
        deletedAssetIds.push(asset.id);
      } catch (err) {
        failedObjectCount += 1;
        await recordCleanupJob(
          asset.storageProvider,
          asset.storageKey,
          'photo_delete',
          err instanceof Error ? err.message : 'Storage object deletion failed'
        );
      }
    }

    if (failedObjectCount > 0) {
      await db
        .update(photos)
        .set({ deletionStatus: 'cleanup_pending', updatedAt: new Date() })
        .where(eq(photos.id, prep.photoId));

      if (deletedAssetIds.length > 0) {
        await db
          .update(photoAssets)
          .set({ status: 'deleted', deletedAt: new Date(), updatedAt: new Date() })
          .where(inArray(photoAssets.id, deletedAssetIds));
      }

      return {
        deleted: false,
        cleanupPending: true,
        deletedObjectCount,
        alreadyMissingObjectCount,
        failedObjectCount,
        revokedShareCount: prep.revokedShareCount,
      };
    }

    // All storage objects deleted (or already missing) -> remove DB records atomically
    await db.transaction(async (tx) => {
      await tx.delete(photos).where(eq(photos.id, prep.photoId));
      if (deletedAssetIds.length > 0) {
        await tx.delete(photoAssets).where(inArray(photoAssets.id, deletedAssetIds));
      }
    });

    return {
      deleted: true,
      cleanupPending: false,
      deletedObjectCount,
      alreadyMissingObjectCount,
      failedObjectCount: 0,
      revokedShareCount: prep.revokedShareCount,
    };
  } catch (error) {
    wrapGalleryDbError('Failed to delete private photo:', error);
  }
}

/**
 * Immediately revokes all active and pending photo shares between two users
 * (invoked whenever a user blocks another user).
 */
export async function revokeAllSharesBetweenUsers(
  actorUserId: string,
  otherUserId: string
): Promise<number> {
  try {
    const now = new Date();
    const updated = await db
      .update(photoShares)
      .set({
        status: 'revoked',
        revokedAt: now,
        revokedByUserId: actorUserId,
        updatedAt: now,
      })
      .where(
        and(
          inArray(photoShares.status, ['pending_consent', 'active']),
          or(
            and(eq(photoShares.ownerUserId, actorUserId), eq(photoShares.recipientUserId, otherUserId)),
            and(eq(photoShares.ownerUserId, otherUserId), eq(photoShares.recipientUserId, actorUserId)),
            and(
              eq(photoShares.coParticipantUserId, actorUserId),
              eq(photoShares.recipientUserId, otherUserId)
            ),
            and(
              eq(photoShares.coParticipantUserId, otherUserId),
              eq(photoShares.recipientUserId, actorUserId)
            )
          )
        )
      )
      .returning({ id: photoShares.id });

    // Phase 11: Revoke any active chat attachments inside a conversation between these users
    const pair = canonicalConnectionPair(actorUserId, otherUserId);
    const [conv] = await db
      .select({ id: conversations.id })
      .from(conversations)
      .where(
        and(eq(conversations.userAId, pair.userAId), eq(conversations.userBId, pair.userBId))
      )
      .limit(1);
    if (conv) {
      const msgRows = await db
        .select({ id: messages.id })
        .from(messages)
        .where(eq(messages.conversationId, conv.id));
      const msgIds = msgRows.map((m) => m.id);
      if (msgIds.length > 0) {
        await db
          .update(messageAttachments)
          .set({ status: 'revoked', updatedAt: now })
          .where(
            and(
              inArray(messageAttachments.messageId, msgIds),
              eq(messageAttachments.status, 'active')
            )
          );
      }
    }

    return updated.length;
  } catch (error) {
    console.error('Failed to revoke photo shares on block:', error);
    return 0;
  }
}

/**
 * Account deletion media cleanup:
 * - Revokes all shares involving the user (as owner, recipient, or co-participant).
 * - Deletes all private object storage files owned by the user.
 * - Queues photo_cleanup_jobs for any storage deletion errors and reports honest status.
 * - Preserves unrelated users' private photos and assets.
 */
export async function purgeUserMediaForAccountDeletion(
  userId: string,
  storage: MediaStorageAdapter
): Promise<{
  revokedShareCount: number;
  deletedObjectCount: number;
  alreadyMissingObjectCount: number;
  failedObjectCount: number;
}> {
  const now = new Date();
  const revoked = await db
    .update(photoShares)
    .set({
      status: 'revoked',
      revokedAt: now,
      revokedByUserId: userId,
      updatedAt: now,
    })
    .where(
      and(
        inArray(photoShares.status, ['pending_consent', 'active']),
        or(
          eq(photoShares.ownerUserId, userId),
          eq(photoShares.recipientUserId, userId),
          eq(photoShares.coParticipantUserId, userId)
        )
      )
    )
    .returning({ id: photoShares.id });

  await db
    .update(messageAttachments)
    .set({ status: 'deleted', updatedAt: now })
    .where(
      and(
        eq(messageAttachments.ownerUserId, userId),
        eq(messageAttachments.status, 'active')
      )
    );

  const ownedAssets = await db
    .select()
    .from(photoAssets)
    .where(eq(photoAssets.ownerUserId, userId));

  let deletedObjectCount = 0;
  let alreadyMissingObjectCount = 0;
  let failedObjectCount = 0;

  for (const asset of ownedAssets) {
    try {
      const res = await storage.deletePrivateObject(asset.storageKey);
      if (res.alreadyMissing) {
        alreadyMissingObjectCount += 1;
      } else {
        deletedObjectCount += 1;
      }
    } catch (err) {
      failedObjectCount += 1;
      await recordCleanupJob(
        asset.storageProvider,
        asset.storageKey,
        'account_delete',
        err instanceof Error ? err.message : 'Storage object deletion failed during account deletion'
      );
    }
  }

  return {
    revokedShareCount: revoked.length,
    deletedObjectCount,
    alreadyMissingObjectCount,
    failedObjectCount,
  };
}

/**
 * Retries pending orphaned-object cleanup jobs (e.g. after transient storage outages).
 */
export async function processPendingCleanupJobs(
  storage: MediaStorageAdapter,
  limit = 25
): Promise<{ processed: number; completed: number; remainingFailed: number }> {
  const jobs = await db
    .select()
    .from(photoCleanupJobs)
    .where(eq(photoCleanupJobs.status, 'pending'))
    .limit(limit);

  let completed = 0;
  let remainingFailed = 0;

  for (const job of jobs) {
    try {
      await storage.deletePrivateObject(job.storageKey);
      await db
        .update(photoCleanupJobs)
        .set({
          status: 'completed',
          attempts: job.attempts + 1,
          lastError: null,
          updatedAt: new Date(),
        })
        .where(eq(photoCleanupJobs.id, job.id));
      completed += 1;
    } catch (err) {
      remainingFailed += 1;
      await db
        .update(photoCleanupJobs)
        .set({
          attempts: job.attempts + 1,
          lastError: (err instanceof Error ? err.message : 'Cleanup retry failed').slice(0, 500),
          updatedAt: new Date(),
        })
        .where(eq(photoCleanupJobs.id, job.id));
    }
  }

  return { processed: jobs.length, completed, remainingFailed };
}
