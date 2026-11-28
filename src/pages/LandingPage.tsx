import { useState } from 'react';
import { ArrowRight, Camera, Lock, Moon, ShieldCheck, Sliders, Sun, Users } from 'lucide-react';
import { LandingHeader } from '../components/layout/LandingHeader';
import { BrandWordmark } from '../components/layout/BrandWordmark';
import { Button } from '../components/ui/Button';
import { Surface } from '../components/ui/Surface';
import { StudioImage } from '../components/ui/StudioImage';
import { Link, useRouter } from '../router/RouterProvider';
import { useTheme } from '../theme/ThemeProvider';

const HERO_IMAGE = '/src/assets/images/hero_duet_photobooth_1795710908783.jpg';
const STRIPS_IMAGE = '/src/assets/images/showcase_photostrip_prints_1795710909246.jpg';
const DARKROOM_IMAGE = '/src/assets/images/showcase_darkroom_studio_1795710925965.jpg';

interface LayoutShowcaseItem {
  id: string;
  name: string;
  aspect: string;
  shots: string;
  summary: string;
  gridClass: string;
  slotCount: number;
}

const LAYOUT_CATALOG: readonly LayoutShowcaseItem[] = [
  {
    id: 'four-strip',
    name: 'Four-Frame Photostrip',
    aspect: '1:3 vertical',
    shots: '4 synchronized frames',
    summary: 'Classic arcade photobooth strip with archival border and film date-stamp footer.',
    gridClass: 'grid-cols-1 grid-rows-4 max-w-[140px] mx-auto aspect-[1/2.5]',
    slotCount: 4,
  },
  {
    id: 'two-panel',
    name: 'Classic Two-Panel',
    aspect: '4:3 horizontal',
    shots: '2 side-by-side portraits',
    summary: 'Balanced dual-portrait composition designed for effortless two-person framing.',
    gridClass: 'grid-cols-2 grid-rows-1 max-w-[300px] mx-auto aspect-[4/3]',
    slotCount: 2,
  },
  {
    id: 'polaroid',
    name: 'Polaroid Print',
    aspect: '4:5 instant print',
    shots: '1 hero frame + caption margin',
    summary: 'Signature wide bottom paper margin reserved for captions, stickers, and timestamps.',
    gridClass: 'grid-cols-1 grid-rows-1 max-w-[210px] mx-auto aspect-[4/5] pb-10',
    slotCount: 1,
  },
  {
    id: 'collage',
    name: 'Editorial Collage',
    aspect: '4:5 mosaic',
    shots: '4 expressive frames',
    summary: 'Asymmetric studio print grid built for multi-pose sessions and creative frames.',
    gridClass: 'grid-cols-2 grid-rows-2 max-w-[230px] mx-auto aspect-[4/5]',
    slotCount: 4,
  },
];

const JOURNEY_PILLARS = [
  {
    index: '01.',
    title: 'Shared-Interest Discovery',
    copy: 'Find compatible 18+ people through transparent hobby overlap instead of anonymous random feeds.',
  },
  {
    index: '02.',
    title: 'Mutual Consent Sessions',
    copy: 'Every booth session requires explicit acceptance and manual camera permission before streaming.',
  },
  {
    index: '03.',
    title: 'Synchronized Dual Capture',
    copy: 'Server-coordinated countdowns align both cameras into clean strips, splits, and Polaroid prints.',
  },
  {
    index: '04.',
    title: 'Private-by-Default Gallery',
    copy: 'Dual captures save only when both people approve, stored privately outside public feeds.',
  },
] as const;

