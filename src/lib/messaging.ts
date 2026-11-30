/**
 * Pure Phase 11 Social Messaging Domain Logic:
 * - Canonical 1:1 conversation pair ordering (prevents duplicate threads)
 * - Strict text, request, reaction, theme, and idempotency key validation
 * - Edit window & deletion eligibility rules
 * - Deterministic cursor pagination codec
 * - Privacy-preserving projections (read receipts, typing, previews, online status)
 * - 6 accessible conversation themes tuned for Warm Studio Light & Darkroom Capture Mode
 */

export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_MESSAGE_REQUEST_LENGTH = 500;
export const MAX_IDEMPOTENCY_KEY_LENGTH = 64;
export const MESSAGE_EDIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const MESSAGE_REQUEST_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
export const TYPING_INDICATOR_TTL_MS = 5_000; // 5 seconds ephemeral timeout

export const VALID_MESSAGE_TYPES = ['text', 'photo', 'system'] as const;
export type MessageType = (typeof VALID_MESSAGE_TYPES)[number];

export const VALID_CONVERSATION_STATUSES = ['active', 'pending_request', 'archived'] as const;
export type ConversationStatus = (typeof VALID_CONVERSATION_STATUSES)[number];

export const VALID_MESSAGE_REQUEST_STATUSES = [
  'pending',
  'accepted',
  'declined',
  'canceled',
  'expired',
] as const;
export type MessageRequestStatus = (typeof VALID_MESSAGE_REQUEST_STATUSES)[number];

export const VALID_MESSAGE_REACTIONS = ['❤️', '😂', '😮', '😢', '🔥', '👍', '👎'] as const;
export type MessageReactionEmoji = (typeof VALID_MESSAGE_REACTIONS)[number];

export const VALID_CONVERSATION_THEMES = [
  'warm_studio',
  'darkroom',
  'lavender',
  'midnight',
  'soft_peach',
  'minimal',
] as const;
export type ConversationThemeId = (typeof VALID_CONVERSATION_THEMES)[number];

export const VALID_MESSAGE_REQUEST_POLICIES = ['everyone_eligible', 'connections_only'] as const;
export type MessageRequestPolicy = (typeof VALID_MESSAGE_REQUEST_POLICIES)[number];

export interface ConversationThemeSpec {
  id: ConversationThemeId;
  label: string;
  description: string;
  swatchSurface: string;
  swatchBubble: string;
  /** Tailwind classes applied to the message thread viewport */
  threadSurfaceClass: string;
  /** Tailwind classes applied to the current user's message bubbles */
  ownBubbleClass: string;
  /** Tailwind classes applied to the peer's message bubbles */
  peerBubbleClass: string;
  /** Tailwind classes applied to the thread header accent bar */
  headerAccentClass: string;
  /** Tailwind classes applied to reply quote bars inside own bubbles */
  ownQuoteClass: string;
  /** Tailwind classes applied to reply quote bars inside peer bubbles */
  peerQuoteClass: string;
}

/**
 * Six curated DuetBooth conversation themes with verified WCAG AA text contrast
 * in both Warm Studio Light and Darkroom Capture Mode (.dark).
 */
