import crypto from 'node:crypto';
import express, { type Express, type Response } from 'express';
import { eq } from 'drizzle-orm';
import { db, pingDatabase } from '../db/index.ts';
import { users } from '../db/schema.ts';
import {
  buildSecurityHeaders,
  evaluateProductionReadiness,
  resolveRequestId,
  sanitizeErrorForLog,
} from '../lib/production-readiness.ts';
import { normalizeAllowedOrigin, parseAllowedOriginsSet } from '../lib/origin-utils.ts';
import {
  DomainError,
  completeOnboardingTransaction,
  deleteUserAccountRecord,
  getAccountBundle,
  isUsernameAvailable,
  listBlockedAccounts,
  listInterestsCatalog,
  markUserUnderageBlocked,
  replaceUserInterests,
  unblockAccount,
  updateUserPrivacy,
  updateUserProfile,
} from '../db/repository.ts';
import {
  blockUserAccount,
  discoverProfiles,
  getDetailedPublicProfile,
  listConnectionRequests,
  listConnections,
  removeConnection,
  respondToConnectionRequest,
  sendConnectionRequest,
  toggleConnectionFavorite,
} from '../db/social-repository.ts';
import {
  executeModerationAction,
  getModerationReportDetail,
  listModerationQueue,
  listMySubmittedReports,
  listSafetyAuditEvents,
  readReportedMediaForModerator,
  recordSafetyAuditEvent,
  submitSafetyReport,
} from '../db/safety-repository.ts';
import {
  createSessionInvitation,
  getActiveSessionIdsForUser,
  getSessionDetailForUser,
  joinSessionAsParticipant,
  listUserSessionsAndInvitations,
  respondToSessionInvitation,
  terminateActiveSessionsBetweenUsers,
  terminateSessionForParticipant,
  updateParticipantMediaAndConsent,
} from '../db/session-repository.ts';
import {
  authorizeAssetAccess,
  createPhotoShareRequest,
  deleteOwnedPhoto,
  getAuthorizedPhotoDetail,
  listOwnedPhotos,
  listSharedPhotosAndConsents,
  purgeUserMediaForAccountDeletion,
  readAuthorizedAssetBinary,
  removeSharedReference,
  respondToPhotoShareConsent,
  revokeAllSharesBetweenUsers,
  revokePhotoShare,
  savePhotoWithMedia,
  updateOwnedPhotoMetadata,
} from '../db/gallery-repository.ts';
import {
  cleanupMessagingOnBlock,
  deleteMessage,
  editMessage,
  getConversationDetail,
  getMessagingUnreadSummary,
  hideConversationForUser,
  listConversations,
  listMessageRequests,
  listMessages,
  markConversationRead,
  respondToMessageRequest,
  sendMessage,
  sendMessageRequest,
  startOrGetConversation,
  toggleMessageReaction,
  updateConversationPreferences,
} from '../db/messaging-repository.ts';
import {
  getOwnerProfileCustomizationWorkspace,
  removeOwnerProfileBanner,
  resetOwnerProfileCustomization,
  saveOwnerProfileCustomization,
  uploadOwnerProfileBanner,
} from '../db/profile-customization-repository.ts';
import {
  VirtualStudioError,
  createUserStudioPreset,
  deleteUserStudioPreset,
  getSessionVirtualStudioState,
  listUserStudioPresets,
  updateSessionVirtualStudioState,
  updateUserStudioPreset,
} from '../db/virtual-studio-repository.ts';
import {
  createFeedPost,
  createPostComment,
  deleteFeedPost,
  deletePostComment,
  getFeedNotificationSummary,
  getFeedPostById,
  listFeedNotifications,
  listFeedPosts,
  listPostComments,
  markFeedNotificationsRead,
  purgeFeedNotificationsBetweenUsers,
  setPostLikeState,
  updateFeedPost,
  updatePostComment,
} from '../db/feed-repository.ts';
import { MAX_BANNER_BYTES } from '../lib/profile-customization.ts';
import {
  SlidingWindowRateLimiter,
  buildIceConfiguration,
  isTerminalSessionState,
  validateSessionInviteNote,
} from '../lib/session.ts';
import {
  clampSignedUrlTtlSeconds,
  createSignedMediaToken,
  verifySignedMediaToken,
  type PhotoCaptureMode,
  type PhotoMediaCategory,
} from '../lib/gallery.ts';
import {
  createMediaStorageAdapter,
  resolveMaxUploadBytes,
  resolveSignedUrlTtlSeconds,
  type MediaStorageAdapter,
} from './storage/index.ts';
import { readMultipartRequest } from './multipart.ts';
import type { SignalingGateway } from './ws-signaling.ts';
import {
  validateBlockReason,
  validateRequestNote,
} from '../lib/discovery.ts';
import {
  evaluateAccountStanding,
  validateModerationActionInput,
  validateSafetyReportInput,
} from '../lib/safety.ts';
import {
  MAX_INTERESTS,
  MIN_INTERESTS,
  VALID_AVAILABILITY_STATUSES,
  VALID_CONNECTION_INTENTS,
  evaluateAgeEligibility,
  validateAvatarUrl,
  validateBio,
  validateBoothModes,
  validateDisplayName,
  validatePrivacyPatch,
  validateUsername,
  type AvailabilityStatus,
  type ConnectionIntent,
} from '../lib/validation.ts';
import {
  executeAdminAccountAction,
  getAdminAnalytics,
  getAdminModerationSummary,
  getAdminOverview,
  getAdminUserDetail,
  listAdminAuditLogs,
  listAdminStaff,
  listAdminUsers,
  prepareAdminPasswordChange,
  recordAdminPasswordChanged,
  recordAdminPasswordResetEmailSent,
  revealAdminUserEmail,
  updateAdminUserRole,
} from '../db/admin-repository.ts';
import {
  VALID_ADMIN_AUDIT_OUTCOMES,
  buildAdminSystemHealthReport,
  maskEmailForAdminDisplay,
  parseDateQueryParam,
  parsePaginationParams,
  parseStatusFilter,
  validateAdminAccountActionInput,
  validateAdminPasswordChangeInput,
  validateAdminPasswordResetEmailInput,
  validateAdminRoleUpdateInput,
  type AdminAuditOutcomeFilter,
} from '../lib/admin.ts';
import {
  createRequireAuth,
  requireActiveUnrestricted,
  requireAdmin,
  requireAdultOnboarded,
  requireModeratorOrAdmin,
  type AuthRequest,
  type TokenVerifier,
} from './middleware/auth.ts';

import {
  buildBrandedResetActionUrl,
  isValidEmailAddress,
  resolveEmailSenderConfig,
  resolveSafeAppOrigin,
  sendBrandedPasswordResetEmail,
  type EmailSenderConfig,
} from './auth-email.ts';

export interface ApiAppDependencies {
  verifyToken: TokenVerifier;
  invalidateUserTokenCache?: (uid: string) => void;
  isFirebaseConfigured?: () => boolean;
  deleteAuthIdentity: (uid: string) => Promise<void>;
  updateAuthUserPassword?: (
    uid: string,
    newPassword: string,
    options?: { revokeSessions?: boolean }
  ) => Promise<void>;
  generatePasswordResetLink?: (
    email: string,
    actionCodeSettings?: { url: string; handleCodeInApp?: boolean }
  ) => Promise<string>;
  sendPasswordResetEmail?: (options: {
    toEmail: string;
    actionUrl: string;
    config: EmailSenderConfig;
  }) => Promise<void>;
  sendAdminPasswordResetEmail?: (email: string, continueUrl?: string) => Promise<void>;
  emailEnv?: Record<string, string | undefined>;
  passwordResetRateLimiter?: SlidingWindowRateLimiter;
  signaling?: SignalingGateway;
  iceEnv?: Record<string, string | undefined>;
  inviteRateLimiter?: SlidingWindowRateLimiter;
  mediaStorage?: MediaStorageAdapter;
  mediaSigningSecret?: string;
  maxUploadBytes?: number;
  signedUrlTtlSeconds?: number;
  uploadRateLimiter?: SlidingWindowRateLimiter;
  shareRateLimiter?: SlidingWindowRateLimiter;
  signedUrlRateLimiter?: SlidingWindowRateLimiter;
  deleteRateLimiter?: SlidingWindowRateLimiter;
  reportRateLimiter?: SlidingWindowRateLimiter;
  connectionRequestRateLimiter?: SlidingWindowRateLimiter;
  discoverRateLimiter?: SlidingWindowRateLimiter;
  blockRateLimiter?: SlidingWindowRateLimiter;
  accountMutationRateLimiter?: SlidingWindowRateLimiter;
  moderationRateLimiter?: SlidingWindowRateLimiter;
  adminReadRateLimiter?: SlidingWindowRateLimiter;
  adminMutationRateLimiter?: SlidingWindowRateLimiter;
  messageSendRateLimiter?: SlidingWindowRateLimiter;
  messageRequestRateLimiter?: SlidingWindowRateLimiter;
  studioPresetRateLimiter?: SlidingWindowRateLimiter;
  studioSyncRateLimiter?: SlidingWindowRateLimiter;
  feedPostRateLimiter?: SlidingWindowRateLimiter;
  feedCommentRateLimiter?: SlidingWindowRateLimiter;
  feedReactionRateLimiter?: SlidingWindowRateLimiter;
}

const PROTECTED_ACCOUNT_FIELDS = new Set([
  'id',
  'authUid',
  'auth_uid',
  'email',
  'dateOfBirth',
  'date_of_birth',
  'ageVerified18Plus',
  'age_verified_18_plus',
  'ageVerificationStatus',
  'age_verification_status',
  'onboardingCompleted',
  'onboarding_completed',
  'accountStatus',
  'account_status',
  'restrictionReason',
  'restriction_reason',
  'restrictionExpiresAt',
  'restriction_expires_at',
  'warningCount',
  'warning_count',
  'moderationStatus',
  'moderation_status',
  'role',
]);

const ONBOARDING_FORBIDDEN_FIELDS = new Set(
  Array.from(PROTECTED_ACCOUNT_FIELDS).filter((k) => k !== 'dateOfBirth' && k !== 'date_of_birth')
);

const UUID_PARAM_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function handleApiError(res: Response, error: unknown) {
  if (error instanceof DomainError) {
    return res.status(error.statusCode).json({
      error: error.message,
      code: error.code,
    });
  }
  if (error instanceof VirtualStudioError) {
    return res.status(error.status).json({
      error: error.message,
      code: error.code,
    });
  }
  const requestId =
    typeof res.locals?.requestId === 'string' ? (res.locals.requestId as string) : null;
  const route =
    typeof res.locals?.requestRoute === 'string' ? (res.locals.requestRoute as string) : null;
  const method =
    typeof res.locals?.requestMethod === 'string' ? (res.locals.requestMethod as string) : null;
  const sanitized = sanitizeErrorForLog(error, { requestId, route, method });
  console.error(JSON.stringify(sanitized));
  return res.status(500).json({
    error: 'An unexpected server error occurred.',
    code: 'INTERNAL_ERROR',
    ...(requestId ? { requestId } : {}),
  });
}

function hasProtectedKeys(
  body: Record<string, unknown>,
  forbiddenSet: ReadonlySet<string> = PROTECTED_ACCOUNT_FIELDS
): string | null {
  for (const key of Object.keys(body)) {
    if (forbiddenSet.has(key)) {
      return key;
    }
  }
  return null;
}

function parseAllowedCorsOrigins(): Set<string> {
  return parseAllowedOriginsSet([
    process.env.CORS_ALLOWED_ORIGINS,
    process.env.WS_ALLOWED_ORIGINS,
    process.env.APP_URL,
  ]);
}

