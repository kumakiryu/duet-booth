/**
 * Phase 14 — Activity & Social Feed pure domain rules, validation, cursor helpers,
 * privacy/visibility authorization, dual-capture eligibility, and notification deduplication.
 *
 * Pure module with zero DB/DOM/network dependencies so both server and client share
 * identical validation and visibility semantics.
 */

export const FEED_AUDIENCES = ['connections_only', 'everyone', 'only_me'] as const;
export type FeedAudience = (typeof FEED_AUDIENCES)[number];

export const FEED_AUDIENCE_LABELS: Record<FeedAudience, string> = {
  connections_only: 'Connections',
  everyone: 'Everyone',
  only_me: 'Only me',
};

export const FEED_FILTERS = ['all', 'connections', 'mine'] as const;
export type FeedFilter = (typeof FEED_FILTERS)[number];

export const FEED_MODERATION_STATUSES = ['active', 'restricted'] as const;
export type FeedModerationStatus = (typeof FEED_MODERATION_STATUSES)[number];

export const ACTIVITY_EVENT_TYPES = [
  'post_published',
  'album_shared',
  'profile_updated',
] as const;
export type ActivityEventType = (typeof ACTIVITY_EVENT_TYPES)[number];

export const FEED_NOTIFICATION_TYPES = [
  'post_liked',
  'post_commented',
  'comment_replied',
  'connection_activity',
] as const;
export type FeedNotificationType = (typeof FEED_NOTIFICATION_TYPES)[number];

export const MAX_POST_CAPTION_LENGTH = 500;
export const MAX_COMMENT_LENGTH = 500;
export const DEFAULT_FEED_PAGE_LIMIT = 15;
export const MAX_FEED_PAGE_LIMIT = 30;
export const DEFAULT_COMMENTS_PAGE_LIMIT = 20;
export const MAX_COMMENTS_PAGE_LIMIT = 50;
export const DEFAULT_NOTIFICATIONS_LIMIT = 25;
export const MAX_NOTIFICATIONS_LIMIT = 50;
export const COMMENT_EDIT_WINDOW_MS = 15 * 60 * 1000;

const HTML_TAG_RE = /<\/?[a-z][^>]*>/i;
const SCRIPT_PROTOCOL_RE = /(?:javascript:|data:text\/html|<\s*script)/i;
const CONTROL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

export function validatePostAudience(raw: unknown): {
  valid: boolean;
  value: FeedAudience;
  error?: string;
} {
  if (raw === undefined || raw === null || raw === '') {
    return { valid: true, value: 'connections_only' };
  }
  if (typeof raw !== 'string' || !FEED_AUDIENCES.includes(raw as FeedAudience)) {
    return {
      valid: false,
      value: 'connections_only',
      error: 'Choose a valid post audience: connections_only, everyone, or only_me.',
    };
  }
  return { valid: true, value: raw as FeedAudience };
}

export function validateFeedFilter(raw: unknown): FeedFilter {
  if (typeof raw === 'string' && FEED_FILTERS.includes(raw as FeedFilter)) {
    return raw as FeedFilter;
  }
  return 'all';
}

export function clampFeedLimit(raw: unknown, defaultLimit = DEFAULT_FEED_PAGE_LIMIT, maxLimit = MAX_FEED_PAGE_LIMIT): number {
  const parsed =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string'
        ? Number.parseInt(raw, 10)
        : Number.NaN;
  if (!Number.isFinite(parsed) || parsed < 1) return defaultLimit;
  return Math.min(maxLimit, Math.floor(parsed));
}

export function validatePostCaption(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  if (raw === undefined || raw === null) {
    return { valid: true, value: '' };
  }
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Caption must be plain text.' };
  }
  if (CONTROL_CHAR_RE.test(raw)) {
    return { valid: false, value: '', error: 'Caption contains unsupported control characters.' };
  }
  const normalized = raw.replace(/\r\n/g, '\n').trim();
  if (normalized.length > MAX_POST_CAPTION_LENGTH) {
    return {
      valid: false,
      value: normalized,
      error: `Caption must be ${MAX_POST_CAPTION_LENGTH} characters or fewer.`,
    };
  }
  if (HTML_TAG_RE.test(normalized) || SCRIPT_PROTOCOL_RE.test(normalized)) {
    return {
      valid: false,
      value: '',
      error: 'Captions must be plain text and cannot include HTML or scripts.',
    };
  }
  return { valid: true, value: normalized };
}

