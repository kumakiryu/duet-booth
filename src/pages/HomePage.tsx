import { ArrowRight, Camera, Compass, Images, Newspaper, Shield, Shuffle, Users, Video, Wand2 } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { Button } from '../components/ui/Button';
import { Surface } from '../components/ui/Surface';
import { Link, useRouter } from '../router/RouterProvider';
import { useAuth } from '../auth/AuthProvider';

const PRIMARY_ACTIONS = [
  {
    title: 'Random Match',
    description: 'Tap once to match with someone online and talk right away.',
    cta: 'Start Random Match',
    to: '/match',
    icon: <Shuffle className="w-5 h-5" aria-hidden="true" />,
    accent: true,
  },
  {
    title: 'Photobooth',
    description: 'Snap photo strips solo or pose together in a live booth.',
    cta: 'Open Photobooth',
    to: '/booth',
    icon: <Camera className="w-5 h-5" aria-hidden="true" />,
    accent: false,
  },
  {
    title: 'Discover People',
    description: 'Meet people who share your hobbies and favorite booth styles.',
    cta: 'Browse Discover',
    to: '/discover',
    icon: <Compass className="w-5 h-5" aria-hidden="true" />,
    accent: false,
  },
  {
    title: 'My Gallery',
    description: 'View, edit, download, or privately share your saved strips.',
    cta: 'Open Gallery',
    to: '/gallery',
    icon: <Images className="w-5 h-5" aria-hidden="true" />,
    accent: false,
  },
] as const;

const QUICK_LINKS = [
  {
    title: 'Connections',
    subtitle: 'Manage friends & requests',
    to: '/connections',
    icon: <Users className="w-4 h-4" aria-hidden="true" />,
  },
  {
    title: 'Live Sessions',
    subtitle: 'Invite a friend to a booth',
    to: '/session/preview',
    icon: <Video className="w-4 h-4" aria-hidden="true" />,
  },
  {
    title: 'Creative Studio',
    subtitle: 'Filters, frames & stickers',
    to: '/studio/preview',
    icon: <Wand2 className="w-4 h-4" aria-hidden="true" />,
  },
  {
    title: 'Privacy & Safety',
    subtitle: 'Visibility, blocks & reports',
    to: '/settings/privacy',
    icon: <Shield className="w-4 h-4" aria-hidden="true" />,
  },
] as const;

