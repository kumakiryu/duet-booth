export type ReadinessLevel = 'ready' | 'advisory' | 'degraded';

export interface ReadinessCheck {
  status: ReadinessLevel;
  summary: string;
}

export interface ProductionReadinessReport {
  status: 'ready' | 'degraded';
  environment: 'production' | 'development';
  checks: {
    database: ReadinessCheck;
    storage: ReadinessCheck;
    origins: ReadinessCheck;
    turnRelay: ReadinessCheck;
    adminBootstrap: ReadinessCheck;
  };
  warnings: string[];
}

export interface SecurityHeaderOptions {
  isProduction?: boolean;
  isSecureRequest?: boolean;
}

export interface StructuredErrorLog {
  timestamp: string;
  level: 'error';
  requestId: string | null;
  method: string | null;
  route: string | null;
  errorName: string;
  errorCode: string | null;
  message: string;
}

const REQUEST_ID_RE = /^[A-Za-z0-9._-]{4,64}$/;

function parseValidOrigins(raw: string | undefined): { valid: string[]; invalidCount: number; hasWildcard: boolean } {
  if (!raw || !raw.trim()) {
    return { valid: [], invalidCount: 0, hasWildcard: false };
  }
  const valid: string[] = [];
  let invalidCount = 0;
  let hasWildcard = false;

  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed === '*') {
      hasWildcard = true;
      invalidCount += 1;
      continue;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        valid.push(parsed.origin.toLowerCase());
      } else {
        invalidCount += 1;
      }
    } catch {
      invalidCount += 1;
    }
  }
  return { valid, invalidCount, hasWildcard };
}

/**
 * Evaluates runtime configuration readiness without ever returning or echoing
 * raw secret values, hostnames, emails, or credentials.
 */
