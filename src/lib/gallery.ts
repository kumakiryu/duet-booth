import crypto from 'node:crypto';
import { PHOTOBOOTH_LAYOUTS } from './photobooth/layouts.ts';
import { isValidBoothFrameId } from './photobooth/booth-frames.ts';

const VALID_BOOTH_FILTER_ID_SET = new Set<string>([
  'original',
  'natural',
  'warm',
  'vintage',
  'soft',
  'vivid',
  'bw',
  'dreamy',
]);

function isValidBoothFilterId(value: unknown): boolean {
  return typeof value === 'string' && VALID_BOOTH_FILTER_ID_SET.has(value);
}

export const ALLOWED_MEDIA_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export type AllowedMediaMimeType = (typeof ALLOWED_MEDIA_MIME_TYPES)[number];

export const VALID_ASSET_CATEGORIES = [
  'original_capture',
  'photobooth_composition',
  'edited_composition',
  'exported_image',
  'thumbnail',
  'avatar',
  'profile_banner',
] as const;
export type MediaAssetCategory = (typeof VALID_ASSET_CATEGORIES)[number];

export const VALID_PHOTO_CATEGORIES = [
  'photobooth_composition',
  'edited_composition',
  'exported_image',
] as const;
export type PhotoMediaCategory = (typeof VALID_PHOTO_CATEGORIES)[number];

export const VALID_CAPTURE_MODES = ['solo', 'dual', 'upload', 'sample'] as const;
export type PhotoCaptureMode = (typeof VALID_CAPTURE_MODES)[number];

export const VALID_SHARE_STATUSES = [
  'pending_consent',
  'active',
  'declined',
  'revoked',
  'removed_by_recipient',
] as const;
export type PhotoShareStatus = (typeof VALID_SHARE_STATUSES)[number];

export const VALID_CONSENT_TYPES = [
  'owner_save',
  'dual_save_co_participant',
  'owner_share',
  'recipient_share_consent',
  'co_participant_share_consent',
] as const;
export type PhotoConsentType = (typeof VALID_CONSENT_TYPES)[number];

export const VALID_CONSENT_DECISIONS = ['pending', 'approved', 'declined', 'revoked'] as const;
export type PhotoConsentDecision = (typeof VALID_CONSENT_DECISIONS)[number];

export const VALID_DELETION_STATUSES = ['active', 'deleting', 'deleted', 'cleanup_pending'] as const;
export type PhotoDeletionStatus = (typeof VALID_DELETION_STATUSES)[number];

export const DEFAULT_MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
export const MIN_IMAGE_DIMENSION = 16;
export const MAX_IMAGE_DIMENSION = 8192;
export const MAX_RECIPE_JSON_BYTES = 64 * 1024; // 64 KB
export const MAX_SOURCE_FRAMES_PER_PHOTO = 6;
export const MIN_SIGNED_URL_TTL_SECONDS = 30;
export const MAX_SIGNED_URL_TTL_SECONDS = 900;
export const DEFAULT_SIGNED_URL_TTL_SECONDS = 900;

const VALID_LAYOUT_ID_SET = new Set<string>(PHOTOBOOTH_LAYOUTS.map((l) => l.id));
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ParsedImageValidation {
  valid: boolean;
  detectedMime?: AllowedMediaMimeType;
  width?: number;
  height?: number;
  byteSize?: number;
  sha256?: string;
  error?: string;
}

/**
 * Pure binary magic-byte and intrinsic image dimension validator.
 * Rejects spoofed Content-Type headers, non-image payloads, oversized files,
 * and degenerate/extreme dimensions without relying on client-supplied values.
 */
