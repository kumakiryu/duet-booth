import test from 'node:test';
import assert from 'node:assert/strict';
import { ScopedQueryCache } from './query-cache';

test('ScopedQueryCache deduplicates concurrent fetches and isolates accounts cleanly', async () => {
  let calls = 0;
  const cache = new ScopedQueryCache({ maxEntries: 16, ttlMs: 60_000 });

  const fetcher = async () => {
    calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 10));
    return { items: ['maya', 'kai'] };
  };

  const [r1, r2] = await Promise.all([
    cache.fetch('uid-1', '/api/discover?limit=12', fetcher),
    cache.fetch('uid-1', '/api/discover?limit=12', fetcher),
  ]);

  assert.equal(calls, 1);
  assert.deepEqual(r1, { items: ['maya', 'kai'] });
  assert.deepEqual(r2, { items: ['maya', 'kai'] });
  assert.deepEqual(cache.get('uid-1', '/api/discover?limit=12'), { items: ['maya', 'kai'] });

  // Strict user isolation: uid-2 must never see uid-1's data
  assert.equal(cache.get('uid-2', '/api/discover?limit=12'), null);

  cache.set('uid-2', '/api/connections', { totalCount: 3 });
  assert.equal(cache.get('uid-1', '/api/discover?limit=12'), null);
  assert.deepEqual(cache.get('uid-2', '/api/connections'), { totalCount: 3 });
});

test('ScopedQueryCache supports prefix invalidation and TTL expiry', () => {
  let clock = 10_000;
  const cache = new ScopedQueryCache({ maxEntries: 16, ttlMs: 5_000, now: () => clock });

  cache.set('uid-1', '/api/photos?filter=all', { items: [1] });
  cache.set('uid-1', '/api/photos?filter=favorites', { items: [2] });
  cache.set('uid-1', '/api/connections', { totalCount: 4 });

  cache.invalidatePrefix('/api/photos');
  assert.equal(cache.get('uid-1', '/api/photos?filter=all'), null);
  assert.equal(cache.get('uid-1', '/api/photos?filter=favorites'), null);
  assert.deepEqual(cache.get('uid-1', '/api/connections'), { totalCount: 4 });

  clock += 6_000;
  assert.equal(cache.get('uid-1', '/api/connections'), null);
});
