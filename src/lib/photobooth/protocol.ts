import { isValidPhotoboothLayoutId } from './layouts';
import {
  SUPPORTED_COUNTDOWNS,
  type CountdownDuration,
  type PhotoboothLayoutId,
} from './types';

/**
 * Maximum byte length permitted for any RTCDataChannel capture coordination message.
 * Guarantees the DataChannel carries lightweight coordination metadata ONLY — never photo blobs.
 */
export const MAX_CAPTURE_DC_BYTES = 16 * 1024;
export const CAPTURE_PROTOCOL_VERSION = 1 as const;

const ID_REGEX = /^[a-zA-Z0-9_-]{4,80}$/;

function isValidId(value: unknown): value is string {
  return typeof value === 'string' && ID_REGEX.test(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function isValidCountdownDuration(value: unknown): value is CountdownDuration {
  return typeof value === 'number' && (SUPPORTED_COUNTDOWNS as readonly number[]).includes(value);
}

interface CaptureEnvelopeBase {
  readonly v: typeof CAPTURE_PROTOCOL_VERSION;
  readonly msgId: string;
  readonly sessionId: string;
  readonly sentAtMs: number;
}

export type CaptureProtocolMessage =
  | (CaptureEnvelopeBase & {
      readonly type: 'capture:clock_ping';
      readonly pingId: string;
      readonly t0LocalMs: number;
    })
  | (CaptureEnvelopeBase & {
      readonly type: 'capture:clock_pong';
      readonly pingId: string;
      readonly t0LocalMs: number;
      readonly t1RemoteMs: number;
      readonly t2RemoteMs: number;
    })
  | (CaptureEnvelopeBase & {
      readonly type: 'capture:prepare_request';
      readonly sequenceId: string;
      readonly initiatorUserId: string;
      readonly layoutId: PhotoboothLayoutId;
      readonly shotCount: number;
      readonly countdownSeconds: CountdownDuration;
      readonly interShotDelayMs: number;
      readonly shotIds: readonly string[];
    })
  | (CaptureEnvelopeBase & {
      readonly type: 'capture:prepare_response';
      readonly sequenceId: string;
      readonly accepted: boolean;
      readonly reason?: string;
    })
  | (CaptureEnvelopeBase & {
      readonly type: 'capture:readiness';
      readonly sequenceId: string;
      readonly ready: boolean;
      readonly cameraAvailable: boolean;
      readonly reason?: string;
    })
  | (CaptureEnvelopeBase & {
      readonly type: 'capture:schedule_shot';
      readonly sequenceId: string;
      readonly shotId: string;
      readonly shotIndex: number;
      readonly attempt: number;
      readonly countdownSeconds: CountdownDuration;
      readonly scheduledAtCoordinatorMs: number;
      readonly clockRttMs: number;
    })
  | (CaptureEnvelopeBase & {
      readonly type: 'capture:shot_ack';
      readonly sequenceId: string;
      readonly shotId: string;
      readonly shotIndex: number;
      readonly attempt: number;
      readonly status: 'captured' | 'failed';
      readonly actualCapturedAtCoordinatorMs: number | null;
      readonly deviationMs: number | null;
      readonly width?: number;
      readonly height?: number;
      readonly error?: string;
    })
  | (CaptureEnvelopeBase & {
      readonly type: 'capture:retake_request';
      readonly sequenceId: string;
      readonly shotId: string;
      readonly shotIndex: number;
      readonly newAttempt: number;
      readonly countdownSeconds: CountdownDuration;
      readonly requestedByUserId: string;
    })
  | (CaptureEnvelopeBase & {
      readonly type: 'capture:retake_response';
      readonly sequenceId: string;
      readonly shotId: string;
      readonly shotIndex: number;
      readonly newAttempt: number;
      readonly accepted: boolean;
      readonly reason?: string;
    })
  | (CaptureEnvelopeBase & {
      readonly type: 'capture:cancel';
      readonly sequenceId: string;
      readonly reason: string;
    });

export type ParseCaptureMessageResult =
  | { readonly ok: true; readonly message: CaptureProtocolMessage }
  | { readonly ok: false; readonly code: string; readonly error: string };

function byteLengthUtf8(str: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).byteLength;
  }
  return str.length * 2;
}

