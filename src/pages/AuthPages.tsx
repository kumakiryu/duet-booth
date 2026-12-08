import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, CheckCircle2, Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { AuthShell } from '../components/layout/AuthShell';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Switch } from '../components/ui/Switch';
import { Modal } from '../components/ui/Modal';
import { Surface } from '../components/ui/Surface';
import { useToast } from '../components/ui/Toast';
import { Link, useRouter } from '../router/RouterProvider';
import { resolveApiUrl } from '../lib/runtime-config';
import { isNativeApp } from '../lib/native-bridge';
import {
  ApiRequestError,
  BOOTH_MODE_LABELS,
  CONNECTION_INTENT_LABELS,
  useAuth,
  type AccountBundle,
  type InterestCatalogItem,
} from '../auth/AuthProvider';
import {
  DEFAULT_PROFILE_VISIBILITY,
  MAX_INTERESTS,
  MIN_INTERESTS,
  VALID_BOOTH_MODES,
  VALID_CONNECTION_INTENTS,
  evaluateAgeEligibility,
  validateBio,
  validateDisplayName,
  validateUsername,
  type BoothModeId,
  type ConnectionIntent,
  type InvitePolicy,
  type OnlineStatusVisibility,
  type ProfileVisibility,
} from '../lib/validation';

function destinationForBundle(bundle: AccountBundle): string {
  if (bundle.account.ageVerificationStatus === 'underage_blocked') {
    return '/onboarding';
  }
  return bundle.account.onboardingCompleted ? '/home' : '/onboarding';
}