export function validateCommentBody(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Comment text is required.' };
  }
  if (CONTROL_CHAR_RE.test(raw)) {
    return { valid: false, value: '', error: 'Comment contains unsupported control characters.' };
  }
  const normalized = raw.replace(/\r\n/g, '\n').trim();
  if (normalized.length < 1) {
    return { valid: false, value: '', error: 'Comment cannot be empty.' };
  }
  if (normalized.length > MAX_COMMENT_LENGTH) {
    return {
      valid: false,
      value: normalized,
      error: `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer.`,
    };
  }
  if (HTML_TAG_RE.test(normalized) || SCRIPT_PROTOCOL_RE.test(normalized)) {
    return {
      valid: false,
      value: '',
      error: 'Comments must be plain text and cannot include HTML or scripts.',
    };
  }
  return { valid: true, value: normalized };
}

export interface KeysetCursor {
  createdAt: string;
  id: string;
}

export function encodeKeysetCursor(createdAt: Date | string, id: string): string {
  const iso = createdAt instanceof Date ? createdAt.toISOString() : new Date(createdAt).toISOString();
  const payload = JSON.stringify({ t: iso, id });
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(payload, 'utf8').toString('base64url');
  }
  return btoa(payload).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeKeysetCursor(raw: unknown): KeysetCursor | null {
  if (typeof raw !== 'string' || raw.trim().length === 0 || raw.length > 256) {
    return null;
  }
  try {
    let jsonStr: string;
    if (typeof Buffer !== 'undefined') {
      jsonStr = Buffer.from(raw, 'base64url').toString('utf8');
    } else {
      const padded = raw.replace(/-/g, '+').replace(/_/g, '/');
      jsonStr = atob(padded);
    }
    const parsed = JSON.parse(jsonStr) as { t?: unknown; id?: unknown };
    if (typeof parsed.t !== 'string' || !isValidUuid(parsed.id)) {
      return null;
    }
    const dt = new Date(parsed.t);
    if (Number.isNaN(dt.getTime())) {
      return null;
    }
    return { createdAt: dt.toISOString(), id: parsed.id };
  } catch {
    return null;
  }
}

export interface PhotoPublishEligibilityInput {
  ownerUserId: string;
  actorUserId: string;
  deletionStatus: string;
  moderationStatus: string;
  captureMode: string;
  coParticipantUserId: string | null;
  coParticipantConsentApproved: boolean;
  audience: FeedAudience;
  authorProfileVisibility: string;
}

export interface EligibilityDecision {
  allowed: boolean;
  code?: string;
  reason?: string;
}

/**
 * Enforces explicit photo ownership, active media standing, dual-capture co-participant
 * consent, and profile-visibility alignment before publishing a gallery photo to the feed.
 */
export function evaluatePhotoPublishEligibility(
  input: PhotoPublishEligibilityInput
): EligibilityDecision {
  if (input.ownerUserId !== input.actorUserId) {
    return {
      allowed: false,
      code: 'PHOTO_OWNERSHIP_REQUIRED',
      reason: 'You can only publish photobooth memories saved in your own private gallery.',
    };
  }
  if (input.deletionStatus !== 'active') {
    return {
      allowed: false,
      code: 'PHOTO_DELETED',
      reason: 'Deleted or pending-cleanup photos cannot be published to the feed.',
    };
  }
  if (input.moderationStatus !== 'active') {
    return {
      allowed: false,
      code: 'PHOTO_RESTRICTED',
      reason: 'Restricted media cannot be published to the feed.',
    };
  }
  if (
    input.captureMode === 'dual' &&
    input.coParticipantUserId &&
    input.coParticipantUserId !== input.ownerUserId &&
    !input.coParticipantConsentApproved
  ) {
    return {
      allowed: false,
      code: 'DUAL_CONSENT_REQUIRED',
      reason:
        'Dual photobooth captures require approved co-participant consent before they can be published to the feed.',
    };
  }
  if (input.audience === 'everyone' && input.authorProfileVisibility === 'hidden') {
    return {
      allowed: false,
      code: 'HIDDEN_PROFILE_PUBLIC_POST_DISALLOWED',
      reason:
        'Accounts with Hidden profile visibility cannot publish Everyone posts. Choose Connections or Only me.',
    };
  }
  return { allowed: true };
}

export interface PostVisibilityInput {
  audience: FeedAudience;
  isAuthor: boolean;
  isConnection: boolean;
  isBlocked: boolean;
  authorAccountStatus: string;
  authorProfileVisibility: string;
  postModerationStatus: string;
  postDeletedAt: Date | string | null;
  photoDeletionStatus: string;
  photoModerationStatus: string;
  photoDualConsentValid: boolean;
}

