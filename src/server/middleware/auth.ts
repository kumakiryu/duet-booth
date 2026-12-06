import type { Request, Response, NextFunction } from 'express';
import { upsertUserFromAuth } from '../../db/repository.ts';
import { evaluateAccountStanding, isStaffRole } from '../../lib/safety.ts';
import { recordSafetyAuditEvent } from '../../db/safety-repository.ts';

export interface VerifiedTokenClaims {
  uid: string;
  email?: string;
  emailVerified?: boolean;
}

export type TokenVerifier = (idToken: string) => Promise<VerifiedTokenClaims>;

export interface AuthenticatedUserContext {
  userId: string;
  authUid: string;
  email: string;
  ageVerified18Plus: boolean;
  ageVerificationStatus: string;
  onboardingCompleted: boolean;
  accountStatus: string;
  restrictionReason: string | null;
  restrictionExpiresAt: string | null;
  warningCount: number;
  role: string;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUserContext;
}

export function createRequireAuth(verifyToken: TokenVerifier) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Authentication required. Missing bearer token.',
        code: 'UNAUTHORIZED',
      });
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return res.status(401).json({
        error: 'Authentication required. Empty bearer token.',
        code: 'UNAUTHORIZED',
      });
    }

    let claims: VerifiedTokenClaims;
    try {
      claims = await verifyToken(token);
    } catch {
      return res.status(401).json({
        error: 'Invalid or expired authentication token.',
        code: 'INVALID_TOKEN',
      });
    }

    if (!claims.uid || !claims.email) {
      return res.status(401).json({
        error: 'Authenticated account must include a verified identity and email.',
        code: 'INCOMPLETE_CLAIMS',
      });
    }

    try {
      const dbUser = await upsertUserFromAuth(claims.uid, claims.email, {
        emailVerified: claims.emailVerified === true,
      });

      const standing = evaluateAccountStanding({
        accountStatus: dbUser.accountStatus,
        restrictionExpiresAt: dbUser.restrictionExpiresAt ?? null,
        ageVerified18Plus: dbUser.ageVerified18Plus,
        ageVerificationStatus: dbUser.ageVerificationStatus,
        onboardingCompleted: dbUser.onboardingCompleted,
      });

      if (!standing.canAuthenticate) {
        return res.status(403).json({
          error: standing.blockReason ?? 'This account is not eligible to access DuetBooth.',
          code: standing.blockCode ?? 'ACCOUNT_RESTRICTED',
        });
      }

      req.authUser = {
        userId: dbUser.id,
        authUid: dbUser.authUid,
        email: dbUser.email,
        ageVerified18Plus: dbUser.ageVerified18Plus,
        ageVerificationStatus: dbUser.ageVerificationStatus,
        onboardingCompleted: dbUser.onboardingCompleted,
        accountStatus: standing.effectiveStatus,
        restrictionReason: dbUser.restrictionReason ?? null,
        restrictionExpiresAt: dbUser.restrictionExpiresAt
          ? dbUser.restrictionExpiresAt.toISOString()
          : null,
        warningCount: dbUser.warningCount ?? 0,
        role: dbUser.role,
      };
      return next();
    } catch {
      return res.status(503).json({
        error: 'Unable to verify account session right now. Please retry.',
        code: 'AUTH_SYNC_FAILED',
      });
    }
  };
}

/**
 * Enforces backend 18+ eligibility and completed onboarding on adult-only endpoints.
 * Preserves strict adult-only enforcement across all social, session, and media routes.
 */
export function requireAdultOnboarded(req: AuthRequest, res: Response, next: NextFunction) {
  const user = req.authUser;
  if (!user) {
    return res.status(401).json({ error: 'Authentication required.', code: 'UNAUTHORIZED' });
  }
  if (user.ageVerificationStatus === 'underage_blocked') {
    return res.status(403).json({
      error: 'This account does not meet the eligibility requirement for this feature.',
      code: 'UNDERAGE_BLOCKED',
    });
  }
  if (!user.ageVerified18Plus || !user.onboardingCompleted) {
    return res.status(403).json({
      error: 'Complete your profile setup to access this feature.',
      code: 'ONBOARDING_REQUIRED',
    });
  }
  return next();
}

/**
 * Enforces that an adult onboarded account is in active (unrestricted) standing before
 * performing social discovery, connection requests, live sessions, media uploads, or sharing.
 */
export function requireActiveUnrestricted(req: AuthRequest, res: Response, next: NextFunction) {
  const user = req.authUser;
  if (!user) {
    return res.status(401).json({ error: 'Authentication required.', code: 'UNAUTHORIZED' });
  }
  if (user.accountStatus !== 'active') {
    return res.status(403).json({
      error:
        user.restrictionReason
          ? `Your account is currently restricted: ${user.restrictionReason}`
          : 'Your account is currently restricted from social interactions, sessions, uploads, and sharing.',
      code: 'ACCOUNT_RESTRICTED',
      restrictionExpiresAt: user.restrictionExpiresAt,
    });
  }
  return next();
}

/**
 * Strictly enforces server-side RBAC for moderation workspace endpoints.
 * Reads role exclusively from the PostgreSQL users table (never trusts client headers/body).
 */
export function requireModeratorOrAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  const user = req.authUser;
  if (!user) {
    return res.status(401).json({ error: 'Authentication required.', code: 'UNAUTHORIZED' });
  }

  const authorized =
    isStaffRole(user.role) &&
    user.accountStatus === 'active' &&
    user.ageVerified18Plus &&
    user.onboardingCompleted;

  if (!authorized) {
    void recordSafetyAuditEvent({
      eventType: 'moderation_access_denied',
      actorUserId: user.userId,
      outcome: 'denied',
      metadata: {
        role: user.role,
        accountStatus: user.accountStatus,
        path: req.path,
      },
    });
    return res.status(403).json({
      error: 'Restricted area. Authorized moderator or administrator role is required.',
      code: 'MODERATION_FORBIDDEN',
    });
  }

  return next();
}

/**
 * Strictly enforces server-side RBAC for Admin Dashboard endpoints (/api/admin/*).
 * Only active, 18+ verified, onboarded users with role === 'admin' in PostgreSQL are permitted.
 * Moderators and ordinary members are explicitly denied and audited.
 */
export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  const user = req.authUser;
  if (!user) {
    return res.status(401).json({ error: 'Authentication required.', code: 'UNAUTHORIZED' });
  }

  const authorized =
    user.role === 'admin' &&
    user.accountStatus === 'active' &&
    user.ageVerified18Plus &&
    user.ageVerificationStatus !== 'underage_blocked' &&
    user.onboardingCompleted;

  if (!authorized) {
    void recordSafetyAuditEvent({
      eventType: 'admin_access_denied',
      actorUserId: user.userId,
      outcome: 'denied',
      metadata: {
        role: user.role,
        accountStatus: user.accountStatus,
        path: req.path,
      },
    });
    return res.status(403).json({
      error: 'Restricted area. Authorized administrator role is required.',
      code: 'ADMIN_FORBIDDEN',
    });
  }

  return next();
}