export const CONVERSATION_THEMES: Record<ConversationThemeId, ConversationThemeSpec> = {
  warm_studio: {
    id: 'warm_studio',
    label: 'Warm Studio',
    description: 'Paper-warm canvas with DuetBooth shutter crimson accents.',
    swatchSurface: '#F8F7F4',
    swatchBubble: '#E11D48',
    threadSurfaceClass: 'bg-canvas dark:bg-[#111216]',
    ownBubbleClass: 'bg-[#BE123C] text-white dark:bg-[#E11D48] dark:text-white',
    peerBubbleClass:
      'bg-surface text-ink border border-hairline dark:bg-[#1D2028] dark:text-[#F4F4F5] dark:border-[#2D313D]',
    headerAccentClass: 'border-b-hairline',
    ownQuoteClass: 'bg-black/15 border-white/60 text-white/95',
    peerQuoteClass: 'bg-subtle border-shutter/60 text-ink-secondary',
  },
  darkroom: {
    id: 'darkroom',
    label: 'Darkroom',
    description: 'Low-glare charcoal studio surfaces with crisp crimson highlights.',
    swatchSurface: '#14161B',
    swatchBubble: '#E11D48',
    threadSurfaceClass: 'bg-[#13151A] text-[#F4F4F5]',
    ownBubbleClass: 'bg-[#E11D48] text-white',
    peerBubbleClass: 'bg-[#20232C] text-[#F4F4F5] border border-[#313542]',
    headerAccentClass: 'border-b-shutter/30',
    ownQuoteClass: 'bg-black/25 border-white/60 text-white/95',
    peerQuoteClass: 'bg-[#16181F] border-shutter/70 text-[#D4D4D8]',
  },
  lavender: {
    id: 'lavender',
    label: 'Lavender',
    description: 'Soft studio violet wash with deep plum contrast bubbles.',
    swatchSurface: '#F4F1FA',
    swatchBubble: '#6D28D9',
    threadSurfaceClass: 'bg-[#F5F2FB] dark:bg-[#161320]',
    ownBubbleClass: 'bg-[#6D28D9] text-white dark:bg-[#7C3AED] dark:text-white',
    peerBubbleClass:
      'bg-white text-[#1E1633] border border-[#DDD4F2] dark:bg-[#231D33] dark:text-[#F3EEFF] dark:border-[#392F52]',
    headerAccentClass: 'border-b-[#C4B5FD]/60 dark:border-b-[#5B21B6]/50',
    ownQuoteClass: 'bg-black/15 border-white/65 text-white/95',
    peerQuoteClass:
      'bg-[#EFEAF9] border-[#7C3AED] text-[#3B2E5A] dark:bg-[#1A1527] dark:text-[#DDD6FE]',
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight',
    description: 'Deep twilight slate paired with cobalt focus highlights.',
    swatchSurface: '#0F172A',
    swatchBubble: '#1D4ED8',
    threadSurfaceClass: 'bg-[#0F172A] text-[#F1F5F9]',
    ownBubbleClass: 'bg-[#1D4ED8] text-white',
    peerBubbleClass: 'bg-[#1E293B] text-[#F1F5F9] border border-[#334155]',
    headerAccentClass: 'border-b-[#3B82F6]/35',
    ownQuoteClass: 'bg-black/20 border-white/60 text-white/95',
    peerQuoteClass: 'bg-[#0F172A]/80 border-[#60A5FA] text-[#CBD5E1]',
  },
  soft_peach: {
    id: 'soft_peach',
    label: 'Soft Peach',
    description: 'Sunlit apricot tones with warm terracotta ink contrast.',
    swatchSurface: '#FFF5EE',
    swatchBubble: '#C2410C',
    threadSurfaceClass: 'bg-[#FFF7F2] dark:bg-[#1D1512]',
    ownBubbleClass: 'bg-[#C2410C] text-white dark:bg-[#EA580C] dark:text-white',
    peerBubbleClass:
      'bg-white text-[#291811] border border-[#F5D6C6] dark:bg-[#2A1E19] dark:text-[#FFF1E8] dark:border-[#4A3229]',
    headerAccentClass: 'border-b-[#FDBA74]/60 dark:border-b-[#9A3412]/50',
    ownQuoteClass: 'bg-black/15 border-white/65 text-white/95',
    peerQuoteClass:
      'bg-[#FEF0E6] border-[#C2410C] text-[#5C2D1B] dark:bg-[#1F1511] dark:text-[#FED7AA]',
  },
  minimal: {
    id: 'minimal',
    label: 'Minimal',
    description: 'High-clarity monochrome graphite and paper restraint.',
    swatchSurface: '#FAFAFA',
    swatchBubble: '#18181B',
    threadSurfaceClass: 'bg-[#FAFAFA] dark:bg-[#121214]',
    ownBubbleClass: 'bg-[#18181B] text-white dark:bg-[#F4F4F5] dark:text-[#111113]',
    peerBubbleClass:
      'bg-white text-[#18181B] border border-[#E4E4E7] dark:bg-[#222226] dark:text-[#F4F4F5] dark:border-[#34343A]',
    headerAccentClass: 'border-b-hairline',
    ownQuoteClass:
      'bg-white/15 border-white/60 text-white/95 dark:bg-black/10 dark:border-black/50 dark:text-[#18181B]',
    peerQuoteClass:
      'bg-[#F4F4F5] border-[#52525B] text-[#3F3F46] dark:bg-[#18181B] dark:text-[#D4D4D8]',
  },
};

export const CONVERSATION_THEME_LIST: readonly ConversationThemeSpec[] =
  VALID_CONVERSATION_THEMES.map((id) => CONVERSATION_THEMES[id]);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REACTION_SET = new Set<string>(VALID_MESSAGE_REACTIONS);
const THEME_SET = new Set<string>(VALID_CONVERSATION_THEMES);

export function isValidUuid(raw: unknown): raw is string {
  return typeof raw === 'string' && UUID_RE.test(raw.trim());
}

/**
 * Deterministic canonical ordering for 1:1 conversations (userAId < userBId)
 * matching DuetBooth's connections canonical pair invariant.
 */
