import path from 'node:path';
import {
  DEFAULT_MAX_UPLOAD_BYTES,
  DEFAULT_SIGNED_URL_TTL_SECONDS,
  clampSignedUrlTtlSeconds,
} from '../../lib/gallery.ts';
import { CachedMediaStorageAdapter } from './cached-adapter.ts';
import { GcsMediaStorageAdapter } from './gcs-adapter.ts';
import { LocalPrivateDiskStorageAdapter } from './local-private-adapter.ts';
import { SupabaseMediaStorageAdapter } from './supabase-adapter.ts';
import {
  StorageNotConfiguredError,
  type DeletePrivateObjectResult,
  type MediaStorageAdapter,
  type PutPrivateObjectParams,
  type RetrievedPrivateObject,
  type StorageHealthStatus,
  type StoredObjectMetadata,
} from './types.ts';

export * from './types.ts';
export { CachedMediaStorageAdapter } from './cached-adapter.ts';
export { SupabaseMediaStorageAdapter } from './supabase-adapter.ts';
export { GcsMediaStorageAdapter } from './gcs-adapter.ts';
export { LocalPrivateDiskStorageAdapter } from './local-private-adapter.ts';

export const DEFAULT_SUPABASE_URL = 'https://hxfccpadsbunynignbwn.supabase.co';
export const DEFAULT_SUPABASE_BUCKET = 'duet-booth';

export interface ParsedStorageRuntimeConfig {
  provider: 'supabase' | 'gcs' | 'local_private' | 'unconfigured';
  maxUploadBytes: number;
  signedUrlTtlSeconds: number;
  supabaseUrl: string | null;
  supabaseBucket: string | null;
  gcsBucket: string | null;
  localPrivateDir: string | null;
  missingConfiguration: string[];
  validationErrors: string[];
}

/**
 * Fail-closed adapter used whenever production cloud object storage (or explicitly requested
 * Supabase/GCS storage) is missing required server-side credentials or bucket configuration.
 * Never pretends uploads succeeded and never silently falls back to public or ephemeral local storage.
 */
export class UnconfiguredMediaStorageAdapter implements MediaStorageAdapter {
  readonly provider = 'unconfigured' as const;
  readonly isProductionCloudProvider = false;
  private readonly missing: string[];
  private readonly reason: string;

  constructor(missing: string[], reason: string) {
    this.missing = missing;
    this.reason = reason;
  }

  private fail(): never {
    throw new StorageNotConfiguredError(this.reason, this.missing);
  }

  async putPrivateObject(_params: PutPrivateObjectParams): Promise<StoredObjectMetadata> {
    this.fail();
  }

  async getPrivateObject(_storageKey: string): Promise<RetrievedPrivateObject> {
    this.fail();
  }

  async headPrivateObject(_storageKey: string): Promise<StoredObjectMetadata | null> {
    this.fail();
  }

  async deletePrivateObject(_storageKey: string): Promise<DeletePrivateObjectResult> {
    this.fail();
  }

  healthStatus(): StorageHealthStatus {
    return {
      provider: 'unconfigured',
      configured: false,
      isProductionCloudProvider: false,
      bucketOrRoot: null,
      missingConfiguration: this.missing,
      notice: this.reason,
    };
  }
}

function isValidHttpsSupabaseUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}

export function resolveMaxUploadBytes(
  env: Record<string, string | undefined> = process.env
): number {
  const raw = Number(env.MEDIA_MAX_UPLOAD_BYTES);
  if (Number.isFinite(raw) && raw >= 64 * 1024 && raw <= DEFAULT_MAX_UPLOAD_BYTES) {
    return Math.floor(raw);
  }
  return DEFAULT_MAX_UPLOAD_BYTES;
}

export function resolveSignedUrlTtlSeconds(
  env: Record<string, string | undefined> = process.env
): number {
  const raw = env.MEDIA_SIGNED_URL_TTL_SEC ?? env.MEDIA_SIGNED_URL_TTL_SECONDS;
  if (raw === undefined || raw === '') return DEFAULT_SIGNED_URL_TTL_SECONDS;
  return clampSignedUrlTtlSeconds(raw);
}

/**
 * Validates private media storage environment configuration without ever printing or leaking secret values.
 */
