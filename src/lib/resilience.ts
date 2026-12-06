/**
 * Shared resilience helpers for transient cold-start wake-ups (Cloud SQL scale-to-zero,
 * Cloud Run / Render cold boots) and brief network interruptions.
 *
 * Strictly retries ONLY transient infrastructure/transport failures—never authentication,
 * permission, or validation errors (400/401/403/404/409/422/429).
 */

const RETRYABLE_HTTP_STATUSES = new Set([408, 502, 503, 504]);
const RETRYABLE_ERROR_CODES = new Set(['REQUEST_TIMEOUT', 'AUTH_SYNC_FAILED', 'SERVICE_UNAVAILABLE']);

/**
 * PostgreSQL SQLSTATE codes that indicate transient server wake-up or dropped connections:
 * - 08000 / 08001 / 08003 / 08004 / 08006: connection_exception family
 * - 57P01: admin_shutdown (e.g. Cloud SQL scale-to-zero / maintenance)
 * - 57P02: crash_shutdown
 * - 57P03: cannot_connect_now (database system is starting up)
 */
const TRANSIENT_PG_SQLSTATES = new Set([
  '08000',
  '08001',
  '08003',
  '08004',
  '08006',
  '57P01',
  '57P02',
  '57P03',
]);

const TRANSIENT_SOCKET_CODES = new Set([
  'ECONNRESET',
  'ETIMEDOUT',
  'EPIPE',
  'ECONNREFUSED',
  'EAI_AGAIN',
  'ENETUNREACH',
  'EHOSTUNREACH',
]);

const TRANSIENT_PG_MESSAGE_PATTERNS = [
  /connection terminated unexpectedly/i,
  /connection ended unexpectedly/i,
  /connection closed/i,
  /timeout expired/i,
  /the database system is starting up/i,
  /terminating connection due to administrator command/i,
  /client has encountered a connection error/i,
  /socket hang up/i,
];

interface ErrorLike {
  status?: unknown;
  statusCode?: unknown;
  code?: unknown;
  name?: unknown;
  message?: unknown;
  cause?: unknown;
}

function asErrorLike(err: unknown): ErrorLike | null {
  if (!err || typeof err !== 'object') return null;
  return err as ErrorLike;
}

/**
 * Returns true when an account-sync fetch failure is transient (timeout, cold-start 502/503/504,
 * or browser network drop) and safe to retry automatically.
 */
export function isRetryableSyncError(err: unknown): boolean {
  const e = asErrorLike(err);
  if (!e) return false;

  if (e.name === 'AbortError') {
    return false;
  }

  const status = typeof e.status === 'number' ? e.status : typeof e.statusCode === 'number' ? e.statusCode : null;
  if (status !== null) {
    return RETRYABLE_HTTP_STATUSES.has(status);
  }

  if (typeof e.code === 'string' && RETRYABLE_ERROR_CODES.has(e.code)) {
    return true;
  }

  // Fetch throws TypeError on transient network failure (offline blip, reset during cold boot)
  if (err instanceof TypeError) {
    return true;
  }

  const msg = typeof e.message === 'string' ? e.message : '';
  return /failed to fetch|networkerror|load failed|network request failed/i.test(msg);
}

/**
 * Returns true when a PostgreSQL / node-postgres error reflects a transient connection drop
 * or scale-to-zero startup window rather than a SQL/schema/constraint violation.
 */
export function isTransientPgError(err: unknown, depth = 0): boolean {
  if (depth > 3) return false;
  const e = asErrorLike(err);
  if (!e) return false;

  if (typeof e.code === 'string') {
    if (TRANSIENT_PG_SQLSTATES.has(e.code) || TRANSIENT_SOCKET_CODES.has(e.code)) {
      return true;
    }
  }

  if (typeof e.message === 'string') {
    for (const pattern of TRANSIENT_PG_MESSAGE_PATTERNS) {
      if (pattern.test(e.message)) {
        return true;
      }
    }
  }

  if (e.cause) {
    return isTransientPgError(e.cause, depth + 1);
  }

  return false;
}

export interface IdlePoolErrorInfo {
  transient: boolean;
  summary: string;
}

/**
 * Classifies a `pg.Pool` `'error'` event emitted for an idle client and formats a
 * single-line summary that never leaks raw `pg` internal objects (`_events`, `_connectionError`).
 */
export function classifyIdlePoolError(err: unknown): IdlePoolErrorInfo {
  const transient = isTransientPgError(err);
  const e = asErrorLike(err);
  const code = typeof e?.code === 'string' && e.code.trim() ? e.code.trim() : null;
  const rawMessage =
    typeof e?.message === 'string' && e.message.trim()
      ? e.message.trim()
      : typeof err === 'string' && err.trim()
        ? err.trim()
        : 'Unknown pool error';
  const summary = code ? `[${code}] ${rawMessage}` : rawMessage;
  return { transient, summary };
}

export interface RetryOptions {
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs?: number;
  shouldRetry: (error: unknown, attempt: number) => boolean;
  onRetry?: (error: unknown, nextAttempt: number, delayMs: number) => void;
  sleep?: (ms: number) => Promise<void>;
  isCancelled?: () => boolean;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Executes an async operation with bounded exponential backoff on retryable errors.
 */
export async function withRetry<T>(
  operation: (attempt: number) => Promise<T>,
  options: RetryOptions
): Promise<T> {
  const maxAttempts = Math.max(1, Math.floor(options.maxAttempts));
  const sleepFn = options.sleep ?? defaultSleep;
  const maxDelay = options.maxDelayMs ?? Math.max(options.baseDelayMs * 4, 5_000);

  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (options.isCancelled?.()) {
      throw lastError ?? new Error('Operation cancelled.');
    }
    try {
      return await operation(attempt);
    } catch (err) {
      lastError = err;
      const hasMoreAttempts = attempt < maxAttempts;
      if (!hasMoreAttempts || options.isCancelled?.() || !options.shouldRetry(err, attempt)) {
        throw err;
      }
      const delayMs = Math.min(options.baseDelayMs * Math.pow(2, attempt - 1), maxDelay);
      options.onRetry?.(err, attempt + 1, delayMs);
      await sleepFn(delayMs);
    }
  }

  throw lastError;
}