export function LoginPage() {
  const { navigate } = useRouter();
  const { pushToast } = useToast();
  const {
    firebaseUser,
    accountBundle,
    syncError,
    signInWithGoogle,
    signInWithEmail,
    sendPasswordReset,
    logout,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Password recovery modal state
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (syncError && !formError) {
      setFormError(syncError);
    }
  }, [syncError, formError]);

  useEffect(() => {
    if (!firebaseUser || !accountBundle) return;
    let pending = false;
    try {
      pending = window.sessionStorage.getItem('duetbooth_google_redirect_pending') === '1';
      if (pending) {
        window.sessionStorage.removeItem('duetbooth_google_redirect_pending');
      }
    } catch {
      pending = false;
    }
    if (pending) {
      navigate(destinationForBundle(accountBundle));
    }
  }, [firebaseUser, accountBundle, navigate]);

  const handleGoogleSignIn = async () => {
    setFormError('');
    setGoogleLoading(true);
    try {
      const bundle = await signInWithGoogle();
      if (!bundle) {
        return;
      }
      pushToast({
        tone: 'success',
        title: 'Signed in with Google',
        description: bundle.profile
          ? `Welcome back, ${bundle.profile.displayName}.`
          : 'Finish setting up your profile to enter the studio.',
      });
      navigate(destinationForBundle(bundle));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    let valid = true;
    if (!email.trim() || !email.includes('@')) {
      setEmailError('Enter a valid email address.');
      valid = false;
    } else {
      setEmailError('');
    }
    if (password.length < 6) {
      setPasswordError('Enter your password (at least 6 characters).');
      valid = false;
    } else {
      setPasswordError('');
    }
    if (!valid) return;

    setSubmitting(true);
    try {
      const bundle = await signInWithEmail(email, password);
      pushToast({
        tone: 'success',
        title: 'Signed in',
        description: bundle.profile
          ? `Welcome back, ${bundle.profile.displayName}.`
          : 'Complete your profile setup to activate your account.',
      });
      navigate(destinationForBundle(bundle));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to sign in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async (e: FormEvent) => {
    e.preventDefault();
    setResetMessage(null);
    const targetEmail = resetEmail.trim();
    if (!targetEmail || !targetEmail.includes('@')) {
      setResetMessage({ tone: 'danger', text: 'Enter the email address linked to your account.' });
      return;
    }

    setResetLoading(true);
    try {
      await sendPasswordReset(targetEmail);
      setResetMessage({
        tone: 'success',
        text: 'If an email/password account exists for that address, a password reset link has been sent.',
      });
    } catch (err) {
      setResetMessage({
        tone: 'danger',
        text: err instanceof Error ? err.message : 'Unable to send reset email right now.',
      });
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign in to DuetBooth"
      subtitle="Access your studio profile, privacy controls, and live photobooth workspace."
    >
      <div className="space-y-5">
        {firebaseUser && accountBundle ? (
          <Alert tone="info" title="You are already signed in">
            <div className="space-y-3">
              <p>
                Signed in as{' '}
                <span className="font-medium text-ink">
                  {accountBundle.profile
                    ? `${accountBundle.profile.displayName} (@${accountBundle.profile.username})`
                    : accountBundle.account.email}
                </span>
                .
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => navigate(destinationForBundle(accountBundle))}
                >
                  {accountBundle.account.onboardingCompleted
                    ? 'Open Studio Workspace'
                    : 'Continue Onboarding'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await logout();
                    pushToast({ tone: 'info', title: 'Signed out' });
                  }}
                >
                  Sign Out
                </Button>
              </div>
            </div>
          </Alert>
        ) : null}

        {!isNativeApp() ? (
          <>
            <Button
              variant="secondary"
              size="lg"
              className="w-full"
              loading={googleLoading}
              disabled={submitting}
              onClick={handleGoogleSignIn}
            >
              Continue with Google
            </Button>

            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-hairline" />
              <span className="px-3 text-xs text-muted">or sign in with email</span>
              <div className="flex-1 border-t border-hairline" />
            </div>
          </>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={emailError}
            disabled={submitting || googleLoading}
          />
          <div className="space-y-1.5">
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={passwordError}
              disabled={submitting || googleLoading}
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setResetMessage(null);
                  setResetOpen(true);
                }}
                className="text-xs font-medium text-muted hover:text-ink underline underline-offset-4 cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
          </div>

          {formError ? (
            <Alert tone="danger" title="Sign-in failed">
              {formError}
            </Alert>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            loading={submitting}
            disabled={googleLoading}
          >
            Sign In
          </Button>
        </form>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span>
            New to DuetBooth?{' '}
            <Link to="/register" className="font-medium text-ink underline underline-offset-4">
              Create an account
            </Link>
          </span>
          <Link to="/" className="font-medium text-muted hover:text-ink">
            Back to overview
          </Link>
        </div>

        <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted">
          <Link to="/privacy" className="hover:text-ink transition-colors">
            Privacy Policy
          </Link>
          <Link to="/child-safety" className="hover:text-ink transition-colors">
            Child Safety
          </Link>
          <Link to="/support" className="hover:text-ink transition-colors">
            Support
          </Link>
        </div>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset your DuetBooth password"
        description="Enter your account email and we'll send a DuetBooth password reset link."
      >
        <form onSubmit={handlePasswordReset} noValidate className="space-y-4">
          <Input
            label="Account email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            disabled={resetLoading}
          />
          {resetMessage ? (
            <Alert
              tone={resetMessage.tone}
              title={resetMessage.tone === 'success' ? 'Recovery link requested' : 'Check your email'}
            >
              {resetMessage.text}
            </Alert>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setResetOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="primary" loading={resetLoading}>
              Send Reset Email
            </Button>
          </div>
        </form>
      </Modal>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { navigate } = useRouter();
  const { pushToast } = useToast();
  const {
    firebaseUser,
    accountBundle,
    syncError,
    signInWithGoogle,
    registerWithEmail,
    refreshAccount,
    logout,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmAdult, setConfirmAdult] = useState(false);
  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
    adult?: string;
  }>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [retryingSync, setRetryingSync] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (syncError && !formError) {
      setFormError(syncError);
    }
  }, [syncError, formError]);

  useEffect(() => {
    if (!firebaseUser || !accountBundle) return;
    let pending = false;
    try {
      pending = window.sessionStorage.getItem('duetbooth_google_redirect_pending') === '1';
      if (pending) {
        window.sessionStorage.removeItem('duetbooth_google_redirect_pending');
      }
    } catch {
      pending = false;
    }
    if (pending) {
      navigate(destinationForBundle(accountBundle));
    }
  }, [firebaseUser, accountBundle, navigate]);

  const handleGoogleSignUp = async () => {
    setFormError('');
    setGoogleLoading(true);
    try {
      const bundle = await signInWithGoogle();
      if (!bundle) {
        return;
      }
      pushToast({
        tone: 'success',
        title: 'Google account connected',
        description: bundle.account.onboardingCompleted
          ? 'Welcome back to DuetBooth.'
          : 'Complete your profile setup next.',
      });
      navigate(destinationForBundle(bundle));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to connect Google account.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const nextErrors: {
      email?: string;
      password?: string;
      confirmPassword?: string;
      adult?: string;
    } = {};

    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (password.length < 8) {
      nextErrors.password = 'Use at least 8 characters for account security.';
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    if (!confirmAdult) {
      nextErrors.adult = 'Please agree to DuetBooth community and privacy standards to continue.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const bundle = await registerWithEmail(email, password);
      if (!bundle?.account) {
        setFormError(
          'Your login was created, but the server could not sync your profile yet. Tap Finish Account Setup below.'
        );
        return;
      }
      pushToast({
        tone: 'success',
        title: 'Account created',
        description: 'Complete your studio profile to begin.',
      });
      navigate(destinationForBundle(bundle));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create your account right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your DuetBooth account"
      subtitle={
        isNativeApp()
          ? 'Create your account with Email and Password, then personalize your profile and interests.'
          : 'Start with Google Sign-In or Email and Password, then personalize your profile and interests.'
      }
    >
      <div className="space-y-5">
        {firebaseUser && accountBundle ? (
          <Alert tone="info" title="You are already signed in">
            <div className="space-y-3">
              <p>
                Signed in as{' '}
                <span className="font-medium text-ink">
                  {accountBundle.profile
                    ? `${accountBundle.profile.displayName} (@${accountBundle.profile.username})`
                    : accountBundle.account.email}
                </span>
                .
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => navigate(destinationForBundle(accountBundle))}
                >
                  {accountBundle.account.onboardingCompleted
                    ? 'Open Studio Workspace'
                    : 'Continue Onboarding'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await logout();
                    setFormError('');
                    pushToast({ tone: 'info', title: 'Signed out' });
                  }}
                >
                  Sign Out
                </Button>
              </div>
            </div>
          </Alert>
        ) : firebaseUser && !accountBundle ? (
          <Alert tone="warning" title="Account created — finish server sync">
            <div className="space-y-3">
              <p>
                Your login for <span className="font-medium text-ink">{firebaseUser.email}</span>{' '}
                is signed in, but syncing with the DuetBooth server did not finish yet.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="primary"
                  loading={retryingSync}
                  onClick={async () => {
                    setRetryingSync(true);
                    setFormError('');
                    try {
                      const synced = await refreshAccount();
                      if (synced?.account) {
                        navigate(destinationForBundle(synced));
                      }
                    } finally {
                      setRetryingSync(false);
                    }
                  }}
                >
                  Finish Account Setup
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={retryingSync}
                  onClick={async () => {
                    await logout();
                    setFormError('');
                  }}
                >
                  Sign Out
                </Button>
              </div>
            </div>
          </Alert>
        ) : null}

        {!isNativeApp() ? (
          <>
            <Button
              variant="secondary"
              size="lg"
              className="w-full"
              loading={googleLoading}
              disabled={submitting}
              onClick={handleGoogleSignUp}
            >
              Sign up with Google
            </Button>

            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-hairline" />
              <span className="px-3 text-xs text-muted">or register with email</span>
              <div className="flex-1 border-t border-hairline" />
            </div>
          </>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            disabled={submitting || googleLoading}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="Minimum 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            disabled={submitting || googleLoading}
          />
          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={errors.confirmPassword}
            disabled={submitting || googleLoading}
          />

          <div className="space-y-1">
            <label className="flex items-start gap-2.5 text-sm text-ink-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={confirmAdult}
                onChange={(e) => setConfirmAdult(e.target.checked)}
                disabled={submitting || googleLoading}
                className="mt-1 h-4 w-4 rounded border-hairline-strong accent-shutter"
              />
              <span>
                I agree to DuetBooth&apos;s community guidelines, mutual-consent rules, and privacy
                standards.
              </span>
            </label>
            {errors.adult ? (
              <p role="alert" className="text-xs text-danger pl-6">
                {errors.adult}
              </p>
            ) : null}
          </div>

          {formError ? (
            <Alert tone="danger" title="Registration failed">
              {formError}
            </Alert>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            loading={submitting}
            disabled={googleLoading}
          >
            Create Account &amp; Continue
          </Button>
        </form>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span>
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-ink underline underline-offset-4">
              Sign in
            </Link>
          </span>
          <Link to="/" className="font-medium text-muted hover:text-ink">
            Back to overview
          </Link>
        </div>

        <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted">
          <Link to="/privacy" className="hover:text-ink transition-colors">
            Privacy Policy
          </Link>
          <Link to="/child-safety" className="hover:text-ink transition-colors">
            Child Safety (18+)
          </Link>
          <Link to="/support" className="hover:text-ink transition-colors">
            Support
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

const STEP_LABELS = ['01 Birthday', '02 Profile', '03 Interests', '04 Privacy'] as const;

export function OnboardingPage() {
  const { navigate } = useRouter();
  const { pushToast } = useToast();
  const {
    firebaseUser,
    accountBundle,
    authLoading,
    apiFetch,
    setAccountBundle,
    refreshAccount,
    logout,
  } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: 18+ DOB
  const [dob, setDob] = useState('');
  const [dobError, setDobError] = useState('');

  // Step 2: Public Profile Identity
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [connectionIntent, setConnectionIntent] = useState<ConnectionIntent>('creative_hangout');
  const [preferredBoothModes, setPreferredBoothModes] = useState<BoothModeId[]>([
    'classic_two_panel',
    'four_frame_strip',
  ]);
  const [usernameStatus, setUsernameStatus] = useState<{
    state: 'idle' | 'checking' | 'available' | 'unavailable';
    message?: string;
  }>({ state: 'idle' });
  const [step2Error, setStep2Error] = useState('');

  // Step 3: Interests
  const [catalog, setCatalog] = useState<InterestCatalogItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState('');
  const [selectedInterestIds, setSelectedInterestIds] = useState<string[]>([]);

  // Step 4: Privacy defaults
  const [profileVisibility, setProfileVisibility] =
    useState<ProfileVisibility>(DEFAULT_PROFILE_VISIBILITY);
  const [showOnlineStatus, setShowOnlineStatus] =
    useState<OnlineStatusVisibility>('connections_only');
  const [allowSessionInvitesFrom, setAllowSessionInvitesFrom] =
    useState<InvitePolicy>('connections_only');
  const [defaultMicMuted, setDefaultMicMuted] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Pre-fill display name from Firebase Google profile if available
  useEffect(() => {
    if (firebaseUser?.displayName && !displayName) {
      setDisplayName(firebaseUser.displayName.slice(0, 50));
    }
  }, [firebaseUser, displayName]);

  // Fetch curated interests catalog from Cloud SQL
  useEffect(() => {
    let active = true;
    setCatalogLoading(true);
    fetch(resolveApiUrl('/api/interests'))
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load interests catalog.');
        const data = (await res.json()) as { interests: InterestCatalogItem[] };
        if (active) {
          setCatalog(data.interests ?? []);
          setCatalogError('');
        }
      })
      .catch((err) => {
        if (active) {
          setCatalogError(err instanceof Error ? err.message : 'Unable to load interests.');
        }
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Live debounced @username availability check against Cloud SQL
  useEffect(() => {
    if (!firebaseUser) return;
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameStatus({ state: 'idle' });
      return;
    }

    const localCheck = validateUsername(trimmed);
    if (!localCheck.valid) {
      setUsernameStatus({ state: 'unavailable', message: localCheck.error });
      return;
    }

    let cancelled = false;
    setUsernameStatus({ state: 'checking', message: 'Checking handle availability...' });
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiFetch<{ available: boolean; normalized: string; reason?: string }>(
          `/api/usernames/check?username=${encodeURIComponent(localCheck.normalized)}`
        );
        if (cancelled) return;
        if (res.available) {
          setUsernameStatus({
            state: 'available',
            message: `@${res.normalized} is available.`,
          });
        } else {
          setUsernameStatus({
            state: 'unavailable',
            message: res.reason ?? 'This username is already taken.',
          });
        }
      } catch {
        if (!cancelled) {
          setUsernameStatus({ state: 'idle' });
        }
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [username, firebaseUser, apiFetch]);

  const groupedInterests = useMemo(() => {
    const map = new Map<string, InterestCatalogItem[]>();
    for (const item of catalog) {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }
    return Array.from(map.entries());
  }, [catalog]);

  if (authLoading) {
    return (
      <AuthShell title="Account onboarding" subtitle="Loading your authentication status...">
        <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          <span>Syncing with DuetBooth servers...</span>
        </div>
      </AuthShell>
    );
  }

  if (!firebaseUser) {
    return (
      <AuthShell
        title="Sign in to begin setup"
        subtitle="Create or sign in to set up your studio profile, interests, and privacy settings."
      >
        <div className="space-y-4">
          <Alert tone="info" title="Sign in required">
            Sign in first so we can save your profile, interests, and privacy settings.
          </Alert>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => navigate('/register')}>
              Create Account
            </Button>
            <Button variant="secondary" onClick={() => navigate('/login')}>
              Sign In
            </Button>
          </div>
        </div>
      </AuthShell>
    );
  }

  if (accountBundle?.account.ageVerificationStatus === 'underage_blocked') {
    return (
      <AuthShell
        title="Access Restricted"
        subtitle="This account does not meet the eligibility requirement for DuetBooth."
      >
        <div className="space-y-5">
          <Alert tone="danger" title="Account restricted">
            This account does not meet our age eligibility requirement. Access to discovery,
            connections, and photobooth rooms is unavailable.
          </Alert>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              icon={<LogOut className="w-4 h-4" />}
              onClick={async () => {
                await logout();
                navigate('/');
              }}
            >
              Sign Out
            </Button>
            <Button variant="ghost" onClick={() => navigate('/settings')}>
              Delete Account in Settings
            </Button>
          </div>
        </div>
      </AuthShell>
    );
  }

  if (accountBundle?.account.onboardingCompleted) {
    return (
      <AuthShell
        title="Your studio profile is active"
        subtitle={`Signed in as ${accountBundle.profile?.displayName ?? 'Member'} (@${accountBundle.profile?.username ?? ''}).`}
      >
        <div className="space-y-5">
          <Alert tone="success" title="Setup complete">
            Your handle, interests, and privacy preferences are saved. You can update them anytime.
          </Alert>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => navigate('/home')}>
              Open Studio Workspace
            </Button>
            <Button variant="secondary" onClick={() => navigate('/profile')}>
              Edit Profile
            </Button>
          </div>
        </div>
      </AuthShell>
    );
  }

  const toggleBoothMode = (mode: BoothModeId) => {
    setPreferredBoothModes((prev) => {
      if (prev.includes(mode)) {
        return prev.filter((m) => m !== mode);
      }
      if (prev.length >= 4) return prev;
      return [...prev, mode];
    });
  };

  const toggleInterest = (id: string) => {
    setSelectedInterestIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= MAX_INTERESTS) return prev;
      return [...prev, id];
    });
  };

  const handleStep1Next = async () => {
    setDobError('');
    const check = evaluateAgeEligibility(dob);
    if (!check.valid) {
      setDobError(check.error ?? 'Enter a valid date of birth.');
      return;
    }

    // If user enters an underage DOB, submit immediately to the server so the backend
    // enforces and persists the 18+ restriction authoritatively.
    if (!check.eligible18Plus) {
      setSubmitting(true);
      try {
        await apiFetch('/api/onboarding', {
          method: 'POST',
          body: JSON.stringify({ dateOfBirth: check.normalizedDob }),
        });
      } catch (err) {
        if (err instanceof ApiRequestError && err.code === 'UNDERAGE_BLOCKED') {
          await refreshAccount();
          return;
        }
        setDobError(err instanceof Error ? err.message : 'Unable to verify your birthday.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setStep(2);
  };

  const handleStep2Next = () => {
    setStep2Error('');
    const nameCheck = validateDisplayName(displayName);
    if (!nameCheck.valid) {
      setStep2Error(nameCheck.error ?? 'Enter a valid display name.');
      return;
    }
    const userCheck = validateUsername(username);
    if (!userCheck.valid) {
      setStep2Error(userCheck.error ?? 'Enter a valid username.');
      return;
    }
    if (usernameStatus.state === 'unavailable') {
      setStep2Error(usernameStatus.message ?? 'Choose an available username.');
      return;
    }
    const bioCheck = validateBio(bio);
    if (!bioCheck.valid) {
      setStep2Error(bioCheck.error ?? 'Bio must be 280 characters or fewer.');
      return;
    }
    setStep(3);
  };

  const handleStep3Next = () => {
    if (selectedInterestIds.length < MIN_INTERESTS || selectedInterestIds.length > MAX_INTERESTS) {
      return;
    }
    setStep(4);
  };

  const handleFinalSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      const bundle = await apiFetch<AccountBundle>('/api/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          dateOfBirth: dob,
          username,
          displayName,
          bio,
          connectionIntent,
          preferredBoothModes,
          interestIds: selectedInterestIds,
          privacy: {
            profileVisibility,
            showOnlineStatus,
            allowSessionInvitesFrom,
            defaultMicMuted,
          },
        }),
      });
      setAccountBundle(bundle);
      pushToast({
        tone: 'success',
        title: 'Welcome to DuetBooth',
        description: `You're all set as @${bundle.profile?.username ?? ''}.`,
      });
      navigate('/home');
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === 'UNDERAGE_BLOCKED') {
        await refreshAccount();
        return;
      }
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to save onboarding details right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Complete your setup"
      subtitle="Enter your birthday, reserve your @username, pick your interests, and choose your privacy settings."
    >
      <div className="space-y-6">
        {/* Step Progress Strip */}
        <ol className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono border-b border-hairline pb-3">
          {STEP_LABELS.map((label, idx) => {
            const stepNum = (idx + 1) as 1 | 2 | 3 | 4;
            const isActive = step === stepNum;
            const isDone = step > stepNum;
            return (
              <li
                key={label}
                className={
                  isActive
                    ? 'text-ink font-semibold'
                    : isDone
                      ? 'text-consent'
                      : 'text-muted'
                }
              >
                {label}
              </li>
            );
          })}
        </ol>

        {/* STEP 1: BIRTHDAY */}
        {step === 1 ? (
          <div className="space-y-4">
            <Input
              label="Date of birth (strictly private)"
              type="date"
              value={dob}
              onChange={(e) => {
                setDob(e.target.value);
                setDobError('');
              }}
              error={dobError}
              helperText="Used only to verify account eligibility. Never shown to other members."
            />
            <Surface tone="subtle" padding="sm" className="flex items-start gap-2.5 text-xs text-muted">
              <ShieldAlert className="w-4 h-4 text-ink shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Your birthday stays completely private and is never displayed on your profile.
              </span>
            </Surface>
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await logout();
                  navigate('/');
                }}
              >
                Sign Out
              </Button>
              <Button variant="primary" loading={submitting} onClick={handleStep1Next}>
                Continue
              </Button>
            </div>
          </div>
        ) : null}

        {/* STEP 2: PUBLIC PROFILE */}
        {step === 2 ? (
          <div className="space-y-4">
            <Input
              label="Display name"
              type="text"
              placeholder="Alex Rivera"
              maxLength={50}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
            <div className="space-y-1">
              <Input
                label="Unique @username"
                type="text"
                placeholder="alex_film"
                maxLength={24}
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/^@+/, ''))}
                helperText="3–24 lowercase letters, numbers, or underscores."
              />
              {usernameStatus.state === 'checking' ? (
                <p className="text-xs text-muted flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>{usernameStatus.message}</span>
                </p>
              ) : null}
              {usernameStatus.state === 'available' ? (
                <p className="text-xs text-consent flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{usernameStatus.message}</span>
                </p>
              ) : null}
              {usernameStatus.state === 'unavailable' ? (
                <p role="alert" className="text-xs text-danger">
                  {usernameStatus.message}
                </p>
              ) : null}
            </div>

            <Textarea
              label="Personal introduction (optional)"
              placeholder="Analog 35mm portraits, late-night coffee, and studio photostrips..."
              maxLength={280}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              helperText={`${bio.trim().length} / 280 characters`}
            />

            <Select
              label="Connection intent"
              value={connectionIntent}
              onChange={(e) => setConnectionIntent(e.target.value as ConnectionIntent)}
              options={VALID_CONNECTION_INTENTS.map((intent) => ({
                value: intent,
                label: CONNECTION_INTENT_LABELS[intent],
              }))}
            />

            <div className="space-y-2">
              <p className="text-sm font-medium text-ink">
                Preferred photobooth layouts{' '}
                <span className="text-xs font-normal text-muted">
                  ({preferredBoothModes.length}/4)
                </span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                {VALID_BOOTH_MODES.map((mode) => {
                  const selected = preferredBoothModes.includes(mode);
                  return (
                    <button
                      key={mode}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleBoothMode(mode)}
                      className={[
                        'px-3 py-2 rounded-lg text-left text-xs font-medium border transition-colors duration-150 cursor-pointer flex items-center justify-between gap-2',
                        selected
                          ? 'bg-subtle border-shutter text-ink'
                          : 'bg-surface border-hairline text-muted hover:text-ink hover:border-hairline-strong',
                      ].join(' ')}
                    >
                      <span className="truncate">{BOOTH_MODE_LABELS[mode]}</span>
                      {selected ? <Check className="w-3.5 h-3.5 text-shutter shrink-0" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {step2Error ? (
              <Alert tone="danger" title="Check your profile details">
                {step2Error}
              </Alert>
            ) : null}

            <div className="flex items-center justify-between pt-2">
              <Button variant="ghost" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button variant="primary" onClick={handleStep2Next}>
                Continue to Interests
              </Button>
            </div>
          </div>
        ) : null}

        {/* STEP 3: INTERESTS */}
        {step === 3 ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-ink">Pick your shared sparks</p>
              <span className="text-xs font-mono text-muted">
                {selectedInterestIds.length} / {MAX_INTERESTS} (min {MIN_INTERESTS})
              </span>
            </div>

            {catalogLoading ? (
              <div className="py-6 flex items-center gap-2 text-sm text-muted">
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Loading interests...</span>
              </div>
            ) : catalogError ? (
              <Alert tone="danger" title="Could not load interests">
                {catalogError}
              </Alert>
            ) : (
              <div className="max-h-72 overflow-y-auto pr-1 space-y-4">
                {groupedInterests.map(([category, items]) => (
                  <div key={category} className="space-y-2">
                    <p className="text-xs font-mono uppercase tracking-wide text-muted">
                      {category}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {items.map((item) => {
                        const selected = selectedInterestIds.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleInterest(item.id)}
                            className={[
                              'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 cursor-pointer inline-flex items-center gap-1.5',
                              selected
                                ? 'bg-shutter text-shutter-ink border-transparent'
                                : 'bg-surface text-ink-secondary border-hairline-strong hover:border-ink',
                            ].join(' ')}
                          >
                            {selected ? <Check className="w-3 h-3 shrink-0" /> : null}
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <Button variant="ghost" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button
                variant="primary"
                disabled={selectedInterestIds.length < MIN_INTERESTS}
                onClick={handleStep3Next}
              >
                Continue to Privacy
              </Button>
            </div>
          </div>
        ) : null}

        {/* STEP 4: PRIVACY & COMPLETE */}
        {step === 4 ? (
          <form onSubmit={handleFinalSubmit} className="space-y-4">
            <Select
              label="Profile visibility"
              value={profileVisibility}
              onChange={(e) => setProfileVisibility(e.target.value as ProfileVisibility)}
              helperText="Your profile appears in Discover by default so other members can find and connect with you."
              options={[
                { value: 'eligible_discovery', label: 'Everyone in Discover (Default)' },
                { value: 'connections_only', label: 'Mutual Connections Only' },
                { value: 'hidden', label: 'Hidden from Discovery' },
              ]}
            />
            <Select
              label="Online presence indicator"
              value={showOnlineStatus}
              onChange={(e) => setShowOnlineStatus(e.target.value as OnlineStatusVisibility)}
              options={[
                { value: 'connections_only', label: 'Mutual Connections Only (Default)' },
                { value: 'everyone_eligible', label: 'All Members' },
                { value: 'nobody', label: 'Hidden from Everyone' },
              ]}
            />
            <Select
              label="Who can send photobooth invitations"
              value={allowSessionInvitesFrom}
              onChange={(e) => setAllowSessionInvitesFrom(e.target.value as InvitePolicy)}
              options={[
                { value: 'connections_only', label: 'Mutual Connections Only (Default)' },
                { value: 'compatible_matches', label: 'Compatible Matches' },
              ]}
            />
            <Switch
              label="Start photobooth sessions with microphone muted"
              description="You explicitly choose when to unmute in every session."
              checked={defaultMicMuted}
              onChange={setDefaultMicMuted}
            />

            {submitError ? (
              <Alert tone="danger" title="Could not finish onboarding">
                {submitError}
              </Alert>
            ) : null}

            <div className="flex items-center justify-between pt-2">
              <Button variant="ghost" disabled={submitting} onClick={() => setStep(3)}>
                Back
              </Button>
              <Button type="submit" variant="primary" loading={submitting}>
                Activate Studio Account
              </Button>
            </div>
          </form>
        ) : null}
      </div>
    </AuthShell>
  );
}
