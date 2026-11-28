import { getApps, initializeApp } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';
import { clampSignedUrlTtlSeconds, isValidPrivateStorageKey } from '../../lib/gallery.ts';
import {
  StorageObjectNotFoundError,
  StorageOperationError,
  StoragePathViolationError,
  type DeletePrivateObjectResult,
  type MediaStorageAdapter,
  type PutPrivateObjectParams,
  type RetrievedPrivateObject,
  type SignedReadUrlResult,
  type StorageHealthStatus,
  type StoredObjectMetadata,
} from './types.ts';

export interface GcsAdapterOptions {
  bucketName: string;
  projectId?: string;
}

/**
 * Production Google Cloud Storage adapter using the official Firebase Admin / @google-cloud/storage SDK.
 * - Enforces private object upload (`public: false`, `cacheControl: 'private, no-store'`).
 * - Verifies upload completion via `file.getMetadata()` before returning success.
 * - Generates short-lived V4 signed URLs (30–300s) only after server authorization.
 * - Never exposes credentials or raw bucket errors to clients.
 */
export class GcsMediaStorageAdapter implements MediaStorageAdapter {
  readonly provider = 'gcs' as const;
  readonly isProductionCloudProvider = true;
  private readonly bucketName: string;
  private readonly projectId?: string;

  constructor(options: GcsAdapterOptions) {
    this.bucketName = options.bucketName.trim();
    this.projectId = options.projectId;
  }

  private getBucket() {
    if (!getApps().length) {
      initializeApp(this.projectId ? { projectId: this.projectId } : undefined);
    }
    return getStorage().bucket(this.bucketName);
  }

  private assertKey(storageKey: string) {
    if (!isValidPrivateStorageKey(storageKey)) {
      throw new StoragePathViolationError('Invalid private storage object key.');
    }
  }

  async putPrivateObject(params: PutPrivateObjectParams): Promise<StoredObjectMetadata> {
    this.assertKey(params.storageKey);
    const bucket = this.getBucket();
    const file = bucket.file(params.storageKey);

    try {
      await file.save(params.buffer, {
        resumable: false,
        public: false,
        validation: 'crc32c',
        metadata: {
          contentType: params.mimeType,
          cacheControl: 'private, no-store',
          metadata: {
            ownerUserId: params.ownerUserId,
            mediaCategory: params.mediaCategory,
            checksumSha256: params.sha256,
            visibility: 'private',
          },
        },
      });

      // Verify object exists and byte size matches before reporting success
      const [meta] = await file.getMetadata();
      const confirmedSize = Number(meta.size ?? 0);
      if (confirmedSize !== params.buffer.length) {
        await file.delete({ ignoreNotFound: true }).catch(() => {});
        throw new StorageOperationError('Uploaded object byte size verification failed.');
      }

      return {
        provider: 'gcs',
        storageKey: params.storageKey,
        byteSize: confirmedSize,
        mimeType: String(meta.contentType ?? params.mimeType),
        sha256: params.sha256,
        etag: typeof meta.etag === 'string' ? meta.etag : undefined,
      };
    } catch (err) {
      if (err instanceof StorageOperationError || err instanceof StoragePathViolationError) {
        throw err;
      }
      throw new StorageOperationError('Failed to write object to private Google Cloud Storage.', {
        cause: err,
      });
    }
  }

  async getPrivateObject(storageKey: string): Promise<RetrievedPrivateObject> {
    this.assertKey(storageKey);
    const bucket = this.getBucket();
    const file = bucket.file(storageKey);

    try {
      const [exists] = await file.exists();
      if (!exists) {
        throw new StorageObjectNotFoundError(storageKey);
      }
      const [[meta], [buffer]] = await Promise.all([file.getMetadata(), file.download()]);
      return {
        buffer,
        mimeType: String(meta.contentType ?? 'application/octet-stream'),
        byteSize: buffer.length,
        etag: typeof meta.etag === 'string' ? meta.etag : undefined,
      };
    } catch (err) {
      if (err instanceof StorageObjectNotFoundError || err instanceof StoragePathViolationError) {
        throw err;
      }
      throw new StorageOperationError('Failed to read private object from Google Cloud Storage.', {
        cause: err,
      });
    }
  }

  async headPrivateObject(storageKey: string): Promise<StoredObjectMetadata | null> {
    this.assertKey(storageKey);
    const bucket = this.getBucket();
    const file = bucket.file(storageKey);

    try {
      const [exists] = await file.exists();
      if (!exists) return null;
      const [meta] = await file.getMetadata();
      return {
        provider: 'gcs',
        storageKey,
        byteSize: Number(meta.size ?? 0),
        mimeType: String(meta.contentType ?? 'application/octet-stream'),
        sha256:
          typeof meta.metadata?.checksumSha256 === 'string'
            ? meta.metadata.checksumSha256
            : undefined,
        etag: typeof meta.etag === 'string' ? meta.etag : undefined,
      };
    } catch (err) {
      throw new StorageOperationError('Failed to inspect object metadata in Google Cloud Storage.', {
        cause: err,
      });
    }
  }

  async deletePrivateObject(storageKey: string): Promise<DeletePrivateObjectResult> {
    this.assertKey(storageKey);
    const bucket = this.getBucket();
    const file = bucket.file(storageKey);

    try {
      const [exists] = await file.exists();
      if (!exists) {
        return { deleted: true, alreadyMissing: true };
      }
      await file.delete({ ignoreNotFound: true });
      return { deleted: true, alreadyMissing: false };
    } catch (err) {
      throw new StorageOperationError('Failed to delete private object from Google Cloud Storage.', {
        cause: err,
      });
    }
  }

  async generateShortLivedReadUrl(
    storageKey: string,
    ttlSeconds: number,
    options?: { downloadFilename?: string }
  ): Promise<SignedReadUrlResult | null> {
    this.assertKey(storageKey);
    const clampedTtl = clampSignedUrlTtlSeconds(ttlSeconds);
    const expiresMs = Date.now() + clampedTtl * 1000;
    const bucket = this.getBucket();
    const file = bucket.file(storageKey);

    try {
      const [url] = await file.getSignedUrl({
        version: 'v4',
        action: 'read',
        expires: expiresMs,
        ...(options?.downloadFilename
          ? {
              responseDisposition: `attachment; filename="${options.downloadFilename.replace(/[^a-zA-Z0-9._-]/g, '_')}"`,
            }
          : {}),
      });
      return {
        url,
        expiresAt: new Date(expiresMs).toISOString(),
        ttlSeconds: clampedTtl,
        mode: 'gcs_v4_signed_url',
      };
    } catch {
      // Signing requires a service account private key or IAM signBlob permission; caller falls back to authenticated proxy
      return null;
    }
  }

  healthStatus(): StorageHealthStatus {
    return {
      provider: 'gcs',
      configured: true,
      isProductionCloudProvider: true,
      bucketOrRoot: this.bucketName,
      missingConfiguration: [],
      notice: `Private Google Cloud Storage bucket (${this.bucketName}) active.`,
    };
  }
}
