import crypto from 'node:crypto';
import { validateVirtualStudioConfig } from './virtual-studio/catalog.ts';
import type { VirtualStudioConfig } from './virtual-studio/types.ts';
import { normalizeAllowedOrigin, parseAllowedOriginsSet } from './origin-utils.ts';

/**
 * Pure Phase 4 Real-Time Session & Signaling Logic:
 * - 9-state server-authoritative session state machine
 * - Sliding-window invitation rate limiter
 * - Strict WebSocket protocol message parser & validator
 * - Origin allowlist validation
 * - Server-side STUN & short-lived HMAC-SHA1 TURN ICE configuration builder
 */

export const SESSION_STATES = [
  'invitation_pending',
  'invitation_accepted',
  'ready',
  'connecting',
  'connected',
  'reconnecting',
  'ended',
  'failed',
  'expired',
] as const;

export type SessionStatus = (typeof SESSION_STATES)[number];

export const ACTIVE_SESSION_STATES = [
  'invitation_pending',
  'invitation_accepted',
  'ready',
  'connecting',
  'connected',
  'reconnecting',
] as const;

export type ActiveSessionStatus = (typeof ACTIVE_SESSION_STATES)[number];

export const TERMINAL_SESSION_STATES = ['ended', 'failed', 'expired'] as const;
export type TerminalSessionStatus = (typeof TERMINAL_SESSION_STATES)[number];

export const SESSION_INVITATION_STATUSES = [
  'pending',
  'accepted',
  'rejected',
  'canceled',
  'expired',
] as const;
export type SessionInvitationStatus = (typeof SESSION_INVITATION_STATUSES)[number];

export const PARTICIPANT_JOIN_STATUSES = ['invited', 'joined', 'reconnecting', 'left'] as const;
export type ParticipantJoinStatus = (typeof PARTICIPANT_JOIN_STATUSES)[number];

export const INVITATION_TTL_MS = 60_000; // 60 seconds
export const SESSION_MAX_DURATION_MS = 60 * 60 * 1000; // 60 minutes
export const RECONNECT_GRACE_MS = 45_000; // 45 seconds
export const MAX_WS_PAYLOAD_BYTES = 64 * 1024; // 64 KB
export const MAX_SESSION_INVITE_NOTE_LEN = 160;

const TERMINAL_SET = new Set<string>(TERMINAL_SESSION_STATES);
const ACTIVE_SET = new Set<string>(ACTIVE_SESSION_STATES);

export function isTerminalSessionState(status: SessionStatus): boolean {
  return TERMINAL_SET.has(status);
}

export function isActiveSessionState(status: SessionStatus): boolean {
  return ACTIVE_SET.has(status);
}

const ALLOWED_TRANSITIONS: Record<SessionStatus, readonly SessionStatus[]> = {
  invitation_pending: ['invitation_accepted', 'ended', 'expired'],
  invitation_accepted: ['ready', 'connecting', 'ended', 'failed', 'expired'],
  ready: ['connecting', 'connected', 'ended', 'failed', 'expired'],
  connecting: ['connected', 'reconnecting', 'ended', 'failed', 'expired'],
  connected: ['reconnecting', 'ended', 'failed', 'expired'],
  reconnecting: ['connecting', 'connected', 'ended', 'failed', 'expired'],
  ended: [],
  failed: [],
  expired: [],
};

export interface SessionTransitionResult {
  allowed: boolean;
  from: SessionStatus;
  to: SessionStatus;
  code?: string;
  error?: string;
}

/**
 * Authoritative evaluator for all session lifecycle transitions.
 * Terminal states ('ended', 'failed', 'expired') are strictly immutable.
 */
