import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

/**
 * Lazy Cloud SQL PostgreSQL connection pool using the mandatory Object Method.
 * Never runs eager startup probes or reconnect loops.
 */
export const createPool = () => {
  if (!global._postgresPool) {
    const rawPort = Number(process.env.SQL_PORT);
    const port = Number.isFinite(rawPort) && rawPort > 0 ? Math.floor(rawPort) : undefined;
    const rawSsl = (process.env.SQL_SSL ?? '').trim().toLowerCase();
    const ssl =
      rawSsl === 'no-verify'
        ? { rejectUnauthorized: false }
        : rawSsl === 'true' || rawSsl === 'require'
          ? { rejectUnauthorized: true }
          : undefined;

    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      ...(port ? { port } : {}),
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      ...(ssl ? { ssl } : {}),
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

export async function pingDatabase(): Promise<boolean> {
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
    return true;
  } finally {
    client.release();
  }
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
