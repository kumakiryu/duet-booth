import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSecurityHeaders,
  evaluateProductionReadiness,
  redactSensitiveText,
  resolveRequestId,
  sanitizeErrorForLog,
} from './production-readiness';

test('evaluateProductionReadiness returns ready when all production services are properly configured', () => {
  const report = evaluateProductionReadiness({
    NODE_ENV: 'production',
    SQL_HOST: 'db.internal',
    SQL_USER: 'app_user',
    SQL_DB_NAME: 'postgres',
    MEDIA_STORAGE_PROVIDER: 'supabase',
    SUPABASE_URL: 'https://project.supabase.co',
    SUPABASE_STORAGE_BUCKET: 'duet-booth',
    SUPABASE_SERVICE_ROLE_KEY: 'super-secret-role-key',
    CORS_ALLOWED_ORIGINS: 'https://duet-booth.vercel.app',
    WS_ALLOWED_ORIGINS: 'https://duet-booth.vercel.app',
    TURN_URLS: 'turns:turn.example.com:5349',
    TURN_SHARED_SECRET: '0123456789abcdef0123456789abcdef',
    ADMIN_BOOTSTRAP_EMAILS: 'admin@example.com',
  });

  assert.equal(report.status, 'ready');
  assert.equal(report.environment, 'production');
  assert.equal(report.checks.database.status, 'ready');
  assert.equal(report.checks.storage.status, 'ready');
  assert.equal(report.checks.origins.status, 'ready');
  assert.equal(report.checks.turnRelay.status, 'ready');
  assert.equal(report.checks.adminBootstrap.status, 'ready');
  assert.equal(report.warnings.length, 0);

  // Must never leak raw secrets, hostnames, or admin emails
  const serialized = JSON.stringify(report);
  assert.equal(serialized.includes('super-secret-role-key'), false);
  assert.equal(serialized.includes('0123456789abcdef'), false);
  assert.equal(serialized.includes('admin@example.com'), false);
  assert.equal(serialized.includes('db.internal'), false);
});

test('evaluateProductionReadiness flags degraded storage, wildcard origins, and partial TURN config in production', () => {
  const report = evaluateProductionReadiness({
    NODE_ENV: 'production',
    SQL_HOST: 'db.internal',
    SQL_USER: 'app_user',
    SQL_DB_NAME: 'postgres',
    MEDIA_STORAGE_PROVIDER: 'local_private',
    CORS_ALLOWED_ORIGINS: '*',
    WS_ALLOWED_ORIGINS: 'https://duet-booth.vercel.app',
    TURN_URLS: 'turns:turn.example.com:5349',
    TURN_SHARED_SECRET: 'short',
  });

  assert.equal(report.status, 'degraded');
  assert.equal(report.checks.storage.status, 'degraded');
  assert.equal(report.checks.origins.status, 'degraded');
  assert.equal(report.checks.turnRelay.status, 'degraded');
  assert.ok(report.warnings.length >= 3);
});

test('evaluateProductionReadiness treats STUN-only and unset admin emails as non-blocking advisories', () => {
  const report = evaluateProductionReadiness({
    NODE_ENV: 'production',
    SQL_HOST: 'db.internal',
    SQL_USER: 'app_user',
    SQL_DB_NAME: 'postgres',
    MEDIA_STORAGE_PROVIDER: 'supabase',
    SUPABASE_URL: 'https://project.supabase.co',
    SUPABASE_STORAGE_BUCKET: 'duet-booth',
    SUPABASE_SERVICE_ROLE_KEY: 'secret-value',
    CORS_ALLOWED_ORIGINS: 'https://duet-booth.vercel.app',
    WS_ALLOWED_ORIGINS: 'https://duet-booth.vercel.app',
  });

  assert.equal(report.status, 'ready');
  assert.equal(report.checks.turnRelay.status, 'advisory');
  assert.equal(report.checks.adminBootstrap.status, 'advisory');
});

test('buildSecurityHeaders preserves Google OAuth popups and iframe preview compatibility', () => {
  const devHeaders = buildSecurityHeaders({ isProduction: false, isSecureRequest: false });
  assert.equal(devHeaders['X-Content-Type-Options'], 'nosniff');
  assert.equal(devHeaders['Referrer-Policy'], 'strict-origin-when-cross-origin');
  assert.equal(devHeaders['Cross-Origin-Opener-Policy'], 'same-origin-allow-popups');
  assert.equal(devHeaders['Permissions-Policy'], 'camera=(self), microphone=(self), geolocation=(), payment=()');
  assert.equal('X-Frame-Options' in devHeaders, false);
  assert.equal('Strict-Transport-Security' in devHeaders, false);

  const prodHttpsHeaders = buildSecurityHeaders({ isProduction: true, isSecureRequest: true });
  assert.equal(
    prodHttpsHeaders['Strict-Transport-Security'],
    'max-age=31536000; includeSubDomains'
  );
});

test('resolveRequestId accepts safe caller IDs and rejects malformed or overly long values', () => {
  assert.equal(resolveRequestId('req_abc-123.4', () => 'fallback'), 'req_abc-123.4');
  assert.equal(resolveRequestId('bad header\r\ninjected', () => 'fallback-id'), 'fallback-id');
  assert.equal(resolveRequestId(undefined, () => 'fallback-id'), 'fallback-id');
});

test('redactSensitiveText and sanitizeErrorForLog strip tokens, JWTs, keys, and DB passwords', () => {
  const raw =
    'Auth failed with Bearer abc123.def456, jwt eyJhbGciOiJIUzI1NiJ9.eyJ1aWQiOiIxMjM0NTY3OCJ9.signaturepart123, postgres://admin:TopSecret99@db.host:5432/postgres, and https://api.test/media?token=secretToken42';
  const redacted = redactSensitiveText(raw);

  assert.equal(redacted.includes('abc123.def456'), false);
  assert.equal(redacted.includes('signaturepart123'), false);
  assert.equal(redacted.includes('TopSecret99'), false);
  assert.equal(redacted.includes('secretToken42'), false);
  assert.ok(redacted.includes('Bearer [REDACTED]'));
  assert.ok(redacted.includes('[REDACTED_JWT]'));

  const structured = sanitizeErrorForLog(new Error('Failed key=sb_secret_1234567890abcd'), {
    requestId: 'req-001',
    method: 'GET',
    route: '/api/media/123?token=abc999',
  });
  assert.equal(structured.requestId, 'req-001');
  assert.equal(structured.message.includes('sb_secret_1234567890abcd'), false);
  assert.equal(structured.route?.includes('abc999'), false);
});