export function evaluateSessionTransition(
  from: SessionStatus,
  to: SessionStatus
): SessionTransitionResult {
  if (from === to) {
    if (isTerminalSessionState(from)) {
      return {
        allowed: false,
        from,
        to,
        code: 'SESSION_TERMINAL',
        error: `Session is already in terminal state "${from}".`,
      };
    }
    return { allowed: true, from, to };
  }

  if (isTerminalSessionState(from)) {
    return {
      allowed: false,
      from,
      to,
      code: 'SESSION_TERMINAL',
      error: `Cannot transition a "${from}" session to "${to}".`,
    };
  }

  const allowedTargets = ALLOWED_TRANSITIONS[from];
  if (!allowedTargets.includes(to)) {
    return {
      allowed: false,
      from,
      to,
      code: 'INVALID_SESSION_TRANSITION',
      error: `Invalid session state transition from "${from}" to "${to}".`,
    };
  }

  return { allowed: true, from, to };
}

/**
 * Checks whether WebRTC SDP/ICE signaling packets may be relayed in a given session state.
 */
export function canRelayWebRtcInState(status: SessionStatus): boolean {
  return (
    status === 'ready' ||
    status === 'connecting' ||
    status === 'connected' ||
    status === 'reconnecting'
  );
}

export function validateSessionInviteNote(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  if (raw === undefined || raw === null || raw === '') {
    return { valid: true, value: '' };
  }
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Invitation note must be text.' };
  }
  const trimmed = raw.trim();
  if (trimmed.length > MAX_SESSION_INVITE_NOTE_LEN) {
    return {
      valid: false,
      value: '',
      error: `Invitation note cannot exceed ${MAX_SESSION_INVITE_NOTE_LEN} characters.`,
    };
  }
  return { valid: true, value: trimmed };
}

/**
 * In-memory sliding-window rate limiter for session invitations & signaling bursts.
 */
export class SlidingWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly buckets = new Map<string, number[]>();

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  checkAndConsume(key: string, now = Date.now()): {
    allowed: boolean;
    remaining: number;
    retryAfterMs: number;
  } {
    const cutoff = now - this.windowMs;
    const existing = this.buckets.get(key) ?? [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= this.maxRequests) {
      this.buckets.set(key, active);
      const oldest = active[0] ?? now;
      return {
        allowed: false,
        remaining: 0,
        retryAfterMs: Math.max(1000, oldest + this.windowMs - now),
      };
    }

    active.push(now);
    this.buckets.set(key, active);
    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - active.length),
      retryAfterMs: 0,
    };
  }

  reset(key?: string) {
    if (key) {
      this.buckets.delete(key);
    } else {
      this.buckets.clear();
    }
  }
}

// --- WebSocket Signaling Protocol Validation ---

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ClientWsMessage =
  | { type: 'auth'; token: string }
  | { type: 'ping'; clientTime?: number }
  | { type: 'session:join'; sessionId: string }
  | {
      type: 'session:media_state';
      sessionId: string;
      mediaConsentGranted?: boolean;
      cameraEnabled?: boolean;
      micEnabled?: boolean;
      readyForTransport?: boolean;
    }
  | {
      type: 'webrtc:offer';
      sessionId: string;
      sdp: { type: 'offer'; sdp: string };
    }
  | {
      type: 'webrtc:answer';
      sessionId: string;
      sdp: { type: 'answer'; sdp: string };
    }
  | {
      type: 'webrtc:ice_candidate';
      sessionId: string;
      candidate: {
        candidate: string;
        sdpMid?: string | null;
        sdpMLineIndex?: number | null;
        usernameFragment?: string | null;
      };
    }
  | { type: 'webrtc:ice_restart'; sessionId: string }
  | {
      type: 'webrtc:connection_state';
      sessionId: string;
      state: 'connecting' | 'connected' | 'disconnected' | 'failed';
    }
  | { type: 'session:leave'; sessionId: string; reason?: string }
  | { type: 'random_match:join' }
  | { type: 'random_match:leave' }
  | { type: 'session:chat'; sessionId: string; text: string; clientMessageId?: string }
  | {
      type: 'session:studio_update';
      sessionId: string;
      config: VirtualStudioConfig;
      expectedRevision?: number;
    }
  | {
      type: 'message:send';
      conversationId: string;
      text?: string;
      photoId?: string;
      replyToMessageId?: string;
      idempotencyKey?: string;
    }
  | { type: 'message:typing'; conversationId: string }
  | { type: 'message:typing_stopped'; conversationId: string }
  | { type: 'message:read'; conversationId: string; upToMessageId?: string };

