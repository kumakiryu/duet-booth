import type { ReactNode } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  HelpCircle,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { BrandWordmark } from '../components/layout/BrandWordmark';
import { Button } from '../components/ui/Button';
import { Surface } from '../components/ui/Surface';
import { Alert } from '../components/ui/Alert';
import { Link, useRouter } from '../router/RouterProvider';
import { useAuth } from '../auth/AuthProvider';

interface ComplianceShellProps {
  kicker: string;
  title: string;
  subtitle: string;
  activePath: '/privacy' | '/delete-account' | '/child-safety' | '/support';
  children: ReactNode;
}

const COMPLIANCE_NAV = [
  { path: '/privacy' as const, label: 'Privacy Policy' },
  { path: '/delete-account' as const, label: 'Delete Account' },
  { path: '/child-safety' as const, label: 'Child Safety' },
  { path: '/support' as const, label: 'Support' },
];

function ComplianceShell({
  kicker,
  title,
  subtitle,
  activePath,
  children,
}: ComplianceShellProps) {
  const { navigate } = useRouter();
  const { firebaseUser } = useAuth();

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <header className="sticky top-0 z-30 border-b border-hairline bg-surface/95 backdrop-blur-md pt-[env(safe-area-inset-top,0px)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrandWordmark to="/" className="text-base" />
            <span className="hidden sm:inline text-xs text-muted truncate">
              · Trust, Privacy &amp; Support
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              icon={<ArrowLeft className="w-4 h-4" />}
              onClick={() => navigate(firebaseUser ? '/home' : '/')}
            >
              {firebaseUser ? 'Back to App' : 'Overview'}
            </Button>
            {!firebaseUser ? (
              <Button variant="primary" size="sm" onClick={() => navigate('/login')}>
                Sign In
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        <nav aria-label="Legal and support pages" className="flex flex-wrap gap-2">
          {COMPLIANCE_NAV.map((item) => {
            const active = item.path === activePath;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={[
                  'min-h-9 px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors inline-flex items-center',
                  active
                    ? 'bg-ink text-canvas border-ink'
                    : 'bg-surface text-ink-secondary border-hairline hover:border-hairline-strong hover:text-ink',
                ].join(' ')}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <header className="space-y-2.5 border-b border-hairline pb-6">
          <p className="text-xs font-mono uppercase tracking-wider text-muted">{kicker}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-ink-secondary leading-relaxed max-w-2xl">
            {subtitle}
          </p>
        </header>

        <div className="space-y-6">{children}</div>
      </main>

      <footer className="border-t border-hairline bg-surface pb-[env(safe-area-inset-bottom,0px)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted">
          <span>DuetBooth · Adults 18+ · Mutual-Consent Digital Photobooth</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/privacy" className="hover:text-ink transition-colors">
              Privacy Policy
            </Link>
            <Link to="/child-safety" className="hover:text-ink transition-colors">
              Child Safety
            </Link>
            <Link to="/delete-account" className="hover:text-ink transition-colors">
              Delete Account
            </Link>
            <Link to="/support" className="hover:text-ink transition-colors">
              Support
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function PublicPrivacyPolicyPage() {
  return (
    <ComplianceShell
      kicker="Privacy Policy"
      title="How DuetBooth handles your data"
      subtitle="DuetBooth is built around private-by-default photo strips, explicit camera and microphone consent, and zero third-party ad tracking."
      activePath="/privacy"
    >
      <Surface padding="md" className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-ink">1. Information We Collect</h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-ink-secondary leading-relaxed">
          <li>
            <strong className="text-ink">Account &amp; Authentication Data:</strong> Email address
            and authentication identifiers managed through Firebase Authentication so you can sign
            in securely across web and mobile.
          </li>
          <li>
            <strong className="text-ink">Age Eligibility Verification:</strong> Your date of birth
            is collected once during onboarding solely to verify that you are at least 18 years old.
            It is never shown on your public profile.
          </li>
          <li>
            <strong className="text-ink">Profile &amp; Social Preferences:</strong> Display name,
            unique @username, optional bio, avatar/banner, selected interests, connection intent,
            and privacy preferences.
          </li>
          <li>
            <strong className="text-ink">Photobooth Media &amp; Messages:</strong> Photo strips you
            explicitly choose to save to your private gallery, shared posts you publish, direct
            messages with connections, and safety reports you submit.
          </li>
          <li>
            <strong className="text-ink">Safety &amp; Operational Records:</strong> Block
            relationships, report submissions, moderation decisions, and minimal server error logs
            needed to keep DuetBooth secure and reliable.
          </li>
        </ul>
      </Surface>

      <Surface padding="md" className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-ink">
          2. Camera, Microphone &amp; Live Video
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-ink-secondary leading-relaxed">
          <li>
            Cameras and microphones always start <strong className="text-ink">off</strong> when you
            enter a solo, Together Booth, or Random Match session.
          </li>
          <li>
            Live peer-to-peer WebRTC audio and video streams are transmitted directly for real-time
            sessions (or relayed via encrypted TURN servers when required by your network) and are{' '}
            <strong className="text-ink">never secretly recorded</strong>.
          </li>
          <li>
            Photos are captured only when you explicitly trigger the shutter countdown, and shared
            two-person photos honor mutual save-approval settings.
          </li>
        </ul>
      </Surface>

      <Surface padding="md" className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-ink">
          3. Private Storage, Security &amp; No Tracking
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-ink-secondary leading-relaxed">
          <li>
            Saved gallery photos are stored in private cloud object storage and delivered only via
            authenticated, short-lived signed URLs.
          </li>
          <li>
            All network traffic between DuetBooth apps and backend services uses HTTPS and secure
            WebSockets (WSS).
          </li>
          <li>
            DuetBooth does <strong className="text-ink">not</strong> sell your personal data, does{' '}
            <strong className="text-ink">not</strong> embed third-party advertising trackers, and
            does <strong className="text-ink">not</strong> use facial recognition or biometric
            matching.
          </li>
        </ul>
      </Surface>

      <Surface padding="md" className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-ink">
          4. Retention &amp; Deletion Controls
        </h2>
        <p className="text-sm text-ink-secondary leading-relaxed">
          Inside <Link to="/settings/privacy" className="text-ink underline underline-offset-4">Privacy Settings</Link>,
          you can configure automatic expiration for newly saved gallery photos (30, 90, or 365
          days, or keep until deleted), hide your profile from discovery, and manage blocked
          accounts. You may permanently delete your account and associated data at any time.
        </p>
        <div>
          <Link
            to="/delete-account"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink underline underline-offset-4 hover:text-shutter"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Read full Account &amp; Data Deletion instructions</span>
          </Link>
        </div>
      </Surface>
    </ComplianceShell>
  );
}

export function PublicAccountDeletionPage() {
  const { navigate } = useRouter();
  const { firebaseUser } = useAuth();

  return (
    <ComplianceShell
      kicker="Account & Data Deletion"
      title="Delete your DuetBooth account"
      subtitle="You can permanently delete your DuetBooth account and associated data directly inside the app on web, Android, or iOS."
      activePath="/delete-account"
    >
      <Surface padding="md" className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-danger-tint text-danger inline-flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-ink">
              How to Delete Your Account In-App
            </h2>
            <p className="text-sm text-muted">
              Account deletion is self-service and takes effect immediately upon confirmation.
            </p>
          </div>
        </div>

        <ol className="list-decimal pl-5 space-y-2 text-sm text-ink-secondary leading-relaxed">
          <li>Sign in to your DuetBooth account on Android, iOS, or the web app.</li>
          <li>
            Open <strong className="text-ink">Settings</strong> from the main navigation.
          </li>
          <li>
            Scroll to <strong className="text-ink">Delete Account</strong> and tap{' '}
            <strong className="text-ink">Delete Account</strong>.
          </li>
          <li>
            Type the exact confirmation phrase shown on screen (for example,{' '}
            <code className="font-mono text-xs bg-subtle px-1.5 py-0.5 rounded">
              DELETE @your_username
            </code>
            ) and confirm <strong className="text-ink">Permanently Delete</strong>.
          </li>
        </ol>

        <div className="pt-2 flex flex-wrap gap-3">
          {firebaseUser ? (
            <Button
              variant="destructive"
              icon={<Trash2 className="w-4 h-4" />}
              onClick={() => navigate('/settings')}
            >
              Go to Settings to Delete Account
            </Button>
          ) : (
            <Button variant="primary" onClick={() => navigate('/login')}>
              Sign In to Delete Your Account
            </Button>
          )}
          <Button variant="secondary" onClick={() => navigate('/support')}>
            Need Help Accessing Your Account?
          </Button>
        </div>
      </Surface>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Surface padding="md" className="space-y-3">
          <div className="flex items-center gap-2 text-ink">
            <CheckCircle2 className="w-4 h-4 text-consent shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold">Data Permanently Removed</h2>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-ink-secondary leading-relaxed">
            <li>Authentication login identity (Firebase Auth) and active sessions.</li>
            <li>Account record, private date of birth, profile, @username, bio, and interests.</li>
            <li>
              All private gallery photo metadata and stored image files in private cloud storage.
            </li>
            <li>Connections, pending invitations, feed posts, and block list entries.</li>
          </ul>
        </Surface>

        <Surface padding="md" className="space-y-3">
          <div className="flex items-center gap-2 text-ink">
            <Lock className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold">Minimal Safety Retention</h2>
          </div>
          <p className="text-sm text-ink-secondary leading-relaxed">
            To prevent repeat abuse, enforce platform bans, and meet legal safety obligations,
            DuetBooth may retain minimal de-identified or security-scoped moderation audit records
            (such as enforcement timestamps and violation categories). Private gallery photos are
            never retained after deletion completes.
          </p>
        </Surface>
      </div>
    </ComplianceShell>
  );
}

export function PublicChildSafetyPage() {
  const { navigate } = useRouter();

  return (
    <ComplianceShell
      kicker="Child Safety Standards & CSAM Policy"
      title="Zero tolerance for child sexual abuse and exploitation"
      subtitle="DuetBooth is strictly an adults-only (18+) platform. We prohibit Child Sexual Abuse and Exploitation (CSAE) and Child Sexual Abuse Material (CSAM) in every form."
      activePath="/child-safety"
    >
      <Alert tone="danger" title="Adults 18+ Only · Zero Tolerance Policy">
        DuetBooth strictly prohibits minors under 18 from creating accounts or participating in
        discovery, live sessions, messaging, or photobooth capture. Any attempt to share, solicit,
        or facilitate CSAE or CSAM results in immediate permanent account termination and reporting
        to relevant law-enforcement authorities.
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Surface padding="md" className="space-y-2.5">
          <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-subtle text-ink">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <h2 className="font-display text-base font-semibold text-ink">
            Server-Enforced 18+ Age Gate
          </h2>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Every account must complete server-validated date-of-birth verification before accessing
            social discovery, Random Match, Together Booth, messaging, or gallery uploads. Accounts
            failing the 18+ check are permanently restricted from social features.
          </p>
        </Surface>

        <Surface padding="md" className="space-y-2.5">
          <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-danger-tint text-danger">
            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          </div>
          <h2 className="font-display text-base font-semibold text-ink">
            In-App Reporting &amp; Instant Blocking
          </h2>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Every profile, active photobooth session, Random Match room, conversation, and shared
            photo includes one-tap Report and Block controls. Blocking immediately disconnects
            active rooms, disables media tracks, revokes shared photos, and prevents further
            contact.
          </p>
        </Surface>
      </div>

      <Surface padding="md" className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-ink">
          Moderation, Escalation &amp; Law-Enforcement Cooperation
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-sm text-ink-secondary leading-relaxed">
          <li>
            Safety reports — including suspected underage users, non-consensual content, and severe
            abuse — are routed directly to DuetBooth&apos;s staff-only Trust &amp; Safety
            Moderation Console with immutable audit logging.
          </li>
          <li>
            Moderators and administrators can immediately suspend or disable offending accounts,
            terminate active live sessions, and revoke shared media access.
          </li>
          <li>
            Confirmed CSAE/CSAM incidents are preserved solely for statutory reporting and reported
            to appropriate regional authorities and the National Center for Missing &amp; Exploited
            Children (NCMEC) in accordance with applicable law.
          </li>
        </ul>
        <div className="pt-2 flex flex-wrap gap-3">
          <Button variant="destructive" onClick={() => navigate('/safety')}>
            Open Report &amp; Safety Center
          </Button>
          <Button variant="secondary" onClick={() => navigate('/support')}>
            Child Safety Contact &amp; Support
          </Button>
        </div>
      </Surface>
    </ComplianceShell>
  );
}

export function PublicSupportPage() {
  const { navigate } = useRouter();

  return (
    <ComplianceShell
      kicker="Support & Help"
      title="DuetBooth Support"
      subtitle="Get help with camera permissions, account recovery, privacy controls, and safety reports across web, Android, and iOS."
      activePath="/support"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Surface padding="md" className="space-y-3">
          <div className="flex items-center gap-2 text-ink">
            <Camera className="w-4 h-4 text-shutter shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold">
              Camera &amp; Microphone Access
            </h2>
          </div>
          <p className="text-sm text-ink-secondary leading-relaxed">
            If your camera or microphone was previously denied, open your device&apos;s system
            settings (<strong className="text-ink">iOS Settings → DuetBooth</strong> or{' '}
            <strong className="text-ink">Android Settings → Apps → DuetBooth → Permissions</strong>)
            and allow Camera and Microphone access, then reopen the booth.
          </p>
        </Surface>

        <Surface padding="md" className="space-y-3">
          <div className="flex items-center gap-2 text-ink">
            <HelpCircle className="w-4 h-4 text-ink shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold">
              Password Reset &amp; Account Recovery
            </h2>
          </div>
          <p className="text-sm text-ink-secondary leading-relaxed">
            Use <strong className="text-ink">Forgot password?</strong> on the Sign In screen to
            request a branded password reset email. Check your spam folder if the reset link does
            not arrive within a few minutes.
          </p>
          <div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/login')}>
              Go to Sign In
            </Button>
          </div>
        </Surface>
      </div>

      <Surface padding="md" className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-ink">
          Safety Escalations &amp; Privacy Requests
        </h2>
        <p className="text-sm text-ink-secondary leading-relaxed">
          To report an abusive user, suspected underage account, or inappropriate photo, submit a
          confidential report inside the app through the{' '}
          <Link to="/safety" className="text-ink underline underline-offset-4">
            Report &amp; Safety Center
          </Link>{' '}
          or tap <strong className="text-ink">Report / Block</strong> inside any live session,
          profile, or message thread.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Button variant="primary" onClick={() => navigate('/safety')}>
            Report &amp; Safety Center
          </Button>
          <Button variant="secondary" onClick={() => navigate('/delete-account')}>
            Account Deletion Guide
          </Button>
          <Button variant="ghost" onClick={() => navigate('/privacy')}>
            Privacy Policy
          </Button>
        </div>
      </Surface>
    </ComplianceShell>
  );
}
