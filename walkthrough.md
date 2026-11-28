# DuetBooth — Phase 9 Quality Assurance & Verification Walkthrough

**Version:** `1.0.0` (Phase 9 Complete; Phase 10 NOT started)  
**Scope:** Full-system verification, security hardening, error-recovery stabilization, database reliability audit, responsive/accessibility checks, and automated regression testing across Phases 0–8.

---

# Security Summary

During the Phase 9 full-system audit across the Express backend, WebSocket signaling gateway, Cloud SQL PostgreSQL repositories, private storage adapters, and React frontend, we identified and fixed the following security and privacy gaps before closing Phase 9:

1. **Admin Bootstrap Email Verification & Audit Trail (`server.ts`, `src/server/middleware/auth.ts`, `src/server/ws-signaling.ts`, `src/db/repository.ts`):**
   - **Risk Found:** Server-side `ADMIN_BOOTSTRAP_EMAILS` role promotion previously matched only on email string equality without checking whether the Firebase token's `email_verified` claim was `true`, and did not record a security audit event when an account received bootstrap admin privileges. Additionally, WebSocket signaling accepted token claims missing an `email` field by synthesizing a fallback address.
   - **Fix Applied:** Propagated `emailVerified: decoded.email_verified === true` from Firebase Admin ID token verification through both HTTP (`createRequireAuth`) and WebSocket (`SignalingGateway.authenticateSocket`) authentication layers; rejected incomplete WebSocket token claims lacking an email; enforced `emailVerified === true` inside `upsertUserFromAuth` using `parseBootstrapAdminEmails`; preserved existing `admin`/`moderator` roles; and recorded a sanitized `admin_role_bootstrapped` event in `safety_audit_events` whenever bootstrap elevation occurs.

2. **Protected-Field Mutation Guard on Onboarding (`src/server/app.ts`):**
   - **Risk Found:** `POST /api/onboarding` accepted request bodies without explicitly checking and auditing attempts to supply privileged account fields (`role`, `accountStatus`, `ageVerified18Plus`, `warningCount`, etc.).
   - **Fix Applied:** Added an explicit `ONBOARDING_FORBIDDEN_FIELDS` check (all protected account fields except the legitimate onboarding `dateOfBirth` input) returning `403 FORBIDDEN_FIELD` and logging a `protected_field_mutation_denied` audit event.

3. **Input Validation, Standing Parity & Rate-Limit Hardening (`src/server/app.ts`):**
   - **Risk Found:** `DELETE /api/me/blocks/:blockedUserId` did not validate UUID format before querying PostgreSQL (causing a `500` database error on malformed IDs), `PUT /api/me/interests` lacked rate limiting parity with other account mutations, and `GET /api/media/:assetId/signed` checked raw `accountStatus` rather than unified `evaluateAccountStanding`.
   - **Fix Applied:** Added strict UUID validation (`400 INVALID_USER_ID`) and `blockRateLimiter` to `DELETE /api/me/blocks/:blockedUserId`, added `accountMutationRateLimiter` to `PUT /api/me/interests`, and aligned signed media access with `evaluateAccountStanding`.

4. **Honest Partial-Failure Reporting on Account Deletion (`src/server/app.ts`, `src/pages/SettingsPages.tsx`):**
   - **Risk Found:** `DELETE /api/me` previously caught and swallowed authentication provider deletion failures and returned HTTP `200`, potentially masking incomplete identity or storage cleanup.
   - **Fix Applied:** `DELETE /api/me` now returns explicit `authIdentityDeleted`, `cleanupPending`, `partialFailure`, and non-sensitive `warnings` fields (HTTP `202` on partial failure vs HTTP `200` on clean completion), records `account_delete_partial_failure` in `safety_audit_events` when auth cleanup fails, and surfaces a clear warning notice in Settings.

5. **Client Bundle & Secret Hygiene (`dist/` Audit):**
   - Audited the production Vite build (`dist/assets/*`) and confirmed zero server secrets (`SUPABASE_SERVICE_ROLE_KEY`, `SQL_PASSWORD`, `ADMIN_BOOTSTRAP_EMAILS`, `TURN_SHARED_SECRET`) and zero `@supabase/supabase-js` SDK code are bundled into the frontend.

## PoC Verification

All security fixes and access-control boundaries were verified with automated regression tests (`src/server/qa-regression.test.ts`) running against the real Express server and live Cloud SQL PostgreSQL database:

- **Unverified Bootstrap Blocked / Verified Bootstrap Audited:** Signing in with an email listed in `ADMIN_BOOTSTRAP_EMAILS` with `emailVerified: false` kept `role = 'member'`. Signing in with `emailVerified: true` promoted to `role = 'admin'` and wrote an `admin_role_bootstrapped` audit row. Clearing `ADMIN_BOOTSTRAP_EMAILS` preserved the existing admin role.
- **Onboarding Privilege Escalation Blocked:** Submitting `{ role: 'admin', ... }` to `POST /api/onboarding` returned `403 FORBIDDEN_FIELD` and recorded `protected_field_mutation_denied` in `safety_audit_events`.
- **Cross-User Photo & Media Isolation (IDOR):** User B attempting `GET`, `PATCH`, and `DELETE` on User A's private photo (`/api/photos/:id`) and `GET /api/media/:assetId` was rejected with `403`/`404`.
- **Expired Signed Media Token Rejected:** Presenting an expired HMAC-signed media token to `GET /api/media/:assetId/signed` returned `401 SIGNED_URL_EXPIRED`.
- **Malformed UUID Handling:** Calling `DELETE /api/me/blocks/not-a-valid-uuid` returned `400 INVALID_USER_ID`, and non-UUID photo/session lookups returned `404` rather than `500`.
- **Partial Account Deletion & Cleanup Recovery:** Simulating both Firebase `deleteUser` failure and storage delete outage during `DELETE /api/me` returned HTTP `202` with `partialFailure: true`, `authIdentityDeleted: false`, `cleanupPending: true`, two clear user-facing warnings, and a queued `photo_cleanup_jobs` row that completed cleanly when `processPendingCleanupJobs` ran after storage recovered.
- **Fail-Closed Unconfigured Storage:** Mounting `UnconfiguredMediaStorageAdapter` caused `POST /api/photos` to fail closed with `503 STORAGE_NOT_CONFIGURED`.
- **External Blockers Recorded Honestly:** Live remote Supabase Storage bucket verification (`hxfccpadsbunynignbwn` / `duet-booth`) is **BLOCKED** in this container environment because `MEDIA_STORAGE_PROVIDER`, `SUPABASE_URL`, `SUPABASE_STORAGE_BUCKET`, and `SUPABASE_SERVICE_ROLE_KEY` are unset. Physical camera/microphone hardware is **NOT TESTED** in the headless Linux container.
