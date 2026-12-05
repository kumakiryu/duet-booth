import { Suspense, lazy, useState } from 'react';
import { Lock, LogOut, ShieldAlert, UserCheck } from 'lucide-react';
import { useRouter } from './router/RouterProvider';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/feedback/ErrorBoundary';
import { PageLoadingFallback } from './components/ui/Skeleton';
import { EmptyState } from './components/ui/EmptyState';
import { Button } from './components/ui/Button';
import { Alert } from './components/ui/Alert';
import { OfflineIndicator } from './components/pwa/OfflineIndicator';
const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const LoginPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.RegisterPage }))
);
const OnboardingPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.OnboardingPage }))
);
const AuthActionPage = lazy(() =>
  import('./pages/AuthActionPage').then((m) => ({ default: m.AuthActionPage }))
);
const HomePage = lazy(() =>
  import('./pages/HomePage').then((m) => ({ default: m.HomePage }))
);
const DiscoverPage = lazy(() =>
  import('./pages/DiscoverPage').then((m) => ({ default: m.DiscoverPage }))
);
const RandomMatchPage = lazy(() =>
  import('./pages/RandomMatchPage').then((m) => ({ default: m.RandomMatchPage }))
);
const ConnectionsPage = lazy(() =>
  import('./pages/ConnectionsPages').then((m) => ({ default: m.ConnectionsPage }))
);
const ConnectionRequestsPage = lazy(() =>
  import('./pages/ConnectionsPages').then((m) => ({ default: m.ConnectionRequestsPage }))
);
const CameraSetupPage = lazy(() =>
  import('./pages/PhotoboothPages').then((m) => ({ default: m.CameraSetupPage }))
);
const PhotoboothHubPage = lazy(() =>
  import('./pages/PhotoboothPages').then((m) => ({ default: m.PhotoboothHubPage }))
);
const PhotoboothLivePage = lazy(() =>
  import('./pages/PhotoboothPages').then((m) => ({ default: m.PhotoboothLivePage }))
);
const GalleryPage = lazy(() =>
  import('./pages/GalleryPage').then((m) => ({ default: m.GalleryPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const PrivacyCenterPage = lazy(() =>
  import('./pages/SettingsPages').then((m) => ({ default: m.PrivacyCenterPage }))
);
const SafetyCenterPage = lazy(() =>
  import('./pages/SettingsPages').then((m) => ({ default: m.SafetyCenterPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPages').then((m) => ({ default: m.SettingsPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
import { useAuth } from './auth/AuthProvider';
import { isStaffRole } from './lib/safety';
import type { ScreenId } from './router/routes';

const ConnectionSessionPage = lazy(() =>
  import('./pages/SessionPage').then((m) => ({ default: m.SessionPage }))
);
const StudioPage = lazy(() =>
  import('./pages/StudioPage').then((m) => ({ default: m.StudioPage }))
);
const ModerationPage = lazy(() =>
  import('./pages/ModerationPage').then((m) => ({ default: m.ModerationPage }))
);
const MessagesPage = lazy(() =>
  import('./pages/MessagesPage').then((m) => ({ default: m.MessagesPage }))
);
const ProfileCustomizePage = lazy(() =>
  import('./pages/ProfileCustomizePage').then((m) => ({ default: m.ProfileCustomizePage }))
);
const VirtualStudioPage = lazy(() =>
  import('./pages/VirtualStudioPage').then((m) => ({ default: m.VirtualStudioPage }))
);
const FeedPage = lazy(() =>
  import('./pages/FeedPage').then((m) => ({ default: m.FeedPage }))
);

const PUBLIC_SCREENS = new Set<ScreenId>([
  'landing',
  'login',
  'register',
  'auth-action',
  'onboarding',
  'settings',
  'safety-center',
  'not-found',
]);

const ADULT_ONBOARDED_SCREENS = new Set<ScreenId>([
  'home',
  'feed',
  'discover',
  'random-match',
  'connections',
  'connection-requests',
  'connection-session',
  'messages',
  'photobooth',
  'virtual-studio',
  'camera-setup',
  'photobooth-live',
  'photo-editor',
  'photo-gallery',
  'profile',
  'user-profile',
  'profile-customize',
  'moderation',
]);

const SOCIAL_RESTRICTED_SCREENS = new Set<ScreenId>([
  'discover',
  'random-match',
  'connections',
  'connection-requests',
  'connection-session',
  'messages',
  'photobooth',
  'virtual-studio',
  'camera-setup',
  'photobooth-live',
]);

function AuthGateView() {
  const { navigate } = useRouter();
  return (
    <div className="py-10">
      <EmptyState
        icon={<Lock className="w-5 h-5" aria-hidden="true" />}
        title="Sign in to open DuetBooth"
        description="Sign in with Google or email to take photobooth strips, connect with people, and view your private gallery."
        action={
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button variant="primary" onClick={() => navigate('/login')}>
              Sign In
            </Button>
            <Button variant="secondary" onClick={() => navigate('/register')}>
              Create Account
            </Button>
          </div>
        }
      />
    </div>
  );
}

function UnderageRestrictionGate() {
  const { navigate } = useRouter();
  const { logout } = useAuth();
  return (
    <div className="py-10 max-w-xl mx-auto space-y-5">
      <Alert tone="danger" title="Access Restricted">
        This account does not meet our age eligibility requirement and cannot access discovery,
        matching, or photobooth sessions.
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
  );
}

function OnboardingRequiredGate() {
  const { navigate } = useRouter();
  return (
    <div className="py-10">
      <EmptyState
        icon={<UserCheck className="w-5 h-5" aria-hidden="true" />}
        kicker="Profile Setup"
        title="Complete setup to open DuetBooth"
        description="Finish setting up your birthday, @username, interests, and privacy settings."
        action={
          <Button variant="primary" onClick={() => navigate('/onboarding')}>
            Continue Setup
          </Button>
        }
      />
    </div>
  );
}

function ModerationRestrictedGate() {
  const { navigate } = useRouter();
  return (
    <div className="py-10 max-w-xl mx-auto space-y-5">
      <Alert tone="danger" title="Restricted Trust & Safety Workspace">
        Access to the DuetBooth Moderation Console is strictly limited to authorized moderators and
        administrators. All access attempts are enforced server-side.
      </Alert>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={() => navigate('/safety')}>
          Go to Report &amp; Safety Center
        </Button>
        <Button variant="secondary" onClick={() => navigate('/home')}>
          Return Home
        </Button>
      </div>
    </div>
  );
}

function AccountRestrictedGate({
  reason,
  expiresAt,
}: {
  reason?: string | null;
  expiresAt?: string | null;
}) {
  const { navigate } = useRouter();
  return (
    <div className="py-10 max-w-xl mx-auto space-y-5">
      <Alert tone="danger" title="Account Temporarily Restricted">
        <p>
          Your account is temporarily restricted from social discovery, connection requests, live
          sessions, and photobooth capture.
        </p>
        {reason ? (
          <p className="mt-1">
            <strong>Reason:</strong> {reason}
          </p>
        ) : null}
        {expiresAt ? (
          <p className="mt-1 font-mono text-xs">
            Restriction scheduled to lift: {new Date(expiresAt).toLocaleString()}
          </p>
        ) : null}
      </Alert>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" onClick={() => navigate('/safety')}>
          View Standing in Safety Center
        </Button>
        <Button variant="secondary" onClick={() => navigate('/settings')}>
          Account Settings
        </Button>
      </div>
    </div>
  );
}

function SyncRecoveryGate({ message }: { message: string | null }) {
  const { navigate } = useRouter();
  const { refreshAccount, logout } = useAuth();
  const [retrying, setRetrying] = useState(false);

  return (
    <div className="py-10 max-w-xl mx-auto space-y-4">
      <Alert tone="danger" title="Could not sync your account">
        {message || 'Your session needs a quick refresh before loading your studio.'}
      </Alert>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          loading={retrying}
          icon={<ShieldAlert className="w-4 h-4" />}
          onClick={async () => {
            setRetrying(true);
            try {
              await refreshAccount();
            } finally {
              setRetrying(false);
            }
          }}
        >
          Retry Sync
        </Button>
        <Button
          variant="secondary"
          icon={<LogOut className="w-4 h-4" />}
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
        >
          Sign Out
        </Button>
      </div>
    </div>
  );
}

function ActiveScreen() {
  const { route } = useRouter();
  const { firebaseUser, accountBundle, authLoading, syncError, syncStatusMessage } = useAuth();

  const requiresAuth = !PUBLIC_SCREENS.has(route.screen);

  if (requiresAuth) {
    if (authLoading) {
      return <PageLoadingFallback message={syncStatusMessage} />;
    }
    if (!firebaseUser) {
      return <AuthGateView />;
    }
    if (!accountBundle) {
      return <SyncRecoveryGate message={syncError} />;
    }
    if (accountBundle?.account.ageVerificationStatus === 'underage_blocked') {
      return <UnderageRestrictionGate />;
    }
    if (
      ADULT_ONBOARDED_SCREENS.has(route.screen) &&
      accountBundle &&
      !accountBundle.account.onboardingCompleted
    ) {
      return <OnboardingRequiredGate />;
    }
    if (
      route.screen === 'moderation' &&
      (!accountBundle || !isStaffRole(accountBundle.account.role))
    ) {
      return <ModerationRestrictedGate />;
    }
    if (
      SOCIAL_RESTRICTED_SCREENS.has(route.screen) &&
      accountBundle?.account.accountStatus === 'restricted'
    ) {
      return (
        <AccountRestrictedGate
          reason={accountBundle.account.restrictionReason}
          expiresAt={accountBundle.account.restrictionExpiresAt}
        />
      );
    }
  }

  switch (route.screen) {
    case 'landing':
      return <LandingPage />;
    case 'login':
      return <LoginPage />;
    case 'register':
      return <RegisterPage />;
    case 'auth-action':
      return <AuthActionPage />;
    case 'onboarding':
      return <OnboardingPage />;
    case 'home':
      return <HomePage />;
    case 'feed':
      return <FeedPage />;
    case 'discover':
      return <DiscoverPage />;
    case 'random-match':
      return <RandomMatchPage />;
    case 'connections':
      return <ConnectionsPage />;
    case 'connection-requests':
      return <ConnectionRequestsPage />;
    case 'connection-session':
      return <ConnectionSessionPage sessionId={route.params.id ?? 'preview'} />;
    case 'messages':
      return <MessagesPage initialConversationId={route.params.conversationId} />;
    case 'photobooth':
      return <PhotoboothHubPage />;
    case 'virtual-studio':
      return <VirtualStudioPage />;
    case 'camera-setup':
      return <CameraSetupPage />;
    case 'photobooth-live':
      return <PhotoboothLivePage sessionId={route.params.id} />;
    case 'photo-editor':
      return <StudioPage photoSessionId={route.params.photoSessionId ?? 'preview'} />;
    case 'photo-gallery':
      return <GalleryPage />;
    case 'profile':
      return <ProfilePage />;
    case 'user-profile':
      return <ProfilePage targetUsername={route.params.username} />;
    case 'profile-customize':
      return <ProfileCustomizePage />;
    case 'settings':
      return <SettingsPage />;
    case 'privacy-center':
      return <PrivacyCenterPage />;
    case 'safety-center':
      return <SafetyCenterPage />;
    case 'moderation':
      return <ModerationPage />;
    case 'not-found':
    default:
      return <NotFoundPage pathname={route.pathname} />;
  }
}

export default function App() {
  const { route } = useRouter();

  const content = (
    <ErrorBoundary resetKey={route.pathname} scope="route">
      <Suspense fallback={<PageLoadingFallback />}>
        <ActiveScreen />
      </Suspense>
    </ErrorBoundary>
  );

  if (route.shell === 'app') {
    return (
      <>
        <AppShell>{content}</AppShell>
        <OfflineIndicator />
      </>
    );
  }

  return (
    <>
      {content}
      <OfflineIndicator />
    </>
  );
}