export function evaluateProductionReadiness(
  env: Record<string, string | undefined>
): ProductionReadinessReport {
  const isProd = (env.NODE_ENV ?? '').trim().toLowerCase() === 'production';
  const warnings: string[] = [];

  // 1. Database configuration check
  const hasDbHost = Boolean(env.SQL_HOST?.trim());
  const hasDbUser = Boolean(env.SQL_USER?.trim());
  const hasDbName = Boolean(env.SQL_DB_NAME?.trim());
  const database: ReadinessCheck =
    hasDbHost && hasDbUser && hasDbName
      ? { status: 'ready', summary: 'PostgreSQL connection variables are configured.' }
      : {
          status: 'degraded',
          summary: 'PostgreSQL connection variables (SQL_HOST, SQL_USER, SQL_DB_NAME) are incomplete.',
        };
  if (database.status === 'degraded') {
    warnings.push('Database environment variables are incomplete.');
  }

  // 2. Private Object Storage configuration check
  const provider = (env.MEDIA_STORAGE_PROVIDER ?? '').trim().toLowerCase();
  let storage: ReadinessCheck;
  if (provider === 'supabase') {
    const hasUrl = Boolean(env.SUPABASE_URL?.trim());
    const hasKey = Boolean(env.SUPABASE_SERVICE_ROLE_KEY?.trim());
    const hasBucket = Boolean(env.SUPABASE_STORAGE_BUCKET?.trim());
    if (hasUrl && hasKey && hasBucket) {
      storage = {
        status: 'ready',
        summary: 'Private Supabase Storage provider is configured.',
      };
    } else {
      storage = {
        status: 'degraded',
        summary: 'Supabase Storage provider is selected, but required server credentials are missing.',
      };
      warnings.push('Configure SUPABASE_URL, SUPABASE_STORAGE_BUCKET, and SUPABASE_SERVICE_ROLE_KEY.');
    }
  } else if (provider === 'gcs') {
    const hasBucket = Boolean(env.GCS_STORAGE_BUCKET?.trim());
    storage = hasBucket
      ? { status: 'ready', summary: 'Private GCS Storage provider is configured.' }
      : { status: 'degraded', summary: 'GCS Storage provider is missing GCS_STORAGE_BUCKET.' };
    if (!hasBucket) {
      warnings.push('Configure GCS_STORAGE_BUCKET for GCS media storage.');
    }
  } else if (provider === 'local_private') {
    storage = isProd
      ? {
          status: 'degraded',
          summary: 'Local disk storage is not suitable for production deployments.',
        }
      : {
          status: 'advisory',
          summary: 'Using local development disk storage.',
        };
    if (isProd) {
      warnings.push('Switch MEDIA_STORAGE_PROVIDER from local_private to supabase or gcs in production.');
    }
  } else {
    storage = {
      status: isProd ? 'degraded' : 'advisory',
      summary: 'No private object storage provider is configured; uploads fail closed.',
    };
    if (isProd) {
      warnings.push('Configure MEDIA_STORAGE_PROVIDER=supabase (or gcs) for gallery uploads.');
    }
  }

  // 3. CORS & WebSocket Origins check
  const corsOrigins = parseValidOrigins(env.CORS_ALLOWED_ORIGINS);
  const wsOrigins = parseValidOrigins(env.WS_ALLOWED_ORIGINS);
  let origins: ReadinessCheck;
  if (corsOrigins.hasWildcard || wsOrigins.hasWildcard) {
    origins = {
      status: 'degraded',
      summary: 'Wildcard (*) origin is not permitted in CORS_ALLOWED_ORIGINS or WS_ALLOWED_ORIGINS.',
    };
    warnings.push('Replace wildcard origins with explicit https:// origins.');
  } else if (corsOrigins.valid.length > 0 && wsOrigins.valid.length > 0) {
    origins = {
      status: 'ready',
      summary: `Explicit CORS (${corsOrigins.valid.length}) and WebSocket (${wsOrigins.valid.length}) origins configured.`,
    };
  } else if (isProd) {
    origins = {
      status: 'advisory',
      summary: 'Same-origin mode active; set CORS_ALLOWED_ORIGINS and WS_ALLOWED_ORIGINS for split-origin deployments.',
    };
  } else {
    origins = {
      status: 'ready',
      summary: 'Development same-origin mode active.',
    };
  }

  // 4. WebRTC TURN Relay check
  const rawTurnUrls = (env.TURN_URLS ?? '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);
  const validTurnUrls = rawTurnUrls.filter((u) => /^turns?:\/\//i.test(u) || /^turns?:/i.test(u));
  const turnSecret = (env.TURN_SHARED_SECRET ?? '').trim();
  const hasTurnUrls = rawTurnUrls.length > 0;
  const hasTurnSecret = turnSecret.length > 0;

  let turnRelay: ReadinessCheck;
  if (!hasTurnUrls && !hasTurnSecret) {
    turnRelay = {
      status: 'advisory',
      summary: 'STUN-only WebRTC mode; configure TURN_URLS and TURN_SHARED_SECRET for strict NAT traversal.',
    };
  } else if (validTurnUrls.length > 0 && turnSecret.length >= 16) {
    turnRelay = {
      status: 'ready',
      summary: `TURN relay configured (${validTurnUrls.length} endpoint${validTurnUrls.length === 1 ? '' : 's'}).`,
    };
  } else {
    turnRelay = {
      status: 'degraded',
      summary: 'TURN configuration is partial or weak (requires valid turn:/turns: URLs and >= 16-char secret).',
    };
    warnings.push('Verify TURN_URLS and TURN_SHARED_SECRET (>= 16 characters).');
  }

  // 5. Moderation Admin Bootstrap check
  const adminEmailsCount = (env.ADMIN_BOOTSTRAP_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim())
    .filter((e) => e.includes('@')).length;
  const adminBootstrap: ReadinessCheck =
    adminEmailsCount > 0
      ? {
          status: 'ready',
          summary: `Moderation admin bootstrap configured (${adminEmailsCount} verified account${adminEmailsCount === 1 ? '' : 's'}).`,
        }
      : {
          status: 'advisory',
          summary: 'ADMIN_BOOTSTRAP_EMAILS is unset; moderation roles must be assigned in PostgreSQL.',
        };

  const anyDegraded = [database, storage, origins, turnRelay, adminBootstrap].some(
    (check) => check.status === 'degraded'
  );

  return {
    status: anyDegraded ? 'degraded' : 'ready',
    environment: isProd ? 'production' : 'development',
    checks: {
      database,
      storage,
      origins,
      turnRelay,
      adminBootstrap,
    },
    warnings,
  };
}

/**
 * Returns defensive HTTP security headers compatible with Google Sign-In popups
 * (Cross-Origin-Opener-Policy: same-origin-allow-popups) and iframe previews.
 */
export function buildSecurityHeaders(options: SecurityHeaderOptions = {}): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-DNS-Prefetch-Control': 'off',
    'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  };

  if (options.isProduction && options.isSecureRequest) {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  }

  return headers;
}

/**
 * Sanitizes incoming X-Request-Id or creates a fresh fallback ID.
 */
export function resolveRequestId(
  headerValue: string | string[] | undefined,
  generateFallback: () => string
): string {
  const candidate = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  const trimmed = typeof candidate === 'string' ? candidate.trim() : '';
  if (trimmed && REQUEST_ID_RE.test(trimmed)) {
    return trimmed;
  }
  return generateFallback();
}

/**
 * Redacts credentials, tokens, signed URL queries, and DB connection strings
 * from error messages before emitting structured server logs.
 */
export function redactSensitiveText(input: string): string {
  return input
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[REDACTED_JWT]')
    .replace(/\b(AIza[0-9A-Za-z_-]{20,}|sk-[0-9A-Za-z_-]{16,}|sb_secret_[0-9A-Za-z_-]{10,}|sbp_[0-9A-Za-z_-]{10,})\b/g, '[REDACTED_KEY]')
    .replace(/((?:postgres(?:ql)?|https?):\/\/[^:\s/@]+:)([^@\s/]+)(@)/gi, '$1[REDACTED]$3')
    .replace(/([?&](?:token|signature|sig|key|secret|password|auth)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/((?:password|secret|service_role_key|api_key)\s*[:=]\s*)[^\s,;]+/gi, '$1[REDACTED]');
}

export function sanitizeErrorForLog(
  error: unknown,
  context: { requestId?: string | null; route?: string | null; method?: string | null } = {}
): StructuredErrorLog {
  const errObj = error instanceof Error ? error : null;
  const rawMessage = errObj ? errObj.message : typeof error === 'string' ? error : 'Unknown server error';
  const rawCode =
    error && typeof error === 'object' && 'code' in error && typeof (error as { code?: unknown }).code === 'string'
      ? (error as { code: string }).code
      : null;

  return {
    timestamp: new Date().toISOString(),
    level: 'error',
    requestId: context.requestId ?? null,
    method: context.method ?? null,
    route: context.route ? redactSensitiveText(context.route) : null,
    errorName: errObj?.name || 'Error',
    errorCode: rawCode,
    message: redactSensitiveText(rawMessage).slice(0, 500),
  };
}
