import type { AllowedMediaMimeType, MediaAssetCategory } from '../../lib/gallery.ts';

export type MediaStorageProviderId = 'supabase' | 'gcs' | 'local_private' | 'unconfigured';
export type ConcreteStorageProviderId = 'supabase' | 'gcs' | 'local_private';

export interface PutPrivateObjectParams {
  storageKey: string;
  buffer: Buffer;
  mimeType: AllowedMediaMimeType;
  sha256: string;
  ownerUserId: string;
  mediaCategory: MediaAssetCategory;
}

export interface StoredObjectMetadata {
  provider: ConcreteStorageProviderId;
  storageKey: string;
  byteSize: number;
  mimeType: string;
  sha256?: string;
  etag?: string;
}

export interface RetrievedPrivateObject {
  buffer: Buffer;
  mimeType: string;
  byteSize: number;
  etag?: string;
}

export interface DeletePrivateObjectResult {
  deleted: boolean;
  alreadyMissing: boolean;
}

export interface SignedReadUrlResult {
  url: string;
  expiresAt: string;
  ttlSeconds: number;
  mode: 'supabase_signed_url' | 'gcs_v4_signed_url' | 'server_signed_proxy';
}

export interface BucketPrivacyCheckResult {
  checked: boolean;
  bucketExists: boolean;
  isPrivate: boolean;
  bucketName: string | null;
  error?: string;
  remediation?: string;
}

export interface StorageHealthStatus {
  provider: MediaStorageProviderId;
  configured: boolean;
  isProductionCloudProvider: boolean;
  bucketOrRoot: string | null;
  bucketPrivacyVerified?: boolean;
  missingConfiguration: string[];
  notice: string;
}

export class StorageObjectNotFoundError extends Error {
  storageKey: string;
  constructor(storageKey: string) {
    super(`Private media object not found: ${storageKey}`);
    this.name = 'StorageObjectNotFoundError';
    this.storageKey = storageKey;
  }
}

export class StorageNotConfiguredError extends Error {
  missingConfiguration: string[];
  constructor(message: string, missingConfiguration: string[]) {
    super(message);
    this.name = 'StorageNotConfiguredError';
    this.missingConfiguration = missingConfiguration;
  }
}

export class StoragePathViolationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StoragePathViolationError';
  }
}

export class StorageOperationError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'StorageOperationError';
  }
}

export interface MediaStorageAdapter {
  readonly provider: MediaStorageProviderId;
  readonly isProductionCloudProvider: boolean;

  putPrivateObject(params: PutPrivateObjectParams): Promise<StoredObjectMetadata>;
  getPrivateObject(storageKey: string): Promise<RetrievedPrivateObject>;
  headPrivateObject(storageKey: string): Promise<StoredObjectMetadata | null>;
  deletePrivateObject(storageKey: string): Promise<DeletePrivateObjectResult>;
  generateShortLivedReadUrl?(
    storageKey: string,
    ttlSeconds: number,
    options?: { downloadFilename?: string }
  ): Promise<SignedReadUrlResult | null>;
  verifyBucketPrivacy?(): Promise<BucketPrivacyCheckResult>;
  healthStatus(): StorageHealthStatus;
}
