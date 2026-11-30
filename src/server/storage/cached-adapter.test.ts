import test from 'node:test';
import assert from 'node:assert/strict';
import { CachedMediaStorageAdapter } from './cached-adapter.ts';
import type { MediaStorageAdapter, RetrievedPrivateObject } from './types.ts';

function createStubStorage() {
  const store = new Map<string, RetrievedPrivateObject>();
  let getCalls = 0;

  const adapter: MediaStorageAdapter = {
    provider: 'supabase',
    isProductionCloudProvider: true,
    async putPrivateObject(params) {
      store.set(params.storageKey, {
        buffer: params.buffer,
        mimeType: params.mimeType,
        byteSize: params.buffer.length,
        etag: '"etag-1"',
      });
      return {
        provider: 'supabase',
        storageKey: params.storageKey,
        byteSize: params.buffer.length,
        mimeType: params.mimeType,
        sha256: params.sha256,
        etag: '"etag-1"',
      };
    },
    async getPrivateObject(storageKey) {
      getCalls += 1;
      await new Promise((r) => setTimeout(r, 5));
      const obj = store.get(storageKey);
      if (!obj) throw new Error('missing');
      return obj;
    },
    async headPrivateObject() {
      return null;
    },
    async deletePrivateObject(storageKey) {
      store.delete(storageKey);
      return { deleted: true, alreadyMissing: false };
    },
    healthStatus() {
      return {
        provider: 'supabase',
        configured: true,
        isProductionCloudProvider: true,
        bucketOrRoot: 'duet-booth',
        missingConfiguration: [],
        notice: 'ok',
      };
    },
  };

  return {
    adapter,
    store,
    getReadCount: () => getCalls,
  };
}

test('CachedMediaStorageAdapter pre-warms uploads, deduplicates reads, and evicts on delete', async () => {
  const stub = createStubStorage();
  const cached = new CachedMediaStorageAdapter(stub.adapter, {
    maxTotalBytes: 2 * 1024 * 1024,
    maxEntryBytes: 1024 * 1024,
  });

  await cached.putPrivateObject({
    storageKey: 'photos/u1/k1.png',
    buffer: Buffer.from('hello-png'),
    mimeType: 'image/png',
    ownerUserId: 'u1',
    mediaCategory: 'photobooth_composition',
    sha256: 'abc',
  });

  // Upload pre-warmed cache -> 0 backend reads!
  const hit1 = await cached.getPrivateObject('photos/u1/k1.png');
  assert.equal(hit1.buffer.toString(), 'hello-png');
  assert.equal(stub.getReadCount(), 0);

  // Uncached key -> concurrent reads deduplicated to 1 backend read
  stub.store.set('photos/u1/k2.png', {
    buffer: Buffer.from('second-img'),
    mimeType: 'image/png',
    byteSize: 10,
  });
  const [a, b] = await Promise.all([
    cached.getPrivateObject('photos/u1/k2.png'),
    cached.getPrivateObject('photos/u1/k2.png'),
  ]);
  assert.equal(a.buffer.toString(), 'second-img');
  assert.equal(b.buffer.toString(), 'second-img');
  assert.equal(stub.getReadCount(), 1);

  // Delete evicts cache immediately
  await cached.deletePrivateObject('photos/u1/k2.png');
  await assert.rejects(() => cached.getPrivateObject('photos/u1/k2.png'));
});