export function inspectAndValidateImageBuffer(
  buffer: Buffer,
  options?: {
    declaredMime?: string;
    maxBytes?: number;
  }
): ParsedImageValidation {
  const maxBytes = options?.maxBytes ?? DEFAULT_MAX_UPLOAD_BYTES;
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { valid: false, error: 'Image payload is empty.' };
  }
  if (buffer.length > maxBytes) {
    const mb = (maxBytes / (1024 * 1024)).toFixed(1);
    return { valid: false, error: `Image exceeds the maximum allowed size of ${mb} MB.` };
  }

  let detectedMime: AllowedMediaMimeType | null = null;
  let dims: { width: number; height: number } | null = null;

  if (isPngMagic(buffer)) {
    detectedMime = 'image/png';
    dims = parsePngDimensions(buffer);
  } else if (isJpegMagic(buffer)) {
    detectedMime = 'image/jpeg';
    dims = parseJpegDimensions(buffer);
  } else if (isWebpMagic(buffer)) {
    detectedMime = 'image/webp';
    dims = parseWebpDimensions(buffer);
  }

  if (!detectedMime) {
    return {
      valid: false,
      error: 'Unsupported or invalid image binary. Only verified PNG, JPEG, and WebP files are accepted.',
    };
  }

  if (options?.declaredMime) {
    const normalized = options.declaredMime.trim().toLowerCase();
    const mapped = normalized === 'image/jpg' ? 'image/jpeg' : normalized;
    if (mapped !== detectedMime) {
      return {
        valid: false,
        error: `Declared MIME type (${options.declaredMime}) does not match actual file format (${detectedMime}).`,
      };
    }
  }

  if (!dims || !Number.isFinite(dims.width) || !Number.isFinite(dims.height)) {
    return { valid: false, error: 'Unable to parse valid image dimensions from binary header.' };
  }

  if (
    dims.width < MIN_IMAGE_DIMENSION ||
    dims.height < MIN_IMAGE_DIMENSION ||
    dims.width > MAX_IMAGE_DIMENSION ||
    dims.height > MAX_IMAGE_DIMENSION
  ) {
    return {
      valid: false,
      error: `Image dimensions (${dims.width}x${dims.height}) must be between ${MIN_IMAGE_DIMENSION}px and ${MAX_IMAGE_DIMENSION}px.`,
    };
  }

  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  return {
    valid: true,
    detectedMime,
    width: dims.width,
    height: dims.height,
    byteSize: buffer.length,
    sha256,
  };
}

function isPngMagic(buf: Buffer): boolean {
  return (
    buf.length >= 24 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  );
}

function parsePngDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 24) return null;
  // IHDR chunk starts at byte 12 ('IHDR')
  if (buf.toString('ascii', 12, 16) !== 'IHDR') return null;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height };
}

function isJpegMagic(buf: Buffer): boolean {
  return buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function parseJpegDimensions(buf: Buffer): { width: number; height: number } | null {
  let offset = 2;
  while (offset + 4 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (offset < buf.length && buf[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= buf.length) break;
    const marker = buf[offset];
    offset += 1;

    // Standalone markers (SOI, EOI, TEM, RST0-RST7)
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (offset + 2 > buf.length) break;
    const segmentLength = buf.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buf.length) break;

    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);

    if (isSof && offset + 7 <= buf.length) {
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      return { width, height };
    }

    offset += segmentLength;
  }
  return null;
}

function isWebpMagic(buf: Buffer): boolean {
  return (
    buf.length >= 30 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WEBP'
  );
}

function parseWebpDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 30) return null;
  const chunkType = buf.toString('ascii', 12, 16);

  if (chunkType === 'VP8X') {
    const widthMinusOne = buf[24] | (buf[25] << 8) | (buf[26] << 16);
    const heightMinusOne = buf[27] | (buf[28] << 8) | (buf[29] << 16);
    return { width: widthMinusOne + 1, height: heightMinusOne + 1 };
  }

  if (chunkType === 'VP8 ') {
    // Lossy VP8 bitstream starts at byte 20; frame tag + 3-byte sync code 0x9d 0x01 0x2a at byte 23
    if (buf.length >= 30 && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
      const width = buf.readUInt16LE(26) & 0x3fff;
      const height = buf.readUInt16LE(28) & 0x3fff;
      return { width, height };
    }
  }

  if (chunkType === 'VP8L') {
    // Lossless VP8L starts with signature byte 0x2f at byte 20
    if (buf.length >= 25 && buf[20] === 0x2f) {
      const bits = buf.readUInt32LE(21);
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >> 14) & 0x3fff) + 1;
      return { width, height };
    }
  }

  return null;
}

