import dotenv from 'dotenv';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { mountApiRoutes } from './src/server/app.ts';
import {
  createMediaStorageAdapter,
  validateStorageStartupConfig,
} from './src/server/storage/index.ts';
import { SignalingGateway } from './src/server/ws-signaling.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  const verifyToken = async (token: string) => {
    const decoded = await adminAuth.verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified === true,
    };
  };

  const storageConfig = validateStorageStartupConfig(process.env);
  const mediaStorage = createMediaStorageAdapter(process.env);

  if (typeof mediaStorage.verifyBucketPrivacy === 'function') {
    const privacy = await mediaStorage.verifyBucketPrivacy();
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
  } else {
    const health = mediaStorage.healthStatus();
    console.log(
      `[DuetBooth Storage] Provider="${health.provider}" configured=${health.configured} (${health.notice})`
    );
  }

  const signaling = new SignalingGateway({
    verifyToken,
    wsPath: '/ws',
  });

  mountApiRoutes(app, {
    verifyToken,
    deleteAuthIdentity: async (uid) => {
      await adminAuth.deleteUser(uid);
    },
    signaling,
    mediaStorage,
    maxUploadBytes: storageConfig.maxUploadBytes,
    signedUrlTtlSeconds: storageConfig.signedUrlTtlSeconds,
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    const { existsSync } = await import('node:fs');
    if (existsSync(indexHtmlPath)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(indexHtmlPath);
      });
    } else {
      app.get('/', (_req, res) => {
        res.json({ service: 'duetbooth-api', status: 'ok' });
      });
    }
  }

  const httpServer = http.createServer(app);
  signaling.attach(httpServer);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`DuetBooth server listening on http://0.0.0.0:${PORT} (REST + WS /ws)`);
  });

  let shuttingDown = false;
  const gracefulShutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}; shutting down DuetBooth server gracefully...`);
    try {
      await signaling.shutdown();
    } catch (err) {
      console.error('Error shutting down WebSocket signaling gateway:', err);
    }
    await new Promise<void>((resolve) => {
      httpServer.close(() => resolve());
    });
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
  console.error('Failed to start DuetBooth server:', err);
  process.exit(1);
});
