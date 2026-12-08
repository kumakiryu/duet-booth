import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { onIdTokenChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  createUserWithEmailAndPassword,
  formatFirebaseAuthError,
  getRedirectResult,
  googleAuthProvider,
  isSameOriginAuthDomain,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from '../lib/firebase';
import {
  getCapacitorPlatform,
  isCapacitorNativeRuntime,
  isNativeApiBaseMissing,
  resolveApiUrl,
} from '../lib/runtime-config';
import { resolvePasswordResetContinueUrl } from '../lib/native-bridge';
import { isRetryableSyncError, withRetry } from '../lib/resilience';
import { clearMediaCache } from '../lib/media-cache';
import { clearQueryCache } from '../lib/query-cache';
import type { BoothModeId, ConnectionIntent } from '../lib/validation';

export interface InterestCatalogItem {
  id: string;
  slug: string;
  label: string;
  category: string;
  iconName: string;
  sortOrder?: number;
}

export interface AccountBundle {
  account: {
    id: string;
    email: string;
    ageVerified18Plus: boolean;
    ageVerificationStatus: 'unverified' | 'verified_18_plus' | 'underage_blocked';
    onboardingCompleted: boolean;
    accountStatus: 'active' | 'restricted' | 'suspended' | 'disabled' | 'deleted';
    restrictionReason?: string | null;
    restrictionExpiresAt?: string | null;
    warningCount?: number;
    role: 'member' | 'moderator' | 'admin';
    createdAt: string;
  };
  profile: {
    username: string;
    displayName: string;
    bio: string;
    avatarUrl: string | null;
    preferredBoothModes: string[];
    connectionIntent: string;
    availabilityStatus: string;
    updatedAt: string;
  } | null;
  interests: Array<{
    id: string;
    slug: string;
    label: string;
    category: string;
    iconName: string;
  }>;
  privacy: {
    profileVisibility: string;
    showOnlineStatus: string;
    allowSessionInvitesFrom: string;
    defaultCameraResolution: string;
    defaultMicMuted: boolean;
    requireSaveApproval: boolean;
    photoRetentionDays: number | null;
    showReadReceipts: boolean;
    showTypingIndicators: boolean;
    allowMessageRequests: string;
    messageNotificationsEnabled: boolean;
    hideMessagePreviews: boolean;
    showActivityInFeed: boolean;
    activityNotificationsEnabled: boolean;
    updatedAt: string;
  };
  blockedCount: number;
}

export interface BlockedAccountItem {
  blockedUserId: string;
  username: string;
  displayName: string;
  reason: string | null;
  createdAt: string;
}

export class ApiRequestError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
  }
}

export const BOOTH_MODE_LABELS: Record<BoothModeId, string> = {
  classic_two_panel: 'Classic 2-Panel',
  vertical_split: 'Vertical Split',
  horizontal_split: 'Horizontal Split',
  four_frame_strip: '4-Frame Strip',
  polaroid: 'Polaroid Frame',
  collage: 'Collage Grid',
  minimalist_studio: 'Minimalist Studio',
  custom_creative: 'Custom Creative',
};

export const CONNECTION_INTENT_LABELS: Record<ConnectionIntent, string> = {
  creative_hangout: 'Creative Hangout',
  make_friends: 'Make New Friends',
  photo_buddies: 'Photobooth Buddies',
  shared_hobbies: 'Shared Hobbies',
};

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  accountBundle: AccountBundle | null;
  authLoading: boolean;
  syncError: string | null;
  syncStatusMessage: string | null;
  /** Increments each time Firebase emits a refreshed ID token for the active user */
  tokenRefreshSeq: number;
  signInWithGoogle: () => Promise<AccountBundle | null>;
  signInWithEmail: (email: string, password: string) => Promise<AccountBundle>;
  registerWithEmail: (email: string, password: string) => Promise<AccountBundle>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccount: () => Promise<AccountBundle | null>;
  setAccountBundle: (bundle: AccountBundle | null) => void;
  apiFetch: <T>(path: string, init?: RequestInit) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_FETCH_TIMEOUT_MS = 12_000;
const API_FETCH_TIMEOUT_MS = 15_000;
const ACCOUNT_SYNC_TIMEOUT_MS = 25_000;
const ACCOUNT_SYNC_MAX_ATTEMPTS = 3;
const AUTH_INIT_WATCHDOG_MS = 10_000;
const ACCOUNT_BUNDLE_CACHE_KEY = 'duetbooth_account_cache_v1';

