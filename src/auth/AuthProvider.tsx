import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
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
import { resolveApiUrl } from '../lib/runtime-config';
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

const TOKEN_FETCH_TIMEOUT_MS = 10_000;
const API_FETCH_TIMEOUT_MS = 15_000;
const AUTH_INIT_WATCHDOG_MS = 8_000;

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
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers);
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

  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, API_FETCH_TIMEOUT_MS);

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

  return data as T;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [accountBundle, setAccountBundle] = useState<AccountBundle | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  const syncWithBackend = useCallback(async (user: FirebaseUser): Promise<AccountBundle> => {
    const bundle = await performAuthorizedFetch<AccountBundle>(user, '/api/auth/sync', {
      method: 'POST',
    });
    setAccountBundle(bundle);
    setSyncError(null);
    return bundle;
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

    // Watchdog guarantees the UI never stays permanently stuck on the loading screen
    // if browser storage or Firebase Auth initialization stalls in a restricted iframe.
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
      if (!active) return;
      setFirebaseUser(user);

      if (!user) {
        clearMediaCache();
        clearQueryCache();
        setAccountBundle(null);
        setSyncError(null);
        window.clearTimeout(watchdogTimer);
        markInitialized();
        return;
      }

      try {
        const bundle = await performAuthorizedFetch<AccountBundle>(user, '/api/auth/sync', {
          method: 'POST',
        });
        if (!active) return;
        setAccountBundle(bundle);
        setSyncError(null);
      } catch (err) {
        if (!active) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to synchronize your account with the server.';
        setSyncError(message);
      } finally {
        window.clearTimeout(watchdogTimer);
        markInitialized();
      }
    });

    return () => {
      active = false;
      window.clearTimeout(watchdogTimer);
      unsubscribe();
    };
  }, []);

  const apiFetch = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T> => {
      const currentUser = auth.currentUser ?? firebaseUser;
      return performAuthorizedFetch<T>(currentUser, path, init);
    },
    [firebaseUser]
  );

  const refreshAccount = useCallback(async (): Promise<AccountBundle | null> => {
    const currentUser = auth.currentUser ?? firebaseUser;
    if (!currentUser) {
      setAccountBundle(null);
      setSyncError(null);
      return null;
    }
    try {
      const bundle = await performAuthorizedFetch<AccountBundle>(currentUser, '/api/auth/sync', {
        method: 'POST',
      });
      setAccountBundle(bundle);
      setSyncError(null);
      return bundle;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to synchronize your account with the server.';
      setSyncError(message);
      return null;
    }
  }, [firebaseUser]);

  const signInWithGoogle = useCallback(async (): Promise<AccountBundle | null> => {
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
        return await syncWithBackend(credential.user);
      } catch (error) {
        if (error instanceof ApiRequestError) throw error;
        throw new Error(formatFirebaseAuthError(error));
      }
    },
    [syncWithBackend]
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<void> => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw new Error(formatFirebaseAuthError(error));
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    clearMediaCache();
    clearQueryCache();
    await signOut(auth);
    setAccountBundle(null);
    setSyncError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      firebaseUser,
      accountBundle,
      authLoading,
      syncError,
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
