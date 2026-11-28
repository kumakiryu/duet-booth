import { ArrowRight, Camera, Compass, Images, Shield, Sliders, Users, Video } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Surface } from '../components/ui/Surface';
import { Alert } from '../components/ui/Alert';
import { Link, useRouter } from '../router/RouterProvider';
import { useTheme } from '../theme/ThemeProvider';
import { getThemeLabel } from '../theme/theme';
import { useAuth } from '../auth/AuthProvider';

const WORKSPACE_MODULES = [
  {
    title: 'Discover',
    meta: 'Active · 18+ Interest Matching',
    description: 'Transparent compatibility matching among verified 18+ members with shared hobbies.',
    to: '/discover',
    icon: <Compass className="w-5 h-5" aria-hidden="true" />,
  },
  {
    title: 'Connections & Requests',
    meta: 'Active · Mutual Consent Graph',
    description: 'Send, accept, decline, or cancel requests, pin favorites, and manage connections.',
    to: '/connections',
    icon: <Users className="w-5 h-5" aria-hidden="true" />,
  },
  {
    title: 'Real-Time Sessions',
    meta: 'Active · WebSocket + WebRTC Transport',
    description: '1-on-1 mutual sessions with explicit camera/mic consent, ICE/TURN diagnostics, and instant safety exit.',
    to: '/session/preview',
    icon: <Video className="w-5 h-5" aria-hidden="true" />,
  },
  {
    title: 'Digital Photobooth',
    meta: 'Active · Synchronized Capture & 8 Layouts',
    description: 'Synchronized countdowns, multi-shot burst capture, shot retakes, and 8 real-time photobooth layouts.',
    to: '/booth',
    icon: <Camera className="w-5 h-5" aria-hidden="true" />,
  },
  {
    title: 'Photo Editing Studio',
    meta: 'Active · 10 Filters, 8 Sliders & Export',
    description: 'Non-destructive layout switching, 10 filters, 8 sliders, frames, stickers, text, crop, and PNG/JPEG/WebP export.',
    to: '/studio/preview',
    icon: <Sliders className="w-5 h-5" aria-hidden="true" />,
  },
  {
    title: 'My Gallery',
    meta: 'Active · Private Object Storage & Dual Consent',
    description: 'Private-by-default photo archive with collections, authenticated downloads, and mutual consent sharing.',
    to: '/gallery',
    icon: <Images className="w-5 h-5" aria-hidden="true" />,
  },
  {
    title: 'Privacy & Safety Center',
    meta: 'Active · 18+ Safety, Reporting & Blocks',
    description: 'Visibility rules, confidential safety reporting, blocked accounts, retention defaults, and confirmed deletion.',
    to: '/safety',
    icon: <Shield className="w-5 h-5" aria-hidden="true" />,
  },
] as const;

export function HomePage() {
  const { navigate } = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { accountBundle } = useAuth();

  const profile = accountBundle?.profile;
  const interestCount = accountBundle?.interests.length ?? 0;

  return (
    <div className="space-y-8">
      <PageHeader
        kicker={profile ? `Home · @${profile.username}` : 'Home · DuetBooth Studio'}
        title={profile ? `Welcome back, ${profile.displayName}` : 'Welcome to DuetBooth'}
        description="Meet through shared sparks. Capture the moment together. Discover compatible 18+ members and build mutual connections."
        action={
          <Button
            variant="primary"
            icon={<Compass className="w-4 h-4" />}
            onClick={() => navigate('/discover')}
          >
            Explore Discover
          </Button>
        }
      />

      <Alert tone="success" title="DuetBooth Studio Active · 18+ Verified">
        Authenticated via Firebase ({accountBundle?.account.email}) · 18+ Verified ·{' '}
        {interestCount} shared interests saved · Profile visibility:{' '}
        {accountBundle?.privacy.profileVisibility.replace(/_/g, ' ')}. End-to-end safety reporting,
        bidirectional blocking, private gallery consent enforcement, and staff moderation safeguards
        are active across all studio workflows.
      </Alert>

      {/* Studio Experience Loop */}
      <section aria-labelledby="loop-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="loop-heading" className="font-display text-lg font-semibold text-ink">
            Studio Modules
          </h2>
          <span className="text-xs font-mono text-muted">
            Theme: {getThemeLabel(theme)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {WORKSPACE_MODULES.map((mod) => (
            <Link
              key={mod.to}
              to={mod.to}
              className="group block rounded-2xl focus-visible:outline-none"
            >
              <Surface
                padding="md"
                className="h-full flex flex-col justify-between gap-4 group-hover:border-hairline-strong transition-colors duration-150"
              >
                <div className="space-y-3">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink group-hover:text-shutter transition-colors duration-150">
                    {mod.icon}
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted">{mod.meta}</p>
                    <h3 className="font-display text-base font-semibold text-ink">{mod.title}</h3>
                    <p className="text-sm text-muted leading-relaxed">{mod.description}</p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-ink group-hover:text-shutter transition-colors duration-150">
                  <span>Open view</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
              </Surface>
            </Link>
          ))}
        </div>
      </section>

      {/* Quick Studio Controls */}
      <Surface
        tone="subtle"
        padding="md"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-ink">
            Studio Lighting &amp; Account Controls
          </h2>
          <p className="text-sm text-muted">
            Switch between Warm Studio Light and Darkroom Capture Mode, customize your public
            profile, or review privacy settings.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Button variant="secondary" size="sm" onClick={toggleTheme}>
            Switch Theme
          </Button>
          <Button variant="ghost" size="sm" onClick={() => navigate('/settings/privacy')}>
            Privacy Center
          </Button>
          <Button variant="ghost" size="sm" onClick={() => navigate('/settings')}>
            Settings
          </Button>
        </div>
      </Surface>
    </div>
  );
}
