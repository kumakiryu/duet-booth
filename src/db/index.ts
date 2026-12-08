import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { resolveDbSslOption } from './connection-config.ts';
import { classifyIdlePoolError, isTransientPgError, withRetry } from '../lib/resilience.ts';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

/**
 * Lazy Cloud SQL PostgreSQL connection pool using the mandatory Object Method.
 * Configured with TCP keepalive, proactive idle recycling, and generous cold-start timeout
 * so Cloud SQL scale-to-zero wake-ups never hang or spam stderr on dropped idle sockets.
 */
export const createPool = () => {
  if (!global._postgresPool) {
    const rawPort = Number(process.env.SQL_PORT);
    const port = Number.isFinite(rawPort) && rawPort > 0 ? Math.floor(rawPort) : undefined;
    const ssl = resolveDbSslOption(process.env.SQL_HOST, process.env.SQL_SSL);

    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      ...(port ? { port } : {}),
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      ...(ssl ? { ssl } : {}),
      max: 10,
      connectionTimeoutMillis: 25_000,
      idleTimeoutMillis: 12_000,
      query_timeout: 25_000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 5_000,
      allowExitOnIdle: false,
    });

    global._postgresPool.on('error', (err) => {
      const info = classifyIdlePoolError(err);
      if (info.transient) {
        // Cloud SQL scale-to-zero / upstream proxies routinely drop idle TCP connections.
        // pg.Pool automatically evicts the dead idle client and opens a fresh one on next query.
        return;
      }
      console.error(`[db] Non-transient idle SQL pool error: ${info.summary}`);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

/**
 * Runs a database operation with bounded transparent retry on transient
 * PostgreSQL wake-up or dropped-connection errors (e.g. Cloud SQL scale-to-zero).
 */
export async function withDbRetry<T>(
  operation: () => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  return withRetry(() => operation(), {
    maxAttempts,
    baseDelayMs: 400,
    maxDelayMs: 1_500,
    shouldRetry: (err) => isTransientPgError(err),
  });
}

export async function pingDatabase(): Promise<boolean> {
  return withDbRetry(async () => {
    const client = await pool.connect();
    try {
      await client.query('SELECT 1');
      return true;
    } finally {
      client.release();
    }
  });
}

export async function closeDatabasePool(): Promise<void> {
  if (global._postgresPool) {
    const activePool = global._postgresPool;
    global._postgresPool = undefined;
    await activePool.end();
  }
}

export const db = drizzle(pool, { schema });
export { pool };
