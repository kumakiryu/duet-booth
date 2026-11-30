/**
 * User-scoped, bounded in-memory LRU cache for authenticated private media Object URLs.
 *
 * Security & privacy invariants:
 * - Strictly scoped to the active signed-in Firebase UID.
 * - Immediately revokes every blob: Object URL when the user signs out, switches accounts,
 *   deletes a photo, or when an entry ages out of the bounded LRU / TTL window.
 * - Deduplicates concurrent in-flight fetches for the same asset so grids, highlights, and
 *   modals never download the same binary twice.
 */

export interface MediaUrlOps {
  createObjectURL: (blob: Blob) => string;
  revokeObjectURL: (url: string) => void;
  now?: () => number;
}

interface CacheEntry {
  url: string;
  createdAtMs: number;
}

export interface MediaCacheOptions {
  maxEntries?: number;
  ttlMs?: number;
  urlOps?: MediaUrlOps;
}

const DEFAULT_MAX_ENTRIES = 120;
const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes

export class ScopedMediaUrlCache {
  private readonly maxEntries: number;
  private readonly ttlMs: number;
  private readonly createUrl: (blob: Blob) => string;
  private readonly revokeUrl: (url: string) => void;
  private readonly now: () => number;

  private activeScopeId: string | null = null;
  private readonly entries = new Map<string, CacheEntry>();
  private readonly inFlight = new Map<string, Promise<string>>();

  constructor(options: MediaCacheOptions = {}) {
    this.maxEntries = Math.max(4, options.maxEntries ?? DEFAULT_MAX_ENTRIES);
    this.ttlMs = Math.max(1_000, options.ttlMs ?? DEFAULT_TTL_MS);
    this.createUrl =
      options.urlOps?.createObjectURL ?? ((blob: Blob) => URL.createObjectURL(blob));
    this.revokeUrl =
      options.urlOps?.revokeObjectURL ?? ((url: string) => URL.revokeObjectURL(url));
    this.now = options.urlOps?.now ?? (() => Date.now());
  }

  private ensureScope(scopeId: string) {
    if (this.activeScopeId !== scopeId) {
      this.clear();
      this.activeScopeId = scopeId;
    }
  }

  private isExpired(entry: CacheEntry): boolean {
    return this.now() - entry.createdAtMs >= this.ttlMs;
  }

  private evictIfNeeded() {
    while (this.entries.size > this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (!oldestKey) break;
      const oldest = this.entries.get(oldestKey);
      this.entries.delete(oldestKey);
      if (oldest) {
        this.revokeUrl(oldest.url);
      }
    }
  }

  get(scopeId: string, assetId: string): string | null {
    if (!scopeId || !assetId) return null;
    if (this.activeScopeId !== scopeId) {
      return null;
    }
    const existing = this.entries.get(assetId);
    if (!existing) return null;

    if (this.isExpired(existing)) {
      this.entries.delete(assetId);
      this.revokeUrl(existing.url);
      return null;
    }

    // Refresh LRU order
    this.entries.delete(assetId);
    this.entries.set(assetId, existing);
    return existing.url;
  }

  prime(scopeId: string, assetId: string, blob: Blob): string {
    this.ensureScope(scopeId);
    const prev = this.entries.get(assetId);
    if (prev) {
      this.entries.delete(assetId);
      this.revokeUrl(prev.url);
    }
    const url = this.createUrl(blob);
    this.entries.set(assetId, { url, createdAtMs: this.now() });
    this.evictIfNeeded();
    return url;
  }

  async load(
    scopeId: string,
    assetId: string,
    fetcher: () => Promise<Blob>
  ): Promise<string> {
    this.ensureScope(scopeId);

    const hit = this.get(scopeId, assetId);
    if (hit) {
      return hit;
    }

    const pending = this.inFlight.get(assetId);
    if (pending) {
      return pending;
    }

    const scopeAtStart = scopeId;
    const promise = fetcher()
      .then((blob) => {
        // If user signed out or switched accounts while request was in flight, discard
        if (this.activeScopeId !== scopeAtStart) {
          throw new Error('Media load aborted because account session changed.');
        }
        return this.prime(scopeAtStart, assetId, blob);
      })
      .finally(() => {
        if (this.inFlight.get(assetId) === promise) {
          this.inFlight.delete(assetId);
        }
      });

    this.inFlight.set(assetId, promise);
    return promise;
  }

  invalidate(assetId: string): void {
    this.inFlight.delete(assetId);
    const existing = this.entries.get(assetId);
    if (existing) {
      this.entries.delete(assetId);
      this.revokeUrl(existing.url);
    }
  }

  clear(): void {
    this.inFlight.clear();
    for (const entry of this.entries.values()) {
      this.revokeUrl(entry.url);
    }
    this.entries.clear();
    this.activeScopeId = null;
  }

  size(): number {
    return this.entries.size;
  }
}

const globalMediaCache = new ScopedMediaUrlCache();

export function getCachedMediaUrl(scopeId: string | null | undefined, assetId: string): string | null {
  if (!scopeId) return null;
  return globalMediaCache.get(scopeId, assetId);
}

export function primeCachedMediaBlob(
  scopeId: string | null | undefined,
  assetId: string,
  blob: Blob
): string | null {
  if (!scopeId || !assetId) return null;
  return globalMediaCache.prime(scopeId, assetId, blob);
}

export function loadCachedMediaUrl(
  scopeId: string,
  assetId: string,
  fetcher: () => Promise<Blob>
): Promise<string> {
  return globalMediaCache.load(scopeId, assetId, fetcher);
}

export function invalidateCachedMediaAsset(assetId: string): void {
  globalMediaCache.invalidate(assetId);
}

export function clearMediaCache(): void {
  globalMediaCache.clear();
}
