import test from 'node:test';
import assert from 'node:assert/strict';
import {
  THEME_STORAGE_KEY,
  getNextTheme,
  getThemeLabel,
  persistTheme,
  resolveInitialTheme,
  type ThemeStorageLike,
} from './theme';

function createMemoryStorage(initial: Record<string, string> = {}): ThemeStorageLike {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };
}

test('resolveInitialTheme defaults to Warm Studio Light when unset', () => {
  const storage = createMemoryStorage();
  assert.equal(resolveInitialTheme(storage), 'light');
  assert.equal(resolveInitialTheme(null), 'light');
});

test('resolveInitialTheme restores Darkroom Capture Mode when stored', () => {
  const storage = createMemoryStorage({ [THEME_STORAGE_KEY]: 'dark' });
  assert.equal(resolveInitialTheme(storage), 'dark');
});

test('resolveInitialTheme ignores invalid stored values and falls back to light', () => {
  const storage = createMemoryStorage({ [THEME_STORAGE_KEY]: 'neon-purple' });
  assert.equal(resolveInitialTheme(storage), 'light');
});

test('persistTheme writes mode safely and handles throwing storage', () => {
  const storage = createMemoryStorage();
  persistTheme('dark', storage);
  assert.equal(storage.getItem(THEME_STORAGE_KEY), 'dark');

  const failingStorage: ThemeStorageLike = {
    getItem: () => {
      throw new Error('Blocked');
    },
    setItem: () => {
      throw new Error('Blocked');
    },
  };
  assert.equal(resolveInitialTheme(failingStorage), 'light');
  assert.doesNotThrow(() => persistTheme('dark', failingStorage));
});

test('getNextTheme and getThemeLabel reflect approved themes', () => {
  assert.equal(getNextTheme('light'), 'dark');
  assert.equal(getNextTheme('dark'), 'light');
  assert.equal(getThemeLabel('light'), 'Warm Studio Light');
  assert.equal(getThemeLabel('dark'), 'Darkroom Capture Mode');
});
