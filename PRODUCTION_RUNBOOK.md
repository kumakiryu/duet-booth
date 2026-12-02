# DuetBooth — Production Operations & Deployment Runbook

## 1. Architecture & Runtime Overview

- **Frontend (SPA):** Vite + React (`npm run build` outputs to `dist/`). Deployed on Vercel (`vercel.json`) or served directly by `server.ts` in single-origin production mode.
- **Backend (REST + WebSocket `/ws`):** Node.js 22 (`npm start` runs `node server.ts`). Deployed on Render (`render.yaml`) or any Node 22 container host.
- **Primary Database:** PostgreSQL (Cloud SQL / Neon / managed Postgres) managed via Drizzle ORM (`src/db/schema.ts`) and idempotent bootstrap (`npm run db:bootstrap`).
- **Private Media Storage:** Server-side `SupabaseMediaStorageAdapter` (private bucket `duet-booth`, fail-closed `public === false` check, short-lived `30–900s` signed URLs). Never imported into the browser bundle.

---

## 2. Production Secrets & Rotation Checklist

Set all secrets strictly in your hosting provider's secret manager (Render Environment / Cloud Secret Manager). Never commit `.env` or secret values to Git, and never expose private secrets via `VITE_*`.

| Variable | Scope | Rotation & Handling |
| --- | --- | --- |
| `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_SSL` | Server only | Rotate DB password via provider console and redeploy; `SQL_SSL=require` (or `no-verify` only if provider cert chain requires it). |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Rotate in Supabase Dashboard → Project Settings → API whenever exposed or every 90 days. Verify bucket `duet-booth` remains **Private** (`public: false`). |
| `TURN_URLS`, `TURN_SHARED_SECRET` | Server only | Use `turns:` endpoints with a `>= 32`-character random HMAC secret (`openssl rand -hex 32`). Rotate alongside your coturn / TURN provider config. |
| `CORS_ALLOWED_ORIGINS`, `WS_ALLOWED_ORIGINS` | Server only | Explicit comma-separated `https://` origins only (e.g. `https://duet-booth.vercel.app`). Wildcard `*` is rejected. |
| `ADMIN_BOOTSTRAP_EMAILS` | Server only | Verified-email accounts promoted to `admin` on sync. Keep minimal and audit via `/moderation` Security Audit Log. |
| `MEDIA_SIGNING_SECRET` | Server only (optional) | Optional HMAC secret for fallback signed media routes; defaults to ephemeral per-process CSPRNG when unset. |

---

## 3. Build, Migration & Startup Sequence

1. **Install dependencies & run idempotent DB schema bootstrap:**
   ```bash
   npm install --legacy-peer-deps
   npm run db:bootstrap
   ```
   `npm run db:bootstrap` applies `src/db/bootstrap.sql` transactionally in the configured `SQL_SCHEMA` (`public` or `duetbooth`) and upserts the 24 curated interests safely with `ON CONFLICT DO NOTHING`.
2. **Build production frontend bundle:**
   ```bash
   npm run build
   ```
3. **Start production server (REST + WebSocket `/ws` + static SPA):**
   ```bash
   NODE_ENV=production npm start
   ```
4. **Graceful shutdown:** `server.ts` handles `SIGTERM` and `SIGINT` by closing WebSocket connections (`signaling.shutdown()`), draining the HTTP server, closing the PostgreSQL pool (`closeDatabasePool()`), and enforcing a 10-second fallback timer.

---

## 4. Health, Readiness & Error Monitoring

- **Liveness probe:** `GET /api/health` → returns `200 { "status": "ok" }` with `Cache-Control: no-store`. Exposes zero internal details.
- **Readiness probe:** `GET /api/ready` → verifies live PostgreSQL connectivity (`SELECT 1`), storage configuration state, signaling attachment, and non-secret config status (`200` when ready, `503` if database is unreachable).
- **Request tracing & redacted error logs:**
  - Every API response sets `X-Request-Id` (reusing a validated caller `X-Request-Id` or generating a UUID).
  - Unhandled API errors, `unhandledRejection`, and `uncaughtException` are logged as structured JSON via `sanitizeErrorForLog` (`src/lib/production-readiness.ts`), automatically redacting Bearer tokens, JWTs, API keys, signed URL query tokens, and database passwords.
- **Defensive HTTP headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-DNS-Prefetch-Control: off`, `Permissions-Policy: camera=(self), microphone=(self), geolocation=(), payment=()`, `Cross-Origin-Opener-Policy: same-origin-allow-popups` (preserving Firebase Google Sign-In popups), and `Strict-Transport-Security` on HTTPS production traffic.

---

## 5. Backups, Media Retention & Cleanup

- **PostgreSQL backups:** Enable automated daily snapshots and point-in-time recovery (PITR) on Cloud SQL / managed PostgreSQL (minimum 7-day retention). Test restore quarterly in an isolated staging database.
- **Photo retention:** User-selected `photoRetentionDays` is stored on `privacy_preferences` and applied to `photos.expires_at`. Permanent photo deletion (`DELETE /api/photos/:photoId`) and account deletion (`DELETE /api/me`) enqueue durable `photo_cleanup_jobs` records whenever remote object deletion fails transiently so storage objects are never silently orphaned.
- **Failed storage cleanup recovery:** Monitor rows in `photo_cleanup_jobs` where `status = 'pending'` or `attempt_count >= 3`. Verify `SUPABASE_SERVICE_ROLE_KEY` validity and private bucket reachability, then trigger cleanup retry.

---

## 6. Firebase Auth Production Checklist

- Confirm production frontend domains (e.g. `duet-booth.vercel.app`) are listed under **Firebase Console → Authentication → Settings → Authorized domains**.
- Confirm **Google** and **Email/Password** sign-in providers are enabled.
- For split-origin deployments on mobile browsers with partitioned third-party storage, keep the `/__/auth/*` reverse-proxy rewrite active in `vercel.json` and `VITE_FIREBASE_AUTH_DOMAIN` pointed to the frontend domain.

---

## 7. Licensed Photo Frame Assets (`v1.3.2`)

- **Current Status:** All 6 user-supplied licensed Sanrio transparent-center PNG frames (`hello-kitty.png`, `my-melody.png`, `kuromi.png`, `cinnamoroll.png`, `pompompurin.png`, `pochacco.png`) are active under `public/assets/frames/licensed/` (`licensingStatus: 'licensed'` in `src/lib/photobooth/booth-frames.ts`) and work across live photobooth previews, captures, multi-photo strips, and non-destructive Creative Studio editing (alongside 14 Canvas-rendered Studio output borders).
- **Updating or Adding Orientation Variants:**
  1. Replace or add transparent-center PNG files under `public/assets/frames/licensed/<slug>.png` (and optional `<slug>-portrait.png`, `<slug>-landscape.png`, `<slug>-square.png`).
  2. Update `licensedAssetUrl` / `licensedAssetUrls` in `src/lib/photobooth/booth-frames.ts`.
  3. Re-run `npm run build`, `npm run lint`, and `npx --yes tsx --test src/lib/photobooth/booth-frames.test.ts` before deploying.