export function canonicalConversationPair(
  userId1: string,
  userId2: string
): { userAId: string; userBId: string } {
  const a = userId1.trim().toLowerCase();
  const b = userId2.trim().toLowerCase();
  if (!a || !b || a === b) {
    throw new Error('Conversation requires two distinct user IDs.');
  }
  return a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a };
}

/**
 * Sanitizes and validates a chat text body (strips null bytes, normalizes CRLF, enforces length).
 * Rendering remains plain-text only in React (never raw HTML).
 */
export function validateMessageText(
  raw: unknown,
  options?: { allowEmpty?: boolean; maxLength?: number }
): { valid: boolean; value: string; error?: string } {
  const allowEmpty = options?.allowEmpty === true;
  const maxLength = options?.maxLength ?? MAX_MESSAGE_LENGTH;

  if (raw === undefined || raw === null) {
    if (allowEmpty) return { valid: true, value: '' };
    return { valid: false, value: '', error: 'Message text is required.' };
  }
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Message text must be a string.' };
  }

  const cleaned = raw.replace(/\0/g, '').replace(/\r\n?/g, '\n').trim();
  if (!allowEmpty && cleaned.length === 0) {
    return { valid: false, value: '', error: 'Message cannot be empty.' };
  }
  if (cleaned.length > maxLength) {
    return {
      valid: false,
      value: '',
      error: `Message cannot exceed ${maxLength.toLocaleString()} characters.`,
    };
  }
  return { valid: true, value: cleaned };
}

export function validateMessageRequestText(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  return validateMessageText(raw, {
    allowEmpty: false,
    maxLength: MAX_MESSAGE_REQUEST_LENGTH,
  });
}

export function validateReactionEmoji(raw: unknown): {
  valid: boolean;
  value?: MessageReactionEmoji;
  error?: string;
} {
  if (typeof raw !== 'string' || !REACTION_SET.has(raw)) {
    return {
      valid: false,
      error: `Reaction must be one of: ${VALID_MESSAGE_REACTIONS.join(' ')}`,
    };
  }
  return { valid: true, value: raw as MessageReactionEmoji };
}

export function validateConversationTheme(raw: unknown): {
  valid: boolean;
  value?: ConversationThemeId;
  error?: string;
} {
  if (typeof raw !== 'string' || !THEME_SET.has(raw)) {
    return {
      valid: false,
      error: `Theme must be one of: ${VALID_CONVERSATION_THEMES.join(', ')}.`,
    };
  }
  return { valid: true, value: raw as ConversationThemeId };
}

export function validateIdempotencyKey(raw: unknown): {
  valid: boolean;
  value: string | null;
  error?: string;
} {
  if (raw === undefined || raw === null || raw === '') {
    return { valid: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { valid: false, value: null, error: 'Idempotency key must be a string.' };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { valid: true, value: null };
  }
  if (trimmed.length > MAX_IDEMPOTENCY_KEY_LENGTH || !/^[a-zA-Z0-9._:-]+$/.test(trimmed)) {
    return {
      valid: false,
      value: null,
      error: `Idempotency key must be 1-${MAX_IDEMPOTENCY_KEY_LENGTH} URL-safe characters.`,
    };
  }
  return { valid: true, value: trimmed };
}

/**
 * Evaluates whether a user is allowed to edit a specific message.
 * Only own non-deleted text messages within MESSAGE_EDIT_WINDOW_MS (15m) can be edited.
 */
export function evaluateMessageEditEligibility(input: {
  senderId: string | null;
  actorUserId: string;
  messageType: MessageType;
  deletedForEveryoneAt: Date | string | null;
  createdAt: Date | string;
  now?: Date;
}): { allowed: boolean; code?: string; error?: string } {
  if (!input.senderId || input.senderId !== input.actorUserId) {
    return {
      allowed: false,
      code: 'FORBIDDEN_EDIT',
      error: 'You can only edit your own messages.',
    };
  }
  if (input.messageType !== 'text') {
    return {
      allowed: false,
      code: 'MESSAGE_NOT_EDITABLE',
      error: 'Only text messages can be edited.',
    };
  }
  if (input.deletedForEveryoneAt) {
    return {
      allowed: false,
      code: 'MESSAGE_DELETED',
      error: 'Deleted messages cannot be edited.',
    };
  }
  const createdMs =
    input.createdAt instanceof Date
      ? input.createdAt.getTime()
      : new Date(input.createdAt).getTime();
  const nowMs = (input.now ?? new Date()).getTime();
  if (Number.isNaN(createdMs) || nowMs - createdMs > MESSAGE_EDIT_WINDOW_MS) {
    return {
      allowed: false,
      code: 'EDIT_WINDOW_EXPIRED',
      error: 'Messages can only be edited within 15 minutes of sending.',
    };
  }
  return { allowed: true };
}

// --- Cursor Pagination Codec ---

export interface MessageCursorPayload {
  createdAt: string;
  id: string;
}

export function encodeMessageCursor(cursor: MessageCursorPayload): string {
  const json = JSON.stringify({ c: cursor.createdAt, i: cursor.id });
  // Works in both Node and browser environments without Node-only Buffer dependency
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(json, 'utf8').toString('base64url');
  }
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeMessageCursor(raw: string | undefined | null): MessageCursorPayload | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > 512) return null;
  try {
    let json: string;
    if (typeof Buffer !== 'undefined') {
      json = Buffer.from(trimmed, 'base64url').toString('utf8');
    } else {
      const padded = trimmed.replace(/-/g, '+').replace(/_/g, '/');
      json = decodeURIComponent(escape(atob(padded)));
    }
    const parsed = JSON.parse(json) as { c?: unknown; i?: unknown };
    if (
      typeof parsed?.c !== 'string' ||
      typeof parsed?.i !== 'string' ||
      !UUID_RE.test(parsed.i) ||
      Number.isNaN(Date.parse(parsed.c))
    ) {
      return null;
    }
    return { createdAt: parsed.c, id: parsed.i };
  } catch {
    return null;
  }
}

