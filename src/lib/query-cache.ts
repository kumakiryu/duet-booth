/**
 * User-scoped, bounded Stale-While-Revalidate (SWR) in-memory query cache for fast
 * instant navigation across DuetBooth screens (Discover, Connections, Gallery, Profile).
 *
 * Security & privacy invariants:
 * - Strictly keyed and isolated by signed-in Firebase UID.
 * - Immediately wiped on sign-out or account switch (`clearQueryCache()`).
 * - Deduplicates concurrent in-flight GET fetches for the exact same key.
 * - Supports instant prefix invalidation after mutations (connect, block, upload, delete, edit).
 */

interface QueryEntry<T> {
  data: T;
  storedAtMs: number;
}

export interface ScopedQueryCacheOptions {
  maxEntries?: number;
  ttlMs?: number;
  now?: () => number;
}

const DEFAULT_MAX_ENTRIES = 80;
const DEFAULT_TTL_MS = 2 * 60 * 1000; // 2 minutes

export class ScopedQueryCache {
  private readonly maxEntries: number;
  private readonly ttlMs: number;
  private readonly now: () => number;

  private activeScopeId: string | null = null;
  private readonly entries = new Map<string, QueryEntry<unknown>>();
  private readonly inFlight = new Map<string, Promise<unknown>>();

  constructor(options: ScopedQueryCacheOptions = {}) {
    this.maxEntries = Math.max(8, options.maxEntries ?? DEFAULT_MAX_ENTRIES);
    this.ttlMs = Math.max(1_000, options.ttlMs ?? DEFAULT_TTL_MS);
    this.now = options.now ?? (() => Date.now());
  }

  private ensureScope(scopeId: string) {
    if (this.activeScopeId !== scopeId) {
      this.clear();
      this.activeScopeId = scopeId;
    }
  }

  get<T>(scopeId: string | null | undefined, key: string): T | null {
    if (!scopeId || !key || this.activeScopeId !== scopeId) return null;
    const entry = this.entries.get(key);
    if (!entry) return null;

    if (this.now() - entry.storedAtMs >= this.ttlMs) {
      this.entries.delete(key);
      return null;
    }

    // Refresh LRU order
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry.data as T;
  }

  set<T>(scopeId: string, key: string, data: T): void {
    if (!scopeId || !key) return;
    this.ensureScope(scopeId);

    this.entries.delete(key);
    this.entries.set(key, { data, storedAtMs: this.now() });

    while (this.entries.size > this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (!oldestKey) break;
      this.entries.delete(oldestKey);
    }
  }

  async fetch<T>(
    scopeId: string | null | undefined,
    key: string,
    fetcher: () => Promise<T>,
    options?: { force?: boolean }
  ): Promise<T> {
    if (!scopeId) {
      return fetcher();
    }
    this.ensureScope(scopeId);

    if (!options?.force) {
      const pending = this.inFlight.get(key);
      if (pending) {
        return pending as Promise<T>;
      }
    }

    const scopeAtStart = scopeId;
    const promise = fetcher()
      .then((data) => {
        if (this.activeScopeId === scopeAtStart) {
          this.set(scopeAtStart, key, data);
        }
        return data;
      })
      .finally(() => {
        if (this.inFlight.get(key) === promise) {
          this.inFlight.delete(key);
        }
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  invalidatePrefix(prefix: string): void {
    for (const key of Array.from(this.entries.keys())) {
      if (key.startsWith(prefix)) {
        this.entries.delete(key);
      }
    }
    for (const key of Array.from(this.inFlight.keys())) {
      if (key.startsWith(prefix)) {
        this.inFlight.delete(key);
      }
    }
  }

  clear(): void {
    this.entries.clear();
    this.inFlight.clear();
    this.activeScopeId = null;
  }

  size(): number {
    return this.entries.size;
  }
}

const globalQueryCache = new ScopedQueryCache();

export function getCachedQuery<T>(scopeId: string | null | undefined, key: string): T | null {
  return globalQueryCache.get<T>(scopeId, key);
}

export function setCachedQuery<T>(
  scopeId: string | null | undefined,
  key: string,
  data: T
): void {
  if (!scopeId) return;
  globalQueryCache.set(scopeId, key, data);
}

export function fetchCachedQuery<T>(
  scopeId: string | null | undefined,
  key: string,
  fetcher: () => Promise<T>,
  options?: { force?: boolean }
): Promise<T> {
  return globalQueryCache.fetch(scopeId, key, fetcher, options);
}

export function invalidateQueryPrefix(prefix: string): void {
  globalQueryCache.invalidatePrefix(prefix);
}

export function clearQueryCache(): void {
  globalQueryCache.clear();
}
