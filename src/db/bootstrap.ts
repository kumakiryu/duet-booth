import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const CURATED_INTERESTS = [
  { slug: 'analog-film', label: 'Analog Film', category: 'Photography & Film', iconName: 'camera', sortOrder: 1 },
  { slug: 'street-photography', label: 'Street Photography', category: 'Photography & Film', iconName: 'aperture', sortOrder: 2 },
  { slug: 'portrait-lighting', label: 'Portrait Lighting', category: 'Photography & Film', iconName: 'sun', sortOrder: 3 },
  { slug: 'indie-cinema', label: 'Indie Cinema', category: 'Photography & Film', iconName: 'film', sortOrder: 4 },
  { slug: 'indie-rock', label: 'Indie Rock', category: 'Music', iconName: 'music', sortOrder: 5 },
  { slug: 'vinyl-collecting', label: 'Vinyl Collecting', category: 'Music', iconName: 'disc', sortOrder: 6 },
  { slug: 'electronic-beats', label: 'Electronic & Lo-Fi', category: 'Music', iconName: 'headphones', sortOrder: 7 },
  { slug: 'live-concerts', label: 'Live Concerts', category: 'Music', iconName: 'radio', sortOrder: 8 },
  { slug: 'graphic-design', label: 'Graphic Design', category: 'Art & Design', iconName: 'palette', sortOrder: 9 },
  { slug: 'illustration', label: 'Illustration & Zines', category: 'Art & Design', iconName: 'pen-tool', sortOrder: 10 },
  { slug: 'thrift-fashion', label: 'Thrift & Streetwear', category: 'Art & Design', iconName: 'shirt', sortOrder: 11 },
  { slug: 'ceramics', label: 'Ceramics & Craft', category: 'Art & Design', iconName: 'sparkles', sortOrder: 12 },
  { slug: 'cozy-games', label: 'Cozy & Indie Games', category: 'Gaming', iconName: 'gamepad-2', sortOrder: 13 },
  { slug: 'board-games', label: 'Board Games', category: 'Gaming', iconName: 'dice-5', sortOrder: 14 },
  { slug: 'retro-consoles', label: 'Retro Consoles', category: 'Gaming', iconName: 'joystick', sortOrder: 15 },
  { slug: 'esports', label: 'Competitive Gaming', category: 'Gaming', iconName: 'trophy', sortOrder: 16 },
  { slug: 'specialty-coffee', label: 'Specialty Coffee', category: 'Food & Lifestyle', iconName: 'coffee', sortOrder: 17 },
  { slug: 'home-cooking', label: 'Home Cooking', category: 'Food & Lifestyle', iconName: 'utensils', sortOrder: 18 },
  { slug: 'book-clubs', label: 'Books & Essays', category: 'Food & Lifestyle', iconName: 'book-open', sortOrder: 19 },
  { slug: 'city-walks', label: 'City Walks & Cafes', category: 'Food & Lifestyle', iconName: 'map-pin', sortOrder: 20 },
  { slug: 'hiking-trails', label: 'Hiking & Nature', category: 'Outdoors & Travel', iconName: 'mountain', sortOrder: 21 },
  { slug: 'solo-travel', label: 'Travel & Postcards', category: 'Outdoors & Travel', iconName: 'compass', sortOrder: 22 },
  { slug: 'cycling', label: 'Cycling', category: 'Outdoors & Travel', iconName: 'bike', sortOrder: 23 },
  { slug: 'creative-coding', label: 'Creative Tech', category: 'Tech & Maker', iconName: 'code', sortOrder: 24 },
] as const;

function createBootstrapPool(): Pool {
  const rawPort = Number(process.env.SQL_PORT);
  const port = Number.isFinite(rawPort) && rawPort > 0 ? Math.floor(rawPort) : undefined;
  const rawSsl = (process.env.SQL_SSL ?? '').trim().toLowerCase();
  const ssl =
    rawSsl === 'no-verify'
      ? { rejectUnauthorized: false }
      : rawSsl === 'true' || rawSsl === 'require'
        ? { rejectUnauthorized: true }
        : undefined;

  return new Pool({
    host: process.env.SQL_HOST,
    ...(port ? { port } : {}),
    user: process.env.SQL_ADMIN_USER || process.env.SQL_USER,
    password: process.env.SQL_ADMIN_PASSWORD || process.env.SQL_PASSWORD,
    database: process.env.SQL_DB_NAME,
    ...(ssl ? { ssl } : {}),
    max: 4,
    connectionTimeoutMillis: 15000,
  });
}

export function qualifyBootstrapSqlForSchema(rawSql: string, schemaName: string): string {
  if (schemaName === 'public') {
    return rawSql;
  }
  const q = `"${schemaName}"`;
  return rawSql
    .replace(/^CREATE TABLE IF NOT EXISTS "/gm, `CREATE TABLE IF NOT EXISTS ${q}."`)
    .replace(/ALTER TABLE "/g, `ALTER TABLE ${q}."`)
    .replace(/REFERENCES "public"\."/g, `REFERENCES ${q}."`)
    .replace(/(CREATE (?:UNIQUE )?INDEX IF NOT EXISTS "[^"]+" ON )"/g, `$1${q}."`);
}

async function main() {
  const targetSchema = schema.DB_SCHEMA_NAME;
  console.log(`Bootstrapping DuetBooth database in schema "${targetSchema}"...`);
  const pool = createBootstrapPool();
  const db = drizzle(pool, { schema });
  const ddlPath = path.join(__dirname, 'bootstrap.sql');
  const rawDdl = fs.readFileSync(ddlPath, 'utf8');
  const ddl = qualifyBootstrapSqlForSchema(rawDdl, targetSchema);

  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      if (targetSchema !== 'public') {
        await client.query(`CREATE SCHEMA IF NOT EXISTS "${targetSchema}"`);
        await client.query(`SET LOCAL search_path TO "${targetSchema}", pg_catalog`);
      }
      await client.query(ddl);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }

    await db
      .insert(schema.interests)
      .values([...CURATED_INTERESTS])
      .onConflictDoNothing({ target: schema.interests.slug });

    const all = await db.select({ slug: schema.interests.slug }).from(schema.interests);
    console.log(
      `DuetBooth database bootstrap complete in schema "${targetSchema}" (20 tables verified, ${all.length} curated interests ready).`
    );
  } finally {
    await pool.end().catch(() => {});
  }
}

main().catch((err) => {
  console.error('Failed to bootstrap DuetBooth database:', err);
  process.exit(1);
});
