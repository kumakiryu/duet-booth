import { createClient } from '@supabase/supabase-js';
import { clampSignedUrlTtlSeconds, isValidPrivateStorageKey } from '../../lib/gallery.ts';
import {
  StorageObjectNotFoundError,
  StorageOperationError,
  StoragePathViolationError,
  type BucketPrivacyCheckResult,
  type DeletePrivateObjectResult,
  type MediaStorageAdapter,
  type PutPrivateObjectParams,
  type RetrievedPrivateObject,
  type SignedReadUrlResult,
  type StorageHealthStatus,
  type StoredObjectMetadata,
} from './types.ts';

/**
 * Minimal structural interface matching the official @supabase/supabase-js storage client.
 * Allows seamless injection in automated unit tests without altering runtime SDK usage.
 */
export interface SupabaseBucketFileApi {
  upload(
    path: string,
    fileBody: Buffer | Uint8Array | ArrayBuffer,
    fileOptions?: {
      contentType?: string;
      cacheControl?: string;
      upsert?: boolean;
      metadata?: Record<string, unknown>;
    }
  ): Promise<{ data: { id?: string; path: string; fullPath?: string } | null; error: { message: string; statusCode?: string | number } | null }>;
  download(
    path: string
  ): Promise<{ data: Blob | null; error: { message: string; statusCode?: string | number } | null }>;
  remove(
    paths: string[]
  ): Promise<{ data: Array<{ name: string }> | null; error: { message: string; statusCode?: string | number } | null }>;
  createSignedUrl(
    path: string,
    expiresIn: number,
    options?: { download?: string | boolean }
  ): Promise<{ data: { signedUrl: string } | null; error: { message: string; statusCode?: string | number } | null }>;
  info?(
    path: string
  ): Promise<{
    data: {
      size?: number;
      contentType?: string;
      etag?: string;
      metadata?: Record<string, unknown> | null;
    } | null;
    error: { message: string; statusCode?: string | number } | null;
  }>;
  list(
    path?: string,
    options?: { limit?: number; offset?: number; search?: string }
  ): Promise<{
    data: Array<{
      name: string;
      id?: string | null;
      metadata?: Record<string, unknown> | null;
    }> | null;
    error: { message: string; statusCode?: string | number } | null;
  }>;
}

export interface SupabaseStorageClientLike {
  getBucket(id: string): Promise<{
    data: { id: string; name: string; public: boolean; file_size_limit?: number | null; allowed_mime_types?: string[] | null } | null;
    error: { message: string; statusCode?: string | number } | null;
  }>;
  from(bucketId: string): SupabaseBucketFileApi;
}

export interface SupabaseAdapterOptions {
  supabaseUrl: string;
  serviceRoleKey: string;
  bucketName: string;
  maxRetries?: number;
  retryDelayMs?: number;
  /** Optional injected storage client for unit testing */
  storageClient?: SupabaseStorageClientLike;
}

function isTransientStorageError(err: { message?: string; statusCode?: string | number } | null | undefined): boolean {
  if (!err) return false;
  const code = Number(err.statusCode ?? NaN);
  if (Number.isFinite(code)) {
    return code === 408 || code === 429 || (code >= 500 && code < 600);
  }
  const msg = (err.message ?? '').toLowerCase();
  return (
    msg.includes('timeout') ||
    msg.includes('network') ||
    msg.includes('fetch failed') ||
    msg.includes('econnreset') ||
    msg.includes('temporarily unavailable')
  );
}

function isNotFoundStorageError(err: { message?: string; statusCode?: string | number } | null | undefined): boolean {
  if (!err) return false;
  const code = Number(err.statusCode ?? NaN);
  if (code === 404) return true;
  const msg = (err.message ?? '').toLowerCase();
  return (
    msg.includes('not found') ||
    msg.includes('object not found') ||
    msg.includes('does not exist') ||
    msg.includes('no such key')
  );
}

