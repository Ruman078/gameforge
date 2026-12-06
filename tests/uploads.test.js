import test from 'node:test';
import assert from 'node:assert/strict';
import { assertHostedAssetSize, assertHostedImportSize, MAX_HOSTED_ASSET_BYTES } from '../client/src/lib/uploads.js';

test('hosted asset uploads stop below Vercel request limit with a clear message', () => {
  assert.doesNotThrow(() => assertHostedAssetSize({ size: MAX_HOSTED_ASSET_BYTES }));
  assert.throws(() => assertHostedAssetSize({ size: MAX_HOSTED_ASSET_BYTES + 1 }), /below 3\.9 MiB/);
});

test('project imports account for manifest, asset, and multipart overhead', () => {
  assert.doesNotThrow(() => assertHostedImportSize({ name: 'small' }, [{ file: { size: 512 * 1024 } }]));
  assert.throws(() => assertHostedImportSize({ name: 'large' }, [{ file: { size: 4 * 1024 * 1024 } }]), /4 MiB per request/);
});