export function mimeToExtension(mime: AllowedMediaMimeType): 'png' | 'jpg' | 'webp' {
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/jpeg':
      return 'jpg';
    case 'image/webp':
      return 'webp';
  }
}

/**
 * Generates an unpredictable, non-enumerable server-side storage object key.
 * Never incorporates raw user-supplied filenames, paths, or email addresses.
 */
export function generatePrivateStorageKey(params: {
  ownerUserId: string;
  mediaCategory: MediaAssetCategory;
  mimeType: AllowedMediaMimeType;
  now?: Date;
}): string {
  const now = params.now ?? new Date();
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const ownerBucket = crypto
    .createHash('sha256')
    .update(`duetbooth-owner:${params.ownerUserId}`)
    .digest('hex')
    .slice(0, 16);
  const rand = crypto.randomBytes(16).toString('hex');
  const ext = mimeToExtension(params.mimeType);
  return `private/v1/${ownerBucket}/${yyyy}/${mm}/${params.mediaCategory}_${rand}.${ext}`;
}

/**
 * Validates that a storage key matches our strict server-generated format
 * and contains zero traversal segments or unexpected characters.
 */
export function isValidPrivateStorageKey(key: string): boolean {
  if (!key || typeof key !== 'string') return false;
  if (key.includes('..') || key.startsWith('/') || key.includes('\\') || key.includes('\0')) {
    return false;
  }
  return /^private\/v1\/[a-f0-9]{16}\/\d{4}\/\d{2}\/[a-z_]+_[a-f0-9]{32}\.(png|jpg|webp)$/.test(
    key
  );
}

export function clampSignedUrlTtlSeconds(raw?: number | string): number {
  const num = typeof raw === 'string' ? Number(raw) : raw;
  if (num === undefined || !Number.isFinite(num)) return DEFAULT_SIGNED_URL_TTL_SECONDS;
  return Math.max(MIN_SIGNED_URL_TTL_SECONDS, Math.min(MAX_SIGNED_URL_TTL_SECONDS, Math.floor(num)));
}

/**
 * Generates and verifies short-lived HMAC-SHA256 read tokens for private media access.
 * Tokens are bound to (assetId, viewerUserId, expiresAtUnixSec, downloadFlag).
 * The server STILL re-verifies live DB ownership/share/revocation status on every read.
 */
export function createSignedMediaToken(params: {
  assetId: string;
  viewerUserId: string;
  ttlSeconds?: number;
  download?: boolean;
  secret: string;
  nowMs?: number;
}): { token: string; expiresAt: string; expSec: number; ttlSeconds: number } {
  const ttlSeconds = clampSignedUrlTtlSeconds(params.ttlSeconds);
  const nowMs = params.nowMs ?? Date.now();
  const expSec = Math.floor(nowMs / 1000) + ttlSeconds;
  const dl = params.download ? '1' : '0';
  const payload = `${params.assetId}.${params.viewerUserId}.${expSec}.${dl}`;
  const sig = crypto.createHmac('sha256', params.secret).update(payload).digest('base64url');
  const token = `${Buffer.from(payload, 'utf8').toString('base64url')}.${sig}`;
  return {
    token,
    expiresAt: new Date(expSec * 1000).toISOString(),
    expSec,
    ttlSeconds,
  };
}

