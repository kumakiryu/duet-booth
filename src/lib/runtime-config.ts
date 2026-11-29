/**
 * Centralized runtime API & WebSocket URL resolution for same-origin deployments
 * (local dev / Cloud Run) and split-origin deployments (Vercel frontend + Render backend).
 */

export interface RuntimeUrlEnv {
  VITE_API_BASE_URL?: string;
  VITE_WS_BASE_URL?: string;
}

function readViteEnv(): RuntimeUrlEnv {
  try {
    const metaEnv = (import.meta as { env?: RuntimeUrlEnv }).env;
    return {
      VITE_API_BASE_URL: metaEnv?.VITE_API_BASE_URL,
      VITE_WS_BASE_URL: metaEnv?.VITE_WS_BASE_URL,
    };
  } catch {
    return {};
  }
}

/**
 * Normalizes and validates an optional HTTP(S) base URL.
 * Rejects non-HTTP(S) schemes and strips trailing slashes.
 */
export function normalizeHttpBaseUrl(raw?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

/**
 * Normalizes and validates an optional WS(S) URL.
 * Ensures the path defaults to `/ws` when only an origin is supplied.
 */
export function normalizeWsBaseUrl(raw?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'wss:' && parsed.protocol !== 'ws:') {
      return '';
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    const wsPath = cleanPath ? (cleanPath.endsWith('/ws') ? cleanPath : `${cleanPath}/ws`) : '/ws';
    return `${parsed.origin}${wsPath}`;
  } catch {
    return '';
  }
}

/**
 * Resolves a relative API path (e.g. `/api/auth/sync`) against `VITE_API_BASE_URL`
 * when configured, or returns the relative path unchanged for same-origin deployments.
 */
export function resolveApiUrl(path: string, env: RuntimeUrlEnv = readViteEnv()): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = normalizeHttpBaseUrl(env.VITE_API_BASE_URL);
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

/**
 * Resolves the WebSocket signaling URL:
 * 1. Explicit `VITE_WS_BASE_URL` if configured.
 * 2. Derived from `VITE_API_BASE_URL` (`https:` -> `wss:`, `http:` -> `ws:`) + `/ws`.
 * 3. Current browser origin (`window.location.host`) + `/ws`.
 * 4. Local fallback `ws://localhost:3000/ws` outside the browser.
 */
export function resolveWsUrl(
  env: RuntimeUrlEnv = readViteEnv(),
  browserLocation?: { protocol: string; host: string } | null
): string {
  const explicitWs = normalizeWsBaseUrl(env.VITE_WS_BASE_URL);
  if (explicitWs) {
    return explicitWs;
  }

  const apiBase = normalizeHttpBaseUrl(env.VITE_API_BASE_URL);
  if (apiBase) {
    const parsed = new URL(apiBase);
    const wsProto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    const basePath = parsed.pathname.replace(/\/+$/, '');
    return `${wsProto}//${parsed.host}${basePath}/ws`;
  }

  const loc =
    browserLocation !== undefined
      ? browserLocation
      : typeof window !== 'undefined'
        ? window.location
        : null;

  if (loc && loc.host) {
    const proto = loc.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${loc.host}/ws`;
  }

  return 'ws://localhost:3000/ws';
}