async function delay(ms: number): Promise<void> {
  if (ms <= 0) return;
  await new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Production Supabase Storage adapter using the official @supabase/supabase-js SDK.
 * - Uses server-side service-role credentials strictly in backend memory (never logged, never exposed).
 * - Verifies bucket existence and strict privacy (`public === false`) before allowing operations.
 * - Enforces unpredictable server-generated private storage keys.
 * - Supports safe retries on transient errors, idempotent uploads (`upsert: true`), upload verification,
 *   private downloads, deletions, and short-lived server-authorized signed URLs.
 */
export class SupabaseMediaStorageAdapter implements MediaStorageAdapter {
  readonly provider = 'supabase' as const;
  readonly isProductionCloudProvider = true;

  private readonly supabaseUrl: string;
  private readonly bucketName: string;
  private readonly maxRetries: number;
  private readonly retryDelayMs: number;
  private readonly storage: SupabaseStorageClientLike;
  private bucketPrivacyState: BucketPrivacyCheckResult | null = null;

  constructor(options: SupabaseAdapterOptions) {
    this.supabaseUrl = options.supabaseUrl.trim().replace(/\/+$/, '');
    this.bucketName = options.bucketName.trim();
    this.maxRetries = Math.max(0, Math.min(3, options.maxRetries ?? 2));
    this.retryDelayMs = Math.max(0, options.retryDelayMs ?? 150);

    if (options.storageClient) {
      this.storage = options.storageClient;
    } else {
      const client = createClient(this.supabaseUrl, options.serviceRoleKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });
      this.storage = client.storage as unknown as SupabaseStorageClientLike;
    }
  }

  private assertKey(storageKey: string) {
    if (!isValidPrivateStorageKey(storageKey)) {
      throw new StoragePathViolationError('Rejected invalid or unsafe private storage object key.');
    }
  }

  private assertBucketNotKnownPublic() {
    if (this.bucketPrivacyState && this.bucketPrivacyState.checked && !this.bucketPrivacyState.isPrivate) {
      throw new StorageOperationError(
        this.bucketPrivacyState.error ??
          `Supabase Storage bucket "${this.bucketName}" is not configured as private.`
      );
    }
  }

  /**
   * Verifies that the configured Supabase Storage bucket exists and is strictly PRIVATE (`public: false`).
   * Never changes bucket visibility automatically; fails closed with clear Supabase Dashboard remediation
   * if the bucket is public or missing.
   */
  async verifyBucketPrivacy(): Promise<BucketPrivacyCheckResult> {
    try {
      const { data, error } = await this.storage.getBucket(this.bucketName);
      if (error || !data) {
        const result: BucketPrivacyCheckResult = {
          checked: true,
          bucketExists: false,
          isPrivate: false,
          bucketName: this.bucketName,
          error: `Supabase Storage bucket "${this.bucketName}" could not be verified or does not exist.`,
          remediation: `Open Supabase Dashboard → Storage → confirm private bucket "${this.bucketName}" exists and SUPABASE_SERVICE_ROLE_KEY matches project ${this.supabaseUrl}.`,
        };
        this.bucketPrivacyState = result;
        return result;
      }

      if (data.public === true) {
        const result: BucketPrivacyCheckResult = {
          checked: true,
          bucketExists: true,
          isPrivate: false,
          bucketName: this.bucketName,
          error: `SECURITY BLOCK: Supabase Storage bucket "${this.bucketName}" is currently PUBLIC. DuetBooth refuses to store private photos in a public bucket.`,
          remediation: `Open Supabase Dashboard → Storage → Buckets → "${this.bucketName}" → Edit bucket → disable "Public bucket" (set to Private) and save.`,
        };
        this.bucketPrivacyState = result;
        return result;
      }

      const result: BucketPrivacyCheckResult = {
        checked: true,
        bucketExists: true,
        isPrivate: true,
        bucketName: this.bucketName,
      };
      this.bucketPrivacyState = result;
      return result;
    } catch (err) {
      const result: BucketPrivacyCheckResult = {
        checked: false,
        bucketExists: false,
        isPrivate: false,
        bucketName: this.bucketName,
        error: 'Unable to reach Supabase Storage to verify private bucket configuration.',
        remediation:
          err instanceof Error
            ? `Verify network connectivity and Supabase credentials (${err.message}).`
            : 'Verify network connectivity and Supabase credentials.',
      };
      this.bucketPrivacyState = result;
      return result;
    }
  }

  private async runWithSafeRetry<T>(
    operation: string,
    fn: () => Promise<{ data: T | null; error: { message: string; statusCode?: string | number } | null }>
  ): Promise<{ data: T | null; error: { message: string; statusCode?: string | number } | null }> {
    let lastResult: { data: T | null; error: { message: string; statusCode?: string | number } | null } = {
      data: null,
      error: { message: `${operation} did not complete.` },
    };

    for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
      try {
        lastResult = await fn();
        if (!lastResult.error) {
          return lastResult;
        }
        if (!isTransientStorageError(lastResult.error) || attempt === this.maxRetries) {
          return lastResult;
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unexpected network error';
        lastResult = { data: null, error: { message } };
        if (!isTransientStorageError(lastResult.error) || attempt === this.maxRetries) {
          return lastResult;
        }
      }
      await delay(this.retryDelayMs * (attempt + 1));
    }

    return lastResult;
  }

  async putPrivateObject(params: PutPrivateObjectParams): Promise<StoredObjectMetadata> {
    this.assertKey(params.storageKey);
    this.assertBucketNotKnownPublic();

    // Ensure bucket privacy has been verified at least once
    if (!this.bucketPrivacyState || !this.bucketPrivacyState.checked) {
      const privacy = await this.verifyBucketPrivacy();
      if (!privacy.bucketExists || !privacy.isPrivate) {
        throw new StorageOperationError(
          privacy.error ?? `Private Supabase bucket "${this.bucketName}" failed verification.`
        );
      }
    }

    const bucket = this.storage.from(this.bucketName);
    const { error } = await this.runWithSafeRetry('upload', () =>
      bucket.upload(params.storageKey, params.buffer, {
        contentType: params.mimeType,
        cacheControl: '0',
        upsert: true, // Idempotent upload on safe retry of the same server-generated key
        metadata: {
          ownerUserId: params.ownerUserId,
          mediaCategory: params.mediaCategory,
          checksumSha256: params.sha256,
          visibility: 'private',
        },
      })
    );

    if (error) {
      throw new StorageOperationError(
        `Failed to upload private object to Supabase Storage (${error.message}).`
      );
    }

    // Verify upload completion & byte size before reporting success
    const verified = await this.headPrivateObject(params.storageKey);
    if (!verified || verified.byteSize !== params.buffer.length) {
      await bucket.remove([params.storageKey]).catch(() => {});
      throw new StorageOperationError(
        'Uploaded private object failed post-upload existence/size verification in Supabase Storage.'
      );
    }

    return {
      provider: 'supabase',
      storageKey: params.storageKey,
      byteSize: verified.byteSize,
      mimeType: verified.mimeType || params.mimeType,
      sha256: params.sha256,
      etag: verified.etag,
    };
  }

  async getPrivateObject(storageKey: string): Promise<RetrievedPrivateObject> {
    this.assertKey(storageKey);
    this.assertBucketNotKnownPublic();

    const bucket = this.storage.from(this.bucketName);
    const { data, error } = await this.runWithSafeRetry('download', () => bucket.download(storageKey));

    if (error || !data) {
      if (isNotFoundStorageError(error)) {
        throw new StorageObjectNotFoundError(storageKey);
      }
      throw new StorageOperationError(
        `Failed to download private object from Supabase Storage (${error?.message ?? 'empty payload'}).`
      );
    }

    const arrayBuffer = await data.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    return {
      buffer,
      mimeType: data.type || 'application/octet-stream',
      byteSize: buffer.length,
    };
  }

  async headPrivateObject(storageKey: string): Promise<StoredObjectMetadata | null> {
    this.assertKey(storageKey);
    this.assertBucketNotKnownPublic();

    const bucket = this.storage.from(this.bucketName);

    // Prefer Supabase Storage v2 .info() metadata endpoint when available
    if (typeof bucket.info === 'function') {
      const { data, error } = await this.runWithSafeRetry('info', () => bucket.info!(storageKey));
      if (!error && data) {
        const sizeFromMeta =
          typeof data.size === 'number'
            ? data.size
            : typeof data.metadata?.size === 'number'
              ? Number(data.metadata.size)
              : 0;
        const mimeFromMeta =
          typeof data.contentType === 'string'
            ? data.contentType
            : typeof data.metadata?.mimetype === 'string'
              ? String(data.metadata.mimetype)
              : 'application/octet-stream';
        return {
          provider: 'supabase',
          storageKey,
          byteSize: sizeFromMeta,
          mimeType: mimeFromMeta,
          sha256:
            typeof data.metadata?.checksumSha256 === 'string'
              ? String(data.metadata.checksumSha256)
              : undefined,
          etag: typeof data.etag === 'string' ? data.etag : undefined,
        };
      }
      if (isNotFoundStorageError(error)) {
        return null;
      }
    }

    // Fallback to scoped directory list lookup
    const lastSlash = storageKey.lastIndexOf('/');
    const dir = lastSlash > 0 ? storageKey.slice(0, lastSlash) : '';
    const fileName = lastSlash > 0 ? storageKey.slice(lastSlash + 1) : storageKey;

    const { data, error } = await this.runWithSafeRetry('list', () =>
      bucket.list(dir, { limit: 10, search: fileName })
    );
    if (error) {
      if (isNotFoundStorageError(error)) return null;
      throw new StorageOperationError(
        `Failed to inspect object metadata in Supabase Storage (${error.message}).`
      );
    }

    const match = (data ?? []).find((entry) => entry.name === fileName);
    if (!match) return null;

    const size = typeof match.metadata?.size === 'number' ? Number(match.metadata.size) : 0;
    const mime =
      typeof match.metadata?.mimetype === 'string'
        ? String(match.metadata.mimetype)
        : 'application/octet-stream';
    const etag = typeof match.metadata?.eTag === 'string' ? String(match.metadata.eTag) : undefined;

    return {
      provider: 'supabase',
      storageKey,
      byteSize: size,
      mimeType: mime,
      etag,
    };
  }

  async deletePrivateObject(storageKey: string): Promise<DeletePrivateObjectResult> {
    this.assertKey(storageKey);
    this.assertBucketNotKnownPublic();

    const bucket = this.storage.from(this.bucketName);
    const existing = await this.headPrivateObject(storageKey);
    if (!existing) {
      return { deleted: true, alreadyMissing: true };
    }

    const { error } = await this.runWithSafeRetry('remove', () => bucket.remove([storageKey]));
    if (error) {
      if (isNotFoundStorageError(error)) {
        return { deleted: true, alreadyMissing: true };
      }
      throw new StorageOperationError(
        `Failed to delete private object from Supabase Storage (${error.message}).`
      );
    }

    return { deleted: true, alreadyMissing: false };
  }

  /**
   * Generates a short-lived signed read URL (default 900s, clamped 30..900s)
   * ONLY after Express has verified Firebase Auth + Cloud SQL ownership/share authorization.
   * Never logs signed URLs.
   */
  async generateShortLivedReadUrl(
    storageKey: string,
    ttlSeconds: number,
    options?: { downloadFilename?: string }
  ): Promise<SignedReadUrlResult | null> {
    this.assertKey(storageKey);
    this.assertBucketNotKnownPublic();

    const clampedTtl = clampSignedUrlTtlSeconds(ttlSeconds);
    const expiresAt = new Date(Date.now() + clampedTtl * 1000).toISOString();
    const bucket = this.storage.from(this.bucketName);

    const downloadOpt = options?.downloadFilename
      ? options.downloadFilename.replace(/[^a-zA-Z0-9._-]/g, '_')
      : undefined;

    const { data, error } = await this.runWithSafeRetry('createSignedUrl', () =>
      bucket.createSignedUrl(storageKey, clampedTtl, downloadOpt ? { download: downloadOpt } : undefined)
    );

    if (error || !data?.signedUrl) {
      return null;
    }

    return {
      url: data.signedUrl,
      expiresAt,
      ttlSeconds: clampedTtl,
      mode: 'supabase_signed_url',
    };
  }

  healthStatus(): StorageHealthStatus {
    const privacyChecked = this.bucketPrivacyState?.checked ?? false;
    const isPrivate = this.bucketPrivacyState ? this.bucketPrivacyState.isPrivate : true;
    const bucketExists = this.bucketPrivacyState ? this.bucketPrivacyState.bucketExists : true;

    if (privacyChecked && (!bucketExists || !isPrivate)) {
      return {
        provider: 'supabase',
        configured: false,
        isProductionCloudProvider: true,
        bucketOrRoot: this.bucketName,
        bucketPrivacyVerified: false,
        missingConfiguration: [
          this.bucketPrivacyState?.remediation ??
            `Ensure Supabase bucket "${this.bucketName}" exists and is set to Private.`,
        ],
        notice:
          this.bucketPrivacyState?.error ??
          `Supabase Storage bucket "${this.bucketName}" failed private bucket verification.`,
      };
    }

    return {
      provider: 'supabase',
      configured: true,
      isProductionCloudProvider: true,
      bucketOrRoot: this.bucketName,
      bucketPrivacyVerified: privacyChecked && isPrivate,
      missingConfiguration: [],
      notice: `Private Supabase Storage bucket (${this.bucketName}) active.`,
    };
  }
}