export function verifySignedMediaToken(params: {
  token: string;
  expectedAssetId: string;
  secret: string;
  nowMs?: number;
}): { valid: boolean; viewerUserId?: string; download?: boolean; expired?: boolean; error?: string } {
  if (!params.token || typeof params.token !== 'string') {
    return { valid: false, error: 'Missing signed access token.' };
  }
  const parts = params.token.split('.');
  if (parts.length !== 2) {
    return { valid: false, error: 'Malformed signed access token.' };
  }
  const [payloadB64, providedSig] = parts;
  let payload: string;
  try {
    payload = Buffer.from(payloadB64, 'base64url').toString('utf8');
  } catch {
    return { valid: false, error: 'Invalid signed token encoding.' };
  }

  const expectedSig = crypto.createHmac('sha256', params.secret).update(payload).digest('base64url');
  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { valid: false, error: 'Invalid signed access signature.' };
  }

  const fields = payload.split('.');
  if (fields.length !== 4) {
    return { valid: false, error: 'Malformed signed token payload.' };
  }
  const [assetId, viewerUserId, expRaw, dlRaw] = fields;
  if (assetId !== params.expectedAssetId) {
    return { valid: false, error: 'Signed token does not match requested asset.' };
  }
  if (!UUID_REGEX.test(viewerUserId)) {
    return { valid: false, error: 'Invalid signed token viewer scope.' };
  }
  const expSec = Number(expRaw);
  const nowSec = Math.floor((params.nowMs ?? Date.now()) / 1000);
  if (!Number.isFinite(expSec) || nowSec > expSec) {
    return { valid: false, expired: true, error: 'Signed media link has expired.' };
  }

  return {
    valid: true,
    viewerUserId,
    download: dlRaw === '1',
  };
}

export function validatePhotoMetadata(input: {
  title?: unknown;
  caption?: unknown;
  collectionName?: unknown;
  layoutId?: unknown;
  captureMode?: unknown;
  mediaCategory?: unknown;
  idempotencyKey?: unknown;
}): {
  valid: boolean;
  value?: {
    title: string;
    caption: string;
    collectionName: string;
    layoutId: string;
    captureMode: PhotoCaptureMode;
    mediaCategory: PhotoMediaCategory;
    idempotencyKey: string | null;
  };
  error?: string;
} {
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  if (title.length > 120) {
    return { valid: false, error: 'Photo title must be 120 characters or fewer.' };
  }

  const caption = typeof input.caption === 'string' ? input.caption.trim() : '';
  if (caption.length > 240) {
    return { valid: false, error: 'Photo caption must be 240 characters or fewer.' };
  }

  const rawCollection =
    typeof input.collectionName === 'string' && input.collectionName.trim().length > 0
      ? input.collectionName.trim()
      : 'Unsorted';
  if (rawCollection.length > 60) {
    return { valid: false, error: 'Collection name must be 60 characters or fewer.' };
  }

  const layoutId =
    typeof input.layoutId === 'string' && VALID_LAYOUT_ID_SET.has(input.layoutId)
      ? input.layoutId
      : null;
  if (!layoutId) {
    return { valid: false, error: 'Invalid photobooth layout identifier.' };
  }

  const captureMode = (typeof input.captureMode === 'string' ? input.captureMode : 'solo') as PhotoCaptureMode;
  if (!VALID_CAPTURE_MODES.includes(captureMode)) {
    return { valid: false, error: 'Invalid capture mode.' };
  }

  const mediaCategory = (
    typeof input.mediaCategory === 'string' ? input.mediaCategory : 'photobooth_composition'
  ) as PhotoMediaCategory;
  if (!VALID_PHOTO_CATEGORIES.includes(mediaCategory)) {
    return { valid: false, error: 'Invalid photo media category.' };
  }

  let idempotencyKey: string | null = null;
  if (typeof input.idempotencyKey === 'string' && input.idempotencyKey.trim().length > 0) {
    const trimmed = input.idempotencyKey.trim();
    if (trimmed.length > 128 || !/^[a-zA-Z0-9._:-]+$/.test(trimmed)) {
      return { valid: false, error: 'Invalid idempotency key format.' };
    }
    idempotencyKey = trimmed;
  }

  return {
    valid: true,
    value: {
      title,
      caption,
      collectionName: rawCollection,
      layoutId,
      captureMode,
      mediaCategory,
      idempotencyKey,
    },
  };
}

