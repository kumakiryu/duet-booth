import crypto from 'node:crypto';
import { and, asc, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  connections,
  photoAssets,
  photos,
  photoShares,
  privacyPreferences,
  profileCustomizations,
  profileDecorations,
  profileFeaturedItems,
  profileWidgets,
  sessions,
  userInterests,
  users,
} from './schema.ts';
import { DomainError } from './repository.ts';
import { recordConnectionActivityEvent } from './feed-repository.ts';
import {
  generatePrivateStorageKey,
  inspectAndValidateImageBuffer,
} from '../lib/gallery.ts';
import {
  DEFAULT_BANNER_CROP,
  DEFAULT_INTRO_ACCENT_ID,
  DEFAULT_INTRO_STYLE_ID,
  DEFAULT_LAYOUT_ID,
  DEFAULT_THEME_ID,
  MAX_BANNER_BYTES,
  MIN_BANNER_HEIGHT,
  MIN_BANNER_WIDTH,
  VALID_BANNER_TYPES,
  canViewerSeeFeaturedAudience,
  createDefaultProfileWidgets,
  evaluateAchievementBadges,
  filterVisibleWidgetsForViewer,
  isPhotoEligibleForProfileFeaturing,
  isValidPresetBannerId,
  isValidProfileLayoutId,
  isValidProfileThemeId,
  resolveIntroAccent,
  resolveIntroStyle,
  resolvePresetBanner,
  resolveProfileLayout,
  resolveProfileTheme,
  validateBannerCrop,
  validateDecorationsInput,
  validateFeaturedItemsInput,
  validateWidgetsInput,
  type BannerType,
  type FeaturedAudience,
  type FeaturedItemInput,
  type PresetBannerId,
  type ProfileDecorationItem,
  type ProfileWidgetItem,
  type ResolvedFeaturedAlbum,
  type ResolvedFeaturedPhoto,
  type ResolvedProfileCustomization,
} from '../lib/profile-customization.ts';
import type { MediaStorageAdapter } from '../server/storage/types.ts';

function wrapDbError(error: unknown, fallbackMessage: string): never {
  if (error instanceof DomainError) throw error;
  console.error('[ProfileCustomizationRepository]', fallbackMessage, error);
  throw new DomainError(500, 'PROFILE_CUSTOMIZATION_ERROR', fallbackMessage);
}

export interface EligiblePhotoPickerItem {
  id: string;
  primaryAssetId: string;
  thumbnailAssetId: string | null;
  layoutType: string;
  captureMode: string;
  title: string | null;
  caption: string | null;
  collectionName: string | null;
  isFavorite: boolean;
  isDualWithCoParticipant: boolean;
  createdAt: string;
}

export interface EligibleAlbumPickerItem {
  albumName: string;
  photoCount: number;
  coverAssetId: string | null;
}

export interface ProfileCustomizationWorkspacePayload {
  customization: ResolvedProfileCustomization;
  rawFeaturedItems: Array<{
    id: string;
    itemType: 'photo' | 'album';
    photoId: string | null;
    albumName: string | null;
    audience: FeaturedAudience;
    sortOrder: number;
  }>;
  eligiblePhotos: EligiblePhotoPickerItem[];
  eligibleAlbums: EligibleAlbumPickerItem[];
  profileVisibility: 'eligible_discovery' | 'connections_only' | 'hidden';
}

