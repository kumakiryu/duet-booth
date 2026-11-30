import type {
  BucketPrivacyCheckResult,
  DeletePrivateObjectResult,
  MediaStorageAdapter,
  PutPrivateObjectParams,
  RetrievedPrivateObject,
  SignedReadUrlResult,
  StorageHealthStatus,
  StoredObjectMetadata,
} from './types.ts';

interface CachedBinaryEntry {
  object: RetrievedPrivateObject;
  storedAtMs: number;
}

export interface CachedMediaStorageOptions {
  maxTotalBytes?: number;
  maxEntryBytes?: number;
  ttlMs?: number;
  now?: () => number;
}

const DEFAULT_MAX_TOTAL_BYTES = 48 * 1024 * 1024; // 48 MB bounded LRU RAM cap
const DEFAULT_MAX_ENTRY_BYTES = 6 * 1024 * 1024; // Skip caching single objects > 6 MB
const DEFAULT_TTL_MS = 15 * 60 * 1000; // 15 minutes

/**
 * Bounded LRU in-memory binary cache decorator around a private MediaStorageAdapter.
 *
 * Security invariant:
 * - Express routes MUST still run live Firebase Auth + Cloud SQL ownership/share/block/moderation
 *   authorization BEFORE calling `getPrivateObject(storageKey)`.
 * - Because storage keys are immutable server-generated UUIDs deleted on photo deletion,
 *   caching raw bytes strictly behind `storageKey` (and evicting immediately on delete)
 *   accelerates repeat/concurrent media loads without bypassing any authorization check.
 */
export class CachedMediaStorageAdapter implements MediaStorageAdapter {
  private readonly inner: MediaStorageAdapter;
  private readonly maxTotalBytes: number;
  private readonly maxEntryBytes: number;
  private readonly ttlMs: number;
  private readonly now: () => number;

  private readonly entries = new Map<string, CachedBinaryEntry>();
  private readonly inFlight = new Map<string, Promise<RetrievedPrivateObject>>();
  private currentBytes = 0;

  constructor(inner: MediaStorageAdapter, options: CachedMediaStorageOptions = {}) {
    this.inner = inner;
    this.maxTotalBytes = Math.max(1024 * 1024, options.maxTotalBytes ?? DEFAULT_MAX_TOTAL_BYTES);
    this.maxEntryBytes = Math.max(64 * 1024, options.maxEntryBytes ?? DEFAULT_MAX_ENTRY_BYTES);
    this.ttlMs = Math.max(5_000, options.ttlMs ?? DEFAULT_TTL_MS);
    this.now = options.now ?? (() => Date.now());
  }

  get provider() {
    return this.inner.provider;
  }

  get isProductionCloudProvider() {
    return this.inner.isProductionCloudProvider;
  }

  private putInCache(storageKey: string, object: RetrievedPrivateObject) {
    if (object.byteSize <= 0 || object.byteSize > this.maxEntryBytes) {
      return;
    }

    const existing = this.entries.get(storageKey);
    if (existing) {
      this.currentBytes -= existing.object.byteSize;
      this.entries.delete(storageKey);
    }

    this.entries.set(storageKey, { object, storedAtMs: this.now() });
    this.currentBytes += object.byteSize;

    while (this.currentBytes > this.maxTotalBytes && this.entries.size > 0) {
      const oldestKey = this.entries.keys().next().value;
      if (!oldestKey) break;
      const oldest = this.entries.get(oldestKey);
      this.entries.delete(oldestKey);
      if (oldest) {
        this.currentBytes -= oldest.object.byteSize;
      }
    }
  }

  private getFromCache(storageKey: string): RetrievedPrivateObject | null {
    const existing = this.entries.get(storageKey);
    if (!existing) return null;

    if (this.now() - existing.storedAtMs >= this.ttlMs) {
      this.entries.delete(storageKey);
      this.currentBytes -= existing.object.byteSize;
      return null;
    }

    // Refresh LRU position
    this.entries.delete(storageKey);
    this.entries.set(storageKey, existing);
    return existing.object;
  }

  evict(storageKey: string): void {
    this.inFlight.delete(storageKey);
    const existing = this.entries.get(storageKey);
    if (existing) {
      this.entries.delete(storageKey);
      this.currentBytes -= existing.object.byteSize;
    }
  }

  async putPrivateObject(params: PutPrivateObjectParams): Promise<StoredObjectMetadata> {
    const meta = await this.inner.putPrivateObject(params);
    // Pre-warm cache immediately after verified upload so first render is instant
    this.putInCache(params.storageKey, {
      buffer: params.buffer,
      mimeType: meta.mimeType || params.mimeType,
      byteSize: params.buffer.length,
      etag: meta.etag,
    });
    return meta;
  }

  async getPrivateObject(storageKey: string): Promise<RetrievedPrivateObject> {
    const hit = this.getFromCache(storageKey);
    if (hit) {
      return hit;
    }

    const pending = this.inFlight.get(storageKey);
    if (pending) {
      return pending;
    }

    const promise = this.inner
      .getPrivateObject(storageKey)
      .then((obj) => {
        this.putInCache(storageKey, obj);
        return obj;
      })
      .finally(() => {
        if (this.inFlight.get(storageKey) === promise) {
          this.inFlight.delete(storageKey);
        }
      });

    this.inFlight.set(storageKey, promise);
    return promise;
  }

  headPrivateObject(storageKey: string): Promise<StoredObjectMetadata | null> {
    return this.inner.headPrivateObject(storageKey);
  }

  async deletePrivateObject(storageKey: string): Promise<DeletePrivateObjectResult> {
    this.evict(storageKey);
    return this.inner.deletePrivateObject(storageKey);
  }

  generateShortLivedReadUrl(
    storageKey: string,
    ttlSeconds: number,
    options?: { downloadFilename?: string }
  ): Promise<SignedReadUrlResult | null> {
    if (typeof this.inner.generateShortLivedReadUrl === 'function') {
      return this.inner.generateShortLivedReadUrl(storageKey, ttlSeconds, options);
    }
    return Promise.resolve(null);
  }

  verifyBucketPrivacy(): Promise<BucketPrivacyCheckResult> {
    if (typeof this.inner.verifyBucketPrivacy === 'function') {
      return this.inner.verifyBucketPrivacy();
    }
    return Promise.resolve({
      checked: false,
      bucketExists: true,
      isPrivate: true,
      bucketName: 'unknown',
    });
  }

  healthStatus(): StorageHealthStatus {
    return this.inner.healthStatus();
  }
}