export function mountApiRoutes(app: Express, deps: ApiAppDependencies) {
  const router = express.Router();

  // Attach request tracing ID and defensive headers across all API responses.
  router.use((req, res, next) => {
    const requestId = resolveRequestId(req.headers['x-request-id'], () => crypto.randomUUID());
    res.locals.requestId = requestId;
    res.locals.requestMethod = req.method;
    res.locals.requestRoute = req.originalUrl || req.url;
    res.setHeader('X-Request-Id', requestId);

    const securityHeaders = buildSecurityHeaders({
      isProduction: process.env.NODE_ENV === 'production',
      isSecureRequest: req.secure || req.headers['x-forwarded-proto'] === 'https',
    });
    for (const [header, value] of Object.entries(securityHeaders)) {
      if (!res.getHeader(header)) {
        res.setHeader(header, value);
      }
    }
    return next();
  });

  // Strict origin-allowlist CORS for split-origin and Capacitor native deployments
  // (e.g. Vercel web + Android https://localhost + iOS capacitor://localhost -> Render API).
  // Never emits wildcard `*` on authenticated routes.
  router.use((req, res, next) => {
    const requestOrigin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (requestOrigin) {
      const normalizedOrigin = normalizeAllowedOrigin(requestOrigin);
      const allowedOrigins = parseAllowedCorsOrigins();
      if (normalizedOrigin && allowedOrigins.has(normalizedOrigin)) {
        res.setHeader('Access-Control-Allow-Origin', requestOrigin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Authorization, Content-Type, Idempotency-Key, X-DuetBooth-Platform'
        );
        res.setHeader('Access-Control-Expose-Headers', 'Retry-After, Content-Disposition');
        res.setHeader('Access-Control-Max-Age', '600');
      }
    }

    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    return next();
  });

  const requireAuth = createRequireAuth(deps.verifyToken);
  const inviteRateLimiter = deps.inviteRateLimiter ?? new SlidingWindowRateLimiter(6, 60_000);
  const uploadRateLimiter = deps.uploadRateLimiter ?? new SlidingWindowRateLimiter(30, 15 * 60_000);
  const shareRateLimiter = deps.shareRateLimiter ?? new SlidingWindowRateLimiter(30, 15 * 60_000);
  const signedUrlRateLimiter =
    deps.signedUrlRateLimiter ?? new SlidingWindowRateLimiter(60, 15 * 60_000);
  const deleteRateLimiter = deps.deleteRateLimiter ?? new SlidingWindowRateLimiter(30, 15 * 60_000);
  const reportRateLimiter = deps.reportRateLimiter ?? new SlidingWindowRateLimiter(10, 15 * 60_000);
  const studioPresetRateLimiter =
    deps.studioPresetRateLimiter ?? new SlidingWindowRateLimiter(40, 15 * 60_000);
  const studioSyncRateLimiter =
    deps.studioSyncRateLimiter ?? new SlidingWindowRateLimiter(60, 60_000);
  const connectionRequestRateLimiter =
    deps.connectionRequestRateLimiter ?? new SlidingWindowRateLimiter(20, 15 * 60_000);
  const discoverRateLimiter = deps.discoverRateLimiter ?? new SlidingWindowRateLimiter(120, 60_000);
  const blockRateLimiter = deps.blockRateLimiter ?? new SlidingWindowRateLimiter(30, 15 * 60_000);
  const accountMutationRateLimiter =
    deps.accountMutationRateLimiter ?? new SlidingWindowRateLimiter(30, 15 * 60_000);
  const moderationRateLimiter =
    deps.moderationRateLimiter ?? new SlidingWindowRateLimiter(60, 60_000);
  const adminReadRateLimiter =
    deps.adminReadRateLimiter ?? new SlidingWindowRateLimiter(120, 60_000);
  const adminMutationRateLimiter =
    deps.adminMutationRateLimiter ?? new SlidingWindowRateLimiter(30, 60_000);
  const messageSendRateLimiter =
    deps.messageSendRateLimiter ?? new SlidingWindowRateLimiter(60, 60_000);
  const messageRequestRateLimiter =
    deps.messageRequestRateLimiter ?? new SlidingWindowRateLimiter(15, 15 * 60_000);
  const feedPostRateLimiter =
    deps.feedPostRateLimiter ?? new SlidingWindowRateLimiter(20, 15 * 60_000);
  const feedCommentRateLimiter =
    deps.feedCommentRateLimiter ?? new SlidingWindowRateLimiter(60, 15 * 60_000);
  const feedReactionRateLimiter =
    deps.feedReactionRateLimiter ?? new SlidingWindowRateLimiter(120, 15 * 60_000);
  const passwordResetRateLimiter =
    deps.passwordResetRateLimiter ?? new SlidingWindowRateLimiter(5, 15 * 60_000);
  const mediaStorage = deps.mediaStorage ?? createMediaStorageAdapter();
  const maxUploadBytes = deps.maxUploadBytes ?? resolveMaxUploadBytes();
  const defaultSignedUrlTtlSeconds = deps.signedUrlTtlSeconds ?? resolveSignedUrlTtlSeconds();
  const mediaSigningSecret =
    deps.mediaSigningSecret ??
    process.env.MEDIA_SIGNING_SECRET ??
    crypto.randomBytes(32).toString('hex');

  // --- PHASE 7: MULTIPART PRIVATE PHOTO UPLOAD (Mounted BEFORE express.json 128KB parser) ---
  router.post(
    '/photos',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = uploadRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many photo uploads recently. Please wait a moment and try again.',
            code: 'UPLOAD_RATE_LIMITED',
          });
        }

        const multipart = await readMultipartRequest(req, {
          maxTotalBytes: Math.max(maxUploadBytes * 3, 32 * 1024 * 1024),
          maxParts: 16,
        });

        let parsedMeta: Record<string, unknown> = {};
        if (multipart.fields.metadata) {
          try {
            const raw = JSON.parse(multipart.fields.metadata);
            if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
              return res.status(400).json({
                error: 'Metadata field must be a valid JSON object.',
                code: 'INVALID_METADATA_JSON',
              });
            }
            parsedMeta = raw as Record<string, unknown>;
          } catch {
            return res.status(400).json({
              error: 'Malformed JSON in photo metadata field.',
              code: 'INVALID_METADATA_JSON',
            });
          }
        }

        const primaryFile = multipart.files.find((f) => f.fieldName === 'primary');
        if (!primaryFile) {
          return res.status(400).json({
            error: 'A primary image file is required.',
            code: 'MISSING_PRIMARY_FILE',
          });
        }

        const thumbnailFile = multipart.files.find((f) => f.fieldName === 'thumbnail') ?? null;
        const sourceFiles = multipart.files
          .filter((f) => f.fieldName === 'source' || /^source_\d+$/.test(f.fieldName))
          .map((f) => ({
            buffer: f.buffer,
            declaredMime: f.contentType,
          }));

        const headerIdempotency =
          typeof req.headers['idempotency-key'] === 'string'
            ? req.headers['idempotency-key']
            : undefined;
        const idempotencyKey =
          headerIdempotency ??
          (typeof parsedMeta.idempotencyKey === 'string' ? parsedMeta.idempotencyKey : undefined);

        const result = await savePhotoWithMedia(
          {
            ownerUserId: req.authUser!.userId,
            sessionId: typeof parsedMeta.sessionId === 'string' ? parsedMeta.sessionId : null,
            coParticipantUserId:
              typeof parsedMeta.coParticipantUserId === 'string'
                ? parsedMeta.coParticipantUserId
                : null,
            title: typeof parsedMeta.title === 'string' ? parsedMeta.title : '',
            caption: typeof parsedMeta.caption === 'string' ? parsedMeta.caption : '',
            collectionName:
              typeof parsedMeta.collectionName === 'string' ? parsedMeta.collectionName : 'Unsorted',
            layoutId:
              typeof parsedMeta.layoutId === 'string' ? parsedMeta.layoutId : 'four_photo_grid',
            captureMode: (typeof parsedMeta.captureMode === 'string'
              ? parsedMeta.captureMode
              : 'solo') as PhotoCaptureMode,
            mediaCategory: (typeof parsedMeta.mediaCategory === 'string'
              ? parsedMeta.mediaCategory
              : 'photobooth_composition') as PhotoMediaCategory,
            editRecipe:
              parsedMeta.editRecipe && typeof parsedMeta.editRecipe === 'object'
                ? (parsedMeta.editRecipe as Record<string, unknown>)
                : null,
            idempotencyKey,
            confirmSaveConsent: parsedMeta.confirmSaveConsent === true,
            primaryFile: {
              buffer: primaryFile.buffer,
              declaredMime: primaryFile.contentType,
            },
            thumbnailFile: thumbnailFile
              ? { buffer: thumbnailFile.buffer, declaredMime: thumbnailFile.contentType }
              : null,
            sourceFiles,
            maxUploadBytes,
          },
          mediaStorage
        );

        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(result.deduplicated ? 200 : 201).json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Phase 12: Private custom profile banner upload (MUST be registered before express.json)
  router.post(
    '/me/profile-customization/banner',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = uploadRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many media uploads recently. Please wait a moment.',
            code: 'UPLOAD_RATE_LIMITED',
          });
        }

        const multipart = await readMultipartRequest(req, {
          maxTotalBytes: MAX_BANNER_BYTES + 256 * 1024,
          maxParts: 4,
        });

        const bannerFile =
          multipart.files.find((f) => f.fieldName === 'banner' || f.fieldName === 'file') ??
          multipart.files[0];

        if (!bannerFile) {
          return res.status(400).json({
            error: 'A banner image file is required.',
            code: 'MISSING_BANNER_FILE',
          });
        }

        let cropPayload: Record<string, unknown> = {};
        if (multipart.fields.crop) {
          try {
            cropPayload = JSON.parse(multipart.fields.crop) as Record<string, unknown>;
          } catch {
            return res.status(400).json({
              error: 'Banner crop metadata must be valid JSON.',
              code: 'INVALID_CROP_JSON',
            });
          }
        } else {
          cropPayload = {
            positionX: multipart.fields.positionX,
            positionY: multipart.fields.positionY,
            zoom: multipart.fields.zoom,
          };
        }

        const result = await uploadOwnerProfileBanner(
          req.authUser!.userId,
          { buffer: bannerFile.buffer, declaredMime: bannerFile.contentType },
          cropPayload,
          mediaStorage
        );

        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(201).json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.use(express.json({ limit: '128kb' }));

  // Public minimal liveness check (exposes zero database or secret internals)
  router.get('/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ status: 'ok' });
  });

  // Public non-secret client capability & platform compliance configuration
  router.get('/client-config', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const platformHeader = String(req.headers['x-duetbooth-platform'] ?? '')
      .trim()
      .toLowerCase();
    const iosRandomMatchEnabled =
      String(process.env.RANDOM_MATCH_IOS_ENABLED ?? 'true')
        .trim()
        .toLowerCase() !== 'false';
    const randomMatchEnabled = platformHeader === 'ios' ? iosRandomMatchEnabled : true;
    res.json({
      appName: 'DuetBooth',
      minimumAgeYears: 18,
      features: {
        randomMatchEnabled,
        togetherBoothEnabled: true,
        soloBoothEnabled: true,
      },
      policyLinks: {
        privacyPath: '/privacy',
        deleteAccountPath: '/delete-account',
        childSafetyPath: '/child-safety',
        supportPath: '/support',
      },
    });
  });

  // Public readiness probe verifying PostgreSQL reachability & non-secret subsystem status
  router.get('/ready', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    let databaseReady = false;
    try {
      databaseReady = await pingDatabase();
    } catch {
      databaseReady = false;
    }

    const storageHealth = mediaStorage.healthStatus();
    const configReport = evaluateProductionReadiness(process.env);
    const overallOk = databaseReady;

    return res.status(overallOk ? 200 : 503).json({
      status: overallOk ? 'ready' : 'unavailable',
      checks: {
        database: databaseReady ? 'ok' : 'unavailable',
        storage: storageHealth.configured ? 'configured' : 'unconfigured',
        signaling: deps.signaling ? 'attached' : 'detached',
        config: configReport.status,
      },
    });
  });

  // Public curated interest taxonomy
  router.get('/interests', async (_req, res) => {
    try {
      const items = await listInterestsCatalog();
      res.json({ interests: items });
    } catch (error) {
      handleApiError(res, error);
    }
  });

  // Branded duet-booth password reset endpoint (rate-limited, anti-enumeration)
  router.post('/auth/password-reset', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    if (!isValidEmailAddress(rawEmail)) {
      return res.status(400).json({
        error: 'Enter a valid email address.',
        code: 'INVALID_EMAIL',
      });
    }

    const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').trim();
    const emailHash = crypto
      .createHash('sha256')
      .update(rawEmail.toLowerCase())
      .digest('hex')
      .slice(0, 16);

    const ipRate = passwordResetRateLimiter.checkAndConsume(`ip:${clientIp}`);
    const emailRate = passwordResetRateLimiter.checkAndConsume(`email:${emailHash}`);
    if (!ipRate.allowed || !emailRate.allowed) {
      const retryMs = Math.max(ipRate.retryAfterMs, emailRate.retryAfterMs, 1000);
      res.setHeader('Retry-After', String(Math.ceil(retryMs / 1000)));
      return res.status(429).json({
        error: 'Too many password reset requests. Please wait a few minutes and try again.',
        code: 'PASSWORD_RESET_RATE_LIMITED',
      });
    }

    const emailEnv = deps.emailEnv ?? process.env;
    const senderConfig = resolveEmailSenderConfig(emailEnv);

    if (!senderConfig.configured || !deps.generatePasswordResetLink) {
      return res.status(200).json({
        ok: true,
        delivery: 'fallback_client',
      });
    }

    const appOrigin = resolveSafeAppOrigin({
      requestOrigin: typeof req.headers.origin === 'string' ? req.headers.origin : undefined,
      hostHeader: typeof req.headers.host === 'string' ? req.headers.host : undefined,
      protocol:
        req.headers['x-forwarded-proto'] === 'https' || req.secure ? 'https' : 'http',
      env: emailEnv,
    });

    if (!appOrigin) {
      return res.status(200).json({
        ok: true,
        delivery: 'fallback_client',
      });
    }

    try {
      const firebaseLink = await deps.generatePasswordResetLink(rawEmail, {
        url: `${appOrigin}/login`,
        handleCodeInApp: false,
      });
      const brandedActionUrl = buildBrandedResetActionUrl(firebaseLink, appOrigin);
      const sendFn = deps.sendPasswordResetEmail ?? sendBrandedPasswordResetEmail;
      await sendFn({
        toEmail: rawEmail,
        actionUrl: brandedActionUrl,
        config: senderConfig,
      });
      return res.status(200).json({
        ok: true,
        delivery: 'custom_branded',
      });
    } catch (error) {
      const code =
        typeof (error as { code?: unknown })?.code === 'string'
          ? (error as { code: string }).code
          : '';
      // Never disclose whether an email address is registered
      if (code === 'auth/user-not-found' || code === 'auth/invalid-email') {
        return res.status(200).json({
          ok: true,
          delivery: 'custom_branded',
        });
      }
      console.error(
        JSON.stringify(
          sanitizeErrorForLog(error, {
            route: 'POST /api/auth/password-reset',
            method: 'POST',
          })
        )
      );
      // Fall back safely so users can still reset their password if provider delivery is temporarily degraded
      return res.status(200).json({
        ok: true,
        delivery: 'fallback_client',
      });
    }
  });

  // Sync authenticated Firebase account with Cloud SQL PostgreSQL
  router.post('/auth/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      const bundle = await getAccountBundle(req.authUser!.userId);
      res.json(bundle);
    } catch (error) {
      handleApiError(res, error);
    }
  });

  // Fetch own private account bundle
  router.get('/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const bundle = await getAccountBundle(req.authUser!.userId);
      res.json(bundle);
    } catch (error) {
      handleApiError(res, error);
    }
  });

  // Live username availability & format check
  router.get('/usernames/check', requireAuth, async (req: AuthRequest, res) => {
    try {
      const raw = typeof req.query.username === 'string' ? req.query.username : '';
      const check = validateUsername(raw);
      if (!check.valid) {
        return res.json({
          available: false,
          normalized: check.normalized,
          reason: check.error,
        });
      }
      const available = await isUsernameAvailable(check.normalized, req.authUser!.userId);
      return res.json({
        available,
        normalized: check.normalized,
        reason: available ? undefined : 'This username is already taken.',
      });
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // Complete 18+ Onboarding (server-side age enforcement + transactional persistence)
  router.post('/onboarding', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rate = accountMutationRateLimiter.checkAndConsume(req.authUser!.userId);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
        return res.status(429).json({
          error: 'Too many onboarding attempts recently. Please wait a moment and retry.',
          code: 'RATE_LIMITED',
        });
      }

      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({ error: 'Invalid onboarding payload.', code: 'BAD_REQUEST' });
      }

      const protectedField = hasProtectedKeys(
        body as Record<string, unknown>,
        ONBOARDING_FORBIDDEN_FIELDS
      );
      if (protectedField) {
        await recordSafetyAuditEvent({
          eventType: 'protected_field_mutation_denied',
          actorUserId: req.authUser!.userId,
          targetUserId: req.authUser!.userId,
          outcome: 'denied',
          metadata: { field: protectedField, endpoint: 'POST /api/onboarding' },
        });
        return res.status(403).json({
          error: `Field "${protectedField}" cannot be set directly during onboarding.`,
          code: 'FORBIDDEN_FIELD',
        });
      }

      const authUser = req.authUser!;
      if (authUser.ageVerificationStatus === 'underage_blocked') {
        return res.status(403).json({
          error: 'This account does not meet the eligibility requirement to be activated.',
          code: 'UNDERAGE_BLOCKED',
        });
      }
      if (authUser.onboardingCompleted) {
        return res.status(409).json({
          error: 'Onboarding is already complete.',
          code: 'ALREADY_ONBOARDED',
        });
      }

      const ageCheck = evaluateAgeEligibility(body.dateOfBirth);
      if (!ageCheck.valid) {
        return res.status(400).json({ error: ageCheck.error, code: 'INVALID_DOB' });
      }
      if (!ageCheck.eligible18Plus && ageCheck.normalizedDob) {
        await markUserUnderageBlocked(authUser.userId, ageCheck.normalizedDob);
        await recordSafetyAuditEvent({
          eventType: 'underage_onboarding_blocked',
          actorUserId: authUser.userId,
          targetUserId: authUser.userId,
          outcome: 'denied',
          metadata: { reason: 'under_18_dob' },
        });
        return res.status(403).json({
          error: 'This account does not meet the eligibility requirement for discovery and photobooth features.',
          code: 'UNDERAGE_BLOCKED',
        });
      }

      const usernameCheck = validateUsername(body.username);
      if (!usernameCheck.valid) {
        return res.status(400).json({ error: usernameCheck.error, code: 'INVALID_USERNAME' });
      }

      const displayNameCheck = validateDisplayName(body.displayName);
      if (!displayNameCheck.valid) {
        return res.status(400).json({ error: displayNameCheck.error, code: 'INVALID_DISPLAY_NAME' });
      }

      const bioCheck = validateBio(body.bio);
      if (!bioCheck.valid) {
        return res.status(400).json({ error: bioCheck.error, code: 'INVALID_BIO' });
      }

      const avatarCheck = validateAvatarUrl(body.avatarUrl);
      if (!avatarCheck.valid) {
        return res.status(400).json({ error: avatarCheck.error, code: 'INVALID_AVATAR' });
      }

      const boothModesCheck = validateBoothModes(body.preferredBoothModes);
      if (!boothModesCheck.valid) {
        return res.status(400).json({ error: boothModesCheck.error, code: 'INVALID_BOOTH_MODES' });
      }

      const intent = body.connectionIntent ?? 'creative_hangout';
      if (!VALID_CONNECTION_INTENTS.includes(intent as ConnectionIntent)) {
        return res.status(400).json({ error: 'Invalid connection intent.', code: 'INVALID_INTENT' });
      }

      const rawInterests = body.interestIds;
      if (!Array.isArray(rawInterests)) {
        return res.status(400).json({
          error: `Select between ${MIN_INTERESTS} and ${MAX_INTERESTS} interests.`,
          code: 'INVALID_INTERESTS',
        });
      }
      const dedupedInterests = Array.from(
        new Set(rawInterests.filter((id): id is string => typeof id === 'string' && id.trim().length > 0))
      );
      if (dedupedInterests.length < MIN_INTERESTS || dedupedInterests.length > MAX_INTERESTS) {
        return res.status(400).json({
          error: `Select between ${MIN_INTERESTS} and ${MAX_INTERESTS} interests.`,
          code: 'INVALID_INTERESTS',
        });
      }

      const privacyCheck = body.privacy
        ? validatePrivacyPatch(body.privacy)
        : { valid: true, patch: {} };
      if (!privacyCheck.valid) {
        return res.status(400).json({ error: privacyCheck.error, code: 'INVALID_PRIVACY' });
      }

      const bundle = await completeOnboardingTransaction({
        userId: authUser.userId,
        normalizedDob: ageCheck.normalizedDob!,
        username: usernameCheck.normalized,
        displayName: displayNameCheck.value,
        bio: bioCheck.value,
        avatarUrl: avatarCheck.value,
        preferredBoothModes: boothModesCheck.value,
        connectionIntent: intent as ConnectionIntent,
        interestIds: dedupedInterests,
        privacyPatch: privacyCheck.patch,
      });

      return res.status(201).json(bundle);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // Update authenticated adult user's public profile
  router.patch('/me/profile', requireAuth, requireAdultOnboarded, async (req: AuthRequest, res) => {
    try {
      const rate = accountMutationRateLimiter.checkAndConsume(req.authUser!.userId);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
        return res.status(429).json({
          error: 'Too many profile updates recently. Please wait a moment.',
          code: 'RATE_LIMITED',
        });
      }

      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({ error: 'Invalid profile update payload.', code: 'BAD_REQUEST' });
      }

      const forbiddenKey = hasProtectedKeys(body as Record<string, unknown>);
      if (forbiddenKey) {
        await recordSafetyAuditEvent({
          eventType: 'protected_field_escalation_denied',
          actorUserId: req.authUser!.userId,
          targetUserId: req.authUser!.userId,
          outcome: 'denied',
          metadata: { field: forbiddenKey },
        });
        return res.status(403).json({
          error: `Protected account field "${forbiddenKey}" cannot be modified through profile settings.`,
          code: 'FORBIDDEN_FIELD',
        });
      }

      const patch: {
        username?: string;
        displayName?: string;
        bio?: string;
        avatarUrl?: string | null;
        preferredBoothModes?: ReturnType<typeof validateBoothModes>['value'];
        connectionIntent?: ConnectionIntent;
        availabilityStatus?: AvailabilityStatus;
      } = {};

      if ('username' in body) {
        const check = validateUsername(body.username);
        if (!check.valid) return res.status(400).json({ error: check.error, code: 'INVALID_USERNAME' });
        patch.username = check.normalized;
      }

      if ('displayName' in body) {
        const check = validateDisplayName(body.displayName);
        if (!check.valid) return res.status(400).json({ error: check.error, code: 'INVALID_DISPLAY_NAME' });
        patch.displayName = check.value;
      }

      if ('bio' in body) {
        const check = validateBio(body.bio);
        if (!check.valid) return res.status(400).json({ error: check.error, code: 'INVALID_BIO' });
        patch.bio = check.value;
      }

      if ('avatarUrl' in body) {
        const check = validateAvatarUrl(body.avatarUrl);
        if (!check.valid) return res.status(400).json({ error: check.error, code: 'INVALID_AVATAR' });
        patch.avatarUrl = check.value;
      }

      if ('preferredBoothModes' in body) {
        const check = validateBoothModes(body.preferredBoothModes);
        if (!check.valid) return res.status(400).json({ error: check.error, code: 'INVALID_BOOTH_MODES' });
        patch.preferredBoothModes = check.value;
      }

      if ('connectionIntent' in body) {
        if (!VALID_CONNECTION_INTENTS.includes(body.connectionIntent as ConnectionIntent)) {
          return res.status(400).json({ error: 'Invalid connection intent.', code: 'INVALID_INTENT' });
        }
        patch.connectionIntent = body.connectionIntent as ConnectionIntent;
      }

      if ('availabilityStatus' in body) {
        if (!VALID_AVAILABILITY_STATUSES.includes(body.availabilityStatus as AvailabilityStatus)) {
          return res.status(400).json({ error: 'Invalid availability status.', code: 'INVALID_AVAILABILITY' });
        }
        patch.availabilityStatus = body.availabilityStatus as AvailabilityStatus;
      }

      const bundle = await updateUserProfile(req.authUser!.userId, patch);
      return res.json(bundle);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // Replace authenticated adult user's interests (3-15)
  router.put('/me/interests', requireAuth, requireAdultOnboarded, async (req: AuthRequest, res) => {
    try {
      const rate = accountMutationRateLimiter.checkAndConsume(req.authUser!.userId);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
        return res.status(429).json({
          error: 'Too many interest updates recently. Please wait a moment.',
          code: 'RATE_LIMITED',
        });
      }
      const raw = req.body?.interestIds;
      if (!Array.isArray(raw)) {
        return res.status(400).json({
          error: `Provide between ${MIN_INTERESTS} and ${MAX_INTERESTS} interests.`,
          code: 'INVALID_INTERESTS',
        });
      }
      const deduped = Array.from(
        new Set(raw.filter((id): id is string => typeof id === 'string' && id.trim().length > 0))
      );
      if (deduped.length < MIN_INTERESTS || deduped.length > MAX_INTERESTS) {
        return res.status(400).json({
          error: `Select between ${MIN_INTERESTS} and ${MAX_INTERESTS} interests.`,
          code: 'INVALID_INTERESTS',
        });
      }
      const bundle = await replaceUserInterests(req.authUser!.userId, deduped);
      return res.json(bundle);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // Update privacy & default booth settings
  router.patch('/me/privacy', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rate = accountMutationRateLimiter.checkAndConsume(req.authUser!.userId);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
        return res.status(429).json({
          error: 'Too many privacy updates recently. Please wait a moment.',
          code: 'RATE_LIMITED',
        });
      }
      const check = validatePrivacyPatch(req.body);
      if (!check.valid) {
        return res.status(400).json({ error: check.error, code: 'INVALID_PRIVACY' });
      }
      const bundle = await updateUserPrivacy(req.authUser!.userId, check.patch);
      return res.json(bundle);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // List & unblock blocked accounts
  router.get('/me/blocks', requireAuth, async (req: AuthRequest, res) => {
    try {
      const items = await listBlockedAccounts(req.authUser!.userId);
      res.json({ blocks: items });
    } catch (error) {
      handleApiError(res, error);
    }
  });

  router.delete('/me/blocks/:blockedUserId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rate = blockRateLimiter.checkAndConsume(req.authUser!.userId);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
        return res.status(429).json({
          error: 'Too many block management requests recently. Please wait a moment.',
          code: 'RATE_LIMITED',
        });
      }
      const blockedUserId = (req.params.blockedUserId ?? '').trim();
      if (!blockedUserId || !UUID_PARAM_RE.test(blockedUserId)) {
        return res.status(400).json({ error: 'Valid blocked user ID is required.', code: 'INVALID_USER_ID' });
      }
      const result = await unblockAccount(req.authUser!.userId, blockedUserId);
      await recordSafetyAuditEvent({
        eventType: 'block_removed',
        actorUserId: req.authUser!.userId,
        targetUserId: blockedUserId,
        outcome: 'completed',
      });
      return res.json(result);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // View public-safe detailed profile projection (strictly redacts PII & respects visibility, connections, and blocks)
  router.get(
    '/profiles/:username',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const check = validateUsername(req.params.username);
        if (!check.valid) {
          return res.status(404).json({ error: 'Profile not found.', code: 'PROFILE_NOT_FOUND' });
        }
        const detail = await getDetailedPublicProfile(req.authUser!.userId, check.normalized);
        return res.json(detail);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // --- PHASE 12: PROFILE CUSTOMIZATION 2.0 ---

  router.get(
    '/me/profile-customization',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const workspace = await getOwnerProfileCustomizationWorkspace(req.authUser!.userId);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(workspace);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.put(
    '/me/profile-customization',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = accountMutationRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many profile customization updates. Please slow down.',
            code: 'RATE_LIMITED',
          });
        }
        const body = req.body && typeof req.body === 'object' ? req.body : {};
        // Strictly ignore any client-supplied userId, badges, or stats (always server-authoritative)
        const workspace = await saveOwnerProfileCustomization(
          req.authUser!.userId,
          {
            themeId: body.themeId,
            layoutId: body.layoutId,
            introStyle: body.introStyle,
            introAccent: body.introAccent,
            bannerType: body.bannerType,
            bannerPresetId: body.bannerPresetId,
            bannerCrop: body.bannerCrop,
            showBadges: body.showBadges,
            widgets: body.widgets,
            featuredItems: body.featuredItems,
            decorations: body.decorations,
          },
          mediaStorage
        );
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(workspace);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.delete(
    '/me/profile-customization/banner',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const workspace = await removeOwnerProfileBanner(req.authUser!.userId, mediaStorage);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(workspace);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/me/profile-customization/reset',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const workspace = await resetOwnerProfileCustomization(req.authUser!.userId, mediaStorage);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(workspace);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/profiles/:username/customization',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const check = validateUsername(req.params.username);
        if (!check.valid) {
          return res.status(404).json({ error: 'Profile not found.', code: 'PROFILE_NOT_FOUND' });
        }
        const detail = await getDetailedPublicProfile(req.authUser!.userId, check.normalized);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({ customization: detail.customization });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // --- PHASE 3: SOCIAL DISCOVERY & MUTUAL CONNECTIONS ---

  // Interest-based adult discovery feed with search, filters & deterministic cursor pagination
  router.get(
    '/discover',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = discoverRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many discovery requests recently. Please slow down.',
            code: 'DISCOVER_RATE_LIMITED',
          });
        }
        const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const interestSlug = typeof req.query.interest === 'string' ? req.query.interest : undefined;
      const boothMode = typeof req.query.boothMode === 'string' ? req.query.boothMode : undefined;
      const intent = typeof req.query.intent === 'string' ? req.query.intent : undefined;
      const onlyShared = req.query.onlyShared === 'true' || req.query.onlyShared === '1';
      const rawScope = typeof req.query.scope === 'string' ? req.query.scope.trim() : '';
      const scope =
        rawScope === 'online' || rawScope === 'not_connected' || rawScope === 'connected'
          ? rawScope
          : 'all';
      const rawSort = typeof req.query.sort === 'string' ? req.query.sort.trim() : '';
      const sort =
        rawSort === 'online_first' || rawSort === 'newest' ? rawSort : 'best_match';
      const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
      const rawLimit = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
      const limit =
        rawLimit !== undefined && Number.isFinite(rawLimit) ? Math.floor(rawLimit) : undefined;

      const result = await discoverProfiles(req.authUser!.userId, {
        q,
        category,
        interestSlug,
        boothMode,
        intent,
        onlyShared,
        scope,
        sort,
        onlineUserIds: deps.signaling?.getOnlineUserIds(),
        limit,
        cursor,
      });
      return res.json(result);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // List incoming and outgoing pending connection requests (with automatic stale request expiration)
  router.get('/connection-requests', requireAuth, requireAdultOnboarded, async (req: AuthRequest, res) => {
    try {
      const result = await listConnectionRequests(req.authUser!.userId);
      return res.json(result);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // Send a new connection request (handles duplicate prevention & simultaneous mutual auto-connect)
  router.post(
    '/connection-requests',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = connectionRequestRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many connection requests sent recently. Please wait a moment.',
            code: 'CONNECTION_REQUEST_RATE_LIMITED',
          });
        }
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({ error: 'Invalid request payload.', code: 'BAD_REQUEST' });
        }
        const noteCheck = validateRequestNote(body.note);
        if (!noteCheck.valid) {
          return res.status(400).json({ error: noteCheck.error, code: 'INVALID_NOTE' });
        }

        const targetUsername =
          typeof body.targetUsername === 'string' ? body.targetUsername : undefined;
        const targetUserId = typeof body.targetUserId === 'string' ? body.targetUserId : undefined;

        const result = await sendConnectionRequest(req.authUser!.userId, {
          targetUsername,
          targetUserId,
          note: noteCheck.value,
        });
        return res.status(result.outcome === 'mutual_connected' ? 200 : 201).json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Accept incoming connection request (recipient only)
  router.post(
    '/connection-requests/:requestId/accept',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const result = await respondToConnectionRequest(
          req.authUser!.userId,
          req.params.requestId,
          'accept'
        );
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Decline incoming connection request (recipient only)
  router.post(
    '/connection-requests/:requestId/decline',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const result = await respondToConnectionRequest(
          req.authUser!.userId,
          req.params.requestId,
          'decline'
        );
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Cancel outgoing connection request (sender only)
  router.post(
    '/connection-requests/:requestId/cancel',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const result = await respondToConnectionRequest(
          req.authUser!.userId,
          req.params.requestId,
          'cancel'
        );
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // List established mutual connections with search & filters
  router.get('/connections', requireAuth, requireAdultOnboarded, async (req: AuthRequest, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const favoriteOnly = req.query.favoriteOnly === 'true' || req.query.favoriteOnly === '1';
      const boothMode = typeof req.query.boothMode === 'string' ? req.query.boothMode : undefined;
      const intent = typeof req.query.intent === 'string' ? req.query.intent : undefined;

      const result = await listConnections(req.authUser!.userId, {
        q,
        favoriteOnly,
        boothMode,
        intent,
      });
      return res.json(result);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // Pin or unpin a connection as favorite
  router.patch(
    '/connections/:connectionId/favorite',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        if (typeof req.body?.favorite !== 'boolean') {
          return res.status(400).json({
            error: 'favorite must be a boolean.',
            code: 'BAD_REQUEST',
          });
        }
        const result = await toggleConnectionFavorite(
          req.authUser!.userId,
          req.params.connectionId,
          req.body.favorite
        );
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Remove an established mutual connection (never alters block records)
  router.delete(
    '/connections/:connectionId',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const result = await removeConnection(req.authUser!.userId, req.params.connectionId);
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Block an account (immediately removes established connection, cancels pending requests, revokes shares, and terminates active sessions)
  router.post('/blocks', requireAuth, requireAdultOnboarded, async (req: AuthRequest, res) => {
    try {
      const rate = blockRateLimiter.checkAndConsume(req.authUser!.userId);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
        return res.status(429).json({
          error: 'Too many block requests recently. Please wait a moment.',
          code: 'BLOCK_RATE_LIMITED',
        });
      }
      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({ error: 'Invalid block payload.', code: 'BAD_REQUEST' });
      }
      const reasonCheck = validateBlockReason(body.reason);
      if (!reasonCheck.valid) {
        return res.status(400).json({ error: reasonCheck.error, code: 'INVALID_REASON' });
      }
      const targetUsername =
        typeof body.targetUsername === 'string' ? body.targetUsername : undefined;
      const targetUserId = typeof body.targetUserId === 'string' ? body.targetUserId : undefined;

      const result = await blockUserAccount(req.authUser!.userId, {
        targetUsername,
        targetUserId,
        reason: reasonCheck.value,
      });

      const terminatedSessions = await terminateActiveSessionsBetweenUsers(
        req.authUser!.userId,
        result.blockedUserId,
        req.authUser!.userId,
        'blocked'
      );
      for (const item of terminatedSessions) {
        deps.signaling?.broadcastSessionTerminated(
          item.sessionId,
          item.participantIds,
          'blocked',
          'ended'
        );
      }

      const revokedShareCount = await revokeAllSharesBetweenUsers(
        req.authUser!.userId,
        result.blockedUserId
      );

      const messagingCleanup = await cleanupMessagingOnBlock(
        req.authUser!.userId,
        result.blockedUserId
      );
      await purgeFeedNotificationsBetweenUsers(req.authUser!.userId, result.blockedUserId).catch(
        () => {}
      );
      if (messagingCleanup.conversationId) {
        deps.signaling?.emitConversationUpdated(
          [req.authUser!.userId, result.blockedUserId],
          messagingCleanup.conversationId,
          { isBlocked: true }
        );
      }
      if (messagingCleanup.canceledRequestCount > 0) {
        deps.signaling?.emitMessageRequestUpdated([req.authUser!.userId, result.blockedUserId], {
          event: 'canceled',
        });
      }

      await recordSafetyAuditEvent({
        eventType: 'block_created',
        actorUserId: req.authUser!.userId,
        targetUserId: result.blockedUserId,
        outcome: 'completed',
        metadata: {
          source: 'direct_block',
          terminatedSessionCount: terminatedSessions.length,
          revokedShareCount,
          canceledMessageRequestCount: messagingCleanup.canceledRequestCount,
        },
      });

      return res.status(201).json({
        ...result,
        terminatedSessionIds: terminatedSessions.map((t) => t.sessionId),
        revokedShareCount,
      });
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // View own submitted safety reports (strictly reporter-scoped, zero internal notes or target PII)
  router.get('/reports/mine', requireAuth, requireAdultOnboarded, async (req: AuthRequest, res) => {
    try {
      const items = await listMySubmittedReports(req.authUser!.userId);
      res.setHeader('Cache-Control', 'private, no-store');
      return res.json({ reports: items });
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // Submit a categorized safety/abuse report (with evidence validation, duplicate guard, rate limit, & optional atomic block)
  router.post('/reports', requireAuth, requireAdultOnboarded, async (req: AuthRequest, res) => {
    try {
      const rate = reportRateLimiter.checkAndConsume(req.authUser!.userId);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
        return res.status(429).json({
          error: 'Too many safety reports submitted recently. Please wait before submitting another.',
          code: 'REPORT_RATE_LIMITED',
        });
      }

      const check = validateSafetyReportInput(req.body);
      if (!check.valid || !check.value) {
        return res.status(400).json({
          error: check.error ?? 'Invalid report payload.',
          code: check.code ?? 'INVALID_REPORT',
        });
      }
      const targetUsername =
        typeof req.body?.targetUsername === 'string' ? req.body.targetUsername : undefined;
      const targetUserId =
        typeof req.body?.targetUserId === 'string' ? req.body.targetUserId : undefined;

      const result = await submitSafetyReport(req.authUser!.userId, {
        targetUsername,
        targetUserId,
        ...check.value,
      });

      if (check.value.alsoBlock && result.reportedUserId) {
        const terminated = await terminateActiveSessionsBetweenUsers(
          req.authUser!.userId,
          result.reportedUserId,
          req.authUser!.userId,
          'blocked'
        );
        for (const item of terminated) {
          deps.signaling?.broadcastSessionTerminated(
            item.sessionId,
            item.participantIds,
            'blocked',
            'ended'
          );
        }
        await revokeAllSharesBetweenUsers(req.authUser!.userId, result.reportedUserId);
        const msgCleanup = await cleanupMessagingOnBlock(
          req.authUser!.userId,
          result.reportedUserId
        );
        if (msgCleanup.conversationId) {
          deps.signaling?.emitConversationUpdated(
            [req.authUser!.userId, result.reportedUserId],
            msgCleanup.conversationId,
            { isBlocked: true }
          );
        }
      }

      return res.status(201).json(result);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // --- PHASE 4: REAL-TIME SESSIONS & WEBRTC TRANSPORT ---

  // List active session, pending incoming/outgoing session invitations, and recent history
  router.get('/sessions', requireAuth, requireAdultOnboarded, async (req: AuthRequest, res) => {
    try {
      const data = await listUserSessionsAndInvitations(req.authUser!.userId);
      return res.json(data);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // Create a session & send invitation to an existing mutual connection (rate-limited)
  router.post(
    '/sessions/invitations',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = inviteRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many session invitations sent recently. Please wait a moment and try again.',
            code: 'INVITATION_RATE_LIMITED',
          });
        }

        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({ error: 'Invalid invitation payload.', code: 'BAD_REQUEST' });
        }

        const noteCheck = validateSessionInviteNote(body.note);
        if (!noteCheck.valid) {
          return res.status(400).json({ error: noteCheck.error, code: 'INVALID_NOTE' });
        }

        const targetUsername =
          typeof body.targetUsername === 'string' ? body.targetUsername : undefined;
        const targetUserId = typeof body.targetUserId === 'string' ? body.targetUserId : undefined;

        const created = await createSessionInvitation(req.authUser!.userId, {
          targetUsername,
          targetUserId,
          note: noteCheck.value,
        });

        // Push real-time invitation notification to online recipient
        deps.signaling?.notifyUser(created.recipientUserId, {
          type: 'invitation:received',
          sessionId: created.session.sessionId,
          fromProfile: created.session.me.profile,
          note: created.session.invitationNote,
          expiresAt: created.session.invitationExpiresAt,
        });

        return res.status(201).json({ session: created.session });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Accept incoming session invitation (invitee only)
  router.post(
    '/sessions/:sessionId/accept',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const result = await respondToSessionInvitation(
          req.authUser!.userId,
          req.params.sessionId,
          'accept'
        );
        deps.signaling?.notifyUser(result.otherUserId, {
          type: 'invitation:accepted',
          sessionId: result.session.sessionId,
        });
        await deps.signaling?.broadcastSessionState(result.session.sessionId, [
          result.session.initiatorId,
          result.session.inviteeId,
        ]);
        return res.json({ session: result.session });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Reject incoming session invitation (invitee only)
  router.post(
    '/sessions/:sessionId/reject',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const result = await respondToSessionInvitation(
          req.authUser!.userId,
          req.params.sessionId,
          'reject'
        );
        deps.signaling?.broadcastSessionTerminated(
          result.session.sessionId,
          [result.session.initiatorId, result.session.inviteeId],
          'invitation_declined',
          'ended'
        );
        return res.json({ session: result.session });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Cancel outgoing session invitation (initiator only)
  router.post(
    '/sessions/:sessionId/cancel',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const result = await respondToSessionInvitation(
          req.authUser!.userId,
          req.params.sessionId,
          'cancel'
        );
        deps.signaling?.broadcastSessionTerminated(
          result.session.sessionId,
          [result.session.initiatorId, result.session.inviteeId],
          'invitation_canceled',
          'ended'
        );
        return res.json({ session: result.session });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Fetch authoritative session snapshot (participants only)
  router.get(
    '/sessions/:sessionId',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const session = await getSessionDetailForUser(req.authUser!.userId, req.params.sessionId);
        return res.json({ session });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Join accepted session room (participants only)
  router.post(
    '/sessions/:sessionId/join',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const session = await joinSessionAsParticipant(req.authUser!.userId, req.params.sessionId);
        await deps.signaling?.broadcastSessionState(session.sessionId, [
          session.initiatorId,
          session.inviteeId,
        ]);
        return res.json({ session });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Update explicit media consent & camera/mic/transport-ready status
  router.patch(
    '/sessions/:sessionId/media-consent',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({ error: 'Invalid media consent payload.', code: 'BAD_REQUEST' });
        }

        const patch: {
          mediaConsentGranted?: boolean;
          cameraEnabled?: boolean;
          micEnabled?: boolean;
          readyForTransport?: boolean;
        } = {};

        for (const key of [
          'mediaConsentGranted',
          'cameraEnabled',
          'micEnabled',
          'readyForTransport',
        ] as const) {
          if (key in body) {
            if (typeof body[key] !== 'boolean') {
              return res.status(400).json({ error: `${key} must be a boolean.`, code: 'BAD_REQUEST' });
            }
            patch[key] = body[key];
          }
        }

        const session = await updateParticipantMediaAndConsent(
          req.authUser!.userId,
          req.params.sessionId,
          patch
        );
        await deps.signaling?.broadcastSessionState(session.sessionId, [
          session.initiatorId,
          session.inviteeId,
        ]);
        return res.json({ session });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Authoritative session termination (works even when WebSocket/UI is unresponsive)
  router.post(
    '/sessions/:sessionId/terminate',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const reason =
          typeof req.body?.reason === 'string' && req.body.reason.trim().length > 0
            ? req.body.reason.trim().slice(0, 64)
            : 'participant_left';

        const terminated = await terminateSessionForParticipant(
          req.authUser!.userId,
          req.params.sessionId,
          reason
        );

        deps.signaling?.broadcastSessionTerminated(
          terminated.sessionId,
          terminated.participantIds,
          terminated.endReason,
          'ended'
        );

        await recordSafetyAuditEvent({
          eventType: 'session_terminated',
          actorUserId: req.authUser!.userId,
          sessionId: terminated.sessionId,
          outcome: 'completed',
          metadata: { endReason: terminated.endReason },
        });

        return res.json({
          terminated: true,
          sessionId: terminated.sessionId,
          status: terminated.status,
          endReason: terminated.endReason,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Server-vended WebRTC STUN & short-lived HMAC TURN ICE configuration (active participants only)
  router.get(
    '/sessions/:sessionId/ice-config',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const session = await getSessionDetailForUser(req.authUser!.userId, req.params.sessionId);
        if (isTerminalSessionState(session.status)) {
          return res.status(409).json({
            error: `ICE configuration is unavailable for a ${session.status} session.`,
            code: 'SESSION_TERMINAL',
          });
        }

        const iceConfig = buildIceConfiguration({
          userId: req.authUser!.userId,
          env: deps.iceEnv ?? process.env,
        });

        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(iceConfig);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // --- PHASE 7: PRIVATE PHOTO GALLERY, DUAL-CONSENT SHARING & PRIVATE MEDIA DELIVERY ---

  // Transparent private storage provider & configuration status (exposes zero secrets)
  router.get(
    '/gallery/storage-status',
    requireAuth,
    requireAdultOnboarded,
    (_req: AuthRequest, res) => {
      const health = mediaStorage.healthStatus();
      res.setHeader('Cache-Control', 'private, no-store');
      return res.json({
        ...health,
        maxUploadBytes,
        signedUrlTtlSeconds: defaultSignedUrlTtlSeconds,
      });
    }
  );

  // List authenticated owner's private gallery items with filter, collection, and cursor pagination
  router.get('/photos', requireAuth, requireAdultOnboarded, async (req: AuthRequest, res) => {
    try {
      const rawFilter = typeof req.query.filter === 'string' ? req.query.filter : 'all';
      const filter =
        rawFilter === 'sessions' || rawFilter === 'favorites' || rawFilter === 'edited'
          ? rawFilter
          : 'all';
      const collectionName =
        typeof req.query.collection === 'string' ? req.query.collection : undefined;
      const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
      const rawLimit = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
      const limit =
        rawLimit !== undefined && Number.isFinite(rawLimit) ? Math.floor(rawLimit) : undefined;

      const data = await listOwnedPhotos(req.authUser!.userId, {
        filter,
        collectionName,
        limit,
        cursor,
      });
      res.setHeader('Cache-Control', 'private, no-store');
      return res.json(data);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // Fetch authorized private photo detail (owner or active shared recipient only)
  router.get(
    '/photos/:photoId',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const photo = await getAuthorizedPhotoDetail(req.authUser!.userId, req.params.photoId);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({ photo });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Update owner photo metadata (title, caption, collectionName, isFavorite)
  router.patch(
    '/photos/:photoId',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({ error: 'Invalid photo update payload.', code: 'BAD_REQUEST' });
        }
        const photo = await updateOwnedPhotoMetadata(req.authUser!.userId, req.params.photoId, body);
        return res.json({ photo });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Permanent owner-initiated photo deletion with honest cleanup status
  router.delete(
    '/photos/:photoId',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const rate = deleteRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many delete requests recently. Please wait a moment.',
            code: 'DELETE_RATE_LIMITED',
          });
        }
        const result = await deleteOwnedPhoto(
          req.authUser!.userId,
          req.params.photoId,
          mediaStorage
        );
        return res.status(result.cleanupPending ? 202 : 200).json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Initiate consent-gated photo share with an accepted mutual connection
  router.post(
    '/photos/:photoId/shares',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = shareRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many photo share requests recently. Please wait a moment.',
            code: 'SHARE_RATE_LIMITED',
          });
        }
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({ error: 'Invalid share payload.', code: 'BAD_REQUEST' });
        }
        const share = await createPhotoShareRequest(req.authUser!.userId, req.params.photoId, {
          recipientUserId: typeof body.recipientUserId === 'string' ? body.recipientUserId : undefined,
          recipientUsername:
            typeof body.recipientUsername === 'string' ? body.recipientUsername : undefined,
          note: body.note,
          confirmConsent: body.confirmConsent === true,
          requireRecipientConsent: body.requireRecipientConsent === true,
        });
        return res.status(201).json({ share });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // List Shared With Me, Pending Consent Requests, and Outgoing Shares
  router.get('/photo-shares', requireAuth, requireAdultOnboarded, async (req: AuthRequest, res) => {
    try {
      const data = await listSharedPhotosAndConsents(req.authUser!.userId);
      res.setHeader('Cache-Control', 'private, no-store');
      return res.json(data);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // Second participant explicit approve/decline on a pending dual-consent share
  router.post(
    '/photo-shares/:shareId/respond',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = shareRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many consent responses recently. Please wait a moment.',
            code: 'SHARE_RATE_LIMITED',
          });
        }
        const decision = req.body?.decision;
        if (decision !== 'approved' && decision !== 'declined') {
          return res.status(400).json({
            error: 'decision must be either "approved" or "declined".',
            code: 'INVALID_DECISION',
          });
        }
        const share = await respondToPhotoShareConsent(
          req.authUser!.userId,
          req.params.shareId,
          decision
        );
        return res.json({ share });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Owner or depicted co-participant immediate share revocation
  router.post(
    '/photo-shares/:shareId/revoke',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const rate = shareRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many revoke requests recently. Please wait a moment.',
            code: 'SHARE_RATE_LIMITED',
          });
        }
        const share = await revokePhotoShare(req.authUser!.userId, req.params.shareId);
        await recordSafetyAuditEvent({
          eventType: 'photo_share_revoked',
          actorUserId: req.authUser!.userId,
          targetUserId: share.recipient.userId,
          photoId: share.photoId,
          outcome: 'completed',
          metadata: { shareId: share.shareId },
        });
        return res.json({ share });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Recipient removes shared reference from their Shared With Me view (never deletes owner photo)
  router.delete(
    '/photo-shares/:shareId/reference',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const result = await removeSharedReference(req.authUser!.userId, req.params.shareId);
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Authenticated private media binary delivery (re-verifies live DB authorization on every read)
  router.get(
    '/media/:assetId',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const obj = await readAuthorizedAssetBinary(
          req.authUser!.userId,
          req.params.assetId,
          mediaStorage
        );
        const download = req.query.download === '1' || req.query.download === 'true';
        const safeFilename = obj.filename.replace(/[^a-zA-Z0-9._-]/g, '_');

        res.setHeader('Content-Type', obj.mimeType);
        res.setHeader('Content-Length', String(obj.byteSize));
        res.setHeader('Cache-Control', 'private, no-store');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
        if (obj.etag) {
          res.setHeader('ETag', obj.etag);
        }
        res.setHeader(
          'Content-Disposition',
          download ? `attachment; filename="${safeFilename}"` : `inline; filename="${safeFilename}"`
        );
        return res.status(200).send(obj.buffer);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Short-lived signed URL vending (ONLY after Firebase Auth + Cloud SQL ownership/share authorization; NEVER logged or persisted)
  router.post(
    '/media/:assetId/signed-url',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const rate = signedUrlRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many signed media link requests recently. Please wait a moment.',
            code: 'SIGNED_URL_RATE_LIMITED',
          });
        }

        const authz = await authorizeAssetAccess(req.authUser!.userId, req.params.assetId);
        const download = req.body?.download === true;
        const ttlSeconds = clampSignedUrlTtlSeconds(
          req.body?.ttlSeconds ?? defaultSignedUrlTtlSeconds
        );
        const ext =
          authz.asset.mimeType === 'image/png'
            ? 'png'
            : authz.asset.mimeType === 'image/jpeg'
              ? 'jpg'
              : 'webp';
        const fileSlug = authz.photo
          ? authz.photo.id.slice(0, 8)
          : `banner-${authz.asset.id.slice(0, 8)}`;
        const safeFilename = `duetbooth-${fileSlug}.${ext}`;

        res.setHeader('Cache-Control', 'private, no-store');

        if (typeof mediaStorage.generateShortLivedReadUrl === 'function') {
          const providerSigned = await mediaStorage.generateShortLivedReadUrl(
            authz.asset.storageKey,
            ttlSeconds,
            download ? { downloadFilename: safeFilename } : undefined
          );
          if (providerSigned) {
            return res.json(providerSigned);
          }
        }

        const signedToken = createSignedMediaToken({
          assetId: authz.asset.id,
          viewerUserId: req.authUser!.userId,
          ttlSeconds,
          download,
          secret: mediaSigningSecret,
        });

        return res.json({
          url: `/api/media/${encodeURIComponent(authz.asset.id)}/signed?token=${encodeURIComponent(signedToken.token)}`,
          expiresAt: signedToken.expiresAt,
          ttlSeconds: signedToken.ttlSeconds,
          mode: 'server_signed_proxy',
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Server-signed short-lived media proxy (re-verifies token, active 18+ status, AND live DB ownership/share revocation)
  router.get('/media/:assetId/signed', async (req, res) => {
    try {
      const token = typeof req.query.token === 'string' ? req.query.token : '';
      const verified = verifySignedMediaToken({
        token,
        expectedAssetId: req.params.assetId,
        secret: mediaSigningSecret,
      });
      if (!verified.valid || !verified.viewerUserId) {
        return res.status(401).json({
          error: verified.error ?? 'Invalid or expired signed media link.',
          code: verified.expired ? 'SIGNED_URL_EXPIRED' : 'INVALID_SIGNED_URL',
        });
      }

      // Re-verify viewer account standing (18+, onboarded, and active/unrestricted)
      const [viewerRow] = await db
        .select({
          accountStatus: users.accountStatus,
          restrictionExpiresAt: users.restrictionExpiresAt,
          ageVerified18Plus: users.ageVerified18Plus,
          ageVerificationStatus: users.ageVerificationStatus,
          onboardingCompleted: users.onboardingCompleted,
        })
        .from(users)
        .where(eq(users.id, verified.viewerUserId))
        .limit(1);

      const viewerStanding = viewerRow
        ? evaluateAccountStanding({
            accountStatus: viewerRow.accountStatus,
            restrictionExpiresAt: viewerRow.restrictionExpiresAt ?? null,
            ageVerified18Plus: viewerRow.ageVerified18Plus,
            ageVerificationStatus: viewerRow.ageVerificationStatus,
            onboardingCompleted: viewerRow.onboardingCompleted,
          })
        : null;

      if (
        !viewerRow ||
        !viewerStanding?.canAuthenticate ||
        viewerStanding.effectiveStatus !== 'active' ||
        !viewerRow.ageVerified18Plus ||
        !viewerRow.onboardingCompleted
      ) {
        return res.status(403).json({
          error: 'Account is no longer eligible to access private media.',
          code: 'ACCOUNT_INELIGIBLE',
        });
      }

      const obj = await readAuthorizedAssetBinary(
        verified.viewerUserId,
        req.params.assetId,
        mediaStorage
      );
      const safeFilename = obj.filename.replace(/[^a-zA-Z0-9._-]/g, '_');

      res.setHeader('Content-Type', obj.mimeType);
      res.setHeader('Content-Length', String(obj.byteSize));
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
      if (obj.etag) {
        res.setHeader('ETag', obj.etag);
      }
      res.setHeader(
        'Content-Disposition',
        verified.download
          ? `attachment; filename="${safeFilename}"`
          : `inline; filename="${safeFilename}"`
      );
      return res.status(200).send(obj.buffer);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // Secure confirmed account deletion (terminates active sessions, purges private storage objects, cascades DB data + deletes Firebase Auth identity)
  router.delete('/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const confirmation = typeof req.body?.confirmation === 'string' ? req.body.confirmation.trim() : '';
      const bundle = await getAccountBundle(req.authUser!.userId);
      const expected = bundle.profile ? `DELETE @${bundle.profile.username}` : 'DELETE';

      if (confirmation !== expected) {
        return res.status(400).json({
          error: `Type "${expected}" to confirm permanent account deletion.`,
          code: 'CONFIRMATION_MISMATCH',
        });
      }

      // Notify peers in any active sessions before cascading deletion
      const activeSessions = await getActiveSessionIdsForUser(req.authUser!.userId);
      for (const s of activeSessions) {
        deps.signaling?.broadcastSessionTerminated(
          s.sessionId,
          s.participantIds,
          'account_deleted',
          'ended'
        );
      }

      // Purge owned private storage objects & revoke all photo shares BEFORE cascading DB rows
      const mediaCleanup = await purgeUserMediaForAccountDeletion(
        req.authUser!.userId,
        mediaStorage
      );

      await recordSafetyAuditEvent({
        eventType: 'account_deleted',
        actorUserId: req.authUser!.userId,
        targetUserId: req.authUser!.userId,
        outcome: 'completed',
        metadata: {
          terminatedSessionCount: activeSessions.length,
          deletedMediaCount: mediaCleanup.deletedObjectCount,
          failedMediaCount: mediaCleanup.failedObjectCount,
          revokedShareCount: mediaCleanup.revokedShareCount,
        },
      });

      const deleted = await deleteUserAccountRecord(req.authUser!.userId);
      deps.signaling?.disconnectRestrictedUser(req.authUser!.userId, 'account_deleted');

      const warnings: string[] = [];
      let authIdentityDeleted = true;
      try {
        await deps.deleteAuthIdentity(deleted.authUid);
      } catch (authDeleteErr) {
        authIdentityDeleted = false;
        console.error('Firebase identity cleanup notice:', authDeleteErr);
        warnings.push(
          'Your DuetBooth account data was removed, but the authentication provider identity cleanup did not finish. Please sign out on all devices.'
        );
        await recordSafetyAuditEvent({
          eventType: 'account_delete_partial_failure',
          actorUserId: null,
          targetUserId: null,
          outcome: 'denied',
          metadata: {
            stage: 'auth_identity_delete',
            mediaCleanupFailedCount: mediaCleanup.failedObjectCount,
          },
        });
      }

      const cleanupPending = mediaCleanup.failedObjectCount > 0;
      if (cleanupPending) {
        warnings.push(
          `${mediaCleanup.failedObjectCount} private media object(s) could not be deleted immediately and were queued for automatic cleanup retry.`
        );
      }

      const partialFailure = !authIdentityDeleted || cleanupPending;
      return res.status(partialFailure ? 202 : 200).json({
        deleted: true,
        authIdentityDeleted,
        cleanupPending,
        partialFailure,
        warnings,
        mediaCleanup,
      });
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  // --- PHASE 8: RESTRICTED MODERATION WORKSPACE & AUDIT ENDPOINTS (MODERATOR / ADMIN ONLY) ---

  router.get(
    '/moderation/reports',
    requireAuth,
    requireModeratorOrAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = moderationRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Moderation workspace rate limit exceeded. Please wait a moment.',
            code: 'MODERATION_RATE_LIMITED',
          });
        }
        const status = typeof req.query.status === 'string' ? req.query.status : undefined;
        const category = typeof req.query.category === 'string' ? req.query.category : undefined;
        const targetType =
          typeof req.query.targetType === 'string' ? req.query.targetType : undefined;
        const rawLimit = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
        const limit =
          rawLimit !== undefined && Number.isFinite(rawLimit) ? Math.floor(rawLimit) : undefined;

        const data = await listModerationQueue({ status, category, targetType, limit });
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(data);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/moderation/reports/:reportId',
    requireAuth,
    requireModeratorOrAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = moderationRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Moderation workspace rate limit exceeded. Please wait a moment.',
            code: 'MODERATION_RATE_LIMITED',
          });
        }
        const report = await getModerationReportDetail(req.params.reportId);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({ report });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/moderation/reports/:reportId/actions',
    requireAuth,
    requireModeratorOrAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = moderationRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Moderation action rate limit exceeded. Please wait a moment.',
            code: 'MODERATION_RATE_LIMITED',
          });
        }

        const check = validateModerationActionInput(req.body);
        if (!check.valid || !check.value) {
          return res.status(400).json({
            error: check.error ?? 'Invalid moderation action payload.',
            code: check.code ?? 'INVALID_MODERATION_ACTION',
          });
        }

        const result = await executeModerationAction(
          {
            userId: req.authUser!.userId,
            role: req.authUser!.role,
            accountStatus: req.authUser!.accountStatus,
            ageVerified18Plus: req.authUser!.ageVerified18Plus,
          },
          req.params.reportId,
          check.value
        );

        for (const sess of result.terminatedSessions) {
          deps.signaling?.broadcastSessionTerminated(
            sess.sessionId,
            sess.participantIds,
            `moderation_${check.value.actionType}`,
            'ended'
          );
        }
        if (result.shouldDisconnectUserWs) {
          deps.signaling?.disconnectRestrictedUser(
            result.affectedUserId,
            `moderation_${check.value.actionType}`
          );
        }

        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(200).json({
          actionId: result.actionId,
          report: result.report,
          terminatedSessionCount: result.terminatedSessions.length,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // Strictly scoped private media preview for authorized moderators reviewing a specific reported photo
  router.get(
    '/moderation/reports/:reportId/media/:assetId',
    requireAuth,
    requireModeratorOrAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = moderationRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Moderation workspace rate limit exceeded. Please wait a moment.',
            code: 'MODERATION_RATE_LIMITED',
          });
        }
        const obj = await readReportedMediaForModerator(
          {
            userId: req.authUser!.userId,
            role: req.authUser!.role,
            accountStatus: req.authUser!.accountStatus,
            ageVerified18Plus: req.authUser!.ageVerified18Plus,
          },
          req.params.reportId,
          req.params.assetId,
          mediaStorage
        );
        res.setHeader('Content-Type', obj.mimeType);
        res.setHeader('Content-Length', String(obj.byteSize));
        res.setHeader('Cache-Control', 'private, no-store');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
        return res.status(200).send(obj.buffer);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/moderation/audit-events',
    requireAuth,
    requireModeratorOrAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = moderationRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Moderation workspace rate limit exceeded. Please wait a moment.',
            code: 'MODERATION_RATE_LIMITED',
          });
        }
        const eventType = typeof req.query.eventType === 'string' ? req.query.eventType : undefined;
        const rawLimit = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
        const limit =
          rawLimit !== undefined && Number.isFinite(rawLimit) ? Math.floor(rawLimit) : undefined;

        const events = await listSafetyAuditEvents({ eventType, limit });
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({ events });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // --- PHASE 11: SOCIAL MESSAGING SYSTEM ---

  router.get(
    '/messages/summary',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const summary = await getMessagingUnreadSummary(req.authUser!.userId);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(summary);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/messages/conversations',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const rawFilter = typeof req.query.filter === 'string' ? req.query.filter : 'all';
        const filter =
          rawFilter === 'unread' || rawFilter === 'archived' ? rawFilter : 'all';
        const q = typeof req.query.q === 'string' ? req.query.q : undefined;
        const rawLimit = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
        const limit =
          rawLimit !== undefined && Number.isFinite(rawLimit) ? Math.floor(rawLimit) : undefined;

        const data = await listConversations(req.authUser!.userId, { filter, q, limit });
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(data);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/messages/conversations',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = messageSendRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many messaging actions recently. Please wait a moment.',
            code: 'MESSAGE_RATE_LIMITED',
          });
        }
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({ error: 'Invalid conversation payload.', code: 'BAD_REQUEST' });
        }
        const targetUserId = typeof body.targetUserId === 'string' ? body.targetUserId : undefined;
        const targetUsername =
          typeof body.targetUsername === 'string' ? body.targetUsername : undefined;

        const result = await startOrGetConversation(req.authUser!.userId, {
          targetUserId,
          targetUsername,
        });
        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(result.created ? 201 : 200).json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/messages/conversations/:conversationId',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const conversation = await getConversationDetail(
          req.authUser!.userId,
          req.params.conversationId
        );
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({ conversation });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.patch(
    '/messages/conversations/:conversationId',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({ error: 'Invalid conversation update payload.', code: 'BAD_REQUEST' });
        }
        const result = await updateConversationPreferences(
          req.authUser!.userId,
          req.params.conversationId,
          {
            isPinned: body.isPinned,
            isMuted: body.isMuted,
            isArchived: body.isArchived,
            markedUnread: body.markedUnread,
            theme: body.theme,
          }
        );

        if (result.themeChanged) {
          deps.signaling?.emitConversationUpdated(
            [req.authUser!.userId, result.peerUserId],
            result.conversation.id,
            { theme: result.conversation.theme }
          );
        }
        void deps.signaling?.emitUnreadSummary(req.authUser!.userId);

        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({ conversation: result.conversation });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.delete(
    '/messages/conversations/:conversationId',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const result = await hideConversationForUser(
          req.authUser!.userId,
          req.params.conversationId
        );
        void deps.signaling?.emitUnreadSummary(req.authUser!.userId);
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/messages/conversations/:conversationId/messages',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const rawLimit = typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;
        const limit =
          rawLimit !== undefined && Number.isFinite(rawLimit) ? Math.floor(rawLimit) : undefined;
        const cursor = typeof req.query.cursor === 'string' ? req.query.cursor : undefined;
        const after = typeof req.query.after === 'string' ? req.query.after : undefined;
        const search = typeof req.query.search === 'string' ? req.query.search : undefined;

        const data = await listMessages(req.authUser!.userId, req.params.conversationId, {
          limit,
          cursor,
          after,
          search,
        });
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(data);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/messages/conversations/:conversationId/messages',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = messageSendRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'You are sending messages too quickly. Please wait a moment.',
            code: 'MESSAGE_RATE_LIMITED',
          });
        }
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({ error: 'Invalid message payload.', code: 'BAD_REQUEST' });
        }
        const headerIdem =
          typeof req.headers['idempotency-key'] === 'string'
            ? req.headers['idempotency-key']
            : undefined;

        const created = await sendMessage(req.authUser!.userId, req.params.conversationId, {
          text: body.text,
          photoId: body.photoId,
          replyToMessageId: body.replyToMessageId,
          idempotencyKey: headerIdem ?? body.idempotencyKey,
        });

        deps.signaling?.emitMessageCreated({
          senderUserId: req.authUser!.userId,
          peerUserId: created.peerUserId,
          conversationId: created.conversationId,
          senderMessage: created.message,
          peerMessage: created.peerMessage,
          lastMessagePreview: created.lastMessagePreview,
          peerUnreadCount: created.peerUnreadCount,
          peerIsMuted: created.peerIsMuted,
          deduplicated: created.deduplicated,
        });

        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(created.deduplicated ? 200 : 201).json({
          message: created.message,
          deduplicated: created.deduplicated,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.patch(
    '/messages/conversations/:conversationId/messages/:messageId',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = messageSendRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many message edits recently. Please wait a moment.',
            code: 'MESSAGE_RATE_LIMITED',
          });
        }
        const edited = await editMessage(
          req.authUser!.userId,
          req.params.conversationId,
          req.params.messageId,
          req.body?.text
        );

        deps.signaling?.emitMessageUpdated({
          senderUserId: req.authUser!.userId,
          peerUserId: edited.peerUserId,
          conversationId: edited.conversationId,
          senderMessage: edited.message,
          peerMessage: edited.peerMessage,
        });

        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({ message: edited.message });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.delete(
    '/messages/conversations/:conversationId/messages/:messageId',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rawScope =
          typeof req.query.scope === 'string'
            ? req.query.scope
            : typeof req.body?.scope === 'string'
              ? req.body.scope
              : 'me';
        const scope = rawScope === 'everyone' ? 'everyone' : rawScope === 'me' ? 'me' : null;
        if (!scope) {
          return res.status(400).json({
            error: 'Delete scope must be "me" or "everyone".',
            code: 'INVALID_DELETE_SCOPE',
          });
        }

        const deleted = await deleteMessage(
          req.authUser!.userId,
          req.params.conversationId,
          req.params.messageId,
          scope
        );

        deps.signaling?.emitMessageDeleted({
          actorUserId: req.authUser!.userId,
          peerUserId: deleted.peerUserId,
          conversationId: deleted.conversationId,
          messageId: deleted.messageId,
          scope: deleted.scope,
          deletedForEveryoneAt: deleted.deletedForEveryoneAt,
        });

        return res.json({
          deleted: true,
          messageId: deleted.messageId,
          scope: deleted.scope,
          deletedForEveryoneAt: deleted.deletedForEveryoneAt,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.put(
    '/messages/conversations/:conversationId/messages/:messageId/reaction',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = messageSendRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many reactions sent too quickly. Please wait a moment.',
            code: 'MESSAGE_RATE_LIMITED',
          });
        }
        const updated = await toggleMessageReaction(
          req.authUser!.userId,
          req.params.conversationId,
          req.params.messageId,
          req.body?.emoji ?? null
        );

        deps.signaling?.emitMessageReactionUpdated({
          actorUserId: req.authUser!.userId,
          peerUserId: updated.peerUserId,
          conversationId: updated.conversationId,
          messageId: updated.messageId,
          actorReactions: updated.actorReactions,
          peerReactions: updated.peerReactions,
        });

        return res.json({
          messageId: updated.messageId,
          reactions: updated.actorReactions,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/messages/conversations/:conversationId/read',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const upToMessageId =
          typeof req.body?.upToMessageId === 'string' ? req.body.upToMessageId : undefined;
        const readResult = await markConversationRead(
          req.authUser!.userId,
          req.params.conversationId,
          upToMessageId
        );

        deps.signaling?.emitConversationRead({
          readerUserId: req.authUser!.userId,
          peerUserId: readResult.peerUserId,
          conversationId: readResult.conversationId,
          lastReadMessageId: readResult.lastReadMessageId,
          lastReadAt: readResult.lastReadAt,
          shouldNotifyPeer: readResult.shouldNotifyPeer,
        });

        return res.json({
          conversationId: readResult.conversationId,
          lastReadMessageId: readResult.lastReadMessageId,
          lastReadAt: readResult.lastReadAt,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/messages/requests',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const data = await listMessageRequests(req.authUser!.userId);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(data);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/messages/requests',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = messageRequestRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many message requests sent recently. Please wait before sending another.',
            code: 'MESSAGE_REQUEST_RATE_LIMITED',
          });
        }
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({ error: 'Invalid message request payload.', code: 'BAD_REQUEST' });
        }
        const targetUserId = typeof body.targetUserId === 'string' ? body.targetUserId : undefined;
        const targetUsername =
          typeof body.targetUsername === 'string' ? body.targetUsername : undefined;

        const result = await sendMessageRequest(req.authUser!.userId, {
          targetUserId,
          targetUsername,
          message: body.message,
        });

        if (result.outcome === 'auto_accepted') {
          deps.signaling?.emitMessageRequestUpdated(
            [req.authUser!.userId, result.recipientUserId],
            {
              event: 'accepted',
              conversationId: result.conversationId,
            }
          );
          return res.status(200).json({
            outcome: 'auto_accepted',
            conversationId: result.conversationId,
          });
        }

        deps.signaling?.emitMessageRequestUpdated([result.recipientUserId], {
          event: 'created',
          requestId: result.request.id,
        });

        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(201).json({
          outcome: 'pending',
          request: result.request,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/messages/requests/:requestId/accept',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const result = await respondToMessageRequest(
          req.authUser!.userId,
          req.params.requestId,
          'accept'
        );
        deps.signaling?.emitMessageRequestUpdated([result.senderId, result.recipientId], {
          event: 'accepted',
          requestId: result.requestId,
          conversationId: result.conversationId,
        });
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/messages/requests/:requestId/decline',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const result = await respondToMessageRequest(
          req.authUser!.userId,
          req.params.requestId,
          'decline'
        );
        // Only update recipient's own inbox badges — do not leak recipient decline activity to sender
        void deps.signaling?.emitUnreadSummary(req.authUser!.userId);
        return res.json({
          requestId: result.requestId,
          status: result.status,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/messages/requests/:requestId/cancel',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const result = await respondToMessageRequest(
          req.authUser!.userId,
          req.params.requestId,
          'cancel'
        );
        deps.signaling?.emitMessageRequestUpdated([result.recipientId], {
          event: 'canceled',
          requestId: result.requestId,
        });
        return res.json({
          requestId: result.requestId,
          status: result.status,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // --- PHASE 13: VIRTUAL PHOTO STUDIO PRESETS & SHARED SESSION SYNC ---

  router.get(
    '/studio-presets',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const presets = await listUserStudioPresets(req.authUser!.userId);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({ presets });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/studio-presets',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = studioPresetRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many studio preset updates. Please wait a moment.',
            code: 'STUDIO_PRESET_RATE_LIMITED',
          });
        }
        const preset = await createUserStudioPreset(req.authUser!.userId, req.body);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(201).json({ preset });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.patch(
    '/studio-presets/:presetId',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = studioPresetRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many studio preset updates. Please wait a moment.',
            code: 'STUDIO_PRESET_RATE_LIMITED',
          });
        }
        const preset = await updateUserStudioPreset(
          req.authUser!.userId,
          req.params.presetId,
          req.body
        );
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({ preset });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.delete(
    '/studio-presets/:presetId',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = studioPresetRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many studio preset requests. Please wait a moment.',
            code: 'STUDIO_PRESET_RATE_LIMITED',
          });
        }
        const result = await deleteUserStudioPreset(req.authUser!.userId, req.params.presetId);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/sessions/:sessionId/virtual-studio',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const result = await getSessionVirtualStudioState(
          req.authUser!.userId,
          req.params.sessionId
        );
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({
          sessionId: result.sessionId,
          state: result.state,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.put(
    '/sessions/:sessionId/virtual-studio',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = studioSyncRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Virtual Studio changes are updating too fast. Please wait a moment.',
            code: 'STUDIO_RATE_LIMITED',
          });
        }
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({
            error: 'Virtual Studio update payload must be an object.',
            code: 'BAD_REQUEST',
          });
        }
        const expectedRevision =
          typeof body.expectedRevision === 'number' && Number.isInteger(body.expectedRevision)
            ? body.expectedRevision
            : undefined;

        const updated = await updateSessionVirtualStudioState({
          userId: req.authUser!.userId,
          sessionId: req.params.sessionId,
          config: body.config,
          expectedRevision,
        });

        res.setHeader('Cache-Control', 'private, no-store');
        if (updated.conflict) {
          return res.status(409).json({
            error: 'A newer Virtual Studio update was applied by your partner. Synced to latest.',
            code: 'STUDIO_REVISION_CONFLICT',
            sessionId: updated.sessionId,
            state: updated.state,
            conflict: true,
          });
        }

        deps.signaling?.emitSessionStudioState({
          sessionId: updated.sessionId,
          participantIds: [updated.initiatorId, updated.inviteeId],
          state: updated.state,
        });

        return res.json({
          sessionId: updated.sessionId,
          state: updated.state,
          conflict: false,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // --- PHASE 14: ACTIVITY & SOCIAL FEED ---

  router.get('/feed', requireAuth, requireAdultOnboarded, async (req: AuthRequest, res) => {
    try {
      const result = await listFeedPosts(req.authUser!.userId, {
        filter: req.query.filter,
        cursor: req.query.cursor,
        limit: req.query.limit,
      });
      res.setHeader('Cache-Control', 'private, no-store');
      return res.json(result);
    } catch (error) {
      return handleApiError(res, error);
    }
  });

  router.post(
    '/feed/posts',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = feedPostRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'You are posting too quickly. Please wait a moment and try again.',
            code: 'FEED_POST_RATE_LIMITED',
          });
        }
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({
            error: 'Post payload must be a JSON object.',
            code: 'BAD_REQUEST',
          });
        }

        const created = await createFeedPost(req.authUser!.userId, {
          photoId: body.photoId,
          caption: body.caption,
          audience: body.audience,
        });

        for (const push of created.notificationsToEmit) {
          deps.signaling?.emitFeedNotification(push.recipientUserId, {
            notification: push.notification as unknown as Record<string, unknown>,
            unreadCount: push.unreadCount,
          });
        }

        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(201).json({ post: created.post });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/feed/posts/:postId',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const post = await getFeedPostById(req.authUser!.userId, req.params.postId);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({ post });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.patch(
    '/feed/posts/:postId',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({
            error: 'Post update payload must be a JSON object.',
            code: 'BAD_REQUEST',
          });
        }
        const post = await updateFeedPost(req.authUser!.userId, req.params.postId, {
          ...('caption' in body ? { caption: body.caption } : {}),
          ...('audience' in body ? { audience: body.audience } : {}),
        });
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({ post });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.delete(
    '/feed/posts/:postId',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const result = await deleteFeedPost(
          req.authUser!.userId,
          req.authUser!.role,
          req.params.postId
        );
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/feed/posts/:postId/like',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = feedReactionRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many reactions in a short period. Please slow down.',
            code: 'FEED_REACTION_RATE_LIMITED',
          });
        }
        const result = await setPostLikeState(req.authUser!.userId, req.params.postId, true);
        if (result.notificationToEmit) {
          deps.signaling?.emitFeedNotification(result.notificationToEmit.recipientUserId, {
            notification: result.notificationToEmit.notification as unknown as Record<string, unknown>,
            unreadCount: result.notificationToEmit.unreadCount,
          });
        }
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({
          postId: result.postId,
          likeCount: result.likeCount,
          viewerHasLiked: result.viewerHasLiked,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.delete(
    '/feed/posts/:postId/like',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = feedReactionRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many reactions in a short period. Please slow down.',
            code: 'FEED_REACTION_RATE_LIMITED',
          });
        }
        const result = await setPostLikeState(req.authUser!.userId, req.params.postId, false);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({
          postId: result.postId,
          likeCount: result.likeCount,
          viewerHasLiked: result.viewerHasLiked,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/feed/posts/:postId/comments',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const result = await listPostComments(
          req.authUser!.userId,
          req.authUser!.role,
          req.params.postId,
          {
            cursor: req.query.cursor,
            limit: req.query.limit,
          }
        );
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/feed/posts/:postId/comments',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const rate = feedCommentRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many comments recently. Please wait a moment and try again.',
            code: 'FEED_COMMENT_RATE_LIMITED',
          });
        }
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({
            error: 'Comment payload must be a JSON object.',
            code: 'BAD_REQUEST',
          });
        }
        const created = await createPostComment(
          req.authUser!.userId,
          req.authUser!.role,
          req.params.postId,
          {
            bodyText: body.bodyText,
            parentCommentId: body.parentCommentId,
          }
        );

        for (const push of created.notificationsToEmit) {
          deps.signaling?.emitFeedNotification(push.recipientUserId, {
            notification: push.notification as unknown as Record<string, unknown>,
            unreadCount: push.unreadCount,
          });
        }

        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(201).json({
          comment: created.comment,
          commentCount: created.commentCount,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.patch(
    '/feed/comments/:commentId',
    requireAuth,
    requireAdultOnboarded,
    requireActiveUnrestricted,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body;
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          return res.status(400).json({
            error: 'Comment update payload must be a JSON object.',
            code: 'BAD_REQUEST',
          });
        }
        const comment = await updatePostComment(
          req.authUser!.userId,
          req.authUser!.role,
          req.params.commentId,
          body.bodyText
        );
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json({ comment });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.delete(
    '/feed/comments/:commentId',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const result = await deletePostComment(
          req.authUser!.userId,
          req.authUser!.role,
          req.params.commentId
        );
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/notifications',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const result = await listFeedNotifications(req.authUser!.userId, {
          cursor: req.query.cursor,
          limit: req.query.limit,
        });
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/notifications/summary',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const summary = await getFeedNotificationSummary(req.authUser!.userId);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(summary);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/notifications/read',
    requireAuth,
    requireAdultOnboarded,
    async (req: AuthRequest, res) => {
      try {
        const body = req.body && typeof req.body === 'object' ? req.body : {};
        const result = await markFeedNotificationsRead(
          req.authUser!.userId,
          (body as Record<string, unknown>).notificationIds
        );
        deps.signaling?.emitFeedUnreadUpdated(req.authUser!.userId, result.unreadCount);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(result);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  // --- PHASE 15: ADMIN DASHBOARD & PLATFORM MANAGEMENT (ADMINISTRATOR ONLY) ---

  router.get(
    '/admin/overview',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminReadRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Admin dashboard rate limit exceeded. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }
        const rawDays = typeof req.query.days === 'string' ? Number(req.query.days) : 30;
        const rangeDays: 7 | 30 = rawDays === 7 ? 7 : 30;
        const overview = await getAdminOverview(rangeDays);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(overview);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/admin/users',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminReadRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Admin dashboard rate limit exceeded. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }

        const pagination = parsePaginationParams(
          { page: req.query.page, pageSize: req.query.pageSize },
          { defaultPageSize: 20, maxPageSize: 50 }
        );
        const search = typeof req.query.search === 'string' ? req.query.search.slice(0, 120) : undefined;
        const status = parseStatusFilter(req.query.status);
        const registeredFrom = parseDateQueryParam(req.query.registeredFrom, false);
        const registeredTo = parseDateQueryParam(req.query.registeredTo, true);

        const includeEmail = req.query.includeEmail === 'true';
        const data = await listAdminUsers({
          search,
          status,
          registeredFrom,
          registeredTo,
          includeEmail,
          page: pagination.page,
          pageSize: pagination.pageSize,
        });
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(data);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/admin/users/:userId',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminReadRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Admin dashboard rate limit exceeded. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }

        const detail = await getAdminUserDetail(req.params.userId);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(detail);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/admin/users/:userId/disable',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminMutationRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many administrative actions in a short window. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }

        const check = validateAdminAccountActionInput(req.body);
        if (!check.valid || !check.value) {
          return res.status(400).json({
            error: check.error ?? 'A valid administrative reason is required.',
            code: check.code ?? 'INVALID_PAYLOAD',
          });
        }

        const result = await executeAdminAccountAction({
          actor: {
            userId: req.authUser!.userId,
            role: req.authUser!.role,
            accountStatus: req.authUser!.accountStatus,
            ageVerified18Plus: req.authUser!.ageVerified18Plus,
            onboardingCompleted: req.authUser!.onboardingCompleted,
          },
          targetUserId: req.params.userId,
          action: 'disable_account',
          reason: check.value.reason,
        });

        // Immediately enforce restriction across active tokens, sessions, and WebSockets
        deps.invalidateUserTokenCache?.(result.targetAuthUid);
        for (const sess of result.terminatedSessions) {
          deps.signaling?.broadcastSessionTerminated(
            sess.sessionId,
            sess.participantIds,
            'admin_account_disabled',
            'ended'
          );
        }
        if (result.shouldDisconnectUserWs) {
          deps.signaling?.disconnectRestrictedUser(result.userId, 'admin_account_disabled');
        }

        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(200).json({
          userId: result.userId,
          previousStatus: result.previousStatus,
          accountStatus: result.nextStatus,
          terminatedSessionCount: result.terminatedSessions.length,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/admin/users/:userId/restore',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminMutationRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many administrative actions in a short window. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }

        const check = validateAdminAccountActionInput(req.body);
        if (!check.valid || !check.value) {
          return res.status(400).json({
            error: check.error ?? 'A valid administrative reason is required.',
            code: check.code ?? 'INVALID_PAYLOAD',
          });
        }

        const result = await executeAdminAccountAction({
          actor: {
            userId: req.authUser!.userId,
            role: req.authUser!.role,
            accountStatus: req.authUser!.accountStatus,
            ageVerified18Plus: req.authUser!.ageVerified18Plus,
            onboardingCompleted: req.authUser!.onboardingCompleted,
          },
          targetUserId: req.params.userId,
          action: 'restore_account',
          reason: check.value.reason,
        });

        deps.invalidateUserTokenCache?.(result.targetAuthUid);

        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(200).json({
          userId: result.userId,
          previousStatus: result.previousStatus,
          accountStatus: result.nextStatus,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/admin/users/:userId/reveal-email',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminReadRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Admin dashboard rate limit exceeded. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }

        const revealed = await revealAdminUserEmail({
          actor: {
            userId: req.authUser!.userId,
            role: req.authUser!.role,
            accountStatus: req.authUser!.accountStatus,
            ageVerified18Plus: req.authUser!.ageVerified18Plus,
            onboardingCompleted: req.authUser!.onboardingCompleted,
          },
          targetUserId: req.params.userId,
        });

        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(200).json(revealed);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/admin/users/:userId/password',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminMutationRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many administrative actions in a short window. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }

        const check = validateAdminPasswordChangeInput(req.body);
        if (!check.valid || !check.value) {
          return res.status(400).json({
            error: check.error ?? 'Provide a valid new password and administrative reason.',
            code: check.code ?? 'INVALID_PAYLOAD',
          });
        }

        if (!deps.updateAuthUserPassword) {
          return res.status(503).json({
            error:
              'Server password update service is not configured in this environment. Set FIREBASE_SERVICE_ACCOUNT_JSON on the backend server.',
            code: 'FIREBASE_ADMIN_CREDENTIALS_REQUIRED',
          });
        }

        const actor = {
          userId: req.authUser!.userId,
          role: req.authUser!.role,
          accountStatus: req.authUser!.accountStatus,
          ageVerified18Plus: req.authUser!.ageVerified18Plus,
          onboardingCompleted: req.authUser!.onboardingCompleted,
        };

        const target = await prepareAdminPasswordChange({
          actor,
          targetUserId: req.params.userId,
        });

        try {
          await deps.updateAuthUserPassword(target.targetAuthUid, check.value.newPassword, {
            revokeSessions: check.value.revokeSessions,
          });
        } catch (authError) {
          const errCode =
            typeof (authError as { code?: unknown } | null)?.code === 'string'
              ? String((authError as { code: string }).code)
              : '';
          const errMsg = authError instanceof Error ? authError.message : '';
          if (errCode === 'auth/user-not-found') {
            return res.status(404).json({
              error: 'No Firebase authentication record was found for this account.',
              code: 'AUTH_IDENTITY_NOT_FOUND',
            });
          }
          if (errCode === 'auth/invalid-password' || errCode === 'auth/weak-password') {
            return res.status(400).json({
              error: 'Password does not meet authentication provider security requirements.',
              code: 'WEAK_PASSWORD',
            });
          }
          if (
            errCode === 'app/invalid-credential' ||
            errCode === 'auth/insufficient-permission' ||
            /default credentials|credential|metadata\.google\.internal|ENOTFOUND/i.test(errMsg)
          ) {
            return res.status(503).json({
              error:
                'Firebase Admin write credentials are not configured on the backend server. Add FIREBASE_SERVICE_ACCOUNT_JSON in your Render environment settings to enable admin password changes.',
              code: 'FIREBASE_ADMIN_CREDENTIALS_REQUIRED',
            });
          }
          return res.status(502).json({
            error: 'Unable to update user password with the authentication provider right now.',
            code: 'AUTH_PROVIDER_ERROR',
          });
        }

        deps.invalidateUserTokenCache?.(target.targetAuthUid);
        if (check.value.revokeSessions && target.userId !== actor.userId) {
          deps.signaling?.disconnectRestrictedUser(target.userId, 'admin_password_changed');
        }

        await recordAdminPasswordChanged({
          actor,
          targetUserId: target.userId,
          reason: check.value.reason,
          revokeSessions: check.value.revokeSessions,
        });

        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(200).json({
          userId: target.userId,
          passwordUpdated: true,
          sessionsRevoked: check.value.revokeSessions,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/admin/users/:userId/password-reset-email',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminMutationRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many administrative actions in a short window. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }

        const check = validateAdminPasswordResetEmailInput(req.body);
        if (!check.valid || !check.value) {
          return res.status(400).json({
            error: check.error ?? 'Provide a valid administrative reason.',
            code: check.code ?? 'INVALID_PAYLOAD',
          });
        }

        if (!deps.sendAdminPasswordResetEmail) {
          return res.status(503).json({
            error: 'Password reset email delivery is not configured on this server.',
            code: 'PASSWORD_RESET_UNAVAILABLE',
          });
        }

        const actor = {
          userId: req.authUser!.userId,
          role: req.authUser!.role,
          accountStatus: req.authUser!.accountStatus,
          ageVerified18Plus: req.authUser!.ageVerified18Plus,
          onboardingCompleted: req.authUser!.onboardingCompleted,
        };

        const target = await prepareAdminPasswordChange({
          actor,
          targetUserId: req.params.userId,
        });

        const emailEnv = deps.emailEnv ?? process.env;
        const senderConfig = resolveEmailSenderConfig(emailEnv);
        const appOrigin = resolveSafeAppOrigin({
          requestOrigin: typeof req.headers.origin === 'string' ? req.headers.origin : undefined,
          hostHeader: typeof req.headers.host === 'string' ? req.headers.host : undefined,
          protocol:
            req.headers['x-forwarded-proto'] === 'https' || req.secure ? 'https' : 'http',
          env: emailEnv,
        });
        const continueUrl = appOrigin ? `${appOrigin}/login` : undefined;

        let delivery: 'custom_branded' | 'firebase_default' = 'firebase_default';
        let sentViaBranded = false;

        if (senderConfig.configured && deps.generatePasswordResetLink && appOrigin) {
          try {
            const firebaseLink = await deps.generatePasswordResetLink(target.email, {
              url: `${appOrigin}/login`,
              handleCodeInApp: false,
            });
            const brandedActionUrl = buildBrandedResetActionUrl(firebaseLink, appOrigin);
            const sendFn = deps.sendPasswordResetEmail ?? sendBrandedPasswordResetEmail;
            await sendFn({
              toEmail: target.email,
              actionUrl: brandedActionUrl,
              config: senderConfig,
            });
            delivery = 'custom_branded';
            sentViaBranded = true;
          } catch (brandedErr) {
            const bCode =
              typeof (brandedErr as { code?: unknown } | null)?.code === 'string'
                ? String((brandedErr as { code: string }).code)
                : '';
            if (bCode === 'auth/user-not-found') {
              return res.status(404).json({
                error: 'No Firebase authentication record was found for this account email.',
                code: 'AUTH_IDENTITY_NOT_FOUND',
              });
            }
            // Fall back cleanly to Firebase's built-in reset email when Admin credentials
            // (FIREBASE_SERVICE_ACCOUNT_JSON) or Resend delivery are unavailable.
          }
        }

        if (!sentViaBranded) {
          if (!deps.sendAdminPasswordResetEmail) {
            return res.status(503).json({
              error: 'Password reset email delivery is not configured on this server.',
              code: 'PASSWORD_RESET_UNAVAILABLE',
            });
          }
          try {
            await deps.sendAdminPasswordResetEmail(target.email, continueUrl);
          } catch (authError) {
            const errCode =
              typeof (authError as { code?: unknown } | null)?.code === 'string'
                ? String((authError as { code: string }).code)
                : '';
            if (errCode === 'auth/user-not-found') {
              return res.status(404).json({
                error: 'No Firebase authentication record was found for this account email.',
                code: 'AUTH_IDENTITY_NOT_FOUND',
              });
            }
            if (errCode === 'auth/invalid-email') {
              return res.status(400).json({
                error: 'This account does not have a valid email address for password reset.',
                code: 'INVALID_EMAIL',
              });
            }
            if (errCode === 'auth/too-many-requests') {
              return res.status(429).json({
                error:
                  'Too many reset emails were sent recently for this account. Please wait a few minutes.',
                code: 'RATE_LIMITED',
              });
            }
            return res.status(502).json({
              error:
                'Unable to send the password reset email right now. Please try again shortly.',
              code: 'AUTH_PROVIDER_ERROR',
            });
          }
        }

        await recordAdminPasswordResetEmailSent({
          actor,
          targetUserId: target.userId,
          reason: check.value.reason,
        });

        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(200).json({
          userId: target.userId,
          resetEmailSent: true,
          delivery,
          emailMasked: maskEmailForAdminDisplay(target.email),
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/admin/staff',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminReadRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Admin dashboard rate limit exceeded. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }

        const data = await listAdminStaff();
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(data);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.post(
    '/admin/staff/:userId/role',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminMutationRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Too many administrative actions in a short window. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }

        const check = validateAdminRoleUpdateInput(req.body);
        if (!check.valid || !check.value) {
          return res.status(400).json({
            error: check.error ?? 'Invalid role assignment payload.',
            code: check.code ?? 'INVALID_ROLE',
          });
        }

        const result = await updateAdminUserRole({
          actor: {
            userId: req.authUser!.userId,
            role: req.authUser!.role,
            accountStatus: req.authUser!.accountStatus,
            ageVerified18Plus: req.authUser!.ageVerified18Plus,
            onboardingCompleted: req.authUser!.onboardingCompleted,
          },
          targetUserId: req.params.userId,
          nextRole: check.value.nextRole,
          reason: check.value.reason,
        });

        deps.invalidateUserTokenCache?.(result.targetAuthUid);

        res.setHeader('Cache-Control', 'private, no-store');
        return res.status(200).json({
          userId: result.userId,
          previousRole: result.previousRole,
          role: result.nextRole,
        });
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/admin/moderation/summary',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminReadRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Admin dashboard rate limit exceeded. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }

        const summary = await getAdminModerationSummary();
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(summary);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/admin/analytics',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminReadRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Admin dashboard rate limit exceeded. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }

        const analytics = await getAdminAnalytics(req.query.range);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(analytics);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/admin/health',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminReadRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Admin dashboard rate limit exceeded. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }

        const dbStart = performance.now();
        let databaseReachable = false;
        try {
          databaseReachable = await pingDatabase();
        } catch {
          databaseReachable = false;
        }
        const databaseLatencyMs = databaseReachable ? performance.now() - dbStart : null;

        const storageHealth = mediaStorage.healthStatus();
        let storageBucketVerified: boolean | null = null;
        if (storageHealth.configured && typeof mediaStorage.verifyBucketPrivacy === 'function') {
          try {
            const privacyCheck = await mediaStorage.verifyBucketPrivacy();
            storageBucketVerified = Boolean(privacyCheck.bucketExists && privacyCheck.isPrivate);
          } catch {
            storageBucketVerified = false;
          }
        }

        const configReport = evaluateProductionReadiness(process.env);
        const firebaseProjectConfigured = deps.isFirebaseConfigured
          ? deps.isFirebaseConfigured()
          : Boolean(process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || true);

        const report = buildAdminSystemHealthReport({
          databaseReachable,
          databaseLatencyMs,
          signalingAttached: Boolean(deps.signaling),
          signalingStats: deps.signaling ? deps.signaling.getStats() : null,
          firebaseProjectConfigured,
          storageProvider: storageHealth.provider,
          storageConfigured: storageHealth.configured,
          storageBucketVerified,
          readinessStatus: configReport.status,
        });

        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(report);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.get(
    '/admin/audit-logs',
    requireAuth,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const rate = adminReadRateLimiter.checkAndConsume(req.authUser!.userId);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(Math.ceil(rate.retryAfterMs / 1000)));
          return res.status(429).json({
            error: 'Admin dashboard rate limit exceeded. Please wait a moment.',
            code: 'ADMIN_RATE_LIMITED',
          });
        }

        const pagination = parsePaginationParams(
          { page: req.query.page, pageSize: req.query.pageSize },
          { defaultPageSize: 25, maxPageSize: 50 }
        );
        const eventType =
          typeof req.query.eventType === 'string' ? req.query.eventType.trim() : undefined;
        const rawOutcome = typeof req.query.outcome === 'string' ? req.query.outcome.trim() : 'all';
        const outcome: AdminAuditOutcomeFilter = VALID_ADMIN_AUDIT_OUTCOMES.includes(
          rawOutcome as AdminAuditOutcomeFilter
        )
          ? (rawOutcome as AdminAuditOutcomeFilter)
          : 'all';
        const actorQuery =
          typeof req.query.actor === 'string' ? req.query.actor.slice(0, 120) : undefined;
        const fromDate = parseDateQueryParam(req.query.fromDate, false);
        const toDate = parseDateQueryParam(req.query.toDate, true);

        const logs = await listAdminAuditLogs({
          eventType,
          outcome,
          actorQuery,
          fromDate,
          toDate,
          page: pagination.page,
          pageSize: pagination.pageSize,
        });

        res.setHeader('Cache-Control', 'private, no-store');
        return res.json(logs);
      } catch (error) {
        return handleApiError(res, error);
      }
    }
  );

  router.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.', code: 'NOT_FOUND' });
  });

  app.use('/api', router);
}
