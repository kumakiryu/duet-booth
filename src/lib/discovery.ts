/**
 * Pure deterministic social discovery scoring, cursor pagination,
 * canonical pair ordering, request state transitions, and safety validation.
 * Zero fabricated compatibility scores or fabricated online status.
 */

export const REQUEST_TTL_DAYS = 14;
export const REQUEST_TTL_MS = REQUEST_TTL_DAYS * 24 * 60 * 60 * 1000;

export const VALID_REPORT_CATEGORIES = [
  'harassment',
  'inappropriate_content',
  'underage_concern',
  'impersonation',
  'spam',
  'non_consensual_sharing',
  'privacy_violation',
  'other',
] as const;

export type ReportCategory = (typeof VALID_REPORT_CATEGORIES)[number];

export const REPORT_CATEGORY_LABELS: Record<ReportCategory, string> = {
  harassment: 'Harassment or unwanted behavior',
  inappropriate_content: 'Inappropriate profile or session content',
  underage_concern: 'Underage concern',
  impersonation: 'Impersonation or fake identity',
  spam: 'Spam or commercial solicitation',
  non_consensual_sharing: 'Non-consensual photo sharing',
  privacy_violation: 'Privacy violation or unauthorized recording',
  other: 'Other safety concern',
};

export type ConnectionRequestStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'canceled'
  | 'expired';

export type RelationshipState =
  | 'self'
  | 'none'
  | 'connected'
  | 'pending_outgoing'
  | 'pending_incoming';

export interface CanonicalPair {
  userAId: string;
  userBId: string;
  lockKey: string;
}

/**
 * Produces canonical lexicographic ordering matching PostgreSQL CHECK (user_a_id < user_b_id).
 */
export function canonicalConnectionPair(userId1: string, userId2: string): CanonicalPair {
  const a = userId1.trim().toLowerCase();
  const b = userId2.trim().toLowerCase();
  if (!a || !b || a === b) {
    throw new Error('Connection pair requires two distinct user IDs.');
  }
  if (a < b) {
    return { userAId: a, userBId: b, lockKey: `duetbooth:pair:${a}:${b}` };
  }
  return { userAId: b, userBId: a, lockKey: `duetbooth:pair:${b}:${a}` };
}

export interface CompatibilityProfileInput {
  interestIds: readonly string[];
  preferredBoothModes: readonly string[];
  connectionIntent: string;
}

export interface CompatibilityBreakdown {
  score: number;
  sharedInterestIds: string[];
  sharedBoothModes: string[];
  intentMatch: boolean;
  reasons: string[];
}

/**
 * Deterministic, transparent compatibility scoring computed strictly from real
 * database attributes:
 *  - 65% Shared Interests (Jaccard overlap)
 *  - 20% Preferred Photobooth Modes (Jaccard overlap)
 *  - 15% Connection Intent alignment
 */
export function computeCompatibility(
  viewer: CompatibilityProfileInput,
  candidate: CompatibilityProfileInput
): CompatibilityBreakdown {
  const viewerInterestSet = new Set(viewer.interestIds);
  const candidateInterestSet = new Set(candidate.interestIds);
  const sharedInterestIds: string[] = [];
  for (const id of candidateInterestSet) {
    if (viewerInterestSet.has(id)) {
      sharedInterestIds.push(id);
    }
  }
  const interestUnionSize = new Set([...viewerInterestSet, ...candidateInterestSet]).size;
  const interestRatio = interestUnionSize > 0 ? sharedInterestIds.length / interestUnionSize : 0;

  const viewerModeSet = new Set(viewer.preferredBoothModes);
  const candidateModeSet = new Set(candidate.preferredBoothModes);
  const sharedBoothModes: string[] = [];
  for (const mode of candidateModeSet) {
    if (viewerModeSet.has(mode)) {
      sharedBoothModes.push(mode);
    }
  }
  const modeUnionSize = new Set([...viewerModeSet, ...candidateModeSet]).size;
  const modeRatio = modeUnionSize > 0 ? sharedBoothModes.length / modeUnionSize : 0;

  const intentMatch =
    Boolean(viewer.connectionIntent) && viewer.connectionIntent === candidate.connectionIntent;
  const intentRatio = intentMatch ? 1 : 0;

  const rawScore = interestRatio * 65 + modeRatio * 20 + intentRatio * 15;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  const reasons: string[] = [];
  if (sharedInterestIds.length === 1) {
    reasons.push('1 shared interest');
  } else if (sharedInterestIds.length > 1) {
    reasons.push(`${sharedInterestIds.length} shared interests`);
  }
  if (sharedBoothModes.length === 1) {
    reasons.push('1 shared booth layout');
  } else if (sharedBoothModes.length > 1) {
    reasons.push(`${sharedBoothModes.length} shared booth layouts`);
  }
  if (intentMatch) {
    reasons.push('Same connection intent');
  }

  return {
    score,
    sharedInterestIds,
    sharedBoothModes,
    intentMatch,
    reasons,
  };
}

