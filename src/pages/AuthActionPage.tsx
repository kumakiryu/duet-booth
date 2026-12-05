import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { AuthShell } from '../components/layout/AuthShell';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Link, useRouter } from '../router/RouterProvider';
import {
  auth,
  confirmPasswordReset,
  formatFirebaseAuthError,
  verifyPasswordResetCode,
} from '../lib/firebase';

type ActionPhase = 'verifying' | 'ready' | 'completed' | 'invalid';

export function AuthActionPage() {
  const { route, navigate } = useRouter();
  const mode = route.searchParams.get('mode') || 'resetPassword';
  const oobCode = route.searchParams.get('oobCode')?.trim() || '';

  const [phase, setPhase] = useState<ActionPhase>('verifying');
  const [errorMessage, setErrorMessage] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    if (mode !== 'resetPassword' || !oobCode) {
      setPhase('invalid');
      setErrorMessage(
        'This password reset link is incomplete or unsupported. Request a fresh reset link from the sign-in screen.'
      );
      return;
    }

    setPhase('verifying');
    setErrorMessage('');

    // Verify the reset code without displaying the account email address on screen
    verifyPasswordResetCode(auth, oobCode)
      .then(() => {
        if (!active) return;
        setPhase('ready');
      })
      .catch((error) => {
        if (!active) return;
        setPhase('invalid');
        setErrorMessage(formatFirebaseAuthError(error));
      });

    return () => {
      active = false;
    };
  }, [mode, oobCode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (newPassword.length < 8) {
      setErrorMessage('Choose a password with at least 8 characters.');
      return;
    }
    if (!/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setErrorMessage('Include at least one letter and one number in your new password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match. Re-enter both fields.');
      return;
    }

    setSubmitting(true);
    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
      setPhase('completed');
    } catch (error) {
      setErrorMessage(formatFirebaseAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Reset your duet-booth password"
      subtitle="Choose a new password for your account. Your email address stays hidden on this screen."
    >
      {phase === 'verifying' ? (
        <div className="py-8 flex flex-col items-center text-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-accent" aria-hidden="true" />
          <p className="text-sm text-muted">Verifying your duet-booth reset link…</p>
        </div>
      ) : null}

      {phase === 'invalid' ? (
        <div className="space-y-5">
          <Alert tone="danger" title="Reset link unavailable">
            {errorMessage}
          </Alert>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={() => navigate('/login')}>
              Back to Sign In
            </Button>
            <Link to="/" className="text-sm font-medium text-muted hover:text-ink">
              Return home
            </Link>
          </div>
        </div>
      ) : null}

      {phase === 'ready' ? (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-3">
            <div className="relative">
              <Input
                label="New password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters (letters + numbers)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={submitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-[34px] text-muted hover:text-ink p-1 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <Input
              label="Confirm new password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={submitting}
            />
          </div>

          {errorMessage ? (
            <Alert tone="danger" title="Could not update password">
              {errorMessage}
            </Alert>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            loading={submitting}
            icon={<KeyRound className="w-4 h-4" />}
          >
            Save New Password
          </Button>

          <div className="pt-1 text-center text-sm text-muted">
            <Link to="/login" className="font-medium text-ink underline underline-offset-4">
              Back to Sign In
            </Link>
          </div>
        </form>
      ) : null}

      {phase === 'completed' ? (
        <div className="space-y-5">
          <Alert tone="success" title="Password updated">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Your duet-booth password has been changed. You can now sign in with your new
                password.
              </span>
            </div>
          </Alert>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => navigate('/login')}
          >
            Sign In to duet-booth
          </Button>
        </div>
      ) : null}
    </AuthShell>
  );
}
