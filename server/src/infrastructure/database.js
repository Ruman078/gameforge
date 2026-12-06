import pg from 'pg';

const pools = new Map();

export function openPool(config) {
  const max = config.DATABASE_POOL_MAX || 2;
  const ssl = config.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : undefined;
  const key = `${config.DATABASE_URL}\u0000${max}\u0000${config.DATABASE_SSL || ''}`;
  const existing = pools.get(key);
  if (existing) return existing;
  const pool = new pg.Pool({
    connectionString: config.DATABASE_URL, max, connectionTimeoutMillis: 5000, ssl
  });
  pool.on('error', error => console.error('Idle PostgreSQL connection failed', error.code));
  pools.set(key, pool);
  return pool;
}

export const getPool = openPool;

export async function transaction(pool, run, readOnly = false) {
  const client = await pool.connect();
  try {
    await client.query(readOnly ? 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY' : 'BEGIN');
    const result = await run(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
