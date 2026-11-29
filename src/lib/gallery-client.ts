import { auth } from './firebase';
import { resolveApiUrl } from './runtime-config';
import type { AllowedMediaMimeType, PhotoCaptureMode, PhotoConsentDecision, PhotoMediaCategory, PhotoShareStatus } from './gallery';

export interface StorageHealthStatus {
  provider: 'supabase' | 'gcs' | 'local_private' | 'unconfigured';
  configured: boolean;
  isProductionCloudProvider: boolean;
  bucketOrRoot: string | null;
  bucketPrivacyVerified?: boolean;
  missingConfiguration: string[];
  notice: string;
  maxUploadBytes: number;
  signedUrlTtlSeconds: number;
}

export interface GalleryUserSummary {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface PhotoAssetSummary {
  id: string;
  mediaCategory: string;
  mimeType: AllowedMediaMimeType;
  byteSize: number;
  width: number;
  height: number;
  storageProvider: 'supabase' | 'gcs' | 'local_private';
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

export interface GalleryCollectionSummary {
  name: string;
  count: number;
}

export interface GalleryListResponse {
  items: OwnedPhotoListItem[];
  nextCursor: string | null;
  collections: GalleryCollectionSummary[];
  totalActiveCount?: number;
}

export interface PhotoSharesOverviewResponse {
  sharedWithMe: SharedWithMeItem[];
  pendingConsents: PendingConsentRequestView[];
  outgoingShares: PhotoShareView[];
}

export interface SignedReadUrlResponse {
  url: string;
  expiresAt: string;
  ttlSeconds: number;
  mode: 'supabase_signed_url' | 'gcs_signed_url' | 'server_signed_proxy';
}

export interface SavePhotoUploadRequest {
  primaryBlob: Blob;
  thumbnailBlob?: Blob | null;
  sourceBlobs?: Blob[];
  idempotencyKey: string;
  metadata: {
    title: string;
    caption: string;
    collectionName: string;
    layoutId: string;
    captureMode: PhotoCaptureMode;
    mediaCategory: PhotoMediaCategory;
    sessionId?: string | null;
    coParticipantUserId?: string | null;
    editRecipe?: Record<string, unknown> | null;
    confirmSaveConsent: boolean;
  };
  onProgress?: (percent: number) => void;
}

export interface SavePhotoUploadResponse {
  photo: AuthorizedPhotoDetailView;
  deduplicated: boolean;
}

export class GalleryUploadError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'GalleryUploadError';
    this.status = status;
    this.code = code;
  }
}

