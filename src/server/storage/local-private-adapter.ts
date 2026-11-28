import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { isValidPrivateStorageKey } from '../../lib/gallery.ts';
import {
  StorageObjectNotFoundError,
  StorageOperationError,
  StoragePathViolationError,
  type DeletePrivateObjectResult,
  type MediaStorageAdapter,
  type PutPrivateObjectParams,
  type RetrievedPrivateObject,
  type StorageHealthStatus,
  type StoredObjectMetadata,
} from './types.ts';

interface SidecarMetadata {
  mimeType: string;
  byteSize: number;
  sha256: string;
  ownerUserId: string;
  mediaCategory: string;
  etag: string;
}

/**
 * Strictly non-production private local disk storage adapter for development & automated testing.
 * - Never served statically (stored outside `dist/` and `public/`).
 * - Enforces strict path confinement (`path.resolve` + `baseDir + path.sep`).
 * - Uses atomic write-to-temp + rename + stat verification.
 * - NEVER selected silently in production (`NODE_ENV === 'production'`).
 */
export class LocalPrivateDiskStorageAdapter implements MediaStorageAdapter {
  readonly provider = 'local_private' as const;
  readonly isProductionCloudProvider = false;
  private readonly baseDir: string;

  constructor(baseDir: string) {
    this.baseDir = path.resolve(baseDir);
  }

  private resolveSafePath(storageKey: string): string {
    if (!isValidPrivateStorageKey(storageKey)) {
      throw new StoragePathViolationError('Rejected invalid or unsafe private storage key.');
    }
    const resolved = path.resolve(this.baseDir, storageKey);
    if (!resolved.startsWith(this.baseDir + path.sep)) {
      throw new StoragePathViolationError('Resolved storage path escaped private media directory.');
    }
    return resolved;
  }

  private metaPathFor(filePath: string): string {
    return `${filePath}.meta.json`;
  }

  async putPrivateObject(params: PutPrivateObjectParams): Promise<StoredObjectMetadata> {
    const targetPath = this.resolveSafePath(params.storageKey);
    const metaPath = this.metaPathFor(targetPath);
    const dir = path.dirname(targetPath);
    const tmpSuffix = `.tmp_${crypto.randomBytes(6).toString('hex')}`;
    const tmpFile = `${targetPath}${tmpSuffix}`;
    const tmpMeta = `${metaPath}${tmpSuffix}`;

    try {
      await fs.mkdir(dir, { recursive: true, mode: 0o700 });
      await fs.writeFile(tmpFile, params.buffer, { mode: 0o600 });

      const stat = await fs.stat(tmpFile);
      if (stat.size !== params.buffer.length) {
        await fs.unlink(tmpFile).catch(() => {});
        throw new StorageOperationError('Written object size did not match input buffer length.');
      }

      const etag = `"${params.sha256.slice(0, 32)}"`;
      const sidecar: SidecarMetadata = {
        mimeType: params.mimeType,
        byteSize: stat.size,
        sha256: params.sha256,
        ownerUserId: params.ownerUserId,
        mediaCategory: params.mediaCategory,
        etag,
      };

      await fs.writeFile(tmpMeta, JSON.stringify(sidecar), { mode: 0o600 });
      await fs.rename(tmpFile, targetPath);
      await fs.rename(tmpMeta, metaPath);

      return {
        provider: 'local_private',
        storageKey: params.storageKey,
        byteSize: stat.size,
        mimeType: params.mimeType,
        sha256: params.sha256,
        etag,
      };
    } catch (err) {
      await fs.unlink(tmpFile).catch(() => {});
      await fs.unlink(tmpMeta).catch(() => {});
      if (err instanceof StoragePathViolationError || err instanceof StorageOperationError) {
        throw err;
      }
      throw new StorageOperationError('Failed to write private media object to local dev store.', {
        cause: err,
      });
    }
  }

  async getPrivateObject(storageKey: string): Promise<RetrievedPrivateObject> {
    const targetPath = this.resolveSafePath(storageKey);
    const metaPath = this.metaPathFor(targetPath);

    try {
      const [buffer, metaRaw] = await Promise.all([
        fs.readFile(targetPath),
        fs.readFile(metaPath, 'utf8').catch(() => null),
      ]);
      const meta = metaRaw ? (JSON.parse(metaRaw) as Partial<SidecarMetadata>) : null;
      return {
        buffer,
        mimeType: meta?.mimeType ?? 'application/octet-stream',
        byteSize: buffer.length,
        etag: meta?.etag,
      };
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'ENOENT') {
        throw new StorageObjectNotFoundError(storageKey);
      }
      throw new StorageOperationError('Failed to read private media object.', { cause: err });
    }
  }

  async headPrivateObject(storageKey: string): Promise<StoredObjectMetadata | null> {
    const targetPath = this.resolveSafePath(storageKey);
    const metaPath = this.metaPathFor(targetPath);

    try {
      const stat = await fs.stat(targetPath);
      const metaRaw = await fs.readFile(metaPath, 'utf8').catch(() => null);
      const meta = metaRaw ? (JSON.parse(metaRaw) as Partial<SidecarMetadata>) : null;
      return {
        provider: 'local_private',
        storageKey,
        byteSize: stat.size,
        mimeType: meta?.mimeType ?? 'application/octet-stream',
        sha256: meta?.sha256,
        etag: meta?.etag,
      };
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'ENOENT') return null;
      throw new StorageOperationError('Failed to stat private media object.', { cause: err });
    }
  }

  async deletePrivateObject(storageKey: string): Promise<DeletePrivateObjectResult> {
    const targetPath = this.resolveSafePath(storageKey);
    const metaPath = this.metaPathFor(targetPath);

    let alreadyMissing = false;
    try {
      await fs.unlink(targetPath);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'ENOENT') {
        alreadyMissing = true;
      } else {
        throw new StorageOperationError('Failed to delete private media object.', { cause: err });
      }
    }

    await fs.unlink(metaPath).catch(() => {});
    return { deleted: true, alreadyMissing };
  }

  healthStatus(): StorageHealthStatus {
    return {
      provider: 'local_private',
      configured: true,
      isProductionCloudProvider: false,
      bucketOrRoot: path.basename(this.baseDir),
      missingConfiguration: [
        'MEDIA_STORAGE_PROVIDER=supabase',
        'SUPABASE_URL=https://hxfccpadsbunynignbwn.supabase.co',
        'SUPABASE_SERVICE_ROLE_KEY',
        'SUPABASE_STORAGE_BUCKET=duet-booth',
      ],
      notice:
        'Non-production private disk storage active (development/testing only). Set MEDIA_STORAGE_PROVIDER=supabase, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_STORAGE_BUCKET=duet-booth for private Supabase Storage.',
    };
  }
}