export const VALID_DISCOVERY_SCOPES = ['all', 'online', 'not_connected', 'connected'] as const;
export type DiscoveryScope = (typeof VALID_DISCOVERY_SCOPES)[number];

export const VALID_DISCOVERY_SORTS = ['best_match', 'online_first', 'newest'] as const;
export type DiscoverySort = (typeof VALID_DISCOVERY_SORTS)[number];

export interface SortableDiscoveryItem {
  compatibility: {
    score: number;
    sharedInterestIds: readonly string[];
  };
  profile: {
    username: string;
  };
  isOnlineNow?: boolean;
  joinedAt?: string;
}

export interface DiscoveryCursor {
  s: number; // compatibility score
  c: number; // shared interest count
  u: string; // normalized username
  o?: number; // optional offset for non-default sort modes
  m?: DiscoverySort; // sort mode when cursor was issued
}

export function compareDiscoveryCandidates(
  a: SortableDiscoveryItem,
  b: SortableDiscoveryItem
): number {
  if (b.compatibility.score !== a.compatibility.score) {
    return b.compatibility.score - a.compatibility.score;
  }
  const sharedDiff =
    b.compatibility.sharedInterestIds.length - a.compatibility.sharedInterestIds.length;
  if (sharedDiff !== 0) {
    return sharedDiff;
  }
  return a.profile.username.localeCompare(b.profile.username);
}

export function compareDiscoveryBySort(
  a: SortableDiscoveryItem,
  b: SortableDiscoveryItem,
  sort: DiscoverySort = 'best_match'
): number {
  if (sort === 'online_first') {
    const aOnline = a.isOnlineNow ? 1 : 0;
    const bOnline = b.isOnlineNow ? 1 : 0;
    if (bOnline !== aOnline) return bOnline - aOnline;
    return compareDiscoveryCandidates(a, b);
  }
  if (sort === 'newest') {
    const aTime = a.joinedAt ? Date.parse(a.joinedAt) : 0;
    const bTime = b.joinedAt ? Date.parse(b.joinedAt) : 0;
    const safeA = Number.isFinite(aTime) ? aTime : 0;
    const safeB = Number.isFinite(bTime) ? bTime : 0;
    if (safeB !== safeA) return safeB - safeA;
    return compareDiscoveryCandidates(a, b);
  }
  return compareDiscoveryCandidates(a, b);
}

export function encodeDiscoveryCursor(
  item: SortableDiscoveryItem,
  options?: { sort?: DiscoverySort; nextOffset?: number }
): string {
  const payload: DiscoveryCursor = {
    s: item.compatibility.score,
    c: item.compatibility.sharedInterestIds.length,
    u: item.profile.username,
  };
  if (options?.sort && options.sort !== 'best_match' && typeof options.nextOffset === 'number') {
    payload.m = options.sort;
    payload.o = options.nextOffset;
  }
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeDiscoveryCursor(raw: unknown): DiscoveryCursor | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const json = Buffer.from(raw.trim(), 'base64url').toString('utf8');
    const parsed = JSON.parse(json) as Partial<DiscoveryCursor>;
    if (
      typeof parsed.s === 'number' &&
      Number.isInteger(parsed.s) &&
      typeof parsed.c === 'number' &&
      Number.isInteger(parsed.c) &&
      typeof parsed.u === 'string' &&
      parsed.u.length >= 3 &&
      parsed.u.length <= 24
    ) {
      const cursor: DiscoveryCursor = { s: parsed.s, c: parsed.c, u: parsed.u };
      if (
        typeof parsed.o === 'number' &&
        Number.isInteger(parsed.o) &&
        parsed.o >= 0 &&
        typeof parsed.m === 'string' &&
        (VALID_DISCOVERY_SORTS as readonly string[]).includes(parsed.m)
      ) {
        cursor.o = parsed.o;
        cursor.m = parsed.m as DiscoverySort;
      }
      return cursor;
    }
    return null;
  } catch {
    return null;
  }
}

