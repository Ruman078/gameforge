import pg from 'pg';

export function openPool(config) {
  const pool = new pg.Pool({
    connectionString: config.DATABASE_URL, max: 12, connectionTimeoutMillis: 5000,
    ssl: config.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : undefined
  });
  pool.on('error', error => console.error('Idle PostgreSQL connection failed', error.code));
  return pool;
}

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