export function validateEditRecipePayload(
  raw: unknown
): { valid: boolean; recipe: Record<string, unknown> | null; error?: string } {
  if (raw === null || raw === undefined) {
    return { valid: true, recipe: null };
  }
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, recipe: null, error: 'Edit recipe must be a JSON object.' };
  }
  const serialized = JSON.stringify(raw);
  if (Buffer.byteLength(serialized, 'utf8') > MAX_RECIPE_JSON_BYTES) {
    return { valid: false, recipe: null, error: 'Edit recipe exceeds maximum size of 64 KB.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) {
    return { valid: false, recipe: null, error: 'Unsupported edit recipe version.' };
  }
  if (typeof obj.layoutId !== 'string' || !VALID_LAYOUT_ID_SET.has(obj.layoutId)) {
    return { valid: false, recipe: null, error: 'Edit recipe contains an unknown layoutId.' };
  }
  if (obj.boothFrameId !== undefined && !isValidBoothFrameId(obj.boothFrameId)) {
    return { valid: false, recipe: null, error: 'Edit recipe contains an unknown boothFrameId.' };
  }
  if (obj.boothFilterId !== undefined && !isValidBoothFilterId(obj.boothFilterId)) {
    return { valid: false, recipe: null, error: 'Edit recipe contains an unknown boothFilterId.' };
  }
  return { valid: true, recipe: obj };
}

export function validateShareNote(raw: unknown): { valid: boolean; value: string; error?: string } {
  if (raw === undefined || raw === null) return { valid: true, value: '' };
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Share note must be text.' };
  }
  const trimmed = raw.trim();
  if (trimmed.length > 200) {
    return { valid: false, value: '', error: 'Share note must be 200 characters or fewer.' };
  }
  return { valid: true, value: trimmed };
}

/**
 * Pure ownership & access-control evaluator.
 * Strictly enforces:
 * - Deleted or deleting photos are never accessible.
 * - Owner can always access their own active photo.
 * - Co-participation in a session NEVER grants automatic access to another user's private photo.
 * - A non-owner can ONLY access a photo if there is an 'active' share record for them AND no block exists.
 */
export function evaluatePhotoReadAccess(params: {
  viewerUserId: string;
  ownerUserId: string;
  deletionStatus: PhotoDeletionStatus;
  shareStatusForViewer?: PhotoShareStatus | null;
  isBlockedBetweenParties?: boolean;
}): { allowed: boolean; role: 'owner' | 'shared_recipient' | 'none'; reason?: string } {
  if (params.deletionStatus !== 'active') {
    return { allowed: false, role: 'none', reason: 'Photo is deleted or unavailable.' };
  }
  if (params.viewerUserId === params.ownerUserId) {
    return { allowed: true, role: 'owner' };
  }
  if (params.isBlockedBetweenParties) {
    return { allowed: false, role: 'none', reason: 'Access blocked due to user block relationship.' };
  }
  if (params.shareStatusForViewer === 'active') {
    return { allowed: true, role: 'shared_recipient' };
  }
  return {
    allowed: false,
    role: 'none',
    reason:
      params.shareStatusForViewer === 'pending_consent'
        ? 'Explicit mutual consent is still pending before this shared photo can be viewed.'
        : params.shareStatusForViewer === 'revoked'
          ? 'Sharing permission for this photo has been revoked.'
          : 'You do not have permission to access this private photo.',
  };
}

/**
 * Pure dual-consent & share state transition evaluator.
 * Ensures:
 * - Dual-capture photos ALWAYS require two independent 'approved' consent records before transitioning to 'active'.
 * - Declining prevents 'active' transition without altering the owner's private copy.
 * - Revocation immediately transitions 'pending_consent' or 'active' to 'revoked'.
 */
