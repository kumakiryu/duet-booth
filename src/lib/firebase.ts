import { initializeApp, getApps } from 'firebase/app';
import {
  initializeAuth,
  getAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
  confirmPasswordReset,
  signOut,
  type Auth,
  type AuthError,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { isCapacitorNativeRuntime, resolveFirebaseAuthDomain } from './runtime-config';

const effectiveAuthDomain = resolveFirebaseAuthDomain(firebaseConfig.authDomain);

export const isSameOriginAuthDomain =
  typeof window !== 'undefined' &&
  Boolean(window.location?.host) &&
  effectiveAuthDomain.toLowerCase() === window.location.host.toLowerCase();

const isEmbeddedIframe = (() => {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

const isNativeWebView = isCapacitorNativeRuntime();

const app = getApps().length
  ? getApps()[0]
  : initializeApp({
      ...firebaseConfig,
      authDomain: effectiveAuthDomain,
    });

function createResilientAuth(): Auth {
  try {
    if (isNativeWebView) {
      return initializeAuth(app, {
        persistence: [browserLocalPersistence, browserSessionPersistence, inMemoryPersistence],
      });
    }
    return initializeAuth(app, {
      persistence: isEmbeddedIframe
        ? [browserLocalPersistence, browserSessionPersistence, inMemoryPersistence]
        : [
            indexedDBLocalPersistence,
            browserLocalPersistence,
            browserSessionPersistence,
            inMemoryPersistence,
          ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(app);
  }
}

export const auth = createResilientAuth();
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

export {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  verifyPasswordResetCode,
  confirmPasswordReset,
  signOut,
};

/**
 * Translates Firebase Auth error codes into clear, actionable studio messages
 * without exposing raw internal stack traces.
 */
export function formatFirebaseAuthError(error: unknown): string {
  const code = (error as Partial<AuthError> | null)?.code ?? '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before finishing. Try again when ready.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open. Finish that prompt or try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in window. Allow popups in Chrome/Safari or sign in with Email & Password.';
    case 'auth/redirect-cancelled-by-user':
      return 'Google sign-in was canceled before finishing. Try again when ready.';
    case 'auth/missing-initial-state':
      return 'Your browser cleared temporary sign-in storage. Retry in a standard Chrome or Safari tab (outside Incognito or in-app browsers).';
    case 'auth/operation-not-supported-in-this-environment':
      return 'This browser environment restricts sign-in windows. Open DuetBooth directly in Chrome or Safari and try again.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email or password is incorrect. Check your credentials or reset your password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Choose a stronger password (at least 8 characters with letters and numbers).';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes before trying again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in the Firebase Console for this project. Enable Email/Password in Firebase Auth settings, or sign in with Google.';
    case 'auth/unauthorized-domain': {
      const host =
        typeof window !== 'undefined' && window.location?.hostname
          ? window.location.hostname
          : 'this domain';
      return `Google Sign-In is blocked because "${host}" is not in Firebase Authentication → Settings → Authorized domains for project "${firebaseConfig.projectId}". Add this domain in the Firebase Console and retry.`;
    }
    case 'auth/expired-action-code':
      return 'This password reset link has expired. Request a fresh link from the sign-in screen.';
    case 'auth/invalid-action-code':
      return 'This password reset link is invalid or has already been used. Request a fresh link to continue.';
    case 'auth/network-request-failed':
      return 'Network error while reaching authentication servers. Check your connection and retry.';
    default:
      return error instanceof Error && error.message
        ? error.message
        : 'Unable to complete authentication right now. Please try again.';
  }
}
