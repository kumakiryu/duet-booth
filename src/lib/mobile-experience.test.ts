import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isMobileAppExperience,
  resolveMobileHeaderTitle,
  shouldShowMobileBackButton,
  shouldSkipSplashOverlay,
} from './mobile-experience.ts';

test('isMobileAppExperience distinguishes native/PWA/preview mobile apps from regular web browsers', () => {
  assert.equal(
    isMobileAppExperience({ search: '', protocol: 'https:', standaloneMediaMatch: false }),
    false
  );
  assert.equal(
    isMobileAppExperience({ search: '?mobileApp=1', protocol: 'https:' }),
    true
  );
  assert.equal(
    isMobileAppExperience({ search: '?mobileApp=0', protocol: 'capacitor:' }),
    false
  );
  assert.equal(
    isMobileAppExperience({ search: '', protocol: 'capacitor:' }),
    true
  );
  assert.equal(
    isMobileAppExperience({ search: '', protocol: 'https:', standaloneMediaMatch: true }),
    true
  );
  assert.equal(
    isMobileAppExperience({ search: '', protocol: 'https:', navigatorStandalone: true }),
    true
  );
});

test('resolveMobileHeaderTitle and shouldShowMobileBackButton return concise native titles and back navigation rules', () => {
  assert.equal(resolveMobileHeaderTitle('home'), 'Studio');
  assert.equal(resolveMobileHeaderTitle('discover'), 'Discover');
  assert.equal(resolveMobileHeaderTitle('photobooth'), 'Photobooth');
  assert.equal(resolveMobileHeaderTitle('photo-gallery'), 'Gallery');
  assert.equal(resolveMobileHeaderTitle('not-found'), 'DuetBooth');

  assert.equal(shouldShowMobileBackButton('home'), false);
  assert.equal(shouldShowMobileBackButton('discover'), false);
  assert.equal(shouldShowMobileBackButton('messages'), false);
  assert.equal(shouldShowMobileBackButton('photobooth'), false);
  assert.equal(shouldShowMobileBackButton('settings'), true);
  assert.equal(shouldShowMobileBackButton('photo-gallery'), true);
  assert.equal(shouldShowMobileBackButton('profile'), true);
});

test('shouldSkipSplashOverlay skips for autostart=1 or reduced motion and shows otherwise', () => {
  assert.equal(shouldSkipSplashOverlay({ search: '', reducedMotion: false }), false);
  assert.equal(shouldSkipSplashOverlay({ search: '?autostart=1', reducedMotion: false }), true);
  assert.equal(shouldSkipSplashOverlay({ search: '', reducedMotion: true }), true);
});