export function createUniqueId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

export function serializeCaptureMessage(message: CaptureProtocolMessage): string {
  const encoded = JSON.stringify(message);
  if (byteLengthUtf8(encoded) > MAX_CAPTURE_DC_BYTES) {
    throw new Error('Capture coordination message exceeds maximum allowed DataChannel size.');
  }
  return encoded;
}

export function parseCaptureMessage(
  raw: string,
  expectedSessionId?: string
): ParseCaptureMessageResult {
  if (typeof raw !== 'string' || raw.length === 0) {
    return { ok: false, code: 'EMPTY_PAYLOAD', error: 'Capture message payload is empty.' };
  }
  if (byteLengthUtf8(raw) > MAX_CAPTURE_DC_BYTES) {
    return {
      ok: false,
      code: 'PAYLOAD_TOO_LARGE',
      error: 'Capture message exceeds 16 KB DataChannel metadata limit.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, code: 'INVALID_JSON', error: 'Malformed JSON in capture channel message.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, code: 'INVALID_ENVELOPE', error: 'Capture message must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.v !== CAPTURE_PROTOCOL_VERSION) {
    return { ok: false, code: 'UNSUPPORTED_VERSION', error: 'Unsupported capture protocol version.' };
  }
  if (!isValidId(obj.msgId)) {
    return { ok: false, code: 'INVALID_MSG_ID', error: 'Missing or invalid msgId.' };
  }
  if (typeof obj.sessionId !== 'string' || obj.sessionId.length < 4 || obj.sessionId.length > 80) {
    return { ok: false, code: 'INVALID_SESSION_ID', error: 'Missing or invalid sessionId.' };
  }
  if (expectedSessionId && obj.sessionId !== expectedSessionId) {
    return {
      ok: false,
      code: 'SESSION_MISMATCH',
      error: 'Capture message sessionId does not match the active session.',
    };
  }
  if (!isFiniteNumber(obj.sentAtMs)) {
    return { ok: false, code: 'INVALID_TIMESTAMP', error: 'Missing or invalid sentAtMs.' };
  }

  const base: CaptureEnvelopeBase = {
    v: CAPTURE_PROTOCOL_VERSION,
    msgId: obj.msgId,
    sessionId: obj.sessionId,
    sentAtMs: obj.sentAtMs,
  };

  switch (obj.type) {
    case 'capture:clock_ping': {
      if (!isValidId(obj.pingId) || !isFiniteNumber(obj.t0LocalMs)) {
        return { ok: false, code: 'INVALID_CLOCK_PING', error: 'Invalid clock ping fields.' };
      }
      return {
        ok: true,
        message: { ...base, type: 'capture:clock_ping', pingId: obj.pingId, t0LocalMs: obj.t0LocalMs },
      };
    }

    case 'capture:clock_pong': {
      if (
        !isValidId(obj.pingId) ||
        !isFiniteNumber(obj.t0LocalMs) ||
        !isFiniteNumber(obj.t1RemoteMs) ||
        !isFiniteNumber(obj.t2RemoteMs)
      ) {
        return { ok: false, code: 'INVALID_CLOCK_PONG', error: 'Invalid clock pong fields.' };
      }
      return {
        ok: true,
        message: {
          ...base,
          type: 'capture:clock_pong',
          pingId: obj.pingId,
          t0LocalMs: obj.t0LocalMs,
          t1RemoteMs: obj.t1RemoteMs,
          t2RemoteMs: obj.t2RemoteMs,
        },
      };
    }

    case 'capture:prepare_request': {
      if (
        !isValidId(obj.sequenceId) ||
        typeof obj.initiatorUserId !== 'string' ||
        obj.initiatorUserId.length === 0 ||
        !isValidPhotoboothLayoutId(obj.layoutId) ||
        !isValidCountdownDuration(obj.countdownSeconds) ||
        typeof obj.shotCount !== 'number' ||
        !Number.isInteger(obj.shotCount) ||
        obj.shotCount < 1 ||
        obj.shotCount > 6 ||
        !isFiniteNumber(obj.interShotDelayMs) ||
        obj.interShotDelayMs < 0 ||
        obj.interShotDelayMs > 15_000 ||
        !Array.isArray(obj.shotIds) ||
        obj.shotIds.length !== obj.shotCount ||
        !obj.shotIds.every((id) => isValidId(id))
      ) {
        return {
          ok: false,
          code: 'INVALID_PREPARE_REQUEST',
          error: 'Invalid capture prepare_request payload.',
        };
      }
      const uniqueShots = new Set(obj.shotIds as string[]);
      if (uniqueShots.size !== obj.shotCount) {
        return {
          ok: false,
          code: 'DUPLICATE_SHOT_IDS',
          error: 'Shot identifiers in a sequence must be unique.',
        };
      }
      return {
        ok: true,
        message: {
          ...base,
          type: 'capture:prepare_request',
          sequenceId: obj.sequenceId,
          initiatorUserId: obj.initiatorUserId,
          layoutId: obj.layoutId,
          shotCount: obj.shotCount,
          countdownSeconds: obj.countdownSeconds,
          interShotDelayMs: obj.interShotDelayMs,
          shotIds: obj.shotIds as string[],
        },
      };
    }

    case 'capture:prepare_response': {
      if (!isValidId(obj.sequenceId) || typeof obj.accepted !== 'boolean') {
        return {
          ok: false,
          code: 'INVALID_PREPARE_RESPONSE',
          error: 'Invalid capture prepare_response payload.',
        };
      }
      return {
        ok: true,
        message: {
          ...base,
          type: 'capture:prepare_response',
          sequenceId: obj.sequenceId,
          accepted: obj.accepted,
          reason: typeof obj.reason === 'string' ? obj.reason.slice(0, 200) : undefined,
        },
      };
    }

    case 'capture:readiness': {
      if (
        !isValidId(obj.sequenceId) ||
        typeof obj.ready !== 'boolean' ||
        typeof obj.cameraAvailable !== 'boolean'
      ) {
        return { ok: false, code: 'INVALID_READINESS', error: 'Invalid readiness payload.' };
      }
      return {
        ok: true,
        message: {
          ...base,
          type: 'capture:readiness',
          sequenceId: obj.sequenceId,
          ready: obj.ready,
          cameraAvailable: obj.cameraAvailable,
          reason: typeof obj.reason === 'string' ? obj.reason.slice(0, 200) : undefined,
        },
      };
    }

    case 'capture:schedule_shot': {
      if (
        !isValidId(obj.sequenceId) ||
        !isValidId(obj.shotId) ||
        typeof obj.shotIndex !== 'number' ||
        !Number.isInteger(obj.shotIndex) ||
        obj.shotIndex < 0 ||
        obj.shotIndex >= 6 ||
        typeof obj.attempt !== 'number' ||
        !Number.isInteger(obj.attempt) ||
        obj.attempt < 1 ||
        obj.attempt > 20 ||
        !isValidCountdownDuration(obj.countdownSeconds) ||
        !isFiniteNumber(obj.scheduledAtCoordinatorMs) ||
        !isFiniteNumber(obj.clockRttMs) ||
        obj.clockRttMs < 0
      ) {
        return {
          ok: false,
          code: 'INVALID_SCHEDULE_SHOT',
          error: 'Invalid schedule_shot payload.',
        };
      }
      return {
        ok: true,
        message: {
          ...base,
          type: 'capture:schedule_shot',
          sequenceId: obj.sequenceId,
          shotId: obj.shotId,
          shotIndex: obj.shotIndex,
          attempt: obj.attempt,
          countdownSeconds: obj.countdownSeconds,
          scheduledAtCoordinatorMs: obj.scheduledAtCoordinatorMs,
          clockRttMs: obj.clockRttMs,
        },
      };
    }

    case 'capture:shot_ack': {
      if (
        !isValidId(obj.sequenceId) ||
        !isValidId(obj.shotId) ||
        typeof obj.shotIndex !== 'number' ||
        !Number.isInteger(obj.shotIndex) ||
        obj.shotIndex < 0 ||
        obj.shotIndex >= 6 ||
        typeof obj.attempt !== 'number' ||
        !Number.isInteger(obj.attempt) ||
        obj.attempt < 1 ||
        (obj.status !== 'captured' && obj.status !== 'failed')
      ) {
        return { ok: false, code: 'INVALID_SHOT_ACK', error: 'Invalid shot_ack payload.' };
      }
      const actualMs =
        obj.actualCapturedAtCoordinatorMs === null
          ? null
          : isFiniteNumber(obj.actualCapturedAtCoordinatorMs)
            ? obj.actualCapturedAtCoordinatorMs
            : null;
      const devMs =
        obj.deviationMs === null
          ? null
          : isFiniteNumber(obj.deviationMs)
            ? obj.deviationMs
            : null;

      return {
        ok: true,
        message: {
          ...base,
          type: 'capture:shot_ack',
          sequenceId: obj.sequenceId,
          shotId: obj.shotId,
          shotIndex: obj.shotIndex,
          attempt: obj.attempt,
          status: obj.status,
          actualCapturedAtCoordinatorMs: actualMs,
          deviationMs: devMs,
          width: isFiniteNumber(obj.width) ? Math.round(obj.width) : undefined,
          height: isFiniteNumber(obj.height) ? Math.round(obj.height) : undefined,
          error: typeof obj.error === 'string' ? obj.error.slice(0, 200) : undefined,
        },
      };
    }

    case 'capture:retake_request': {
      if (
        !isValidId(obj.sequenceId) ||
        !isValidId(obj.shotId) ||
        typeof obj.shotIndex !== 'number' ||
        !Number.isInteger(obj.shotIndex) ||
        obj.shotIndex < 0 ||
        obj.shotIndex >= 6 ||
        typeof obj.newAttempt !== 'number' ||
        !Number.isInteger(obj.newAttempt) ||
        obj.newAttempt < 2 ||
        obj.newAttempt > 20 ||
        !isValidCountdownDuration(obj.countdownSeconds) ||
        typeof obj.requestedByUserId !== 'string' ||
        obj.requestedByUserId.length === 0
      ) {
        return { ok: false, code: 'INVALID_RETAKE_REQUEST', error: 'Invalid retake_request payload.' };
      }
      return {
        ok: true,
        message: {
          ...base,
          type: 'capture:retake_request',
          sequenceId: obj.sequenceId,
          shotId: obj.shotId,
          shotIndex: obj.shotIndex,
          newAttempt: obj.newAttempt,
          countdownSeconds: obj.countdownSeconds,
          requestedByUserId: obj.requestedByUserId,
        },
      };
    }

    case 'capture:retake_response': {
      if (
        !isValidId(obj.sequenceId) ||
        !isValidId(obj.shotId) ||
        typeof obj.shotIndex !== 'number' ||
        !Number.isInteger(obj.shotIndex) ||
        typeof obj.newAttempt !== 'number' ||
        !Number.isInteger(obj.newAttempt) ||
        typeof obj.accepted !== 'boolean'
      ) {
        return {
          ok: false,
          code: 'INVALID_RETAKE_RESPONSE',
          error: 'Invalid retake_response payload.',
        };
      }
      return {
        ok: true,
        message: {
          ...base,
          type: 'capture:retake_response',
          sequenceId: obj.sequenceId,
          shotId: obj.shotId,
          shotIndex: obj.shotIndex,
          newAttempt: obj.newAttempt,
          accepted: obj.accepted,
          reason: typeof obj.reason === 'string' ? obj.reason.slice(0, 200) : undefined,
        },
      };
    }

    case 'capture:cancel': {
      if (!isValidId(obj.sequenceId) || typeof obj.reason !== 'string' || obj.reason.length === 0) {
        return { ok: false, code: 'INVALID_CANCEL', error: 'Invalid cancel payload.' };
      }
      return {
        ok: true,
        message: {
          ...base,
          type: 'capture:cancel',
          sequenceId: obj.sequenceId,
          reason: obj.reason.slice(0, 200),
        },
      };
    }

    default:
      return {
        ok: false,
        code: 'UNKNOWN_CAPTURE_MESSAGE',
        error: `Unsupported capture message type: ${String(obj.type)}`,
      };
  }
}
