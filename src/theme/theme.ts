export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'duetbooth-theme';

export interface ThemeStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Resolves the initial DuetBooth theme.
 * Warm Studio Light ('light') is the approved default theme unless the user
 * has explicitly saved Darkroom Capture Mode ('dark').
 */
export function resolveInitialTheme(storage?: ThemeStorageLike | null): ThemeMode {
  if (!storage) {
    return 'light';
  }
  try {
    const saved = storage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function persistTheme(mode: ThemeMode, storage?: ThemeStorageLike | null): void {
  if (!storage) return;
  try {
    storage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore restricted storage environments (e.g., private browsing)
  }
}

export function getNextTheme(current: ThemeMode): ThemeMode {
  return current === 'light' ? 'dark' : 'light';
}

export function getThemeLabel(mode: ThemeMode): string {
  return mode === 'dark' ? 'Darkroom Capture Mode' : 'Warm Studio Light';
}
