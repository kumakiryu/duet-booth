import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isNativeApiBaseMissing,
  normalizeAuthDomainHost,
  normalizeHttpBaseUrl,
  normalizeWsBaseUrl,
  resolveApiUrl,
  resolveFirebaseAuthDomain,
  resolveWsUrl,
} from './runtime-config.ts';

test('runtime-config preserves same-origin paths when VITE_API_BASE_URL is unset', () => {
  assert.equal(resolveApiUrl('/api/auth/sync', {}), '/api/auth/sync');
  assert.equal(resolveApiUrl('api/me', {}), '/api/me');
  assert.equal(
    resolveWsUrl({}, { protocol: 'https:', host: 'duet-booth.example.com' }),
    'wss://duet-booth.example.com/ws'
  );
  assert.equal(resolveWsUrl({}, null), 'ws://localhost:3000/ws');
});

test('runtime-config resolves split-origin Vercel + Render URLs cleanly', () => {
  const env = { VITE_API_BASE_URL: 'https://duetbooth-api.onrender.com/' };
  assert.equal(
    resolveApiUrl('/api/auth/sync', env, { host: 'duet-booth.vercel.app' }),
    'https://duetbooth-api.onrender.com/api/auth/sync'
  );
  assert.equal(
    resolveApiUrl('https://hxfccpadsbunynignbwn.supabase.co/storage/v1/object/sign/duet-booth/a', env),
    'https://hxfccpadsbunynignbwn.supabase.co/storage/v1/object/sign/duet-booth/a'
  );
  assert.equal(
    resolveWsUrl(env, { protocol: 'https:', host: 'duet-booth.vercel.app' }),
    'wss://duetbooth-api.onrender.com/ws'
  );
});

test('runtime-config keeps localhost and *.run.app previews on same-origin API and WS', () => {
  const env = {
    VITE_API_BASE_URL: 'https://duetbooth-api.onrender.com',
    VITE_WS_BASE_URL: 'wss://duetbooth-api.onrender.com/ws',
  };
  assert.equal(
    resolveApiUrl('/api/me/profile-customization', env, { host: 'localhost:3000' }),
    '/api/me/profile-customization'
  );
  assert.equal(
    resolveApiUrl('/api/auth/sync', env, {
      host: 'ais-dev-7dlxrakw4bsscbis64doob-1010334848199.asia-southeast1.run.app',
    }),
    '/api/auth/sync'
  );
  assert.equal(
    resolveWsUrl(env, { protocol: 'http:', host: 'localhost:3000' }),
    'ws://localhost:3000/ws'
  );
  assert.equal(
    resolveWsUrl(env, {
      protocol: 'https:',
      host: 'ais-dev-7dlxrakw4bsscbis64doob-1010334848199.asia-southeast1.run.app',
    }),
    'wss://ais-dev-7dlxrakw4bsscbis64doob-1010334848199.asia-southeast1.run.app/ws'
  );
  assert.equal(
    resolveApiUrl('/api/me/profile-customization', { ...env, DEV: true }, {
      host: 'custom-preview.example.internal',
    }),
    '/api/me/profile-customization'
  );
  assert.equal(
    resolveApiUrl('/api/me/profile-customization', env, {
      host: 'preview-123.scf.usercontent.goog',
    }),
    '/api/me/profile-customization'
  );
  assert.equal(
    resolveWsUrl({ ...env, DEV: true }, {
      protocol: 'https:',
      host: 'custom-preview.example.internal',
    }),
    'wss://custom-preview.example.internal/ws'
  );
});

test('runtime-config honors explicit VITE_WS_BASE_URL and rejects unsafe schemes', () => {
  assert.equal(normalizeHttpBaseUrl('javascript:alert(1)'), '');
  assert.equal(normalizeWsBaseUrl('https://example.com'), '');
  assert.equal(
    resolveWsUrl(
      {
        VITE_API_BASE_URL: 'https://api.example.com',
        VITE_WS_BASE_URL: 'wss://ws.example.com',
      },
      { protocol: 'https:', host: 'duet-booth.vercel.app' }
    ),
    'wss://ws.example.com/ws'
  );
});

test('resolveFirebaseAuthDomain preserves default authDomain unless VITE_FIREBASE_AUTH_DOMAIN is explicitly set', () => {
  const fallback = 'oval-graph-w40px.firebaseapp.com';
  assert.equal(resolveFirebaseAuthDomain(fallback, {}), fallback);
  assert.equal(
    resolveFirebaseAuthDomain(fallback, { VITE_FIREBASE_AUTH_DOMAIN: 'duet-booth.vercel.app' }),
    'duet-booth.vercel.app'
  );
  assert.equal(
    resolveFirebaseAuthDomain(fallback, {
      VITE_FIREBASE_AUTH_DOMAIN: 'https://auth.duetbooth.app/',
    }),
    'auth.duetbooth.app'
  );
  assert.equal(normalizeAuthDomainHost('javascript:alert(1)'), '');
});

test('isNativeApiBaseMissing flags native Capacitor builds missing VITE_API_BASE_URL without affecting web', () => {
  assert.equal(
    isNativeApiBaseMissing({}, { protocol: 'https:', host: 'duet-booth.vercel.app' }),
    false
  );
  assert.equal(
    isNativeApiBaseMissing({}, { protocol: 'http:', host: 'localhost:3000' }),
    false
  );
  assert.equal(
    isNativeApiBaseMissing({}, { protocol: 'capacitor:', host: 'localhost' }),
    true
  );
  assert.equal(
    isNativeApiBaseMissing(
      { VITE_API_BASE_URL: 'https://duetbooth-api.onrender.com' },
      { protocol: 'capacitor:', host: 'localhost' }
    ),
    false
  );
});

