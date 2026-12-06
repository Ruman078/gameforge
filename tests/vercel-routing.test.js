import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));

test('published game and sitemap routes use the shared API function', () => {
  const destinationFor = source => config.rewrites.find(route => route.source === source)?.destination;

  assert.equal(destinationFor('/play/:id'), '/api/index.js');
  assert.equal(destinationFor('/play/:id/game'), '/api/index.js');
  assert.equal(destinationFor('/sitemap.xml'), '/api/index.js');
});

test('unknown routes fall through to Vercel’s 404 document', () => {
  assert.ok(!config.rewrites.some(route => route.source === '/:path*' || route.source === '/(.*)'));
  assert.ok(!config.rewrites.some(route => route.destination === '/index.html' && route.source !== '/api/:path*'));
});
