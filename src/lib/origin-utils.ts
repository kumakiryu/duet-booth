/**
 * Strict, shared origin normalization and validation for HTTP CORS, WebSocket
 * upgrade checks, and production readiness verification.
 *
 * Supports exact web origins (`https://`, `http://`) and exact Capacitor iOS
 * native WebView origins (`capacitor://<host>[:port]`, e.g. `capacitor://localhost`).
 *
 * Per the WHATWG URL specification, `new URL('capacitor://localhost').origin`
 * evaluates to `"null"` because `capacitor:` is a non-special scheme. Parsing
 * scheme + host explicitly avoids `"null"` collisions while keeping origin checks
 * strictly allowlisted with zero wildcard support.
 */

const SAFE_CAPACITOR_HOST_RE = /^[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?$/i;

export function normalizeAllowedOrigin(raw?: string | null): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || trimmed === '*' || /\s/.test(trimmed)) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.username || parsed.password) {
    return null;
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol === 'http:' || protocol === 'https:') {
    if (!parsed.hostname || !parsed.origin || parsed.origin === 'null') {
      return null;
    }
    return parsed.origin.toLowerCase();
  }

  if (protocol === 'capacitor:') {
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || !SAFE_CAPACITOR_HOST_RE.test(hostname)) {
      return null;
    }
    if (parsed.port) {
      const portNum = Number(parsed.port);
      if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
        return null;
      }
      return `capacitor://${hostname}:${portNum}`;
    }
    return `capacitor://${hostname}`;
  }

  return null;
}

export function parseAllowedOriginsSet(
  rawLists: ReadonlyArray<string | undefined | null>
): Set<string> {
  const allowed = new Set<string>();
  for (const raw of rawLists) {
    if (!raw) continue;
    for (const part of raw.split(',')) {
      const normalized = normalizeAllowedOrigin(part);
      if (normalized) {
        allowed.add(normalized);
      }
    }
  }
  return allowed;
}

export function inspectAllowedOriginsList(raw: string | undefined): {
  valid: string[];
  invalidCount: number;
  hasWildcard: boolean;
} {
  if (!raw || !raw.trim()) {
    return { valid: [], invalidCount: 0, hasWildcard: false };
  }

  const valid: string[] = [];
  let invalidCount = 0;
  let hasWildcard = false;

  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed === '*' || trimmed.includes('*')) {
      hasWildcard = true;
      invalidCount += 1;
      continue;
    }
    const normalized = normalizeAllowedOrigin(trimmed);
    if (normalized) {
      valid.push(normalized);
    } else {
      invalidCount += 1;
    }
  }

  return { valid, invalidCount, hasWildcard };
}
