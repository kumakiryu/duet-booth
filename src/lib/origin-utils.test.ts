import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  inspectAllowedOriginsList,
  normalizeAllowedOrigin,
  parseAllowedOriginsSet,
} from './origin-utils.ts';
import { isAllowedWsOrigin } from './session.ts';
import { evaluateProductionReadiness } from './production-readiness.ts';

describe('origin-utils strict native + web origin normalization', () => {
  it('normalizes valid https, http, and capacitor origins exactly', () => {
    assert.equal(
      normalizeAllowedOrigin('https://Duet-Booth.Vercel.App/'),
      'https://duet-booth.vercel.app'
    );
    assert.equal(normalizeAllowedOrigin('https://localhost'), 'https://localhost');
    assert.equal(normalizeAllowedOrigin('http://localhost:3000'), 'http://localhost:3000');
    assert.equal(normalizeAllowedOrigin('capacitor://localhost'), 'capacitor://localhost');
    assert.equal(normalizeAllowedOrigin('CAPACITOR://LocalHost/'), 'capacitor://localhost');
    assert.equal(
      normalizeAllowedOrigin('capacitor://app.duetbooth.mobile'),
      'capacitor://app.duetbooth.mobile'
    );
  });

  it('rejects wildcards, null, credentials, empty hosts, and unsafe schemes', () => {
    assert.equal(normalizeAllowedOrigin('*'), null);
    assert.equal(normalizeAllowedOrigin('null'), null);
    assert.equal(normalizeAllowedOrigin(''), null);
    assert.equal(normalizeAllowedOrigin('capacitor://'), null);
    assert.equal(normalizeAllowedOrigin('capacitor://*'), null);
    assert.equal(normalizeAllowedOrigin('https://user:pass@duet-booth.vercel.app'), null);
    assert.equal(normalizeAllowedOrigin('javascript:alert(1)'), null);
    assert.equal(normalizeAllowedOrigin('file:///index.html'), null);
  });

  it('parses comma-separated lists into a strict deduplicated allowlist', () => {
    const set = parseAllowedOriginsSet([
      'https://duet-booth.vercel.app, https://localhost, capacitor://localhost',
      '*, invalid-url, capacitor://localhost',
    ]);
    assert.deepEqual(
      Array.from(set).sort(),
      ['capacitor://localhost', 'https://duet-booth.vercel.app', 'https://localhost']
    );
    assert.equal(set.has('null'), false);
  });

  it('allows explicit Capacitor Android and iOS origins in WebSocket checks while rejecting unauthorized origins', () => {
    const extra = 'https://duet-booth.vercel.app,https://localhost,capacitor://localhost';

    assert.equal(
      isAllowedWsOrigin({
        origin: 'https://localhost',
        host: 'duetbooth-api.onrender.com',
        extraAllowedOrigins: extra,
      }),
      true
    );

    assert.equal(
      isAllowedWsOrigin({
        origin: 'capacitor://localhost',
        host: 'duetbooth-api.onrender.com',
        extraAllowedOrigins: extra,
      }),
      true
    );

    assert.equal(
      isAllowedWsOrigin({
        origin: 'capacitor://evil.example',
        host: 'duetbooth-api.onrender.com',
        extraAllowedOrigins: extra,
      }),
      false
    );

    assert.equal(
      isAllowedWsOrigin({
        origin: 'null',
        host: 'duetbooth-api.onrender.com',
        extraAllowedOrigins: extra,
      }),
      false
    );

    // Without capacitor://localhost explicitly configured, it must still be rejected
    assert.equal(
      isAllowedWsOrigin({
        origin: 'capacitor://localhost',
        host: 'duetbooth-api.onrender.com',
        extraAllowedOrigins: 'https://duet-booth.vercel.app',
      }),
      false
    );
  });

  it('marks production readiness origins as ready with explicit web + Capacitor origins and degraded with wildcards', () => {
    const inspected = inspectAllowedOriginsList(
      'https://duet-booth.vercel.app,https://localhost,capacitor://localhost'
    );
    assert.equal(inspected.hasWildcard, false);
    assert.equal(inspected.invalidCount, 0);
    assert.equal(inspected.valid.length, 3);

    const readyReport = evaluateProductionReadiness({
      NODE_ENV: 'production',
      SQL_HOST: 'db.internal',
      SQL_USER: 'postgres',
      SQL_DB_NAME: 'postgres',
      MEDIA_STORAGE_PROVIDER: 'supabase',
      SUPABASE_URL: 'https://example.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
      SUPABASE_STORAGE_BUCKET: 'duet-booth',
      CORS_ALLOWED_ORIGINS: 'https://duet-booth.vercel.app,https://localhost,capacitor://localhost',
      WS_ALLOWED_ORIGINS: 'https://duet-booth.vercel.app,https://localhost,capacitor://localhost',
      TURN_URLS: 'turns:turn.example.com:5349',
      TURN_SHARED_SECRET: 'secret',
      ADMIN_BOOTSTRAP_EMAILS: 'admin@example.com',
    });
    assert.equal(readyReport.checks.origins.status, 'ready');

    const wildcardReport = evaluateProductionReadiness({
      NODE_ENV: 'production',
      CORS_ALLOWED_ORIGINS: 'https://duet-booth.vercel.app,*',
      WS_ALLOWED_ORIGINS: 'https://duet-booth.vercel.app',
    });
    assert.equal(wildcardReport.checks.origins.status, 'degraded');
  });
});
