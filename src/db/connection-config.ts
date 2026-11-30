const SAFE_PG_SCHEMA_RE = /^[a-z_][a-z0-9_]{0,62}$/;

/**
 * Returns true when SQL_HOST points to a local Unix domain socket directory
 * (such as Cloud SQL Auth Proxy `/cloudsql/...` or `/var/run/postgresql`).
 */
export function isUnixSocketHost(sqlHost: string | undefined): boolean {
  const host = (sqlHost ?? '').trim();
  return host.startsWith('/');
}

/**
 * Returns true when SQL_HOST targets a Google Cloud SQL Auth Proxy Unix socket.
 */
export function isCloudSqlUnixSocket(sqlHost: string | undefined): boolean {
  const host = (sqlHost ?? '').trim();
  return host.startsWith('/cloudsql/');
}

/**
 * Resolves the `pg` Pool `ssl` option safely.
 * PostgreSQL Unix domain sockets never support client-side TLS negotiation
 * (Cloud SQL Auth Proxy already encrypts traffic at the transport layer),
 * so SSL is always disabled for Unix socket hosts to prevent
 * "Error: The server does not support SSL connections".
 */
export function resolveDbSslOption(
  sqlHost: string | undefined = process.env.SQL_HOST,
  rawSsl: string | undefined = process.env.SQL_SSL
): { rejectUnauthorized: boolean } | undefined {
  if (isUnixSocketHost(sqlHost)) {
    return undefined;
  }

  const normalized = (rawSsl ?? '').trim().toLowerCase();
  if (normalized === 'no-verify') {
    return { rejectUnauthorized: false };
  }
  if (normalized === 'true' || normalized === 'require') {
    return { rejectUnauthorized: true };
  }
  return undefined;
}

/**
 * Resolves the active PostgreSQL schema name.
 * - Local Unix domain socket (`/cloudsql/...`, `/tmp/...`, `/var/run/...`) instances
 *   use the provisioned `public` schema even if `SQL_SCHEMA=duetbooth` is also present
 *   in shared deployment secrets.
 * - External Supabase PostgreSQL hosts default to `duetbooth` when `SQL_SCHEMA` is unset.
 */
export function resolveDbSchemaName(
  raw: string | undefined = process.env.SQL_SCHEMA,
  sqlHost: string | undefined = process.env.SQL_HOST
): string {
  if (isUnixSocketHost(sqlHost)) {
    return 'public';
  }

  const cleaned = (raw ?? '').trim().toLowerCase();
  if (!cleaned) {
    const normalizedHost = (sqlHost ?? '').trim().toLowerCase();
    if (normalizedHost.endsWith('.supabase.com') || normalizedHost.endsWith('.supabase.co')) {
      return 'duetbooth';
    }
    return 'public';
  }
  if (cleaned === 'public') return 'public';
  if (!SAFE_PG_SCHEMA_RE.test(cleaned)) {
    throw new Error(
      `Invalid SQL_SCHEMA "${cleaned}". Use lowercase letters, digits, and underscores only.`
    );
  }
  return cleaned;
}