/**
 * Authoritative single source of truth for whether a viewer can read a feed post,
 * react/comment on it, or access its authenticated media via feed authorization.
 */
export function canViewerSeeFeedPost(input: PostVisibilityInput): boolean {
  if (input.postDeletedAt !== null) return false;
  if (input.photoDeletionStatus !== 'active') return false;
  if (input.photoModerationStatus !== 'active') return false;
  if (!input.photoDualConsentValid) return false;
  if (input.postModerationStatus !== 'active') return false;

  if (input.isAuthor) {
    return input.authorAccountStatus !== 'deleted';
  }

  if (input.isBlocked) return false;
  if (input.authorAccountStatus !== 'active') return false;

  if (input.audience === 'only_me') {
    return false;
  }
  if (input.audience === 'connections_only') {
    return input.isConnection;
  }
  // audience === 'everyone'
  if (input.authorProfileVisibility === 'hidden') {
    return false;
  }
  if (input.authorProfileVisibility === 'connections_only') {
    return input.isConnection;
  }
  return true;
}

export function canEditComment(input: {
  actorUserId: string;
  commentAuthorUserId: string;
  commentDeletedAt: Date | string | null;
  commentModerationStatus: string;
  createdAt: Date | string;
  now?: Date;
}): EligibilityDecision {
  if (input.actorUserId !== input.commentAuthorUserId) {
    return { allowed: false, code: 'FORBIDDEN', reason: 'You can only edit your own comments.' };
  }
  if (input.commentDeletedAt !== null) {
    return { allowed: false, code: 'COMMENT_DELETED', reason: 'Deleted comments cannot be edited.' };
  }
  if (input.commentModerationStatus !== 'active') {
    return {
      allowed: false,
      code: 'COMMENT_RESTRICTED',
      reason: 'Restricted comments cannot be edited.',
    };
  }
  const createdMs = new Date(input.createdAt).getTime();
  const nowMs = (input.now ?? new Date()).getTime();
  if (Number.isNaN(createdMs) || nowMs - createdMs > COMMENT_EDIT_WINDOW_MS) {
    return {
      allowed: false,
      code: 'EDIT_WINDOW_EXPIRED',
      reason: 'Comments can only be edited within 15 minutes of posting.',
    };
  }
  return { allowed: true };
}

export function canDeleteComment(input: {
  actorUserId: string;
  actorRole: string;
  commentAuthorUserId: string;
  postAuthorUserId: string;
}): boolean {
  if (input.actorUserId === input.commentAuthorUserId) return true;
  if (input.actorUserId === input.postAuthorUserId) return true;
  return input.actorRole === 'moderator' || input.actorRole === 'admin';
}

export function canEmitActivityEvent(input: {
  showActivityInFeed: boolean;
  audience: FeedAudience;
  profileVisibility: string;
}): boolean {
  if (!input.showActivityInFeed) return false;
  if (input.audience === 'only_me') return false;
  if (input.profileVisibility === 'hidden' && input.audience === 'everyone') return false;
  return true;
}

export function shouldDeliverFeedNotification(input: {
  recipientUserId: string;
  actorUserId: string;
  isBlocked: boolean;
  recipientActivityNotificationsEnabled: boolean;
  recipientAccountStatus: string;
}): boolean {
  if (input.recipientUserId === input.actorUserId) return false;
  if (input.isBlocked) return false;
  if (!input.recipientActivityNotificationsEnabled) return false;
  if (input.recipientAccountStatus !== 'active') return false;
  return true;
}

/**
 * Deterministic deduplication key ensuring repeated like/unlike toggles or duplicate
 * event fanouts never spam duplicate notifications in Cloud SQL.
 */
export function buildNotificationDedupKey(input: {
  recipientUserId: string;
  actorUserId: string;
  notificationType: FeedNotificationType;
  postId?: string | null;
  commentId?: string | null;
  activityEventId?: string | null;
}): string {
  switch (input.notificationType) {
    case 'post_liked':
      return `like:${input.recipientUserId}:${input.actorUserId}:${input.postId ?? 'none'}`;
    case 'post_commented':
      return `comment:${input.recipientUserId}:${input.commentId ?? 'none'}`;
    case 'comment_replied':
      return `reply:${input.recipientUserId}:${input.commentId ?? 'none'}`;
    case 'connection_activity':
      return `activity:${input.recipientUserId}:${input.activityEventId ?? input.postId ?? 'none'}`;
  }
}

export function deduplicateOrderedItems<T extends { id: string }>(
  existing: readonly T[],
  incoming: readonly T[]
): T[] {
  const seen = new Set<string>();
  const merged: T[] = [];
  for (const item of existing) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}