// --- Privacy-Respecting Projections ---

/**
 * Reciprocal read receipt visibility:
 * Read receipts are visible only when BOTH the viewer and the peer allow read receipts.
 */
export function canShowReadReceiptsBetween(
  viewerShowReadReceipts: boolean,
  peerShowReadReceipts: boolean
): boolean {
  return viewerShowReadReceipts && peerShowReadReceipts;
}

/**
 * Typing indicator visibility:
 * Typing indicators are emitted only when the typing user allows sending them
 * AND the recipient allows showing typing indicators.
 */
export function canEmitTypingIndicator(
  senderShowTyping: boolean,
  recipientShowTyping: boolean
): boolean {
  return senderShowTyping && recipientShowTyping;
}

/**
 * Online status in messaging strictly respects the peer's showOnlineStatus preference.
 */
export function resolveMessagingOnlineStatus(input: {
  peerAvailabilityStatus: string;
  peerShowOnlineStatus: string;
  areMutuallyConnected: boolean;
}): string | null {
  if (input.peerShowOnlineStatus === 'everyone_eligible') {
    return input.peerAvailabilityStatus;
  }
  if (input.peerShowOnlineStatus === 'connections_only' && input.areMutuallyConnected) {
    return input.peerAvailabilityStatus;
  }
  return null;
}

/**
 * Builds a clean, single-line preview string respecting deletion & notification preview privacy.
 */
export function buildMessagePreview(input: {
  messageType: MessageType;
  body: string;
  deletedForEveryoneAt?: Date | string | null;
  hideMessagePreviews?: boolean;
}): string {
  if (input.hideMessagePreviews) {
    return 'New message';
  }
  if (input.deletedForEveryoneAt) {
    return 'Message removed';
  }
  const singleLine = input.body.replace(/\s+/g, ' ').trim();
  if (input.messageType === 'photo') {
    if (!singleLine) return 'Sent a photo';
    const clipped = singleLine.length > 72 ? `${singleLine.slice(0, 72)}…` : singleLine;
    return `Photo · ${clipped}`;
  }
  if (!singleLine) {
    return input.messageType === 'system' ? 'Conversation update' : 'Message';
  }
  return singleLine.length > 90 ? `${singleLine.slice(0, 90)}…` : singleLine;
}

/**
 * Summarizes raw reactions into deterministic sorted emoji buckets with count & viewer flag.
 */
export interface MessageReactionSummary {
  emoji: MessageReactionEmoji;
  count: number;
  reactedByMe: boolean;
  userIds: string[];
}

export function summarizeReactions(
  rows: ReadonlyArray<{ emoji: string; userId: string }>,
  viewerUserId: string
): MessageReactionSummary[] {
  const map = new Map<MessageReactionEmoji, { userIds: string[]; reactedByMe: boolean }>();
  for (const row of rows) {
    if (!REACTION_SET.has(row.emoji)) continue;
    const emoji = row.emoji as MessageReactionEmoji;
    const entry = map.get(emoji) ?? { userIds: [], reactedByMe: false };
    if (!entry.userIds.includes(row.userId)) {
      entry.userIds.push(row.userId);
    }
    if (row.userId === viewerUserId) {
      entry.reactedByMe = true;
    }
    map.set(emoji, entry);
  }
  return VALID_MESSAGE_REACTIONS.filter((emoji) => map.has(emoji)).map((emoji) => {
    const entry = map.get(emoji)!;
    return {
      emoji,
      count: entry.userIds.length,
      reactedByMe: entry.reactedByMe,
      userIds: entry.userIds,
    };
  });
}