function readCachedAccountBundle(uid: string): AccountBundle | null {
  try {
    const raw = window.sessionStorage.getItem(ACCOUNT_BUNDLE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { uid?: string; bundle?: AccountBundle; cachedAt?: number };
    if (parsed?.uid !== uid || !parsed.bundle?.account?.id) return null;
    // Expire client cache after 30 minutes
    if (typeof parsed.cachedAt === 'number' && Date.now() - parsed.cachedAt > 30 * 60 * 1000) {
      return null;
    }
    return parsed.bundle;
  } catch {
    return null;
  }
}

function writeCachedAccountBundle(uid: string, bundle: AccountBundle): void {
  try {
    window.sessionStorage.setItem(
      ACCOUNT_BUNDLE_CACHE_KEY,
      JSON.stringify({ uid, bundle, cachedAt: Date.now() })
    );
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

function clearCachedAccountBundle(): void {
  try {
    window.sessionStorage.removeItem(ACCOUNT_BUNDLE_CACHE_KEY);
  } catch {
    // Ignore
  }
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, errorMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new ApiRequestError(408, 'REQUEST_TIMEOUT', errorMessage));
    }, timeoutMs);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function performAuthorizedFetch<T>(
  user: FirebaseUser | null,
  path: string,
  init: RequestInit = {},
  options?: { timeoutMs?: number }
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('X-DuetBooth-Platform', getCapacitorPlatform());
  if (user) {
    // Firebase ID token stays strictly in memory via Firebase Auth SDK
    const token = await withTimeout(
      user.getIdToken(),
      TOKEN_FETCH_TIMEOUT_MS,
      'Authentication took too long to verify. Please try again.'
    );
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (init.body && !headers.has('Content-Type') && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const controller = new AbortController();
  let timedOut = false;
  const externalSignal = init.signal;
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timeoutMs = options?.timeoutMs ?? API_FETCH_TIMEOUT_MS;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  if (!/^https?:\/\//i.test(path) && isNativeApiBaseMissing()) {
    throw new ApiRequestError(
      503,
      'MOBILE_API_UNCONFIGURED',
      'This mobile build is missing its backend URL (VITE_API_BASE_URL). Add VITE_API_BASE_URL=https://<your-render-service>.onrender.com to .env.production.local, run npm run mobile:sync, and rebuild the APK.'
    );
  }

  let response: Response;
  try {
    response = await fetch(resolveApiUrl(path), {
      ...init,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      throw new ApiRequestError(
        408,
        'REQUEST_TIMEOUT',
        'The server took too long to respond. Please check your connection and try again.'
      );
    }
    if (isCapacitorNativeRuntime() && err instanceof TypeError) {
      throw new ApiRequestError(
        0,
        'NETWORK_ERROR',
        'Unable to reach the DuetBooth server. Check your internet connection and confirm your Render backend has https://localhost in CORS_ALLOWED_ORIGINS.'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const errPayload = data as { error?: string; code?: string } | null;
    throw new ApiRequestError(
      response.status,
      errPayload?.code ?? 'REQUEST_FAILED',
      errPayload?.error ?? `Request failed with status ${response.status}.`
    );
  }

  if (response.status !== 204 && text.trim().length > 0 && data === null) {
    throw new ApiRequestError(
      502,
      'INVALID_API_RESPONSE',
      'The app received a webpage instead of API data. Confirm VITE_API_BASE_URL points to your Render backend URL (not Vercel), run npm run mobile:sync, and rebuild.'
    );
  }

  return data as T;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [accountBundle, setAccountBundle] = useState<AccountBundle | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncStatusMessage, setSyncStatusMessage] = useState<string | null>(null);
  const [tokenRefreshSeq, setTokenRefreshSeq] = useState(0);

  const mountedRef = useRef(true);
  const firebaseUserRef = useRef<FirebaseUser | null>(null);
  firebaseUserRef.current = firebaseUser;
  const lastAuthUidRef = useRef<string | null>(null);
  const inFlightSyncRef = useRef<{ uid: string; promise: Promise<AccountBundle> } | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /**
   * Synchronizes the authenticated Firebase user with the backend database.
   * - Deduplicates concurrent sync calls for the same user (e.g. signIn + onIdTokenChanged).
   * - Automatically retries transient cold-start timeouts / 502 / 503 / 504 responses so
   *   scale-to-zero database or server wake-ups recover smoothly without flashing an error.
   */
  const syncWithBackend = useCallback(async (user: FirebaseUser): Promise<AccountBundle> => {
    const existing = inFlightSyncRef.current;
    if (existing && existing.uid === user.uid) {
      return existing.promise;
    }

    const runSync = withRetry(
      () =>
        performAuthorizedFetch<AccountBundle>(
          user,
          '/api/auth/sync',
          { method: 'POST' },
          { timeoutMs: ACCOUNT_SYNC_TIMEOUT_MS }
        ),
      {
        maxAttempts: ACCOUNT_SYNC_MAX_ATTEMPTS,
        baseDelayMs: 1_000,
        maxDelayMs: 3_000,
        shouldRetry: (err) => isRetryableSyncError(err),
        isCancelled: () =>
          !mountedRef.current || (auth.currentUser !== null && auth.currentUser.uid !== user.uid),
        onRetry: (_err, nextAttempt) => {
          if (!mountedRef.current) return;
          setSyncStatusMessage(
            nextAttempt === 2
              ? 'Waking up the server… retrying sync automatically.'
              : 'Still connecting to the server… one more moment.'
          );
        },
      }
    )
      .then((bundle) => {
        if (mountedRef.current && (!auth.currentUser || auth.currentUser.uid === user.uid)) {
          setAccountBundle(bundle);
          writeCachedAccountBundle(user.uid, bundle);
          setSyncError(null);
          setSyncStatusMessage(null);
        }
        return bundle;
      })
      .finally(() => {
        if (inFlightSyncRef.current?.promise === runSync) {
          inFlightSyncRef.current = null;
        }
      });

    inFlightSyncRef.current = { uid: user.uid, promise: runSync };
    return runSync;
  }, []);

  useEffect(() => {
    let active = true;
    let initialResolved = false;

    const markInitialized = () => {
      initialResolved = true;
      if (active) {
        setAuthLoading(false);
      }
    };

    // Only check redirect result when a same-origin redirect sign-in was explicitly started.
    // Calling getRedirectResult unconditionally inside cross-origin iframes can stall Firebase Auth init.
    let pendingRedirect = false;
    if (isSameOriginAuthDomain) {
      try {
        pendingRedirect = window.sessionStorage.getItem('duetbooth_google_redirect_pending') === '1';
      } catch {
        pendingRedirect = false;
      }
    }
    if (pendingRedirect) {
      void getRedirectResult(auth).catch((err) => {
        if (!active) return;
        setSyncError(formatFirebaseAuthError(err));
      });
    }

    // Watchdog guards ONLY against Firebase Auth never firing onIdTokenChanged inside
    // restricted iframes—it is cancelled immediately once onIdTokenChanged fires so cold-start
    // backend syncs are never prematurely interrupted.
    const watchdogTimer = window.setTimeout(() => {
      if (!active || initialResolved) return;
      const fallbackUser = auth.currentUser;
      setFirebaseUser(fallbackUser);
      if (!fallbackUser) {
        setAccountBundle(null);
        markInitialized();
        return;
      }
      setSyncError('Session took longer than expected to restore. Tap Retry Sync to continue.');
      markInitialized();
    }, AUTH_INIT_WATCHDOG_MS);

    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      window.clearTimeout(watchdogTimer);
      if (!active) return;

      const prevUid = lastAuthUidRef.current;
      const nextUid = user?.uid ?? null;
      const isAccountSwitch = Boolean(prevUid && nextUid && prevUid !== nextUid);
      const isSameUserTokenRefresh = Boolean(prevUid && nextUid && prevUid === nextUid);
      lastAuthUidRef.current = nextUid;

      setFirebaseUser(user);

      if (!user) {
        inFlightSyncRef.current = null;
        clearCachedAccountBundle();
        clearMediaCache();
        clearQueryCache();
        setAccountBundle(null);
        setSyncError(null);
        setSyncStatusMessage(null);
        markInitialized();
        return;
      }

      if (isAccountSwitch) {
        // Strictly purge previous account's in-memory and session caches on direct account switch
        inFlightSyncRef.current = null;
        clearCachedAccountBundle();
        clearMediaCache();
        clearQueryCache();
        setAccountBundle(null);
        setSyncError(null);
        setSyncStatusMessage(null);
      }

      if (isSameUserTokenRefresh) {
        setTokenRefreshSeq((seq) => seq + 1);
      }

      // Instant stale-while-revalidate hydration for returning users / reloads
      const cachedBundle = !isAccountSwitch ? readCachedAccountBundle(user.uid) : null;
      if (cachedBundle) {
        setAccountBundle(cachedBundle);
        setSyncError(null);
        markInitialized();
      }

      try {
        await syncWithBackend(user);
      } catch (err) {
        if (!active) return;
        setSyncStatusMessage(null);
        const isAuthRejection =
          err instanceof ApiRequestError && (err.status === 401 || err.status === 403);
        if (isAuthRejection) {
          // Never allow expired, invalid, revoked, or unauthorized cached identities to persist
          clearCachedAccountBundle();
          clearMediaCache();
          clearQueryCache();
          setAccountBundle(null);
          setSyncError(err.message);
        } else if (!cachedBundle) {
          const message =
            err instanceof Error
              ? err.message
              : 'Unable to synchronize your account with the server.';
          setSyncError(message);
        }
      } finally {
        markInitialized();
      }
    });

    return () => {
      active = false;
      window.clearTimeout(watchdogTimer);
      unsubscribe();
    };
  }, [syncWithBackend]);

  const apiFetch = useCallback(async <T,>(path: string, init?: RequestInit): Promise<T> => {
    const currentUser = auth.currentUser ?? firebaseUserRef.current;
    return performAuthorizedFetch<T>(currentUser, path, init);
  }, []);

  const refreshAccount = useCallback(async (): Promise<AccountBundle | null> => {
    const currentUser = auth.currentUser ?? firebaseUser;
    if (!currentUser) {
      inFlightSyncRef.current = null;
      setAccountBundle(null);
      setSyncError(null);
      setSyncStatusMessage(null);
      return null;
    }
    setSyncError(null);
    try {
      return await syncWithBackend(currentUser);
    } catch (err) {
      setSyncStatusMessage(null);
      const message =
        err instanceof Error ? err.message : 'Unable to synchronize your account with the server.';
      setSyncError(message);
      return null;
    }
  }, [firebaseUser, syncWithBackend]);

  const signInWithGoogle = useCallback(async (): Promise<AccountBundle | null> => {
    if (isCapacitorNativeRuntime()) {
      throw new Error(
        'Google Sign-In inside the native mobile app requires native OAuth setup. Please sign in with your email and password.'
      );
    }
    try {
      const credential = await signInWithPopup(auth, googleAuthProvider);
      return await syncWithBackend(credential.user);
    } catch (error) {
      if (error instanceof ApiRequestError) throw error;
      const code = (error as { code?: string } | null)?.code ?? '';
      if (
        isSameOriginAuthDomain &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment')
      ) {
        try {
          window.sessionStorage.setItem('duetbooth_google_redirect_pending', '1');
        } catch {
          // Ignore storage unavailability; redirect still proceeds
        }
        try {
          await signInWithRedirect(auth, googleAuthProvider);
          return null;
        } catch (redirectError) {
          throw new Error(formatFirebaseAuthError(redirectError));
        }
      }
      throw new Error(formatFirebaseAuthError(error));
    }
  }, [syncWithBackend]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<AccountBundle> => {
      try {
        const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
        return await syncWithBackend(credential.user);
      } catch (error) {
        if (error instanceof ApiRequestError) throw error;
        throw new Error(formatFirebaseAuthError(error));
      }
    },
    [syncWithBackend]
  );

  const registerWithEmail = useCallback(
    async (email: string, password: string): Promise<AccountBundle> => {
      try {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const bundle = await syncWithBackend(credential.user);
        if (!bundle || !bundle.account) {
          throw new ApiRequestError(
            502,
            'INVALID_API_RESPONSE',
            'Your account was created, but the backend returned an empty profile response. Tap Retry Account Setup to finish.'
          );
        }
        return bundle;
      } catch (error) {
        if (error instanceof ApiRequestError) throw error;
        throw new Error(formatFirebaseAuthError(error));
      }
    },
    [syncWithBackend]
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<void> => {
    const trimmed = email.trim();
    try {
      const response = await fetch(resolveApiUrl('/api/auth/password-reset'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });

      if (response.status === 429) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(
          body.error || 'Too many password reset requests. Please wait a few minutes and try again.'
        );
      }

      if (response.status === 400) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || 'Enter a valid email address.');
      }

      if (response.ok) {
        const body = (await response.json().catch(() => ({}))) as {
          ok?: boolean;
          delivery?: 'custom_branded' | 'fallback_client';
        };
        if (body.delivery === 'custom_branded') {
          return;
        }
      }
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.includes('Too many') || error.message.includes('valid email'))
      ) {
        throw error;
      }
      // Fall through to Firebase client SDK if the API is temporarily unreachable
    }

    try {
      const actionUrl = resolvePasswordResetContinueUrl();
      await sendPasswordResetEmail(
        auth,
        trimmed,
        actionUrl ? { url: actionUrl, handleCodeInApp: false } : undefined
      );
    } catch (error) {
      const code = (error as { code?: string } | null)?.code ?? '';
      if (code === 'auth/user-not-found') {
        return;
      }
      throw new Error(formatFirebaseAuthError(error));
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    inFlightSyncRef.current = null;
    lastAuthUidRef.current = null;
    clearCachedAccountBundle();
    clearMediaCache();
    clearQueryCache();
    await signOut(auth);
    setAccountBundle(null);
    setSyncError(null);
    setSyncStatusMessage(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      accountBundle,
      authLoading,
      syncError,
      syncStatusMessage,
      tokenRefreshSeq,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendPasswordReset,
      logout,
      refreshAccount,
      setAccountBundle,
      apiFetch,
    }),
    [
      firebaseUser,
      accountBundle,
      authLoading,
      syncError,
      syncStatusMessage,
      tokenRefreshSeq,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendPasswordReset,
      logout,
      refreshAccount,
      apiFetch,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
