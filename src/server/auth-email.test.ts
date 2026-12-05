import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import express from 'express';
import {
  BRAND_NAME,
  buildBrandedResetActionUrl,
  buildPasswordResetEmail,
  formatBrandedFromHeader,
  resolveEmailSenderConfig,
  resolveSafeAppOrigin,
} from './auth-email.ts';
import { mountApiRoutes } from './app.ts';
import { SlidingWindowRateLimiter } from '../lib/session.ts';

test('buildBrandedResetActionUrl rewrites Firebase action links to duet-booth /auth/action', () => {
  const firebaseLink =
    'https://oval-graph-w40px.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=abc_123-XYZ&apiKey=testKey&lang=en';
  const rewritten = buildBrandedResetActionUrl(firebaseLink, 'https://duet-booth.app');
  const parsed = new URL(rewritten);

  assert.equal(parsed.origin, 'https://duet-booth.app');
  assert.equal(parsed.pathname, '/auth/action');
  assert.equal(parsed.searchParams.get('mode'), 'resetPassword');
  assert.equal(parsed.searchParams.get('oobCode'), 'abc_123-XYZ');
  assert.equal(parsed.searchParams.get('lang'), 'en');
  assert.equal(rewritten.includes('oval-graph-w40px'), false);
  assert.equal(rewritten.includes('apiKey'), false);
});

test('buildPasswordResetEmail brands as duet-booth and never exposes personal emails or Firebase IDs', () => {
  const actionUrl = 'https://duet-booth.app/auth/action?mode=resetPassword&oobCode=token123';
  const rendered = buildPasswordResetEmail({ actionUrl });

  assert.equal(rendered.subject, `Reset your ${BRAND_NAME} password`);
  assert.ok(rendered.html.includes('duet-booth'));
  assert.ok(rendered.text.includes('duet-booth'));
  assert.ok(rendered.html.includes('Reset Password'));
  assert.equal(rendered.html.includes('oval-graph-w40px'), false);
  assert.equal(rendered.html.includes('gmail.com'), false);
  assert.equal(rendered.text.includes('oval-graph-w40px'), false);
  assert.equal(rendered.text.includes('gmail.com'), false);
});

test('formatBrandedFromHeader wraps raw address with duet-booth display name', () => {
  assert.equal(
    formatBrandedFromHeader('noreply@duet-booth.app'),
    'duet-booth <noreply@duet-booth.app>'
  );
  assert.equal(
    formatBrandedFromHeader('duet-booth <security@duet-booth.app>'),
    'duet-booth <security@duet-booth.app>'
  );
});

test('resolveSafeAppOrigin prefers allowlisted APP_URL over spoofed Host/Origin headers', () => {
  const origin = resolveSafeAppOrigin({
    requestOrigin: 'https://evil.example.com',
    hostHeader: 'evil.example.com',
    protocol: 'https',
    env: { APP_URL: 'https://duet-booth.app' },
  });
  assert.equal(origin, 'https://duet-booth.app');

  const sender = resolveEmailSenderConfig({
    RESEND_API_KEY: 're_test_123',
    EMAIL_FROM: 'noreply@duet-booth.app',
  });
  assert.equal(sender.configured, true);
  assert.equal(sender.from, 'duet-booth <noreply@duet-booth.app>');
  assert.equal(sender.replyTo, undefined);
});

async function startTestApp(options: {
  emailEnv?: Record<string, string | undefined>;
  generatePasswordResetLink?: (email: string) => Promise<string>;
  sendPasswordResetEmail?: (args: {
    toEmail: string;
    actionUrl: string;
    config: { from: string };
  }) => Promise<void>;
  rateLimitMax?: number;
}) {
  const app = express();
  mountApiRoutes(app, {
    verifyToken: async () => ({ uid: 'u1', email: 'u1@example.com', emailVerified: true }),
    deleteAuthIdentity: async () => {},
    emailEnv: options.emailEnv ?? {},
    generatePasswordResetLink: options.generatePasswordResetLink,
    sendPasswordResetEmail: options.sendPasswordResetEmail as never,
    passwordResetRateLimiter: new SlidingWindowRateLimiter(options.rateLimitMax ?? 5, 60_000),
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  return {
    baseUrl,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

test('POST /api/auth/password-reset sends branded email, prevents enumeration, and enforces rate limits', async () => {
  const sent: Array<{ toEmail: string; actionUrl: string; from: string }> = [];
  const srv = await startTestApp({
    emailEnv: {
      APP_URL: 'https://duet-booth.app',
      RESEND_API_KEY: 're_test_secret',
      EMAIL_FROM: 'noreply@duet-booth.app',
    },
    generatePasswordResetLink: async (email) => {
      if (email === 'missing@example.com') {
        const err = new Error('Not found') as Error & { code?: string };
        err.code = 'auth/user-not-found';
        throw err;
      }
      return 'https://oval-graph-w40px.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=LIVE_CODE_99';
    },
    sendPasswordResetEmail: async ({ toEmail, actionUrl, config }) => {
      sent.push({ toEmail, actionUrl, from: config.from });
    },
    rateLimitMax: 2,
  });

  try {
    // 1. Rejects malformed email
    const badRes = await fetch(`${srv.baseUrl}/api/auth/password-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email' }),
    });
    assert.equal(badRes.status, 400);

    // 2. Sends branded email for existing account
    const okRes = await fetch(`${srv.baseUrl}/api/auth/password-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'member@example.com' }),
    });
    assert.equal(okRes.status, 200);
    const okJson = (await okRes.json()) as { ok: boolean; delivery: string };
    assert.equal(okJson.ok, true);
    assert.equal(okJson.delivery, 'custom_branded');
    assert.equal(sent.length, 1);
    assert.equal(sent[0].from, 'duet-booth <noreply@duet-booth.app>');
    assert.equal(
      sent[0].actionUrl,
      'https://duet-booth.app/auth/action?mode=resetPassword&oobCode=LIVE_CODE_99'
    );

    // 3. Returns identical 200 for unknown account (anti-enumeration) without sending an email
    const missingRes = await fetch(`${srv.baseUrl}/api/auth/password-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'missing@example.com' }),
    });
    assert.equal(missingRes.status, 200);
    const missingJson = (await missingRes.json()) as { ok: boolean; delivery: string };
    assert.equal(missingJson.ok, true);
    assert.equal(missingJson.delivery, 'custom_branded');
    assert.equal(sent.length, 1);

    // 4. Third request from same IP hits rate limit
    const rateRes = await fetch(`${srv.baseUrl}/api/auth/password-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'another@example.com' }),
    });
    assert.equal(rateRes.status, 429);
    assert.ok(Number(rateRes.headers.get('retry-after')) >= 1);
  } finally {
    await srv.close();
  }
});

test('POST /api/auth/password-reset gracefully signals fallback_client when RESEND_API_KEY is unset', async () => {
  const srv = await startTestApp({ emailEnv: {} });
  try {
    const res = await fetch(`${srv.baseUrl}/api/auth/password-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'member@example.com' }),
    });
    assert.equal(res.status, 200);
    const json = (await res.json()) as { ok: boolean; delivery: string };
    assert.equal(json.ok, true);
    assert.equal(json.delivery, 'fallback_client');
  } finally {
    await srv.close();
  }
});
