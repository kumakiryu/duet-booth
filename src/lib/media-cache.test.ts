import test from 'node:test';
import assert from 'node:assert/strict';
import { ScopedMediaUrlCache } from './media-cache';

test('ScopedMediaUrlCache deduplicates concurrent loads and serves cache hits synchronously', async () => {
  let seq = 0;
  let fetchCount = 0;
  const revoked: string[] = [];

  const cache = new ScopedMediaUrlCache({
    maxEntries: 10,
    ttlMs: 60_000,
    urlOps: {
      createObjectURL: () => `blob:test-${++seq}`,
      revokeObjectURL: (url) => revoked.push(url),
    },
  });

  const fetcher = async () => {
    fetchCount += 1;
    await new Promise((resolve) => setTimeout(resolve, 10));
    return new Blob(['img-bytes'], { type: 'image/png' });
  };

  const [urlA, urlB] = await Promise.all([
    cache.load('uid-1', 'asset-1', fetcher),
    cache.load('uid-1', 'asset-1', fetcher),
  ]);

  assert.equal(fetchCount, 1);
  assert.equal(urlA, 'blob:test-1');
  assert.equal(urlB, 'blob:test-1');
  assert.equal(cache.get('uid-1', 'asset-1'), 'blob:test-1');
  assert.equal(revoked.length, 0);
});

test('ScopedMediaUrlCache revokes all Object URLs immediately on user switch or clear', async () => {
  let seq = 0;
  const revoked: string[] = [];

  const cache = new ScopedMediaUrlCache({
    maxEntries: 10,
    ttlMs: 60_000,
    urlOps: {
      createObjectURL: () => `blob:u-${++seq}`,
      revokeObjectURL: (url) => revoked.push(url),
    },
  });

  cache.prime('uid-alice', 'asset-a', new Blob(['a']));
  cache.prime('uid-alice', 'asset-b', new Blob(['b']));
  assert.equal(cache.size(), 2);

  // Another user must never see Alice's cached Object URLs
  assert.equal(cache.get('uid-bob', 'asset-a'), null);

  // Loading under Bob immediately revokes Alice's cached URLs
  cache.prime('uid-bob', 'asset-c', new Blob(['c']));
  assert.deepEqual(revoked, ['blob:u-1', 'blob:u-2']);
  assert.equal(cache.size(), 1);

  cache.clear();
  assert.deepEqual(revoked, ['blob:u-1', 'blob:u-2', 'blob:u-3']);
  assert.equal(cache.size(), 0);
});

test('ScopedMediaUrlCache enforces LRU eviction and TTL expiry', () => {
  let seq = 0;
  let clock = 1_000;
  const revoked: string[] = [];

  const cache = new ScopedMediaUrlCache({
    maxEntries: 4,
    ttlMs: 5_000,
    urlOps: {
      createObjectURL: () => `blob:lru-${++seq}`,
      revokeObjectURL: (url) => revoked.push(url),
      now: () => clock,
    },
  });

  cache.prime('uid-1', 'a1', new Blob(['1']));
  cache.prime('uid-1', 'a2', new Blob(['2']));
  cache.prime('uid-1', 'a3', new Blob(['3']));
  cache.prime('uid-1', 'a4', new Blob(['4']));
  // Touch a1 so a2 becomes oldest
  assert.equal(cache.get('uid-1', 'a1'), 'blob:lru-1');

  cache.prime('uid-1', 'a5', new Blob(['5']));
  assert.equal(cache.get('uid-1', 'a2'), null);
  assert.deepEqual(revoked, ['blob:lru-2']);

  // Expire after TTL
  clock += 6_000;
  assert.equal(cache.get('uid-1', 'a1'), null);
  assert.deepEqual(revoked, ['blob:lru-2', 'blob:lru-1']);
});
