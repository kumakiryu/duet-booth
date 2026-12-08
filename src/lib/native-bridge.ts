import {
  getCapacitorPlatform,
  isCapacitorNativeRuntime,
  type ClientPlatform,
} from './runtime-config.ts';

export type NativePlatform = ClientPlatform;

export function isNativeApp(): boolean {
  return isCapacitorNativeRuntime();
}

export function getNativePlatform(): NativePlatform {
  return getCapacitorPlatform();
}

const ALLOWED_DEEP_LINK_WEB_HOSTS = new Set([
  'duet-booth.vercel.app',
  'duetbooth.app',
  'www.duetbooth.app',
]);

const ROOT_EXIT_PATHS = new Set(['/', '/home', '/login']);

/**
 * Converts an incoming custom-scheme (`app.duetbooth.mobile://...`) or
 * verified universal/app link (`https://duet-booth.vercel.app/...`) into
 * a safe internal SPA path. Returns `null` for untrusted hosts or schemes.
 */
export function parseDeepLinkToAppPath(rawUrl?: string | null): string | null {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const protocol = parsed.protocol.toLowerCase();

  if (protocol === 'app.duetbooth.mobile:') {
    // Handle both `app.duetbooth.mobile://session/abc` (host="session", path="/abc")
    // and `app.duetbooth.mobile:///session/abc` (host="", path="/session/abc")
    const hostPart = parsed.hostname ? `/${parsed.hostname}` : '';
    const pathPart = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '';
    const combined = `${hostPart}${pathPart}` || '/';
    const normalized = combined.replace(/\/{2,}/g, '/');
    if (normalized.includes('..')) return null;
    return `${normalized}${parsed.search || ''}`;
  }

  if (protocol === 'https:') {
    if (!ALLOWED_DEEP_LINK_WEB_HOSTS.has(parsed.hostname.toLowerCase())) {
      return null;
    }
    const normalized = (parsed.pathname || '/').replace(/\/{2,}/g, '/');
    if (normalized.includes('..')) return null;
    return `${normalized}${parsed.search || ''}`;
  }

  return null;
}

/**
 * Determines whether the Android hardware back button should exit/minimize
 * the app vs navigate backward inside the SPA history.
 */
export function shouldExitOnAndroidBackButton(pathname: string, canGoBack: boolean): boolean {
  const normalized = (pathname || '/').replace(/\/+$/, '') || '/';
  if (ROOT_EXIT_PATHS.has(normalized)) {
    return true;
  }
  return !canGoBack;
}

/**
 * Computes a Firebase-safe continue URL for password reset links.
 * Returns `undefined` inside native Capacitor runtimes or localhost origins
 * so Firebase uses the project's authorized web domain instead of failing
 * with an unauthorized continue URL error.
 */
export function resolvePasswordResetContinueUrl(
  browserLocation?: { protocol?: string; origin?: string; hostname?: string } | null,
  nativeOverride?: boolean
): string | undefined {
  const native = nativeOverride ?? isCapacitorNativeRuntime(browserLocation);
  if (native) {
    return undefined;
  }
  const loc =
    browserLocation !== undefined
      ? browserLocation
      : typeof window !== 'undefined'
        ? window.location
        : null;
  if (!loc?.origin || loc.origin === 'null') return undefined;
  const proto = (loc.protocol ?? '').toLowerCase();
  const host = (loc.hostname ?? '').toLowerCase();
  if (proto !== 'https:' && proto !== 'http:') return undefined;
  if (host === 'localhost' || host === '127.0.0.1') return undefined;
  return `${loc.origin}/login`;
}

export async function syncNativeStatusBar(isDarkroom: boolean): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({
      style: isDarkroom ? Style.Dark : Style.Light,
    });
    if (getNativePlatform() === 'android') {
      await StatusBar.setBackgroundColor({
        color: isDarkroom ? '#0E0F12' : '#F8F7F4',
      });
    }
  } catch {
    // Ignore on platforms where StatusBar plugin is unavailable
  }
}

export async function hideNativeSplashScreen(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide({ fadeOutDuration: 280 });
  } catch {
    // Ignore if splash screen is already hidden or plugin unavailable
  }
}

export async function openExternalUrl(url: string): Promise<void> {
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return;
  if (isNativeApp()) {
    try {
      const { Browser } = await import('@capacitor/browser');
      await Browser.open({ url: trimmed });
      return;
    } catch {
      // Fall through to location assignment only if plugin fails
    }
  }
  if (typeof window !== 'undefined') {
    window.location.assign(trimmed);
  }
}

export async function shareWithNativeOrWeb(payload: {
  title: string;
  text?: string;
  url?: string;
}): Promise<boolean> {
  if (isNativeApp()) {
    try {
      const { Share } = await import('@capacitor/share');
      await Share.share({
        title: payload.title,
        text: payload.text,
        url: payload.url,
        dialogTitle: payload.title,
      });
      return true;
    } catch {
      return false;
    }
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share(payload);
      return true;
    } catch {
      return false;
    }
  }

  return false;
}

export interface NativeLifecycleHandlers {
  onBackButton?: (canGoBack: boolean) => void;
  onAppResume?: () => void;
  onDeepLink?: (appPath: string) => void;
}

/**
 * Registers Capacitor native lifecycle listeners (Android hardware back button,
 * app foreground resume, and incoming deep links). Safe no-op on web browsers.
 */
export function registerNativeLifecycleListeners(handlers: NativeLifecycleHandlers): () => void {
  if (!isNativeApp()) {
    return () => {};
  }

  let disposed = false;
  const removers: Array<() => Promise<void> | void> = [];

  void (async () => {
    try {
      const { App } = await import('@capacitor/app');
      if (disposed) return;

      if (handlers.onBackButton) {
        const backHandle = await App.addListener('backButton', ({ canGoBack }) => {
          handlers.onBackButton?.(canGoBack);
        });
        if (disposed) {
          await backHandle.remove();
        } else {
          removers.push(() => backHandle.remove());
        }
      }

      if (handlers.onAppResume) {
        const stateHandle = await App.addListener('appStateChange', ({ isActive }) => {
          if (isActive) {
            handlers.onAppResume?.();
          }
        });
        if (disposed) {
          await stateHandle.remove();
        } else {
          removers.push(() => stateHandle.remove());
        }
      }

      if (handlers.onDeepLink) {
        const urlHandle = await App.addListener('appUrlOpen', ({ url }) => {
          const parsedPath = parseDeepLinkToAppPath(url);
          if (parsedPath) {
            handlers.onDeepLink?.(parsedPath);
          }
        });
        if (disposed) {
          await urlHandle.remove();
        } else {
          removers.push(() => urlHandle.remove());
        }
      }
    } catch {
      // Native App plugin unavailable
    }
  })();

  return () => {
    disposed = true;
    for (const remove of removers) {
      void remove();
    }
    removers.length = 0;
  };
}

export async function minimizeOrExitNativeApp(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const { App } = await import('@capacitor/app');
    if (typeof App.minimizeApp === 'function') {
      await App.minimizeApp();
    } else {
      await App.exitApp();
    }
  } catch {
    // Ignore
  }
}
