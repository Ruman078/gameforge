import test from 'node:test';
import assert from 'node:assert/strict';
import { getPool, openPool } from '../src/infrastructure/database.js';

test('database pool is reused per configuration and keeps serverless headroom small', () => {
  const config = {
    DATABASE_URL: 'postgresql://gameforge:test@localhost:5432/pool_test',
    DATABASE_SSL: 'false',
    DATABASE_POOL_MAX: 2
  };
  const first = getPool(config);
  assert.strictEqual(openPool({ ...config }), first);
  assert.equal(first.options.max, 2);
});
