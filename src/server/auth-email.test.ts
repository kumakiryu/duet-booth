import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import express from 'express';
import {
  BRAND_NAME,
  buildBrandedResetActionUrl,
  buildPasswordResetEmail,
  formatBrandedFromHeader,
  parseSenderAddress,
  resolveEmailSenderConfig,
  resolveSafeAppOrigin,
  sendBrandedPasswordResetEmail,
  type SmtpMailMessage,
} from './auth-email.ts';
import { mountApiRoutes } from './app.ts';
import { SlidingWindowRateLimiter } from '../lib/session.ts';

test('buildBrandedResetActionUrl rewrites Firebase action links to duet-booth /auth/action', () => {
  const firebaseLink =
    'https://duet-booth.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=abc_123-XYZ&apiKey=testKey&lang=en';
  const rewritten = buildBrandedResetActionUrl(firebaseLink, 'https://duet-booth.app');
  const parsed = new URL(rewritten);

  assert.equal(parsed.origin, 'https://duet-booth.app');
  assert.equal(parsed.pathname, '/auth/action');
  assert.equal(parsed.searchParams.get('mode'), 'resetPassword');
  assert.equal(parsed.searchParams.get('oobCode'), 'abc_123-XYZ');
  assert.equal(parsed.searchParams.get('lang'), 'en');
  assert.equal(rewritten.includes('firebaseapp.com'), false);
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

test('formatBrandedFromHeader and parseSenderAddress handle raw and formatted senders cleanly', () => {
  assert.equal(
    formatBrandedFromHeader('noreply@duet-booth.app'),
    'duet-booth <noreply@duet-booth.app>'
  );
  assert.equal(
    formatBrandedFromHeader('duet-booth <security@duet-booth.app>'),
    'duet-booth <security@duet-booth.app>'
  );
  assert.deepEqual(parseSenderAddress('duet-booth <hello@duet-booth.app>'), {
    name: 'duet-booth',
    email: 'hello@duet-booth.app',
  });
  assert.deepEqual(parseSenderAddress('duetbooth.app@gmail.com'), {
    name: 'duet-booth',
    email: 'duetbooth.app@gmail.com',
  });
});

test('resolveEmailSenderConfig auto-configures Gmail SMTP, strips App Password spaces, and overrides Resend sandbox defaults', () => {
  const smtpConfig = resolveEmailSenderConfig({
    SMTP_USER: 'duetbooth.app@gmail.com',
    SMTP_PASS: 'abcd efgh ijkl mnop',
    RESEND_API_KEY: 're_old_key',
    EMAIL_FROM: 'duet-booth <onboarding@resend.dev>',
  });

  assert.equal(smtpConfig.configured, true);
  assert.equal(smtpConfig.provider, 'smtp');
  assert.equal(smtpConfig.from, 'duet-booth <duetbooth.app@gmail.com>');
  assert.deepEqual(smtpConfig.smtp, {
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    user: 'duetbooth.app@gmail.com',
    pass: 'abcdefghijklmnop',
  });
});

test('resolveEmailSenderConfig supports Brevo HTTP API and explicit EMAIL_PROVIDER overrides', () => {
  const brevoConfig = resolveEmailSenderConfig({
    BREVO_API_KEY: 'xkeysib-test-123',
    EMAIL_FROM: 'duetbooth.app@gmail.com',
    RESEND_API_KEY: 're_test_123',
  });

  assert.equal(brevoConfig.configured, true);
  assert.equal(brevoConfig.provider, 'brevo');
  assert.equal(brevoConfig.from, 'duet-booth <duetbooth.app@gmail.com>');

  const forcedResend = resolveEmailSenderConfig({
    EMAIL_PROVIDER: 'resend',
    BREVO_API_KEY: 'xkeysib-test-123',
    RESEND_API_KEY: 're_test_123',
    EMAIL_FROM: 'noreply@duet-booth.app',
  });
  assert.equal(forcedResend.configured, true);
  assert.equal(forcedResend.provider, 'resend');
});

test('sendBrandedPasswordResetEmail delivers via SMTP transport and Brevo HTTP API', async () => {
  const smtpMessages: SmtpMailMessage[] = [];
  const smtpConfig = resolveEmailSenderConfig({
    SMTP_USER: 'duetbooth.app@gmail.com',
    SMTP_PASS: 'aaaa bbbb cccc dddd',
    EMAIL_REPLY_TO: 'support@duet-booth.app',
  });

  await sendBrandedPasswordResetEmail({
    toEmail: 'member@example.com',
    actionUrl: 'https://duet-booth.vercel.app/auth/action?mode=resetPassword&oobCode=SMTP_CODE',
    config: smtpConfig,
    smtpTransportImpl: {
      sendMail: async (mail) => {
        smtpMessages.push(mail);
      },
    },
  });

  assert.equal(smtpMessages.length, 1);
  assert.equal(smtpMessages[0].from, 'duet-booth <duetbooth.app@gmail.com>');
  assert.equal(smtpMessages[0].to, 'member@example.com');
  assert.equal(smtpMessages[0].replyTo, 'support@duet-booth.app');
  assert.ok(smtpMessages[0].html.includes('https://duet-booth.vercel.app/auth/action?mode=resetPassword&amp;oobCode=SMTP_CODE'));

  const brevoCalls: Array<{ url: string; headers: Record<string, string>; body: Record<string, unknown> }> = [];
  const brevoConfig = resolveEmailSenderConfig({
    BREVO_API_KEY: 'xkeysib-secret',
    BREVO_FROM: 'duet-booth <hello@example.com>',
  });

  await sendBrandedPasswordResetEmail({
    toEmail: 'member@example.com',
    actionUrl: 'https://duet-booth.vercel.app/auth/action?mode=resetPassword&oobCode=BREVO_CODE',
    config: brevoConfig,
    fetchImpl: (async (url: string | URL, init?: RequestInit) => {
      brevoCalls.push({
        url: String(url),
        headers: (init?.headers ?? {}) as Record<string, string>,
        body: JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>,
      });
      return new Response(JSON.stringify({ messageId: '<msg-1>' }), { status: 201 });
    }) as typeof fetch,
  });

  assert.equal(brevoCalls.length, 1);
  assert.equal(brevoCalls[0].url, 'https://api.brevo.com/v3/smtp/email');
  assert.equal(brevoCalls[0].headers['api-key'], 'xkeysib-secret');
  assert.deepEqual(brevoCalls[0].body.sender, { name: 'duet-booth', email: 'hello@example.com' });
  assert.deepEqual(brevoCalls[0].body.to, [{ email: 'member@example.com' }]);
  assert.ok(String(brevoCalls[0].body.htmlContent).includes('BREVO_CODE'));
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
  assert.equal(sender.provider, 'resend');
  assert.equal(sender.from, 'duet-booth <noreply@duet-booth.app>');
  assert.equal(sender.replyTo, undefined);
});

async function startTestApp(options: {
  emailEnv?: Record<string, string | undefined>;
  generatePasswordResetLink?: (email: string) => Promise<string>;
  sendPasswordResetEmail?: (args: {
    toEmail: string;
    actionUrl: string;
    config: { from: string; provider: string };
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
  const sent: Array<{ toEmail: string; actionUrl: string; from: string; provider: string }> = [];
  const srv = await startTestApp({
    emailEnv: {
      APP_URL: 'https://duet-booth.app',
      SMTP_USER: 'duetbooth.app@gmail.com',
      SMTP_PASS: 'aaaa bbbb cccc dddd',
    },
    generatePasswordResetLink: async (email) => {
      if (email === 'missing@example.com') {
        const err = new Error('Not found') as Error & { code?: string };
        err.code = 'auth/user-not-found';
        throw err;
      }
      return 'https://duet-booth.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=LIVE_CODE_99';
    },
    sendPasswordResetEmail: async ({ toEmail, actionUrl, config }) => {
      sent.push({ toEmail, actionUrl, from: config.from, provider: config.provider });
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

    // 2. Sends branded email for existing account via SMTP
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
    assert.equal(sent[0].provider, 'smtp');
    assert.equal(sent[0].from, 'duet-booth <duetbooth.app@gmail.com>');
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

test('POST /api/auth/password-reset falls back to fallback_client when provider delivery fails or is unset', async () => {
  const srvUnset = await startTestApp({ emailEnv: {} });
  try {
    const res = await fetch(`${srvUnset.baseUrl}/api/auth/password-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'member@example.com' }),
    });
    assert.equal(res.status, 200);
    const json = (await res.json()) as { ok: boolean; delivery: string };
    assert.equal(json.ok, true);
    assert.equal(json.delivery, 'fallback_client');
  } finally {
    await srvUnset.close();
  }

  const srvFailing = await startTestApp({
    emailEnv: {
      APP_URL: 'https://duet-booth.app',
      RESEND_API_KEY: 're_test_key',
      EMAIL_FROM: 'duet-booth <onboarding@resend.dev>',
    },
    generatePasswordResetLink: async () =>
      'https://duet-booth.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=FAIL_CODE',
    sendPasswordResetEmail: async () => {
      throw new Error('Transactional email delivery failed (403): domain not verified');
    },
  });
  try {
    const res = await fetch(`${srvFailing.baseUrl}/api/auth/password-reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'member@example.com' }),
    });
    assert.equal(res.status, 200);
    const json = (await res.json()) as { ok: boolean; delivery: string };
    assert.equal(json.ok, true);
    assert.equal(json.delivery, 'fallback_client');
  } finally {
    await srvFailing.close();
  }
});