export type ParsedWsResult =
  | { ok: true; message: ClientWsMessage }
  | { ok: false; code: string; error: string };

const FORBIDDEN_IDENTITY_KEYS = ['userId', 'senderId', 'fromUserId', 'actorId'] as const;

export function parseClientWsMessage(rawText: string): ParsedWsResult {
  if (typeof rawText !== 'string' || rawText.length === 0) {
    return { ok: false, code: 'EMPTY_MESSAGE', error: 'WebSocket message cannot be empty.' };
  }
  if (Buffer.byteLength(rawText, 'utf8') > MAX_WS_PAYLOAD_BYTES) {
    return {
      ok: false,
      code: 'PAYLOAD_TOO_LARGE',
      error: `Message exceeds ${MAX_WS_PAYLOAD_BYTES} bytes limit.`,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, code: 'INVALID_JSON', error: 'WebSocket message must be valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, code: 'INVALID_ENVELOPE', error: 'Message must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;

  // Reject client-supplied identity spoofing fields explicitly
  for (const forbidden of FORBIDDEN_IDENTITY_KEYS) {
    if (forbidden in obj) {
      return {
        ok: false,
        code: 'IDENTITY_SPOOF_REJECTED',
        error: `Client messages must not supply "${forbidden}".`,
      };
    }
  }

  const type = obj.type;
  if (typeof type !== 'string') {
    return { ok: false, code: 'MISSING_TYPE', error: 'Message type is required.' };
  }

  switch (type) {
    case 'auth': {
      if (typeof obj.token !== 'string' || obj.token.trim().length < 8 || obj.token.length > 8192) {
        return { ok: false, code: 'INVALID_AUTH_TOKEN', error: 'Valid auth token is required.' };
      }
      return { ok: true, message: { type: 'auth', token: obj.token.trim() } };
    }

    case 'ping': {
      const clientTime =
        typeof obj.clientTime === 'number' && Number.isFinite(obj.clientTime)
          ? obj.clientTime
          : undefined;
      return { ok: true, message: { type: 'ping', clientTime } };
    }

    case 'session:join': {
      if (typeof obj.sessionId !== 'string' || !UUID_RE.test(obj.sessionId)) {
        return { ok: false, code: 'INVALID_SESSION_ID', error: 'Valid sessionId UUID is required.' };
      }
      return { ok: true, message: { type: 'session:join', sessionId: obj.sessionId } };
    }

    case 'session:media_state': {
      if (typeof obj.sessionId !== 'string' || !UUID_RE.test(obj.sessionId)) {
        return { ok: false, code: 'INVALID_SESSION_ID', error: 'Valid sessionId UUID is required.' };
      }
      const msg: Extract<ClientWsMessage, { type: 'session:media_state' }> = {
        type: 'session:media_state',
        sessionId: obj.sessionId,
      };
      for (const field of [
        'mediaConsentGranted',
        'cameraEnabled',
        'micEnabled',
        'readyForTransport',
      ] as const) {
        if (field in obj) {
          if (typeof obj[field] !== 'boolean') {
            return {
              ok: false,
              code: 'INVALID_MEDIA_STATE',
              error: `${field} must be a boolean.`,
            };
          }
          msg[field] = obj[field] as boolean;
        }
      }
      return { ok: true, message: msg };
    }

    case 'webrtc:offer':
    case 'webrtc:answer': {
      if (typeof obj.sessionId !== 'string' || !UUID_RE.test(obj.sessionId)) {
        return { ok: false, code: 'INVALID_SESSION_ID', error: 'Valid sessionId UUID is required.' };
      }
      const expectedSdpType = type === 'webrtc:offer' ? 'offer' : 'answer';
      const sdpObj = obj.sdp as Record<string, unknown> | undefined;
      if (
        !sdpObj ||
        typeof sdpObj !== 'object' ||
        sdpObj.type !== expectedSdpType ||
        typeof sdpObj.sdp !== 'string' ||
        sdpObj.sdp.length < 10 ||
        sdpObj.sdp.length > 48 * 1024
      ) {
        return {
          ok: false,
          code: 'INVALID_SDP',
          error: `Valid SDP ${expectedSdpType} payload is required.`,
        };
      }
      if (expectedSdpType === 'offer') {
        return {
          ok: true,
          message: {
            type: 'webrtc:offer',
            sessionId: obj.sessionId,
            sdp: { type: 'offer', sdp: sdpObj.sdp },
          },
        };
      }
      return {
        ok: true,
        message: {
          type: 'webrtc:answer',
          sessionId: obj.sessionId,
          sdp: { type: 'answer', sdp: sdpObj.sdp },
        },
      };
    }

    case 'webrtc:ice_candidate': {
      if (typeof obj.sessionId !== 'string' || !UUID_RE.test(obj.sessionId)) {
        return { ok: false, code: 'INVALID_SESSION_ID', error: 'Valid sessionId UUID is required.' };
      }
      const cand = obj.candidate as Record<string, unknown> | undefined;
      if (
        !cand ||
        typeof cand !== 'object' ||
        typeof cand.candidate !== 'string' ||
        cand.candidate.length > 4096
      ) {
        return {
          ok: false,
          code: 'INVALID_ICE_CANDIDATE',
          error: 'Valid ICE candidate object is required.',
        };
      }
      return {
        ok: true,
        message: {
          type: 'webrtc:ice_candidate',
          sessionId: obj.sessionId,
          candidate: {
            candidate: cand.candidate,
            sdpMid: typeof cand.sdpMid === 'string' || cand.sdpMid === null ? cand.sdpMid : null,
            sdpMLineIndex:
              typeof cand.sdpMLineIndex === 'number' || cand.sdpMLineIndex === null
                ? cand.sdpMLineIndex
                : null,
            usernameFragment:
              typeof cand.usernameFragment === 'string' || cand.usernameFragment === null
                ? cand.usernameFragment
                : null,
          },
        },
      };
    }

    case 'webrtc:ice_restart': {
      if (typeof obj.sessionId !== 'string' || !UUID_RE.test(obj.sessionId)) {
        return { ok: false, code: 'INVALID_SESSION_ID', error: 'Valid sessionId UUID is required.' };
      }
      return { ok: true, message: { type: 'webrtc:ice_restart', sessionId: obj.sessionId } };
    }

    case 'webrtc:connection_state': {
      if (typeof obj.sessionId !== 'string' || !UUID_RE.test(obj.sessionId)) {
        return { ok: false, code: 'INVALID_SESSION_ID', error: 'Valid sessionId UUID is required.' };
      }
      const state = obj.state;
      if (
        state !== 'connecting' &&
        state !== 'connected' &&
        state !== 'disconnected' &&
        state !== 'failed'
      ) {
        return {
          ok: false,
          code: 'INVALID_CONNECTION_STATE',
          error: 'Invalid WebRTC connection state report.',
        };
      }
      return {
        ok: true,
        message: {
          type: 'webrtc:connection_state',
          sessionId: obj.sessionId,
          state,
        },
      };
    }

    case 'session:leave': {
      if (typeof obj.sessionId !== 'string' || !UUID_RE.test(obj.sessionId)) {
        return { ok: false, code: 'INVALID_SESSION_ID', error: 'Valid sessionId UUID is required.' };
      }
      const reason =
        typeof obj.reason === 'string' && obj.reason.trim().length > 0
          ? obj.reason.trim().slice(0, 64)
          : undefined;
      return {
        ok: true,
        message: { type: 'session:leave', sessionId: obj.sessionId, reason },
      };
    }

    case 'random_match:join':
      return { ok: true, message: { type: 'random_match:join' } };

    case 'random_match:leave':
      return { ok: true, message: { type: 'random_match:leave' } };

    case 'session:chat': {
      if (typeof obj.sessionId !== 'string' || !UUID_RE.test(obj.sessionId)) {
        return { ok: false, code: 'INVALID_SESSION_ID', error: 'Valid sessionId UUID is required.' };
      }
      if (typeof obj.text !== 'string') {
        return { ok: false, code: 'INVALID_CHAT_TEXT', error: 'Chat message text is required.' };
      }
      const cleanedText = obj.text.replace(/\0/g, '').replace(/\r\n?/g, '\n').trim();
      if (cleanedText.length === 0 || cleanedText.length > 500) {
        return {
          ok: false,
          code: 'INVALID_CHAT_TEXT',
          error: 'Chat message must be between 1 and 500 characters.',
        };
      }
      const clientMessageId =
        typeof obj.clientMessageId === 'string' && obj.clientMessageId.trim().length > 0
          ? obj.clientMessageId.trim().slice(0, 64)
          : undefined;
      return {
        ok: true,
        message: {
          type: 'session:chat',
          sessionId: obj.sessionId,
          text: cleanedText,
          clientMessageId,
        },
      };
    }

    case 'session:studio_update': {
      if (typeof obj.sessionId !== 'string' || !UUID_RE.test(obj.sessionId)) {
        return { ok: false, code: 'INVALID_SESSION_ID', error: 'Valid sessionId UUID is required.' };
      }
      const configCheck = validateVirtualStudioConfig(obj.config);
      if (!configCheck.ok) {
        return { ok: false, code: configCheck.code, error: configCheck.error };
      }
      let expectedRevision: number | undefined;
      if (obj.expectedRevision !== undefined && obj.expectedRevision !== null) {
        if (
          typeof obj.expectedRevision !== 'number' ||
          !Number.isInteger(obj.expectedRevision) ||
          obj.expectedRevision < 0 ||
          obj.expectedRevision > 1_000_000
        ) {
          return {
            ok: false,
            code: 'INVALID_REVISION',
            error: 'expectedRevision must be a non-negative integer.',
          };
        }
        expectedRevision = obj.expectedRevision;
      }
      return {
        ok: true,
        message: {
          type: 'session:studio_update',
          sessionId: obj.sessionId,
          config: configCheck.value,
          expectedRevision,
        },
      };
    }

    case 'message:send': {
      if (typeof obj.conversationId !== 'string' || !UUID_RE.test(obj.conversationId)) {
        return {
          ok: false,
          code: 'INVALID_CONVERSATION_ID',
          error: 'Valid conversationId UUID is required.',
        };
      }
      const hasPhoto = typeof obj.photoId === 'string' && obj.photoId.trim().length > 0;
      if (obj.photoId !== undefined && obj.photoId !== null && obj.photoId !== '') {
        if (typeof obj.photoId !== 'string' || !UUID_RE.test(obj.photoId.trim())) {
          return { ok: false, code: 'INVALID_PHOTO_ID', error: 'Valid photoId UUID is required.' };
        }
      }
      let cleanedText: string | undefined;
      if (obj.text !== undefined && obj.text !== null) {
        if (typeof obj.text !== 'string') {
          return { ok: false, code: 'INVALID_MESSAGE_TEXT', error: 'Message text must be a string.' };
        }
        cleanedText = obj.text.replace(/\0/g, '').replace(/\r\n?/g, '\n').trim();
        if (cleanedText.length > 2000) {
          return {
            ok: false,
            code: 'INVALID_MESSAGE_TEXT',
            error: 'Message cannot exceed 2,000 characters.',
          };
        }
      }
      if (!hasPhoto && (!cleanedText || cleanedText.length === 0)) {
        return {
          ok: false,
          code: 'EMPTY_MESSAGE',
          error: 'Message text or a photo attachment is required.',
        };
      }
      let replyToMessageId: string | undefined;
      if (
        obj.replyToMessageId !== undefined &&
        obj.replyToMessageId !== null &&
        obj.replyToMessageId !== ''
      ) {
        if (typeof obj.replyToMessageId !== 'string' || !UUID_RE.test(obj.replyToMessageId.trim())) {
          return {
            ok: false,
            code: 'INVALID_REPLY_ID',
            error: 'Valid replyToMessageId UUID is required.',
          };
        }
        replyToMessageId = obj.replyToMessageId.trim();
      }
      let idempotencyKey: string | undefined;
      if (
        obj.idempotencyKey !== undefined &&
        obj.idempotencyKey !== null &&
        obj.idempotencyKey !== ''
      ) {
        if (
          typeof obj.idempotencyKey !== 'string' ||
          obj.idempotencyKey.trim().length > 64 ||
          !/^[a-zA-Z0-9._:-]+$/.test(obj.idempotencyKey.trim())
        ) {
          return {
            ok: false,
            code: 'INVALID_IDEMPOTENCY_KEY',
            error: 'Invalid idempotencyKey format.',
          };
        }
        idempotencyKey = obj.idempotencyKey.trim();
      }
      return {
        ok: true,
        message: {
          type: 'message:send',
          conversationId: obj.conversationId,
          text: cleanedText,
          photoId: hasPhoto ? (obj.photoId as string).trim() : undefined,
          replyToMessageId,
          idempotencyKey,
        },
      };
    }

    case 'message:typing':
    case 'message:typing_stopped': {
      if (typeof obj.conversationId !== 'string' || !UUID_RE.test(obj.conversationId)) {
        return {
          ok: false,
          code: 'INVALID_CONVERSATION_ID',
          error: 'Valid conversationId UUID is required.',
        };
      }
      return {
        ok: true,
        message: {
          type,
          conversationId: obj.conversationId,
        },
      };
    }

    case 'message:read': {
      if (typeof obj.conversationId !== 'string' || !UUID_RE.test(obj.conversationId)) {
        return {
          ok: false,
          code: 'INVALID_CONVERSATION_ID',
          error: 'Valid conversationId UUID is required.',
        };
      }
      let upToMessageId: string | undefined;
      if (
        obj.upToMessageId !== undefined &&
        obj.upToMessageId !== null &&
        obj.upToMessageId !== ''
      ) {
        if (typeof obj.upToMessageId !== 'string' || !UUID_RE.test(obj.upToMessageId.trim())) {
          return {
            ok: false,
            code: 'INVALID_MESSAGE_ID',
            error: 'Valid upToMessageId UUID is required.',
          };
        }
        upToMessageId = obj.upToMessageId.trim();
      }
      return {
        ok: true,
        message: {
          type: 'message:read',
          conversationId: obj.conversationId,
          upToMessageId,
        },
      };
    }

    default:
      return {
        ok: false,
        code: 'UNKNOWN_MESSAGE_TYPE',
        error: `Unsupported signaling message type: "${type}".`,
      };
  }
}

// --- WebSocket Origin Validation ---

export function isAllowedWsOrigin(params: {
  origin?: string;
  host?: string;
  forwardedHost?: string;
  appUrl?: string;
  extraAllowedOrigins?: string;
  allowMissingOrigin?: boolean;
}): boolean {
  const origin = params.origin?.trim();
  if (!origin) {
    // Non-browser automated test clients may omit Origin; browsers always send Origin
    return Boolean(params.allowMissingOrigin);
  }

  const normalizedOrigin = normalizeAllowedOrigin(origin);
  if (!normalizedOrigin) {
    return false;
  }

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(normalizedOrigin);
  } catch {
    return false;
  }

  // Same-host check applies only to standard HTTP(S) browser origins (never capacitor://localhost vs local server)
  if (parsedOrigin.protocol === 'http:' || parsedOrigin.protocol === 'https:') {
    const allowedHosts = new Set<string>();
    const addHost = (raw?: string) => {
      if (!raw) return;
      const cleaned = raw.split(',')[0]?.trim().toLowerCase();
      if (cleaned) allowedHosts.add(cleaned);
    };

    addHost(params.host);
    addHost(params.forwardedHost);

    if (params.appUrl) {
      try {
        const u = new URL(params.appUrl);
        allowedHosts.add(u.host.toLowerCase());
      } catch {
        // Ignore malformed APP_URL placeholder
      }
    }

    if (allowedHosts.has(parsedOrigin.host.toLowerCase())) {
      return true;
    }
  }

  if (params.extraAllowedOrigins) {
    const allowedExtras = parseAllowedOriginsSet([params.extraAllowedOrigins]);
    if (allowedExtras.has(normalizedOrigin)) {
      return true;
    }
  }

  return false;
}

// --- Server-Side STUN & Ephemeral TURN ICE Configuration ---

export interface IceServerEntry {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface IceConfigurationResponse {
  iceServers: IceServerEntry[];
  iceTransportPolicy: 'all' | 'relay';
  stunConfigured: boolean;
  turnConfigured: boolean;
  credentialMode: 'ephemeral_hmac' | 'static_env' | 'none';
  ttlSeconds: number | null;
  expiresAt: string | null;
}

const DEFAULT_STUN_URLS = [
  'stun:stun.l.google.com:19302',
  'stun:stun1.l.google.com:19302',
];

function parseUrlList(raw: string | undefined, allowedSchemes: readonly string[]): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => {
      if (!item) return false;
      const lower = item.toLowerCase();
      return allowedSchemes.some((scheme) => lower.startsWith(scheme));
    });
}