export function validateStorageStartupConfig(
  env: Record<string, string | undefined> = process.env
): ParsedStorageRuntimeConfig {
  const isProd = env.NODE_ENV === 'production';
  const requested = (env.MEDIA_STORAGE_PROVIDER ?? '').trim().toLowerCase();
  const supabaseUrl = (env.SUPABASE_URL ?? '').trim();
  const supabaseKey = (env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
  const supabaseBucket = (env.SUPABASE_STORAGE_BUCKET ?? '').trim();
  const gcsBucket = (env.GCS_MEDIA_BUCKET ?? '').trim();
  const maxUploadBytes = resolveMaxUploadBytes(env);
  const signedUrlTtlSeconds = resolveSignedUrlTtlSeconds(env);

  const missingConfiguration: string[] = [];
  const validationErrors: string[] = [];

  const wantsSupabase =
    requested === 'supabase' ||
    (requested === '' && (supabaseUrl.length > 0 || supabaseKey.length > 0 || supabaseBucket.length > 0)) ||
    (isProd && requested === '' && gcsBucket.length === 0);

  if (wantsSupabase) {
    if (!supabaseUrl) {
      missingConfiguration.push(`SUPABASE_URL (expected ${DEFAULT_SUPABASE_URL})`);
    } else if (!isValidHttpsSupabaseUrl(supabaseUrl)) {
      validationErrors.push('SUPABASE_URL must be a valid https:// URL.');
    }

    if (!supabaseKey) {
      missingConfiguration.push('SUPABASE_SERVICE_ROLE_KEY');
    }

    if (!supabaseBucket) {
      missingConfiguration.push(`SUPABASE_STORAGE_BUCKET (expected ${DEFAULT_SUPABASE_BUCKET})`);
    }

    if (missingConfiguration.length > 0 || validationErrors.length > 0) {
      return {
        provider: 'unconfigured',
        maxUploadBytes,
        signedUrlTtlSeconds,
        supabaseUrl: supabaseUrl || null,
        supabaseBucket: supabaseBucket || null,
        gcsBucket: null,
        localPrivateDir: null,
        missingConfiguration,
        validationErrors,
      };
    }

    return {
      provider: 'supabase',
      maxUploadBytes,
      signedUrlTtlSeconds,
      supabaseUrl,
      supabaseBucket,
      gcsBucket: null,
      localPrivateDir: null,
      missingConfiguration: [],
      validationErrors: [],
    };
  }

  if (requested === 'gcs' || (isProd && gcsBucket.length > 0)) {
    if (!gcsBucket) {
      return {
        provider: 'unconfigured',
        maxUploadBytes,
        signedUrlTtlSeconds,
        supabaseUrl: null,
        supabaseBucket: null,
        gcsBucket: null,
        localPrivateDir: null,
        missingConfiguration: ['GCS_MEDIA_BUCKET'],
        validationErrors: [],
      };
    }
    return {
      provider: 'gcs',
      maxUploadBytes,
      signedUrlTtlSeconds,
      supabaseUrl: null,
      supabaseBucket: null,
      gcsBucket,
      localPrivateDir: null,
      missingConfiguration: [],
      validationErrors: [],
    };
  }

  if (!isProd && (requested === '' || requested === 'local_private')) {
    const dir = (env.LOCAL_PRIVATE_MEDIA_DIR ?? '.duetbooth-private-media').trim();
    const resolved = path.isAbsolute(dir) ? dir : path.resolve(process.cwd(), dir);
    return {
      provider: 'local_private',
      maxUploadBytes,
      signedUrlTtlSeconds,
      supabaseUrl: null,
      supabaseBucket: null,
      gcsBucket: null,
      localPrivateDir: resolved,
      missingConfiguration: [
        'MEDIA_STORAGE_PROVIDER=supabase',
        `SUPABASE_URL=${DEFAULT_SUPABASE_URL}`,
        'SUPABASE_SERVICE_ROLE_KEY',
        `SUPABASE_STORAGE_BUCKET=${DEFAULT_SUPABASE_BUCKET}`,
      ],
      validationErrors: [],
    };
  }

  return {
    provider: 'unconfigured',
    maxUploadBytes,
    signedUrlTtlSeconds,
    supabaseUrl: null,
    supabaseBucket: null,
    gcsBucket: null,
    localPrivateDir: null,
    missingConfiguration: ['MEDIA_STORAGE_PROVIDER'],
    validationErrors: [
      `Unsupported MEDIA_STORAGE_PROVIDER "${requested}". Supported providers: "supabase" (primary private cloud), "gcs", or "local_private" (non-production development only).`,
    ],
  };
}

export function createMediaStorageAdapter(
  env: Record<string, string | undefined> = process.env
): MediaStorageAdapter {
  const cfg = validateStorageStartupConfig(env);

  if (cfg.provider === 'supabase' && cfg.supabaseUrl && cfg.supabaseBucket && env.SUPABASE_SERVICE_ROLE_KEY) {
    return new CachedMediaStorageAdapter(
      new SupabaseMediaStorageAdapter({
        supabaseUrl: cfg.supabaseUrl,
        serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY.trim(),
        bucketName: cfg.supabaseBucket,
      })
    );
  }

  if (cfg.provider === 'gcs' && cfg.gcsBucket) {
    return new CachedMediaStorageAdapter(
      new GcsMediaStorageAdapter({
        bucketName: cfg.gcsBucket,
        projectId: env.GOOGLE_CLOUD_PROJECT || env.GCLOUD_PROJECT,
      })
    );
  }

  if (cfg.provider === 'local_private' && cfg.localPrivateDir) {
    return new CachedMediaStorageAdapter(
      new LocalPrivateDiskStorageAdapter(cfg.localPrivateDir)
    );
  }

  const missing = [...cfg.missingConfiguration, ...cfg.validationErrors];
  const reason =
    cfg.validationErrors.length > 0
      ? cfg.validationErrors.join(' ')
      : `Private cloud object storage is not fully configured. Missing: ${cfg.missingConfiguration.join(', ')}. Configure Supabase Storage (MEDIA_STORAGE_PROVIDER=supabase, SUPABASE_URL=${DEFAULT_SUPABASE_URL}, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_STORAGE_BUCKET=${DEFAULT_SUPABASE_BUCKET}) in server environment secrets.`;

  return new UnconfiguredMediaStorageAdapter(missing, reason);
}
