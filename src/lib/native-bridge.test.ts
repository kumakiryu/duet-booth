import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseDeepLinkToAppPath,
  resolvePasswordResetContinueUrl,
  shouldExitOnAndroidBackButton,
} from './native-bridge.ts';

describe('native-bridge pure mobile lifecycle & deep-link logic', () => {
  it('parses custom app.duetbooth.mobile:// deep links into safe SPA routes', () => {
    assert.equal(parseDeepLinkToAppPath('app.duetbooth.mobile://home'), '/home');
    assert.equal(parseDeepLinkToAppPath('app.duetbooth.mobile://session/abc123'), '/session/abc123');
    assert.equal(parseDeepLinkToAppPath('app.duetbooth.mobile:///privacy'), '/privacy');
    assert.equal(
      parseDeepLinkToAppPath('app.duetbooth.mobile://messages?c=42'),
      '/messages?c=42'
    );
  });

  it('parses verified DuetBooth HTTPS universal links and rejects untrusted hosts or traversal', () => {
    assert.equal(
      parseDeepLinkToAppPath('https://duet-booth.vercel.app/delete-account'),
      '/delete-account'
    );
    assert.equal(
      parseDeepLinkToAppPath('https://duet-booth.vercel.app/child-safety'),
      '/child-safety'
    );
    assert.equal(parseDeepLinkToAppPath('https://evil.example/login'), null);
    assert.equal(parseDeepLinkToAppPath('javascript:alert(1)'), null);
    assert.equal(parseDeepLinkToAppPath('app.duetbooth.mobile://../admin'), null);
  });

  it('prevents accidental app exit on inner Android routes while allowing exit on root tabs', () => {
    assert.equal(shouldExitOnAndroidBackButton('/home', true), true);
    assert.equal(shouldExitOnAndroidBackButton('/', true), true);
    assert.equal(shouldExitOnAndroidBackButton('/login', true), true);
    assert.equal(shouldExitOnAndroidBackButton('/booth/live', true), false);
    assert.equal(shouldExitOnAndroidBackButton('/settings/privacy', true), false);
    assert.equal(shouldExitOnAndroidBackButton('/gallery', false), true);
  });

  it('omits invalid continue URLs for native Capacitor and localhost runtimes', () => {
    assert.equal(
      resolvePasswordResetContinueUrl({ protocol: 'capacitor:', origin: 'null', hostname: 'localhost' }),
      undefined
    );
    assert.equal(
      resolvePasswordResetContinueUrl(
        { protocol: 'https:', origin: 'https://localhost', hostname: 'localhost' },
        true
      ),
      undefined
    );
    assert.equal(
      resolvePasswordResetContinueUrl(
        { protocol: 'https:', origin: 'https://duet-booth.vercel.app', hostname: 'duet-booth.vercel.app' },
        false
      ),
      'https://duet-booth.vercel.app/login'
    );
  });
});