/**
 * Builds server-vended WebRTC ICE server config.
 * - Keeps TURN_SHARED_SECRET / TURN_CREDENTIAL strictly on the server.
 * - Generates RFC 8489 / Coturn short-lived HMAC-SHA1 TURN credentials when TURN_SHARED_SECRET is set.
 * - Falls back to static server-env TURN credentials if provided without shared secret.
 * - Falls back honestly to STUN-only when no TURN infrastructure is configured.
 */
export function buildIceConfiguration(params: {
  userId: string;
  env?: Record<string, string | undefined>;
  nowMs?: number;
}): IceConfigurationResponse {
  const env = params.env ?? process.env;
  const nowMs = params.nowMs ?? Date.now();

  const stunUrls = parseUrlList(env.STUN_URLS, ['stun:', 'stuns:']);
  const effectiveStun = stunUrls.length > 0 ? stunUrls : DEFAULT_STUN_URLS;
  const turnUrls = parseUrlList(env.TURN_URLS, ['turn:', 'turns:']);

  const iceServers: IceServerEntry[] = [{ urls: effectiveStun }];

  const sharedSecret = env.TURN_SHARED_SECRET?.trim();
  const staticUser = env.TURN_USERNAME?.trim();
  const staticPass = env.TURN_CREDENTIAL?.trim();

  if (turnUrls.length > 0 && sharedSecret) {
    const rawTtl = Number(env.TURN_CREDENTIAL_TTL_SECONDS ?? 600);
    const ttlSeconds = Number.isFinite(rawTtl)
      ? Math.max(60, Math.min(3600, Math.floor(rawTtl)))
      : 600;
    const expiryUnix = Math.floor(nowMs / 1000) + ttlSeconds;
    const sanitizedUser = params.userId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'member';
    const ephemeralUsername = `${expiryUnix}:${sanitizedUser}`;
    const ephemeralCredential = crypto
      .createHmac('sha1', sharedSecret)
      .update(ephemeralUsername)
      .digest('base64');

    iceServers.push({
      urls: turnUrls,
      username: ephemeralUsername,
      credential: ephemeralCredential,
    });

    return {
      iceServers,
      iceTransportPolicy: 'all',
      stunConfigured: true,
      turnConfigured: true,
      credentialMode: 'ephemeral_hmac',
      ttlSeconds,
      expiresAt: new Date(expiryUnix * 1000).toISOString(),
    };
  }

  if (turnUrls.length > 0 && staticUser && staticPass) {
    iceServers.push({
      urls: turnUrls,
      username: staticUser,
      credential: staticPass,
    });

    return {
      iceServers,
      iceTransportPolicy: 'all',
      stunConfigured: true,
      turnConfigured: true,
      credentialMode: 'static_env',
      ttlSeconds: null,
      expiresAt: null,
    };
  }

  return {
    iceServers,
    iceTransportPolicy: 'all',
    stunConfigured: true,
    turnConfigured: false,
    credentialMode: 'none',
    ttlSeconds: null,
    expiresAt: null,
  };
}
