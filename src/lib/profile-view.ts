import type {
  OwnedPhotoListItem,
  PhotoShareView,
  SharedWithMeItem,
} from './gallery-client';

export interface ProfileGridPhoto {
  photoId: string;
  assetId: string;
  title: string;
  caption: string;
  layoutId: string;
  captureMode: OwnedPhotoListItem['captureMode'];
  isFavorite: boolean;
  createdAt: string;
  sharedDirection?: 'received' | 'sent';
  moderationStatus?: 'active' | 'restricted';
}

export function buildUserProfilePath(username: string): string {
  const cleaned = username.trim().toLowerCase().replace(/^@+/, '');
  return `/u/${encodeURIComponent(cleaned)}`;
}

export function getProfileInitials(displayName: string, fallback = 'DB'): string {
  const cleaned = displayName.trim();
  if (!cleaned) return fallback;
  const initials = cleaned
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  return initials || fallback;
}

export const HIGHLIGHTS_COLLECTION_NAME = 'Highlights';

export function isHighlightPhoto(photo: { collectionName?: string | null }): boolean {
  return (photo.collectionName ?? '').trim().toLowerCase() === HIGHLIGHTS_COLLECTION_NAME.toLowerCase();
}

export function formatHighlightLabel(title: string | null | undefined, fallback = 'Highlight'): string {
  const cleaned = (title ?? '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return fallback;
  return cleaned.length > 20 ? `${cleaned.slice(0, 19).trimEnd()}…` : cleaned;
}

export function selectOwnHighlightPhotos(
  ownedPhotos: readonly OwnedPhotoListItem[],
  maxCount = 12
): ProfileGridPhoto[] {
  return ownedPhotos
    .filter((photo) => isHighlightPhoto(photo))
    .slice(0, Math.max(0, maxCount))
    .map((photo) => ({
      photoId: photo.id,
      assetId: photo.thumbnailAssetId || photo.primaryAsset.id,
      title: photo.title,
      caption: photo.caption,
      layoutId: photo.layoutId,
      captureMode: photo.captureMode,
      isFavorite: photo.isFavorite,
      createdAt: photo.createdAt,
      moderationStatus: photo.moderationStatus,
    }));
}

export function formatProfileStatCount(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0';
  const rounded = Math.floor(value);
  if (rounded >= 10_000) {
    return `${(rounded / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return rounded.toLocaleString();
}

/**
 * Selects only photos that are actively shared between the signed-in viewer
 * and `otherUserId` (either shared by them to the viewer, or actively shared
 * by the viewer to them). Never includes private unshared photos or
 * pending/declined/revoked shares.
 */
export function selectSharedPhotosBetweenUsers(params: {
  otherUserId: string;
  sharedWithMe: readonly SharedWithMeItem[];
  ownedPhotos: readonly OwnedPhotoListItem[];
  outgoingShares: readonly PhotoShareView[];
}): ProfileGridPhoto[] {
  const { otherUserId, sharedWithMe, ownedPhotos, outgoingShares } = params;
  const byPhotoId = new Map<string, ProfileGridPhoto>();

  for (const item of sharedWithMe) {
    if (item.status !== 'active') continue;
    const isFromOther =
      item.owner.userId === otherUserId || item.coParticipant?.userId === otherUserId;
    if (!isFromOther) continue;

    byPhotoId.set(item.photo.id, {
      photoId: item.photo.id,
      assetId: item.photo.thumbnailAssetId || item.photo.primaryAsset.id,
      title: item.photo.title,
      caption: item.photo.caption,
      layoutId: item.photo.layoutId,
      captureMode: item.photo.captureMode,
      isFavorite: false,
      createdAt: item.sharedAt || item.photo.createdAt,
      sharedDirection: 'received',
    });
  }

  const ownedById = new Map<string, OwnedPhotoListItem>();
  for (const photo of ownedPhotos) {
    ownedById.set(photo.id, photo);
  }

  for (const share of outgoingShares) {
    if (share.status !== 'active') continue;
    if (share.recipient.userId !== otherUserId) continue;
    if (byPhotoId.has(share.photoId)) continue;

    const owned = ownedById.get(share.photoId);
    if (!owned) continue;

    byPhotoId.set(owned.id, {
      photoId: owned.id,
      assetId: owned.thumbnailAssetId || owned.primaryAsset.id,
      title: owned.title,
      caption: owned.caption,
      layoutId: owned.layoutId,
      captureMode: owned.captureMode,
      isFavorite: owned.isFavorite,
      createdAt: share.sharedAt || owned.createdAt,
      sharedDirection: 'sent',
      moderationStatus: owned.moderationStatus,
    });
  }

  return Array.from(byPhotoId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}
