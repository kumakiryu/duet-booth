import compression from 'compression';
import dotenv from 'dotenv';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeDatabasePool, pingDatabase } from './src/db/index.ts';
import { adminAuth, sendFirebasePasswordResetEmail } from './src/lib/firebase-admin.ts';
import {
  buildSecurityHeaders,
  evaluateProductionReadiness,
  sanitizeErrorForLog,
} from './src/lib/production-readiness.ts';
import { mountApiRoutes } from './src/server/app.ts';
import { resolveEmailSenderConfig } from './src/server/auth-email.ts';
import {
  createMediaStorageAdapter,
  validateStorageStartupConfig,
} from './src/server/storage/index.ts';
import { SignalingGateway } from './src/server/ws-signaling.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

process.on('unhandledRejection', (reason) => {
  const sanitized = sanitizeErrorForLog(reason, { route: 'process:unhandledRejection' });
  console.error(JSON.stringify(sanitized));
});

process.on('uncaughtException', (error) => {
  const sanitized = sanitizeErrorForLog(error, { route: 'process:uncaughtException' });
  console.error(JSON.stringify(sanitized));
  process.exitCode = 1;
});

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(compression({ threshold: 1024 }));

  // Defensive security headers for both API and built SPA responses
  // (compatible with Google Sign-In popups and iframe previews)
  app.use((req, res, next) => {
    const headers = buildSecurityHeaders({
      isProduction: IS_PRODUCTION,
      isSecureRequest: req.secure || req.headers['x-forwarded-proto'] === 'https',
    });
    for (const [header, value] of Object.entries(headers)) {
      res.setHeader(header, value);
    }
    next();
  });

  const tokenVerifyCache = new Map<
    string,
    { claims: { uid: string; email?: string; emailVerified: boolean }; validUntilMs: number }
  >();
  const TOKEN_CACHE_TTL_MS = 60_000;
  const TOKEN_CACHE_MAX = 500;

  const verifyToken = async (token: string) => {
    const nowMs = Date.now();
    const cached = tokenVerifyCache.get(token);
    if (cached && cached.validUntilMs > nowMs) {
      return cached.claims;
    }
    if (cached) {
      tokenVerifyCache.delete(token);
    }

    const decoded = await adminAuth.verifyIdToken(token);
    const claims = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified === true,
    };

    const jwtExpMs = typeof decoded.exp === 'number' ? decoded.exp * 1000 : nowMs + TOKEN_CACHE_TTL_MS;
    const validUntilMs = Math.min(jwtExpMs - 2_000, nowMs + TOKEN_CACHE_TTL_MS);
    if (validUntilMs > nowMs) {
      if (tokenVerifyCache.size >= TOKEN_CACHE_MAX) {
        const oldestKey = tokenVerifyCache.keys().next().value;
        if (oldestKey) tokenVerifyCache.delete(oldestKey);
      }
      tokenVerifyCache.set(token, { claims, validUntilMs });
    }
    return claims;
  };

  if (IS_PRODUCTION) {
    const readiness = evaluateProductionReadiness(process.env);
    console.log(
      `[DuetBooth Readiness] status=${readiness.status} db=${readiness.checks.database.status} storage=${readiness.checks.storage.status} origins=${readiness.checks.origins.status} turn=${readiness.checks.turnRelay.status}`
    );
    for (const warning of readiness.warnings) {
      console.warn(`[DuetBooth Readiness Advisory] ${warning}`);
    }
  }

  const storageConfig = validateStorageStartupConfig(process.env);
  const mediaStorage = createMediaStorageAdapter(process.env);

  if (typeof mediaStorage.verifyBucketPrivacy === 'function') {
    void mediaStorage
      .verifyBucketPrivacy()
      .then((privacy) => {
        if (!privacy.bucketExists || !privacy.isPrivate) {
          console.error(`[DuetBooth Storage] ${privacy.error}`);
          if (privacy.remediation) {
            console.error(`[DuetBooth Storage Remediation] ${privacy.remediation}`);
          }
        } else {
          console.log(
            `[DuetBooth Storage] Verified private bucket "${privacy.bucketName}" via ${mediaStorage.provider} (TTL ${storageConfig.signedUrlTtlSeconds}s, max ${(storageConfig.maxUploadBytes / (1024 * 1024)).toFixed(0)}MB).`
          );
        }
      })
      .catch((err) => {
        console.error(JSON.stringify(sanitizeErrorForLog(err, { route: 'startup:storage' })));
      });
  } else {
    const health = mediaStorage.healthStatus();
    console.log(
      `[DuetBooth Storage] Provider="${health.provider}" configured=${health.configured} (${health.notice})`
    );
  }

  const authEmailConfig = resolveEmailSenderConfig(process.env);
  console.log(
    `[DuetBooth Auth Email] Provider="${authEmailConfig.provider}" configured=${authEmailConfig.configured}`
  );

  const signaling = new SignalingGateway({
    verifyToken,
    wsPath: '/ws',
  });

  const invalidateUserTokenCache = (uid: string) => {
    for (const [key, entry] of tokenVerifyCache.entries()) {
      if (entry.claims.uid === uid) {
        tokenVerifyCache.delete(key);
      }
    }
  };

  mountApiRoutes(app, {
    verifyToken,
    invalidateUserTokenCache,
    isFirebaseConfigured: () => Boolean(adminAuth?.app?.options?.projectId),
    deleteAuthIdentity: async (uid) => {
      invalidateUserTokenCache(uid);
      await adminAuth.deleteUser(uid);
    },
    updateAuthUserPassword: async (uid, newPassword, options) => {
      await adminAuth.updateUser(uid, { password: newPassword });
      if (options?.revokeSessions !== false) {
        await adminAuth.revokeRefreshTokens(uid);
      }
      invalidateUserTokenCache(uid);
    },
    generatePasswordResetLink: (email, actionCodeSettings) =>
      adminAuth.generatePasswordResetLink(email, actionCodeSettings),
    sendAdminPasswordResetEmail: (email, continueUrl) =>
      sendFirebasePasswordResetEmail(email, continueUrl),
    signaling,
    mediaStorage,
    maxUploadBytes: storageConfig.maxUploadBytes,
    signedUrlTtlSeconds: storageConfig.signedUrlTtlSeconds,
  });

  const httpServer = http.createServer(app);
  let viteServer: { close: () => Promise<void> } | null = null;

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: {
          server: httpServer,
          path: '/__vite_hmr',
        },
      },
      appType: 'spa',
    });
    viteServer = vite;
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    const { existsSync } = await import('node:fs');
    if (existsSync(indexHtmlPath)) {
      app.use(
        express.static(distDir, {
          index: false,
          maxAge: '7d',
          setHeaders: (res, filePath) => {
            if (
              filePath.endsWith('.html') ||
              filePath.endsWith('sw.js') ||
              filePath.endsWith('registerSW.js') ||
              filePath.endsWith('.webmanifest')
            ) {
              res.setHeader('Cache-Control', 'no-cache');
            }
          },
        })
      );
      app.get('*', (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexHtmlPath);
      });
    } else {
      app.get('/', (_req, res) => {
        res.json({ service: 'duetbooth-api', status: 'ok' });
      });
    }
  }

  signaling.attach(httpServer);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`DuetBooth server listening on http://0.0.0.0:${PORT} (REST + WS /ws)`);
    // Wake Cloud SQL scale-to-zero pool in the background so first /api/auth/sync is fast
    void pingDatabase().catch(() => {});
  });

  let shuttingDown = false;
  const gracefulShutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}; shutting down DuetBooth server gracefully...`);

    const forceExitTimer = setTimeout(() => {
      console.error('Graceful shutdown timed out after 10s; forcing exit.');
      process.exit(1);
    }, 10_000);
    forceExitTimer.unref();

    try {
      await signaling.shutdown();
    } catch (err) {
      console.error(JSON.stringify(sanitizeErrorForLog(err, { route: 'shutdown:signaling' })));
    }
    if (viteServer) {
      try {
        await viteServer.close();
      } catch (err) {
        console.error(JSON.stringify(sanitizeErrorForLog(err, { route: 'shutdown:vite' })));
      }
    }
    await new Promise<void>((resolve) => {
      httpServer.close(() => resolve());
    });
    try {
      await closeDatabasePool();
    } catch (err) {
      console.error(JSON.stringify(sanitizeErrorForLog(err, { route: 'shutdown:database' })));
    }
    clearTimeout(forceExitTimer);
    process.exit(0);
  };

  process.on('SIGTERM', () => {
    void gracefulShutdown('SIGTERM');
  });
  process.on('SIGINT', () => {
    void gracefulShutdown('SIGINT');
  });
}

startServer().catch((err) => {
  console.error(JSON.stringify(sanitizeErrorForLog(err, { route: 'startup' })));
  process.exit(1);
});
