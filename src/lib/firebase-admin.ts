import { cert, initializeApp, getApps, type ServiceAccount } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

function resolveOptionalServiceAccount(): ServiceAccount | null {
  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '').trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      const projectId =
        typeof parsed.project_id === 'string'
          ? parsed.project_id
          : typeof parsed.projectId === 'string'
            ? parsed.projectId
            : firebaseConfig.projectId;
      const clientEmail =
        typeof parsed.client_email === 'string'
          ? parsed.client_email
          : typeof parsed.clientEmail === 'string'
            ? parsed.clientEmail
            : '';
      const rawKey =
        typeof parsed.private_key === 'string'
          ? parsed.private_key
          : typeof parsed.privateKey === 'string'
            ? parsed.privateKey
            : '';
      const privateKey = rawKey.replace(/\\n/g, '\n');
      if (clientEmail && privateKey) {
        return { projectId, clientEmail, privateKey };
      }
    } catch {
      console.warn('[firebase-admin] FIREBASE_SERVICE_ACCOUNT_JSON could not be parsed; falling back to default credentials.');
    }
  }

  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL ?? '').trim();
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY ?? '').trim().replace(/\\n/g, '\n');
  if (clientEmail && privateKey) {
    return {
      projectId: (process.env.FIREBASE_PROJECT_ID ?? '').trim() || firebaseConfig.projectId,
      clientEmail,
      privateKey,
    };
  }

  return null;
}

if (!getApps().length) {
  const serviceAccount = resolveOptionalServiceAccount();
  if (serviceAccount) {
    initializeApp({
      credential: cert(serviceAccount),
      projectId: serviceAccount.projectId ?? firebaseConfig.projectId,
    });
  } else {
    initializeApp({
      projectId: firebaseConfig.projectId,
    });
  }
}

export const adminAuth = getAuth();

export class FirebaseResetEmailError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'FirebaseResetEmailError';
    this.code = code;
  }
}

/**
 * Triggers Firebase's built-in password reset email using the project's public Web API key.
 * Works on any host (including Render) without requiring FIREBASE_SERVICE_ACCOUNT_JSON.
 */
export async function sendFirebasePasswordResetEmail(
  email: string,
  continueUrl?: string
): Promise<void> {
  const apiKey = typeof firebaseConfig.apiKey === 'string' ? firebaseConfig.apiKey.trim() : '';
  if (!apiKey) {
    throw new FirebaseResetEmailError(
      'AUTH_CONFIG_MISSING',
      'Firebase web API key is not configured.'
    );
  }

  const endpoint = `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${encodeURIComponent(apiKey)}`;
  const payload: Record<string, unknown> = {
    requestType: 'PASSWORD_RESET',
    email: email.trim(),
  };
  if (continueUrl && /^https?:\/\//i.test(continueUrl)) {
    payload.continueUrl = continueUrl;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12_000),
  });

  if (response.ok) {
    return;
  }

  let firebaseErrorCode = 'AUTH_PROVIDER_ERROR';
  try {
    const body = (await response.json()) as { error?: { message?: string } };
    const rawMsg = typeof body?.error?.message === 'string' ? body.error.message.trim() : '';
    if (rawMsg) {
      firebaseErrorCode = rawMsg.split(':')[0].trim();
    }
  } catch {
    // Keep default error code
  }

  if (firebaseErrorCode === 'EMAIL_NOT_FOUND') {
    throw new FirebaseResetEmailError(
      'auth/user-not-found',
      'No Firebase authentication record was found for this email address.'
    );
  }
  if (firebaseErrorCode === 'INVALID_EMAIL') {
    throw new FirebaseResetEmailError(
      'auth/invalid-email',
      'The email address on this account is not valid for password reset.'
    );
  }
  if (firebaseErrorCode === 'TOO_MANY_ATTEMPTS_TRY_LATER' || response.status === 429) {
    throw new FirebaseResetEmailError(
      'auth/too-many-requests',
      'Too many reset emails were sent recently for this account. Please wait a few minutes and try again.'
    );
  }

  throw new FirebaseResetEmailError(
    firebaseErrorCode,
    'Unable to send a Firebase password reset email right now.'
  );
}