export function evaluateShareTransition(params: {
  currentStatus: PhotoShareStatus;
  requiresDualConsent: boolean;
  ownerConsent: PhotoConsentDecision;
  secondPartyConsent: PhotoConsentDecision | null;
  action: 'approve' | 'decline' | 'revoke' | 'remove_reference';
  actorRole: 'owner' | 'co_participant' | 'recipient';
}): { allowed: boolean; nextStatus?: PhotoShareStatus; error?: string } {
  if (params.action === 'revoke') {
    if (params.actorRole !== 'owner' && params.actorRole !== 'co_participant') {
      return { allowed: false, error: 'Only the photo owner or depicted co-participant can revoke sharing.' };
    }
    if (params.currentStatus === 'revoked') {
      return { allowed: false, error: 'Sharing has already been revoked.' };
    }
    if (params.currentStatus === 'declined' || params.currentStatus === 'removed_by_recipient') {
      return { allowed: false, error: `Cannot revoke a share that is already ${params.currentStatus}.` };
    }
    return { allowed: true, nextStatus: 'revoked' };
  }

  if (params.action === 'remove_reference') {
    if (params.actorRole !== 'recipient') {
      return { allowed: false, error: 'Only the recipient can remove their shared gallery reference.' };
    }
    if (params.currentStatus !== 'active') {
      return { allowed: false, error: 'Only active shared references can be removed.' };
    }
    return { allowed: true, nextStatus: 'removed_by_recipient' };
  }

  if (params.currentStatus !== 'pending_consent') {
    return {
      allowed: false,
      error: `Cannot ${params.action} a share request in state "${params.currentStatus}".`,
    };
  }

  if (params.actorRole === 'owner') {
    return {
      allowed: false,
      error: 'The other participant must independently approve or decline this share request.',
    };
  }

  if (params.action === 'decline') {
    return { allowed: true, nextStatus: 'declined' };
  }

  // Approve: independently verify BOTH owner consent and second-party consent
  if (params.ownerConsent !== 'approved') {
    return { allowed: false, error: 'Owner share consent record is missing or not approved.' };
  }
  if (params.requiresDualConsent && params.secondPartyConsent !== 'approved') {
    return { allowed: false, error: 'Second participant consent must be explicitly approved.' };
  }

  return { allowed: true, nextStatus: 'active' };
}

/**
 * Pure deletion state transition validator.
 */
export function evaluateDeletionTransition(
  current: PhotoDeletionStatus,
  next: PhotoDeletionStatus
): boolean {
  const allowed: Record<PhotoDeletionStatus, PhotoDeletionStatus[]> = {
    active: ['deleting'],
    deleting: ['deleted', 'cleanup_pending'],
    cleanup_pending: ['deleted', 'cleanup_pending'],
    deleted: [],
  };
  return allowed[current].includes(next);
}

/**
 * Keyset cursor pagination encoding/decoding for (createdAtIso, id).
 */
export interface GalleryCursor {
  createdAt: string;
  id: string;
}

export function encodeGalleryCursor(cursor: GalleryCursor): string {
  return Buffer.from(JSON.stringify(cursor), 'utf8').toString('base64url');
}

export function decodeGalleryCursor(raw?: string | null): GalleryCursor | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')) as {
      createdAt?: unknown;
      id?: unknown;
    };
    if (
      typeof parsed.createdAt === 'string' &&
      typeof parsed.id === 'string' &&
      !Number.isNaN(Date.parse(parsed.createdAt)) &&
      UUID_REGEX.test(parsed.id)
    ) {
      return { createdAt: parsed.createdAt, id: parsed.id };
    }
    return null;
  } catch {
    return null;
  }
}

export function computePhotoExpiryDate(
  retentionDays: number | null | undefined,
  now: Date = new Date()
): Date | null {
  if (!retentionDays || !Number.isFinite(retentionDays) || retentionDays <= 0) {
    return null;
  }
  return new Date(now.getTime() + retentionDays * 24 * 60 * 60 * 1000);
}