export function generateUploadIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `duet_${crypto.randomUUID()}`;
  }
  return `duet_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export function formatPhotoBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function formatProviderLabel(provider: StorageHealthStatus['provider']): string {
  switch (provider) {
    case 'supabase':
      return 'Supabase Private Storage (duet-booth)';
    case 'gcs':
      return 'Private Cloud Storage';
    case 'local_private':
      return 'Private Local Storage (Dev)';
    case 'unconfigured':
      return 'Storage Setup Required';
  }
}

/**
 * Generates a crisp private thumbnail Blob (max 440px edge) via browser Canvas
 * so gallery grid cards load quickly while keeping full-resolution archival images intact.
 */
export async function createThumbnailBlob(
  sourceBlob: Blob,
  maxDimension = 440
): Promise<Blob | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }

  const objectUrl = URL.createObjectURL(sourceBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unable to decode image for thumbnail generation.'));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (srcW <= 0 || srcH <= 0) {
      return null;
    }

    const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
    const dstW = Math.max(1, Math.round(srcW * scale));
    const dstH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = dstW;
    canvas.height = dstH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }
    ctx.drawImage(img, 0, 0, dstW, dstH);

    const encoded = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(
        (b) => {
          if (b) {
            resolve(b);
            return;
          }
          canvas.toBlob((fallback) => resolve(fallback), 'image/jpeg', 0.84);
        },
        'image/webp',
        0.82
      );
    });
    return encoded;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function getFreshBearerToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new GalleryUploadError(401, 'UNAUTHORIZED', 'Sign in to save or access private gallery photos.');
  }
  return user.getIdToken();
}

function extensionForMime(mime: string): string {
  if (mime === 'image/jpeg') return 'jpg';
  if (mime === 'image/webp') return 'webp';
  return 'png';
}

/**
 * Uploads a primary composition (+ optional thumbnail & source frames) to POST /api/photos
 * with real XHR upload progress tracking and reusable Idempotency-Key deduplication.
 */
export async function uploadPhotoWithProgress(
  req: SavePhotoUploadRequest
): Promise<SavePhotoUploadResponse> {
  const token = await getFreshBearerToken();
  const form = new FormData();
  form.append('metadata', JSON.stringify(req.metadata));

  const primaryExt = extensionForMime(req.primaryBlob.type || 'image/png');
  form.append('primary', req.primaryBlob, `composition.${primaryExt}`);

  if (req.thumbnailBlob) {
    const thumbExt = extensionForMime(req.thumbnailBlob.type || 'image/webp');
    form.append('thumbnail', req.thumbnailBlob, `thumbnail.${thumbExt}`);
  }

  if (req.sourceBlobs && req.sourceBlobs.length > 0) {
    req.sourceBlobs.slice(0, 6).forEach((blob, idx) => {
      const ext = extensionForMime(blob.type || 'image/png');
      form.append(`source_${idx}`, blob, `source-${idx + 1}.${ext}`);
    });
  }

  return new Promise<SavePhotoUploadResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', resolveApiUrl('/api/photos'), true);
    xhr.timeout = 60_000;
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('Idempotency-Key', req.idempotencyKey);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        const pct = Math.min(99, Math.max(1, Math.round((ev.loaded / ev.total) * 100)));
        req.onProgress?.(pct);
      }
    };

    xhr.onerror = () => {
      reject(
        new GalleryUploadError(
          0,
          'NETWORK_ERROR',
          'Network connection interrupted while uploading. You can safely retry without creating duplicates.'
        )
      );
    };

    xhr.ontimeout = () => {
      reject(
        new GalleryUploadError(
          408,
          'UPLOAD_TIMEOUT',
          'Upload timed out. Click Retry to safely complete the save.'
        )
      );
    };

    xhr.onload = () => {
      let parsed: Record<string, unknown> | null = null;
      try {
        parsed = xhr.responseText ? (JSON.parse(xhr.responseText) as Record<string, unknown>) : null;
      } catch {
        parsed = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && parsed && parsed.photo) {
        req.onProgress?.(100);
        resolve(parsed as unknown as SavePhotoUploadResponse);
        return;
      }

      const code = typeof parsed?.code === 'string' ? parsed.code : 'UPLOAD_FAILED';
      const msg =
        typeof parsed?.error === 'string'
          ? parsed.error
          : `Upload failed with status ${xhr.status}.`;
      reject(new GalleryUploadError(xhr.status, code, msg));
    };

    xhr.send(form);
  });
}

/**
 * Fetches a private media asset binary using Firebase Bearer authorization
 * (never leaks auth tokens in query strings or browser history).
 */
export async function fetchAuthenticatedMediaBlob(
  assetId: string,
  options?: { download?: boolean; signal?: AbortSignal }
): Promise<{ blob: Blob; filename: string | null }> {
  const token = await getFreshBearerToken();
  const qs = options?.download ? '?download=1' : '';
  const response = await fetch(resolveApiUrl(`/api/media/${encodeURIComponent(assetId)}${qs}`), {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal: options?.signal,
    cache: 'no-store',
  });

  if (!response.ok) {
    let message = `Unable to load private photo (${response.status}).`;
    try {
      const data = (await response.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // ignore
    }
    throw new GalleryUploadError(response.status, 'MEDIA_FETCH_FAILED', message);
  }

  const disposition = response.headers.get('Content-Disposition') ?? '';
  const filenameMatch = /filename="([^"]+)"/i.exec(disposition);
  const blob = await response.blob();
  return {
    blob,
    filename: filenameMatch?.[1] ?? null,
  };
}

/**
 * Triggers a clean browser download of an authenticated private media asset.
 */
export async function downloadAuthenticatedMedia(
  assetId: string,
  fallbackFilename: string
): Promise<void> {
  const { blob, filename } = await fetchAuthenticatedMediaBlob(assetId, { download: true });
  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename || fallbackFilename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }
}

/**
 * Requests a short-lived signed read URL from POST /api/media/:assetId/signed-url.
 * Never persisted in browser storage.
 */
export async function requestSignedMediaUrl(
  assetId: string,
  options?: { download?: boolean; ttlSeconds?: number }
): Promise<SignedReadUrlResponse> {
  const token = await getFreshBearerToken();
  const response = await fetch(resolveApiUrl(`/api/media/${encodeURIComponent(assetId)}/signed-url`), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      download: options?.download === true,
      ttlSeconds: options?.ttlSeconds,
    }),
    cache: 'no-store',
  });

  const data = (await response.json()) as SignedReadUrlResponse & { error?: string; code?: string };
  if (!response.ok) {
    throw new GalleryUploadError(
      response.status,
      data.code ?? 'SIGNED_URL_FAILED',
      data.error ?? 'Could not generate a short-lived media URL.'
    );
  }
  return {
    ...data,
    url: resolveApiUrl(data.url),
  };
}