export async function computeVerifiableBadgesAndStats(userId: string) {
  const [userRow] = await db
    .select({ onboardingCompleted: users.onboardingCompleted })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const [photoRows, sessionCountRow, connCountRow, interestCountRow] = await Promise.all([
    db
      .select({
        captureMode: photos.captureMode,
        mediaCategory: photos.mediaCategory,
        layoutId: photos.layoutId,
        editRecipe: photos.editRecipe,
        collectionName: photos.collectionName,
      })
      .from(photos)
      .where(
        and(
          eq(photos.ownerUserId, userId),
          eq(photos.deletionStatus, 'active'),
          eq(photos.moderationStatus, 'active'),
        ),
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(sessions)
      .where(
        and(
          or(eq(sessions.initiatorId, userId), eq(sessions.inviteeId, userId)),
          inArray(sessions.status, ['connected', 'ended']),
        ),
      ),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(connections)
      .where(or(eq(connections.userAId, userId), eq(connections.userBId, userId))),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(userInterests)
      .where(eq(userInterests.userId, userId)),
  ]);

  const activePhotosCount = photoRows.length;
  const savedPhotoboothCount = photoRows.filter(
    (p) => p.captureMode === 'solo' || p.captureMode === 'dual',
  ).length;
  const editedPhotosCount = photoRows.filter(
    (p) => p.mediaCategory === 'edited_composition' || p.editRecipe !== null,
  ).length;
  const distinctLayouts = new Set(photoRows.map((p) => p.layoutId).filter(Boolean));
  const distinctAlbums = new Set(
    photoRows
      .map((p) => p.collectionName?.trim())
      .filter((name): name is string => Boolean(name && name.length > 0 && name !== 'Unsorted')),
  );

  const completedSessionsCount = sessionCountRow[0]?.count ?? 0;
  const mutualConnectionsCount = connCountRow[0]?.count ?? 0;
  const interestsCount = interestCountRow[0]?.count ?? 0;

  const badges = evaluateAchievementBadges({
    savedPhotoboothCount,
    completedSessionsCount,
    editedPhotosCount,
    distinctLayoutsCount: distinctLayouts.size,
    activePhotosCount,
    mutualConnectionsCount,
    onboardingCompleted: Boolean(userRow?.onboardingCompleted),
  });

  const stats = {
    stripsCount: activePhotosCount,
    albumsCount: distinctAlbums.size,
    connectionsCount: mutualConnectionsCount,
    interestsCount,
  };

  return { badges, stats };
}

export async function getResolvedProfileCustomizationForViewer(
  ownerUserId: string,
  viewerUserId: string,
  context: {
    isSelf: boolean;
    isConnection: boolean;
    profileVisibility: 'eligible_discovery' | 'connections_only' | 'hidden';
    includeDisabledForOwner?: boolean;
  },
): Promise<ResolvedProfileCustomization> {
  try {
    const [customRowList, widgetRows, featuredRows, decorationRows, ownerPhotos, badgeAndStats] =
      await Promise.all([
        db
          .select()
          .from(profileCustomizations)
          .where(eq(profileCustomizations.userId, ownerUserId))
          .limit(1),
        db
          .select()
          .from(profileWidgets)
          .where(eq(profileWidgets.userId, ownerUserId))
          .orderBy(asc(profileWidgets.sortOrder)),
        db
          .select()
          .from(profileFeaturedItems)
          .where(eq(profileFeaturedItems.userId, ownerUserId))
          .orderBy(asc(profileFeaturedItems.sortOrder)),
        db
          .select()
          .from(profileDecorations)
          .where(eq(profileDecorations.userId, ownerUserId))
          .orderBy(asc(profileDecorations.zIndex), asc(profileDecorations.createdAt)),
        db
          .select({
            id: photos.id,
            ownerUserId: photos.ownerUserId,
            coParticipantUserId: photos.coParticipantUserId,
            captureMode: photos.captureMode,
            layoutId: photos.layoutId,
            title: photos.title,
            caption: photos.caption,
            primaryAssetId: photos.primaryAssetId,
            thumbnailAssetId: photos.thumbnailAssetId,
            isFavorite: photos.isFavorite,
            collectionName: photos.collectionName,
            deletionStatus: photos.deletionStatus,
            moderationStatus: photos.moderationStatus,
            createdAt: photos.createdAt,
          })
          .from(photos)
          .where(
            and(
              eq(photos.ownerUserId, ownerUserId),
              eq(photos.deletionStatus, 'active'),
              eq(photos.moderationStatus, 'active'),
            ),
          )
          .orderBy(desc(photos.createdAt)),
        computeVerifiableBadgesAndStats(ownerUserId),
      ]);

    const custom = customRowList[0] ?? null;
    const theme = resolveProfileTheme(custom?.themeId ?? DEFAULT_THEME_ID);
    const layout = resolveProfileLayout(custom?.layoutId ?? DEFAULT_LAYOUT_ID);
    const introStyle = resolveIntroStyle(custom?.introStyle ?? DEFAULT_INTRO_STYLE_ID);
    const introAccent = resolveIntroAccent(custom?.introAccent ?? DEFAULT_INTRO_ACCENT_ID);

    // Re-verify custom banner asset live
    let bannerType: BannerType =
      custom && VALID_BANNER_TYPES.includes(custom.bannerType as BannerType)
        ? (custom.bannerType as BannerType)
        : 'none';
    let bannerPresetId: PresetBannerId | null = null;
    let bannerAssetId: string | null = null;

    if (bannerType === 'preset') {
      const preset = resolvePresetBanner(custom?.bannerPresetId);
      if (preset) {
        bannerPresetId = preset.id;
      } else {
        bannerType = 'none';
      }
    } else if (bannerType === 'custom' && custom?.bannerAssetId) {
      const [bannerAsset] = await db
        .select({
          id: photoAssets.id,
          status: photoAssets.status,
          ownerUserId: photoAssets.ownerUserId,
          mediaCategory: photoAssets.mediaCategory,
        })
        .from(photoAssets)
        .where(eq(photoAssets.id, custom.bannerAssetId))
        .limit(1);

      if (
        bannerAsset &&
        bannerAsset.status === 'uploaded' &&
        bannerAsset.ownerUserId === ownerUserId &&
        bannerAsset.mediaCategory === 'profile_banner'
      ) {
        bannerAssetId = bannerAsset.id;
      } else {
        bannerType = 'none';
      }
    } else {
      bannerType = 'none';
    }

    const bannerCrop = custom
      ? validateBannerCrop({
          positionX: custom.bannerPositionX,
          positionY: custom.bannerPositionY,
          zoom: custom.bannerZoom,
        })
      : { ...DEFAULT_BANNER_CROP };

    // Resolve explicit active shares for viewer (if not self) for dual-capture consent check
    const sharedPhotoIds = new Set<string>();
    if (!context.isSelf && ownerPhotos.length > 0) {
      const shareRows = await db
        .select({ photoId: photoShares.photoId })
        .from(photoShares)
        .where(
          and(
            eq(photoShares.ownerUserId, ownerUserId),
            eq(photoShares.recipientUserId, viewerUserId),
            eq(photoShares.status, 'active'),
          ),
        );
      for (const s of shareRows) {
        sharedPhotoIds.add(s.photoId);
      }
    }

    const activePhotoById = new Map(ownerPhotos.map((p) => [p.id, p]));
    const featuredPhotos: ResolvedFeaturedPhoto[] = [];
    const featuredAlbums: ResolvedFeaturedAlbum[] = [];
    const authorizedFeaturedPhotoIds = new Set<string>();

    for (const item of featuredRows) {
      const audience = item.audience as FeaturedAudience;
      const audienceAllowed = canViewerSeeFeaturedAudience({
        audience,
        isSelf: context.isSelf,
        isConnection: context.isConnection,
        profileVisibility: context.profileVisibility,
      });
      if (!audienceAllowed) continue;

      if (item.itemType === 'photo' && item.photoId) {
        const photo = activePhotoById.get(item.photoId);
        if (!photo) continue;
        const eligible = isPhotoEligibleForProfileFeaturing({
          deletionStatus: photo.deletionStatus,
          moderationStatus: photo.moderationStatus,
          captureMode: photo.captureMode,
          coParticipantUserId: photo.coParticipantUserId,
          ownerUserId: photo.ownerUserId,
          viewerUserId,
          hasExplicitViewerShare: sharedPhotoIds.has(photo.id),
        });
        if (!eligible) continue;

        authorizedFeaturedPhotoIds.add(photo.id);
        featuredPhotos.push({
          id: item.id,
          photoId: photo.id,
          audience,
          sortOrder: item.sortOrder,
          primaryAssetId: photo.primaryAssetId,
          thumbnailAssetId: photo.thumbnailAssetId,
          layoutType: photo.layoutId,
          captureMode: photo.captureMode,
          title: photo.title || null,
          caption: photo.caption || null,
          collectionName: photo.collectionName || null,
          isFavorite: photo.isFavorite,
          createdAt: photo.createdAt.toISOString(),
        });
      } else if (item.itemType === 'album' && item.albumName) {
        const albumLower = item.albumName.trim().toLowerCase();
        const albumPhotos = ownerPhotos.filter((photo) => {
          if ((photo.collectionName ?? '').trim().toLowerCase() !== albumLower) return false;
          return isPhotoEligibleForProfileFeaturing({
            deletionStatus: photo.deletionStatus,
            moderationStatus: photo.moderationStatus,
            captureMode: photo.captureMode,
            coParticipantUserId: photo.coParticipantUserId,
            ownerUserId: photo.ownerUserId,
            viewerUserId,
            hasExplicitViewerShare: sharedPhotoIds.has(photo.id),
          });
        });

        if (albumPhotos.length === 0) continue;
        for (const ap of albumPhotos) {
          authorizedFeaturedPhotoIds.add(ap.id);
        }

        featuredAlbums.push({
          id: item.id,
          albumName: item.albumName,
          audience,
          sortOrder: item.sortOrder,
          photoCount: albumPhotos.length,
          coverAssetId: albumPhotos[0].thumbnailAssetId ?? albumPhotos[0].primaryAssetId,
          previewAssetIds: albumPhotos
            .slice(0, 4)
            .map((p) => p.thumbnailAssetId ?? p.primaryAssetId),
        });
      }
    }

    // Favorite memories: owner sees own starred active photos; other viewers ONLY see
    // starred photos that are ALSO authorized in featured photos/albums (zero gallery privacy bypass).
    const favoriteMemories: ResolvedFeaturedPhoto[] = ownerPhotos
      .filter((photo) => {
        if (!photo.isFavorite) return false;
        if (context.isSelf) return true;
        if (!authorizedFeaturedPhotoIds.has(photo.id)) return false;
        return isPhotoEligibleForProfileFeaturing({
          deletionStatus: photo.deletionStatus,
          moderationStatus: photo.moderationStatus,
          captureMode: photo.captureMode,
          coParticipantUserId: photo.coParticipantUserId,
          ownerUserId: photo.ownerUserId,
          viewerUserId,
          hasExplicitViewerShare: sharedPhotoIds.has(photo.id),
        });
      })
      .slice(0, 12)
      .map((photo, idx) => ({
        id: `fav-${photo.id}`,
        photoId: photo.id,
        audience: 'connections_only' as FeaturedAudience,
        sortOrder: idx,
        primaryAssetId: photo.primaryAssetId,
        thumbnailAssetId: photo.thumbnailAssetId,
        layoutType: photo.layoutId,
        captureMode: photo.captureMode,
        title: photo.title || null,
        caption: photo.caption || null,
        collectionName: photo.collectionName || null,
        isFavorite: photo.isFavorite,
        createdAt: photo.createdAt.toISOString(),
      }));

    const rawWidgets: ProfileWidgetItem[] =
      widgetRows.length > 0
        ? widgetRows.map((w) => ({
            id: w.id,
            widgetType: w.widgetType as ProfileWidgetItem['widgetType'],
            enabled: w.enabled,
            sortOrder: w.sortOrder,
            visibility: w.visibility as ProfileWidgetItem['visibility'],
            appearance: w.appearance as ProfileWidgetItem['appearance'],
            config: (w.config ?? {}) as ProfileWidgetItem['config'],
          }))
        : createDefaultProfileWidgets();

    const widgets =
      context.isSelf && context.includeDisabledForOwner
        ? [...rawWidgets].sort((a, b) => a.sortOrder - b.sortOrder)
        : filterVisibleWidgetsForViewer(rawWidgets, {
            isSelf: context.isSelf,
            isConnection: context.isConnection,
          });

    const decorations: ProfileDecorationItem[] = decorationRows.map((d) => ({
      id: d.id,
      decorationId: d.decorationId as ProfileDecorationItem['decorationId'],
      placement: d.placement as ProfileDecorationItem['placement'],
      posX: d.posX,
      posY: d.posY,
      scale: d.scale,
      rotation: d.rotation,
      zIndex: d.zIndex,
    }));

    return {
      themeId: theme.id,
      layoutId: layout.id,
      introStyle,
      introAccent,
      bannerType,
      bannerPresetId,
      bannerAssetId,
      bannerCrop,
      showBadges: custom ? custom.showBadges : true,
      widgets,
      featuredPhotos,
      featuredAlbums,
      favoriteMemories,
      decorations,
      badges: badgeAndStats.badges,
      stats: badgeAndStats.stats,
      updatedAt: custom ? custom.updatedAt.toISOString() : null,
    };
  } catch (error) {
    wrapDbError(error, 'Failed to load profile customization.');
  }
}

export async function getOwnerProfileCustomizationWorkspace(
  userId: string,
): Promise<ProfileCustomizationWorkspacePayload> {
  try {
    const [privacyRowList, featuredRows, ownerPhotos] = await Promise.all([
      db
        .select({ profileVisibility: privacyPreferences.profileVisibility })
        .from(privacyPreferences)
        .where(eq(privacyPreferences.userId, userId))
        .limit(1),
      db
        .select()
        .from(profileFeaturedItems)
        .where(eq(profileFeaturedItems.userId, userId))
        .orderBy(asc(profileFeaturedItems.sortOrder)),
      db
        .select({
          id: photos.id,
          primaryAssetId: photos.primaryAssetId,
          thumbnailAssetId: photos.thumbnailAssetId,
          layoutId: photos.layoutId,
          captureMode: photos.captureMode,
          coParticipantUserId: photos.coParticipantUserId,
          title: photos.title,
          caption: photos.caption,
          collectionName: photos.collectionName,
          isFavorite: photos.isFavorite,
          createdAt: photos.createdAt,
        })
        .from(photos)
        .where(
          and(
            eq(photos.ownerUserId, userId),
            eq(photos.deletionStatus, 'active'),
            eq(photos.moderationStatus, 'active'),
          ),
        )
        .orderBy(desc(photos.createdAt))
        .limit(100),
    ]);

    const profileVisibility = (privacyRowList[0]?.profileVisibility ??
      'eligible_discovery') as 'eligible_discovery' | 'connections_only' | 'hidden';

    const customization = await getResolvedProfileCustomizationForViewer(userId, userId, {
      isSelf: true,
      isConnection: true,
      profileVisibility,
      includeDisabledForOwner: true,
    });

    const eligiblePhotos: EligiblePhotoPickerItem[] = ownerPhotos.map((p) => ({
      id: p.id,
      primaryAssetId: p.primaryAssetId,
      thumbnailAssetId: p.thumbnailAssetId,
      layoutType: p.layoutId,
      captureMode: p.captureMode,
      title: p.title || null,
      caption: p.caption || null,
      collectionName: p.collectionName || null,
      isFavorite: p.isFavorite,
      isDualWithCoParticipant: p.captureMode === 'dual' && Boolean(p.coParticipantUserId),
      createdAt: p.createdAt.toISOString(),
    }));

    const albumMap = new Map<string, EligibleAlbumPickerItem>();
    for (const p of ownerPhotos) {
      const name = (p.collectionName ?? '').trim();
      if (!name || name === 'Unsorted') continue;
      const existing = albumMap.get(name);
      if (existing) {
        existing.photoCount += 1;
      } else {
        albumMap.set(name, {
          albumName: name,
          photoCount: 1,
          coverAssetId: p.thumbnailAssetId ?? p.primaryAssetId,
        });
      }
    }

    return {
      customization,
      rawFeaturedItems: featuredRows.map((item) => ({
        id: item.id,
        itemType: item.itemType as 'photo' | 'album',
        photoId: item.photoId,
        albumName: item.albumName,
        audience: item.audience as FeaturedAudience,
        sortOrder: item.sortOrder,
      })),
      eligiblePhotos,
      eligibleAlbums: Array.from(albumMap.values()),
      profileVisibility,
    };
  } catch (error) {
    wrapDbError(error, 'Failed to load profile customization workspace.');
  }
}

export interface SaveProfileCustomizationPayload {
  themeId?: unknown;
  layoutId?: unknown;
  introStyle?: unknown;
  introAccent?: unknown;
  bannerType?: unknown;
  bannerPresetId?: unknown;
  bannerCrop?: unknown;
  showBadges?: unknown;
  widgets?: unknown;
  featuredItems?: unknown;
  decorations?: unknown;
}

export async function saveOwnerProfileCustomization(
  userId: string,
  payload: SaveProfileCustomizationPayload,
  storage: MediaStorageAdapter,
): Promise<ProfileCustomizationWorkspacePayload> {
  try {
    // Reject invalid theme/layout explicitly on write while reads stay safe-fallback
    if (payload.themeId !== undefined && !isValidProfileThemeId(payload.themeId)) {
      throw new DomainError(400, 'INVALID_THEME', 'Selected profile theme is not supported.');
    }
    if (payload.layoutId !== undefined && !isValidProfileLayoutId(payload.layoutId)) {
      throw new DomainError(400, 'INVALID_LAYOUT', 'Selected profile layout is not supported.');
    }

    const themeId = payload.themeId ? resolveProfileTheme(payload.themeId).id : DEFAULT_THEME_ID;
    const layoutId = payload.layoutId ? resolveProfileLayout(payload.layoutId).id : DEFAULT_LAYOUT_ID;
    const introStyle = resolveIntroStyle(payload.introStyle);
    const introAccent = resolveIntroAccent(payload.introAccent);
    const bannerCrop = validateBannerCrop(payload.bannerCrop);
    const showBadges = payload.showBadges === undefined ? true : Boolean(payload.showBadges);

    const requestedBannerType =
      typeof payload.bannerType === 'string' &&
      VALID_BANNER_TYPES.includes(payload.bannerType as BannerType)
        ? (payload.bannerType as BannerType)
        : 'none';

    let bannerPresetId: PresetBannerId | null = null;
    if (requestedBannerType === 'preset') {
      if (!isValidPresetBannerId(payload.bannerPresetId)) {
        throw new DomainError(400, 'INVALID_PRESET_BANNER', 'Selected preset banner is not valid.');
      }
      bannerPresetId = payload.bannerPresetId;
    }

    const validatedWidgets =
      payload.widgets !== undefined
        ? validateWidgetsInput(payload.widgets)
        : { ok: true as const, value: createDefaultProfileWidgets() };
    if (!validatedWidgets.ok) {
      throw new DomainError(400, validatedWidgets.code, validatedWidgets.message);
    }

    const validatedFeatured =
      payload.featuredItems !== undefined
        ? validateFeaturedItemsInput(payload.featuredItems)
        : { ok: true as const, value: [] as FeaturedItemInput[] };
    if (!validatedFeatured.ok) {
      throw new DomainError(400, validatedFeatured.code, validatedFeatured.message);
    }

    const validatedDecorations =
      payload.decorations !== undefined
        ? validateDecorationsInput(payload.decorations)
        : { ok: true as const, value: [] as ProfileDecorationItem[] };
    if (!validatedDecorations.ok) {
      throw new DomainError(400, validatedDecorations.code, validatedDecorations.message);
    }

    // Verify ownership & active status of every featured photo and album strictly server-side
    const requestedPhotoIds = validatedFeatured.value
      .filter((f) => f.itemType === 'photo' && f.photoId)
      .map((f) => f.photoId!);

    if (requestedPhotoIds.length > 0) {
      const ownedRows = await db
        .select({
          id: photos.id,
          deletionStatus: photos.deletionStatus,
          moderationStatus: photos.moderationStatus,
        })
        .from(photos)
        .where(and(eq(photos.ownerUserId, userId), inArray(photos.id, requestedPhotoIds)));

      const ownedValidIds = new Set(
        ownedRows
          .filter((r) => r.deletionStatus === 'active' && r.moderationStatus === 'active')
          .map((r) => r.id),
      );
      for (const photoId of requestedPhotoIds) {
        if (!ownedValidIds.has(photoId)) {
          throw new DomainError(
            403,
            'FEATURED_PHOTO_UNAUTHORIZED',
            'You can only feature your own active, unrestricted photos.',
          );
        }
      }
    }

    const requestedAlbums = validatedFeatured.value
      .filter((f) => f.itemType === 'album' && f.albumName)
      .map((f) => f.albumName!);

    if (requestedAlbums.length > 0) {
      const ownerAlbumRows = await db
        .select({ collectionName: photos.collectionName })
        .from(photos)
        .where(
          and(
            eq(photos.ownerUserId, userId),
            eq(photos.deletionStatus, 'active'),
            eq(photos.moderationStatus, 'active'),
          ),
        );
      const validAlbumSet = new Set(
        ownerAlbumRows.map((r) => (r.collectionName ?? '').trim().toLowerCase()),
      );
      for (const albumName of requestedAlbums) {
        if (!validAlbumSet.has(albumName.trim().toLowerCase())) {
          throw new DomainError(
            400,
            'FEATURED_ALBUM_NOT_FOUND',
            `Album "${albumName}" does not contain any active photos in your gallery.`,
          );
        }
      }
    }

    const staleBannerAssetToPurge = await db.transaction(async (tx) => {
      let staleAsset: { id: string; storageKey: string } | null = null;
      const [existing] = await tx
        .select()
        .from(profileCustomizations)
        .where(eq(profileCustomizations.userId, userId))
        .limit(1);

      let finalBannerType: BannerType = requestedBannerType;
      let finalBannerAssetId: string | null = existing?.bannerAssetId ?? null;

      if (requestedBannerType === 'custom') {
        if (!finalBannerAssetId) {
          finalBannerType = 'none';
        }
      } else {
        // Switching to 'none' or 'preset': keep custom banner clean by detaching & marking for purge if explicitly switching to none
        if (requestedBannerType === 'none' && existing?.bannerAssetId) {
          const [oldAsset] = await tx
            .select({ id: photoAssets.id, storageKey: photoAssets.storageKey })
            .from(photoAssets)
            .where(
              and(
                eq(photoAssets.id, existing.bannerAssetId),
                eq(photoAssets.ownerUserId, userId),
                eq(photoAssets.mediaCategory, 'profile_banner'),
              ),
            )
            .limit(1);
          if (oldAsset) {
            staleAsset = oldAsset;
          }
          finalBannerAssetId = null;
        }
      }

      const now = new Date();
      await tx
        .insert(profileCustomizations)
        .values({
          userId,
          themeId,
          layoutId,
          introStyle,
          introAccent,
          bannerType: finalBannerType,
          bannerPresetId,
          bannerAssetId: finalBannerAssetId,
          bannerPositionX: bannerCrop.positionX,
          bannerPositionY: bannerCrop.positionY,
          bannerZoom: bannerCrop.zoom,
          showBadges,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: profileCustomizations.userId,
          set: {
            themeId,
            layoutId,
            introStyle,
            introAccent,
            bannerType: finalBannerType,
            bannerPresetId,
            bannerAssetId: finalBannerAssetId,
            bannerPositionX: bannerCrop.positionX,
            bannerPositionY: bannerCrop.positionY,
            bannerZoom: bannerCrop.zoom,
            showBadges,
            updatedAt: now,
          },
        });

      // Replace widgets
      await tx.delete(profileWidgets).where(eq(profileWidgets.userId, userId));
      if (validatedWidgets.value.length > 0) {
        await tx.insert(profileWidgets).values(
          validatedWidgets.value.map((w, idx) => ({
            userId,
            widgetType: w.widgetType,
            enabled: w.enabled,
            sortOrder: idx,
            visibility: w.visibility,
            appearance: w.appearance,
            config: w.config as Record<string, unknown>,
            createdAt: now,
            updatedAt: now,
          })),
        );
      }

      // Replace featured items
      await tx.delete(profileFeaturedItems).where(eq(profileFeaturedItems.userId, userId));
      if (validatedFeatured.value.length > 0) {
        await tx.insert(profileFeaturedItems).values(
          validatedFeatured.value.map((f, idx) => ({
            userId,
            itemType: f.itemType,
            photoId: f.itemType === 'photo' ? f.photoId ?? null : null,
            albumName: f.itemType === 'album' ? f.albumName ?? null : null,
            audience: f.audience,
            sortOrder: idx,
            createdAt: now,
          })),
        );
      }

      // Replace decorations
      await tx.delete(profileDecorations).where(eq(profileDecorations.userId, userId));
      if (validatedDecorations.value.length > 0) {
        await tx.insert(profileDecorations).values(
          validatedDecorations.value.map((d) => ({
            userId,
            decorationId: d.decorationId,
            placement: d.placement,
            posX: d.posX,
            posY: d.posY,
            scale: d.scale,
            rotation: d.rotation,
            zIndex: d.zIndex,
            createdAt: now,
            updatedAt: now,
          })),
        );
      }

      if (staleAsset) {
        await tx.delete(photoAssets).where(eq(photoAssets.id, staleAsset.id));
      }
      return staleAsset;
    });

    if (staleBannerAssetToPurge) {
      await storage.deletePrivateObject(staleBannerAssetToPurge.storageKey).catch(() => {});
    }

    const hasFeaturedAlbum = validatedFeatured.value.some((f) => f.itemType === 'album');
    await recordConnectionActivityEvent(userId, {
      eventType: hasFeaturedAlbum ? 'album_shared' : 'profile_updated',
      audience: 'connections_only',
      summaryText: hasFeaturedAlbum
        ? 'featured a curated album on their profile'
        : 'refreshed their studio profile look',
      metadata: {
        themeId,
        layoutId,
      },
    });

    return getOwnerProfileCustomizationWorkspace(userId);
  } catch (error) {
    wrapDbError(error, 'Failed to save profile customization.');
  }
}

export async function uploadOwnerProfileBanner(
  userId: string,
  file: { buffer: Buffer; declaredMime?: string },
  cropInput: unknown,
  storage: MediaStorageAdapter,
): Promise<{
  bannerAssetId: string;
  width: number;
  height: number;
  mimeType: string;
  workspace: ProfileCustomizationWorkspacePayload;
}> {
  let uploadedStorageKey: string | null = null;
  try {
    const validation = inspectAndValidateImageBuffer(file.buffer, {
      declaredMime: file.declaredMime,
      maxBytes: MAX_BANNER_BYTES,
    });
    if (!validation.valid || !validation.detectedMime || !validation.width || !validation.height || !validation.sha256) {
      throw new DomainError(
        400,
        'INVALID_BANNER_IMAGE',
        validation.error ?? 'Uploaded banner is not a valid PNG, JPEG, or WebP image.',
      );
    }

    if (validation.width < MIN_BANNER_WIDTH || validation.height < MIN_BANNER_HEIGHT) {
      throw new DomainError(
        400,
        'BANNER_DIMENSIONS_TOO_SMALL',
        `Banner image must be at least ${MIN_BANNER_WIDTH}x${MIN_BANNER_HEIGHT} pixels.`,
      );
    }

    const crop = validateBannerCrop(cropInput);
    const assetId = crypto.randomUUID();
    const storageKey = generatePrivateStorageKey({
      ownerUserId: userId,
      mediaCategory: 'profile_banner',
      mimeType: validation.detectedMime,
    });

    const stored = await storage.putPrivateObject({
      storageKey,
      ownerUserId: userId,
      mediaCategory: 'profile_banner',
      mimeType: validation.detectedMime,
      sha256: validation.sha256,
      buffer: file.buffer,
    });
    uploadedStorageKey = stored.storageKey;

    const previousBannerAsset = await db.transaction(async (tx) => {
      let prevAsset: { id: string; storageKey: string } | null = null;
      const [existing] = await tx
        .select({ bannerAssetId: profileCustomizations.bannerAssetId })
        .from(profileCustomizations)
        .where(eq(profileCustomizations.userId, userId))
        .limit(1);

      if (existing?.bannerAssetId) {
        const [oldRow] = await tx
          .select({ id: photoAssets.id, storageKey: photoAssets.storageKey })
          .from(photoAssets)
          .where(
            and(
              eq(photoAssets.id, existing.bannerAssetId),
              eq(photoAssets.ownerUserId, userId),
              eq(photoAssets.mediaCategory, 'profile_banner'),
            ),
          )
          .limit(1);
        if (oldRow) {
          prevAsset = oldRow;
        }
      }

      const now = new Date();
      await tx.insert(photoAssets).values({
        id: assetId,
        ownerUserId: userId,
        mediaCategory: 'profile_banner',
        status: 'uploaded',
        mimeType: validation.detectedMime!,
        byteSize: validation.byteSize ?? file.buffer.length,
        width: validation.width!,
        height: validation.height!,
        storageProvider: stored.provider,
        storageKey: stored.storageKey,
        checksumSha256: validation.sha256!,
        createdAt: now,
        updatedAt: now,
      });

      await tx
        .insert(profileCustomizations)
        .values({
          userId,
          themeId: DEFAULT_THEME_ID,
          layoutId: DEFAULT_LAYOUT_ID,
          introStyle: DEFAULT_INTRO_STYLE_ID,
          introAccent: DEFAULT_INTRO_ACCENT_ID,
          bannerType: 'custom',
          bannerPresetId: null,
          bannerAssetId: assetId,
          bannerPositionX: crop.positionX,
          bannerPositionY: crop.positionY,
          bannerZoom: crop.zoom,
          showBadges: true,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: profileCustomizations.userId,
          set: {
            bannerType: 'custom',
            bannerPresetId: null,
            bannerAssetId: assetId,
            bannerPositionX: crop.positionX,
            bannerPositionY: crop.positionY,
            bannerZoom: crop.zoom,
            updatedAt: now,
          },
        });

      if (prevAsset) {
        await tx.delete(photoAssets).where(eq(photoAssets.id, prevAsset.id));
      }
      return prevAsset;
    });

    if (previousBannerAsset) {
      await storage.deletePrivateObject(previousBannerAsset.storageKey).catch(() => {});
    }

    const workspace = await getOwnerProfileCustomizationWorkspace(userId);
    return {
      bannerAssetId: assetId,
      width: validation.width,
      height: validation.height,
      mimeType: validation.detectedMime,
      workspace,
    };
  } catch (error) {
    if (uploadedStorageKey) {
      await storage.deletePrivateObject(uploadedStorageKey).catch(() => {});
    }
    wrapDbError(error, 'Failed to upload profile banner.');
  }
}

export async function removeOwnerProfileBanner(
  userId: string,
  storage: MediaStorageAdapter,
): Promise<ProfileCustomizationWorkspacePayload> {
  try {
    const oldAsset = await db.transaction(async (tx) => {
      let found: { id: string; storageKey: string } | null = null;
      const [existing] = await tx
        .select({ bannerAssetId: profileCustomizations.bannerAssetId })
        .from(profileCustomizations)
        .where(eq(profileCustomizations.userId, userId))
        .limit(1);

      if (existing?.bannerAssetId) {
        const [assetRow] = await tx
          .select({ id: photoAssets.id, storageKey: photoAssets.storageKey })
          .from(photoAssets)
          .where(
            and(
              eq(photoAssets.id, existing.bannerAssetId),
              eq(photoAssets.ownerUserId, userId),
              eq(photoAssets.mediaCategory, 'profile_banner'),
            ),
          )
          .limit(1);
        if (assetRow) {
          found = assetRow;
        }
      }

      await tx
        .update(profileCustomizations)
        .set({
          bannerType: 'none',
          bannerPresetId: null,
          bannerAssetId: null,
          bannerPositionX: DEFAULT_BANNER_CROP.positionX,
          bannerPositionY: DEFAULT_BANNER_CROP.positionY,
          bannerZoom: DEFAULT_BANNER_CROP.zoom,
          updatedAt: new Date(),
        })
        .where(eq(profileCustomizations.userId, userId));

      if (found) {
        await tx.delete(photoAssets).where(eq(photoAssets.id, found.id));
      }
      return found;
    });

    if (oldAsset) {
      await storage.deletePrivateObject(oldAsset.storageKey).catch(() => {});
    }

    return getOwnerProfileCustomizationWorkspace(userId);
  } catch (error) {
    wrapDbError(error, 'Failed to remove profile banner.');
  }
}

export async function resetOwnerProfileCustomization(
  userId: string,
  storage: MediaStorageAdapter,
): Promise<ProfileCustomizationWorkspacePayload> {
  try {
    const oldAsset = await db.transaction(async (tx) => {
      let found: { id: string; storageKey: string } | null = null;
      const [existing] = await tx
        .select({ bannerAssetId: profileCustomizations.bannerAssetId })
        .from(profileCustomizations)
        .where(eq(profileCustomizations.userId, userId))
        .limit(1);

      if (existing?.bannerAssetId) {
        const [assetRow] = await tx
          .select({ id: photoAssets.id, storageKey: photoAssets.storageKey })
          .from(photoAssets)
          .where(
            and(
              eq(photoAssets.id, existing.bannerAssetId),
              eq(photoAssets.ownerUserId, userId),
              eq(photoAssets.mediaCategory, 'profile_banner'),
            ),
          )
          .limit(1);
        if (assetRow) {
          found = assetRow;
        }
      }

      await tx.delete(profileWidgets).where(eq(profileWidgets.userId, userId));
      await tx.delete(profileFeaturedItems).where(eq(profileFeaturedItems.userId, userId));
      await tx.delete(profileDecorations).where(eq(profileDecorations.userId, userId));
      await tx.delete(profileCustomizations).where(eq(profileCustomizations.userId, userId));

      if (found) {
        await tx.delete(photoAssets).where(eq(photoAssets.id, found.id));
      }
      return found;
    });

    if (oldAsset) {
      await storage.deletePrivateObject(oldAsset.storageKey).catch(() => {});
    }

    return getOwnerProfileCustomizationWorkspace(userId);
  } catch (error) {
    wrapDbError(error, 'Failed to reset profile customization.');
  }
}
