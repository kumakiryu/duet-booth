import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyIdlePoolError,
  isRetryableSyncError,
  isTransientPgError,
  withRetry,
} from './resilience';

test('isRetryableSyncError returns true for timeout, 502/503/504, and network errors', () => {
  assert.equal(isRetryableSyncError({ status: 408, code: 'REQUEST_TIMEOUT', message: 'timeout' }), true);
  assert.equal(isRetryableSyncError({ status: 502, code: 'BAD_GATEWAY', message: 'bad gateway' }), true);
  assert.equal(isRetryableSyncError({ status: 503, code: 'AUTH_SYNC_FAILED', message: 'retry' }), true);
  assert.equal(isRetryableSyncError({ status: 504, code: 'GATEWAY_TIMEOUT', message: 'timeout' }), true);
  assert.equal(isRetryableSyncError(new TypeError('Failed to fetch')), true);
});

test('isRetryableSyncError returns false for auth, permission, validation, and abort errors', () => {
  assert.equal(isRetryableSyncError({ status: 400, code: 'BAD_REQUEST' }), false);
  assert.equal(isRetryableSyncError({ status: 401, code: 'INVALID_TOKEN' }), false);
  assert.equal(isRetryableSyncError({ status: 403, code: 'ACCOUNT_RESTRICTED' }), false);
  assert.equal(isRetryableSyncError({ status: 404, code: 'USER_NOT_FOUND' }), false);
  assert.equal(isRetryableSyncError({ status: 409, code: 'ALREADY_ONBOARDED' }), false);
  assert.equal(isRetryableSyncError({ status: 429, code: 'RATE_LIMITED' }), false);
  assert.equal(isRetryableSyncError({ status: 500, code: 'INTERNAL_ERROR' }), false);
  assert.equal(isRetryableSyncError({ name: 'AbortError', message: 'aborted' }), false);
});

test('isTransientPgError detects Cloud SQL scale-to-zero startup and dropped sockets', () => {
  assert.equal(isTransientPgError({ code: '57P01', message: 'admin shutdown' }), true);
  assert.equal(isTransientPgError({ code: '57P03', message: 'the database system is starting up' }), true);
  assert.equal(isTransientPgError({ code: '08006', message: 'connection failure' }), true);
  assert.equal(isTransientPgError({ code: 'ECONNRESET', message: 'read ECONNRESET' }), true);
  assert.equal(isTransientPgError({ message: 'Connection terminated unexpectedly' }), true);
  assert.equal(
    isTransientPgError(
      Object.assign(new Error('Failed query: select "id" from "sessions"'), {
        name: 'DrizzleQueryError',
        cause: new Error('Connection terminated unexpectedly'),
      })
    ),
    true
  );
  assert.equal(isTransientPgError({ message: 'Connection closed' }), true);
  assert.equal(isTransientPgError({ cause: { code: 'ETIMEDOUT', message: 'timed out' } }), true);
  assert.equal(isTransientPgError({ code: '23505', message: 'duplicate key violation' }), false);
  assert.equal(isTransientPgError({ code: '22P02', message: 'invalid input syntax for type uuid' }), false);
});

test('classifyIdlePoolError flags unexpected socket drops as transient and strips raw pg metadata', () => {
  const idleDisconnect = Object.assign(new Error('Connection terminated unexpectedly'), {
    _events: { error: () => {} },
    _connectionError: false,
  });
  const transientInfo = classifyIdlePoolError(idleDisconnect);
  assert.equal(transientInfo.transient, true);
  assert.equal(transientInfo.summary, 'Connection terminated unexpectedly');
  assert.equal(transientInfo.summary.includes('_events'), false);

  const fatalInfo = classifyIdlePoolError({
    code: '28P01',
    message: 'password authentication failed',
    _connectionError: true,
  });
  assert.equal(fatalInfo.transient, false);
  assert.equal(fatalInfo.summary, '[28P01] password authentication failed');
});

test('withRetry retries retryable errors with exponential backoff and succeeds', async () => {
  let attempts = 0;
  const delays: number[] = [];

  const result = await withRetry(
    async (attempt) => {
      attempts = attempt;
      if (attempt < 3) {
        throw { status: 408, code: 'REQUEST_TIMEOUT', message: 'timed out' };
      }
      return 'synced';
    },
    {
      maxAttempts: 3,
      baseDelayMs: 500,
      maxDelayMs: 2000,
      shouldRetry: isRetryableSyncError,
      onRetry: (_err, _nextAttempt, delayMs) => delays.push(delayMs),
      sleep: async () => {},
    }
  );

  assert.equal(result, 'synced');
  assert.equal(attempts, 3);
  assert.deepEqual(delays, [500, 1000]);
});

test('withRetry stops immediately on non-retryable auth errors', async () => {
  let attempts = 0;

  await assert.rejects(
    () =>
      withRetry(
        async (attempt) => {
          attempts = attempt;
          throw { status: 401, code: 'INVALID_TOKEN', message: 'unauthorized' };
        },
        {
          maxAttempts: 3,
          baseDelayMs: 500,
          shouldRetry: isRetryableSyncError,
          sleep: async () => {},
        }
      ),
    (err: unknown) => (err as { status?: number })?.status === 401
  );

  assert.equal(attempts, 1);
});

test('withRetry respects cancellation flag', async () => {
  let attempts = 0;
  let cancelled = false;

  await assert.rejects(() =>
    withRetry(
      async (attempt) => {
        attempts = attempt;
        cancelled = true;
        throw { status: 503, code: 'AUTH_SYNC_FAILED' };
      },
      {
        maxAttempts: 3,
        baseDelayMs: 500,
        shouldRetry: isRetryableSyncError,
        isCancelled: () => cancelled,
        sleep: async () => {},
      }
    )
  );

  assert.equal(attempts, 1);
});