export function LandingPage() {
  const { navigate } = useRouter();
  const { isDarkroom, setTheme } = useTheme();
  const [selectedLayoutId, setSelectedLayoutId] = useState<string>(LAYOUT_CATALOG[0].id);

  const selectedLayout =
    LAYOUT_CATALOG.find((item) => item.id === selectedLayoutId) ?? LAYOUT_CATALOG[0];

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <LandingHeader />

      <main className="flex-1">
        {/* Hero Split Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
                <span>18+ social photobooth</span>
                <span aria-hidden="true">·</span>
                <span>Mutual consent first</span>
                <span aria-hidden="true">·</span>
                <span>Private galleries</span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-ink leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.75rem)' }}
              >
                Meet through shared sparks. Capture the moment together.
              </h1>

              <p className="text-base sm:text-lg text-ink-secondary max-w-xl leading-relaxed">
                DuetBooth pairs interest-based social discovery with a synchronized digital
                photobooth and creative editing studio—built around explicit consent and
                private-by-default photography.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button
                  variant="primary"
                  size="lg"
                  icon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => navigate('/home')}
                >
                  Open DuetBooth
                </Button>
                <Button variant="secondary" size="lg" onClick={() => navigate('/register')}>
                  Create Account
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-hairline bg-subtle">
                <StudioImage
                  src={HERO_IMAGE}
                  alt="Two smiling friends posing side-by-side in a minimalist natural-light photobooth studio"
                  fallbackLabel="DuetBooth Studio Capture"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-column architecture strip below the hero split */}
          <div
            id="experience"
            className="mt-14 pt-10 border-t border-hairline grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8"
          >
            {JOURNEY_PILLARS.map((item) => (
              <div key={item.index} className="space-y-2">
                <p className="font-mono text-xs text-muted tabular-nums">{item.index}</p>
                <h2 className="font-display text-base font-semibold text-ink">{item.title}</h2>
                <p className="text-sm text-muted leading-relaxed">{item.copy}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Layouts & Print Craft Section */}
        <section id="layouts" className="border-t border-hairline bg-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-hairline bg-subtle aspect-[4/3]">
                <StudioImage
                  src={STRIPS_IMAGE}
                  alt="Four-frame analog photobooth strips and instant prints arranged on warm archival studio paper"
                  fallbackLabel="Photostrip & Polaroid Layouts"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="lg:col-span-6 space-y-6">
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-muted">
                    8 Photobooth Layouts · 10 Studio Filters · Non-Destructive Editor
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                    Designed like a real photo print studio.
                  </h2>
                  <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                    Choose your composition before the countdown or switch layouts afterward in the
                    Photo Editor without re-shooting a single frame.
                  </p>
                </div>

                {/* Interactive layout geometry selector */}
                <div
                  role="tablist"
                  aria-label="Preview photobooth layouts"
                  className="flex flex-wrap gap-2"
                >
                  {LAYOUT_CATALOG.map((layout) => {
                    const active = layout.id === selectedLayout.id;
                    return (
                      <button
                        key={layout.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedLayoutId(layout.id)}
                        className={[
                          'min-h-10 px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer border',
                          active
                            ? 'bg-ink text-canvas border-ink'
                            : 'bg-canvas text-ink-secondary border-hairline hover:border-hairline-strong hover:text-ink',
                        ].join(' ')}
                      >
                        {layout.name}
                      </button>
                    );
                  })}
                </div>

                <Surface tone="subtle" padding="md" className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                  <div className="sm:col-span-5">
                    <div
                      aria-label={`${selectedLayout.name} frame schematic`}
                      className={[
                        'grid gap-2 p-3 rounded-xl bg-surface border border-hairline-strong',
                        selectedLayout.gridClass,
                      ].join(' ')}
                    >
                      {Array.from({ length: selectedLayout.slotCount }).map((_, idx) => (
                        <div
                          key={idx}
                          className="rounded-md bg-subtle border border-hairline flex items-center justify-center font-mono text-[11px] text-muted tabular-nums"
                        >
                          0{idx + 1}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="sm:col-span-7 space-y-2">
                    <h3 className="font-display text-lg font-semibold text-ink">
                      {selectedLayout.name}
                    </h3>
                    <p className="text-xs font-mono text-muted">
                      {selectedLayout.aspect} · {selectedLayout.shots}
                    </p>
                    <p className="text-sm text-ink-secondary leading-relaxed">
                      {selectedLayout.summary}
                    </p>
                  </div>
                </Surface>
              </div>
            </div>
          </div>
        </section>

        {/* Dual-Theme Studio Light & Darkroom Showcase */}
        <section id="darkroom" className="border-t border-hairline bg-canvas">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl">
                <p className="text-xs font-medium text-muted">
                  Warm Studio Light · Darkroom Capture Mode
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                  Two purposeful studio environments.
                </h2>
                <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                  Browse connections in crisp Warm Studio Light, or switch to low-glare Darkroom
                  Capture Mode when framing shots at night so your screen never washes out your
                  camera exposure.
                </p>
              </div>

              <div
                role="group"
                aria-label="Preview studio theme"
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-hairline self-start lg:self-auto"
              >
                <button
                  type="button"
                  aria-pressed={!isDarkroom}
                  onClick={() => setTheme('light')}
                  className={[
                    'min-h-10 px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors duration-150 cursor-pointer',
                    !isDarkroom ? 'bg-surface text-ink shadow-xs' : 'text-muted hover:text-ink',
                  ].join(' ')}
                >
                  <Sun className="w-4 h-4" aria-hidden="true" />
                  <span>Studio Light</span>
                </button>
                <button
                  type="button"
                  aria-pressed={isDarkroom}
                  onClick={() => setTheme('dark')}
                  className={[
                    'min-h-10 px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors duration-150 cursor-pointer',
                    isDarkroom ? 'bg-surface text-ink shadow-xs' : 'text-muted hover:text-ink',
                  ].join(' ')}
                >
                  <Moon className="w-4 h-4" aria-hidden="true" />
                  <span>Darkroom</span>
                </button>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-hairline bg-subtle aspect-[16/9] max-h-[480px]">
              <StudioImage
                src={DARKROOM_IMAGE}
                alt="Minimalist darkroom photography desk with matte portrait prints and silver camera lens in soft evening lighting"
                fallbackLabel="Darkroom Capture Environment"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Safety & Privacy Architecture */}
        <section id="safety" className="border-t border-hairline bg-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-10">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-medium text-muted">
                Privacy &amp; Safety by Architecture
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                Built for trust before the shutter clicks.
              </h2>
              <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                Every technical layer enforces consent, privacy, and adult-only access—never bolted
                on as an afterthought.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Surface padding="md" className="space-y-2.5">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  18+ Verified Accounts &amp; Mutual Acceptance
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  No anonymous stranger roulette. Mandatory 18+ age verification runs at onboarding,
                  and every photobooth session requires explicit acceptance from both participants.
                </p>
              </Surface>

              <Surface padding="md" className="space-y-2.5">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink">
                  <Camera className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  Explicit Camera &amp; Mic Control
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  Hardware permissions are requested only when you click enable. Microphones start
                  muted, live streams are never recorded, and Leave or Report &amp; Block cuts all
                  media tracks immediately.
                </p>
              </Surface>

              <Surface padding="md" className="space-y-2.5">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink">
                  <Lock className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  Private Object Storage &amp; Dual-Save Consent
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  Photos live in private storage behind verified access checks—never on public
                  feeds. Saving or sharing a two-person capture requires consent from both people.
                </p>
              </Surface>

              <Surface padding="md" className="space-y-2.5">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle text-ink">
                  <Sliders className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  Zero Biometrics &amp; Transparent Matching
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  Compatibility is calculated strictly from interests and booth modes you choose—no
                  facial recognition, no biometric identity matching, and full account deletion
                  control.
                </p>
              </Surface>
            </div>

            <div className="pt-6 flex flex-wrap items-center justify-between gap-4 border-t border-hairline">
              <div className="flex items-center gap-3 text-sm text-ink-secondary">
                <Users className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
                <span>Create your verified 18+ account or sign in to enter the DuetBooth studio.</span>
              </div>
              <Button variant="primary" size="md" onClick={() => navigate('/register')}>
                Get Started (18+)
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline bg-canvas">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandWordmark to="/" className="text-base" />
            <span className="text-xs text-muted">· 18+ Digital Photobooth &amp; Discovery</span>
          </div>
          <nav aria-label="Footer links" className="flex flex-wrap items-center gap-5 text-xs font-medium text-muted">
            <Link to="/home" className="hover:text-ink transition-colors">
              Workspace
            </Link>
            <Link to="/booth" className="hover:text-ink transition-colors">
              Photobooth
            </Link>
            <Link to="/settings/privacy" className="hover:text-ink transition-colors">
              Privacy Center
            </Link>
            <Link to="/safety" className="hover:text-ink transition-colors">
              Safety Center
            </Link>
            <Link to="/login" className="hover:text-ink transition-colors">
              Sign In
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
