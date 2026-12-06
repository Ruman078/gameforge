import { readdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { readConfig } from '../config.js';
import { openPool, transaction } from './database.js';

export async function migrate(pool) {
  const directory = new URL('../../../database/migrations/', import.meta.url);
  await transaction(pool, async client => {
    await client.query('SELECT pg_advisory_xact_lock(607446382)');
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz DEFAULT now())');
    const applied = new Set((await client.query('SELECT name FROM schema_migrations')).rows.map(row => row.name));
    for (const name of (await readdir(directory)).filter(name => name.endsWith('.sql')).sort()) {
      if (applied.has(name)) continue;
      await client.query(await readFile(new URL(name, directory),'utf8'));
      await client.query('INSERT INTO schema_migrations(name) VALUES ($1)',[name]);
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
const config = readConfig();
const pool = openPool({ ...config, DATABASE_URL: config.MIGRATION_DATABASE_URL || config.DATABASE_URL, DATABASE_POOL_MAX: 1 });
  try { await migrate(pool); console.log('PostgreSQL schema is up to date'); }
  catch(error) { console.error('Database migration failed', error.message); process.exitCode = 1; }
  finally { await pool.end(); }
}
