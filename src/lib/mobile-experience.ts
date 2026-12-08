/**
 * Pure runtime helpers that differentiate the DuetBooth mobile app shell
 * (native Capacitor APK/iOS or standalone installed PWA) from the desktop web app,
 * plus deterministic screen titles and splash screen timing rules.
 */

import { isCapacitorNativeRuntime } from './runtime-config.ts';
import type { ScreenId } from '../router/routes.ts';

export interface MobileContextLike {
  search?: string;
  protocol?: string;
  standaloneMediaMatch?: boolean;
  navigatorStandalone?: boolean;
  isNativeOverride?: boolean;
}

/**
 * Returns true when running inside the Capacitor native app (Android/iOS),
 * an installed standalone PWA, or when explicitly previewed via `?mobileApp=1`.
 */
export function isMobileAppExperience(context?: MobileContextLike): boolean {
  if (context?.isNativeOverride === true) {
    return true;
  }

  const search =
    context?.search !== undefined
      ? context.search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';

  if (search) {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    const previewFlag = params.get('mobileApp');
    if (previewFlag === '1' || previewFlag === 'true') {
      return true;
    }
    if (previewFlag === '0' || previewFlag === 'false') {
      return false;
    }
  }

  if (
    isCapacitorNativeRuntime(
      context?.protocol !== undefined ? { protocol: context.protocol } : undefined
    )
  ) {
    return true;
  }

  if (context?.standaloneMediaMatch === true || context?.navigatorStandalone === true) {
    return true;
  }

  if (typeof window !== 'undefined') {
    const nav = window.navigator as Navigator & { standalone?: boolean };
    if (nav.standalone === true) {
      return true;
    }
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches
    ) {
      return true;
    }
  }

  return false;
}

const MOBILE_SCREEN_TITLES: Partial<Record<ScreenId, string>> = {
  home: 'Studio',
  feed: 'Activity',
  discover: 'Discover',
  'random-match': 'Random Match',
  connections: 'Connections',
  'connection-requests': 'Requests',
  'connection-session': 'Live Session',
  messages: 'Messages',
  photobooth: 'Photobooth',
  'virtual-studio': 'Virtual Studio',
  'camera-setup': 'Camera Setup',
  'photobooth-live': 'Live Booth',
  'photo-editor': 'Creative Studio',
  'photo-gallery': 'Gallery',
  profile: 'Profile',
  'user-profile': 'Profile',
  'profile-customize': 'Customize',
  settings: 'Settings',
  'privacy-center': 'Privacy',
  'safety-center': 'Safety',
  moderation: 'Moderation',
};

/**
 * Resolves a concise 1–2 word native mobile top-bar title for the active screen.
 */
export function resolveMobileHeaderTitle(screen: ScreenId): string {
  return MOBILE_SCREEN_TITLES[screen] ?? 'DuetBooth';
}

const TOP_LEVEL_MOBILE_SCREENS = new Set<ScreenId>([
  'home',
  'discover',
  'messages',
  'photobooth',
  'feed',
]);

/**
 * Returns true when the mobile top bar should show a native back button
 * instead of the profile/studio shortcut.
 */
export function shouldShowMobileBackButton(screen: ScreenId): boolean {
  return !TOP_LEVEL_MOBILE_SCREENS.has(screen);
}

/**
 * Determines whether the animated brand splash overlay should skip immediately
 * (e.g. `?autostart=1` or user prefers reduced motion).
 */
export function shouldSkipSplashOverlay(options?: {
  search?: string;
  reducedMotion?: boolean;
}): boolean {
  if (options?.reducedMotion) {
    return true;
  }
  const search =
    options?.search !== undefined
      ? options.search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  if (search) {
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    if (params.get('autostart') === '1') {
      return true;
    }
  }
  return false;
}