export function isAfterDiscoveryCursor(
  item: SortableDiscoveryItem,
  cursor: DiscoveryCursor
): boolean {
  const score = item.compatibility.score;
  const shared = item.compatibility.sharedInterestIds.length;
  const username = item.profile.username;

  if (score !== cursor.s) return score < cursor.s;
  if (shared !== cursor.c) return shared < cursor.c;
  return username.localeCompare(cursor.u) > 0;
}

export function evaluateRequestTransition(
  currentStatus: ConnectionRequestStatus,
  action: 'accept' | 'decline' | 'cancel',
  actorRole: 'sender' | 'recipient' | 'none'
): { allowed: boolean; nextStatus?: ConnectionRequestStatus; code?: string; error?: string } {
  if (actorRole === 'none') {
    return {
      allowed: false,
      code: 'FORBIDDEN',
      error: 'You are not authorized to act on this connection request.',
    };
  }
  if (action === 'cancel' && actorRole !== 'sender') {
    return {
      allowed: false,
      code: 'FORBIDDEN',
      error: 'Only the sender can cancel an outgoing connection request.',
    };
  }
  if ((action === 'accept' || action === 'decline') && actorRole !== 'recipient') {
    return {
      allowed: false,
      code: 'FORBIDDEN',
      error: 'Only the recipient can accept or decline a connection request.',
    };
  }
  if (currentStatus === 'expired') {
    return {
      allowed: false,
      code: 'REQUEST_EXPIRED',
      error: 'This connection request has expired.',
    };
  }
  if (currentStatus !== 'pending') {
    return {
      allowed: false,
      code: 'INVALID_STATE_TRANSITION',
      error: `Cannot ${action} a request that is already ${currentStatus}.`,
    };
  }

  const nextStatus: ConnectionRequestStatus =
    action === 'accept' ? 'accepted' : action === 'decline' ? 'declined' : 'canceled';
  return { allowed: true, nextStatus };
}

export function validateRequestNote(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  if (raw === undefined || raw === null) {
    return { valid: true, value: '' };
  }
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Request note must be text.' };
  }
  const value = raw.trim();
  if (value.length > 200) {
    return { valid: false, value, error: 'Intro note must be 200 characters or fewer.' };
  }
  return { valid: true, value };
}

export function validateBlockReason(raw: unknown): {
  valid: boolean;
  value: string | null;
  error?: string;
} {
  if (raw === undefined || raw === null || raw === '') {
    return { valid: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { valid: false, value: null, error: 'Block reason must be text.' };
  }
  const value = raw.trim();
  if (value.length > 240) {
    return { valid: false, value: null, error: 'Block reason must be 240 characters or fewer.' };
  }
  return { valid: true, value: value || null };
}

export function validateReportPayload(raw: unknown): {
  valid: boolean;
  category?: ReportCategory;
  details: string;
  alsoBlock: boolean;
  error?: string;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, details: '', alsoBlock: false, error: 'Invalid report payload.' };
  }
  const input = raw as Record<string, unknown>;
  if (
    typeof input.category !== 'string' ||
    !VALID_REPORT_CATEGORIES.includes(input.category as ReportCategory)
  ) {
    return {
      valid: false,
      details: '',
      alsoBlock: false,
      error: 'Select a valid report category.',
    };
  }
  const rawDetails = input.details ?? '';
  if (typeof rawDetails !== 'string') {
    return {
      valid: false,
      details: '',
      alsoBlock: false,
      error: 'Report details must be text.',
    };
  }
  const details = rawDetails.trim();
  if (details.length > 1000) {
    return {
      valid: false,
      details,
      alsoBlock: false,
      error: 'Report details must be 1000 characters or fewer.',
    };
  }
  const alsoBlock = input.alsoBlock === true;
  return {
    valid: true,
    category: input.category as ReportCategory,
    details,
    alsoBlock,
  };
}