export function HomePage() {
  const { navigate } = useRouter();
  const { accountBundle } = useAuth();

  const profile = accountBundle?.profile;

  return (
    <>
      {/* Distinct Mobile Pocket-Studio Home (< lg) */}
      <div className="lg:hidden space-y-5" data-testid="mobile-home-dashboard">
        {/* Hero Pocket Booth Launcher (Single Dominant Focal Anchor) */}
        <section
          aria-label="Quick studio launcher"
          className="rounded-3xl bg-[#141416] dark:bg-[#16181D] text-white p-5 space-y-5 border border-white/10 shadow-[var(--shadow-card)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-mono text-[#9B9DA6]">
                {profile ? `@${profile.username}` : 'Pocket Studio'}
              </p>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white truncate">
                {profile ? `Hi, ${profile.displayName}` : 'DuetBooth Studio'}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => navigate('/gallery')}
              aria-label="Open My Gallery"
              className="w-11 h-11 rounded-2xl bg-white/8 hover:bg-white/14 border border-white/10 inline-flex items-center justify-center text-white active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              <Images className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <p className="text-xs text-[#D4D4D8] leading-relaxed">
            Jump into a live match or open the photobooth to shoot synced strips with one tap.
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/booth')}
              className="h-12 px-3 rounded-2xl bg-[#F43F5E] hover:bg-[#E11D48] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Open Booth</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/match')}
              className="h-12 px-3 rounded-2xl bg-white/10 hover:bg-white/16 border border-white/12 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Random Match</span>
            </button>
          </div>
        </section>

        {/* Horizontal Swipeable Studio Strip */}
        <section aria-label="Quick destinations" className="space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="font-display text-sm font-semibold text-ink">Explore Studio</h2>
            <Link
              to="/discover"
              className="text-xs font-medium text-shutter inline-flex items-center gap-1"
            >
              <span>See everyone</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4">
            {[
              {
                title: 'Discover',
                subtitle: 'Browse all members',
                to: '/discover',
                icon: <Compass className="w-5 h-5 text-shutter" aria-hidden="true" />,
              },
              {
                title: 'Activity Feed',
                subtitle: 'Strips & reactions',
                to: '/feed',
                icon: <Newspaper className="w-5 h-5 text-ink" aria-hidden="true" />,
              },
              {
                title: 'Creative Studio',
                subtitle: 'Frames & filters',
                to: '/studio/preview',
                icon: <Wand2 className="w-5 h-5 text-ink" aria-hidden="true" />,
              },
              {
                title: 'My Gallery',
                subtitle: 'Private saved strips',
                to: '/gallery',
                icon: <Images className="w-5 h-5 text-ink" aria-hidden="true" />,
              },
            ].map((tile) => (
              <Link
                key={tile.to}
                to={tile.to}
                className="w-[152px] shrink-0 rounded-2xl bg-surface border border-hairline p-4 flex flex-col justify-between gap-4 active:scale-[0.98] transition-transform"
              >
                <span className="w-10 h-10 rounded-xl bg-subtle inline-flex items-center justify-center">
                  {tile.icon}
                </span>
                <div className="space-y-0.5">
                  <p className="font-display text-sm font-semibold text-ink truncate">
                    {tile.title}
                  </p>
                  <p className="text-xs text-muted truncate">{tile.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Compact 2-Column Native Utility Tiles */}
        <section aria-label="More studio tools" className="space-y-2.5">
          <h2 className="font-display text-sm font-semibold text-ink px-0.5">Quick Tools</h2>
          <div className="grid grid-cols-2 gap-2.5">
            {QUICK_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface border border-hairline active:scale-[0.98] transition-transform"
              >
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-subtle text-muted shrink-0">
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">{item.title}</p>
                  <p className="text-[11px] text-muted truncate">{item.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Desktop Web Studio Dashboard (lg+) */}
      <div className="hidden lg:block space-y-8">
        <PageHeader
          title={profile ? `Hi, ${profile.displayName}` : 'Welcome to DuetBooth'}
          description="Choose where you'd like to start."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                icon={<Shuffle className="w-4 h-4" />}
                onClick={() => navigate('/match')}
              >
                Random Match
              </Button>
              <Button
                variant="secondary"
                icon={<Camera className="w-4 h-4" />}
                onClick={() => navigate('/booth')}
              >
                Take Photos
              </Button>
              <Button
                variant="secondary"
                icon={<Wand2 className="w-4 h-4" />}
                onClick={() => navigate('/studio/preview')}
              >
                Creative Studio
              </Button>
              <Button
                variant="ghost"
                icon={<Newspaper className="w-4 h-4" />}
                onClick={() => navigate('/feed')}
              >
                Activity Feed
              </Button>
            </div>
          }
        />

        {/* 4 Clear Primary Starting Points */}
        <section aria-label="Main actions" className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {PRIMARY_ACTIONS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group block rounded-2xl focus-visible:outline-none"
            >
              <Surface
                padding="md"
                className="h-full flex flex-col justify-between gap-6 group-hover:border-hairline-strong transition-colors duration-150"
              >
                <div className="space-y-3">
                  <div
                    className={[
                      'inline-flex items-center justify-center w-11 h-11 rounded-xl bg-subtle transition-colors duration-150',
                      item.accent
                        ? 'text-shutter'
                        : 'text-ink group-hover:text-shutter',
                    ].join(' ')}
                  >
                    {item.icon}
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-display text-lg font-semibold text-ink">{item.title}</h2>
                    <p className="text-sm text-muted leading-relaxed">{item.description}</p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 text-sm font-medium text-ink group-hover:text-shutter transition-colors duration-150">
                  <span>{item.cta}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </div>
              </Surface>
            </Link>
          ))}
        </section>

        {/* Activity Feed Editorial Strip */}
        <section aria-label="Activity Feed">
          <Link
            to="/feed"
            className="group block rounded-2xl focus-visible:outline-none"
          >
            <Surface
              padding="md"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 group-hover:border-hairline-strong transition-colors duration-150"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-subtle text-shutter shrink-0">
                  <Newspaper className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1 min-w-0">
                  <h2 className="font-display text-base font-semibold text-ink">
                    Activity &amp; Social Feed
                  </h2>
                  <p className="text-sm text-muted leading-relaxed">
                    Share favorite strips from your private gallery, catch up with connections, and react or comment.
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 text-sm font-medium text-ink group-hover:text-shutter transition-colors duration-150 shrink-0">
                <span>Open Feed</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </div>
            </Surface>
          </Link>
        </section>

        {/* Secondary Shortcuts (Compact & Uncluttered) */}
        <section aria-labelledby="shortcuts-heading" className="space-y-3">
          <h2 id="shortcuts-heading" className="text-sm font-medium text-muted">
            More shortcuts
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {QUICK_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="group flex items-center gap-3 p-3.5 rounded-xl bg-surface border border-hairline hover:border-hairline-strong transition-colors duration-150"
              >
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-subtle text-muted group-hover:text-shutter transition-colors shrink-0">
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">{item.title}</p>
                  <p className="text-xs text-muted truncate">{item.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
